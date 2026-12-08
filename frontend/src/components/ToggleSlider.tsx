import { useEffect, useState } from "react";
import "./ToggleSlider.css";

export function ToggleSlider({ onChange }: { onChange: (value: boolean) => void }) {
    const [isEnabled, setIsEnabled] = useState(true);

    useEffect(()=>{
        onChange(isEnabled);
    }, [isEnabled]);

    return (<>
        <label className="switch">
            <input type="checkbox" checked={isEnabled} onChange={(e)=>{setIsEnabled(e.target.checked)}}/>
            <span className="slider"></span>
        </label>
    </>);
}