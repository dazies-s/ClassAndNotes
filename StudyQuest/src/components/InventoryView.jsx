import { shopItems, starterItems } from '../data/mockData';

// Lookup map that associates cosmetic avatar item names with emoji display art
// shown on inventory item cards.
const AVATAR_ART = {
    'Wizard Hat': '🧙‍♂️',
    'Cool Glasses': '🤓'
};

// Helper function that determines the border/accent color for an inventory item.
// It checks the item's own color first, then falls back to the shop catalog item,
// then checks for "bronze" in the item name, and finally defaults to gold.
function getItemAccentColor(item, matchedShopItem) {
    if (item.color) return item.color;
    if (matchedShopItem?.color) return matchedShopItem.color;
    if (String(item.name).toLowerCase().includes('bronze')) return '#cd7f32';
    return 'var(--color-gold)';
}

// InventoryView displays all cosmetic items owned by the signed-in user.
// It lets the user equip avatars or profile borders (persisted via App.jsx)
// and provides navigation buttons to visit the Shop or return to the Profile view.
export default function InventoryView({
    profile,
    onEquipItem,
    onGoToShop,
    onBackToProfile
}) {
    // Safely read the user's owned items array from profile state so rendering
    // does not break if inventory is missing or not an array.
    const inventory = Array.isArray(profile?.inventory) ? profile.inventory : [];

    // Combine starter items and shop items so default cosmetics resolve their colors.
    const allCatalogItems = [...starterItems, ...shopItems];

    return (
        <section className="view-card">
            {/* Header row with the Inventory title, helper text, and navigation buttons */}
            <div className="view-header">
                <div>
                    <h2>🎒 My Inventory</h2>
                    <p className="muted-text">
                        View items you own and equip an avatar or border.
                    </p>
                </div>

                <div className="set-actions">
                    {/* Navigates to ShopView so the user can buy more cosmetics */}
                    <button
                        type="button"
                        onClick={onGoToShop}
                        className="btn btn--sm btn--blue"
                    >
                        Go to Shop
                    </button>
                    {/* Navigates back to ProfileView to see equipped items and stats */}
                    <button
                        type="button"
                        onClick={onBackToProfile}
                        className="btn btn--sm btn--grey"
                    >
                        Back to Profile
                    </button>
                </div>
            </div>

            {/* Displays which avatar and border are currently active on the user's profile */}
            <p className="equipped-text">
                Equipped Avatar: <strong>{profile?.equippedAvatar || 'None'}</strong> | Equipped Border:{' '}
                <strong>{profile?.equippedBorder || 'None'}</strong>
            </p>

            {/* Show an empty-state message if no items are owned yet, or render a card
                for each owned item in a grid */}
            {inventory.length === 0 ? (
                <p className="muted-text">
                    No items in inventory yet. Buy items from the Shop to add them here.
                </p>
            ) : (
                <div className="shop-grid">
                    {inventory.map((item, idx) => {
                        // Normalize category/type and check whether this item is currently
                        // equipped as the active avatar or border on the profile.
                        const category = (item.category || item.type || '').toLowerCase();
                        const isEquipped =
                            (category === 'avatar' && profile?.equippedAvatar === item.name) ||
                            (category === 'border' && profile?.equippedBorder === item.name);

                        // Find the matching item in the combined catalog and resolve its accent color and icon art.
                        const matchedShopItem = allCatalogItems.find(s => s.name === item.name);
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
                                {/* Toggles equip / unequip via App.jsx when clicked */}
                                <button
                                    type="button"
                                    onClick={() => onEquipItem(item)}
                                    className={`btn btn--sm ${isEquipped ? 'btn--grey' : 'btn--green'}`}
                                >
                                    {isEquipped ? 'Unequip' : 'Equip'}
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}