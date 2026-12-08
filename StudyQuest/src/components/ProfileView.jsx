import { shopItems, starterItems } from '../data/mockData';

// Lookup map that connects equipped avatar names to emoji display art
// rendered inside the profile showcase.
const AVATAR_ART = {
    'Wizard Hat': '🧙‍♂️',
    'Cool Glasses': '🤓'
};

// Helper function that resolves the display color for the user's equipped border.
// It checks the matched shop/starter item's color first, then checks whether the border name
// mentions "bronze", and otherwise falls back to the gold theme variable.
function getBorderColor(borderName, borderItem) {
    // Use a neutral grey border when unequipped ('None').
    if (!borderName || borderName === 'None') return 'var(--color-grey)';
    if (borderItem?.color) return borderItem.color;
    if (String(borderName).toLowerCase().includes('bronze')) return '#cd7f32';
    return 'var(--color-gold)';
}

// ProfileView renders the user's profile showcase, currently equipped avatar and border,
// coin balance, navigation shortcuts to Inventory and Shop, and study set mastery progress.
export default function ProfileView({
    profile,
    studySets,
    onGoToInventory,
    onGoToShop
}) {
    // Read equipped cosmetics and study sets safely from props with sensible defaults.
    // Respect explicit 'None' when the user has unequipped their avatar or border.
    const equippedAvatar = profile?.equippedAvatar ?? 'Wizard Hat';
    const equippedBorder = profile?.equippedBorder ?? 'Bronze Frame';
    const sets = Array.isArray(studySets) ? studySets : [];

    // Combine starter items and shop items so colors resolve for both default and purchased items.
    const allCosmetics = [...starterItems, ...shopItems];

    // Look up the equipped avatar and border in allCosmetics so their configured colors
    // can style the profile badge and showcase border.
    const avatarItem = allCosmetics.find(item => item.name === equippedAvatar);
    const borderItem = allCosmetics.find(item => item.name === equippedBorder);

    // Resolve the avatar badge color, outer border color, and avatar emoji art;
    // show 'None' / neutral placeholder when unequipped.
    const isAvatarEquipped = Boolean(equippedAvatar) && equippedAvatar !== 'None';
    const isBorderEquipped = Boolean(equippedBorder) && equippedBorder !== 'None';
    const avatarColor = isAvatarEquipped
        ? (avatarItem?.color || 'var(--color-purple)')
        : 'var(--color-grey)';
    const borderColor = getBorderColor(equippedBorder, borderItem);
    const avatarArt = isAvatarEquipped ? (AVATAR_ART[equippedAvatar] || '✨') : 'None';

    return (
        <div className="view-card">
            {/* Top header with the profile heading and quick buttons to Inventory and Shop */}
            <div className="view-header">
                <h2>👤 Player Profile & Progression</h2>

                <div className="set-actions">
                    {/* Navigates to InventoryView to manage and equip owned items */}
                    {onGoToInventory && (
                        <button
                            type="button"
                            onClick={onGoToInventory}
                            className="btn btn--sm btn--purple"
                        >
                            Open Inventory
                        </button>
                    )}
                    {/* Navigates to ShopView to purchase additional cosmetics with coins */}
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

            {/* Profile showcase displaying the equipped avatar art, border styling,
                username, equipped item labels, and available coin balance */}
            <div className="profile-header">
                <div
                    className="avatar-showcase"
                    style={{ borderColor }}
                >
                    <div
                        className="avatar-badge"
                        style={{
                            borderColor: avatarColor,
                            fontSize: isAvatarEquipped ? '3rem' : '1rem'
                        }}
                    >
                        {avatarArt}
                    </div>
                </div>

                <div>
                    <h3>{profile?.username}</h3>
                    <p className="equipped-text">
                        Equipped Avatar: {equippedAvatar || 'None'}
                    </p>
                    <p className="equipped-text">
                        Equipped Border: {equippedBorder || 'None'}
                    </p>
                    <p>Coins Available: 🪙 {profile?.coins ?? 0}</p>
                </div>
            </div>

            {/* Heading for the study set mastery breakdown */}
            <h3 className="progress-heading">
                Study Set Progress
            </h3>

            {/* Renders a card for each study set showing its title and mastery percentage */}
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