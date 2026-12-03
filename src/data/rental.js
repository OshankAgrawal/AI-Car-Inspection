// Self-drive car rental demo data. price = rent per day (₹). Registration numbers are fictional.
import { hoursFromNow } from "../logic/format.js";

export default {
  baseline: { recovered: 38400 },
  trend: [42600, 38900, 45100, 51800, 49200, 56400, 53900], // revenue per day, last 7 days
  vehicles: [
    { id: "r1", kind: "fleet", image: "maruti-dzire", model: "Maruti Suzuki Dzire", category: "Compact sedan", reg: "MP09 RC 1101", price: 1600, status: "available", info: { Branch: "Vijay Nagar" } },
    { id: "r2", kind: "fleet", image: "hyundai-aura", model: "Hyundai Aura", category: "Compact sedan", reg: "MP09 RC 1102", price: 1700, status: "in_use", customer: "Aditya Rao", dueAt: hoursFromNow(5), info: { Branch: "Vijay Nagar" } },
    { id: "r3", kind: "fleet", image: "tata-tiago", model: "Tata Tiago", category: "Budget hatchback", reg: "MP09 RC 1103", price: 1300, status: "available", info: { Branch: "Airport" } },
    { id: "r4", kind: "fleet", image: "hyundai-grand-i10-nios", model: "Hyundai Grand i10 Nios", category: "Hatchback", reg: "MP09 RC 1104", price: 1400, status: "in_use", customer: "Priya Nair", dueAt: hoursFromNow(-3), info: { Branch: "Airport" } },
    { id: "r5", kind: "fleet", image: "hyundai-i20", model: "Hyundai i20", category: "Premium hatchback", reg: "MP09 RC 1105", price: 1900, status: "reserved", customer: "Karan Shah", dueAt: hoursFromNow(30), info: { Pickup: "Today 17:00" } },
    { id: "r6", kind: "fleet", image: "maruti-swift", model: "Maruti Suzuki Swift", category: "Hatchback", reg: "MP09 RC 1106", price: 1500, status: "in_use", customer: "Sahil Arora", dueAt: hoursFromNow(20), info: { Branch: "Vijay Nagar" } },
    { id: "r7", kind: "fleet", image: "maruti-baleno", model: "Maruti Suzuki Baleno", category: "Premium hatchback", reg: "MP09 RC 1107", price: 1800, status: "review", customer: "Ritu Bansal", info: { Branch: "Airport" },
      findings: [{ angle: "Front-right corner", part: "Front bumper", type: "Dent", severity: "Moderate", confidence: 0.91, x: 68, y: 58 }] },
    { id: "r8", kind: "fleet", image: "maruti-brezza", model: "Maruti Suzuki Brezza", category: "Compact SUV", reg: "MP09 RC 1108", price: 2400, status: "in_use", customer: "Nikhil Jain", dueAt: hoursFromNow(48), info: { Branch: "Vijay Nagar" } },
    { id: "r9", kind: "fleet", image: "hyundai-creta", model: "Hyundai Creta", category: "SUV", reg: "MP09 RC 1109", price: 3200, status: "available", info: { Branch: "Airport" } },
    { id: "r10", kind: "fleet", image: "kia-seltos", model: "Kia Seltos", category: "SUV", reg: "MP09 RC 1110", price: 3300, status: "in_use", customer: "Megha Saxena", dueAt: hoursFromNow(-1), info: { Branch: "Vijay Nagar" } },
    { id: "r11", kind: "fleet", image: "innova-crysta", model: "Toyota Innova Hycross", category: "MPV", reg: "MP09 RC 1111", price: 4200, status: "maintenance", info: { Note: "Tyre replacement" } },
    { id: "r12", kind: "fleet", image: "kia-carens", model: "Kia Carens", category: "MPV", reg: "MP09 RC 1112", price: 3000, status: "in_use", customer: "Gaurav Tiwari", dueAt: hoursFromNow(26), info: { Branch: "Airport" } },
  ],
};
