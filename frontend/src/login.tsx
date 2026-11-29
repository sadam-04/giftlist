import React, { useState } from 'react'
import { useNavigate } from "react-router";
import { login } from './api.ts'

export function Login() {
    const navigate = useNavigate();

    const [user, setUser] = useState('');
    const [pass, setPass] = useState('');    
    const [warn, setWarn] = useState('');

    // const warnMsg = (msg: string) => {
    //     setWarning
    // };

    const handleSubmit = async () => {
        if (!(await login(user, pass))) {
            setWarn("incorrect login");
            return;
        }

        navigate("/");
    };

    return (<>
        <input id="username" value={user} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>{setUser(e.target.value)}} type="text" placeholder="Enter your username" />
        <input id="password" value={pass} onChange={(e: React.ChangeEvent<HTMLInputElement>)=>{setPass(e.target.value)}} type="password" placeholder="Enter your password" />

        <div id="warning">{warn}</div>

        <div id="submitBttn" onClick={handleSubmit}>Log in</div>
    </>)
}