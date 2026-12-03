// Hotel and Resort demo data — the hotel's own guest cars.
// "Guest" + "Trip" in info show who the car is serving. Registration numbers are fictional.
import { hoursFromNow } from "../logic/format.js";

export default {
  baseline: { onTime: 97 },
  trend: [48, 52, 55, 51, 63, 71, 66], // guest trips per day, last 7 days
  vehicles: [
    { id: "h1", kind: "fleet", image: "mercedes-e-class", model: "Mercedes-Benz E-Class", category: "Luxury sedan", reg: "MP09 HT 0007", status: "in_use", customer: "Chauffeur Suresh P.", dueAt: hoursFromNow(2), info: { Guest: "Mr. Malhotra · Suite 701", Trip: "Airport pickup" } },
    { id: "h2", kind: "fleet", image: "bmw-5-series", model: "BMW 5 Series", category: "Luxury sedan", reg: "MP09 HT 0505", status: "available", info: { Chauffeur: "Joseph R.", Bay: "B-01" } },
    { id: "h3", kind: "fleet", image: "audi-q2", model: "Audi Q2", category: "Luxury SUV", reg: "MP09 HT 0606", status: "reserved", customer: "Ms. Rao · Room 412", info: { Trip: "City tour 16:00", Chauffeur: "Manoj T." } },
    { id: "h4", kind: "fleet", image: "innova-crysta", model: "Toyota Innova Hycross", category: "MPV", reg: "MP09 HT 1201", status: "available", info: { Use: "Family transfers", Bay: "B-04" } },
    { id: "h5", kind: "fleet", image: "kia-carens", model: "Kia Carens", category: "MPV", reg: "MP09 HT 3318", status: "in_use", customer: "Chauffeur Anil K.", dueAt: hoursFromNow(-1), info: { Guest: "Iyer family · Room 305", Trip: "Railway station drop" } },
    { id: "h6", kind: "fleet", image: "force-traveller", model: "Force Traveller 18-Seater", category: "Passenger van", reg: "MP09 HT 5520", status: "in_use", customer: "Chauffeur Manoj T.", dueAt: hoursFromNow(4), info: { Guest: "Wedding group · 16 pax", Trip: "Venue shuttle" } },
    { id: "h7", kind: "fleet", image: "corolla-altis", model: "Toyota Corolla Altis", category: "Executive sedan", reg: "MP09 HT 2204", status: "maintenance", info: { Note: "AC service" } },
    { id: "h8", kind: "fleet", image: "honda-city", model: "Honda City", category: "Sedan", reg: "MP09 HT 4471", status: "review", customer: "Chauffeur Ravi K.", info: { Trip: "Airport drop (returned)" },
      findings: [{ angle: "Rear-left corner", part: "Rear bumper", type: "Scratch", severity: "Minor", confidence: 0.88, x: 30, y: 62 }] },
  ],
};
