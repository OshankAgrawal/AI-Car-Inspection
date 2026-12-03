// =========================================================
// BUSINESS TYPE SETTINGS
// One entry per business. Changing text, accent colour, demo users
// or dashboard numbers here needs no code changes elsewhere.
//
// dashboard.chart → 7-day trend on the manager dashboard (values come from the data file: trend)
//                   Role dashboards live in components/dashboards/
// highlights      → 3 short feature chips shown on the business panels
// addons          → optional modules shown under "Add-ons" in the sidebar
// =========================================================
import { Hotel, Car, Bike, Wrench } from "lucide-react";

export const SCENARIOS = {
  rental: {
    id: "rental",
    highlights: ["AI damage check", "Customer OTP sign-off", "Revenue & utilisation"], // chips on business panels
    photo: "/business/rental.jpg", // business photo (Pexels, free to use)
    name: "Rental",
    tagline: "Self-drive car rental with a clear condition record at every pickup and return.",
    icon: Car,
    accent: "#0e9f9a",
    fleetLifecycle: "rental",
    vehiclesLabel: "Fleet",
    labels: { in_use: "On rent" },
    users: [
      { name: "Vikram Jain", role: "Owner" },
      { name: "Pooja Sharma", role: "Branch Manager" },
      { name: "Imran Khan", role: "Counter Staff" },
    ],
    dashboard: {
      chart: { title: "Daily rental revenue", format: "inr" },
    },
  },

  service: {
    id: "service",
    highlights: ["Dock camera inspection", "Home / office pickup proof", "End to false damage claims"],
    photo: "/business/rental.jpg",
    name: "Service Station",
    tagline: "Inspect every car at check-in, pickup and delivery — so a customer can never claim the scratch happened in service.",
    icon: Wrench,
    accent: "#7c3aed",
    fleetLifecycle: "service",
    vehiclesLabel: "Visits",
    labels: { reserved: "Pickup scheduled", in_use: "In service", available: "Delivered", review: "Held · new damage" },
    users: [
      { name: "Anil Mehta", role: "Super Admin" },
      { name: "Rajesh Gupta", role: "Owner" },
      { name: "Vikas Sharma", role: "Workshop Manager" },
      { name: "Kiran Patel", role: "Service Advisor" },
      { name: "Ramesh Yadav", role: "Pickup Driver" },
    ],
    dashboard: { chart: { title: "Inspections per day" } },
  },

  hotel: {
    id: "hotel",
    highlights: ["Guest trip bookings", "Chauffeur handovers", "Valet add-on"], // chips on business panels
    photo: "/business/hotel.jpg",
    name: "Hotel and Resort",
    tagline: "Manage your guest cars, chauffeurs and trips — every vehicle guest-ready, every time.",
    icon: Hotel,
    accent: "#b8862b",
    fleetLifecycle: "fleet",
    vehiclesLabel: "Guest fleet",
    labels: { in_use: "On guest trip" },
    users: [
      { name: "Meera Kapoor", role: "General Manager" },
      { name: "Arjun Singh", role: "Transport Manager" },
      { name: "Ravi Kumar", role: "Chauffeur" },
    ],
    dashboard: {
      chart: { title: "Guest trips per day" },
    },
    addons: ["valet"],
  },

  bike: {
    id: "bike",
    highlights: ["Helmet & gear tracking", "Bike-specific checklist", "Rental utilisation"], // chips on business panels
    photo: "/business/bike.jpg", // Pexels, free to use
    name: "Two Wheeler Rental",
    tagline: "Bikes, helmets and gear — every item checked out and checked back in.",
    icon: Bike,
    accent: "#e4572e",
    fleetLifecycle: "rental",
    vehiclesLabel: "Bikes",
    labels: { in_use: "On rent" },
    users: [
      { name: "Rahul Verma", role: "Owner" },
      { name: "Sneha Patil", role: "Counter Staff" },
    ],
    dashboard: {
      chart: { title: "Bikes on rent per day" },
    },
  },
};
