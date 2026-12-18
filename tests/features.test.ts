import { describe, it, expect } from "vitest";
import {
  normalizeGoogleFormUrl,
  buildGoogleFormParams,
} from "@/lib/google-forms";
import {
  formatStudioWhatsappText,
  sendStudioWhatsappNotification,
} from "@/lib/whatsapp-notify";
import { resolveSeasonAndWeather } from "@/lib/weather";
import {
  TOUR_WAYPOINTS,
  VILLA_ROOMS,
  ROOM_SUB_VIEWS,
} from "@/lib/villa-data";

describe("Google Forms Integration Helpers", () => {
  it("normalizes viewform URL to formResponse endpoint", () => {
    const res = normalizeGoogleFormUrl(
      "https://docs.google.com/forms/d/e/1FAIpQLScDemoFormId/viewform"
    );
    expect(res.actionUrl).toBe(
      "https://docs.google.com/forms/d/e/1FAIpQLScDemoFormId/formResponse"
    );
    expect(res.viewUrl).toBe(
      "https://docs.google.com/forms/d/e/1FAIpQLScDemoFormId/viewform"
    );
  });

  it("rejects non-Google Forms domains", () => {
    const res = normalizeGoogleFormUrl("https://evil.example.com/formResponse");
    expect(res.actionUrl).toBeNull();
  });

  it("builds URLSearchParams from mapped entry IDs", () => {
    const params = buildGoogleFormParams(
      {
        fullName: "entry.12345",
        phone: "67890",
        location: "invalid_key",
      },
      {
        fullName: "Rohan Sharma",
        phone: "+91 86183 69768",
        location: "Bengaluru",
      }
    );
    expect(params.get("entry.12345")).toBe("Rohan Sharma");
    expect(params.get("entry.67890")).toBe("+91 86183 69768");
    expect(params.has("invalid_key")).toBe(false);
  });
});

describe("Seasonal & Live Weather Resolver", () => {
  it("resolves winter snowfall layer in December", () => {
    const res = resolveSeasonAndWeather({
      latitude: 12.97,
      longitude: 77.59,
      date: new Date("2026-12-18T10:00:00Z"),
      wmoCode: 0,
      temperatureC: 22,
    });
    expect(res.season).toBe("Winter");
    expect(res.condition).toBe("snow");
  });

  it("resolves monsoon rainfall layer in July for India", () => {
    const res = resolveSeasonAndWeather({
      latitude: 12.97,
      longitude: 77.59,
      date: new Date("2026-07-18T10:00:00Z"),
      wmoCode: 1,
      temperatureC: 24,
    });
    expect(res.season).toBe("Monsoon");
    expect(res.condition).toBe("rain");
  });

  it("prioritizes live WMO rain even in winter", () => {
    const res = resolveSeasonAndWeather({
      latitude: 12.97,
      longitude: 77.59,
      date: new Date("2026-12-18T10:00:00Z"),
      wmoCode: 63,
      precipitationMm: 2.5,
    });
    expect(res.condition).toBe("rain");
  });
});

describe("Complete Villa Guided Tour Coverage", () => {
  it("covers all rooms, bathrooms, wardrobe, kitchen zones, cars, and park", () => {
    const roomIds = new Set(VILLA_ROOMS.map((r) => r.id));
    const subIds = new Set(ROOM_SUB_VIEWS.map((s) => s.id));
    expect(TOUR_WAYPOINTS.length).toBeGreaterThanOrEqual(20);
    for (const wp of TOUR_WAYPOINTS) {
      expect(roomIds.has(wp.roomId)).toBe(true);
      if (wp.subViewId) {
        expect(subIds.has(wp.subViewId)).toBe(true);
      }
    }
    const tourSubIds = new Set(
      TOUR_WAYPOINTS.map((w) => w.subViewId).filter(Boolean)
    );
    expect(tourSubIds.has("guest-bath")).toBe(true);
    expect(tourSubIds.has("master-bath")).toBe(true);
    expect(tourSubIds.has("master-wardrobe")).toBe(true);
    expect(tourSubIds.has("arrival-cars")).toBe(true);
    expect(tourSubIds.has("garden-park")).toBe(true);
  });
});

describe("Studio Server-Side WhatsApp Notification", () => {
  it("skips outbound studio WhatsApp dispatch safely in test mode", async () => {
    const text = formatStudioWhatsappText(["*Feray Interiors*", "Ref: CON-1"]);
    expect(text).toContain("CON-1");
    const res = await sendStudioWhatsappNotification(
      ["*Feray Interiors*", "Ref: CON-1"],
      { referenceCode: "CON-1" },
      { isTestEnv: true }
    );
    expect(res.status).toBe("SKIPPED_TEST");
  });
});
