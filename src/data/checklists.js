// Photo angles and checklists used by the handover wizard.
// Cars and motorcycles have different lists — add or remove items here freely.

export const CAR_ANGLES = [
  "Front", "Rear", "Left side", "Right side",
  "Front-left corner", "Front-right corner", "Rear-left corner", "Rear-right corner",
  "Odometer", "Fuel gauge", "Interior front", "Interior rear",
];

export const BIKE_ANGLES = ["Left side", "Right side", "Front", "Rear", "Tank top", "Console", "Tyres close-up"];

export const CAR_CHECKLIST = [
  "Tyres & spare wheel", "Headlights & indicators", "Wipers & windscreen", "AC working",
  "Documents in glovebox", "Jack & toolkit", "Interior clean",
];

export const BIKE_CHECKLIST = [
  "Front & rear tyres", "Wheels & rims", "Brakes", "Headlight & indicators", "Mirrors",
  "Handlebar", "Clutch & accelerator", "Engine & exhaust", "Seat", "Body panels & tank",
  "Windshield (if fitted)", "Helmet condition", "Accessories issued",
];

export const isBike = (vehicle) => vehicle.category === "Motorcycle";
export const anglesFor = (vehicle) => (isBike(vehicle) ? BIKE_ANGLES : CAR_ANGLES);
export const checklistFor = (vehicle) => (isBike(vehicle) ? BIKE_CHECKLIST : CAR_CHECKLIST);
