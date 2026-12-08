import { useEffect, useState } from 'react';

// Helper function that returns a shuffled copy of the answer choices array
// so the correct answer appears in a randomized position each round.
function shuffleChoices(items) {
    // Copy the array first so the original input array is not mutated.
    const copy = items.slice();
    // Sort using a random comparator with if / else so elements swap unpredictably.
    copy.sort(() => {
        const r = Math.random();
        if (r < 0.5) {
            return -1;
        }
        return 1;
    });
    return copy;
}

// Helper function that gathers up to 4 unique answer choices for the current question.
// It always includes the real answer, then fills the remaining slots with wrong answers
// pulled from other questions in the same set (and other study sets if needed).
function buildRandomizedChoices(currentQ, selectedSet, studySets) {
    // Return an empty list if there is no active question to build choices for.
    if (!currentQ) {
        return [];
    }

    const options = [];
    // Add the current question's actual answer first so it is guaranteed to be an option.
    const correctAnswer = String(currentQ.answer || '').trim();
    if (correctAnswer) {
        options.push(correctAnswer);
    }

    // Loop through other questions in the active study set to collect unique distractors
    // until we reach 4 total answer choices.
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

    // If the active study set had fewer than 4 unique answers, pull additional answers
    // from the user's other study sets so the player still gets up to 4 choices.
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

    // Shuffle the collected options so the correct answer is not always in the first slot.
    return shuffleChoices(options);
}

// GameView renders the multiple-choice quiz arena for a selected study set.
// It tracks the player's selected option and session score, checks answers,
// and calls App.jsx handlers to award coins, save progress, and advance questions.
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
    // Stores the text of the choice button currently highlighted by the user.
    const [selectedAnswer, setSelectedAnswer] = useState('');

    // Stores the wrong answer choice to flash red when submitted incorrectly.
    const [wrongAnswer, setWrongAnswer] = useState('');

    // Prevents double-submitting while the wrong-answer flash/feedback runs.
    const [isEvaluating, setIsEvaluating] = useState(false);

    // Counts how many questions the player has answered correctly in this session.
    const [correctCount, setCorrectCount] = useState(0);

    // Stores the randomized array of up to 4 answer buttons for the current question.
    const [choices, setChoices] = useState([]);

    // Safely extract the active study set's ID so effects can watch for set switches.
    let selectedSetId = null;
    if (selectedSet) {
        selectedSetId = selectedSet.id;
    }

    // Resets the session score and clears any selected choice whenever the user
    // switches to a different study set.
    useEffect(() => {
        setCorrectCount(0);
        setSelectedAnswer('');
        setWrongAnswer('');
        setIsEvaluating(false);
    }, [selectedSetId]);

    // Safely look up the active question object at questionIndex inside selectedSet.
    let currentQ = null;
    if (selectedSet && Array.isArray(selectedSet.questions) && selectedSet.questions[questionIndex]) {
        currentQ = selectedSet.questions[questionIndex];
    }

    // Rebuilds and shuffles the 4 answer choices and clears the previous selection
    // whenever the active question or study set changes.
    useEffect(() => {
        const nextChoices = buildRandomizedChoices(currentQ, selectedSet, studySets);
        setChoices(nextChoices);
        setSelectedAnswer('');
        setWrongAnswer('');
        setIsEvaluating(false);
    }, [currentQ, selectedSet, studySets]);

    // Fallback screen shown if the user opens GameView without selecting a valid set
    // or if the selected study set has no questions yet.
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

    // Compute total question count and whether more questions follow this one.
    const totalQuestions = selectedSet.questions.length;
    const hasMoreQuestions = questionIndex + 1 < totalQuestions;

    // Safely read the set's current mastery percentage for display.
    let displayProgress = 0;
    if (typeof selectedSet.progress === 'number') {
        displayProgress = selectedSet.progress;
    }

    // Adjust the submit button text depending on whether this is the final question.
    let submitLabel = 'Submit & Finish';
    if (hasMoreQuestions) {
        submitLabel = 'Submit & Next Question';
    }

    // Validates the player's selected choice, awards 30 coins on a right answer,
    // updates mastery progress in PostgreSQL via App.jsx, and moves to the next question
    // or finishes the round.
    async function handleSubmitAnswer() {
        // Ignore clicks while a wrong-answer flash is already playing.
        if (isEvaluating) {
            return;
        }

        // Prevent submitting before the player clicks one of the choice buttons.
        if (!selectedAnswer) {
            alert('Please select an answer first!');
            return;
        }

        // Compare the chosen button text against the current question's correct answer.
        const isCorrect = selectedAnswer === currentQ.answer;
        let nextCorrectCount = correctCount;
        if (isCorrect) {
            nextCorrectCount = correctCount + 1;
        }

        // If correct, increment session score, award 30 coins via PATCH /api/profile,
        // and notify the player; otherwise flash the chosen wrong answer red first.
        if (isCorrect) {
            setCorrectCount(nextCorrectCount);
            if (onEarnCoins) {
                await onEarnCoins(30);
            }
            alert('Correct! +30 Coins earned!');
        } else {
            // Highlight and flash the selected wrong choice red before showing the alert.
            setWrongAnswer(selectedAnswer);
            setIsEvaluating(true);
            await new Promise(resolve => setTimeout(resolve, 450));
            alert(`Wrong answer! Correct answer: ${currentQ.answer}`);
            setWrongAnswer('');
            setIsEvaluating(false);
        }

        // Calculate mastery percentage from correct answers so far and keep the
        // highest progress reached on this set so re-playing doesn't wipe it out.
        const computedProgress = (nextCorrectCount / totalQuestions) * 100;
        let existingProgress = 0;
        if (typeof selectedSet.progress === 'number') {
            existingProgress = selectedSet.progress;
        }
        const nextProgress = Math.max(existingProgress, computedProgress);

        // Persist the updated mastery percentage to the backend database.
        if (onUpdateProgress) {
            await onUpdateProgress(selectedSet.id, nextProgress);
        }

        // Clear the highlighted choice before advancing or ending the session.
        setSelectedAnswer('');

        // Advance to the next question index, or reset and return to Study Sets on completion.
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
            {/* Displays the active study set title, current question prompt, and mastery progress */}
            <h2>🎮 {selectedSet.title} Arena</h2>
            <p className="muted-text">
                Question {questionIndex + 1} of {totalQuestions}: {currentQ.question}
            </p>
            <p className="muted-text">
                Mastery Progress: {displayProgress}%
            </p>

            {/* Renders each randomized answer option as a selectable button */}
            <div className="choices-list">
                {choices.map((choice, idx) => {
                    let buttonClass = 'choice-btn';
                    // Apply red flash class when this option was submitted as wrong.
                    if (wrongAnswer === choice) {
                        buttonClass = 'choice-btn choice-btn--wrong';
                    } else if (selectedAnswer === choice) {
                        buttonClass = 'choice-btn choice-btn--selected';
                    }

                    return (
                        <button
                            key={idx}
                            type="button"
                            // Marks this option as the player's currently selected answer and clears any prior red flash
                            onClick={() => {
                                setWrongAnswer('');
                                setSelectedAnswer(choice);
                            }}
                            className={buttonClass}
                        >
                            {choice}
                        </button>
                    );
                })}
            </div>

            {/* Submits the selected choice to check correctness, award coins, and advance */}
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