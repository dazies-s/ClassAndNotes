import { useEffect, useState } from 'react';

// Helper function that shuffles an array evenly without mutating the original input array.
function shuffleDeck(items) {
  const deck = items.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = deck[i];
    deck[i] = deck[j];
    deck[j] = temp;
  }
  return deck;
}

// Helper function that turns a study set's questions into paired Question and Answer cards
// and shuffles them so players have to match prompts to their corresponding answers.
function buildShuffledCards(studySet) {
  // Return an empty deck if no study set or questions array is available.
  if (!studySet || !Array.isArray(studySet.questions)) {
    return [];
  }

  const rawCards = [];
  // Create two cards (one Question card and one Answer card) for each question
  // in the study set, sharing a pairKey so matching logic can verify pairs.
  studySet.questions.forEach((q, idx) => {
    let pairKey = `pair-${idx}`;
    if (q.id) {
      pairKey = String(q.id);
    }

    rawCards.push({
      cardId: `${pairKey}-q`,
      pairKey,
      kind: 'Question',
      text: q.question
    });

    rawCards.push({
      cardId: `${pairKey}-a`,
      pairKey,
      kind: 'Answer',
      text: q.answer
    });
  });

  // Run two shuffle passes so pairs are thoroughly scattered across the board.
  const firstPass = shuffleDeck(rawCards);
  return shuffleDeck(firstPass);
}

// MatchGameView renders the interactive memory/matching card game for a selected study set.
// It tracks flipped and matched cards, move counts, and completion rewards (coins and
// mastery progress) delegated back to App.jsx.
export default function MatchGameView({
  selectedSet,
  onEarnCoins,
  onUpdateProgress,
  onGoToSets
}) {
  // Tracks which study set ID is currently loaded on the matching board.
  const [activeSetId, setActiveSetId] = useState(null);
  // Holds the shuffled list of Question and Answer cards for the active round.
  const [cards, setCards] = useState([]);
  // Tracks the cardIds of up to two face-up cards currently being compared.
  const [flippedIds, setFlippedIds] = useState([]);
  // Tracks cardIds of a non-matching pair so they flash red before flipping back.
  const [wrongIds, setWrongIds] = useState([]);
  // Tracks the cardIds of all pairs that have already been successfully matched.
  const [matchedIds, setMatchedIds] = useState([]);
  // Counts how many pair attempts (moves) the player has made in this round.
  const [moves, setMoves] = useState(0);
  // Ensures completion coins and mastery progress are awarded only once per round.
  const [rewarded, setRewarded] = useState(false);

  // Resets the board, score, and deck whenever the user switches to a different study set,
  // or clears state if no study set is selected.
  useEffect(() => {
    if (!selectedSet) {
      setActiveSetId(null);
      setCards([]);
      setFlippedIds([]);
      setWrongIds([]);
      setMatchedIds([]);
      setMoves(0);
      setRewarded(false);
      return;
    }

    if (String(selectedSet.id) !== String(activeSetId)) {
      setActiveSetId(selectedSet.id);
      setCards(buildShuffledCards(selectedSet));
      setFlippedIds([]);
      setWrongIds([]);
      setMatchedIds([]);
      setMoves(0);
      setRewarded(false);
    }
  }, [selectedSet, activeSetId]);

  // Evaluates two flipped cards: if one is a Question and one is its matching Answer
  // (same pairKey, different kind), they stay matched; otherwise they flash red and flip back after 900ms.
  useEffect(() => {
    if (flippedIds.length !== 2) {
      return;
    }

    const firstCard = cards.find(c => c.cardId === flippedIds[0]);
    const secondCard = cards.find(c => c.cardId === flippedIds[1]);

    // Guard against stale IDs if cards changed mid-flip.
    if (!firstCard || !secondCard) {
      setFlippedIds([]);
      setWrongIds([]);
      return;
    }

    // Check whether the two cards belong to the same question/answer pair.
    if (firstCard.pairKey === secondCard.pairKey && firstCard.kind !== secondCard.kind) {
      setMatchedIds(prev => [...prev, firstCard.cardId, secondCard.cardId]);
      setWrongIds([]);
      setFlippedIds([]);
      return;
    }

    // Mark both non-matching flipped cards as wrong so they flash red.
    setWrongIds([firstCard.cardId, secondCard.cardId]);

    // Schedule flipping mismatched cards back down and clean up the timer if unmounted
    // or if flippedIds changes early.
    const timerId = setTimeout(() => {
      setWrongIds([]);
      setFlippedIds([]);
    }, 900);

    return () => {
      clearTimeout(timerId);
    };
  }, [flippedIds, cards]);

  // Awards +25 coins and +20% mastery progress once every card in the deck is matched.
  useEffect(() => {
    if (cards.length === 0 || rewarded) {
      return;
    }

    if (matchedIds.length === cards.length) {
      setRewarded(true);
      if (onEarnCoins) {
        onEarnCoins(25);
      }
      if (onUpdateProgress && selectedSet) {
        let currentProgress = 0;
        if (typeof selectedSet.progress === 'number') {
          currentProgress = selectedSet.progress;
        }
        onUpdateProgress(selectedSet.id, currentProgress + 20);
      }
    }
  }, [matchedIds, cards, rewarded, onEarnCoins, onUpdateProgress, selectedSet]);

  // Fallback view prompting the user to pick a study set before starting the match game.
  if (!selectedSet) {
    return (
      <div className="view-card">
        <h2>🃏 Matching Card Game</h2>
        <p className="muted-text">Choose a study set first to start matching pairs.</p>
        <button type="button" onClick={onGoToSets} className="primary-btn">
          Go to Study Sets
        </button>
      </div>
    );
  }

  // Handles clicking a card: ignores clicks while two cards are already being checked
  // or on cards already flipped/matched, reveals the card, and increments moves on pair #2.
  function handleFlipCard(card) {
    if (flippedIds.length === 2) {
      return;
    }

    const alreadyFlipped = flippedIds.includes(card.cardId);
    const alreadyMatched = matchedIds.includes(card.cardId);
    if (alreadyFlipped || alreadyMatched) {
      return;
    }

    const nextFlipped = [...flippedIds, card.cardId];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves(prev => prev + 1);
    }
  }

  // Reshuffles the current study set's cards and resets moves, flips, and reward status
  // so the user can replay the matching round.
  function handleRestart() {
    setCards(buildShuffledCards(selectedSet));
    setFlippedIds([]);
    setWrongIds([]);
    setMatchedIds([]);
    setMoves(0);
    setRewarded(false);
  }

  // True once every card in the current deck has been matched.
  const allMatched = cards.length > 0 && matchedIds.length === cards.length;

  return (
    <div className="view-card">
      {/* Header showing the active study set title and live move/pair counters */}
      <h2>🃏 Matching Card Game — {selectedSet.title}</h2>
      <p className="muted-text">
        Moves: {moves} | Matched: {matchedIds.length / 2} / {cards.length / 2}
      </p>

      {/* Completion banner shown once all pairs are matched, with replay and navigation actions */}
      {allMatched && (
        <div className="view-card">
          <h3>🎉 All Pairs Matched!</h3>
          <p>You earned +25 coins and +20% mastery progress.</p>
          <button type="button" onClick={handleRestart} className="primary-btn">
            Play Again
          </button>{' '}
          <button type="button" onClick={onGoToSets} className="nav-btn">
            Back to Study Sets
          </button>
        </div>
      )}

      {/* Grid of selectable Question and Answer cards */}
      <div className="match-grid">
        {cards.map(card => {
          const isFlipped = flippedIds.includes(card.cardId);
          const isWrong = wrongIds.includes(card.cardId);
          const isMatched = matchedIds.includes(card.cardId);
          const isFaceUp = isFlipped || isMatched;

          // Choose CSS styling based on whether the card is matched, wrong, currently flipped, or face-down.
          let cardClass = 'match-card';
          if (isMatched) {
            cardClass = 'match-card match-card--matched';
          } else if (isWrong) {
            cardClass = 'match-card match-card--wrong';
          } else if (isFlipped) {
            cardClass = 'match-card match-card--flipped';
          }

          // Show the question or answer text when face-up, or a prompt label when hidden.
          let displayText = 'Tap to Reveal';
          if (isFaceUp) {
            displayText = card.text;
          }

          return (
            <button
              key={card.cardId}
              type="button"
              // Flips this card when clicked
              onClick={() => handleFlipCard(card)}
              className={cardClass}
            >
              <small>{card.kind}</small>
              <div>{displayText}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}