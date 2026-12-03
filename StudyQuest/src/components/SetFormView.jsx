import { useEffect, useState } from 'react';

// Helper function that generates a blank question/answer card with a unique temporary ID
// so users can append new question rows to a study set.
function createEmptyQuestion() {
    return {
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        question: '',
        answer: ''
    };
}

// SetFormView renders the form used to both create a brand-new study set and edit
// an existing one. It manages form inputs, question ordering/duplication/removal,
// live card previews, validation errors, and saving back to App.jsx.
export default function SetFormView({
    mode = 'create',
    initialSet = null,
    onSaveSet,
    onCancel
}) {
    // Determines whether the form is editing an existing study set or creating a new one.
    const isEditing = mode === 'edit' && initialSet;

    // Form state for set metadata (title, category, progress), question cards,
    // the live preview toggle, and any validation error message.
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('Computer Science');
    const [progress, setProgress] = useState(0);
    const [questions, setQuestions] = useState([createEmptyQuestion()]);
    const [showPreview, setShowPreview] = useState(true);
    const [formError, setFormError] = useState('');

    // Populates the form fields with initialSet's values when editing, or resets all
    // fields back to defaults when switching into "create" mode.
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

    // Appends a new blank question-and-answer card to the end of the questions list.
    function handleAddQuestion() {
        setQuestions(prev => [...prev, createEmptyQuestion()]);
    }

    // Clones an existing question card with a new ID and inserts the copy right below it.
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

    // Moves a question card up (-1) or down (+1) in the array while staying within bounds.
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

    // Deletes a question card at indexToRemove, keeping at least one card in the form.
    function handleRemoveQuestion(indexToRemove) {
        setQuestions(prev => {
            if (prev.length <= 1) return prev;
            return prev.filter((_, idx) => idx !== indexToRemove);
        });
    }

    // Updates either the "question" or "answer" text on a specific question card.
    function handleQuestionChange(indexToUpdate, field, value) {
        setQuestions(prev =>
            prev.map((item, idx) =>
                idx === indexToUpdate ? { ...item, [field]: value } : item
            )
        );
    }

    // Validates the set title, category, and non-empty question/answer pairs, then sends
    // the cleaned payload to App.jsx's onSaveSet handler (which calls POST or PUT).
    async function handleSubmit(e) {
        e.preventDefault();

        const trimmedTitle = title.trim();
        const trimmedCategory = category.trim();

        // Require a non-empty study set title before saving.
        if (!trimmedTitle) {
            setFormError('Please enter a study set title.');
            return;
        }

        // Require a non-empty category before saving.
        if (!trimmedCategory) {
            setFormError('Please enter a category.');
            return;
        }

        // Trim whitespace and filter out incomplete cards that are missing a question or answer.
        const cleanedQuestions = questions
            .map(q => ({
                ...q,
                question: (q.question || '').trim(),
                answer: (q.answer || '').trim()
            }))
            .filter(q => q.question && q.answer);

        // Require at least one complete question-and-answer pair.
        if (cleanedQuestions.length === 0) {
            setFormError('Please complete at least one question and answer.');
            return;
        }

        setFormError('');

        // Build the save payload, including initialSet.id when updating an existing set.
        const payload = {
            ...(isEditing ? { id: initialSet.id } : {}),
            title: trimmedTitle,
            category: trimmedCategory,
            progress: Number(progress) || 0,
            questions: cleanedQuestions
        };

        await onSaveSet(payload, Boolean(isEditing));
    }

    // Counts how many question cards currently have both a non-empty question and answer.
    const readyCount = questions.filter(
        q => (q.question || '').trim() && (q.answer || '').trim()
    ).length;

    return (
        <section className="view-card set-form-card">
            {/* Top header displaying the form mode, readiness counter, and live preview toggle */}
            <div className="form-top-bar">
                <div>
                    <h2>{isEditing ? '✏️ Edit Study Set' : '✨ Create Study Set'}</h2>
                    <p className="muted-text">
                        {readyCount} of {questions.length} question{questions.length === 1 ? '' : 's'} ready to save
                    </p>
                </div>

                {/* Toggles the inline question/answer preview box on each card */}
                <button
                    type="button"
                    onClick={() => setShowPreview(prev => !prev)}
                    className="btn btn--sm btn--ghost"
                >
                    {showPreview ? 'Hide Live Preview' : 'Show Live Preview'}
                </button>
            </div>

            {/* Displays validation errors when required fields or questions are missing */}
            {formError && (
                <p role="alert" className="error-banner">
                    {formError}
                </p>
            )}

            {/* Main study set form for metadata and dynamic question cards */}
            <form onSubmit={handleSubmit} className="set-form">
                <div className="form-grid-top">
                    {/* Input for the study set's title */}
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

                    {/* Input for the study set's subject category */}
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

                {/* Section containing the list of editable question cards and "+ Add Question" button */}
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
                                {/* Card header with question number, completion badge, and reorder/delete buttons */}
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
                                        {/* Shifts this question card earlier in the list */}
                                        <button
                                            type="button"
                                            onClick={() => handleMoveQuestion(index, -1)}
                                            disabled={index === 0}
                                            className="btn btn--xs btn--ghost"
                                            title="Move question up"
                                        >
                                            ↑ Up
                                        </button>
                                        {/* Shifts this question card later in the list */}
                                        <button
                                            type="button"
                                            onClick={() => handleMoveQuestion(index, 1)}
                                            disabled={index === questions.length - 1}
                                            className="btn btn--xs btn--ghost"
                                            title="Move question down"
                                        >
                                            ↓ Down
                                        </button>
                                        {/* Duplicates this question card below itself */}
                                        <button
                                            type="button"
                                            onClick={() => handleDuplicateQuestion(index)}
                                            className="btn btn--xs btn--ghost"
                                        >
                                            Duplicate
                                        </button>
                                        {/* Removes this question card when more than one card exists */}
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

                                {/* Side-by-side inputs for entering the question/term and its answer/definition */}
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

                                {/* Live card preview showing how the question and answer look */}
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

                {/* Bottom action bar to submit/save the study set or cancel back to the previous view */}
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