// Small inline form on the vehicle page: record money spent on this vehicle.
import { useState } from "react";
import { Plus } from "lucide-react";
import { useStore } from "../logic/store.jsx";
import { EXPENSE_TYPES } from "../data/finance.js";

export default function ExpenseForm({ vehicle, user }) {
  const { actions } = useStore();
  const empty = { type: "Service", amount: "", date: new Date().toISOString().slice(0, 10) };
  const [form, setForm] = useState(empty);
  const set = (k, v) => setForm({ ...form, [k]: v });

  const save = () => {
    actions.addExpense({ ...form, vehicleId: vehicle.id, amount: Number(form.amount), date: new Date(form.date).toISOString() }, user);
    setForm(empty);
  };

  return (
    <div className="expense-form">
      <select value={form.type} onChange={(e) => set("type", e.target.value)}>{EXPENSE_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
      <input type="number" placeholder="Amount ₹" value={form.amount} onChange={(e) => set("amount", e.target.value)} />
      <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
      <button className="btn primary sm" disabled={!(Number(form.amount) > 0)} onClick={save}><Plus size={14} /> Add expense</button>
    </div>
  );
}
