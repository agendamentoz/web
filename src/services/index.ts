const services = {};

export function registerService (serviceName: string, service: unknown) {
  services[serviceName] = service;
}

export function getService (serviceName: string) {
  return services[serviceName];
}
