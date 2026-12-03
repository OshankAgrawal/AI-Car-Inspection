// Add a vehicle (/vehicles/new) or edit one (/vehicles/:id/edit).
import { useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Upload } from "lucide-react";
import { useScenario, useStore } from "../logic/store.jsx";
import VehicleImage from "../components/VehicleImage.jsx";

const CATEGORIES = ["Hatchback", "Compact sedan", "Sedan", "Executive sedan", "Luxury sedan", "Compact SUV", "SUV", "Luxury SUV", "MPV", "Luxury MPV", "Passenger van", "Motorcycle"];

// Shrink an uploaded photo to max 800px so it fits in browser storage
function resizePhoto(file, done) {
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, 800 / img.width);
    const canvas = Object.assign(document.createElement("canvas"), { width: img.width * scale, height: img.height * scale });
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    done(canvas.toDataURL("image/jpeg", 0.75));
  };
  img.src = URL.createObjectURL(file);
}

export default function VehicleForm() {
  const { id } = useParams();
  const { scenario, user, vehicles } = useScenario();
  const { actions } = useStore();
  const navigate = useNavigate();
  const existing = vehicles.find((v) => v.id === id);

  const [form, setForm] = useState(
    existing || {
      id: "v" + Date.now(), scenario: scenario.id, kind: "fleet", status: "available", info: {},
      model: "", category: scenario.id === "bike" ? "Motorcycle" : "Sedan", reg: "", price: "", purchaseCost: "", purchaseDate: new Date().toISOString().slice(0, 10),
    }
  );
  const set = (k, v) => setForm({ ...form, [k]: v });
  const valid = form.model.trim() && form.reg.trim() && Number(form.purchaseCost) > 0;

  const save = () => {
    actions.saveVehicle({ ...form, price: Number(form.price) || undefined, purchaseCost: Number(form.purchaseCost) }, user);
    navigate(`/vehicles/${form.id}`);
  };

  return (
    <div className="handover">
      <Link to={existing ? `/vehicles/${id}` : "/vehicles"} className="back"><ArrowLeft size={16} /> Cancel</Link>
      <h1>{existing ? "Edit vehicle" : "Add vehicle"}</h1>

      <div className="card form-card">
        <div className="form-grid">
          <label className="field"><span>Make & model</span><input value={form.model} onChange={(e) => set("model", e.target.value)} placeholder="e.g. Hyundai Creta" /></label>
          <label className="field"><span>Category</span>
            <select value={form.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label className="field"><span>Registration number</span><input className="mono" value={form.reg} onChange={(e) => set("reg", e.target.value.toUpperCase())} placeholder="MP09 AB 1234" /></label>
          {scenario.id !== "hotel" && (
            <label className="field"><span>Rent per day (₹)</span><input type="number" value={form.price} onChange={(e) => set("price", e.target.value)} /></label>
          )}
          <label className="field"><span>Purchase cost (₹)</span><input type="number" value={form.purchaseCost} onChange={(e) => set("purchaseCost", e.target.value)} /></label>
          <label className="field"><span>Purchase date</span><input type="date" value={String(form.purchaseDate).slice(0, 10)} onChange={(e) => set("purchaseDate", e.target.value)} /></label>
        </div>

        <div className="photo-row">
          <VehicleImage vehicle={form} className="photo-preview" />
          <label className="btn ghost">
            <Upload size={16} /> Upload photo
            <input type="file" accept="image/*" hidden onChange={(e) => e.target.files[0] && resizePhoto(e.target.files[0], (url) => set("photo", url))} />
          </label>
        </div>

        <button className="btn primary lg" disabled={!valid} onClick={save}>{existing ? "Save changes" : "Add to fleet"}</button>
      </div>
    </div>
  );
}
