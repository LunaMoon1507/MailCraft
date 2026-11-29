import type { Prisma } from '../generated/prisma/client.js';

// Convert recorded XP into email counts.
const XP_PER_EMAIL: Record<string, number> = {
    EMAIL_ARCHIVE: 2,
    EMAIL_DELETE: 1,
    EMAIL_LABEL: 1,
};

type HistoryRow = {
    amount: number;
    action: string;
    created_at: Date;
};

type AchievementProgress = Record<string, number>;

export function xpToEmailCount(
    xp: number,
    action: string,
): number {
    const xpPerEmail = XP_PER_EMAIL[action];
    if (xpPerEmail === undefined || !Number.isInteger(xp) || xp < 0 || xp % xpPerEmail !== 0) {
        throw new Error(
            `Invalid XP amount ${xp} for action ${action}`,
        );
    }
    return xp / xpPerEmail;
}

// Convert one PointHistory record into its email count.
function getEmailCount(row: HistoryRow): number {
    return xpToEmailCount(row.amount, row.action);
}

// Find the maximum number of emails cleaned.
function getMaxCleanedInWindow(
    history: HistoryRow[],
    windowMs: number,
): number {
    let left = 0;
    let total = 0;
    let maximum = 0;

    for (let right = 0; right < history.length; right++) {
        const current = history[right];
        if (!current) {
            continue;
        }
        total += getEmailCount(current);
        while (left <= right) {
            const oldest = history[left];
            if (!oldest) {
                break;
            }
            const timeDifference = current.created_at.getTime() - oldest.created_at.getTime();
            if (timeDifference <= windowMs) {
                break;
            }
            total -= getEmailCount(oldest);
            left++;
        }
        maximum = Math.max(maximum, total);
    }
    return maximum;
}

export async function evaluateAndUnlockAchievements(tx: Prisma.TransactionClient, userId: bigint,) {
    // Retrieve all email-cleaning history for this user.
    const history = await tx.pointHistory.findMany({
        where: {user_id: userId, action: {in: Object.keys(XP_PER_EMAIL),},},
        select: {
            amount: true,
            action: true,
            created_at: true,
        },
        orderBy: {
            created_at: 'asc',
        },
    });

    // Retrieve the user's current statistics.
    const stats = await tx.userStats.findUnique({where: {user_id: userId,},});

    if (!stats) {
        return [];
    }

    // Calculate email counts for each action type.
    let totalCleaned = 0;
    let archiveCount = 0;
    let deleteCount = 0;
    let labelCount = 0;

    const activeDays = new Set<string>();

    for (const row of history) {
        const emailCount = getEmailCount(row);
        totalCleaned += emailCount;
        switch (row.action) {
            case 'EMAIL_ARCHIVE':
                archiveCount += emailCount;
                break;

            case 'EMAIL_DELETE':
                deleteCount += emailCount;
                break;

            case 'EMAIL_LABEL':
                labelCount += emailCount;
                break;
        }

        // Currently uses UTC calendar dates.
        activeDays.add(row.created_at.toISOString().slice(0, 10),);
    }

    // Calculate maximum email counts within rolling time windows.
    const cleanedInHour = getMaxCleanedInWindow(history, 60 * 60 * 1000,);
    const cleanedInTenMinutes = getMaxCleanedInWindow(history, 10 * 60 * 1000,);

    // Map achievement criteria to the corresponding user progress.
    const progress: AchievementProgress = {
        total_cleaned: totalCleaned,
        archive_count: archiveCount,
        delete_count: deleteCount,
        label_count: labelCount,
        current_streak: stats.current_streak,
        best_day_count: stats.best_day_count,
        cleaned_in_hour: cleanedInHour,
        cleaned_in_10_minutes: cleanedInTenMinutes,
        active_days: activeDays.size,
    };

    // Retrieve all achievement definitions.
    const definitions = await tx.achievement.findMany();

    // Identify achievements whose requirements have been met.
    const eligible = definitions.filter((achievement) => {
        if (achievement.criteria_type === 'bulk_sender_cleaned') {
            return false;
        }
        const currentProgress = progress[achievement.criteria_type];
        const requiredValue = Number(achievement.criteria_value,);
        return (
            currentProgress !== undefined &&
            Number.isFinite(requiredValue) &&
            currentProgress >= requiredValue
        );
    });

    if (eligible.length === 0) {
        return [];
    }

    // Insert newly unlocked achievements.
    // The composite primary key prevents duplicate unlocks.
    const inserted = await tx.userAchievement.createManyAndReturn({
        data: eligible.map((achievement) => ({user_id: userId, achievement_id: achievement.id,})),
        skipDuplicates: true,
        select: {
            achievement_id: true,
        },
    });

    // Identify only achievements inserted by this transaction.
    const newlyUnlockedIds = new Set(inserted.map((record) => record.achievement_id.toString(),),);

    // Return newly unlocked achievement information to the API.
    return eligible.filter((achievement) => newlyUnlockedIds.has(achievement.id.toString()),)
        .map((achievement) => ({
            id: achievement.id.toString(),
            name: achievement.name,
            description: achievement.description,
            icon: achievement.icon,
            criteriaType: achievement.criteria_type,
            criteriaValue: achievement.criteria_value,
        }));
}
