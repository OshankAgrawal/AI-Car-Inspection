// /dev/images — contact sheet of every vehicle photo with its label and licence.
// Before a client demo, a person checks each photo shows the right model,
// then fills "verified_by" in public/vehicles/image-manifest.json.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function ImageCheck() {
  const [images, setImages] = useState([]);
  useEffect(() => {
    fetch("/vehicles/image-manifest.json").then((r) => r.json()).then(setImages);
  }, []);

  return (
    <div className="image-check">
      <Link to="/" className="back">← Home</Link>
      <h1>Vehicle image check</h1>
      <p className="muted">{images.length} photos · {images.filter((i) => i.verified_by).length} verified by a person</p>
      <div className="vgrid">
        {images.map((img) => (
          <figure key={img.key} className="card">
            <div className="vimg"><img src={`/vehicles/${img.file}`} alt={img.model} /></div>
            <figcaption>
              <strong>{img.model}</strong>
              <span className="mono small">{img.key}</span>
              <span className="small muted">{img.licence} · {img.attribution || "unknown author"}</span>
              <a className="small" href={img.source_url} target="_blank" rel="noreferrer">Source ↗</a>
              <span className={`badge tone-${img.verified_by ? "green" : "amber"}`}>{img.verified_by ? "Verified" : "Not checked"}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
