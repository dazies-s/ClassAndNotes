// StudySetsView displays the user's collection of study sets and provides controls
// to create a new set or launch Study, Match Cards, Edit, or Delete actions on any set.
export default function StudySetsView({
    studySets,
    onStudySet,
    onMatchSet,
    onEditSet,
    onDeleteSet,
    onSelectView
}) {
    return (
        <div className="view-card">
            {/* Header bar with the Study Sets heading and button to open the Create Set form */}
            <div className="sets-header">
                <h2>📚 My Study Sets</h2>
                {/* Switches App.jsx to the 'createSet' view so the user can build a new study set */}
                <button
                    type="button"
                    onClick={() => onSelectView('createSet')}
                    className="btn btn--md btn--green"
                >
                    + Create New Set
                </button>
            </div>

            {/* List container rendering a card for each study set */}
            <div className="sets-list">
                {/* Dynamically render study sets using .map() and unique keys */}
                {studySets.map(set => (
                    <div
                        key={set.id}
                        className="set-card"
                    >
                        {/* Left side of the card: displays the set's title, subject category, and mastery percentage */}
                        <div>
                            <h3>{set.title}</h3>
                            <p className="set-meta">
                                Category: {set.category} | Progress: {set.progress}%
                            </p>
                        </div>

                        {/* Right side of the card: action buttons that delegate gameplay, editing, and deletion to App.jsx */}
                        <div className="set-actions">
                            {/* Launches the multiple-choice quiz arena (GameView) for this study set */}
                            <button
                                type="button"
                                onClick={() => onStudySet(set)}
                                className="btn btn--sm btn--blue"
                            >
                                Study
                            </button>

                            {/* Launches the Matching Card Game (MatchGameView) for this study set */}
                            <button
                                type="button"
                                onClick={() => onMatchSet(set)}
                                className="btn btn--sm btn--amber"
                            >
                                Match Cards
                            </button>

                            {/* Opens SetFormView in edit mode preloaded with this study set */}
                            <button
                                type="button"
                                onClick={() => onEditSet(set)}
                                className="btn btn--sm btn--purple"
                            >
                                Edit
                            </button>

                            {/* Deletes this study set via App.jsx (and removes it from PostgreSQL) */}
                            <button
                                type="button"
                                onClick={() => onDeleteSet(set.id)}
                                className="btn btn--sm btn--red"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}