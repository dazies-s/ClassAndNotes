// Navbar receives activeView, onSelectView, coins, username, and onLogout from App.jsx
// so signed-in users can switch views, see their coin balance, and log out.
export default function Navbar({
  activeView,
  onSelectView,
  coins,
  username,
  onLogout
}) {
  // Study navigation tabs grouped near the logo
  const studyItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'studySets', label: 'Study/Edit Sets' }
  ];

  // Account & cosmetic navigation tabs grouped on the right side
  const accountItems = [
    { id: 'shop', label: 'Shop' },
    { id: 'inventory', label: 'Inventory' },
    { id: 'profile', label: 'Profile' }
  ];

  return (
    <nav className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <h2 className="navbar-title">📚 StudyQuest</h2>

        {/* Study tabs near the logo */}
        {username && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {studyItems.map(item => {
              let buttonClass = 'nav-btn';
              if (activeView === item.id) {
                buttonClass = 'nav-btn nav-btn--active';
              }

              return (
                <button
                  key={item.id}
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

      {/* Account tabs, Log Out button, and separate coin badge on the right */}
      {username && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {accountItems.map(item => {
            let buttonClass = 'nav-btn';
            if (activeView === item.id) {
              buttonClass = 'nav-btn nav-btn--active';
            }

            return (
              <button
                key={item.id}
                onClick={() => onSelectView(item.id)}
                className={buttonClass}
              >
                {item.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onLogout}
            className="nav-btn"
          >
            Log Out
          </button>

          <div className="coin-badge">
            🪙 {coins} Coins
          </div>
        </div>
      )}

      {/* Message shown on the Welcome screen before a user signs in */}
      {!username && (
        <span className="muted-text">Sign in to begin</span>
      )}
    </nav>
  );
}