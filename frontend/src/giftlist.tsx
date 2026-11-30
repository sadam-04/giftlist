import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { apiFetch } from "./api";

type User = {
    id: number;
    username: string;
    first_name: string;
    last_name: string;
};

type Item = {
    id: number;
    name: string;
    description: string;
    url: string;
    price: string | null;
    // claim fields are omitted by the API on the viewer's own lists
    is_claimed?: boolean;
    claimed_by?: User | null;
};

// each user has exactly one list, so a list is just a user plus their items
type WishList = User & {
    items: Item[];
};

function displayName(user: User) {
    const full = `${user.first_name} ${user.last_name}`.trim();
    return full || user.username;
}

export function GiftList() {
    // this component renders the current user's list, then everyone else's
    const navigate = useNavigate();

    const [meId, setMeId] = useState<number | null>(null);
    const [lists, setLists] = useState<WishList[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        Promise.all([apiFetch("/api/me/"), apiFetch("/api/lists/")])
            .then(([me, lists]) => {
                setMeId(me.id);
                setLists(lists);
            })
            .catch(() => navigate("/login")) // not logged in
            .finally(() => setLoading(false));
    }, [navigate]);

    const toggleClaim = async (item: Item) => {
        const claimedByMe = item.claimed_by?.id === meId;
        try {
            const updated: Item = await apiFetch(`/api/items/${item.id}/claim/`, {
                method: claimedByMe ? "DELETE" : "POST",
            });
            setLists((prev) =>
                prev.map((list) => ({
                    ...list,
                    items: list.items.map((i) => (i.id === updated.id ? updated : i)),
                })),
            );
            setError("");
        } catch (err) {
            setError((err as Error).message);
        }
    };

    const addItem = (item: Item) => {
        setLists((prev) =>
            prev.map((list) => (list.id === meId ? { ...list, items: [...list.items, item] } : list)),
        );
    };

    const deleteItem = async (item: Item) => {
        try {
            await apiFetch(`/api/items/${item.id}/`, { method: "DELETE" });
            // only remove locally once the server has confirmed the delete
            setLists((prev) =>
                prev.map((list) => ({
                    ...list,
                    items: list.items.filter((i) => i.id !== item.id),
                })),
            );
            setError("");
        } catch (err) {
            setError((err as Error).message);
        }
    };

    if (loading) return <p>Loading...</p>;

    const myList = lists.find((l) => l.id === meId);
    const otherLists = lists.filter((l) => l.id !== meId);

    return (
        <div className="page">
            {error && <p className="error">{error}</p>}

            <h2>My wishlist</h2>
            <AddItemForm onAdd={addItem} />
            {myList && <WishListView list={myList} onDelete={deleteItem} />}

            <h2>Everyone else</h2>
            {otherLists.length === 0 && <p className="muted">No one else is here yet.</p>}
            {otherLists.map((list) => (
                <WishListView key={list.id} list={list} meId={meId} onToggleClaim={toggleClaim} />
            ))}
        </div>
    );
}

function AddItemForm({ onAdd }: { onAdd: (item: Item) => void }) {
    const [name, setName] = useState("");
    const [url, setUrl] = useState("");
    const [price, setPrice] = useState("");
    const [description, setDescription] = useState("");
    const [error, setError] = useState("");

    const [isAddingItem, setIsAddingItem] = useState(false);

    const addItemHandler = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            setError("Name is required");
            return;
        }

        try {
            const created: Item = await apiFetch("/api/items/", {
                method: "POST",
                body: JSON.stringify({
                    name: name.trim(),
                    url,
                    description,
                    price: price === "" ? null : price,
                }),
            });
            onAdd(created);
            setName("");
            setUrl("");
            setPrice("");
            setDescription("");
            setError("");
        } catch (err) {
            setError((err as Error).message);
        }
    };

    return (
        <form className="flex-col add-item" onSubmit={addItemHandler}>
            <input id="name" type="text" value={name} onBlur={(e)=>{e.stopPropagation();}} onFocus={()=>setIsAddingItem(true)} onChange={(e) => setName(e.target.value)} placeholder="Add an item" />
            {/* always mounted so it can animate; inert keeps hidden fields out of tab order */}
            <div className={`collapsible ${isAddingItem ? "open" : ""}`} inert={!isAddingItem}>
                <div className="collapsible-inner flex-col">
                    <input id="url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Link (optional)" />
                    <input id="price" type="number" step="0.01" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price (optional)" />
                    <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" />

                    <div className="flex-row" style={{justifyContent: "space-between"}}>
                        <button type="submit" className="bttn-primary flex-center" style={{width: "fit-content"}}>Add item</button>
                        <div className="bttn-secondary flex-center" style={{width: "fit-content"}} onClick={()=>{setIsAddingItem(false)}}>Hide</div>
                    </div>
        
                    {error && <div className="error">{error}</div>}
                </div>
            </div>
        </form>
    );
}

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
                {item.description && <div className="muted">{item.description}</div>}
            </div>

            {!isOwn && (
                <ClaimStatus item={item} meId={meId ?? null} onToggle={() => onToggleClaim?.(item)} />
            )}

            {onDelete && <button className="delete-item" onClick={() => onDelete(item)}>&#x2715;</button>}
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

function WishListView({ list, meId, onToggleClaim, onDelete }: WishListViewProps) {
    const isOwn = onToggleClaim === undefined;
    
    return (
        <section className="flex-col">
            {!isOwn && <h3>{displayName(list)}</h3>}

            {list.items.length === 0 && <p className="muted">No items.</p>}
            <ul>
                {list.items.map((item) => (
                    <WishListItem key={item.id} item={item} meId={meId} onToggleClaim={onToggleClaim} onDelete={onDelete} />
                ))}
            </ul>
        </section>
    );
}

function ClaimStatus({ item, meId, onToggle }: { item: Item; meId: number | null; onToggle: () => void }) {
    if (item.claimed_by && item.claimed_by.id !== meId) {
        return <span className="muted">Claimed by {displayName(item.claimed_by)}</span>;
    }
    const claimedByMe = item.claimed_by?.id === meId;
    return <button onClick={onToggle}>{claimedByMe ? "Unclaim" : "Claim"}</button>;
}
