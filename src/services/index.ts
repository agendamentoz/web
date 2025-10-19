import { authService as supabaseAuthService } from "./supabase/authService";

const services = {};

// Register auth service
services['auth'] = supabaseAuthService;

export function registerService (serviceName: string, service: unknown) {
  services[serviceName] = service;
}

export function getService (serviceName: string) {
  return services[serviceName];
}
