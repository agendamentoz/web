import { supabase } from "@/integrations/supabase/client";
import { UserProfile } from "@/types/user";

export interface User {
  id: string;
  email: string;
  name: string;
  profiles: UserProfile[];
  nickname?: string;
}

export interface LoginResponse {
  user: User;
  session: unknown;
}

export const authService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    // Sign in with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    }, {
      storage: rememberMe ? localStorage : sessionStorage,
    });

    if (authError) {
      throw new Error(authError.message);
    }

    if (!authData.user) {
      throw new Error("Invalid credentials");
    }

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id,email,name')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (userError || !userData) {
      throw new Error("User not found in database");
    }

    // Get user profiles
    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userData.id);

    return {
      user: {
        id: userData.id,
        email: userData.email,
        name: userData.name,
        profiles: (roles || []).map(r => r.role as UserProfile),
      },
      session: authData.session,
    };
  },

  logout: async () => {
    await supabase.auth.signOut();
  },

  getSession: async () => {
    const { data } = await supabase.auth.getSession();
    return data.session;
  },

  getCurrentUser: async (): Promise<User | null> => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    
    if (!authUser) {
      return null;
    }

    const { data: userData } = await supabase
      .from('users')
      .select('id,email,name')
      .eq('id', authUser.id)
      .maybeSingle();

    if (!userData) {
      return null;
    }

    // Get user profiles
    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userData.id);

    return {
      id: userData.id,
      email: userData.email,
      name: userData.name,
      profiles: (roles || []).map(r => r.role as UserProfile),
    };
  },

  onAuthStateChange: (callback: (user: User | null) => void) => {
    return supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        // Use setTimeout to defer async operations and prevent deadlock
        setTimeout(async () => {
          const user = await authService.getCurrentUser();
          callback(user);
        }, 0);
      } else {
        callback(null);
      }
    });
  }
};
