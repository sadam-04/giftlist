import React, { useState } from "react";
import { apiFetch } from "../api";
import { ToggleSlider } from "./ToggleSlider";
import type { Item } from "../types"

export function AddItemForm({ onAdd }: { onAdd: (item: Item) => void }) {
    const [name, setName] = useState("");
    const [url, setUrl] = useState("");
    const [price, setPrice] = useState("");
    const [description, setDescription] = useState("");
    const [isClaimable, setIsClaimable] = useState(true);

    const [error, setError] = useState("");

    const [isAddingItem, setIsAddingItem] = useState(false);

    const addItemHandler = async (e: React.SubmitEvent) => {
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
                    is_claimable: isClaimable,
                }),
            });
            onAdd(created);
            setName("");
            setUrl("");
            setPrice("");
            setDescription("");
            setIsClaimable(true);

            setError("");
        } catch (err) {
            setError((err as Error).message);
        }
    };

    return (
        <form className="flex-col add-item" onSubmit={addItemHandler}>
            <input id="name" type="text" value={name} onBlur={(e)=>{e.stopPropagation();}} onFocus={()=>setIsAddingItem(true)} onChange={(e) => setName(e.target.value)} placeholder="Add an item" />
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
                        <button type="submit" className="bttn-primary flex-center" style={{width: "fit-content"}}>Add item</button>
                        <div className="bttn-secondary flex-center" style={{width: "fit-content"}} onClick={()=>{setIsAddingItem(false)}}>Hide</div>
                    </div>
        
                    {error && <div className="error">{error}</div>}
                </div>
            </div>
        </form>
    );
}