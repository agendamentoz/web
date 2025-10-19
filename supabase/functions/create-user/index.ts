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

    // Snapshot inicial para rollback
    let authUserId: string | null = null;
    let authUserExisted = false;
    let publicUserExisted = false;
    let existingRoles: string[] = [];

    // 1) Verificar se usuário já existe em auth.users
    const { data: existingAuthUser } = await supabaseAdmin.auth.admin.listUsers();
    const authUser = existingAuthUser?.users?.find((u) => u.email === email);

    if (authUser) {
      authUserId = authUser.id;
      authUserExisted = true;
      console.log(`User already exists in auth.users with id: ${authUserId}`);
    } else {
      // Criar novo usuário em auth.users
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: password || crypto.randomUUID(),
        email_confirm: true,
        user_metadata: { name },
      });

      if (authError || !authData?.user) {
        return jsonResponse({ error: authError?.message || "Failed to create auth user" }, { status: 400 });
      }

      authUserId = authData.user.id;
      console.log(`Created new auth user with id: ${authUserId}`);
    }

    // 2) Verificar estado atual do public.users
    const { data: existingPublicUser } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("email", email)
      .maybeSingle();

    if (existingPublicUser) {
      publicUserExisted = true;
      console.log(`User already exists in public.users with id: ${existingPublicUser.id}`);
    }

    // 3) Verificar roles existentes
    if (existingPublicUser) {
      const { data: currentRoles } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", existingPublicUser.id);
      existingRoles = (currentRoles || []).map((r: any) => r.role);
    }

    // 4) Upsert em public.users (usando mesmo ID do auth.users)
    const { data: publicUser, error: publicUserError } = await supabaseAdmin
      .from("users")
      .upsert({
        id: authUserId, // Usar mesmo ID do auth.users
        email,
        name,
        active,
        user_id: supervisorId || null,
      }, {
        onConflict: 'email'
      })
      .select()
      .single();

    if (publicUserError || !publicUser) {
      // Rollback: deletar auth user apenas se foi criado agora
      if (!authUserExisted && authUserId) {
        await supabaseAdmin.auth.admin.deleteUser(authUserId);
      }
      return jsonResponse({ error: publicUserError?.message || "Failed to upsert public user" }, { status: 500 });
    }

    // 5) Upsert roles (se fornecidos)
    if (Array.isArray(profiles) && profiles.length > 0) {
      const rolesToUpsert = profiles.map((role: string) => ({ 
        user_id: publicUser.id, 
        role 
      }));
      
      const { error: rolesError } = await supabaseAdmin
        .from("user_roles")
        .upsert(rolesToUpsert, {
          onConflict: 'user_id,role'
        });

      if (rolesError) {
        console.error("Failed to upsert roles:", rolesError);
        // Rollback completo
        
        // Restaurar roles ao estado original
        if (existingRoles.length > 0) {
          await supabaseAdmin
            .from("user_roles")
            .delete()
            .eq("user_id", publicUser.id);
          
          const originalRoles = existingRoles.map((role: string) => ({
            user_id: publicUser.id,
            role
          }));
          await supabaseAdmin.from("user_roles").insert(originalRoles);
        } else {
          await supabaseAdmin
            .from("user_roles")
            .delete()
            .eq("user_id", publicUser.id);
        }

        // Restaurar ou deletar public.users
        if (publicUserExisted && existingPublicUser) {
          await supabaseAdmin
            .from("users")
            .update(existingPublicUser)
            .eq("id", publicUser.id);
        } else {
          await supabaseAdmin
            .from("users")
            .delete()
            .eq("id", publicUser.id);
        }

        // Deletar auth user apenas se foi criado agora
        if (!authUserExisted && authUserId) {
          await supabaseAdmin.auth.admin.deleteUser(authUserId);
        }

        return jsonResponse({ error: "Failed to upsert user roles" }, { status: 500 });
      }
    }

    // 6) Buscar roles finais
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
    console.error("Error in create-user function:", message);
    return jsonResponse({ error: message }, { status: 500 });
  }
});
