import { useEffect, useState } from 'react';

// GameView manages choice selection, tracks correct answers for progress,
// and delegates coin, progress, and question updates to App.jsx.
export default function GameView({
    selectedSet,
    questionIndex,
    onNextQuestion,
    onFinishGame,
    onEarnCoins,
    onUpdateProgress,
    onGoToSets
}) {
    // Tracks which choice button is selected for the current question.
    const [selectedAnswer, setSelectedAnswer] = useState('');

    // Tracks how many questions were answered correctly in this study session.
    const [correctCount, setCorrectCount] = useState(0);

    // Resets session score when switching to a different study set.
    useEffect(() => {
        setCorrectCount(0);
        setSelectedAnswer('');
    }, [selectedSet?.id]);

    if (!selectedSet || selectedSet.questions.length === 0) {
        return (
            <div className="view-card">
                <h2>🎮 Study Game Arena</h2>
                <p className="muted-text">
                    Select a study set first to start playing!
                </p>
                <button
                    type="button"
                    onClick={onGoToSets}
                    className="btn btn--md btn--blue"
                >
                    Go to Study Sets
                </button>
            </div>
        );
    }

    const totalQuestions = selectedSet.questions.length;
    const currentQ = selectedSet.questions[questionIndex];
    const choices = currentQ.choices || [
        currentQ.answer,
        'Basic Sorting Technique'
    ];
    const hasMoreQuestions = questionIndex + 1 < totalQuestions;

    // Checks the selected choice, awards coins when right, updates mastery progress,
    // and advances to the next question or finishes the set.
    async function handleSubmitAnswer() {
        if (!selectedAnswer) {
            alert('Please select an answer first!');
            return;
        }

        const isCorrect = selectedAnswer === currentQ.answer;
        const nextCorrectCount = isCorrect ? correctCount + 1 : correctCount;

        if (isCorrect) {
            setCorrectCount(nextCorrectCount);
            if (onEarnCoins) {
                await onEarnCoins(30);
            }
            alert('Correct! +30 Coins earned!');
        } else {
            alert(`Wrong answer! Correct answer: ${currentQ.answer}`);
        }

        // Calculate mastery percentage from correct answers so far and keep the
        // highest progress reached on this set so re-playing doesn't wipe it out.
        const computedProgress = (nextCorrectCount / totalQuestions) * 100;
        const nextProgress = Math.max(selectedSet.progress || 0, computedProgress);

        if (onUpdateProgress) {
            await onUpdateProgress(selectedSet.id, nextProgress);
        }

        setSelectedAnswer('');

        if (hasMoreQuestions) {
            onNextQuestion();
        } else {
            setCorrectCount(0);
            alert('Study set complete!');
            onFinishGame();
        }
    }

    return (
        <div className="view-card">
            <h2>🎮 {selectedSet.title} Arena</h2>
            <p className="muted-text">
                Question {questionIndex + 1} of {totalQuestions}: {currentQ.question}
            </p>
            <p className="muted-text">
                Mastery Progress: {selectedSet.progress ?? 0}%
            </p>

            <div className="choices-list">
                {choices.map((choice, idx) => (
                    <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedAnswer(choice)}
                        className={`choice-btn ${selectedAnswer === choice ? 'choice-btn--selected' : ''
                            }`}
                    >
                        {choice}
                    </button>
                ))}
            </div>

            <button
                type="button"
                onClick={handleSubmitAnswer}
                className="btn btn--md btn--green"
            >
                {hasMoreQuestions ? 'Submit & Next Question' : 'Submit & Finish'}
            </button>
        </div>
    );
}