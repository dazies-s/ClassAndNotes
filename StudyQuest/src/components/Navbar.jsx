// Navbar renders the top navigation bar across StudyQuest.
// It receives activeView, onSelectView, coins, username, and onLogout from App.jsx
// so signed-in users can switch between views, see their coin balance, and log out.
export default function Navbar({
  activeView,
  onSelectView,
  coins,
  username,
  onLogout
}) {
  // Navigation tabs for core study and set-management views, grouped on the left
  const studyItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'studySets', label: 'Study/Edit Sets' }
  ];

  // Navigation tabs for cosmetics, inventory, and user profile views, grouped on the right
  const accountItems = [
    { id: 'shop', label: 'Shop' },
    { id: 'inventory', label: 'Inventory' },
    { id: 'profile', label: 'Profile' }
  ];

  return (
    <nav className="navbar">
      {/* Left side of the navbar: StudyQuest brand title and study-related view buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <h2 className="navbar-title">📚 StudyQuest</h2>

        {/* Render study navigation buttons only once a user is signed in */}
        {username && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {studyItems.map(item => {
              // Highlight the tab matching the currently active view in App.jsx
              let buttonClass = 'nav-btn';
              if (activeView === item.id) {
                buttonClass = 'nav-btn nav-btn--active';
              }

              return (
                <button
                  key={item.id}
                  // Switches activeView in App.jsx to this tab's view ID
                  onClick={() => onSelectView(item.id)}
                  className={buttonClass}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right side of the navbar: account/shop tabs, Log Out button, and coin counter
          shown when a user is signed in */}
      {username && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {accountItems.map(item => {
            // Highlight the active account/shop/inventory/profile tab
            let buttonClass = 'nav-btn';
            if (activeView === item.id) {
              buttonClass = 'nav-btn nav-btn--active';
            }

            return (
              <button
                key={item.id}
                // Navigates to the selected account or shop view
                onClick={() => onSelectView(item.id)}
                className={buttonClass}
              >
                {item.label}
              </button>
            );
          })}

          {/* Signs the current user out and returns to WelcomeView */}
          <button
            type="button"
            onClick={onLogout}
            className="nav-btn"
          >
            Log Out
          </button>

          {/* Displays the signed-in user's current coin balance */}
          <div className="coin-badge">
            🪙 {coins} Coins
          </div>
        </div>
      )}

      {/* Prompt shown on the Welcome screen while no user is signed in */}
      {!username && (
        <span className="muted-text">Sign in to begin</span>
      )}
    </nav>
  );
}