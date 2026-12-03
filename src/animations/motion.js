// Reusable animation presets (Motion for React).
// Use them like:  <motion.div {...fadeUp}>  or  <motion.div variants={item}>
// Users with "reduce motion" turned on get no movement (see MotionConfig in App.jsx).

const ease = [0.22, 1, 0.36, 1];

// Page enter / exit
export const page = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
};

// Simple fade + rise for single elements
export const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease } },
};

// Lists: put `stagger` on the parent and `item` on each child
export const stagger = { initial: "hidden", animate: "show", variants: { show: { transition: { staggerChildren: 0.06 } } } };
export const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease } },
};

// Hover lift + press feedback for clickable cards
export const lift = {
  whileHover: { y: -4, transition: { duration: 0.2 } },
  whileTap: { scale: 0.98 },
};

// Modals and pop-ups
export const pop = {
  initial: { opacity: 0, scale: 0.96 },
  animate: { opacity: 1, scale: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.15 } },
};

// Landing page: animate when scrolled into view (once)
export const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.5, ease },
};

// Same as `stagger`, but starts when the list scrolls into view
export const staggerInView = {
  initial: "hidden",
  whileInView: "show",
  viewport: { once: true, margin: "-60px" },
  variants: { show: { transition: { staggerChildren: 0.08 } } },
};
