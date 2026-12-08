import type { Item, WishList } from "../types";
import { ClaimButton } from "./ClaimButton";
import { displayName } from "../common";

type WishListItemProps = {
    item: Item;
    meId?: number | null;
    onToggleClaim?: (item: Item) => void;
    // only passed for the user's own list, which shows delete controls
    onDelete?: (item: Item) => void;
    onEdit?: (item: Item) => void;
    isBeingEdited?: boolean;
}

function WishListItem({item, meId, onToggleClaim, onDelete, onEdit, isBeingEdited}: WishListItemProps) {
    const isOwn = onToggleClaim === undefined;

    return (
        <li className={`item ${isBeingEdited ? "item-editing" : ""}`}>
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

            {(onEdit || onDelete) && (
                <div className="item-actions">
                    {onEdit && <button className="item-action edit-item" aria-label={`Edit ${item.name}`} onClick={() => onEdit(item)}>
                        <svg className="item-action-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M4 20H8L18.5 9.5C19.3284 8.67157 19.3284 7.32843 18.5 6.5L17.5 5.5C16.6716 4.67157 15.3284 4.67157 14.5 5.5L4 16V20Z" stroke="black" strokeWidth="2" strokeLinejoin="round"/>
                        <path d="M13 7L17 11" stroke="black" strokeWidth="2"/>
                        </svg>
                    </button>}
                    {onDelete && <button className="item-action delete-item" aria-label={`Delete ${item.name}`} onClick={() => onDelete(item)}>
                        <svg className="item-action-svg" style={{marginTop: "2px"}} viewBox="4 4 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M17 17L7 7.00002M17 7L7.00001 17" stroke="black" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                    </button>}
                </div>
            )}
        </li>
    );
}

type WishListViewProps = {
    list: WishList;
    // only passed for other users' lists, which show claim controls
    meId?: number | null;
    onToggleClaim?: (item: Item) => void;
    onDelete?: (item: Item) => void;
    onEdit?: (item: Item) => void;
    editingItemId?: number | null;
};

export function WishListView({ list, meId, onToggleClaim, onDelete, onEdit, editingItemId }: WishListViewProps) {
    const isOwn = onToggleClaim === undefined;
    
    return (
        <section className="flex-col">
            {!isOwn && <h3>{displayName(list)}</h3>}

            {list.items.length === 0 && <p className="muted">No items added yet</p>}
            <ul>
                {list.items.map((item) => (
                    <WishListItem key={item.id} item={item} meId={meId} onToggleClaim={onToggleClaim} onDelete={onDelete} onEdit={onEdit} isBeingEdited={item.id === editingItemId} />
                ))}
            </ul>
        </section>
    );
}