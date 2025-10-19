// Supabase Edge Function: create-user
// Creates a new auth user and provisions public.users via trigger, then assigns roles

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

    // 2) Wait for trigger to create public.users row
    let publicUser: any | null = null;
    for (let i = 0; i < 10; i++) {
      const { data, error } = await supabaseAdmin
        .from("users")
        .select("*")
        .eq("user_id", authUserId)
        .maybeSingle();
      if (data) { publicUser = data; break; }
      await new Promise((r) => setTimeout(r, 150));
    }

    if (!publicUser) {
      // cleanup auth user if public record missing
      await supabaseAdmin.auth.admin.deleteUser(authUserId);
      return jsonResponse({ error: "Failed to provision public user" }, { status: 500 });
    }

    // 3) Update active and supervisorId if provided
    const updates: any = {};
    if (active !== undefined) updates.active = active;
    if (supervisorId) updates.user_id = supervisorId;
    
    if (Object.keys(updates).length > 0) {
      await supabaseAdmin.from("users").update(updates).eq("id", publicUser.id);
      Object.assign(publicUser, updates);
    }

    // 4) Assign roles if any
    if (Array.isArray(profiles) && profiles.length > 0) {
      const rolesToInsert = profiles.map((role: string) => ({ user_id: publicUser.id, role }));
      const { error: rolesError } = await supabaseAdmin.from("user_roles").insert(rolesToInsert);
      if (rolesError) {
        // rollback: remove created entities
        await supabaseAdmin.from("users").delete().eq("id", publicUser.id);
        await supabaseAdmin.auth.admin.deleteUser(authUserId);
        return jsonResponse({ error: "Failed to create user roles" }, { status: 500 });
      }
    }

    // 5) Fetch roles back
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
