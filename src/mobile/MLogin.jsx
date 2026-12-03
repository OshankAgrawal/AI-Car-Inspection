// Sign in: 1. business  2. account  3. password   (Flutter: login_screen.dart)
import { useState } from "react";
import { ChevronRight, Lock, ScanLine } from "lucide-react";
import { SCENARIOS } from "../data/scenarios.js";
import { useStore } from "../logic/store.jsx";
import { useNavigate } from "react-router-dom";
import { AppBar } from "./parts.jsx";

export default function MLogin() {
  const { actions } = useStore();
  const [biz, setBiz] = useState(null);
  const [user, setUser] = useState(null);
  const [password, setPassword] = useState("demo123");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const signIn = async () => {
    setBusy(true); setError("");
    try { await actions.login(biz.id, user, password); }
    catch (e) { setError(e.message); setBusy(false); }
  };

  if (!biz) {
    return (
      <div className="m-page m-login">
        <AppBar title="Sign in" back={() => navigate("/m/welcome")} />
        <div className="m-brand">
          <span className="m-logo"><ScanLine size={30} /></span>
          <h1>AI Car Inspection</h1>
          <p>by Robotronix</p>
        </div>
        <p className="m-label">Choose your business</p>
        {Object.values(SCENARIOS).map((s) => (
          <button key={s.id} className="m-card m-row-btn" onClick={() => setBiz(s)}>
            <span className="m-avatar" style={{ background: s.accent }}><s.icon size={20} /></span>
            <span className="m-grow"><b>{s.name}</b><small>{s.users.length} accounts</small></span>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="m-page">
      <AppBar title="Sign in" sub={biz.name} back={() => { setBiz(null); setUser(null); }} />
      <div className="m-body">
        <p className="m-label">Who are you?</p>
        {biz.users.map((u) => (
          <button key={u.name} className={`m-card m-row-btn ${user?.name === u.name ? "picked" : ""}`} onClick={() => setUser(u)}>
            <span className="m-avatar">{u.name.split(" ").map((w) => w[0]).join("")}</span>
            <span className="m-grow"><b>{u.name}</b><small>{u.role}</small></span>
            <span className={`m-radio ${user?.name === u.name ? "on" : ""}`} />
          </button>
        ))}
        {user && (
          <>
            <label className="m-field">
              <span>Password</span>
              <div className="m-input-icon"><Lock size={16} /><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
            </label>
            {error && <p className="m-error">{error}</p>}
          </>
        )}
      </div>
      <footer className="m-footer">
        <button className="m-btn primary" disabled={!user || !password || busy} onClick={signIn}>{busy ? "Signing in…" : "Sign in"}</button>
      </footer>
    </div>
  );
}
