import { useEffect, useState } from 'react';
import './App.css';
import Navbar from './components/Navbar';
import DashboardView from './components/DashboardView';
import StudySetsView from './components/StudySetsView';
import SetFormView from './components/SetFormView';
import GameView from './components/GameView';
import ShopView from './components/ShopView';
import InventoryView from './components/InventoryView';
import ProfileView from './components/ProfileView';
import { shopItems } from './data/mockData';

// App renders the StudyQuest interface in the browser and communicates with
// the Express backend so changes persist to JSON files across refreshes.
export default function App() {
  // Tracks which screen/view is currently active.
  const [activeView, setActiveView] = useState('dashboard');

  // Holds study sets and profile data in React state during the session.
  // Refreshing the browser resets useState, so initial data comes from the backend.
  const [studySets, setStudySets] = useState([]);
  const [profile, setProfile] = useState({
    username: 'Scholar',
    streak: 0,
    coins: 0,
    equippedAvatar: 'Wizard Hat',
    equippedBorder: 'Bronze Frame',
    inventory: []
  });

  // Tracks the active study set, the set being edited, and current question index.
  const [selectedSetId, setSelectedSetId] = useState(null);
  const [editingSet, setEditingSet] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);

  // Tracks loading state and any request error messages.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Loads study sets and profile from Express on initial mount via /api routes.
  useEffect(() => {
    async function loadInitialData() {
      try {
        const [setsRes, profileRes] = await Promise.all([
          fetch('/api/study-sets'),
          fetch('/api/profile')
        ]);

        // Check response.ok because fetch() does not reject on 4xx or 5xx responses.
        if (!setsRes.ok) throw new Error('Unable to load study sets');
        if (!profileRes.ok) throw new Error('Unable to load profile');

        const setsData = await setsRes.json();
        const profileData = await profileRes.json();

        setStudySets(setsData);
        setProfile(profileData);
        setError('');
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();
  }, []);

  // Matches the currently selected study set ID against studySets in state.
  const selectedSet =
    studySets.find(set => String(set.id) === String(selectedSetId)) || null;

  // Creates a new study set (POST) or updates an existing set (PUT) on the backend.
  async function handleSaveSet(setData, isEditing) {
    try {
      const url = isEditing
        ? `/api/study-sets/${setData.id}`
        : '/api/study-sets';
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(setData)
      });

      if (!response.ok) {
        throw new Error(
          isEditing ? 'Could not update study set' : 'Could not create study set'
        );
      }

      // Update React state only after the server confirms the change succeeded.
      const savedSet = await response.json();

      if (isEditing) {
        setStudySets(prev =>
          prev.map(item => (item.id === savedSet.id ? savedSet : item))
        );
      } else {
        setStudySets(prev => [...prev, savedSet]);
      }

      setEditingSet(null);
      setError('');
      setActiveView('studySets');
    } catch (err) {
      setError(err.message);
    }
  }

  // Updates a study set's mastery progress on the server via PUT and syncs state.
  async function handleUpdateProgress(setId, nextProgress) {
    const targetSet = studySets.find(set => String(set.id) === String(setId));
    if (!targetSet) return;

    const clampedProgress = Math.max(0, Math.min(100, Math.round(nextProgress)));

    try {
      const response = await fetch(`/api/study-sets/${setId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: targetSet.id,
          title: targetSet.title,
          category: targetSet.category,
          progress: clampedProgress,
          questions: targetSet.questions
        })
      });

      if (!response.ok) throw new Error('Could not update study set progress');

      const updatedSet = await response.json();
      setStudySets(prev =>
        prev.map(item => (item.id === updatedSet.id ? updatedSet : item))
      );
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  // Deletes a study set via DELETE and removes it from state on success.
  async function handleDeleteSet(setId) {
    try {
      const response = await fetch(`/api/study-sets/${setId}`, {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Could not delete study set');

      // A 204 DELETE response returns no body, so update state directly.
      setStudySets(prev => prev.filter(item => item.id !== setId));
      if (String(selectedSetId) === String(setId)) {
        setSelectedSetId(null);
      }
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  // Sends PATCH to /api/profile to add earned coins and persist them on disk.
  async function handleEarnCoins(amount) {
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coins: profile.coins + amount })
      });

      if (!response.ok) throw new Error('Could not update coins');

      const updatedProfile = await response.json();
      setProfile(updatedProfile);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  // Sends PATCH to /api/profile to equip an item already owned in inventory.
  async function handleEquipItem(item) {
    const category = (item.category || item.type || '').toLowerCase();
    const updates = {};

    if (category === 'avatar') {
      updates.equippedAvatar = item.name;
    } else if (category === 'border') {
      updates.equippedBorder = item.name;
    }

    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });

      if (!response.ok) throw new Error('Could not equip item');

      const updatedProfile = await response.json();
      setProfile(updatedProfile);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  // Checks coin balance, adds the item to inventory, deducts coins, and equips it.
  async function handleBuyItem(item) {
    const currentInventory = Array.isArray(profile.inventory)
      ? profile.inventory
      : [];
    const alreadyOwned = currentInventory.some(
      owned => owned.name === item.name
    );

    if (alreadyOwned) {
      await handleEquipItem(item);
      alert(`${item.name} is already in your inventory — equipped it!`);
      return;
    }

    if (profile.coins < item.price) {
      alert('Not enough coins!');
      return;
    }

    const category = (item.category || item.type || '').toLowerCase();
    const nextItem = {
      id: item.id ?? `item-${Date.now()}`,
      name: item.name,
      category: item.category || item.type || 'Item',
      color: item.color
    };

    const updates = {
      coins: profile.coins - item.price,
      inventory: [...currentInventory, nextItem]
    };

    if (category === 'avatar') {
      updates.equippedAvatar = item.name;
    } else if (category === 'border') {
      updates.equippedBorder = item.name;
    }

    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });

      if (!response.ok) throw new Error('Could not complete purchase');

      const updatedProfile = await response.json();
      setProfile(updatedProfile);
      setError('');
      alert(`Purchased ${item.name}!`);
    } catch (err) {
      setError(err.message);
    }
  }

  // Starts playing a study set from question 0.
  function handleStartStudy(set) {
    setSelectedSetId(set.id);
    setQuestionIndex(0);
    setActiveView('game');
  }

  // Opens the edit form for the selected study set.
  function handleStartEdit(set) {
    setEditingSet(set);
    setActiveView('editSet');
  }

  // Starts the game from the dashboard using the first study set if available.
  function handlePlayFromDashboard() {
    if (studySets.length > 0) {
      setSelectedSetId(studySets[0].id);
      setQuestionIndex(0);
    }
    setActiveView('game');
  }

  return (
    <div className="app-shell">
      <Navbar
        activeView={activeView}
        onSelectView={setActiveView}
        coins={profile.coins}
      />

      <main className="main-content">
        {/* Shows an alert message if a backend request fails. */}
        {error && (
          <p role="alert" className="error-banner">
            {error}
          </p>
        )}

        {/* Shows a loading message until initial GET requests complete. */}
        {loading ? (
          <div className="view-card">
            <p className="muted-text">Loading StudyQuest data...</p>
          </div>
        ) : (
          <>
            {activeView === 'dashboard' && (
              <DashboardView
                profile={profile}
                studySets={studySets}
                onStudySet={handleStartStudy}
              />
            )}

            {activeView === 'studySets' && (
              <StudySetsView
                studySets={studySets}
                onStudySet={handleStartStudy}
                onEditSet={handleStartEdit}
                onDeleteSet={handleDeleteSet}
                onSelectView={setActiveView}
              />
            )}

            {activeView === 'createSet' && (
              <SetFormView
                mode="create"
                initialSet={null}
                onSaveSet={handleSaveSet}
                onCancel={() => setActiveView('studySets')}
              />
            )}

            {activeView === 'editSet' && (
              <SetFormView
                mode="edit"
                initialSet={editingSet}
                onSaveSet={handleSaveSet}
                onCancel={() => {
                  setEditingSet(null);
                  setActiveView('studySets');
                }}
              />
            )}

            {activeView === 'game' && (
              <GameView
                selectedSet={selectedSet}
                questionIndex={questionIndex}
                onNextQuestion={() => setQuestionIndex(prev => prev + 1)}
                onFinishGame={() => {
                  setQuestionIndex(0);
                  setActiveView('studySets');
                }}
                onEarnCoins={handleEarnCoins}
                onUpdateProgress={handleUpdateProgress}
                onGoToSets={() => setActiveView('studySets')}
              />
            )}

            {activeView === 'shop' && (
              <ShopView
                shopItems={shopItems}
                profile={profile}
                onBuyItem={handleBuyItem}
              />
            )}

            {activeView === 'inventory' && (
              <InventoryView
                profile={profile}
                onEquipItem={handleEquipItem}
                onGoToShop={() => setActiveView('shop')}
                onBackToProfile={() => setActiveView('profile')}
              />
            )}

            {activeView === 'profile' && (
              <ProfileView
                profile={profile}
                studySets={studySets}
                onGoToInventory={() => setActiveView('inventory')}
                onGoToShop={() => setActiveView('shop')}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}