// Scenario login: pick one of the accounts and sign in with its password (checked by the server).
import { useState } from "react";
import { motion } from "motion/react";
import { Navigate, useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { SCENARIOS } from "../data/scenarios.js";
import { useStore } from "../logic/store.jsx";
import { stagger, item, fadeUp } from "../animations/motion.js";

export default function Login() {
  const { scenarioId } = useParams();
  const { actions } = useStore();
  const navigate = useNavigate();
  const scenario = SCENARIOS[scenarioId];
  if (!scenario) return <Navigate to="/" replace />;

  const [password, setPassword] = useState("demo123");
  const [error, setError] = useState("");
  const signIn = async (user) => {
    setError("");
    try {
      await actions.login(scenario.id, user, password);
      navigate("/dashboard");
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="login" style={{ "--accent": scenario.accent }}>
      <motion.section className="login-visual" {...fadeUp}>
        <img src={scenario.photo} alt="" />
        <div className="login-overlay">
          <div className="brand">Robotronix<span>.</span></div>
          <h1 className="display light">{scenario.name}</h1>
          <p>{scenario.tagline}</p>
        </div>
      </motion.section>

      <section className="login-panel">
        <Link to="/" className="back"><ArrowLeft size={16} /> All scenarios</Link>
        <h2>Sign in</h2>
        <p className="muted">Demo accounts — each role sees what it is allowed to do.</p>
        <label className="field">
          <span>Password <em className="muted">(demo: demo123)</em></span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="small" style={{ color: "#c0392b" }}>{error}</p>}
        <motion.div className="account-list" {...stagger}>
          {scenario.users.map((u) => (
            <motion.button key={u.name} className="account" variants={item} whileHover={{ x: 4 }} onClick={() => signIn(u)}>
              <span className="avatar">{u.name.split(" ").map((w) => w[0]).join("")}</span>
              <span>
                <strong>{u.name}</strong>
                <span className="muted small">{u.role}</span>
              </span>
              <ChevronRight size={18} />
            </motion.button>
          ))}
        </motion.div>
      </section>
    </div>
  );
}
