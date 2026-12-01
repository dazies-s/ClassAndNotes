// ShopView renders available cosmetic items and delegates purchases to App
export default function ShopView({
    shopItems,
    profile,
    onBuyItem
}) {
    // Read owned items safely from profile state to mark items already bought
    const inventory = Array.isArray(profile?.inventory) ? profile.inventory : [];

    return (
        <div className="view-card">
            <h2>🛒 Cosmetic Shop</h2>
            <p className="muted-text">
                Spend your hard-earned coins on awesome cosmetics!
            </p>

            <div className="shop-grid">
                {shopItems.map(item => {
                    // Check whether this item has already been purchased into inventory
                    const isBought = inventory.some(owned => owned.name === item.name);

                    return (
                        <div
                            key={item.id}
                            className="shop-card"
                            style={{ borderColor: item.color || 'var(--color-grey)' }}
                        >
                            <h3>
                                {item.name} {isBought && '(Bought)'}
                            </h3>
                            <p className="shop-price">
                                🪙 {item.price} Coins
                            </p>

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