import { createRoot } from "react-dom/client";
import "@ping9/editor/editor.css";
import { App } from "./app";
import { initTheme } from "./theme";
import "./index.css";

initTheme();
createRoot(document.getElementById("root")!).render(<App />);
