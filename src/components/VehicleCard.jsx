// Card shown in the vehicle grid. Click opens the vehicle page.
import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import VehicleImage from "./VehicleImage.jsx";
import { StatusBadge, Plate } from "./ui.jsx";
import { item, lift } from "../animations/motion.js";
import { inr, relative } from "../logic/format.js";

export default function VehicleCard({ vehicle }) {
  const navigate = useNavigate();

  // One line of the most useful info for this vehicle
  const detail = vehicle.customer
    ? `${vehicle.customer}${vehicle.dueAt ? " · due " + relative(vehicle.dueAt) : ""}`
    : Object.entries(vehicle.info || {}).map(([k, v]) => `${k}: ${v}`)[0];

  return (
    <motion.article className="card vcard" variants={item} {...lift} onClick={() => navigate(`/vehicles/${vehicle.id}`)}>
      <VehicleImage vehicle={vehicle} />
      <div className="vcard-body">
        <div className="row-between">
          <span className="eyebrow">{vehicle.category}</span>
          {vehicle.price && <span className="price">{inr(vehicle.price)}<small>/day</small></span>}
        </div>
        <h3>{vehicle.model}</h3>
        <Plate reg={vehicle.reg} />
        <div className="row-between vcard-foot">
          <StatusBadge vehicle={vehicle} />
          <span className="muted small ellipsis">{detail}</span>
        </div>
      </div>
    </motion.article>
  );
}
