import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { enquirySchema, generateReferenceCode } from "@/lib/validation";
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

  const enquiries = await prisma.enquiry.findMany({
    where: { deletedAt: null },
    include: {
      customer: {
        select: { id: true, name: true, city: true, preferredStyle: true },
      },
      assignedTo: { select: { id: true, name: true, email: true } },
      savedDesign: {
        select: {
          boardToken: true,
          roomsJson: true,
          hotspotsJson: true,
          materialsJson: true,
          customizerJson: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ enquiries });
}

export async function POST(req: Request) {
  if (!verifyRequestOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rate = checkRateLimit(`enquiry:${ip}`, 8, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rate.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = enquirySchema.safeParse(body);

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
    const referenceCode = generateReferenceCode("MLI");
    const parsedArea = Number.parseInt(d.areaSqFt.replace(/[^0-9]/g, ""), 10);
    const areaNumeric = Number.isFinite(parsedArea) ? parsedArea : null;

    const isTestEnv = process.env.NODE_ENV === "test" || process.env.DISABLE_OUTBOUND_NOTIFICATIONS === "true";

    const result = await prisma.$transaction(async (tx) => {
      // 1. Find or create Customer CRM record
      let customer = await tx.customer.findFirst({
        where: {
          deletedAt: null,
          OR: [
            { phone: d.phone },
            ...(d.email ? [{ email: d.email.toLowerCase() }] : []),
          ],
        },
      });

      if (!customer) {
        customer = await tx.customer.create({
          data: {
            name: d.fullName,
            phone: d.phone,
            email: d.email ? d.email.toLowerCase() : "",
            city: d.location,
            propertyType: d.projectType,
            areaSqFt: areaNumeric,
            preferredStyle: d.preferredStyle,
            leadSource: d.source,
          },
        });
      }

      // 2. Duplicate detection within last 24h for same phone + roomInterest
      const recentCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const recentMatch = await tx.enquiry.findFirst({
        where: {
          customerId: customer.id,
          roomInterest: d.roomInterest,
          createdAt: { gte: recentCutoff },
          deletedAt: null,
        },
      });

      // 3. Separate explicit ConsentRecord
      await tx.consentRecord.create({
        data: {
          customerId: customer.id,
          enquiryConsent: d.enquiryConsent,
          marketingConsent: d.marketingConsent,
          policyVersion: "v1.0",
          ipHash: hashIp(ip),
        },
      });

      // 4. Optional SavedDesign link
      let savedDesignId: string | null = null;
      if (d.savedDesignToken) {
        const board = await tx.savedDesign.findUnique({
          where: { boardToken: d.savedDesignToken },
        });
        if (board) savedDesignId = board.id;
      }

      // 5. Create Enquiry
      const enquiry = await tx.enquiry.create({
        data: {
          referenceCode,
          customerId: customer.id,
          savedDesignId,
          fullName: d.fullName,
          phone: d.phone,
          email: d.email ? d.email.toLowerCase() : "",
          projectType: d.projectType,
          location: d.location,
          areaSqFt: d.areaSqFt,
          areaNumeric,
          budgetRange: d.budgetRange,
          preferredStyle: d.preferredStyle,
          roomInterest: d.roomInterest,
          notes: d.notes,
          source: d.source,
          isDuplicate: Boolean(recentMatch),
          status: "NEW",
        },
      });

      // 6. Queue notification safely (never send real outbound emails/WhatsApp in test mode)
      await tx.notification.create({
        data: {
          channel: "INTERNAL",
          recipient: "studio-advisory",
          template: "NEW_ENQUIRY_ALERT",
          payloadJson: JSON.stringify({
            referenceCode: enquiry.referenceCode,
            projectType: enquiry.projectType,
            budgetRange: enquiry.budgetRange,
          }),
          status: isTestEnv ? "SKIPPED_TEST" : "QUEUED",
        },
      });

      return enquiry;
    });

    const whatsappLines = [
      `*Feray Interiors — Project Enquiry*`,
      `Reference: ${result.referenceCode}`,
      `Name: ${d.fullName}`,
      `Mobile: ${d.phone}`,
      d.email ? `Email: ${d.email}` : null,
      `Project: ${d.projectType} (${d.areaSqFt || "TBD"} sq.ft.)`,
      `Budget: ${d.budgetRange}`,
      `Location: ${d.location || "TBD"}`,
      `Room Interest: ${d.roomInterest}`,
      d.notes ? `Notes: ${d.notes}` : null,
    ];

    const [googleForm, whatsappNotification] = await Promise.all([
      submitToGoogleForm(
        {
          referenceCode: result.referenceCode,
          fullName: d.fullName,
          phone: d.phone,
          email: d.email,
          propertyType: d.projectType,
          location: d.location,
          budgetRange: d.budgetRange,
          notes: `${d.roomInterest}: ${d.notes || ""}`.trim(),
        },
        { isTestEnv }
      ),
      sendStudioWhatsappNotification(
        whatsappLines,
        {
          event: "NEW_ENQUIRY",
          referenceCode: result.referenceCode,
          fullName: d.fullName,
          phone: d.phone,
          email: d.email,
          propertyType: d.projectType,
          location: d.location,
          budgetRange: d.budgetRange,
          notes: `${d.roomInterest}: ${d.notes || ""}`.trim(),
        },
        { isTestEnv }
      ),
    ]);

    await prisma.notification.createMany({
      data: [
        {
          channel: "GOOGLE_FORM",
          recipient: "google-forms",
          template: "ENQUIRY_SYNC",
          payloadJson: JSON.stringify({
            referenceCode: result.referenceCode,
            status: googleForm.status,
            error: googleForm.error,
          }),
          status: googleForm.status,
        },
        {
          channel: "WHATSAPP",
          recipient: "+918618369768",
          template: "ENQUIRY_ALERT",
          payloadJson: JSON.stringify({
            referenceCode: result.referenceCode,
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
        message: "Enquiry received",
        referenceCode: result.referenceCode,
        isDuplicate: result.isDuplicate,
        enquiry: result,
        whatsappNotification,
        googleForm,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Enquiry POST error:", err);
    return NextResponse.json(
      { error: "Unable to save enquiry right now." },
      { status: 500 }
    );
  }
}
