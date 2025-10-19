import { authService as supabaseAuthService } from "./supabase/authService";
import { roomService as supabaseRoomService } from "./supabase/roomService";

const services = {};

// Register auth service
services['auth'] = supabaseAuthService;

// Register room service
services['room'] = supabaseRoomService;

export function registerService (serviceName: string, service: unknown) {
  services[serviceName] = service;
}

export function getService (serviceName: string) {
  return services[serviceName];
}
