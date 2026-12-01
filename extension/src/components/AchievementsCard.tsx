// AI attribution: GPT-6 was used to generate the code structure for this file, while project developer modified code implementations.
import { useId, useState } from 'react';
import Card from '@/components/Card';
import Button from '@/components/Button';
import { useProfile } from '@/hooks/useProfile';


export default function AchievementsCard() {
  const { profile, loading } = useProfile();
  const [expanded, setExpanded] = useState(false);
  const achievementsListId = useId();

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
  const hasHiddenAchievements = sortedAchievements.length > 2;
  const visibleAchievements = expanded
    ? sortedAchievements
    : sortedAchievements.slice(0, 2);

  // Function toggleButton generated with Copilot Fusion (gpt-6-luna)
  const toggleButton = (isExpanded: boolean) => (
    <Button
      variant="plain"
      size="sm"
      aria-controls={achievementsListId}
      aria-expanded={isExpanded}
      onClick={() => setExpanded(!isExpanded)}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 4 3"
        className="h-3 w-4"
        shapeRendering="crispEdges"
      >
        <path
          d={isExpanded ? 'M1 2h2V1h1V0H0v1h1z' : 'M0 0h4v1H3v1H1V1H0z'}
          fill="currentColor"
        />
      </svg>
      {isExpanded ? 'Show fewer achievements' : 'Show all achievements'}
    </Button>
  );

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

          <div className="relative">
            <div id={achievementsListId} className="flex flex-col gap-px3">
              {visibleAchievements.map((achievement) => (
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

            {hasHiddenAchievements && !expanded && (
              <div
                className="absolute inset-x-0 bottom-0 flex h-16 items-end justify-center pb-px1"
                style={{
                  background:
                    'linear-gradient(to bottom, transparent, var(--color-surface) 75%)',
                }}
              >
                {toggleButton(false)}
              </div>
            )}
          </div>

          {hasHiddenAchievements && expanded && (
            <div className="flex justify-center">{toggleButton(true)}</div>
          )}
        </>
      )}
    </Card>
  );
}