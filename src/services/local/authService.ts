export interface User {
  username: string;
  email: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}

// Mock credentials
const MOCK_CREDENTIALS = {
  email: "root@devi.tools",
  password: "aq1sw2de3"
};

// Mock authentication service
export const localAuthService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    if (email === MOCK_CREDENTIALS.email && password === MOCK_CREDENTIALS.password) {
      const user = {
        username: "root",
        email: email
      };
      
      const token = `mock-jwt-token-${Date.now()}`;
      
      return {
        user,
        token
      };
    }
    
    throw new Error("Invalid credentials");
  },

  logout: () => {
    sessionStorage.removeItem("auth_token");
    sessionStorage.removeItem("auth_user");
  },

  getStoredToken: (): string | null => {
    return sessionStorage.getItem("auth_token");
  },

  getStoredUser: (): User | null => {
    const userStr = sessionStorage.getItem("auth_user");
    return userStr ? JSON.parse(userStr) : null;
  },

  storeAuth: (user: User, token: string) => {
    sessionStorage.setItem("auth_token", token);
    sessionStorage.setItem("auth_user", JSON.stringify(user));
  },

  isValidToken: (token: string): boolean => {
    // Simple validation for mock token
    return token.startsWith("mock-jwt-token-");
  }
};