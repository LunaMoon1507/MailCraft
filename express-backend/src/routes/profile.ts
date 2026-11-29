import { Router } from "express";
import { prisma } from "../prisma.js"
import { getLoggedInUser } from "./auth.js";

export const profileRouter = Router();

profileRouter.get("/", async (_req, res) => {
    const token = getLoggedInUser(_req)
    if (!token) {
        res.status(401).json({ error: "Not logged in or session expired" });
        return;
    }
    try {
        // reset streak to 0 if user didn't have any points added since yesterday
        const todayDate = new Date();
        const startOfToday = new Date(todayDate);
        startOfToday.setUTCHours(0, 0, 0, 0);
        const startofYesterday = new Date(startOfToday.getTime() - (1000*60*60*24))
        
        const yesterdaysActions = await prisma.pointHistory.findMany({
                where: {
                    user_id: BigInt(token.sub),
                    created_at: { gte: startofYesterday},
                    action: { startsWith: 'EMAIL_' },
                },
                select: { amount: true, action: true },
            });

        if (yesterdaysActions.length < 1) {
            await prisma.userStats.update({
                where: {
                    user_id: BigInt(token.sub)
                },
                data: {
                    current_streak: 0
                }
            })
        }

        // Fetch the user's profile.
        const user = await prisma.users.findUniqueOrThrow({
            select: {
                username: true,
                equipped_avatar: true,
                userStats: true,
            },
            where: {
                username: token.username,
            },
        });

        // Fetch unlocked achievements and all achievement definitions.
        const [unlockedRows, definitions] = await Promise.all([
            prisma.userAchievement.findMany({
                where: {
                    user_id: BigInt(token.sub),
                },
                select: {
                    achievement_id: true,
                },
            }),
            prisma.achievement.findMany(),
        ]);

        // Identify which achievements the user has unlocked.
        const unlockedIds = new Set(unlockedRows.map((row) => row.achievement_id.toString()));

        // Include both unlocked and locked achievements in the response.
        const achievements = definitions.map((achievement) => ({
            id: achievement.id.toString(),
            name: achievement.name,
            description: achievement.description,
            icon: achievement.icon,
            criteriaType: achievement.criteria_type,
            criteriaValue: achievement.criteria_value,
            unlocked: unlockedIds.has(achievement.id.toString()),
        }));

        res.json({
            ...user,
            achievements,
        });
    } catch (error) {
        console.error("No user found", error);
        res.status(500).json({ error: "No user found" });
    }
})