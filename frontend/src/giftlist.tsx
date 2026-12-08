import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { apiFetch, logout } from "./api";

import { AddItemForm } from "./components/AddItemForm";
import { WishListView } from "./components/WishList.tsx";
// import { ResetPassword } from "./ResetPasswordForm.tsx";

import type { Item, WishList } from "./types";

export function GiftList() {
    // this component renders the current user's list, then everyone else's
    const navigate = useNavigate();

    const [meId, setMeId] = useState<number | null>(null);
    const [lists, setLists] = useState<WishList[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [editingItem, setEditingItem] = useState<Item | null>(null);
    // const [isResettingPassword, setIsResettingPassword] = useState(false);
    // const [notice, setNotice] = useState("");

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

    const saveItem = (updated: Item) => {
        setLists((prev) =>
            prev.map((list) => ({
                ...list,
                items: list.items.map((i) => (i.id === updated.id ? updated : i)),
            })),
        );
        setEditingItem(null);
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
            // don't leave the form editing an item that no longer exists
            if (editingItem?.id === item.id) setEditingItem(null);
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
            <AddItemForm
                onAdd={addItem}
                editingItem={editingItem}
                onSave={saveItem}
                onCancelEdit={() => setEditingItem(null)}
            />

            {/* omitting onToggleClaim hides the claim button for entire list */}
            {myList && (
                <WishListView
                    list={myList}
                    onDelete={deleteItem}
                    onEdit={setEditingItem}
                    editingItemId={editingItem?.id ?? null}
                />
            )}

            <h2>Everyone else</h2>
            {otherLists.length === 0 && <p className="muted">No one else is here yet.</p>}
            {otherLists.map((list) => (
                <WishListView key={list.id} list={list} meId={meId} onToggleClaim={toggleClaim} />
            ))}

            <div className="flex-row flex-space-between" style={{marginBottom: "1.5em"}}>
                <div className="bttn-tertiary" onClick={()=>{logout(); navigate("/login");}}>Log out</div>
                <div className="bttn-tertiary" onClick={() => { navigate("/password"); }}>Reset password</div>
            </div>

            {/* {notice && <p className="muted">{notice}</p>} */}
        </div>
    );
}





