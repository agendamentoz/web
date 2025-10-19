import { authService as supabaseAuthService } from "./supabase/authService";
import { roomService as supabaseRoomService } from "./supabase/roomService";
import { userService as supabaseUserService } from "./supabase/userService";

const services = {};

// Register auth service
services['auth'] = supabaseAuthService;

// Register room service
services['room'] = supabaseRoomService;

// Register user service
services['user'] = supabaseUserService;

export function registerService (serviceName: string, service: unknown) {
  services[serviceName] = service;
}

export function getService (serviceName: string) {
  return services[serviceName];
}
