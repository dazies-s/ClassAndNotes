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

// Single-letter labels for each day of the week starting on Sunday (index 0)
// through Saturday (index 6).
const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// Helper function that calculates which days in the Sunday–Saturday week grid
// should appear active based on the user's current streak count and lastActiveDate
// (formatted as YYYY-MM-DD). It only marks days active if the user checked in
// today or yesterday (offsetFromToday <= 1) so an expired streak lights up correctly.
function getWeekActivity(streak, lastActiveDate) {
    const today = new Date();
    const todayIndex = today.getDay(); // 0 (Sun) - 6 (Sat)
    const count = Math.max(0, Number(streak) || 0);

    // Compute how many calendar days passed between lastActiveDate and today
    // using UTC dates so daylight-saving shifts do not skew the day difference.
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

    // Build an object for each day column (S through S) indicating whether it is
    // today and whether it falls inside the active streak window.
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

// StreakCard renders a Trophy UI-inspired daily login streak widget for DashboardView,
// showing the numeric day count, status subtitle, and a 7-day weekly check-in row.
export default function StreakCard({ streak = 0, lastActiveDate = null }) {
    // Compute the 7 day-of-week entries and normalize streak into a number.
    const days = getWeekActivity(streak, lastActiveDate);
    const count = Number(streak) || 0;

    return (
        <div className="stat-box stat-box--streak streak-card">
            {/* Top summary showing the flame icon, day counter, and streak status message */}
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
                        {/* Highlights active streak days with a flame icon and marks today's column */}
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