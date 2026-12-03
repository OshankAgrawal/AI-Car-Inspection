// =========================================================
// LANDING PAGE TEXT — edit wording here, not in Landing.jsx.
// Icons are names from lucide-react (https://lucide.dev/icons).
// =========================================================
import { Camera, ScanSearch, UserCheck, Share2, LayoutDashboard, Smartphone, FileCheck2, Smile,
  Star, Heart, Scale, Eye, Workflow, BadgeCheck, IndianRupee, Timer, Ruler, Wrench, FileCheck, MonitorSmartphone } from "lucide-react";

export const hero = {
  pill: "AI vehicle inspection for hotels & rentals",
  title: ["Inspect every vehicle with AI.", "Hand over with confidence."],
  text: "Robotronix turns a phone camera into an AI inspector — every pickup and return is recorded, compared and verified, so your guests get a transparent handover and your team gets proof they can rely on.",
  points: ["12-angle guided capture", "AI damage detection", "Before vs after in one tap"],
};

// Quick-jump pills under the hero buttons (anchor ids on the page)
export const heroLinks = [["#before-after", "Before vs after"], ["#journey", "Journey"], ["#benefits", "With vs without AI"], ["#ai", "AI detection"], ["#how", "How it works"], ["#features", "Features"]];

// AI detection showcase — photo + boxes (x, y, w, h in % of the photo)
export const detections = [
  { img: "/landing/damage-fender.jpg", title: "Dent", text: "Deep and shallow dents on doors, fenders and panels.",
    boxes: [{ x: 18, y: 30, w: 32, h: 34, label: "Dent · 96%" }, { x: 48, y: 68, w: 14, h: 22, label: "Scratch · 91%" }] },
  { img: "/landing/damage-crack.jpg", title: "Crack", text: "Cracked bumpers and broken trims, even in tight corners.",
    boxes: [{ x: 3, y: 42, w: 36, h: 44, label: "Crack · 94%" }] },
  { img: "/landing/damage-bumper.jpg", title: "Bumper damage", text: "Deformation and paint loss on front and rear bumpers.",
    boxes: [{ x: 36, y: 6, w: 28, h: 50, label: "Dent · 93%" }] },
  { img: "/landing/damage-taillight.jpg", title: "Broken light", text: "Damaged headlights, tail lights and reflectors.",
    boxes: [{ x: 34, y: 66, w: 44, h: 26, label: "Broken light · 97%" }, { x: 36, y: 34, w: 24, h: 20, label: "Scratch · 89%" }] },
];

// Guest satisfaction section
export const satisfaction = {
  guests: ["A spotless, checked car every single time", "A clear condition report on their phone", "Fast, friendly handovers — no paperwork", "Nothing to argue about at checkout"],
  team: ["A simple guided routine any staff member can follow", "AI does the spotting, your team confirms", "Every vehicle's history in one place", "Live view of what's ready, booked and on the road"],
};

export const stats = [
  { value: "< 3 min", label: "for a complete AI-assisted inspection" },
  { value: "12", label: "guided photo angles for a consistent record" },
  { value: "100%", label: "of handovers confirmed by the customer" },
  { value: "1 tap", label: "to share a condition report" },
];

// "Why it matters" — positive outcomes per business
export const outcomes = [
  { who: "Hotels & resorts", text: "Guest cars that are clean, checked and ready on time — a premium transport experience that shows up in your reviews." },
  { who: "Car rentals", text: "Quick, transparent pickups and returns. Customers see exactly what they signed for, and drive away with confidence." },
  { who: "Two-wheeler rentals", text: "Bikes, helmets and gear checked out and back in within minutes — happy riders, well-kept fleet." },
];

export const steps = [
  { icon: Camera, title: "Capture", text: "Staff follow a guided capture on any phone — every angle, odometer, fuel and checklist, time-stamped automatically." },
  { icon: ScanSearch, title: "Inspect with AI", text: "AI reviews the photos and highlights anything new since the last handover. Your team confirms each finding in one tap." },
  { icon: Share2, title: "Confirm & share", text: "The customer confirms with an OTP and receives a clear condition report. Everyone starts on the same page." },
];

export const features = [
  { icon: Smartphone, title: "Guided capture", text: "Fixed angles in a fixed order, so every inspection is consistent." },
  { icon: ScanSearch, title: "AI damage detection", text: "Scratches, dents and cracks highlighted with location and confidence." },
  { icon: UserCheck, title: "Human-confirmed results", text: "AI assists, your team decides — accurate records every time." },
  { icon: Smile, title: "Transparent for customers", text: "Customers see their vehicle's condition report instantly, building trust." },
  { icon: LayoutDashboard, title: "Fleet at a glance", text: "Availability, trips, rentals and vehicle health on one calm dashboard." },
  { icon: FileCheck2, title: "Complete vehicle history", text: "Every inspection and handover on a secure, searchable timeline." },
];

export const reportPoints = [
  "Time-stamped photos from every angle",
  "Odometer, fuel level and checklist",
  "AI findings confirmed by your team",
  "Customer OTP confirmation and secure seal",
];

// Comparison table: true = yes, false = no, "partial" = partly
export const compare = {
  columns: ["Robotronix", "Paper checklist", "Phone photos on chat"],
  rows: [
    ["Same angles at every handover", true, false, false],
    ["Time-stamped, secure record", true, false, "partial"],
    ["AI highlights new damage", true, false, false],
    ["Customer confirms digitally", true, "partial", false],
    ["Pickup vs return side-by-side", true, false, false],
    ["Live fleet dashboard", true, false, false],
    ["Searchable history per vehicle", true, false, false],
  ],
};

export const faqs = [
  { q: "Do we need special cameras or hardware?", a: "No. Your team uses the phones they already have. The platform runs in the browser." },
  { q: "How does the AI work?", a: "AI reviews the inspection photos and highlights possible damage. A team member confirms every finding, so records stay accurate." },
  { q: "How long does an inspection take?", a: "Under three minutes for a car once staff are used to the guided flow." },
  { q: "What does the customer see?", a: "A clear condition report with photos, readings and their confirmation — shared instantly by link." },
  { q: "Which businesses is it for?", a: "Hotels and resorts managing guest cars, self-drive car rentals and two-wheeler rentals. Valet inspection is available as an add-on for hotels." },
];

// Before vs After highlight
export const beforeAfter = {
  points: [
    { title: "Same angles, every time", text: "Pickup and return photos are taken from identical positions, so they line up perfectly." },
    { title: "AI marks what changed", text: "New scratches and dents are boxed and labelled with size and location automatically." },
    { title: "Shared with the guest instantly", text: "Both sides of the comparison go into one clear report — no guesswork, no argument." },
  ],
};

// Handover journey (animated roadmap) — one entry per stage
export const journey = [
  { title: "Booking", text: "Guest trip or rental booked; vehicle reserved." },
  { title: "Pickup inspection", text: "Guided 12-angle capture, odometer and fuel." },
  { title: "Guest confirms", text: "OTP confirmation and instant condition report." },
  { title: "On the road", text: "Live status on the dashboard; due time tracked." },
  { title: "Return inspection", text: "Same angles captured again on return." },
  { title: "AI before vs after", text: "AI compares both sets and highlights changes." },
  { title: "Ready for next guest", text: "Vehicle cleared — or sent to repair with full proof." },
];

// "Without AI vs With AI" toggle section — one card per benefit
export const benefits = [
  { icon: Star, title: "Reputation & reviews", without: "Damage complaints end up as public 1-star reviews.", with: "Concerns are settled with proof before the guest checks out." },
  { icon: Heart, title: "Guest satisfaction", without: "Guests wait while staff fill paper forms.", with: "A 3-minute handover and a condition report on their phone." },
  { icon: Scale, title: "Dispute resolution", without: "Your word against the guest's — nobody wins.", with: "Before-and-after photos settle it in seconds, fairly." },
  { icon: Eye, title: "Transparency", without: "The guest never sees what was recorded.", with: "The guest receives the exact same report your team sees." },
  { icon: Workflow, title: "Smooth operations", without: "Every staff member inspects differently.", with: "A guided flow anyone can follow from day one." },
  { icon: BadgeCheck, title: "Staff accountability", without: "“It wasn’t on my shift.”", with: "Every handover is signed with name, time and photos." },
  { icon: IndianRupee, title: "Revenue protection", without: "Repair costs are quietly absorbed by the business.", with: "Damage is recovered from the right party, with evidence." },
  { icon: Timer, title: "Faster turnaround", without: "Cars sit idle until someone checks them.", with: "Vehicles are cleared and ready for the next guest sooner." },
  { icon: Ruler, title: "Consistent standards", without: "Quality depends on who is on duty.", with: "The same 12 angles and checklist, every shift, every branch." },
  { icon: Wrench, title: "Early maintenance alerts", without: "Small damage is missed until it becomes expensive.", with: "Issues are flagged early and fixed while they're cheap." },
  { icon: FileCheck, title: "Insurance-ready records", without: "Missing photos weaken insurance claims.", with: "Time-stamped, sealed evidence ready to send to insurers." },
  { icon: MonitorSmartphone, title: "Management visibility", without: "Phone calls just to know where cars are.", with: "A live dashboard of every vehicle, from anywhere." },
];
