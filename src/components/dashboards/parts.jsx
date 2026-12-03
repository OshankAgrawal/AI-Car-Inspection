// Building blocks shared by the three role dashboards (Owner, Manager, Staff).
import { motion } from "motion/react";
import { Link, useNavigate } from "react-router-dom";
import { ResponsiveContainer, LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { CountUp, StatusBadge, Plate } from "../ui.jsx";
import { item, lift } from "../../animations/motion.js";
import { formatValue, relative } from "../../logic/format.js";
import { attentionList } from "../../logic/metrics.js";

const greeting = () => (new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 17 ? "Good afternoon" : "Good evening");

export const Greeting = ({ user, subtitle }) => (
  <motion.div className="page-head" variants={item}>
    <div>
      <p className="eyebrow">{user.role} · {subtitle}</p>
      <h1>{greeting()}, {user.name.split(" ")[0]}</h1>
    </div>
  </motion.div>
);

// Big navy card with the one number that matters most to this role
export const Hero = ({ label, value, format, note, children }) => (
  <motion.section className="hero-card" variants={item}>
    <p className="eyebrow light">{label}</p>
    <div className="hero-number"><CountUp value={value} format={format} /></div>
    {note && <p className="hero-note">{note}</p>}
    {children}
  </motion.section>
);

// Small number card. "to" makes it clickable.
export function Kpi({ label, value, format, note, tone, to }) {
  const navigate = useNavigate();
  return (
    <motion.button className={`card kpi ${tone && value > 0 ? "kpi-" + tone : ""}`} variants={item} {...lift} onClick={() => to && navigate(to)}>
      <span className="eyebrow">{label}</span>
      <span className="kpi-number"><CountUp value={value} format={format} /></span>
      {note && <span className="muted small">{note}</span>}
      {to && <ArrowUpRight className="kpi-arrow" size={16} />}
    </motion.button>
  );
}

// Line chart for several series: lines = [{ key, color }]
export const TrendChart = ({ title, note, data, xKey, lines, format, area }) => (
  <motion.section className="card chart-card" variants={item}>
    <h2>{title}</h2>
    {note && <p className="muted small">{note}</p>}
    <ResponsiveContainer width="100%" height={250}>
      {area ? (
        <AreaChart data={data} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#e3e8ef" vertical={false} />
          <XAxis dataKey={xKey} tickLine={false} axisLine={false} tick={{ fill: "#5b6778", fontSize: 12 }} />
          <YAxis tickLine={false} axisLine={false} width={56} tick={{ fill: "#5b6778", fontSize: 12 }} tickFormatter={(v) => (format === "inr" ? "₹" + Math.round(v / 1000) + "k" : v)} />
          <Tooltip formatter={(v) => formatValue(v, format)} />
          <Area type="monotone" dataKey={lines[0].key} stroke={lines[0].color} strokeWidth={2.5} fill={lines[0].color} fillOpacity={0.12} />
        </AreaChart>
      ) : (
        <LineChart data={data} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#e3e8ef" vertical={false} />
          <XAxis dataKey={xKey} tickLine={false} axisLine={false} tick={{ fill: "#5b6778", fontSize: 12 }} />
          <YAxis tickLine={false} axisLine={false} width={56} tick={{ fill: "#5b6778", fontSize: 12 }} tickFormatter={(v) => (format === "inr" ? "₹" + Math.round(v / 1000) + "k" : v)} />
          <Tooltip formatter={(v) => formatValue(v, format)} />
          <Legend />
          {lines.map((l) => <Line key={l.key} type="monotone" dataKey={l.key} stroke={l.color} strokeWidth={2.5} dot={{ r: 3 }} />)}
        </LineChart>
      )}
    </ResponsiveContainer>
  </motion.section>
);

// Vehicles that need someone's attention (overdue, damage review, maintenance)
export function Attention({ vehicles, title = "Needs attention" }) {
  const list = attentionList(vehicles);
  return (
    <motion.section className="card attention" variants={item}>
      <h2>{title}</h2>
      {list.length === 0 && <p className="empty"><CheckCircle2 size={18} /> All clear — nothing waiting.</p>}
      {list.map((v) => (
        <Link key={v.id} to={`/vehicles/${v.id}`} className="attention-row">
          <div><strong>{v.model}</strong><Plate reg={v.reg} /></div>
          <div className="attention-right">
            <StatusBadge vehicle={v} />
            {v.dueAt && <span className="muted small">due {relative(v.dueAt)}</span>}
          </div>
        </Link>
      ))}
    </motion.section>
  );
}
