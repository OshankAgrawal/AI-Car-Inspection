// Optional add-on modules. A business lists the ones it can buy in scenarios.js → addons.
// These are previews only (not built yet) — shown to demonstrate future value to the client.
import { Car, Camera, Ticket, Timer, Scale } from "lucide-react";

export const ADDONS = {
  valet: {
    name: "Valet Inspection",
    icon: Car,
    summary: "Extend the same photo-proof handover to guests' own cars at the porch.",
    steps: [
      { icon: Camera, title: "Arrival capture", text: "The valet captures the guest's car from fixed angles in under two minutes." },
      { icon: Ticket, title: "Digital ticket", text: "The guest instantly receives a ticket with their car's photos — full transparency from the first minute." },
      { icon: Timer, title: "Smart retrieval", text: "Guests request their car from the ticket; staff see a live queue with timers." },
      { icon: Scale, title: "Concern resolution", text: "If a guest raises a concern, arrival and departure photos appear side by side for a quick, fair answer." },
    ],
    benefits: ["Higher guest trust and review scores", "Faster car retrieval", "Concerns resolved in minutes with evidence"],
  },
};
