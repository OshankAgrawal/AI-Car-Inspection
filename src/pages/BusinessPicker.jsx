// "/explore" — step 1 of signing in: choose your business type.
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { SCENARIOS } from "../data/scenarios.js";
import BusinessPanel from "../components/BusinessPanel.jsx";
import { stagger, fadeUp } from "../animations/motion.js";

export default function BusinessPicker() {
  return (
    <div className="picker">
      <motion.header className="picker-hero" {...fadeUp}>
        <Link to="/" className="back"><ArrowLeft size={16} /> Back to home</Link>
        <span className="demo-badge">DEMO MODE · Sample data</span>
        <h1>What type of business do you run?</h1>
        <p className="lead">Each business gets its own workflows, dashboard and demo accounts.</p>
      </motion.header>

      <motion.div className="biz-list" {...stagger}>
        {Object.values(SCENARIOS).map((s) => <BusinessPanel key={s.id} scenario={s} />)}
      </motion.div>
    </div>
  );
}
