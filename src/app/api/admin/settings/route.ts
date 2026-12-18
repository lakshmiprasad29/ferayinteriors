import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { verifyRequestOrigin } from "@/lib/security";

const settingsUpdateSchema = z.object({
  phone: z.string().trim().min(7).max(40).optional(),
  whatsapp: z.string().trim().min(7).max(25).optional(),
  email: z.string().trim().email().max(120).optional(),
  studio_email: z.string().trim().email().max(120).optional(),
  address: z.string().trim().max(240).optional(),
  hours: z.string().trim().max(160).optional(),
  google_form_url: z.string().trim().max(600).optional(),
  google_form_entries: z.string().trim().max(2000).optional(),
  whatsapp_callmebot_apikey: z.string().trim().max(120).optional(),
  whatsapp_webhook_url: z.string().trim().max(600).optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session || !hasPermission(session.role, "settings:write")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const rows = await prisma.siteSetting.findMany({ orderBy: { key: "asc" } });
  return NextResponse.json({
    settings: Object.fromEntries(rows.map((r) => [r.key, r.value])),
  });
}

export async function PATCH(req: Request) {
  if (!verifyRequestOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const session = await getAdminSession();
  if (!session || !hasPermission(session.role, "settings:write")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = settingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const entries = Object.entries(parsed.data).filter(
      ([, v]) => typeof v === "string"
    ) as Array<[string, string]>;

    await prisma.$transaction(async (tx) => {
      for (const [key, value] of entries) {
        await tx.siteSetting.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        });
      }
      await tx.auditLog.create({
        data: {
          userId: session.userId,
          userEmail: session.email,
          action: "SITE_SETTINGS_UPDATED",
          entityType: "SiteSetting",
          entityId: "site-settings",
          details: `Updated keys: ${entries.map(([k]) => k).join(", ")}`,
        },
      });
    });

    const rows = await prisma.siteSetting.findMany({ orderBy: { key: "asc" } });
    return NextResponse.json({
      settings: Object.fromEntries(rows.map((r) => [r.key, r.value])),
    });
  } catch (err) {
    console.error("Admin settings PATCH error:", err);
    return NextResponse.json({ error: "Unable to save settings" }, { status: 500 });
  }
}
