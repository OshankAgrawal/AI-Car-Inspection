// Marketing landing page ("/"). All text comes from data/landing.js.
// Sections: Nav → Hero → Stats → Before vs After → Journey → AI detection → Without/With AI → Why it matters → How it works → Guest satisfaction
//           → Features → Industries → Report → Compare → FAQ → CTA
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, X, Minus, CheckCircle2, ShieldCheck, Play, Star, Smile, Users } from "lucide-react";
import * as T from "../data/landing.js";
import { SCENARIOS } from "../data/scenarios.js";
import BusinessPanel from "../components/BusinessPanel.jsx";
import { reveal, stagger, staggerInView, item, lift } from "../animations/motion.js";
import "../styles/landing.css";

// Section title block used by every section
const Heading = ({ eyebrow, title, text }) => (
  <motion.div className="l-heading" {...reveal}>
    <span className="l-eyebrow">{eyebrow}</span>
    <h2>{title}</h2>
    {text && <p>{text}</p>}
  </motion.div>
);

// Photo with AI detection boxes drawn on top
const DetectionPhoto = ({ d }) => (
  <div className="det-photo">
    <img src={d.img} alt={d.title} loading="lazy" />
    {d.boxes.map((b) => (
      <span key={b.label} className="det-box" style={{ left: b.x + "%", top: b.y + "%", width: b.w + "%", height: b.h + "%" }}>
        <em>{b.label}</em>
      </span>
    ))}
  </div>
);

// Hero visual: damage photo fading into the page, phone frame with AI tags on top
function HeroVisual() {
  return (
    <motion.div className="h-visual" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.2 }}>
      <img className="h-photo" src="/landing/damage-fender.jpg" alt="AI detecting a dent on a car" />
      <div className="h-phone">
        <span className="h-tag" style={{ top: "18%" }}>Dent · 96%</span>
        <span className="h-dot" style={{ top: "46%", left: "14%" }} />
        <span className="h-tag" style={{ bottom: "10%" }}>Scratch · 91%</span>
        <span className="h-dot" style={{ top: "76%", left: "62%" }} />
      </div>
      <motion.span className="float float-0" animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity }}>
        <Star size={14} /> Report sent to guest
      </motion.span>
      <motion.span className="float float-1" animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity, delay: 1 }}>
        <ShieldCheck size={14} /> Inspection done in 2 min
      </motion.span>
    </motion.div>
  );
}

// "Without AI vs With AI": always-visible side-by-side comparison (no clicking needed)
function WithWithout() {
  return (
    <section className="l-section l-dark" id="benefits">
      <Heading eyebrow="The difference" title="Without AI inspection vs with Robotronix." text="Twelve ways your guests, your team and your business feel the change." />
      <div className="ww-head-row">
        <span className="ww-col bad"><X size={16} /> Without AI inspection</span>
        <span />
        <span className="ww-col good"><Check size={16} /> With Robotronix AI</span>
      </div>
      <motion.div className="ww-rows" {...staggerInView}>
        {T.benefits.map(({ icon: Icon, title, without, with: withText }) => (
          <motion.div key={title} className="ww-row" variants={item}>
            <p className="ww-bad">{without}</p>
            <div className="ww-topic"><span className="ww-icon"><Icon size={16} /></span>{title}</div>
            <p className="ww-good">{withText}</p>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}

const Cell = ({ v }) =>
  v === true ? <Check className="yes" size={18} /> : v === false ? <X className="no" size={18} /> : <Minus className="part" size={18} />;

export default function Landing() {
  return (
    <div className="landing">
      {/* Nav */}
      <nav className="l-nav">
        <div className="brand dark">Robotronix<span>.</span></div>
        <div className="l-links">
          <a href="#ai">AI detection</a><a href="#how">How it works</a><a href="#features">Features</a><a href="#industries">Industries</a><a href="#faq">FAQ</a>
        </div>
        <Link to="/explore" className="btn primary sm l-round">Explore demo</Link>
      </nav>

      {/* Hero */}
      <header className="l-hero">
        <motion.div className="l-hero-text" {...stagger}>
          <motion.span className="l-pill" variants={item}>{T.hero.pill}</motion.span>
          <motion.h1 variants={item}>{T.hero.title[0]}<br /><em>{T.hero.title[1]}</em></motion.h1>
          <motion.p variants={item}>{T.hero.text}</motion.p>
          <motion.div className="l-cta" variants={item}>
            <Link to="/explore" className="btn primary lg l-round">Explore the platform <ArrowRight size={18} /></Link>
            <a href="#how" className="l-play"><Play size={16} fill="currentColor" /> See how it works</a>
          </motion.div>
          <motion.ul className="l-proof" variants={item}>
            {T.hero.points.map((p) => <li key={p}><CheckCircle2 size={16} /> {p}</li>)}
          </motion.ul>
          <motion.div className="l-jump" variants={item}>
            {T.heroLinks.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </motion.div>
        </motion.div>
        <HeroVisual />
      </header>

      {/* Stats band */}
      <motion.section className="l-stats" {...reveal}>
        {T.stats.map((s) => <div key={s.label}><strong>{s.value}</strong><span>{s.label}</span></div>)}
      </motion.section>

      {/* Before vs After — the core highlight */}
      <section className="l-section l-ba" id="before-after">
        <Heading eyebrow="Before vs after" title="See exactly what changed — in one glance." text="Robotronix lines up every pickup and return side by side, and AI highlights anything new. It's the clearest way to show a guest the condition of their car." />
        <motion.div className="ba-frame" {...reveal}>
          <img src="/landing/before-after.jpg" alt="Handover inspection vs return inspection with AI-detected damage" />
        </motion.div>
        <motion.div className="l-grid-3 ba-points" {...staggerInView}>
          {T.beforeAfter.points.map((p, i) => (
            <motion.div key={p.title} className="ba-point" variants={item}>
              <span className="ba-num">0{i + 1}</span>
              <div><h3>{p.title}</h3><p>{p.text}</p></div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Handover journey — line draws as you scroll */}
      <section className="l-section l-soft" id="journey">
        <Heading eyebrow="The handover journey" title="From booking to ready — every step on record." />
        <div className="journey">
          <motion.span className="journey-line" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.6, ease: "easeInOut" }} />
          {T.journey.map((j, i) => (
            <motion.div key={j.title} className="journey-step" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.2 }}>
              <span className={`journey-dot ${i === 5 ? "ai" : ""}`}>{i + 1}</span>
              <h3>{j.title}</h3>
              <p>{j.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* AI detection showcase */}
      <section className="l-section" id="ai">
        <Heading eyebrow="AI detection" title="AI that spots what the eye misses." text="Our models highlight dents, scratches, cracks and broken parts in seconds — with location and confidence — so your team can confirm and move on." />
        <motion.div className="det-grid" {...staggerInView}>
          {T.detections.map((d) => (
            <motion.div key={d.title} className="l-card det-card" variants={item} {...lift}>
              <DetectionPhoto d={d} />
              <h3>{d.title}</h3>
              <p>{d.text}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <WithWithout />

      {/* Why it matters */}
      <section className="l-section l-soft">
        <Heading eyebrow="Why it matters" title="Great customer experience starts with a well-kept vehicle." text="Robotronix gives your team a simple, AI-assisted routine for every handover — and gives your customers complete transparency." />
        <motion.div className="l-grid-3" {...staggerInView}>
          {T.outcomes.map((p) => (
            <motion.div key={p.who} className="l-card problem" variants={item}>
              <span className="l-tag">{p.who}</span>
              <p>{p.text}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* How it works */}
      <section className="l-section l-dark" id="how">
        <Heading eyebrow="How it works" title="Three steps. Every single handover." />
        <div className="l-steps">
          {T.steps.map(({ icon: Icon, title, text }, i) => (
            <motion.div key={title} className="l-step" {...reveal} transition={{ delay: i * 0.12 }}>
              <span className="l-step-num">0{i + 1}</span>
              <Icon size={26} />
              <h3>{title}</h3>
              <p>{text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Guest satisfaction */}
      <section className="l-section">
        <Heading eyebrow="Guest satisfaction" title="Happier guests. A calmer team." />
        <div className="sat-grid">
          {[["For your guests", Smile, T.satisfaction.guests], ["For your team", Users, T.satisfaction.team]].map(([title, Icon, list]) => (
            <motion.div key={title} className="l-card sat-card" {...reveal}>
              <h3><span className="l-icon"><Icon size={20} /></span> {title}</h3>
              <ul className="l-list">{list.map((x) => <li key={x}><CheckCircle2 size={18} /> {x}</li>)}</ul>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="l-section l-soft" id="features">
        <Heading eyebrow="Features" title="Everything you need to run a trusted fleet." />
        <motion.div className="l-grid-3" {...staggerInView}>
          {T.features.map(({ icon: Icon, title, text }) => (
            <motion.div key={title} className="l-card feature" variants={item} {...lift}>
              <span className="l-icon"><Icon size={20} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Industries — panels, no photos */}
      <section className="l-section" id="industries">
        <Heading eyebrow="Industries" title="One platform, shaped for your business." />
        <motion.div className="biz-list" {...staggerInView}>
          {Object.values(SCENARIOS).map((s) => <BusinessPanel key={s.id} scenario={s} />)}
        </motion.div>
      </section>

      {/* Sample report */}
      <section className="l-section l-soft l-report">
        <motion.div {...reveal}>
          <span className="l-eyebrow">Condition report</span>
          <h2>A clear report your customer will appreciate.</h2>
          <ul className="l-list">{T.reportPoints.map((p) => <li key={p}><CheckCircle2 size={18} /> {p}</li>)}</ul>
        </motion.div>
        <motion.div className="l-card report" {...reveal}>
          <div className="row-between"><strong>Handover report</strong><span className="badge tone-green">Sealed</span></div>
          <p className="muted small">Mercedes-Benz E-Class · MP09 HT 0007 · 26 Nov 2026, 08:42</p>
          <div className="report-thumbs">{[0, 1, 2, 3].map((i) => <img key={i} src="/vehicles/mercedes-e-class.jpg" alt="" />)}</div>
          <div className="report-rows">
            <span>Odometer</span><b className="mono">24,180 km</b>
            <span>Fuel</span><b>70%</b>
            <span>AI check</span><b>No new damage</b>
            <span>Confirmed by</span><b>Ms. Rao · Room 412 (OTP)</b>
          </div>
          <code className="report-seal"><ShieldCheck size={13} /> Seal A41F09C2</code>
        </motion.div>
      </section>

      {/* Compare */}
      <section className="l-section" id="compare">
        <Heading eyebrow="Compare" title="The smarter way to hand over a vehicle." />
        <motion.div className="l-table-wrap" {...reveal}>
          <table className="l-table">
            <thead><tr><th />{T.compare.columns.map((c, i) => <th key={c} className={i === 0 ? "us" : ""}>{c}</th>)}</tr></thead>
            <tbody>
              {T.compare.rows.map(([label, ...vals]) => (
                <tr key={label}><td>{label}</td>{vals.map((v, i) => <td key={i} className={i === 0 ? "us" : ""}><Cell v={v} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </section>

      {/* FAQ */}
      <section className="l-section l-faq" id="faq">
        <Heading eyebrow="FAQ" title="Questions we hear often." />
        {T.faqs.map((f) => (
          <details key={f.q} className="l-card"><summary>{f.q}</summary><p>{f.a}</p></details>
        ))}
      </section>

      {/* Final CTA */}
      <section className="l-final">
        <motion.div {...reveal}>
          <h2>Give every guest a handover they'll remember for the right reasons.</h2>
          <p>Explore the live demo for your business — no sign-up needed.</p>
          <Link to="/explore" className="btn l-btn-primary lg l-round">Explore the platform <ArrowRight size={18} /></Link>
        </motion.div>
      </section>

      <footer className="l-footer">
        <div className="brand">Robotronix<span>.</span></div>
        <span>© {new Date().getFullYear()} Robotronix · AI Vehicle Inspection & Handover Management</span>
      </footer>
    </div>
  );
}
