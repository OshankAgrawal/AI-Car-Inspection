// Business type panel (no photo): icon badge, name, one line, 3 feature chips, arrow.
// Used on the landing page and on /explore.
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { item } from "../animations/motion.js";

export default function BusinessPanel({ scenario }) {
  const Icon = scenario.icon;
  return (
    <motion.div variants={item} whileHover={{ y: -4 }} whileTap={{ scale: 0.99 }}>
      <Link to={`/login/${scenario.id}`} className="biz-panel" style={{ "--accent": scenario.accent }}>
        <span className="biz-icon"><Icon size={28} strokeWidth={1.8} /></span>
        <div className="biz-text">
          <h3>{scenario.name}</h3>
          <p>{scenario.tagline}</p>
          <div className="biz-chips">
            {scenario.highlights.map((h) => <span key={h}><Check size={13} /> {h}</span>)}
          </div>
        </div>
        <ArrowRight className="biz-arrow" size={22} />
      </Link>
    </motion.div>
  );
}
