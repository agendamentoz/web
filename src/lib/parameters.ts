const STORAGE_KEY = 'calendary';

export interface Parameters {
  [key: string]: unknown;
}

export function getParameters(): Parameters {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error('Error reading parameters from localStorage:', error);
    return {};
  }
}

export function setParameter(key: string, value: unknown): void {
  try {
    const all = getParameters();
    all[key] = value;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch (error) {
    console.error('Error setting parameter in localStorage:', error);
  }
}

export function getParameter(key: string, fallback: unknown = null): unknown {
  const params = getParameters();
  return params[key] ?? fallback;
}

export function initParametersFromURL(): void {
  const urlParams = new URLSearchParams(window.location.search);

  urlParams.forEach((value, key) => {
    const paramMatch = key.match(/^parameters\[(.+)]$/);
    if (paramMatch) {
      const paramKey = paramMatch[1];
      setParameter(paramKey, value);
      const newUrl = window.location.pathname + window.location.hash;
      window.history.replaceState(null, '', newUrl);
    }
  });
}
