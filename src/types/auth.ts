export interface User {
  id: string;
  email: string;
  name: string;
}

export interface LoginResponse {
  user: User;
  session?: any;
  token?: string;
}

export interface AuthService {
  login: (email: string, password: string) => Promise<LoginResponse>;
  logout: () => void | Promise<void>;
  getStoredUser: () => User | null;
  storeUser?: (user: User) => void;
  storeAuth?: (user: User, token: string) => void;
  getStoredToken?: () => string | null;
  isValidToken?: (token: string) => boolean;
  getCurrentSession?: () => Promise<any>;
  getUser?: () => Promise<User | null>;
  onAuthStateChange?: (callback: (user: User | null) => void) => any;
}
