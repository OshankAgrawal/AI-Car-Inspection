// =========================================================
// MONEY DATA FOR REPORTS
// Purchase prices and running costs (approximate Indian ex-showroom, in ₹).
// generateHistory() creates 12 months of demo bookings + expenses per vehicle,
// so reports have realistic numbers without a huge data file.
// The random numbers are "seeded" → same demo data every time.
// =========================================================

export const PURCHASE_COST = {
  "Mercedes-Benz E-Class": 7800000, "BMW 5 Series": 7300000, "Audi Q2": 3600000,
  "Toyota Innova Hycross": 2600000, "Kia Carens": 1600000, "Force Traveller 18-Seater": 1900000,
  "Toyota Corolla Altis": 1800000, "Honda City": 1400000,
  "Maruti Suzuki Dzire": 800000, "Hyundai Aura": 850000, "Tata Tiago": 650000, "Hyundai Grand i10 Nios": 750000,
  "Hyundai i20": 950000, "Maruti Suzuki Swift": 800000, "Maruti Suzuki Baleno": 900000, "Maruti Suzuki Brezza": 1200000,
  "Hyundai Creta": 1600000, "Kia Seltos": 1650000,
  "Royal Enfield Himalayan": 310000, "Royal Enfield Classic 350": 230000, "Royal Enfield Hunter 350": 175000,
  "Bajaj Pulsar 220F": 150000, "KTM 390 Duke": 330000, "KTM 390 Adventure": 380000,
};

// Hotel guest trips are charged per trip (₹) by category
export const TRIP_RATE = { "Luxury sedan": 4500, "Luxury SUV": 4000, "Luxury MPV": 5500, MPV: 2800, "Passenger van": 7500, "Executive sedan": 3000, Sedan: 2200 };

export const EXPENSE_TYPES = ["Service", "Repair", "Tyres", "Insurance", "Fuel", "Cleaning", "Other"];

const NAMES = ["Aditya Rao", "Priya Nair", "Karan Shah", "Neha Gupta", "Rohit Malhotra", "Sneha Iyer", "Vivek Jain", "Ananya Das", "Farah Khan", "Arjun Mehta"];
const DAY = 86400000;

// Small seeded random generator (same seed → same numbers)
function seeded(text) {
  let s = [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function generateHistory(vehicle, scenarioId) {
  const rand = seeded(vehicle.id);
  const between = (a, b) => Math.round(a + rand() * (b - a));
  const isHotel = scenarioId === "hotel";
  const isBike = vehicle.category === "Motorcycle";
  const cost = PURCHASE_COST[vehicle.model] || 1000000;
  const bookings = [];
  const expenses = [];
  const addExpense = (daysAgo, type, amount) =>
    expenses.push({ id: `${vehicle.id}-e${expenses.length}`, vehicleId: vehicle.id, date: new Date(Date.now() - daysAgo * DAY).toISOString(), type, amount });

  // Bookings / trips over the last 365 days
  for (let day = 365; day > 2; ) {
    if (rand() < (isHotel ? 0.6 : 0.55)) {
      const days = isHotel ? 1 : between(1, isBike ? 3 : 4);
      const amount = isHotel ? TRIP_RATE[vehicle.category] || 2500 : days * (vehicle.price || 1500);
      const km = days * between(isHotel ? 25 : 90, isHotel ? 90 : 220);
      const damaged = rand() < 0.06;
      const repair = damaged ? between(2500, 9000) : 0;
      if (damaged) addExpense(day - days, "Repair", repair);
      bookings.push({
        id: `${vehicle.id}-b${bookings.length}`, vehicleId: vehicle.id, customer: NAMES[between(0, NAMES.length - 1)],
        start: new Date(Date.now() - day * DAY).toISOString(), end: new Date(Date.now() - (day - days) * DAY).toISOString(),
        amount, km, damage: damaged, recovered: damaged && !isHotel ? Math.round(repair * 0.85) : 0,
      });
      if (isHotel) addExpense(day, "Fuel", Math.round(km * 9)); // hotel pays fuel for guest trips
      day -= days + (isHotel ? 0 : between(0, 2));
    } else day -= 1;
  }

  // Regular running costs
  for (let d = between(20, 80); d < 365; d += 90) addExpense(d, "Service", isBike ? between(1200, 2500) : between(4500, 12000));
  for (let d = 15; d < 365; d += 30) addExpense(d, "Cleaning", isBike ? 300 : 900);
  addExpense(between(10, 350), "Insurance", Math.round(cost * 0.028));
  if (rand() < 0.4) addExpense(between(10, 350), "Tyres", isBike ? 4500 : between(14000, 26000));

  const purchaseDate = new Date(Date.now() - between(400, 1000) * DAY).toISOString();
  return { purchaseCost: cost, purchaseDate, bookings, expenses };
}
