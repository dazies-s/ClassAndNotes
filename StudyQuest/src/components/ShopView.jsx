// ShopView renders the cosmetic shop catalog where users can spend coins on avatars and borders,
// or equip items they have already purchased. It receives shopItems, profile, and onBuyItem from App.jsx.
export default function ShopView({
    shopItems,
    profile,
    onBuyItem
}) {
    // Safely read the user's owned inventory array from profile state so we can
    // check whether each shop item has already been bought.
    const inventory = Array.isArray(profile?.inventory) ? profile.inventory : [];

    // Filter out default free starter cosmetics so only paid shop items appear in the store.
    const paidShopItems = (Array.isArray(shopItems) ? shopItems : []).filter(
        item => item.name !== 'Wizard Hat' && item.name !== 'Bronze Frame'
    );

    return (
        <div className="view-card">
            {/* Shop header introducing the cosmetic marketplace */}
            <h2>🛒 Cosmetic Shop</h2>
            <p className="muted-text">
                Spend your hard-earned coins on awesome cosmetics!
            </p>

            {/* Grid of purchasable cosmetic cards */}
            <div className="shop-grid">
                {paidShopItems.map(item => {
                    // Determine whether this cosmetic already exists in the user's inventory
                    // so we can label it as bought and switch the button action to equipping.
                    const isBought = inventory.some(owned => owned.name === item.name);

                    return (
                        <div
                            key={item.id}
                            className="shop-card"
                            style={{ borderColor: item.color || 'var(--color-grey)' }}
                        >
                            {/* Displays the cosmetic item name and a "(Bought)" tag if already owned */}
                            <h3>
                                {item.name} {isBought && '(Bought)'}
                            </h3>
                            {/* Displays the item's coin price */}
                            <p className="shop-price">
                                🪙 {item.price} Coins
                            </p>

                            {/* Delegates buying (or equipping if already owned) to App.jsx's onBuyItem handler */}
                            <button
                                type="button"
                                onClick={() => onBuyItem(item)}
                                className="btn btn--orange"
                            >
                                {isBought ? 'Equip' : 'Buy Item'}
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}