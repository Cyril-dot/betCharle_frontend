// ── Polyfill for SockJS / Node global in browser
if (typeof global === "undefined") {
  // @ts-ignore
  (window as any).global = window;
}

// ── Imports
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// ── Render
createRoot(document.getElementById("root")!).render(<App />);