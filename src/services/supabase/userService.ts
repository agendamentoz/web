import { connect } from "@/integrations/supabase/client";
import { Page, PaginateUsersParams, UserService } from "@/types/services.ts";
import { User, UserProfile } from "@/types/user";

export const userService: UserService = {
  async paginate(params?: PaginateUsersParams): Promise<Page<User>> {
    const page = params?.page ?? 1;
    const pageSize = params?.pageSize ?? 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let userIds: string[] | undefined;
    if (params?.profile) {
      const { data: userRoles } = await connect()
        .from("user_roles")
        .select("user_id")
        .eq("role", params.profile);
      userIds = (userRoles || []).map(ur => ur.user_id);
      if (userIds.length === 0) {
        return { items: [], total: 0, page, pageSize };
      }
    }

    let query = connect()
      .from("users")
      .select("*, user_roles(role)", { count: "exact" })
      .order("name", { ascending: true });

    if (userIds) {
      query = query.in("id", userIds);
    }

    if (params?.search) {
      query = query.or(`name.ilike.%${params.search}%,email.ilike.%${params.search}%`);
    }

    const { data, error, count } = await query.range(from, to);

    if (error) {
      console.error("Error paginating users:", error);
      throw new Error("Failed to paginate users");
    }

    return {
      items: (data || []).map((user): User => ({
        id: user.id,
        name: user.name,
        email: user.email,
        active: user.active,
        userId: user.user_id,
        nickname: user.nickname,
        organizationId: user.organization_id ?? undefined,
        profiles: ((user.user_roles as { role: string }[] | null) || []).map(r => r.role as UserProfile),
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      })),
      total: count ?? 0,
      page,
      pageSize,
    };
  },

  async list(options?: { limit?: number; profile?: UserProfile }): Promise<User[]> {
    let query = connect()
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });
    
    // Filter by profile will need to join with user_roles
    if (options?.profile) {
      const { data: userRoles } = await connect()
        .from('user_roles')
        .select('user_id')
        .eq('role', options.profile);
      
      if (userRoles) {
        const userIds = userRoles.map(ur => ur.user_id);
        query = query.in('id', userIds);
      }
    }
    
    if (options?.limit) {
      query = query.limit(options.limit);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error("Error fetching users:", error);
      throw new Error("Failed to fetch users");
    }
    
    // Get profiles for each user
    return await Promise.all(
      (data || []).map(async (user): Promise<User> => {
        const { data: roles } = await connect()
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id);

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          active: user.active,
          userId: user.user_id,
          nickname: user.nickname,
          organizationId: user.organization_id ?? undefined,
          profiles: (roles || []).map(r => r.role as UserProfile),
          createdAt: user.created_at,
          updatedAt: user.updated_at,
        };
      })
    );
  },

  async getById(id: string): Promise<User | null> {
    const { data, error } = await connect()
      .from('users')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    
    if (error) {
      console.error("Error fetching user:", error);
      throw new Error("Failed to fetch user");
    }
    
    if (!data) return null;
    
    // Get profiles for the user
    const { data: roles } = await connect()
      .from('user_roles')
      .select('role')
      .eq('user_id', data.id);
    
    return {
    id: data.id,
    name: data.name,
    email: data.email,
    active: data.active,
    userId: data.user_id,
    nickname: data.nickname,
    organizationId: data.organization_id ?? undefined,
    profiles: (roles || []).map(r => r.role as UserProfile),
    createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  async getByEmail(email: string): Promise<User | null> {
    const { data, error } = await connect()
      .from('users')
      .select('*')
      .eq('email', email)
      .maybeSingle();
    
    if (error) {
      console.error("Error fetching user by email:", error);
      throw new Error("Failed to fetch user");
    }
    
    if (!data) return null;
    
    // Get profiles for the user
    const { data: roles } = await connect()
      .from('user_roles')
      .select('role')
      .eq('user_id', data.id);
    
    return {
    id: data.id,
    name: data.name,
    email: data.email,
    active: data.active,
    userId: data.user_id,
    nickname: data.nickname,
    organizationId: data.organization_id ?? undefined,
    profiles: (roles || []).map(r => r.role as UserProfile),
    createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  async create(data: Omit<User, "id" | "createdAt" | "updatedAt">): Promise<User> {
    // Delegate secure creation to Edge Function using service role
    const { data: fnData, error: fnError } = await connect().functions.invoke('create-user', {
    body: {
    email: data.email,
    password: data.password,
    name: data.name,
    active: data.active,
    profiles: data.profiles,
    supervisorId: data.userId,
      nickname: data.nickname,
      },
    });

    if (fnError || !fnData) {
      console.error('Edge function error:', fnError);
      throw new Error('Failed to create user');
    }

    if (fnData.error) {
      console.error('Create user error:', fnData.error);
      throw new Error(`Failed to create user: ${fnData.error}`);
    }

    return fnData.user as User;
  },

  async update(id: string, data: Partial<User>): Promise<User> {
    // Update user data
    const updateData: Record<string, unknown> = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.active !== undefined) updateData.active = data.active;
    if (data.userId !== undefined) updateData.user_id = data.userId;
    if (data.nickname !== undefined) updateData.nickname = data.nickname;
    if (data.organizationId !== undefined) updateData.organization_id = data.organizationId || null;
    
    const { data: updatedUser, error: userError } = await connect()
      .from('users')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
    
    if (userError) {
      console.error("Error updating user:", userError);
      throw new Error("Failed to update user");
    }
    
    // Update profiles if provided
    if (data.profiles !== undefined) {
      // Delete existing roles
      await connect().from('user_roles').delete().eq('user_id', id);
      
      // Insert new roles
      if (data.profiles.length > 0) {
        const rolesToInsert = data.profiles.map(profile => ({
          user_id: id,
          role: profile,
        }));
        
        const { error: rolesError } = await connect()
          .from('user_roles')
          .insert(rolesToInsert);
        
        if (rolesError) {
          console.error("Error updating user roles:", rolesError);
          throw new Error("Failed to update user roles");
        }
      }
    }
    
    // Get current profiles
    const { data: roles } = await connect()
      .from('user_roles')
      .select('role')
      .eq('user_id', id);
    
    return {
    id: updatedUser.id,
    name: updatedUser.name,
    email: updatedUser.email,
    active: updatedUser.active,
    userId: updatedUser.user_id,
    nickname: updatedUser.nickname,
    organizationId: updatedUser.organization_id ?? undefined,
    profiles: (roles || []).map(r => r.role as UserProfile),
    createdAt: updatedUser.created_at,
      updatedAt: updatedUser.updated_at,
    };
  },

  async addProfile(email: string, profile: UserProfile): Promise<User> {
    const user = await this.getByEmail(email);
    
    if (!user) {
      throw new Error("User not found");
    }
    
    // Check if user already has the profile
    if (user.profiles.includes(profile)) {
      return user;
    }
    
    // Add the new role
    const { error } = await connect()
      .from('user_roles')
      .insert({
        user_id: user.id,
        role: profile,
      });
    
    if (error) {
      console.error("Error adding profile:", error);
      throw new Error("Failed to add profile");
    }
    
    return await this.getById(user.id) as User;
  },

  async delete(id: string): Promise<void> {
    try {
      // Delete user roles first (CASCADE should handle this, but being explicit)
      await connect().from('user_roles').delete().eq('user_id', id);
      
      // Delete user
      const { error } = await connect()
        .from('users')
        .delete()
        .eq('id', id);
      
      if (error) {
        console.error("Error deleting user:", error);
        throw new Error("Failed to delete user");
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      throw new Error("Failed to delete user");
    }
  },
};
