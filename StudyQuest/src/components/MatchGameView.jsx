import { useEffect, useState } from 'react';

// Builds and shuffles paired Question and Answer cards from a study set.
function buildShuffledCards(studySet) {
  if (!studySet || !Array.isArray(studySet.questions)) {
    return [];
  }

  const rawCards = [];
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

  // Shuffle with a sort comparator using if / else (no ternary).
  const shuffled = rawCards.slice();
  shuffled.sort(() => {
    const r = Math.random();
    if (r < 0.5) {
      return -1;
    }
    return 1;
  });

  return shuffled;
}

// Matching Card Game component using state, effect cleanup, and if / else logic.
export default function MatchGameView({
  selectedSet,
  onEarnCoins,
  onUpdateProgress,
  onGoToSets
}) {
  const [activeSetId, setActiveSetId] = useState(null);
  const [cards, setCards] = useState([]);
  const [flippedIds, setFlippedIds] = useState([]);
  const [matchedIds, setMatchedIds] = useState([]);
  const [moves, setMoves] = useState(0);
  const [rewarded, setRewarded] = useState(false);

  // Only reset the board when switching to a different study set ID.
  useEffect(() => {
    if (!selectedSet) {
      setActiveSetId(null);
      setCards([]);
      setFlippedIds([]);
      setMatchedIds([]);
      setMoves(0);
      setRewarded(false);
      return;
    }

    if (String(selectedSet.id) !== String(activeSetId)) {
      setActiveSetId(selectedSet.id);
      setCards(buildShuffledCards(selectedSet));
      setFlippedIds([]);
      setMatchedIds([]);
      setMoves(0);
      setRewarded(false);
    }
  }, [selectedSet, activeSetId]);

  // Checks two flipped cards and resets non-matching cards after a short delay.
  useEffect(() => {
    if (flippedIds.length !== 2) {
      return;
    }

    const firstCard = cards.find(c => c.cardId === flippedIds[0]);
    const secondCard = cards.find(c => c.cardId === flippedIds[1]);

    if (!firstCard || !secondCard) {
      setFlippedIds([]);
      return;
    }

    if (firstCard.pairKey === secondCard.pairKey && firstCard.kind !== secondCard.kind) {
      setMatchedIds(prev => [...prev, firstCard.cardId, secondCard.cardId]);
      setFlippedIds([]);
      return;
    }

    const timerId = setTimeout(() => {
      setFlippedIds([]);
    }, 900);

    return () => {
      clearTimeout(timerId);
    };
  }, [flippedIds, cards]);

  // Awards coins and updates mastery progress once all cards are matched.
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

  function handleRestart() {
    setCards(buildShuffledCards(selectedSet));
    setFlippedIds([]);
    setMatchedIds([]);
    setMoves(0);
    setRewarded(false);
  }

  const allMatched = cards.length > 0 && matchedIds.length === cards.length;

  return (
    <div className="view-card">
      <h2>🃏 Matching Card Game — {selectedSet.title}</h2>
      <p className="muted-text">
        Moves: {moves} | Matched: {matchedIds.length / 2} / {cards.length / 2}
      </p>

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

      <div className="match-grid">
        {cards.map(card => {
          const isFlipped = flippedIds.includes(card.cardId);
          const isMatched = matchedIds.includes(card.cardId);
          const isFaceUp = isFlipped || isMatched;

          let cardClass = 'match-card';
          if (isMatched) {
            cardClass = 'match-card match-card--matched';
          } else if (isFlipped) {
            cardClass = 'match-card match-card--flipped';
          }

          let displayText = 'Tap to Reveal';
          if (isFaceUp) {
            displayText = card.text;
          }

          return (
            <button
              key={card.cardId}
              type="button"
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