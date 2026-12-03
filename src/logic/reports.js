// =========================================================
// REPORT CALCULATIONS — plain functions, no UI.
// vehicleRow() = one row of the per-vehicle table for a date range.
// All money in ₹. "Net" = revenue + damage recovered − running cost.
// =========================================================

const DAY = 86400000;
const inRange = (date, from, to) => new Date(date) >= from && new Date(date) <= to;
const sum = (list, key) => list.reduce((total, x) => total + (x[key] || 0), 0);

export function vehicleRow(vehicle, bookings, expenses, events, from, to) {
  const days = Math.max(1, Math.round((to - from) / DAY));
  const myBookings = bookings.filter((b) => b.vehicleId === vehicle.id && inRange(b.start, from, to));
  const myExpenses = expenses.filter((e) => e.vehicleId === vehicle.id && inRange(e.date, from, to));
  const charges = events.filter((e) => e.vehicleId === vehicle.id && e.charge && inRange(e.at, from, to));

  const revenue = sum(myBookings, "amount");
  const recovered = sum(myBookings, "recovered") + sum(charges, "charge");
  const cost = sum(myExpenses, "amount");
  const km = sum(myBookings, "km");
  const daysUsed = myBookings.reduce((t, b) => t + Math.max(1, Math.round((new Date(b.end) - new Date(b.start)) / DAY)), 0);
  const net = revenue + recovered - cost;

  // Lifetime payback: how much of the purchase price has been earned back (all bookings, all expenses)
  const allIn = sum(bookings.filter((b) => b.vehicleId === vehicle.id), "amount");
  const allOut = sum(expenses.filter((e) => e.vehicleId === vehicle.id), "amount");

  return {
    vehicle,
    investment: vehicle.purchaseCost || 0,
    revenue, recovered, cost, net, km,
    bookings: myBookings.length,
    incidents: myBookings.filter((b) => b.damage).length,
    repairs: sum(myExpenses.filter((e) => e.type === "Repair"), "amount"),
    utilisation: Math.min(100, (daysUsed / days) * 100),
    costPerKm: km ? cost / km : 0,
    revenuePerDay: revenue / days,
    roi: vehicle.purchaseCost ? ((net / days) * 365 / vehicle.purchaseCost) * 100 : 0, // annualised
    payback: vehicle.purchaseCost ? ((allIn - allOut) / vehicle.purchaseCost) * 100 : 0,
  };
}

// Totals across all rows
export function totals(rows) {
  const t = {};
  ["investment", "revenue", "recovered", "cost", "net", "km", "bookings", "incidents", "repairs"].forEach((k) => (t[k] = sum(rows, k)));
  t.utilisation = rows.length ? sum(rows, "utilisation") / rows.length : 0;
  t.costPerKm = t.km ? t.cost / t.km : 0;
  t.roi = t.investment ? (rows.reduce((x, r) => x + (r.roi * r.investment) / 100, 0) / t.investment) * 100 : 0;
  t.recoveryRate = t.repairs ? Math.min(100, (t.recovered / t.repairs) * 100) : 0;
  return t;
}

// Spend grouped by type, biggest first: [{ type, amount }]
export function expenseBreakdown(expenses, vehicleIds, from, to) {
  const groups = {};
  expenses
    .filter((e) => vehicleIds.has(e.vehicleId) && inRange(e.date, from, to))
    .forEach((e) => (groups[e.type] = (groups[e.type] || 0) + e.amount));
  return Object.entries(groups).map(([type, amount]) => ({ type, amount })).sort((a, b) => b.amount - a.amount);
}

// Three plain-language insights for the top of the report
export function insights(rows, inr) {
  if (!rows.length) return [];
  const best = [...rows].sort((a, b) => b.net - a.net)[0];
  const worst = [...rows].sort((a, b) => a.net - b.net)[0];
  const idle = [...rows].sort((a, b) => a.utilisation - b.utilisation)[0];
  return [
    `Top performer: ${best.vehicle.model} (${best.vehicle.reg}) earned ${inr(best.net)} net.`,
    worst.net < 0 ? `Watch: ${worst.vehicle.model} cost ${inr(-worst.net)} more than it earned.` : `Every vehicle is in profit for this period.`,
    `Least used: ${idle.vehicle.model} at ${Math.round(idle.utilisation)}% utilisation — consider pricing or reallocation.`,
  ];
}

// Month-by-month income vs cost for the chart: [{ month: "Dec 25", Income, Cost }]
export function monthlyTrend(bookings, expenses, vehicleIds, from, to) {
  const months = [];
  for (let d = new Date(from.getFullYear(), from.getMonth(), 1); d <= to; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
    const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    const income = bookings.filter((b) => vehicleIds.has(b.vehicleId) && inRange(b.start, d, end)).reduce((t, b) => t + b.amount + (b.recovered || 0), 0);
    const cost = expenses.filter((e) => vehicleIds.has(e.vehicleId) && inRange(e.date, d, end)).reduce((t, e) => t + e.amount, 0);
    months.push({ month: label, Income: income, Cost: cost });
  }
  return months;
}

// Download rows as a CSV file (opens in Excel)
export function downloadCSV(rows, filename) {
  const head = ["Vehicle", "Registration", "Investment", "Revenue", "Recovered", "Running cost", "Net", "Bookings", "Km", "Utilisation %", "Cost per km", "Annual ROI %", "Payback %"];
  const lines = rows.map((r) => [r.vehicle.model, r.vehicle.reg, r.investment, r.revenue, r.recovered, r.cost, r.net, r.bookings, r.km,
    r.utilisation.toFixed(0), r.costPerKm.toFixed(1), r.roi.toFixed(1), r.payback.toFixed(1)].join(","));
  const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: filename });
  link.click();
}
