// All pages and their URLs.
//   /                  → marketing landing page
//   /explore           → choose a business type
//   /login/:scenario   → pick a demo account
//   /dashboard, /vehicles, /vehicles/new, /vehicles/:id(/edit), /bookings, /reviews, /reports → main app (inside Layout)
//   /handover/new/:type → choose Hand over / Receive, then the vehicle
//   /handover/:id/:type → handover wizard (type = pickup = hand over | return = receive)
//   /addons/:id        → optional add-on preview (e.g. valet for hotels)
//   /m/*               → mobile app prototype (design reference for the Flutter app)
//   Service station: /visits/new (new visit) · /visit/:id/report (customer report) · /settings (Super Admin)
//   /dev/images        → check every vehicle photo before a client demo
import { Routes, Route, Navigate } from "react-router-dom";
import { MotionConfig } from "motion/react";
import Layout from "./components/Layout.jsx";
import Landing from "./pages/Landing.jsx";
import BusinessPicker from "./pages/BusinessPicker.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Vehicles from "./pages/Vehicles.jsx";
import VehicleDetail from "./pages/VehicleDetail.jsx";
import Damage from "./pages/Damage.jsx";
import DamageCase from "./pages/DamageCase.jsx";
import DamageReport from "./pages/DamageReport.jsx";
import Handover from "./pages/Handover.jsx";
import ImageCheck from "./pages/ImageCheck.jsx";
import Addon from "./pages/Addon.jsx";
import Reports from "./pages/Reports.jsx";
import Bookings from "./pages/Bookings.jsx";
import VehicleForm from "./pages/VehicleForm.jsx";
import HandoverSelect from "./pages/HandoverSelect.jsx";
import VisitForm from "./pages/VisitForm.jsx";
import VisitReport from "./pages/VisitReport.jsx";
import Settings from "./pages/Settings.jsx";
import MobileApp from "./mobile/MobileApp.jsx";

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/explore" element={<BusinessPicker />} />
        <Route path="/login/:scenarioId" element={<Login />} />
        <Route path="/m/*" element={<MobileApp />} />
        <Route path="/dev/images" element={<ImageCheck />} />
        <Route path="/visit/:id/report" element={<VisitReport />} />
        <Route path="/damage/:id/report" element={<DamageReport />} />
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/vehicles" element={<Vehicles />} />
          <Route path="/visits/new" element={<VisitForm />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/vehicles/new" element={<VehicleForm />} />
          <Route path="/vehicles/:id" element={<VehicleDetail />} />
          <Route path="/vehicles/:id/edit" element={<VehicleForm />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/damage" element={<Damage />} />
          <Route path="/damage/:id" element={<DamageCase />} />
          <Route path="/reviews" element={<Navigate to="/damage" replace />} />
          <Route path="/handover/new/:type" element={<HandoverSelect />} />
          <Route path="/handover/:id/:type" element={<Handover />} />
          <Route path="/addons/:id" element={<Addon />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MotionConfig>
  );
}
