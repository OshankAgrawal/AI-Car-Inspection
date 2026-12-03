// Two-wheeler rental demo data. Helmets and gear are tracked in "info". Registration numbers are fictional.
import { hoursFromNow } from "../logic/format.js";

export default {
  baseline: { recovered: 14600 },
  trend: [9, 11, 10, 13, 15, 18, 16], // bikes on rent per day
  vehicles: [
    { id: "b1", kind: "fleet", image: "re-himalayan-450", model: "Royal Enfield Himalayan", category: "Motorcycle", reg: "MP09 BK 4501", price: 1800, status: "in_use", customer: "Aman Thakur", dueAt: hoursFromNow(52), info: { Engine: "452 cc", Helmets: "2 issued", Gear: "Saddle bags" } },
    { id: "b2", kind: "fleet", image: "re-himalayan-450", model: "Royal Enfield Himalayan", category: "Motorcycle", reg: "MP09 BK 4502", price: 1800, status: "available", info: { Engine: "452 cc" } },
    { id: "b3", kind: "fleet", image: "re-classic-350", model: "Royal Enfield Classic 350", category: "Motorcycle", reg: "MP09 BK 3501", price: 1200, status: "in_use", customer: "Isha Kulkarni", dueAt: hoursFromNow(-4), info: { Engine: "349 cc", Helmets: "1 issued" } },
    { id: "b4", kind: "fleet", image: "re-classic-350", model: "Royal Enfield Classic 350", category: "Motorcycle", reg: "MP09 BK 3502", price: 1200, status: "available", info: { Engine: "349 cc" } },
    { id: "b5", kind: "fleet", image: "re-hunter-350", model: "Royal Enfield Hunter 350", category: "Motorcycle", reg: "MP09 BK 3503", price: 1000, status: "reserved", customer: "Yash Pandey", dueAt: hoursFromNow(28), info: { Engine: "349 cc", Pickup: "Today 16:30" } },
    { id: "b6", kind: "fleet", image: "bajaj-pulsar-220f", model: "Bajaj Pulsar 220F", category: "Motorcycle", reg: "MP09 BK 2201", price: 800, status: "review", customer: "Tarun Mishra", info: { Engine: "220 cc", Helmets: "1 returned scratched" },
      findings: [{ angle: "Left side", part: "Fuel tank", type: "Scratch", severity: "Minor", confidence: 0.84, x: 45, y: 40 }] },
    { id: "b7", kind: "fleet", image: "ktm-390-duke", model: "KTM 390 Duke", category: "Motorcycle", reg: "MP09 BK 3901", price: 1600, status: "in_use", customer: "Rhea Fernandes", dueAt: hoursFromNow(6), info: { Engine: "399 cc", Helmets: "2 issued" } },
    { id: "b8", kind: "fleet", image: "ktm-390-adventure", model: "KTM 390 Adventure", category: "Motorcycle", reg: "MP09 BK 3902", price: 2000, status: "maintenance", info: { Engine: "399 cc", Note: "Chain set replacement" } },
  ],
};
