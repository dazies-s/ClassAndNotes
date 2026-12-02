import { useEffect, useState } from 'react';
import './App.css';
import Navbar from './components/Navbar';
import WelcomeView from './components/WelcomeView';
import StreakTracker from './components/StreakTracker';
import DashboardView from './components/DashboardView';
import StudySetsView from './components/StudySetsView';
import SetFormView from './components/SetFormView';
import GameView from './components/GameView';
import MatchGameView from './components/MatchGameView';
import ShopView from './components/ShopView';
import InventoryView from './components/InventoryView';
import ProfileView from './components/ProfileView';
import { shopItems } from './data/mockData';

// App holds shared state and communicates with Express + PostgreSQL via /api routes.
export default function App() {
  // Tracks the active view ('welcome' until a user logs in or creates an account).
  const [activeView, setActiveView] = useState('welcome');

  // Tracks the signed-in user's ID; null means no user is signed in yet.
  const [userId, setUserId] = useState(null);

  // Holds the signed-in user's profile and study sets in React state.
  const [profile, setProfile] = useState(null);
  const [studySets, setStudySets] = useState([]);

  // Tracks the active study set, the set being edited, and current question index.
  const [selectedSetId, setSelectedSetId] = useState(null);
  const [editingSet, setEditingSet] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);

  // Tracks loading state and any request error messages.
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetches the signed-in user's profile and study sets whenever userId changes.
  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setStudySets([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadUserData() {
      setLoading(true);
      try {
        const [profileRes, setsRes] = await Promise.all([
          fetch(`/api/profile/${userId}`, { signal: controller.signal }),
          fetch(`/api/study-sets?userId=${userId}`, { signal: controller.signal })
        ]);

        // Check response.ok because fetch() does not reject on 4xx or 5xx responses.
        if (!profileRes.ok) throw new Error('Unable to load profile');
        if (!setsRes.ok) throw new Error('Unable to load study sets');

        const profileData = await profileRes.json();
        const setsData = await setsRes.json();

        setProfile(profileData);
        setStudySets(setsData);
        setSelectedSetId(null);
        setEditingSet(null);
        setQuestionIndex(0);
        setActiveView('dashboard');
        setError('');
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    }

    loadUserData();

    return () => {
      controller.abort();
    };
  }, [userId]);

  // Sets the active userId when WelcomeView completes login or account creation.
  function handleAuthenticated(userProfile) {
    setProfile(userProfile);
    setUserId(userProfile.id);
  }

  // Logs out by clearing userId and returning to WelcomeView.
  function handleLogout() {
    setUserId(null);
    setProfile(null);
    setStudySets([]);
    setSelectedSetId(null);
    setEditingSet(null);
    setQuestionIndex(0);
    setError('');
    setActiveView('welcome');
  }

  // Finds the currently selected study set in state by comparing string IDs.
  let selectedSet = null;
  const foundSet = studySets.find(set => String(set.id) === String(selectedSetId));
  if (foundSet) {
    selectedSet = foundSet;
  }

  // Creates a new study set for userId (POST) or updates an existing set (PUT).
  async function handleSaveSet(setData, isEditing) {
    if (!userId) return;

    try {
      let url = '/api/study-sets';
      let method = 'POST';
      let payload = {
        ...setData,
        userId
      };

      if (isEditing) {
        url = `/api/study-sets/${setData.id}`;
        method = 'PUT';
        payload = setData;
      }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        if (isEditing) {
          throw new Error('Could not update study set');
        } else {
          throw new Error('Could not create study set');
        }
      }

      // Update React state only after the server confirms the change succeeded.
      const savedSet = await response.json();

      if (isEditing) {
        setStudySets(prev =>
          prev.map(item => {
            if (item.id === savedSet.id) {
              return savedSet;
            }
            return item;
          })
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
        prev.map(item => {
          if (item.id === updatedSet.id) {
            return updatedSet;
          }
          return item;
        })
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

  // Sends PATCH to /api/profile/:userId and updates local profile state.
  async function patchUserProfile(updates) {
    if (!userId) return null;

    const response = await fetch(`/api/profile/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });

    if (!response.ok) throw new Error('Could not update profile');

    const updatedProfile = await response.json();
    setProfile(updatedProfile);
    return updatedProfile;
  }

  // Sends PATCH to /api/profile/:userId to add earned coins for the active user.
  async function handleEarnCoins(amount) {
    if (!profile) return;

    try {
      await patchUserProfile({ coins: profile.coins + amount });
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  // Sends PATCH to /api/profile/:userId to equip an item already owned in inventory.
  async function handleEquipItem(item) {
    if (!profile) return;

    let rawCategory = '';
    if (item.category) {
      rawCategory = item.category;
    } else if (item.type) {
      rawCategory = item.type;
    }
    const category = rawCategory.toLowerCase();
    const updates = {};

    if (category === 'avatar') {
      updates.equippedAvatar = item.name;
    } else if (category === 'border') {
      updates.equippedBorder = item.name;
    }

    try {
      await patchUserProfile(updates);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  // Checks coin balance, adds the item to inventory, deducts coins, and equips it.
  async function handleBuyItem(item) {
    if (!profile) return;

    let currentInventory = [];
    if (Array.isArray(profile.inventory)) {
      currentInventory = profile.inventory;
    }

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

    let itemId = crypto.randomUUID();
    if (item.id !== undefined && item.id !== null) {
      itemId = item.id;
    }

    let itemCategory = 'Item';
    if (item.category) {
      itemCategory = item.category;
    } else if (item.type) {
      itemCategory = item.type;
    }

    const category = itemCategory.toLowerCase();
    const nextItem = {
      id: itemId,
      name: item.name,
      category: itemCategory,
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
      await patchUserProfile(updates);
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

  // Starts the matching card game for the selected study set.
  function handleStartMatch(set) {
    setSelectedSetId(set.id);
    setActiveView('matchGame');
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

  let currentCoins = 0;
  let currentUsername = '';
  if (profile) {
    currentCoins = profile.coins;
    currentUsername = profile.username;
  }

  const showWelcome = !loading && (!profile || activeView === 'welcome');
  const showAuthenticatedViews = !loading && profile && activeView !== 'welcome';

  return (
    <div className="app-shell">
      {/* Syncs the signed-in user's daily login streak once loaded. */}
      {profile && (
        <StreakTracker
          profile={profile}
          loading={loading}
          onProfileSynced={setProfile}
        />
      )}

      <Navbar
        activeView={activeView}
        onSelectView={setActiveView}
        coins={currentCoins}
        username={currentUsername}
        onLogout={handleLogout}
      />

      <main className="main-content">
        {/* Shows an alert message if a backend request fails. */}
        {error && (
          <p role="alert" className="error-banner">
            {error}
          </p>
        )}

        {/* Shows a loading message while fetching user data. */}
        {loading && (
          <div className="view-card">
            <p className="muted-text">Loading StudyQuest data...</p>
          </div>
        )}

        {/* Gates behind WelcomeView until a user logs in or creates an account. */}
        {showWelcome && (
          <WelcomeView onAuthenticated={handleAuthenticated} />
        )}

        {/* Renders the active view for the signed-in user. */}
        {showAuthenticatedViews && (
          <>
            {activeView === 'dashboard' && (
              <DashboardView
                profile={profile}
                studySets={studySets}
                onStudySet={handleStartStudy}
                onPlayFromDashboard={handlePlayFromDashboard}
              />
            )}

            {activeView === 'studySets' && (
              <StudySetsView
                studySets={studySets}
                onStudySet={handleStartStudy}
                onMatchSet={handleStartMatch}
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
                studySets={studySets}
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

            {activeView === 'matchGame' && (
              <MatchGameView
                selectedSet={selectedSet}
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