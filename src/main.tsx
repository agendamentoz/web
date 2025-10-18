import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

import { residenceService } from "@/services/local/residenceService.ts";
import { registerService } from "@/services";

registerService('residence', residenceService)

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
