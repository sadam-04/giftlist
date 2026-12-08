import type { Item, WishList } from "../types";
import { ClaimButton } from "./ClaimButton";
import { displayName } from "../common";

type WishListItemProps = {
    item: Item;
    meId?: number | null;
    onToggleClaim?: (item: Item) => void;
    // only passed for the user's own list, which shows delete controls
    onDelete?: (item: Item) => void;
}

function WishListItem({item, meId, onToggleClaim, onDelete}: WishListItemProps) {
    const isOwn = onToggleClaim === undefined;

    return (
        <li className="item">
            <div>
                {item.url ? (
                    <a href={item.url} target="_blank" rel="noreferrer">{item.name}</a>
                ) : (
                    item.name
                )}
                {item.price && <span className="muted"> ${item.price}</span>}
                {item.description && <div className="muted item-description">{item.description}</div>}
            </div>

            {(!isOwn && item.is_claimable) && (
                <ClaimButton item={item} meId={meId ?? null} onToggle={() => onToggleClaim?.(item)} />
            )}

            {onDelete && <button className="delete-item" onClick={() => onDelete(item)}>
                <svg className="delete-svg" style={{marginTop: "2px"}} viewBox="4 4 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M17 17L7 7.00002M17 7L7.00001 17" stroke="black" strokeWidth="2" strokeLinecap="round"/>
                </svg>
            </button>}
        </li>
    );
}

type WishListViewProps = {
    list: WishList;
    // only passed for other users' lists, which show claim controls
    meId?: number | null;
    onToggleClaim?: (item: Item) => void;
    onDelete?: (item: Item) => void;
};

export function WishListView({ list, meId, onToggleClaim, onDelete }: WishListViewProps) {
    const isOwn = onToggleClaim === undefined;
    
    return (
        <section className="flex-col">
            {!isOwn && <h3>{displayName(list)}</h3>}

            {list.items.length === 0 && <p className="muted">No items added yet</p>}
            <ul>
                {list.items.map((item) => (
                    <WishListItem key={item.id} item={item} meId={meId} onToggleClaim={onToggleClaim} onDelete={onDelete} />
                ))}
            </ul>
        </section>
    );
}