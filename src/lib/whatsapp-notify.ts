import { prisma } from "@/lib/db";

export interface WhatsappNotificationResult {
  status: "SENT" | "PENDING_CONFIG" | "SKIPPED_TEST" | "FAILED";
  provider?: "meta-cloud-api" | "callmebot" | "webhook";
  error?: string;
}

interface WhatsappRuntimeConfig {
  recipientDigits: string;
  callmebotApiKey: string;
  webhookUrl: string;
  metaToken: string;
  metaPhoneId: string;
  metaTemplate: string;
}

async function loadWhatsappConfig(): Promise<WhatsappRuntimeConfig> {
  let recipientDigits = (
    process.env.WHATSAPP_RECIPIENT_NUMBER ||
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
    "+918618369768"
  ).replace(/[^0-9]/g, "");

  let callmebotApiKey = process.env.WHATSAPP_CALLMEBOT_APIKEY || "";
  let webhookUrl = process.env.WHATSAPP_WEBHOOK_URL || "";

  try {
    const rows = await prisma.siteSetting.findMany({
      where: {
        key: {
          in: ["whatsapp", "whatsapp_callmebot_apikey", "whatsapp_webhook_url"],
        },
      },
    });
    for (const row of rows) {
      if (row.key === "whatsapp" && row.value.trim()) {
        recipientDigits = row.value.replace(/[^0-9]/g, "");
      }
      if (row.key === "whatsapp_callmebot_apikey" && row.value.trim()) {
        callmebotApiKey = row.value.trim();
      }
      if (row.key === "whatsapp_webhook_url" && row.value.trim()) {
        webhookUrl = row.value.trim();
      }
    }
  } catch {
    // Fallback cleanly to environment variables if DB settings unavailable
  }

  return {
    recipientDigits: recipientDigits || "918618369768",
    callmebotApiKey,
    webhookUrl,
    metaToken: process.env.WHATSAPP_ACCESS_TOKEN || "",
    metaPhoneId: process.env.WHATSAPP_PHONE_NUMBER_ID || "",
    metaTemplate: process.env.WHATSAPP_TEMPLATE_NAME || "",
  };
}

export function formatStudioWhatsappText(
  lines: Array<string | null | undefined>
): string {
  return lines.filter(Boolean).join("\n");
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 5500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Automatically dispatches a background server-side WhatsApp notification to
 * Feray Interiors' studio number (+91 86183 69768) without redirecting the visitor.
 */
export async function sendStudioWhatsappNotification(
  lines: Array<string | null | undefined>,
  metadata: Record<string, string | undefined>,
  options?: { isTestEnv?: boolean }
): Promise<WhatsappNotificationResult> {
  if (options?.isTestEnv) {
    return { status: "SKIPPED_TEST" };
  }

  const text = formatStudioWhatsappText(lines);
  if (!text) {
    return { status: "PENDING_CONFIG" };
  }

  const cfg = await loadWhatsappConfig();

  // 1. Official Meta WhatsApp Business Cloud API
  if (cfg.metaToken && cfg.metaPhoneId) {
    try {
      const endpoint = `https://graph.facebook.com/v21.0/${cfg.metaPhoneId}/messages`;
      const bodyPayload = cfg.metaTemplate
        ? {
            messaging_product: "whatsapp",
            to: cfg.recipientDigits,
            type: "template",
            template: {
              name: cfg.metaTemplate,
              language: { code: "en" },
              components: [
                {
                  type: "body",
                  parameters: [{ type: "text", text: text.slice(0, 1000) }],
                },
              ],
            },
          }
        : {
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: cfg.recipientDigits,
            type: "text",
            text: { body: text },
          };

      const res = await fetchWithTimeout(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.metaToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bodyPayload),
      });
      if (res.ok) {
        return { status: "SENT", provider: "meta-cloud-api" };
      }
      return {
        status: "FAILED",
        provider: "meta-cloud-api",
        error: `Meta API HTTP ${res.status}`,
      };
    } catch (err) {
      return {
        status: "FAILED",
        provider: "meta-cloud-api",
        error: err instanceof Error ? err.message : "Meta Cloud API error",
      };
    }
  }

  // 2. CallMeBot instant studio WhatsApp notification
  if (cfg.callmebotApiKey) {
    try {
      const endpoint = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
        cfg.recipientDigits
      )}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(
        cfg.callmebotApiKey
      )}`;
      const res = await fetchWithTimeout(endpoint, { method: "GET" });
      if (res.ok) {
        return { status: "SENT", provider: "callmebot" };
      }
      return {
        status: "FAILED",
        provider: "callmebot",
        error: `CallMeBot HTTP ${res.status}`,
      };
    } catch (err) {
      return {
        status: "FAILED",
        provider: "callmebot",
        error: err instanceof Error ? err.message : "CallMeBot network error",
      };
    }
  }

  // 3. Custom automation webhook (Zapier / Make / n8n / Twilio bridge)
  if (cfg.webhookUrl) {
    try {
      const parsed = new URL(cfg.webhookUrl);
      if (parsed.protocol !== "https:") {
        return {
          status: "FAILED",
          provider: "webhook",
          error: "Webhook URL must use HTTPS",
        };
      }
      const res = await fetchWithTimeout(cfg.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: cfg.recipientDigits,
          message: text,
          ...metadata,
        }),
      });
      if (res.ok) {
        return { status: "SENT", provider: "webhook" };
      }
      return {
        status: "FAILED",
        provider: "webhook",
        error: `Webhook HTTP ${res.status}`,
      };
    } catch (err) {
      return {
        status: "FAILED",
        provider: "webhook",
        error: err instanceof Error ? err.message : "Webhook network error",
      };
    }
  }

  return { status: "PENDING_CONFIG" };
}
