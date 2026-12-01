// DashboardView receives profile and study set data and event handler props from App
export default function DashboardView({
  profile,
  studySets,
  onStudySet
}) {
  // Read study sets safely from props
  const sets = Array.isArray(studySets) ? studySets : [];

  return (
    <div className="view-card">
      <h1>Welcome back, {profile.username}! 👋</h1>
      <p className="muted-text">
        Keep learning. Keep Earning!
      </p>

      <div className="stats-row">
        <div className="stat-box stat-box--streak">
          <h3>🔥 {profile.streak} Days</h3>
          <p className="stat-label">
            Day Streak
          </p>
        </div>

        <div className="stat-box stat-box--coins">
          <h3>🪙 {profile.coins}</h3>
          <p className="stat-label">
            Total Coins
          </p>
        </div>
      </div>

      <h3 className="progress-heading">
        Study Set Progress
      </h3>

      {/* Clicking a study set launches directly into the game for that set */}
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
            onClick={() => onStudySet && onStudySet(set)}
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