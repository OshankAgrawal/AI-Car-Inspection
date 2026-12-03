import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// /api calls go to the Python server (server/main.py) on port 8000
export default defineConfig({ plugins: [react()], server: { host: true, proxy: { "/api": "http://localhost:8000" } } });
