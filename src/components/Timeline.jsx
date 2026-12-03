// Vertical activity timeline for one vehicle (newest first). Each sealed entry shows its seal code.
import { ShieldCheck } from "lucide-react";
import { date, time, inr } from "../logic/format.js";
import { mediaUrl } from "../logic/api.js";

export default function Timeline({ events }) {
  const sorted = [...events].sort((a, b) => new Date(b.at) - new Date(a.at));
  return (
    <ol className="timeline">
      {sorted.map((e) => (
        <li key={e.id}>
          <div className="tl-dot" />
          <div>
            <strong>{e.title}</strong>
            {e.charge > 0 && <span className="tl-charge">{inr(e.charge)}</span>}
            <p className="muted small">
              {date(e.at)} · {time(e.at)} · {e.by}
              {e.details?.photos ? ` · ${e.details.photos} photos` : ""}
              {e.details?.signedBy ? ` · signed by ${e.details.signedBy}` : ""}
              {e.details?.video && <> · <a href={mediaUrl(e.details.video)} target="_blank" rel="noreferrer">video</a></>}
            </p>
            {e.details?.findings?.map((f, i) => (
              <p key={i} className="small tl-finding">
                {f.type} on {f.part.toLowerCase()} ({f.angle})
              </p>
            ))}
            <span className="seal mono"><ShieldCheck size={12} /> {e.seal}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
