// Dashboard: each role sees a different dashboard focused on what matters to them.
//   owner   (Owner, General Manager)            → OwnerDashboard   — money & performance
//   manager (Branch / Transport Manager)        → ManagerDashboard — today's operations
//   staff   (Counter Staff, Chauffeur)          → StaffDashboard   — my tasks
// Role groups are defined in logic/lifecycle.js → accessLevel().
import { motion } from "motion/react";
import { useScenario } from "../logic/store.jsx";
import { accessLevel } from "../logic/lifecycle.js";
import OwnerDashboard from "../components/dashboards/OwnerDashboard.jsx";
import ManagerDashboard from "../components/dashboards/ManagerDashboard.jsx";
import StaffDashboard from "../components/dashboards/StaffDashboard.jsx";
import { stagger } from "../animations/motion.js";

const VIEWS = { owner: OwnerDashboard, manager: ManagerDashboard, staff: StaffDashboard };

import ServiceDashboard from "../components/dashboards/ServiceDashboard.jsx";

export default function Dashboard() {
  const { user, scenario } = useScenario();
  const View = scenario.id === "service" ? ServiceDashboard : VIEWS[accessLevel(user)];
  return (
    <motion.div {...stagger}>
      <View />
    </motion.div>
  );
}
