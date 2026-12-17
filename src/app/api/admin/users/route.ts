import { NextResponse } from "next/server";
import { isPlatformAdminEmail } from "@/lib/platform-admin";
import { getSupabaseAdmin, hasServiceRole } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

type Body = {
  email?: string;
  fullName?: string;
  password?: string;
  organizationId?: string;
  role?: Role;
};

async function requirePlatformAdmin() {
  const sb = await createClient();
  const { data: sessionData } = await sb.auth.getUser();
  const user = sessionData.user;
  if (!user?.email || !isPlatformAdminEmail(user.email)) {
    return { error: NextResponse.json({ error: "No autorizado" }, { status: 403 }) };
  }
  return { sb, user };
}

export async function POST(request: Request) {
  const auth = await requirePlatformAdmin();
  if ("error" in auth) return auth.error;

  if (!hasServiceRole()) {
    return NextResponse.json(
      {
        error:
          "Falta SUPABASE_SERVICE_ROLE_KEY en el servidor para crear usuarios. Añádela en .env.local (Settings → API → service_role).",
      },
      { status: 503 },
    );
  }

  const body = (await request.json()) as Body;
  const email = body.email?.trim().toLowerCase();
  const password = body.password || "";
  const fullName = body.fullName?.trim() || email?.split("@")[0] || "Usuario";
  const organizationId = body.organizationId;
  const role: Role = body.role || "scorer";

  if (!email || !password || !organizationId) {
    return NextResponse.json(
      { error: "Email, contraseña y organización son obligatorios" },
      { status: 400 },
    );
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "La contraseña debe tener al menos 6 caracteres" },
      { status: 400 },
    );
  }
  if (!["owner", "admin", "scorer"].includes(role)) {
    return NextResponse.json({ error: "Rol no válido" }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Admin no disponible" }, { status: 503 });
  }

  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

  if (createError) {
    return NextResponse.json({ error: createError.message }, { status: 400 });
  }

  const userId = created.user.id;

  await admin.from("profiles").upsert({
    id: userId,
    email,
    full_name: fullName,
    is_platform_admin: isPlatformAdminEmail(email),
  });

  const { error: memError } = await admin.from("memberships").insert({
    organization_id: organizationId,
    user_id: userId,
    role,
  });

  if (memError) {
    return NextResponse.json({ error: memError.message }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    user: { id: userId, email, full_name: fullName, role },
  });
}

export async function PATCH(request: Request) {
  const auth = await requirePlatformAdmin();
  if ("error" in auth) return auth.error;
  const { sb } = auth;

  const body = (await request.json()) as {
    membershipId?: string;
    role?: Role;
  };
  if (!body.membershipId || !body.role) {
    return NextResponse.json({ error: "Faltan datos" }, { status: 400 });
  }
  if (!["owner", "admin", "scorer"].includes(body.role)) {
    return NextResponse.json({ error: "Rol no válido" }, { status: 400 });
  }

  const { error } = await sb
    .from("memberships")
    .update({ role: body.role })
    .eq("id", body.membershipId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requirePlatformAdmin();
  if ("error" in auth) return auth.error;
  const { sb } = auth;

  const { searchParams } = new URL(request.url);
  const membershipId = searchParams.get("membershipId");
  if (!membershipId) {
    return NextResponse.json({ error: "Falta membershipId" }, { status: 400 });
  }

  const { error } = await sb
    .from("memberships")
    .delete()
    .eq("id", membershipId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
