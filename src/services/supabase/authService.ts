import { supabase } from "@/integrations/supabase/client";
import { User as SupabaseUser } from "@supabase/supabase-js";

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface LoginResponse {
  user: User;
  session: any;
}

export const authService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    // Sign in with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      throw new Error(authError.message);
    }

    if (!authData.user) {
      throw new Error("Invalid credentials");
    }

    // Get user data from users table (by auth user id to avoid email mismatches/RLS issues)
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id,email,name')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (userError || !userData) {
      throw new Error("User not found in database");
    }

    return {
      user: {
        id: userData.id,
        email: userData.email,
        name: userData.name,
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

    // Get user data from users table by auth user id
    const { data: userData } = await supabase
      .from('users')
      .select('id,email,name')
      .eq('id', authUser.id)
      .maybeSingle();

    if (!userData) {
      return null;
    }

    return {
      id: userData.id,
      email: userData.email,
      name: userData.name,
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
