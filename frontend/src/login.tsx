import React, { useState } from 'react'
import { useNavigate } from "react-router";
import { login } from './api.ts'

export function Login() {
    const navigate = useNavigate();

    const [user, setUser] = useState('');
    const [pass, setPass] = useState('');    
    const [error, setError] = useState('');

    // const warnMsg = (msg: string) => {
    //     setWarning
    // };

    let loginFailed: boolean = false;

    const handleSubmit = async () => {
        try {
            await login(user, pass);
        } catch (err) {
            setError("Login failed");
        } finally {
            if (!loginFailed) {
                navigate("/");
            }
        }
    };

    return (<div className="page-thin flex-col flex-center flex-gap-0">

        <h1>Sign in to Wishlists</h1>

        <input form="my-form" id="username" value={user} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>{setUser(e.target.value)}} type="text" placeholder="Enter your username" />
        <input form="my-form" id="password" value={pass} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>{setPass(e.target.value)}} type="password" placeholder="Enter your password" />

        <div className="error" id="error">{error}</div>

        <button form="my-form" type="submit" className="bttn-primary" id="submitBttn" onClick={handleSubmit}>Go</button>
        <form id="my-form" onSubmit={(e)=>{e.preventDefault();}}></form>
    </div>)
}