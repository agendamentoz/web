import { supabase } from "@/integrations/supabase/client";
import { User, UserProfile } from "@/types/user";

export const userService = {
  async list(options?: { limit?: number; profile?: UserProfile }): Promise<User[]> {
    let query = supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });
    
    // Filter by profile will need to join with user_roles
    if (options?.profile) {
      const { data: userRoles } = await supabase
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
    const usersWithProfiles = await Promise.all(
      (data || []).map(async (user) => {
        const { data: roles } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id);
        
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          active: user.active,
          profiles: (roles || []).map(r => r.role as UserProfile),
          createdAt: user.created_at,
          updatedAt: user.updated_at,
        };
      })
    );
    
    return usersWithProfiles;
  },

  async getById(id: string): Promise<User | null> {
    const { data, error } = await supabase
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
    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', data.id);
    
    return {
      id: data.id,
      name: data.name,
      email: data.email,
      active: data.active,
      profiles: (roles || []).map(r => r.role as UserProfile),
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  async getByEmail(email: string): Promise<User | null> {
    const { data, error } = await supabase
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
    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', data.id);
    
    return {
      id: data.id,
      name: data.name,
      email: data.email,
      active: data.active,
      profiles: (roles || []).map(r => r.role as UserProfile),
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  async create(data: Omit<User, "id" | "createdAt" | "updatedAt">): Promise<User> {
    // Create user
    const { data: newUser, error: userError } = await supabase
      .from('users')
      .insert({
        name: data.name,
        email: data.email,
        active: data.active,
      })
      .select()
      .single();
    
    if (userError) {
      console.error("Error creating user:", userError);
      throw new Error("Failed to create user");
    }
    
    // Create user roles
    if (data.profiles && data.profiles.length > 0) {
      const rolesToInsert = data.profiles.map(profile => ({
        user_id: newUser.id,
        role: profile,
      }));
      
      const { error: rolesError } = await supabase
        .from('user_roles')
        .insert(rolesToInsert);
      
      if (rolesError) {
        console.error("Error creating user roles:", rolesError);
        // Rollback user creation
        await supabase.from('users').delete().eq('id', newUser.id);
        throw new Error("Failed to create user roles");
      }
    }
    
    return {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      active: newUser.active,
      profiles: data.profiles,
      createdAt: newUser.created_at,
      updatedAt: newUser.updated_at,
    };
  },

  async update(id: string, data: Partial<User>): Promise<User> {
    // Update user data
    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.active !== undefined) updateData.active = data.active;
    
    const { data: updatedUser, error: userError } = await supabase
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
      await supabase.from('user_roles').delete().eq('user_id', id);
      
      // Insert new roles
      if (data.profiles.length > 0) {
        const rolesToInsert = data.profiles.map(profile => ({
          user_id: id,
          role: profile,
        }));
        
        const { error: rolesError } = await supabase
          .from('user_roles')
          .insert(rolesToInsert);
        
        if (rolesError) {
          console.error("Error updating user roles:", rolesError);
          throw new Error("Failed to update user roles");
        }
      }
    }
    
    // Get current profiles
    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', id);
    
    return {
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      active: updatedUser.active,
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
    const { error } = await supabase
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
      await supabase.from('user_roles').delete().eq('user_id', id);
      
      // Delete user
      const { error } = await supabase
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
