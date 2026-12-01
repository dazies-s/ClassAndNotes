import { useEffect, useState } from 'react';

// Creates a blank question object so a new row can be added to the set.
function createEmptyQuestion() {
    return {
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        question: '',
        answer: ''
    };
}

// Form component for creating a new study set or editing an existing one.
export default function SetFormView({
    mode = 'create',
    initialSet = null,
    onSaveSet,
    onCancel
}) {
    const isEditing = mode === 'edit' && initialSet;

    // Form state for set metadata, question cards, and live preview toggle.
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('Computer Science');
    const [progress, setProgress] = useState(0);
    const [questions, setQuestions] = useState([createEmptyQuestion()]);
    const [showPreview, setShowPreview] = useState(true);
    const [formError, setFormError] = useState('');

    // Loads the selected set's details when editing, or resets state when creating.
    useEffect(() => {
        if (isEditing) {
            setTitle(initialSet.title || '');
            setCategory(initialSet.category || 'Computer Science');
            setProgress(
                typeof initialSet.progress === 'number' ? initialSet.progress : 0
            );
            setQuestions(
                Array.isArray(initialSet.questions) && initialSet.questions.length > 0
                    ? initialSet.questions.map(q => ({ ...q }))
                    : [createEmptyQuestion()]
            );
        } else {
            setTitle('');
            setCategory('Computer Science');
            setProgress(0);
            setQuestions([createEmptyQuestion()]);
        }
        setFormError('');
    }, [isEditing, initialSet]);

    // Adds a new blank question card to the end of the list.
    function handleAddQuestion() {
        setQuestions(prev => [...prev, createEmptyQuestion()]);
    }

    // Copies an existing question card right below itself for faster editing.
    function handleDuplicateQuestion(indexToCopy) {
        setQuestions(prev => {
            const source = prev[indexToCopy];
            if (!source) return prev;
            const copy = {
                ...source,
                id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
            };
            const next = [...prev];
            next.splice(indexToCopy + 1, 0, copy);
            return next;
        });
    }

    // Moves a question card up or down in the list by direction (-1 or +1).
    function handleMoveQuestion(index, direction) {
        setQuestions(prev => {
            const targetIndex = index + direction;
            if (targetIndex < 0 || targetIndex >= prev.length) return prev;
            const next = [...prev];
            const [moved] = next.splice(index, 1);
            next.splice(targetIndex, 0, moved);
            return next;
        });
    }

    // Removes a question card while ensuring at least one card remains.
    function handleRemoveQuestion(indexToRemove) {
        setQuestions(prev => {
            if (prev.length <= 1) return prev;
            return prev.filter((_, idx) => idx !== indexToRemove);
        });
    }

    // Updates a specific field ("question" or "answer") on one question card.
    function handleQuestionChange(indexToUpdate, field, value) {
        setQuestions(prev =>
            prev.map((item, idx) =>
                idx === indexToUpdate ? { ...item, [field]: value } : item
            )
        );
    }

    // Validates inputs and sends POST or PUT payload back to App.jsx.
    async function handleSubmit(e) {
        e.preventDefault();

        const trimmedTitle = title.trim();
        const trimmedCategory = category.trim();

        if (!trimmedTitle) {
            setFormError('Please enter a study set title.');
            return;
        }

        if (!trimmedCategory) {
            setFormError('Please enter a category.');
            return;
        }

        // Keep only cards where both question and answer have text.
        const cleanedQuestions = questions
            .map(q => ({
                ...q,
                question: (q.question || '').trim(),
                answer: (q.answer || '').trim()
            }))
            .filter(q => q.question && q.answer);

        if (cleanedQuestions.length === 0) {
            setFormError('Please complete at least one question and answer.');
            return;
        }

        setFormError('');

        const payload = {
            ...(isEditing ? { id: initialSet.id } : {}),
            title: trimmedTitle,
            category: trimmedCategory,
            progress: Number(progress) || 0,
            questions: cleanedQuestions
        };

        await onSaveSet(payload, Boolean(isEditing));
    }

    const readyCount = questions.filter(
        q => (q.question || '').trim() && (q.answer || '').trim()
    ).length;

    return (
        <section className="view-card set-form-card">
            <div className="form-top-bar">
                <div>
                    <h2>{isEditing ? '✏️ Edit Study Set' : '✨ Create Study Set'}</h2>
                    <p className="muted-text">
                        {readyCount} of {questions.length} question{questions.length === 1 ? '' : 's'} ready to save
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setShowPreview(prev => !prev)}
                    className="btn btn--sm btn--ghost"
                >
                    {showPreview ? 'Hide Live Preview' : 'Show Live Preview'}
                </button>
            </div>

            {/* Displays validation errors when required fields are blank. */}
            {formError && (
                <p role="alert" className="error-banner">
                    {formError}
                </p>
            )}

            <form onSubmit={handleSubmit} className="set-form">
                <div className="form-grid-top">
                    <div className="form-group">
                        <label htmlFor="set-title">Set Title</label>
                        <input
                            id="set-title"
                            type="text"
                            className="form-input"
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            placeholder="e.g., Data Structures Basics"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="set-category">Category</label>
                        <input
                            id="set-category"
                            type="text"
                            className="form-input"
                            value={category}
                            onChange={e => setCategory(e.target.value)}
                            placeholder="e.g., Computer Science"
                        />
                    </div>
                </div>

                <div className="questions-section">
                    <div className="questions-header">
                        <h3>Questions ({questions.length})</h3>
                        <button
                            type="button"
                            onClick={handleAddQuestion}
                            className="btn btn--sm btn--blue"
                        >
                            + Add Question
                        </button>
                    </div>

                    {questions.map((q, index) => {
                        const isComplete =
                            Boolean((q.question || '').trim()) &&
                            Boolean((q.answer || '').trim());

                        return (
                            <div key={q.id || index} className="question-card">
                                <div className="question-card-top">
                                    <div className="question-card-title-group">
                                        <strong>Question {index + 1}</strong>
                                        <span
                                            className={`status-pill ${isComplete ? 'status-pill--ready' : 'status-pill--draft'
                                                }`}
                                        >
                                            {isComplete ? 'Ready' : 'Needs text'}
                                        </span>
                                    </div>

                                    <div className="question-card-actions">
                                        <button
                                            type="button"
                                            onClick={() => handleMoveQuestion(index, -1)}
                                            disabled={index === 0}
                                            className="btn btn--xs btn--ghost"
                                            title="Move question up"
                                        >
                                            ↑ Up
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleMoveQuestion(index, 1)}
                                            disabled={index === questions.length - 1}
                                            className="btn btn--xs btn--ghost"
                                            title="Move question down"
                                        >
                                            ↓ Down
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDuplicateQuestion(index)}
                                            className="btn btn--xs btn--ghost"
                                        >
                                            Duplicate
                                        </button>
                                        {questions.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveQuestion(index)}
                                                className="btn btn--xs btn--danger"
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="question-fields-grid">
                                    <div className="form-group">
                                        <label htmlFor={`question-text-${index}`}>
                                            Question / Term
                                        </label>
                                        <input
                                            id={`question-text-${index}`}
                                            type="text"
                                            className="form-input"
                                            value={q.question}
                                            onChange={e =>
                                                handleQuestionChange(index, 'question', e.target.value)
                                            }
                                            placeholder="Enter question or term"
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor={`question-answer-${index}`}>
                                            Answer / Definition
                                        </label>
                                        <input
                                            id={`question-answer-${index}`}
                                            type="text"
                                            className="form-input"
                                            value={q.answer}
                                            onChange={e =>
                                                handleQuestionChange(index, 'answer', e.target.value)
                                            }
                                            placeholder="Enter answer or definition"
                                        />
                                    </div>
                                </div>

                                {/* Live card preview showing how the question and answer look. */}
                                {showPreview && (
                                    <div className="question-preview-box">
                                        <span className="preview-label">Preview:</span>{' '}
                                        <span>{q.question || 'Your question text appears here...'}</span>
                                        <span className="preview-divider">→</span>
                                        <strong>{q.answer || 'Answer'}</strong>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div className="form-actions">
                    <button type="submit" className="btn btn--md btn--green">
                        {isEditing ? 'Save Changes' : 'Create Study Set'}
                    </button>
                    <button
                        type="button"
                        onClick={onCancel}
                        className="btn btn--md btn--ghost"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </section>
    );
}