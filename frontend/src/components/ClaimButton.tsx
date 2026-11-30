import type { Item } from "../types";
import { displayName } from "../common";

export function ClaimButton({ item, meId, onToggle }: { item: Item; meId: number | null; onToggle: () => void }) {
    if (item.claimed_by && item.claimed_by.id !== meId) {
        return <span className="muted">Claimed by {displayName(item.claimed_by)}</span>;
    }
    const claimedByMe = item.claimed_by?.id === meId;
    return <>
        {claimedByMe && <div className="flex-row flex-gap-0">You claimed this item.<div onClick={onToggle} className="bttn-tertiary">Unclaim</div></div>}
        {!claimedByMe && <button className="bttn-secondary flex-center" onClick={onToggle}>Claim</button>}
    </>
}
