import Card from '@/components/Card';
import { useProfile } from '@/hooks/useProfile';

export default function AchievementsCard() {
  const { profile, loading } = useProfile();

  if (loading) {
    return (
      <Card variant="primary" heading="Achievements">
        <p role="status">Loading achievements...</p>
      </Card>
    );
  }

  if (!profile) return null;

  const achievements = profile.achievements ?? [];
  const unlockedCount = achievements.filter((achievement) => achievement.unlocked).length;

  const totalCount = achievements.length;

  const sortedAchievements = [...achievements].sort((a, b) => {
    if (a.unlocked !== b.unlocked) {
      return a.unlocked ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });

  return (
    <Card variant="primary" heading="Achievements">
      {totalCount === 0 ? (
        <p>No achievements available yet.</p>
      ) : (
        <>
          <div className="flex flex-col gap-px2">
            <div className="flex items-center justify-between">
              <span className="mc-label">Achievements unlocked</span>
              <span className="mc-stat__value">
                {unlockedCount} / {totalCount}
              </span>
            </div>

            <progress
              className="w-full"
              value={unlockedCount}
              max={totalCount}
              aria-label={`${unlockedCount} of ${totalCount} achievements unlocked`}
            />
          </div>

          <div className="flex flex-col gap-px3">
            {sortedAchievements.map((achievement) => (
              <div
                key={achievement.id}
                className={`flex items-start gap-px3 rounded-lg border p-px3 ${
                  achievement.unlocked
                    ? 'border-green-500'
                    : 'border-gray-300 opacity-60'
                }`}
              >
                <span className="text-2xl" aria-hidden="true">
                  {achievement.icon || '🏆'}
                </span>

                <div className="flex min-w-0 flex-1 flex-col gap-px1">
                  <div className="flex items-center justify-between gap-px2">
                    <span className="font-semibold break-words">
                      {achievement.name}
                    </span>

                    <span className="text-xs font-medium shrink-0">
                      {achievement.unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>

                  <p className="text-sm break-words">
                    {achievement.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}