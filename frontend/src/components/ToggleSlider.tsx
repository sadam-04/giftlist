import "./ToggleSlider.css";

export function ToggleSlider({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
    return (
        <label className="switch">
            <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
            <span className="slider"></span>
        </label>
    );
}
