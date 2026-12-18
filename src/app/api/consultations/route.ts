import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { consultationSchema, generateReferenceCode } from "@/lib/validation";
import { getAdminSession, hasPermission } from "@/lib/auth";
import {
  checkRateLimit,
  getClientIp,
  hashIp,
  verifyRequestOrigin,
} from "@/lib/security";
import { submitToGoogleForm } from "@/lib/google-forms";
import { sendStudioWhatsappNotification } from "@/lib/whatsapp-notify";

export async function GET() {
  const session = await getAdminSession();
  if (!session || !hasPermission(session.role, "enquiries:read")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const consultations = await prisma.consultation.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ consultations });
}

export async function POST(req: Request) {
  if (!verifyRequestOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rate = checkRateLimit(`consultation:${ip}`, 6, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rate.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = consultationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const referenceCode = generateReferenceCode("CON");
    const isTestEnv = process.env.NODE_ENV === "test" || process.env.DISABLE_OUTBOUND_NOTIFICATIONS === "true";

    const consultation = await prisma.$transaction(async (tx) => {
      let customer = await tx.customer.findFirst({
        where: {
          deletedAt: null,
          OR: [{ phone: d.phone }, { email: d.email.toLowerCase() }],
        },
      });
      if (!customer) {
        customer = await tx.customer.create({
          data: {
            name: d.fullName,
            phone: d.phone,
            email: d.email.toLowerCase(),
            city: d.location,
            propertyType: d.propertyType,
            leadSource: "consultation-booking",
          },
        });
      }

      await tx.consentRecord.create({
        data: {
          customerId: customer.id,
          enquiryConsent: d.enquiryConsent,
          marketingConsent: d.marketingConsent,
          policyVersion: "v1.0",
          ipHash: hashIp(ip),
        },
      });

      let savedDesignId: string | null = null;
      if (d.savedDesignToken) {
        const board = await tx.savedDesign.findUnique({
          where: { boardToken: d.savedDesignToken },
        });
        if (board) savedDesignId = board.id;
      }

      const created = await tx.consultation.create({
        data: {
          referenceCode,
          customerId: customer.id,
          savedDesignId,
          fullName: d.fullName,
          phone: d.phone,
          email: d.email.toLowerCase(),
          preferredDate: d.preferredDate,
          preferredSlot: d.preferredSlot,
          propertyType: d.propertyType,
          location: d.location,
          notes: d.notes,
          status: "PENDING",
        },
      });

      await tx.notification.create({
        data: {
          channel: "INTERNAL",
          recipient: "studio-advisory",
          template: "CONSULTATION_BOOKED",
          payloadJson: JSON.stringify({
            referenceCode: created.referenceCode,
            preferredDate: created.preferredDate,
            preferredSlot: created.preferredSlot,
          }),
          status: isTestEnv ? "SKIPPED_TEST" : "QUEUED",
        },
      });

      return created;
    });

    const whatsappLines = [
      `*Feray Interiors — Consultation Request*`,
      `Reference: ${consultation.referenceCode}`,
      `Name: ${d.fullName}`,
      `Mobile: ${d.phone}`,
      `Email: ${d.email}`,
      `Date & Slot: ${d.preferredDate} · ${d.preferredSlot}`,
      `Property: ${d.propertyType}`,
      `Location: ${d.location}`,
      d.notes ? `Notes: ${d.notes}` : null,
    ];

    const [googleForm, whatsappNotification] = await Promise.all([
      submitToGoogleForm(
        {
          referenceCode: consultation.referenceCode,
          fullName: d.fullName,
          phone: d.phone,
          email: d.email,
          preferredDate: d.preferredDate,
          preferredSlot: d.preferredSlot,
          propertyType: d.propertyType,
          location: d.location,
          notes: d.notes,
        },
        { isTestEnv }
      ),
      sendStudioWhatsappNotification(
        whatsappLines,
        {
          event: "CONSULTATION_BOOKED",
          referenceCode: consultation.referenceCode,
          fullName: d.fullName,
          phone: d.phone,
          email: d.email,
          preferredDate: d.preferredDate,
          preferredSlot: d.preferredSlot,
          propertyType: d.propertyType,
          location: d.location,
          notes: d.notes,
        },
        { isTestEnv }
      ),
    ]);

    await prisma.notification.createMany({
      data: [
        {
          channel: "GOOGLE_FORM",
          recipient: "google-forms",
          template: "CONSULTATION_SYNC",
          payloadJson: JSON.stringify({
            referenceCode: consultation.referenceCode,
            status: googleForm.status,
            error: googleForm.error,
          }),
          status: googleForm.status,
        },
        {
          channel: "WHATSAPP",
          recipient: "+918618369768",
          template: "CONSULTATION_ALERT",
          payloadJson: JSON.stringify({
            referenceCode: consultation.referenceCode,
            status: whatsappNotification.status,
            provider: whatsappNotification.provider,
            error: whatsappNotification.error,
          }),
          status: whatsappNotification.status,
        },
      ],
    });

    return NextResponse.json(
      {
        message: "Consultation scheduled",
        referenceCode: consultation.referenceCode,
        consultation,
        whatsappNotification,
        googleForm,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Consultation POST error:", err);
    return NextResponse.json(
      { error: "Unable to schedule consultation" },
      { status: 500 }
    );
  }
}
