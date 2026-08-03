import { connect } from "@/integrations/supabase/client";
import { UserProfile, User } from "@/types/user";

export interface LoginResponse {
  user: User;
  session: unknown;
}

export const authService = {
  login: async (email: string, password: string, remember: boolean = true): Promise<LoginResponse> => {
    const { data: authData, error: authError } = await connect({ remember }).auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      throw new Error(authError.message);
    }

    if (!authData.user) {
      throw new Error("Invalid credentials");
    }

    const { data: userData, error: userError } = await connect()
      .from("users")
      .select("id,email,name,nickname,organization_id")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (userError || !userData) {
      throw new Error("User not found in database");
    }

    // Get user profiles
    const { data: roles } = await connect()
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.id);

    return {
      user: {
        id: userData.id,
        email: userData.email,
        name: userData.name,
        nickname: userData.nickname,
        organizationId: userData.organization_id ?? undefined,
        profiles: (roles || []).map(r => r.role as UserProfile),
      },
      session: authData.session,
    };
  },

  logout: async () => {
    await connect().auth.signOut();
  },

  getSession: async () => {
    const { data } = await connect().auth.getSession();
    return data.session;
  },

  getCurrentUser: async (): Promise<User | null> => {
    const { data: { user: authUser } } = await connect().auth.getUser();

    if (!authUser) {
      return null;
    }

    const { data: userData } = await connect()
      .from("users")
      .select("id,email,name,nickname,organization_id")
      .eq("id", authUser.id)
      .maybeSingle();

    if (!userData) {
      return null;
    }

    // Get user profiles
    const { data: roles } = await connect()
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.id);

    return {
      id: userData.id,
      email: userData.email,
      name: userData.name,
      nickname: userData.nickname,
      organizationId: userData.organization_id ?? undefined,
      profiles: (roles || []).map(r => r.role as UserProfile),
    };
  },

  onAuthStateChange: (callback: (user: User | null) => void) => {
    return connect().auth.onAuthStateChange((event, session) => {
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
