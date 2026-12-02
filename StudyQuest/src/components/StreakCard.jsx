//
//
//
//
// For this I am using 
// https://ui.trophy.so/docs/components/streak-card
// on Github
//
//
//
//

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// Builds a 7-day Sunday–Saturday week array showing which days are active
// based on the player's current streak and lastActiveDate (YYYY-MM-DD).
function getWeekActivity(streak, lastActiveDate) {
    const today = new Date();
    const todayIndex = today.getDay(); // 0 (Sun) - 6 (Sat)
    const count = Math.max(0, Number(streak) || 0);

    // Determine how many days ago the last check-in happened (0 = today, 1 = yesterday)
    let offsetFromToday = null;
    if (lastActiveDate) {
        const [y, m, d] = lastActiveDate.split('-').map(Number);
        const lastUtc = Date.UTC(y, m - 1, d);
        const todayUtc = Date.UTC(
            today.getFullYear(),
            today.getMonth(),
            today.getDate()
        );
        offsetFromToday = Math.round((todayUtc - lastUtc) / (1000 * 60 * 60 * 24));
    }

    return DAY_LABELS.map((label, dayIdx) => {
        const daysAgo = todayIndex - dayIdx;
        const isToday = dayIdx === todayIndex;

        const isActive =
            count > 0 &&
            offsetFromToday !== null &&
            offsetFromToday <= 1 &&
            daysAgo >= offsetFromToday &&
            daysAgo < offsetFromToday + count;

        return { label, dayIdx, isToday, isActive };
    });
}

// StreakCard is rendering a Trophy-style streak card 
// with the live streak count
// and a 7 day weekly check in tracker for DashboardView.
export default function StreakCard({ streak = 0, lastActiveDate = null }) {
    const days = getWeekActivity(streak, lastActiveDate);
    const count = Number(streak) || 0;

    return (
        <div className="stat-box stat-box--streak streak-card">
            <div className="streak-card__top">
                <div>
                    <h3>
                        🔥 {count} {count === 1 ? 'Day' : 'Days'}
                    </h3>
                    <p className="stat-label">
                        {count > 0 ? 'Daily Login Streak' : 'Log in daily to start a streak'}
                    </p>
                </div>
            </div>

            {/* 7-day weekly check-in dots
             matching Trophy UI's StreakCard layout */}
            <div className="streak-week" aria-label="Weekly streak progress">
                {days.map(day => (
                    <div key={day.dayIdx} className="streak-day">
                        <span
                            className={`streak-day__dot ${day.isActive ? 'streak-day__dot--active' : ''
                                } ${day.isToday ? 'streak-day__dot--today' : ''}`}
                        >
                            {day.isActive ? '🔥' : ''}
                        </span>
                        <span className="streak-day__label">{day.label}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}