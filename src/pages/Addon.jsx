// Add-on preview page (e.g. /addons/valet). Content comes from data/addons.js.
import { useState } from "react";
import { motion } from "motion/react";
import { useParams } from "react-router-dom";
import { CheckCircle2, Sparkles } from "lucide-react";
import { ADDONS } from "../data/addons.js";
import { stagger, item, fadeUp } from "../animations/motion.js";

export default function Addon() {
  const addon = ADDONS[useParams().id];
  const [requested, setRequested] = useState(false);
  if (!addon) return <p className="empty">Add-on not found.</p>;
  const Icon = addon.icon;

  return (
    <>
      <motion.section className="hero-card addon-hero" {...fadeUp}>
        <span className="addon-tag"><Sparkles size={13} /> Optional add-on</span>
        <h1><Icon size={28} /> {addon.name}</h1>
        <p>{addon.summary}</p>
        <button className="btn addon-btn" disabled={requested} onClick={() => setRequested(true)}>
          {requested ? <><CheckCircle2 size={16} /> Request sent — our team will contact you</> : "Request this add-on"}
        </button>
      </motion.section>

      <h2 className="addon-title">How it works</h2>
      <motion.div className="addon-steps" {...stagger}>
        {addon.steps.map(({ icon: StepIcon, title, text }, i) => (
          <motion.div key={title} className="card" variants={item}>
            <span className="eyebrow">Step {i + 1}</span>
            <h3><StepIcon size={18} /> {title}</h3>
            <p className="muted">{text}</p>
          </motion.div>
        ))}
      </motion.div>

      <ul className="addon-benefits">
        {addon.benefits.map((b) => <li key={b}><CheckCircle2 size={18} /> {b}</li>)}
      </ul>
    </>
  );
}
