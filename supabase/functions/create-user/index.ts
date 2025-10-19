// Supabase Edge Function: create-user
// Creates a new auth user, creates public.users record, and assigns roles

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Input validation schema
const createUserSchema = z.object({
  email: z.string().email().max(255).refine(
    email => ['@alunos.estacio.br', '@professor.estacio.br', '@estacio.br']
      .some(d => email.endsWith(d)),
    { message: 'Invalid email domain' }
  ),
  password: z.string().min(6).max(128).optional(),
  name: z.string().min(2).max(100),
  active: z.boolean().default(true),
  profiles: z.array(z.enum(['admin', 'supervisor', 'trainee'])).default([]),
  supervisorId: z.string().uuid().optional()
});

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
    // 1. Authentication check - verify JWT and admin role
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      console.error("Missing authorization header");
      return jsonResponse({ error: 'Unauthorized: Missing authorization header' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: { user: callerUser }, error: userError } = await supabaseAdmin.auth.getUser(token);

    if (userError || !callerUser) {
      console.error("Invalid token:", userError?.message);
      return jsonResponse({ error: 'Unauthorized: Invalid token' }, { status: 401 });
    }

    // Check if caller is admin
    const { data: hasAdminRole, error: roleError } = await supabaseAdmin
      .rpc('has_role', { _user_id: callerUser.id, _role: 'admin' });

    if (roleError || !hasAdminRole) {
      console.error("Forbidden: User is not admin", roleError?.message);
      return jsonResponse({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    // 2. Input validation
    const requestBody = await req.json();
    const validationResult = createUserSchema.safeParse(requestBody);
    
    if (!validationResult.success) {
      console.error("Validation failed:", validationResult.error.issues);
      return jsonResponse({ 
        error: 'Invalid input', 
        details: validationResult.error.issues 
      }, { status: 400 });
    }

    const { email, password, name, active, profiles, supervisorId } = validationResult.data;

    // Initial snapshot for rollback
    let authUserId: string | null = null;
    let authUserExisted = false;
    let publicUserExisted = false;
    let existingRoles: string[] = [];

    // 1) Check if user already exists in auth.users
    const { data: existingAuthUser } = await supabaseAdmin.auth.admin.listUsers();
    const existingAuthUserRecord = existingAuthUser?.users?.find((u) => u.email === email);

    if (existingAuthUserRecord) {
      authUserId = existingAuthUserRecord.id;
      authUserExisted = true;
      console.log(`User already exists in auth.users with id: ${authUserId}`);
    } else {
      // Create new user in auth.users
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

    // 2) Check current state of public.users
    const { data: existingPublicUser } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("email", email)
      .maybeSingle();

    if (existingPublicUser) {
      publicUserExisted = true;
      console.log(`User already exists in public.users with id: ${existingPublicUser.id}`);
    }

    // 3) Check existing roles
    if (existingPublicUser) {
      const { data: currentRoles } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", existingPublicUser.id);
      existingRoles = (currentRoles || []).map((r: any) => r.role);
    }

    // 4) Upsert in public.users (using same ID as auth.users)
    const { data: publicUser, error: publicUserError } = await supabaseAdmin
      .from("users")
      .upsert({
        id: authUserId, // Use same ID as auth.users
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
      // Rollback: delete auth user only if it was just created
      if (!authUserExisted && authUserId) {
        await supabaseAdmin.auth.admin.deleteUser(authUserId);
      }
      return jsonResponse({ error: publicUserError?.message || "Failed to upsert public user" }, { status: 500 });
    }

    // 5) Upsert roles (if provided)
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
        // Complete rollback
        
        // Restore roles to original state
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

        // Restore or delete public.users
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

        // Delete auth user only if it was just created
        if (!authUserExisted && authUserId) {
          await supabaseAdmin.auth.admin.deleteUser(authUserId);
        }

        return jsonResponse({ error: "Failed to upsert user roles" }, { status: 500 });
      }
    }

    // 6) Fetch final roles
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
