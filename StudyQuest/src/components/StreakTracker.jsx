import { useEffect } from 'react';

// Helper function that formats a Date object into a "YYYY-MM-DD" string using the
// user's local calendar date (year, month, day) rather than UTC so day boundaries
// match the user's local day.
function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Helper function that returns yesterday's "YYYY-MM-DD" date key relative to the
// provided date (defaulting to today).
function getYesterdayKey(date = new Date()) {
  const yesterday = new Date(date);
  yesterday.setDate(yesterday.getDate() - 1);
  return getLocalDateKey(yesterday);
}

// StreakTracker is a headless side-effect component (it renders null) that checks
// whether the signed-in user has logged activity for today. If not, it calculates
// the updated streak count (continuing if active yesterday, otherwise resetting to 1)
// and persists the new streak and lastActiveDate to PostgreSQL via PATCH /api/profile/:id.
export default function StreakTracker({ profile, loading, onProfileSynced }) {
  useEffect(() => {
    // Skip syncing while initial data is still loading or before a valid user profile exists.
    if (loading || !profile || !profile.id) return;

    const todayKey = getLocalDateKey();

    // Do nothing if the user's streak has already been recorded for today's date.
    if (profile.lastActiveDate === todayKey) return;

    const yesterdayKey = getYesterdayKey();

    // Safely read the user's existing numeric streak count.
    let currentStreak = 0;
    if (typeof profile.streak === 'number') {
      currentStreak = profile.streak;
    }

    // Increment the streak if the user was active yesterday; otherwise start a fresh 1-day streak.
    let nextStreak = 1;
    if (profile.lastActiveDate === yesterdayKey) {
      nextStreak = currentStreak + 1;
    }

    // AbortController lets cleanup cancel an in-flight request if dependencies change or unmount.
    const controller = new AbortController();

    // Sends the updated streak and today's date to the Express backend and passes
    // the saved profile back to App.jsx via onProfileSynced.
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
        // Ignore intentional aborts during effect cleanup; log genuine network/server errors.
        if (err.name !== 'AbortError') {
          console.error('Failed to sync streak:', err);
        }
      }
    }

    syncStreak();

    // Clean up and cancel the fetch request if the effect re-runs or the component unmounts.
    return () => {
      controller.abort();
    };
  }, [loading, profile, onProfileSynced]);

  // Renders nothing visible in the DOM; all work happens inside useEffect.
  return null;
}