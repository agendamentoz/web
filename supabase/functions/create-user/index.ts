// Supabase Edge Function: create-user
// Creates a new auth user, creates public.users record, and assigns roles

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Headers", "authorization, x-client-info, apikey, content-type");
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  return new Response(JSON.stringify(body), { ...init, headers });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return jsonResponse({ ok: true });
  }

  try {
    const { email, password, name, active = true, profiles = [], supervisorId } = await req.json();

    if (!email || !name) {
      return jsonResponse({ error: "Missing required fields: email, name" }, { status: 400 });
    }

    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 1) Create auth user
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: password || crypto.randomUUID(),
      email_confirm: true,
      user_metadata: { name },
    });

    if (authError || !authData?.user) {
      return jsonResponse({ error: authError?.message || "Failed to create auth user" }, { status: 400 });
    }

    const authUserId = authData.user.id;

    // 2) Create public.users record directly
    const { data: publicUser, error: publicUserError } = await supabaseAdmin
      .from("users")
      .insert({
        email,
        name,
        active,
        user_id: supervisorId || null, // supervisor reference
      })
      .select()
      .single();

    if (publicUserError || !publicUser) {
      // Rollback: delete auth user
      await supabaseAdmin.auth.admin.deleteUser(authUserId);
      return jsonResponse({ error: publicUserError?.message || "Failed to create public user" }, { status: 500 });
    }

    // 3) Assign roles if any
    if (Array.isArray(profiles) && profiles.length > 0) {
      const rolesToInsert = profiles.map((role: string) => ({ user_id: publicUser.id, role }));
      const { error: rolesError } = await supabaseAdmin.from("user_roles").insert(rolesToInsert);
      if (rolesError) {
        // Rollback: delete auth user (cascade will handle public.users if configured)
        await supabaseAdmin.auth.admin.deleteUser(authUserId);
        return jsonResponse({ error: "Failed to create user roles" }, { status: 500 });
      }
    }

    // 4) Fetch roles back
    const { data: roles } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", publicUser.id);

    const result = {
      id: publicUser.id,
      name: publicUser.name,
      email: publicUser.email,
      active: publicUser.active,
      user_id: publicUser.user_id,
      profiles: (roles || []).map((r: any) => r.role),
      createdAt: publicUser.created_at,
      updatedAt: publicUser.updated_at,
    };

    return jsonResponse({ user: result }, { status: 200 });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return jsonResponse({ error: message }, { status: 500 });
  }
});
