import { useEffect } from 'react';

// Return today's date as YYYY-MM-DD using local calendar time
function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Return yesterday's date key (YYYY-MM-DD) relative to the given date
function getYesterdayKey(date = new Date()) {
  const yesterday = new Date(date);
  yesterday.setDate(yesterday.getDate() - 1);
  return getLocalDateKey(yesterday);
}

// Syncs the signed-in user's streak and lastActiveDate with PostgreSQL via Express
export default function StreakTracker({ profile, loading, onProfileSynced }) {
  useEffect(() => {
    // Wait until loading finishes and a user profile with an id is present
    if (loading || !profile || !profile.id) return;

    const todayKey = getLocalDateKey();

    // If the user already checked in today, do nothing
    if (profile.lastActiveDate === todayKey) return;

    const yesterdayKey = getYesterdayKey();

    let currentStreak = 0;
    if (typeof profile.streak === 'number') {
      currentStreak = profile.streak;
    }

    // Increment if active yesterday; otherwise start a 1-day streak for today
    let nextStreak = 1;
    if (profile.lastActiveDate === yesterdayKey) {
      nextStreak = currentStreak + 1;
    }

    const controller = new AbortController();

    async function syncStreak() {
      try {
        const response = await fetch(`/api/profile/${profile.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            streak: nextStreak,
            lastActiveDate: todayKey
          })
        });

        if (!response.ok) return;

        const updatedProfile = await response.json();
        if (onProfileSynced) {
          onProfileSynced(updatedProfile);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Failed to sync streak:', err);
        }
      }
    }

    syncStreak();

    return () => {
      controller.abort();
    };
  }, [loading, profile, onProfileSynced]);

  return null;
}