// =========================================================
// MOBILE APP PROTOTYPE  —  open http://localhost:5173/m  (or http://<laptop-IP>:5173/m on a phone)
// The design reference for the Flutter app in mobile_app/. Same backend, same data as the web app.
//
// Screens (one file each = one Flutter screen):
//   /m/welcome               MWelcome.jsx    splash (logo) → welcome (what the app does) → Get started
//   /m/login                 MLogin.jsx      business → account → password
//   /m/home                  MHome.jsx       today's work + vehicle list
//   /m/select/:type          MSelect.jsx     Hand over / Receive → pick the vehicle
//   /m/vehicle/:id           MVehicle.jsx    vehicle, known damage, start handover
//   /m/handover/:id/:type    MHandover.jsx   known damage → video → AI check → sign-off → sealed
//   /m/home                  (by role)       staff: MHome tasks · manager: MHomeManager today · owner: MHomeOwner overview
//   /m/damage                MDamage.jsx     staff: my reports · manager/owner: decision queue (+ insights for owner)
//   /m/case/:id              MCase.jsx       one damage: evidence, details, decisions (managers), history
//   /m/visit/new             MService.jsx    service station: new visit (drop-off or home / office pickup)
//   /m/fleet                 MFleet.jsx      whole fleet with status filters (manager/owner)
//   /m/profile               MProfile.jsx    account, server, sign out
// On a laptop it is shown inside a phone frame; on a phone it fills the screen.
// =========================================================
import { Routes, Route, Navigate } from "react-router-dom";
import { useStore } from "../logic/store.jsx";
import MLogin from "./MLogin.jsx";
import MWelcome from "./MWelcome.jsx";
import MHome from "./MHome.jsx";
import MVehicle from "./MVehicle.jsx";
import MSelect from "./MSelect.jsx";
import MHandover from "./MHandover.jsx";
import MDamage from "./MDamage.jsx";
import MCase from "./MCase.jsx";
import MFleet from "./MFleet.jsx";
import { MVisitNew } from "./MService.jsx";
import MProfile from "./MProfile.jsx";
import "./mobile.css";

export default function MobileApp() {
  const { state } = useStore();
  const signedIn = !!state.session;
  return (
    <div className="m-stage">
      <aside className="m-note">
        <p className="eyebrow">Mobile app · UI prototype</p>
        <h2>AI Car Inspection</h2>
        <p>One app, three views: staff hand over and receive vehicles, managers decide damage and run the day, owners watch profit and recovery. It uses the same server and the same data as the web dashboard, so anything sealed here appears on the web straight away.</p>
        <p className="muted small">Open on a phone: <b>http://&lt;laptop-IP&gt;:5173/m</b><br />Password demo123 · Customer OTP 4821</p>
      </aside>
      <div className="m-phone">
        <div className="m-screen">
          <Routes>
            <Route path="welcome" element={signedIn ? <Navigate to="/m/home" replace /> : <MWelcome />} />
            <Route path="login" element={signedIn ? <Navigate to="/m/home" replace /> : <MLogin />} />
            {signedIn ? (
              <>
                <Route path="home" element={<MHome />} />
                <Route path="select/:type" element={<MSelect />} />
                <Route path="vehicle/:id" element={<MVehicle />} />
                <Route path="handover/:id/:type" element={<MHandover />} />
                <Route path="damage" element={<MDamage />} />
                <Route path="case/:id" element={<MCase />} />
                <Route path="fleet" element={<MFleet />} />
                <Route path="visit/new" element={<MVisitNew />} />
                <Route path="profile" element={<MProfile />} />
              </>
            ) : null}
            <Route path="*" element={<Navigate to={signedIn ? "/m/home" : "/m/welcome"} replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
