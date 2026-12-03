import StreakCard from './StreakCard';

// DashboardView is the main home screen after signing in.
// It receives profile and studySets data along with the onStudySet callback from App.jsx
// to display the user's greeting, daily streak, coin balance, and study set mastery progress.
export default function DashboardView({
  profile,
  studySets,
  onStudySet
}) {
  // Ensure studySets is treated as an array before checking length or mapping over items
  // so rendering stays safe even if studySets is undefined or not yet an array.
  const sets = Array.isArray(studySets) ? studySets : [];

  return (
    <div className="view-card">
      {/* Personal greeting showing the signed-in user's username */}
      <h1>Welcome back, {profile.username}! 👋</h1>
      <p className="muted-text">
        Keep learning. Keep Earning!
      </p>

      {/* Top row of quick stats showing the user's daily streak and total coin balance */}
      <div className="stats-row">
        {/* Renders StreakCard with the user's current streak count and last active date */}
        <StreakCard
          streak={profile.streak}
          lastActiveDate={profile.lastActiveDate}
        />

        {/* Displays the user's total virtual coins earned from studying and games */}
        <div className="stat-box stat-box--coins">
          <h3>🪙 {profile.coins}</h3>
          <p className="stat-label">
            Total Coins
          </p>
        </div>
      </div>

      {/* Section listing all study sets and how much of each set has been mastered */}
      <h3 className="progress-heading">
        Study Set Progress
      </h3>

      {/* Show a helpful prompt if the user has no study sets yet, or render a clickable card
          for each study set that launches straight into gameplay for that set */}
      {sets.length === 0 ? (
        <p className="muted-text">
          No study sets available yet. Create a set in Study Sets to start playing.
        </p>
      ) : (
        sets.map(set => (
          <div
            key={set.id}
            role="button"
            tabIndex={0}
            // Launches the study game for this set when the card is clicked
            onClick={() => onStudySet && onStudySet(set)}
            // Allows keyboard users to start the game with Enter or Space
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onStudySet && onStudySet(set);
              }
            }}
            className="progress-card"
            style={{ cursor: 'pointer' }}
          >
            <div className="progress-row">
              <span>{set.title}</span>
              <span className="mastery-text">
                {set.progress}% Mastered
              </span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}