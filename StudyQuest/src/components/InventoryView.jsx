import { shopItems } from '../data/mockData';

// Maps avatar names to display art shown in inventory cards
const AVATAR_ART = {
    'Wizard Hat': '🧙‍♂️',
    'Cool Glasses': '🤓'
};

// Returns the accent color for an inventory item, using bronze for bronze borders
function getItemAccentColor(item, matchedShopItem) {
    if (item.color) return item.color;
    if (matchedShopItem?.color) return matchedShopItem.color;
    if (String(item.name).toLowerCase().includes('bronze')) return '#cd7f32';
    return 'var(--color-gold)';
}

// Displays the items the player owns and lets them equip avatars or borders
// from their inventory or return to the Shop or Profile views.
export default function InventoryView({
    profile,
    onEquipItem,
    onGoToShop,
    onBackToProfile
}) {
    // Read owned items safely from profile state
    const inventory = Array.isArray(profile?.inventory) ? profile.inventory : [];

    return (
        <section className="view-card">
            <div className="view-header">
                <div>
                    <h2>🎒 My Inventory</h2>
                    <p className="muted-text">
                        View items you own and equip an avatar or border.
                    </p>
                </div>

                <div className="set-actions">
                    <button
                        type="button"
                        onClick={onGoToShop}
                        className="btn btn--sm btn--blue"
                    >
                        Go to Shop
                    </button>
                    <button
                        type="button"
                        onClick={onBackToProfile}
                        className="btn btn--sm btn--grey"
                    >
                        Back to Profile
                    </button>
                </div>
            </div>

            {/* Show currently equipped avatar and border from profile state */}
            <p className="equipped-text">
                Equipped Avatar: <strong>{profile?.equippedAvatar}</strong> | Equipped Border:{' '}
                <strong>{profile?.equippedBorder}</strong>
            </p>

            {inventory.length === 0 ? (
                <p className="muted-text">
                    No items in inventory yet. Buy items from the Shop to add them here.
                </p>
            ) : (
                <div className="shop-grid">
                    {inventory.map((item, idx) => {
                        // Check whether this item matches the currently equipped avatar or border
                        const category = (item.category || item.type || '').toLowerCase();
                        const isEquipped =
                            (category === 'avatar' && profile?.equippedAvatar === item.name) ||
                            (category === 'border' && profile?.equippedBorder === item.name);

                        // Look up item color from inventory item or shopItems catalog
                        const matchedShopItem = shopItems.find(s => s.name === item.name);
                        const accentColor = getItemAccentColor(item, matchedShopItem);
                        const art =
                            category === 'avatar'
                                ? AVATAR_ART[item.name] || '✨'
                                : '🖼️';

                        return (
                            <div
                                key={item.id || `${item.name}-${idx}`}
                                className="shop-card"
                                style={{ borderColor: accentColor }}
                            >
                                <p className="set-meta">{item.category || item.type || 'Item'}</p>
                                <p className="equipped-text">{art}</p>
                                <h3>{item.name}</h3>
                                <button
                                    type="button"
                                    disabled={isEquipped}
                                    onClick={() => onEquipItem(item)}
                                    className={`btn btn--sm ${isEquipped ? 'btn--grey' : 'btn--green'}`}
                                >
                                    {isEquipped ? 'Equipped' : 'Equip'}
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}