import { createRoot } from "react-dom/client";
import "./vendor/inter.css";
import "./index.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(<App />);
const rev = document.querySelector("meta[name=watch]")?.content;
if (rev)
  setInterval(async () => {
    try {
      const r = await fetch("/__revision");
      if (r.ok && String(await r.json()) !== rev) location.reload();
    } catch {
      /* The watcher may still be writing the new bundle. */
    }
  }, 1100);
