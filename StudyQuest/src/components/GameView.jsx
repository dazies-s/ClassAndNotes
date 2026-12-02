import { useEffect, useState } from 'react';

// Shuffles an array using a comparator with if / else so answer order varies.
function shuffleChoices(items) {
    const copy = items.slice();
    copy.sort(() => {
        const r = Math.random();
        if (r < 0.5) {
            return -1;
        }
        return 1;
    });
    return copy;
}

// Builds up to 4 answer choices for currentQ using existing study set answers
// as wrong answer options instead of a fixed fallback.
function buildRandomizedChoices(currentQ, selectedSet, studySets) {
    if (!currentQ) {
        return [];
    }

    const options = [];
    const correctAnswer = String(currentQ.answer || '').trim();
    if (correctAnswer) {
        options.push(correctAnswer);
    }

    // Pull wrong answer choices from other questions in the current study set first.
    if (selectedSet && Array.isArray(selectedSet.questions)) {
        selectedSet.questions.forEach(q => {
            if (options.length >= 4) {
                return;
            }
            const candidate = String(q.answer || '').trim();
            if (candidate && !options.includes(candidate)) {
                options.push(candidate);
            }
        });
    }

    // If fewer than 4 choices exist, pull additional answers from other study sets.
    if (Array.isArray(studySets)) {
        studySets.forEach(setItem => {
            if (options.length >= 4) {
                return;
            }
            if (!setItem || !Array.isArray(setItem.questions)) {
                return;
            }
            setItem.questions.forEach(q => {
                if (options.length >= 4) {
                    return;
                }
                const candidate = String(q.answer || '').trim();
                if (candidate && !options.includes(candidate)) {
                    options.push(candidate);
                }
            });
        });
    }

    return shuffleChoices(options);
}

// GameView manages choice selection, tracks correct answers for progress,
// and delegates coin, progress, and question updates to App.jsx.
export default function GameView({
    selectedSet,
    studySets,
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

    // Tracks the randomized list of up to 4 choices for the active question.
    const [choices, setChoices] = useState([]);

    let selectedSetId = null;
    if (selectedSet) {
        selectedSetId = selectedSet.id;
    }

    // Resets session score when switching to a different study set.
    useEffect(() => {
        setCorrectCount(0);
        setSelectedAnswer('');
    }, [selectedSetId]);

    let currentQ = null;
    if (selectedSet && Array.isArray(selectedSet.questions) && selectedSet.questions[questionIndex]) {
        currentQ = selectedSet.questions[questionIndex];
    }

    // Rebuilds and randomizes the choices whenever the active question changes.
    useEffect(() => {
        const nextChoices = buildRandomizedChoices(currentQ, selectedSet, studySets);
        setChoices(nextChoices);
        setSelectedAnswer('');
    }, [currentQ, selectedSet, studySets]);

    if (!selectedSet || selectedSet.questions.length === 0 || !currentQ) {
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
    const hasMoreQuestions = questionIndex + 1 < totalQuestions;

    let displayProgress = 0;
    if (typeof selectedSet.progress === 'number') {
        displayProgress = selectedSet.progress;
    }

    let submitLabel = 'Submit & Finish';
    if (hasMoreQuestions) {
        submitLabel = 'Submit & Next Question';
    }

    // Checks the selected choice, awards coins when right, updates mastery progress,
    // and advances to the next question or finishes the set.
    async function handleSubmitAnswer() {
        if (!selectedAnswer) {
            alert('Please select an answer first!');
            return;
        }

        const isCorrect = selectedAnswer === currentQ.answer;
        let nextCorrectCount = correctCount;
        if (isCorrect) {
            nextCorrectCount = correctCount + 1;
        }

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
        let existingProgress = 0;
        if (typeof selectedSet.progress === 'number') {
            existingProgress = selectedSet.progress;
        }
        const nextProgress = Math.max(existingProgress, computedProgress);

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
                Mastery Progress: {displayProgress}%
            </p>

            <div className="choices-list">
                {choices.map((choice, idx) => {
                    let buttonClass = 'choice-btn';
                    if (selectedAnswer === choice) {
                        buttonClass = 'choice-btn choice-btn--selected';
                    }

                    return (
                        <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedAnswer(choice)}
                            className={buttonClass}
                        >
                            {choice}
                        </button>
                    );
                })}
            </div>

            <button
                type="button"
                onClick={handleSubmitAnswer}
                className="btn btn--md btn--green"
            >
                {submitLabel}
            </button>
        </div>
    );
}