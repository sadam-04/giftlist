import { useEffect, useState } from "react";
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

type WishList = {
    id: number;
    title: string;
    owner: User;
    items: Item[];
};

function displayName(user: User) {
    const full = `${user.first_name} ${user.last_name}`.trim();
    return full || user.username;
}

export function GiftList() {
    // this component renders the current user's lists, then everyone else's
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

    if (loading) return <p>Loading...</p>;

    const myLists = lists.filter((l) => l.owner.id === meId);
    const otherLists = lists.filter((l) => l.owner.id !== meId);

    return (
        <div className="page">
            {error && <p className="error">{error}</p>}

            <h2>My wishlists</h2>
            {myLists.length === 0 && <p className="muted">You don't have any lists yet.</p>}
            {myLists.map((list) => (
                <WishListView key={list.id} list={list} />
            ))}

            <h2>Everyone else</h2>
            {otherLists.length === 0 && <p className="muted">No one else has made a list yet.</p>}
            {otherLists.map((list) => (
                <WishListView key={list.id} list={list} meId={meId} onToggleClaim={toggleClaim} />
            ))}
        </div>
    );
}

type WishListViewProps = {
    list: WishList;
    // only passed for other users' lists, which show claim controls
    meId?: number | null;
    onToggleClaim?: (item: Item) => void;
};

function WishListView({ list, meId, onToggleClaim }: WishListViewProps) {
    const isOwn = onToggleClaim === undefined;

    return (
        <section className="wishlist">
            <h3>
                {list.title}
                {!isOwn && <span className="muted"> — {displayName(list.owner)}</span>}
            </h3>

            {list.items.length === 0 && <p className="muted">No items.</p>}
            <ul>
                {list.items.map((item) => (
                    <li key={item.id} className="item">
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
                            <ClaimStatus item={item} meId={meId ?? null} onToggle={() => onToggleClaim(item)} />
                        )}
                    </li>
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
