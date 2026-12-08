import React, { useEffect, useRef, useState } from "react";
import { apiFetch } from "../api";
import { ToggleSlider } from "./ToggleSlider";
import type { Item } from "../types"

type AddItemFormProps = {
    onAdd: (item: Item) => void;
    // when set, the form edits this item instead of adding a new one
    editingItem?: Item | null;
    onSave?: (item: Item) => void;
    onCancelEdit?: () => void;
};

export function AddItemForm({ onAdd, editingItem = null, onSave, onCancelEdit }: AddItemFormProps) {
    const [name, setName] = useState("");
    const [url, setUrl] = useState("");
    const [price, setPrice] = useState("");
    const [description, setDescription] = useState("");
    const [isClaimable, setIsClaimable] = useState(true);

    const [error, setError] = useState("");

    const [isAddingItem, setIsAddingItem] = useState(false);

    const formRef = useRef<HTMLFormElement>(null);
    const nameRef = useRef<HTMLInputElement>(null);

    const isEditing = editingItem !== null;

    const resetFields = () => {
        setName("");
        setUrl("");
        setPrice("");
        setDescription("");
        setIsClaimable(true);
        setError("");
    };

    // fill the form when an item is picked for editing, and clear it when editing ends
    // (adjusting state during render when a prop changes, rather than in an effect)
    const [prevEditingItem, setPrevEditingItem] = useState<Item | null>(null);
    if (editingItem !== prevEditingItem) {
        setPrevEditingItem(editingItem);
        if (editingItem) {
            setName(editingItem.name);
            setUrl(editingItem.url ?? "");
            setPrice(editingItem.price ?? "");
            setDescription(editingItem.description ?? "");
            setIsClaimable(editingItem.is_claimable);
            setError("");
            setIsAddingItem(true);
        } else {
            resetFields();
            setIsAddingItem(false);
        }
    }

    // bring the form into view once it's filled in
    useEffect(() => {
        if (!editingItem) return;
        formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        nameRef.current?.focus({ preventScroll: true });
    }, [editingItem]);

    const submitHandler = async (e: React.SubmitEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            setError("Name is required");
            return;
        }

        const body = JSON.stringify({
            name: name.trim(),
            url,
            description,
            price: price === "" ? null : price,
            is_claimable: isClaimable,
        });

        try {
            if (editingItem) {
                const updated: Item = await apiFetch(`/api/items/${editingItem.id}/`, {
                    method: "PATCH",
                    body,
                });
                // the parent clears editingItem, which resets the form
                onSave?.(updated);
            } else {
                const created: Item = await apiFetch("/api/items/", {
                    method: "POST",
                    body,
                });
                onAdd(created);
                resetFields();
            }
        } catch (err) {
            setError((err as Error).message);
        }
    };

    return (
        <form ref={formRef} className="flex-col add-item" onSubmit={submitHandler}>
            <input ref={nameRef} id="name" type="text" value={name} onBlur={(e)=>{e.stopPropagation();}} onFocus={()=>setIsAddingItem(true)} onChange={(e) => setName(e.target.value)} placeholder={isEditing ? "Item name" : "Add an item"} />
            <div className={`collapsible ${isAddingItem ? "open" : ""}`} inert={!isAddingItem}>
                <div className="collapsible-inner flex-col">
                    <div className="flex-row flex-space-between flex-gap-0">
                        {/* <div className="toggle-bttn" /> */}
                        <div className="flex-row flex-center font-size-less-small left-margin-0">Allow others to claim this item?</div>
                        <div className="flex-row flex-gap-0 flex-center muted">
                            {isClaimable ? "yes" : "no"}
                            <ToggleSlider checked={isClaimable} onChange={setIsClaimable} />
                        </div>
                        {/* <input id="is_claimable" type="checkbox" checked={isClaimable} onChange={(e) => {setIsClaimable(e.target.checked)}} /> */}
                    </div>
                    <input id="url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Link (optional)" />
                    <input id="price" type="number" step="0.01" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price (optional)" />
                    <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" />

                    <div className="flex-row" style={{justifyContent: "space-between"}}>
                        <button type="submit" className="bttn-primary flex-center" style={{width: "fit-content"}}>{isEditing ? "Save changes" : "Add item"}</button>
                        {isEditing ? (
                            <div className="bttn-secondary flex-center" style={{width: "fit-content"}} onClick={() => onCancelEdit?.()}>Cancel</div>
                        ) : (
                            <div className="bttn-secondary flex-center" style={{width: "fit-content"}} onClick={()=>{setIsAddingItem(false)}}>Hide</div>
                        )}
                    </div>

                    {error && <div className="error">{error}</div>}
                </div>
            </div>
        </form>
    );
}
