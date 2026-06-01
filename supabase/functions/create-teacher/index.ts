// supabase/functions/create-teacher/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // ── 1. Verify caller is authenticated ──────────────────────────────────
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Caller client — uses their JWT to verify who they are
    const callerClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );

    const {
      data: { user: callerUser },
      error: authError,
    } = await callerClient.auth.getUser();
    if (authError || !callerUser) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── 2. Check caller is admin ───────────────────────────────────────────
    const { data: callerProfile } = await callerClient
      .from("profiles")
      .select("role")
      .eq("id", callerUser.id)
      .single();

    if (!callerProfile || callerProfile.role !== "admin") {
      return new Response(
        JSON.stringify({ error: "Only admins can create teacher accounts" }),
        {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // ── 3. Parse request body ──────────────────────────────────────────────
    const { full_name, email, phone, role_title, department, qualification } =
      await req.json();

    if (!full_name || !email) {
      return new Response(
        JSON.stringify({ error: "full_name and email are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // ── 4. Admin client with service role key ─────────────────────────────
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    // ── 5. Create the Auth user ────────────────────────────────────────────
    const tempPassword = crypto.randomUUID();
    const { data: newUser, error: createError } =
      await adminClient.auth.admin.createUser({
        email: email.toLowerCase().trim(),
        password: tempPassword,
        email_confirm: true,
        user_metadata: { full_name },
      });

    if (createError) {
      const msg = createError.message ?? "";
      if (msg.includes("already")) {
        return new Response(
          JSON.stringify({
            error: `A user with email ${email} already exists.`,
          }),
          {
            status: 409,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
      throw new Error(msg);
    }

    const userId = newUser.user.id;

    // ── 6. Create profile row ─────────────────────────────────────────────
    const { error: profileError } = await adminClient.from("profiles").upsert(
      {
        id: userId,
        full_name: full_name.trim(),
        email: email.toLowerCase().trim(),
        phone: phone ?? null,
        role: "teacher",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

    if (profileError) {
      await adminClient.auth.admin.deleteUser(userId);
      throw new Error(profileError.message);
    }

    // ── 7. Create teacher row ─────────────────────────────────────────────
    const { data: teacherRecord, error: teacherError } = await adminClient
      .from("teachers")
      .insert({
        profile_id: userId,
        full_name: full_name.trim(),
        email: email.toLowerCase().trim(),
        phone: phone ?? null,
        role_title: role_title ?? "Teacher",
        department: department ?? null,
        qualification: qualification ?? null,
        status: "active",
      })
      .select()
      .single();

    if (teacherError) {
      await adminClient.auth.admin.deleteUser(userId);
      throw new Error(teacherError.message);
    }

    // ── 8. Send password reset email so teacher sets their own password ────
    const siteUrl = Deno.env.get("SITE_URL") ?? "http://localhost:3000";
    await adminClient.auth.resetPasswordForEmail(email.toLowerCase().trim(), {
      redirectTo: `${siteUrl}/reset-password`,
    });

    // ── 9. Return success ─────────────────────────────────────────────────
    return new Response(
      JSON.stringify({
        success: true,
        teacher: {
          ...teacherRecord,
          name: full_name,
          role: role_title ?? "Teacher",
        },
        message: `Account created. A password-setup email has been sent to ${email}.`,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    console.error("create-teacher error:", message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
