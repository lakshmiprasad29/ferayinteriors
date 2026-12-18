"use client";

import React, { createContext, useContext, useState } from "react";
import { X, CheckCircle2, Sparkles, ArrowRight, BellRing, FileSpreadsheet } from "lucide-react";
import {
  DesignBoardProvider,
  useDesignBoard,
  type SavedDesignBoard,
} from "./DesignBoardContext";

interface EnquiryPrefill {
  roomInterest?: string;
  source?: string;
  notes?: string;
  preferredStyle?: string;
}

interface EnquiryContextValue {
  openEnquiry: (prefill?: EnquiryPrefill) => void;
}

const EnquiryContext = createContext<EnquiryContextValue>({
  openEnquiry: () => {},
});

export function useEnquiryModal() {
  return useContext(EnquiryContext);
}

const BUDGET_OPTIONS = [
  "Build Your Interiors Starting at 99/- Rs — Discovery",
  "Single Space / Modular Kitchen & Wardrobes",
  "Complete Apartment / Independent Floor",
  "Full Villa / Commercial Turnkey",
  "Custom Scope (Discuss With Advisor)",
];

const STYLE_OPTIONS = [
  "Warm Architectural Luxury",
  "Sculpted Stone & Glass",
  "Minimal Architectural",
  "Contemporary Dark Luxury",
  "Modern Indian Luxury",
];

function EnquiryModalShell({
  open,
  setOpen,
  form,
  setForm,
  submitting,
  error,
  referenceCode,
  whatsappState,
  googleFormState,
  onSubmit,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  form: {
    fullName: string;
    phone: string;
    email: string;
    projectType: "Residential" | "Commercial" | "Renovation" | "Turnkey";
    location: string;
    areaSqFt: string;
    budgetRange: string;
    preferredStyle: string;
    roomInterest: string;
    notes: string;
    source: string;
    enquiryConsent: boolean;
    marketingConsent: boolean;
    websiteUrl: string;
  };
  setForm: React.Dispatch<React.SetStateAction<typeof form>>;
  submitting: boolean;
  error: string | null;
  referenceCode: string | null;
  whatsappState: { status: string; provider?: string } | null;
  googleFormState: { status: string; prefilledUrl?: string } | null;
  onSubmit: (e: React.FormEvent) => void;
}) {
  const { board, totalSavedCount } = useDesignBoard();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#252522]/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Start your interior project"
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#F7F4EE] text-[#252522] border border-[#D4C6B2] shadow-2xl">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="absolute right-5 top-5 p-2 text-[#49382D] hover:text-[#252522] transition-colors"
          aria-label="Close consultation modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-7 sm:p-10">
          <p className="text-xs tracking-[0.22em] uppercase text-[#49382D] font-medium mb-2 flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#B49A78]" />
            Feray Interiors · Bespoke Enquiry
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#252522]">
            Create a Space Like This
          </h2>
          <p className="text-sm text-[#49382D]/90 mt-2">
            Share your property details and preferred aesthetic. Our studio
            advisors will prepare a tailored consultation brief.
          </p>

          {totalSavedCount > 0 && !referenceCode && (
            <div className="mt-4 bg-[#E7DED0] border border-[#D4C6B2] px-4 py-2.5 text-xs text-[#252522]">
              Attaching <strong>{totalSavedCount}</strong> saved item(s) from
              your Feray Interiors Design Board (Countertop:{" "}
              <span className="capitalize">{board.customizer.countertop}</span>,
              Cabinetry:{" "}
              <span className="capitalize">{board.customizer.cabinetry}</span>).
            </div>
          )}

          {referenceCode ? (
            <div className="mt-8 bg-[#E7DED0] border border-[#B49A78]/60 p-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#49382D] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-editorial text-2xl font-medium text-[#252522]">
                    Consultation Request Registered
                  </h3>
                  <p className="text-sm text-[#49382D] mt-1">
                    Your unique enquiry reference is{" "}
                    <span className="font-semibold tracking-wider text-[#252522] bg-[#F7F4EE] px-2 py-0.5 border border-[#D4C6B2]">
                      {referenceCode}
                    </span>
                    . Direct desk: +91 86183 69768 · studio@ferayinteriors.in · contact@ferayinteriors.in
                  </p>
                  <div className="mt-4 space-y-2 text-[11px] text-[#49382D]/90">
                    {googleFormState && (
                      <p className="flex items-center gap-1.5">
                        <FileSpreadsheet className="w-3.5 h-3.5 text-[#49382D] shrink-0" />
                        <span>
                          Google Forms Sync:{" "}
                          <strong className="text-[#252522]">
                            {googleFormState.status === "SENT"
                              ? "Saved automatically to Google Forms."
                              : googleFormState.status === "PENDING_CONFIG"
                                ? "Saved in Studio CRM (configure Google Form URL & entry IDs in CMS Settings)."
                                : googleFormState.status}
                          </strong>
                        </span>
                      </p>
                    )}
                    {whatsappState && (
                      <p className="flex items-center gap-1.5">
                        <BellRing className="w-3.5 h-3.5 text-[#49382D] shrink-0" />
                        <span>
                          Studio WhatsApp Alert (+91 86183 69768):{" "}
                          <strong className="text-[#252522]">
                            {whatsappState.status === "SENT"
                              ? `Dispatched automatically (${whatsappState.provider}).`
                              : whatsappState.status === "PENDING_CONFIG"
                                ? "Queued in CMS Alerts (add CallMeBot/Meta Cloud key in CMS Settings or env vars)."
                                : whatsappState.status}
                          </strong>
                        </span>
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center gap-2 bg-[#49382D] text-[#F7F4EE] px-5 py-2 text-xs tracking-[0.16em] uppercase hover:bg-[#252522] transition-colors"
                    >
                      Return to Villa
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              {/* Honeypot anti-spam field */}
              <input
                type="text"
                name="websiteUrl"
                tabIndex={-1}
                autoComplete="off"
                value={form.websiteUrl}
                onChange={(e) =>
                  setForm({ ...form, websiteUrl: e.target.value })
                }
                className="hidden"
                aria-hidden="true"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) =>
                      setForm({ ...form, fullName: e.target.value })
                    }
                    placeholder="Enter your name"
                    className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1.5">
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="+91 98000 00000"
                    className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1.5">
                    Project Type
                  </label>
                  <select
                    value={form.projectType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        projectType: e.target.value as typeof form.projectType,
                      })
                    }
                    className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3 py-2.5 text-sm"
                  >
                    <option value="Residential">Residential</option>
                    <option value="Turnkey">Turnkey Villa</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Renovation">Renovation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1.5">
                    Area (Sq. Ft.)
                  </label>
                  <input
                    type="text"
                    value={form.areaSqFt}
                    onChange={(e) =>
                      setForm({ ...form, areaSqFt: e.target.value })
                    }
                    placeholder="e.g. 4,500"
                    className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1.5">
                    City / Location
                  </label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) =>
                      setForm({ ...form, location: e.target.value })
                    }
                    placeholder="City or neighborhood"
                    className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1.5">
                    Project Scope / Plan
                  </label>
                  <select
                    value={form.budgetRange}
                    onChange={(e) =>
                      setForm({ ...form, budgetRange: e.target.value })
                    }
                    className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3 py-2.5 text-sm"
                  >
                    {BUDGET_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1.5">
                    Preferred Style
                  </label>
                  <select
                    value={form.preferredStyle}
                    onChange={(e) =>
                      setForm({ ...form, preferredStyle: e.target.value })
                    }
                    className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3 py-2.5 text-sm"
                  >
                    {STYLE_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1.5">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    placeholder="you@domain.com"
                    className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1.5">
                    Space / Inspiration
                  </label>
                  <input
                    type="text"
                    value={form.roomInterest}
                    onChange={(e) =>
                      setForm({ ...form, roomInterest: e.target.value })
                    }
                    className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1.5">
                  Project Requirements *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Tell us about your property, room scope, and aesthetic vision..."
                  className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3.5 py-2.5 text-sm"
                />
              </div>

              {/* Explicit Separate Consent Records */}
              <div className="space-y-2 border-t border-[#D4C6B2] pt-3 text-xs text-[#49382D]">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={form.enquiryConsent}
                    onChange={(e) =>
                      setForm({ ...form, enquiryConsent: e.target.checked })
                    }
                    className="mt-0.5 accent-[#49382D]"
                  />
                  <span>
                    I consent to Feray Interiors storing and reviewing
                    these details strictly to respond to my project enquiry. *
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.marketingConsent}
                    onChange={(e) =>
                      setForm({ ...form, marketingConsent: e.target.checked })
                    }
                    className="mt-0.5 accent-[#49382D]"
                  />
                  <span>
                    Optional: Keep me informed about seasonal architectural
                    collections and studio showcases.
                  </span>
                </label>
                <p className="text-[11px] text-[#49382D]/80 pt-1">
                  Automatically saved to Google Forms and queued for studio WhatsApp notification (+91 86183 69768) upon submit—no WhatsApp app redirect needed.
                </p>
              </div>

              {error && (
                <p className="text-xs text-red-800 bg-red-50 border border-red-200 px-3 py-2">
                  {error}
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#49382D]/75">
                  Direct studio response within 24 business hours.
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 bg-[#49382D] text-[#F7F4EE] px-6 py-3 text-xs tracking-[0.18em] uppercase font-medium hover:bg-[#252522] disabled:opacity-60 transition-colors"
                >
                  {submitting ? "Registering..." : "Request a Consultation"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function EnquiryProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [referenceCode, setReferenceCode] = useState<string | null>(null);
  const [whatsappState, setWhatsappState] = useState<{
    status: string;
    provider?: string;
  } | null>(null);
  const [googleFormState, setGoogleFormState] = useState<{
    status: string;
    prefilledUrl?: string;
  } | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    projectType: "Residential" as
      | "Residential"
      | "Commercial"
      | "Renovation"
      | "Turnkey",
    location: "",
    areaSqFt: "",
    budgetRange: BUDGET_OPTIONS[0],
    preferredStyle: STYLE_OPTIONS[0],
    roomInterest: "Full Villa",
    notes: "",
    source: "website",
    enquiryConsent: true,
    marketingConsent: false,
    websiteUrl: "",
  });

  const openEnquiry = (prefill?: EnquiryPrefill) => {
    setReferenceCode(null);
    setWhatsappState(null);
    setGoogleFormState(null);
    setError(null);
    setForm((prev) => ({
      ...prev,
      roomInterest: prefill?.roomInterest || prev.roomInterest,
      source: prefill?.source || "website",
      notes: prefill?.notes ?? prev.notes,
      preferredStyle: prefill?.preferredStyle || prev.preferredStyle,
    }));
    setOpen(true);
  };

  const handleRequestFromBoard = (board: SavedDesignBoard) => {
    const items = [
      ...board.rooms.map((r) => `Room: ${r}`),
      ...board.hotspots.map((h) => `Item: ${h}`),
      ...board.materials.map((m) => `Material: ${m}`),
    ];
    openEnquiry({
      roomInterest: items.slice(0, 2).join(", ") || "Custom Design Board",
      source: "design-board",
      notes:
        items.length > 0
          ? `Design Board shortlist: ${items.join("; ")}. Finishes: countertop=${board.customizer.countertop}, cabinetry=${board.customizer.cabinetry}.`
          : "",
    });
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const savedDesignToken =
        typeof window !== "undefined"
          ? localStorage.getItem("feray_board_token") || ""
          : "";
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, savedDesignToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Please check your enquiry details.");
        return;
      }
      setReferenceCode(data.referenceCode);
      setWhatsappState(data.whatsappNotification || null);
      setGoogleFormState(data.googleForm || null);
      setForm({
        fullName: "",
        phone: "",
        email: "",
        projectType: "Residential",
        location: "",
        areaSqFt: "",
        budgetRange: BUDGET_OPTIONS[0],
        preferredStyle: STYLE_OPTIONS[0],
        roomInterest: "Full Villa",
        notes: "",
        source: "website",
        enquiryConsent: true,
        marketingConsent: false,
        websiteUrl: "",
      });
    } catch {
      setError("Network error while submitting your enquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DesignBoardProvider onRequestProposal={handleRequestFromBoard}>
      <EnquiryContext.Provider value={{ openEnquiry }}>
        {children}
        <EnquiryModalShell
          open={open}
          setOpen={setOpen}
          form={form}
          setForm={setForm}
          submitting={submitting}
          error={error}
          referenceCode={referenceCode}
          whatsappState={whatsappState}
          googleFormState={googleFormState}
          onSubmit={handleSubmit}
        />
      </EnquiryContext.Provider>
    </DesignBoardProvider>
  );
}
