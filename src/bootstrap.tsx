import { initParametersFromURL } from "@/lib/parameters.ts";
import { registerService } from "@/services";
import { appointmentService } from "@/services/supabase/appointmentService.ts";
import { authService } from "@/services/supabase/authService.ts";
import { organizationService } from "@/services/supabase/organizationService.ts";
import { roomService } from "@/services/supabase/roomService.ts";
import { userService } from "@/services/supabase/userService.ts";

export function bootstrap () {

  initParametersFromURL();

  registerService("auth", authService);
  registerService("appointment", appointmentService);
  registerService("organization", organizationService);
  registerService("room", roomService);
  registerService("user", userService);

  if (import.meta.env.DEV) {
    const originalWarn = console.warn;
    console.warn = (...args: unknown[]) => {
      if (
        typeof args[0] === "string" &&
        args[0].includes("Unknown option")
      ) {
        return;
      }
      originalWarn.call(console, ...args);
    };
  }
}