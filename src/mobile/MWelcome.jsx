// Splash (1.6 s, logo) → Welcome (what the app does + Get started)   (Flutter: splash_screen.dart, welcome_screen.dart)
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ScanLine, KeyRound, CarFront, Sparkles, ShieldCheck } from "lucide-react";

export default function MWelcome() {
  const [splash, setSplash] = useState(true);
  const navigate = useNavigate();
  useEffect(() => { const t = setTimeout(() => setSplash(false), 1600); return () => clearTimeout(t); }, []);

  if (splash) {
    return (
      <div className="m-page m-splash">
        <span className="m-logo big"><ScanLine size={44} /></span>
        <h1>AI Car Inspection</h1>
        <p>by Robotronix</p>
        <span className="m-loader" />
      </div>
    );
  }

  const points = [
    [KeyRound, "Hand over vehicles", "Record a walk-around video before the customer drives away."],
    [CarFront, "Receive them back", "Record again when the vehicle returns."],
    [Sparkles, "AI finds new damage", "You accept or reject every finding."],
    [ShieldCheck, "Sealed proof", "Customer confirms with OTP. The record can't be changed."],
  ];
  return (
    <div className="m-page m-welcome">
      <div className="m-body">
        <span className="m-logo"><ScanLine size={30} /></span>
        <h1>Welcome</h1>
        <p className="muted">Fair, fast vehicle handovers with photo and video proof.</p>
        {points.map(([Icon, title, text]) => (
          <div key={title} className="m-point">
            <span className="m-action-icon"><Icon size={20} /></span>
            <span className="m-grow"><b>{title}</b><small>{text}</small></span>
          </div>
        ))}
      </div>
      <footer className="m-footer">
        <button className="m-btn primary" onClick={() => navigate("/m/login")}>Get started</button>
      </footer>
    </div>
  );
}
