// StudySetsView lists all study sets and triggers study, edit, delete, or create actions
export default function StudySetsView({
    studySets,
    onStudySet,
    onEditSet,
    onDeleteSet,
    onSelectView
}) {
    return (
        <div className="view-card">
            <div className="sets-header">
                <h2>📚 My Study Sets</h2>
                <button
                    type="button"
                    onClick={() => onSelectView('createSet')}
                    className="btn btn--md btn--green"
                >
                    + Create New Set
                </button>
            </div>

            <div className="sets-list">
                {/* Dynamically render study sets using .map() and unique keys */}
                {studySets.map(set => (
                    <div
                        key={set.id}
                        className="set-card"
                    >
                        <div>
                            <h3>{set.title}</h3>
                            <p className="set-meta">
                                Category: {set.category} | Progress: {set.progress}%
                            </p>
                        </div>

                        <div className="set-actions">
                            <button
                                type="button"
                                onClick={() => onStudySet(set)}
                                className="btn btn--sm btn--blue"
                            >
                                Study
                            </button>

                            <button
                                type="button"
                                onClick={() => onEditSet(set)}
                                className="btn btn--sm btn--purple"
                            >
                                Edit
                            </button>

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