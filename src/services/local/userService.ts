import { Page, PaginateUsersParams } from "@/types/services";
import { User, UserProfile } from "@/types/user";

const STORAGE_KEY = "users";

export const userService = {
  async paginate(params?: PaginateUsersParams): Promise<Page<User>> {
    const stored = localStorage.getItem(STORAGE_KEY);
    let users: User[] = stored ? JSON.parse(stored) : [];

    if (params?.profile) {
      users = users.filter(u => u.profiles.includes(params.profile!));
    }

    if (params?.search) {
      const term = params.search.toLowerCase();
      users = users.filter(u =>
        u.name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term)
      );
    }

    users.sort((a, b) => a.name.localeCompare(b.name));

    const page = params?.page ?? 1;
    const pageSize = params?.pageSize ?? 20;
    const from = (page - 1) * pageSize;

    return {
      items: users.slice(from, from + pageSize),
      total: users.length,
      page,
      pageSize,
    };
  },

  async list(options?: { limit?: number; profile?: UserProfile }): Promise<User[]> {
    const stored = localStorage.getItem(STORAGE_KEY);
    let users: User[] = stored ? JSON.parse(stored) : [];
    
    if (options?.profile) {
      users = users.filter((u) => u.profiles.includes(options.profile));
    }
    
    if (options?.limit) {
      return users.slice(0, options.limit);
    }
    
    return users;
  },

  async getById(id: string): Promise<User | null> {
    const users = await this.list();
    return users.find((u) => u.id === id) || null;
  },

  async getByEmail(email: string): Promise<User | null> {
    const users = await this.list();
    return users.find((u) => u.email === email) || null;
  },

  async create(data: Omit<User, "id" | "createdAt" | "updatedAt">): Promise<User> {
    const users = await this.list();
    const newUser: User = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    users.push(newUser);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    return newUser;
  },

  async update(id: string, data: Partial<User>): Promise<User> {
    const users = await this.list();
    const index = users.findIndex((u) => u.id === id);
    
    if (index === -1) {
      throw new Error("User not found");
    }
    
    users[index] = {
      ...users[index],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    return users[index];
  },

  async addProfile(email: string, profile: UserProfile): Promise<User> {
    const user = await this.getByEmail(email);
    
    if (!user) {
      throw new Error("User not found");
    }
    
    if (!user.profiles.includes(profile)) {
      user.profiles.push(profile);
      return await this.update(user.id, { profiles: user.profiles });
    }
    
    return user;
  },

  async delete(id: string): Promise<void> {
    try {
      const users = await this.list();
      const filtered = users.filter((u) => u.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error("Error deleting user:", error);
      throw new Error("Failed to delete user");
    }
  },
};
