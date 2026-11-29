import { Routes, Route } from "react-router";
import { useEffect } from 'react';

import './App.css';
import { apiFetch } from './api.ts';

import { Login } from './login'
import { GiftList } from './giftlist'
// import { apiFetch, getCsrf, login, me, logout } from './api.ts';

function App() {
  useEffect(() => {
    apiFetch("/api/csrf/");
    // apiFetch("/api/me/");
  }, []);

  return (
    <Routes>
      <Route path="/" element={<GiftList />} />
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<Login />} />
    </Routes>
  );
}

export default App;








  // <div className="flex-row flex-center flex-gap-0">
  //     <div className="bttn-primary" onClick={getCsrf}>Get CSRF</div>
  //     <div className="bttn-secondary" onClick={login}>Log in</div>
  //     <div className="bttn-secondary" onClick={me}>Me</div>
  //     <div className="bttn-secondary" onClick={logout}>Log out</div>
  // </div>