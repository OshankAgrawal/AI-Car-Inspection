// Vehicle photo with a fallback.
// - Fleet vehicles: catalogue photo from public/vehicles/<image>.jpg
// - Missing photo: icon tile instead (never a wrong photo)
import { useState } from "react";
import { Car, Bike, Bus, Truck } from "lucide-react";

function iconFor(category = "") {
  if (category === "Motorcycle") return Bike;
  if (/van|bus/i.test(category)) return Bus;
  if (/truck|pickup/i.test(category)) return Truck;
  return Car;
}

export default function VehicleImage({ vehicle, className = "" }) {
  const [failed, setFailed] = useState(false);
  const Icon = iconFor(vehicle.category);

  // Uploaded photo (vehicle.photo) wins over the catalogue image
  const src = vehicle.photo || (vehicle.image && `/vehicles/${vehicle.image}.jpg`);
  if (src && !failed) {
    return (
      <div className={`vimg ${className}`}>
        <img src={src} alt={vehicle.model} loading="lazy" onError={() => setFailed(true)} />
      </div>
    );
  }

  return (
    <div className={`vimg vimg-fallback ${className}`}>
      <Icon size={56} strokeWidth={1.2} />
      <span className="vimg-note">Photo pending</span>
    </div>
  );
}
