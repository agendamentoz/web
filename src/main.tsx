import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

import { appointmentService } from "@/services/supabase/appointmentService.ts";
import { roomService } from "@/services/supabase/roomService.ts";
import { userService } from "@/services/supabase/userService.ts";
import { registerService } from "@/services";

registerService("appointment", appointmentService);
registerService("room", roomService);
registerService("user", userService);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
