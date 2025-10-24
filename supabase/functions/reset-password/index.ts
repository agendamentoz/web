// Supabase Edge Function: reset-password
// Allows admin to reset another user's password
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
// Input validation schema
const resetPasswordSchema = z.object({
  email: z.string().email().max(255),
  newPassword: z.string().min(6).max(128)
});

function jsonResponse (body, init = {}) {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Headers", "authorization, x-client-info, apikey, content-type");
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  return new Response(JSON.stringify(body), {
    ...init,
    headers
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return jsonResponse({
      ok: true
    });
  }
  try {
    // 1. Authentication check - verify JWT and admin role
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      console.error("Missing authorization header");
      return jsonResponse({
        error: "Unauthorized: Missing authorization header"
      }, {
        status: 401
      });
    }
    const token = authHeader.replace("Bearer ", "");
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
    const { data: { user: callerUser }, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !callerUser) {
      console.error("Invalid token:", userError?.message);
      return jsonResponse({
        error: "Unauthorized: Invalid token"
      }, {
        status: 401
      });
    }
    // Check if caller is admin
    const { data: hasAdminRole, error: roleError } = await supabaseAdmin.rpc("has_role", {
      _user_id: callerUser.id,
      _role: "admin"
    });
    if (roleError || !hasAdminRole) {
      console.error("Forbidden: User is not admin", roleError?.message);
      return jsonResponse({
        error: "Forbidden: Admin access required"
      }, {
        status: 403
      });
    }
    // 2. Input validation
    const requestBody = await req.json();
    const validationResult = resetPasswordSchema.safeParse(requestBody);
    if (!validationResult.success) {
      console.error("Validation failed:", validationResult.error.issues);
      return jsonResponse({
        error: "Invalid input",
        details: validationResult.error.issues
      }, {
        status: 400
      });
    }
    const { email, newPassword } = validationResult.data;
    // 3. Find user by email
    const { data: users, error: listError } = await supabaseAdmin.auth.admin.listUsers();
    if (listError) {
      console.error("Failed to list users:", listError);
      return jsonResponse({
        error: "Failed to list users"
      }, {
        status: 500
      });
    }
    const targetUser = users?.users?.find((u) => u.email === email);
    if (!targetUser) {
      return jsonResponse({
        error: "User not found"
      }, {
        status: 404
      });
    }
    // 4. Update password using Admin API
    const { data: updateResult, error: updateError } = await supabaseAdmin.auth.admin.updateUserById(targetUser.id, {
      password: newPassword
    });
    if (updateError) {
      console.error("Failed to reset password:", updateError);
      return jsonResponse({
        error: "Failed to reset password: " + updateError.message
      }, {
        status: 500
      });
    }
    console.log(`Password reset successfully for user: ${email}`);
    return jsonResponse({
      success: true,
      message: "Password updated successfully",
      user: {
        id: targetUser.id,
        email: targetUser.email
      }
    }, {
      status: 200
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("Error in reset-password function:", message);
    return jsonResponse({
      error: message
    }, {
      status: 500
    });
  }
});
