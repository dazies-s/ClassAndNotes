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
import { shopItems, starterItems } from './data/mockData';

// Helper that merges default starter cosmetics into inventory in React state
// without duplicating items already owned.
function mergeStarterInventory(rawInventory) {
  const baseInventory = Array.isArray(rawInventory) ? rawInventory : [];
  const merged = [...baseInventory];

  starterItems.forEach(starter => {
    const alreadyOwned = merged.some(owned => owned.name === starter.name);
    if (!alreadyOwned) {
      merged.push(starter);
    }
  });

  return merged;
}

// App is the top-level container for StudyQuest. It holds shared application state
// (authentication, active screen, user profile, study sets, active game/edit state,
// loading/error flags) and talks to the Express + PostgreSQL backend via /api routes.
export default function App() {
  // Tracks which screen is currently displayed ('welcome' until a user logs in or registers).
  const [activeView, setActiveView] = useState('welcome');

  // Stores the signed-in user's ID; null indicates no active authenticated session.
  const [userId, setUserId] = useState(null);

  // Holds the signed-in user's profile (coins, streak, inventory, equipped cosmetics)
  // and their list of study sets from PostgreSQL.
  const [profile, setProfile] = useState(null);
  const [studySets, setStudySets] = useState([]);

  // Tracks which study set is active for gameplay, which set is open in SetFormView for
  // editing, and the index of the current question in GameView.
  const [selectedSetId, setSelectedSetId] = useState(null);
  const [editingSet, setEditingSet] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);

  // Tracks whether data is currently being fetched and stores any user-facing error banner text.
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Runs whenever userId changes: clears user state when logged out, or fetches the
  // signed-in user's profile and study sets from the backend API in parallel.
  useEffect(() => {
    // Reset user data and stop loading if there is no signed-in userId.
    if (!userId) {
      setProfile(null);
      setStudySets([]);
      setLoading(false);
      return;
    }

    // AbortController cancels pending requests if userId changes or the component unmounts.
    const controller = new AbortController();

    // Fetches both /api/profile/:userId and /api/study-sets?userId=:userId together,
    // initializes session view state, and enters the dashboard on success.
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

        // Ensure default free starter items are present in profile inventory.
        setProfile({
          ...profileData,
          inventory: mergeStarterInventory(profileData.inventory)
        });
        setStudySets(setsData);
        setSelectedSetId(null);
        setEditingSet(null);
        setQuestionIndex(0);
        setActiveView('dashboard');
        setError('');
      } catch (err) {
        // Ignore intentional aborts during cleanup; surface real request/parse errors.
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    }

    loadUserData();

    // Cancel in-flight fetches if dependencies change or App unmounts.
    return () => {
      controller.abort();
    };
  }, [userId]);

  // Called by WelcomeView after login or account registration succeeds: stores the
  // returned user profile and sets userId to trigger initial data loading.
  function handleAuthenticated(userProfile) {
    // Include starter items right away on login/registration.
    setProfile({
      ...userProfile,
      inventory: mergeStarterInventory(userProfile.inventory)
    });
    setUserId(userProfile.id);
  }

  // Logs the user out by clearing all session, profile, study set, and error state
  // and switching activeView back to 'welcome'.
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

  // Resolves the currently selected study set object from studySets using string ID comparison
  // so gameplay views always see the latest version of that set.
  let selectedSet = null;
  const foundSet = studySets.find(set => String(set.id) === String(selectedSetId));
  if (foundSet) {
    selectedSet = foundSet;
  }

  // Creates a new study set for userId via POST /api/study-sets or updates an existing set
  // via PUT /api/study-sets/:id, then updates state and returns to StudySetsView.
  async function handleSaveSet(setData, isEditing) {
    if (!userId) return;

    try {
      let url = '/api/study-sets';
      let method = 'POST';
      let payload = {
        ...setData,
        userId
      };

      // Switch to PUT and target the specific set ID when editing an existing study set.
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

  // Clamps a study set's mastery percentage between 0 and 100, persists it to PostgreSQL
  // via PUT /api/study-sets/:id, and updates studySets state with the saved record.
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

  // Deletes a study set on the backend via DELETE /api/study-sets/:id, removes it from
  // studySets state, and clears selectedSetId if the deleted set was selected.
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

  // Shared helper that sends partial profile updates via PATCH /api/profile/:userId and
  // replaces local profile state with the updated profile returned by the server.
  async function patchUserProfile(updates) {
    if (!userId) return null;

    const response = await fetch(`/api/profile/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });

    if (!response.ok) throw new Error('Could not update profile');

    const updatedProfile = await response.json();
    // Preserve merged starter items on the returned profile state.
    const normalizedProfile = {
      ...updatedProfile,
      inventory: mergeStarterInventory(updatedProfile.inventory)
    };
    setProfile(normalizedProfile);
    return normalizedProfile;
  }

  // Adds earned coins (such as from quiz answers or matching games) to the user's profile
  // and persists the new balance via patchUserProfile.
  async function handleEarnCoins(amount) {
    if (!profile) return;

    try {
      await patchUserProfile({ coins: profile.coins + amount });
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  // Equips an owned avatar or border item from inventory by updating equippedAvatar or
  // equippedBorder on the user's profile via PATCH /api/profile/:userId.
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

    // Toggle between equipping the item and setting 'None' when already equipped.
    if (category === 'avatar') {
      updates.equippedAvatar = profile.equippedAvatar === item.name ? 'None' : item.name;
    } else if (category === 'border') {
      updates.equippedBorder = profile.equippedBorder === item.name ? 'None' : item.name;
    }

    try {
      await patchUserProfile(updates);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  // Handles buying a shop cosmetic: equips it immediately if already owned, checks that
  // the user has enough coins, deducts the price, appends the item to inventory, and equips it.
  async function handleBuyItem(item) {
    if (!profile) return;

    // Start from inventory including default starter items.
    const currentInventory = mergeStarterInventory(profile.inventory);

    // If the user already owns this item, equip it instead of charging coins again.
    const alreadyOwned = currentInventory.some(
      owned => owned.name === item.name
    );

    if (alreadyOwned) {
      await handleEquipItem(item);
      alert(`${item.name} is already in your inventory — equipped it!`);
      return;
    }

    // Ensure the user has enough coins to cover the item's price.
    if (profile.coins < item.price) {
      alert('Not enough coins!');
      return;
    }

    // Normalize item fields so the new inventory record has an ID, category, name, and color.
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

    // Automatically equip newly purchased avatars or borders.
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

  // Selects a study set, resets questionIndex to 0, and switches to the multiple-choice GameView.
  function handleStartStudy(set) {
    setSelectedSetId(set.id);
    setQuestionIndex(0);
    setActiveView('game');
  }

  // Selects a study set and switches to the Matching Card Game (MatchGameView).
  function handleStartMatch(set) {
    setSelectedSetId(set.id);
    setActiveView('matchGame');
  }

  // Loads a study set into editingSet and switches to SetFormView in edit mode.
  function handleStartEdit(set) {
    setEditingSet(set);
    setActiveView('editSet');
  }

  // Launches the quiz game from the dashboard using the first available study set if one exists.
  function handlePlayFromDashboard() {
    if (studySets.length > 0) {
      setSelectedSetId(studySets[0].id);
      setQuestionIndex(0);
    }
    setActiveView('game');
  }

  // Safely derive display values for Navbar from the current profile state.
  let currentCoins = 0;
  let currentUsername = '';
  if (profile) {
    currentCoins = profile.coins;
    currentUsername = profile.username;
  }

  // Gate rendering so WelcomeView shows when logged out (or on 'welcome') and
  // authenticated views render once loading finishes and a profile is loaded.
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

      {/* Top navigation bar displaying tabs, sign-out control, and live coin count */}
      <Navbar
        activeView={activeView}
        onSelectView={setActiveView}
        coins={currentCoins}
        username={currentUsername}
        onLogout={handleLogout}
      />

      {/* Main view area rendering banners, loading state, WelcomeView, or the active app view */}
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
            {/* Dashboard home view with streak, coins, and study set mastery progress */}
            {activeView === 'dashboard' && (
              <DashboardView
                profile={profile}
                studySets={studySets}
                onStudySet={handleStartStudy}
                onPlayFromDashboard={handlePlayFromDashboard}
              />
            )}

            {/* Study sets list view with create, study, match, edit, and delete actions */}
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

            {/* Create new study set form view */}
            {activeView === 'createSet' && (
              <SetFormView
                mode="create"
                initialSet={null}
                onSaveSet={handleSaveSet}
                onCancel={() => setActiveView('studySets')}
              />
            )}

            {/* Edit existing study set form view */}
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

            {/* Multiple-choice study quiz arena view */}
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

            {/* Interactive card-matching mini-game view */}
            {activeView === 'matchGame' && (
              <MatchGameView
                selectedSet={selectedSet}
                onEarnCoins={handleEarnCoins}
                onUpdateProgress={handleUpdateProgress}
                onGoToSets={() => setActiveView('studySets')}
              />
            )}

            {/* Cosmetic shop view for buying avatars and profile borders with coins */}
            {activeView === 'shop' && (
              <ShopView
                shopItems={shopItems}
                profile={profile}
                onBuyItem={handleBuyItem}
              />
            )}

            {/* User inventory view for inspecting owned cosmetics and equipping them */}
            {activeView === 'inventory' && (
              <InventoryView
                profile={profile}
                onEquipItem={handleEquipItem}
                onGoToShop={() => setActiveView('shop')}
                onBackToProfile={() => setActiveView('profile')}
              />
            )}

            {/* Player profile view showing equipped cosmetics, coins, and mastery progress */}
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