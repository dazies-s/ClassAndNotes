// Navbar receives activeView, onSelectView, and coins from App.jsx
// so users can switch views and see their current coin balance.
export default function Navbar({
  activeView,
  onSelectView,
  coins
}) {
  // Navigation tabs matching the view names checked in App.jsx
  const navItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'studySets', label: 'Study/Edit Sets' },
    { id: 'shop', label: 'Shop' },
    { id: 'inventory', label: 'Inventory' },
    { id: 'profile', label: 'Profile' }
  ];

  return (
    <nav className="navbar">
      <h2 className="navbar-title">📚 StudyQuest</h2>

      <div>
        {/* Render each navigation button and update activeView in App.jsx */}
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => onSelectView(item.id)}
            className={`nav-btn ${
              activeView === item.id ? 'nav-btn--active' : ''
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Shows current coins from profile state */}
      <div className="coin-badge">
        🪙 {coins} Coins
      </div>
    </nav>
  );
}