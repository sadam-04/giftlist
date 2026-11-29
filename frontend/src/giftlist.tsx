import { useEffect } from "react";
import { apiFetch } from "./api";

export function GiftList() {
    // this component will render all the gift lists
    
    // TODO:
    // - query api to get lists
    // - display
    
    useEffect(() => {
        apiFetch("/api/lists/lists");
    }, []);

    return (<>
        
    </>);
}