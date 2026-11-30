import React, { useEffect, useState } from "react";
import { apiFetch } from "./api";
import { useNavigate } from "react-router";

export function ResetPassword() {
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const navigate = useNavigate();

    let resetFailed: boolean = false;

    const submitHandler = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!current || !next) {
            setError("Fill in all fields");
            return;
        }
        if (next !== confirm) {
            setError("New passwords don't match");
            return;
        }

        setSaving(true);
        try {
            const res = await apiFetch("/api/password/", {
                method: "POST",
                body: JSON.stringify({ current_password: current, new_password: next }),
            });
            // onDone("Password changed");
        } catch (err) {
            setError((err as Error).message);
            resetFailed = true;
        } finally {
            setSaving(false);
            if (!resetFailed) {
                navigate("/");
            }
        }
    };

    return (
        <div className="page-thin flex-col flex-center flex-gap-0">
            <h1>Reset your password</h1>
            <form className="flex-col reset-password flex-gap-0 width-100" onSubmit={submitHandler}>
                <input id="current-password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="Current password" autoFocus />
                <input id="new-password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="New password" />
                <input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm new password" />

                {error && <div className="error">{error}</div>}

                <div className="flex-row flex-space-between">
                    <button type="submit" className="bttn-primary" disabled={saving}>{saving ? "Saving..." : "Change password"}</button>
                    <div className="bttn-secondary" onClick={()=>{navigate("/");}}>Cancel</div>
                </div>
            </form>
        </div>
    );
}
