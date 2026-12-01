import { shopItems } from '../data/mockData';

// Maps avatar names to display art shown in the profile showcase
const AVATAR_ART = {
    'Wizard Hat': '🧙‍♂️',
    'Cool Glasses': '🤓'
};

// Returns the color for a border item from shopItems, or a bronze color for bronze borders
function getBorderColor(borderName, borderItem) {
    if (borderItem?.color) return borderItem.color;
    if (String(borderName).toLowerCase().includes('bronze')) return '#cd7f32';
    return 'var(--color-gold)';
}

// Displays the player's equipped avatar and border showcase, coins, navigation
// buttons to Inventory and Shop, and study set mastery progress.
export default function ProfileView({
    profile,
    studySets,
    onGoToInventory,
    onGoToShop
}) {
    // Read equipped values and study sets safely from props
    const equippedAvatar = profile?.equippedAvatar || 'Wizard Hat';
    const equippedBorder = profile?.equippedBorder || 'Bronze Frame';
    const sets = Array.isArray(studySets) ? studySets : [];

    // Match equipped items against shopItems to read their color field
    const avatarItem = shopItems.find(item => item.name === equippedAvatar);
    const borderItem = shopItems.find(item => item.name === equippedBorder);

    const avatarColor = avatarItem?.color || 'var(--color-purple)';
    const borderColor = getBorderColor(equippedBorder, borderItem);
    const avatarArt = AVATAR_ART[equippedAvatar] || '✨';

    return (
        <div className="view-card">
            <div className="view-header">
                <h2>👤 Player Profile & Progression</h2>

                <div className="set-actions">
                    {onGoToInventory && (
                        <button
                            type="button"
                            onClick={onGoToInventory}
                            className="btn btn--sm btn--purple"
                        >
                            Open Inventory
                        </button>
                    )}
                    {onGoToShop && (
                        <button
                            type="button"
                            onClick={onGoToShop}
                            className="btn btn--sm btn--blue"
                        >
                            Go to Shop
                        </button>
                    )}
                </div>
            </div>

            {/* Showcases the equipped avatar art inside the equipped border color */}
            <div className="profile-header">
                <div
                    className="avatar-showcase"
                    style={{ borderColor }}
                >
                    <div
                        className="avatar-badge"
                        style={{ borderColor: avatarColor, fontSize: '3rem' }}
                    >
                        {avatarArt}
                    </div>
                </div>

                <div>
                    <h3>{profile?.username}</h3>
                    <p className="equipped-text">
                        Equipped Avatar: {equippedAvatar}
                    </p>
                    <p className="equipped-text">
                        Equipped Border: {equippedBorder}
                    </p>
                    <p>Coins Available: 🪙 {profile?.coins ?? 0}</p>
                </div>
            </div>

            <h3 className="progress-heading">
                Study Set Progress
            </h3>

            {/* Render each study set's mastery percentage */}
            {sets.map(set => (
                <div
                    key={set.id}
                    className="progress-card"
                >
                    <div className="progress-row">
                        <span>{set.title}</span>
                        <span className="mastery-text">
                            {set.progress}% Mastered
                        </span>
                    </div>
                </div>
            ))}
        </div>
    );
}