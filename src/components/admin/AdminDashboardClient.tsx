"use client";

import React, { useEffect, useState } from "react";
import {
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Inbox,
  Calendar,
  FolderKanban,
  MapPin,
  History,
  Users,
  Layers,
  Settings,
} from "lucide-react";

interface UserSession {
  userId: string;
  email: string;
  name: string;
  role: "SUPER_ADMIN" | "CONTENT_MANAGER" | "SALES_TEAM";
}

interface OverviewData {
  user: UserSession;
  permissions: {
    enquiries: boolean;
    content: boolean;
    catalogue: boolean;
    audit: boolean;
    settings?: boolean;
  };
  siteSettings?: Record<string, string>;
  stats: {
    enquiryCount: number;
    newEnquiries: number;
    consultationCount: number;
    customerCount: number;
    projectCount: number;
    hotspotCount: number;
    materialCount: number;
    furnitureCount: number;
  };
  enquiries: Array<{
    id: string;
    referenceCode: string;
    fullName: string;
    phone: string;
    projectType: string;
    location: string;
    areaSqFt: string;
    budgetRange: string;
    preferredStyle: string;
    roomInterest: string;
    notes: string;
    status: string;
    isDuplicate: boolean;
    source: string;
    savedDesign?: {
      boardToken: string;
      hotspotsJson: string;
      materialsJson: string;
    } | null;
  }>;
  consultations: Array<{
    id: string;
    referenceCode: string;
    fullName: string;
    phone: string;
    preferredDate: string;
    preferredSlot: string;
    propertyType: string;
    location: string;
    status: string;
  }>;
  customers: Array<{
    id: string;
    name: string;
    phone: string;
    email: string;
    city: string;
    preferredStyle: string;
    consents: Array<{ enquiryConsent: boolean; marketingConsent: boolean }>;
    _count: { enquiries: number; consultations: number };
  }>;
  projects: Array<{
    id: string;
    slug: string;
    title: string;
    category: string;
    location: string;
    areaSqFt: number;
    status: string;
  }>;
  materials: Array<{
    id: string;
    code: string;
    name: string;
    category: string;
    materialType: string;
    finish: string;
    unitPriceMinor: number;
    unit: string;
    availability: string;
  }>;
  furniture: Array<{
    id: string;
    code: string;
    name: string;
    category: string;
    dimensions: string;
    basePriceMinor: number;
  }>;
  hotspots: Array<{
    id: string;
    slug: string;
    roomId: string;
    title: string;
    material: string;
    dimensions: string;
  }>;
  auditLogs: Array<{
    id: string;
    userEmail: string;
    action: string;
    entityType: string;
    details: string;
    createdAt: string;
  }>;
}

const ENQUIRY_STATUSES = [
  "NEW",
  "CONTACTED",
  "CONSULTATION_SCHEDULED",
  "SITE_VISIT_COMPLETED",
  "QUOTATION_SENT",
  "NEGOTIATION",
  "WON",
  "LOST",
];

export function AdminDashboardClient({
  initialAuthenticated,
}: {
  initialAuthenticated: boolean;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [loading, setLoading] = useState(initialAuthenticated);
  const [data, setData] = useState<OverviewData | null>(null);
  const [tab, setTab] = useState<
    "enquiries" | "customers" | "consultations" | "projects" | "catalogue" | "hotspots" | "audit" | "settings"
  >("enquiries");
  const [settingsForm, setSettingsForm] = useState({
    phone: "+91 86183 69768",
    whatsapp: "+918618369768",
    email: "contact@ferayinteriors.in",
    studio_email: "studio@ferayinteriors.in",
    address: "Studios: Bangalore · Tirupati · Chennai",
    google_form_url: "",
    whatsapp_callmebot_apikey: "",
    whatsapp_webhook_url: "",
    google_form_entries: JSON.stringify(
      {
        referenceCode: "entry.100001",
        fullName: "entry.100002",
        phone: "entry.100003",
        email: "entry.100004",
        preferredDate: "entry.100005",
        preferredSlot: "entry.100006",
        propertyType: "entry.100007",
        location: "entry.100008",
        notes: "entry.100009",
      },
      null,
      2
    ),
  });
  const [settingsSaved, setSettingsSaved] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [showNewProject, setShowNewProject] = useState(false);
  const [projectForm, setProjectForm] = useState({
    title: "",
    slug: "",
    category: "Residential",
    location: "",
    areaSqFt: "3500",
    scope: "Turnkey Interiors & Lighting",
    summary: "",
    heroImage: "/images/villa/exterior-dusk.jpg",
    beforeImage: "/images/villa/villa-cypress.jpg",
    afterImage: "/images/villa/exterior-dusk.jpg",
    status: "PUBLISHED",
    featured: true,
  });

  const [showNewMaterial, setShowNewMaterial] = useState(false);
  const [materialForm, setMaterialForm] = useState({
    kind: "material",
    code: "",
    name: "",
    category: "Wall & Floor Stone",
    materialType: "Natural Stone",
    colour: "Warm Ivory",
    finish: "Honed Matte",
    textureHex: "#D4C6B2",
    unitPriceMinor: "65000",
    unit: "sq. ft.",
  });

  async function fetchOverview() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview");
      if (res.status === 401) {
        setAuthenticated(false);
        setData(null);
        return;
      }
      const json = (await res.json()) as OverviewData;
      setData(json);
      if (json.siteSettings) {
        setSettingsForm((prev) => ({
          phone: json.siteSettings?.phone || prev.phone,
          whatsapp: json.siteSettings?.whatsapp || prev.whatsapp,
          email: json.siteSettings?.email || prev.email,
          studio_email: json.siteSettings?.studio_email || prev.studio_email,
          address: json.siteSettings?.address || prev.address,
          google_form_url: json.siteSettings?.google_form_url || "",
          whatsapp_callmebot_apikey:
            json.siteSettings?.whatsapp_callmebot_apikey || "",
          whatsapp_webhook_url: json.siteSettings?.whatsapp_webhook_url || "",
          google_form_entries:
            json.siteSettings?.google_form_entries || prev.google_form_entries,
        }));
      }
      setAuthenticated(true);
      if (!json.permissions.enquiries && json.permissions.content) {
        setTab("projects");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialAuthenticated) {
      fetchOverview();
    }
  }, [initialAuthenticated]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, totpCode: totpCode || undefined }),
    });
    const json = await res.json();
    if (!res.ok) {
      if (json.mfaRequired) setMfaRequired(true);
      setLoginError(json.error || "Sign-in failed");
      return;
    }
    setAuthenticated(true);
    setPassword("");
    await fetchOverview();
  }

  async function handleLogout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    setAuthenticated(false);
    setData(null);
  }

  async function updateEnquiryStatus(id: string, status: string) {
    await fetch(`/api/enquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await fetchOverview();
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(projectForm),
    });
    if (res.ok) {
      setShowNewProject(false);
      await fetchOverview();
    }
  }

  async function handleCreateMaterial(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/catalogue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(materialForm),
    });
    if (res.ok) {
      setShowNewMaterial(false);
      await fetchOverview();
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsSaved(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      setSettingsSaved("Settings & Google Forms configuration saved.");
      await fetchOverview();
    } else {
      setSettingsSaved("Unable to save settings.");
    }
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto py-16 px-4">
        <div className="bg-[#F7F4EE] border border-[#D4C6B2] p-8 shadow-sm">
          <div className="flex items-center gap-2 text-xs tracking-[0.22em] uppercase text-[#49382D] font-semibold">
            <Lock className="w-4 h-4 text-[#B49A78]" />
            Protected Studio Portal
          </div>
          <h1 className="font-editorial text-3xl text-[#252522] mt-2">
            Feray Interiors CMS
          </h1>
          <p className="text-xs text-[#49382D]/85 mt-2">
            Authorized personnel only. Sessions are audited, Argon2id-verified,
            and protected against brute-force attempts.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1">
                Studio Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="studio@ferayinteriors.in"
                className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your studio password"
                className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3.5 py-2.5 text-sm"
              />
            </div>

            {mfaRequired && (
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1">
                  6-Digit Authenticator Code
                </label>
                <input
                  type="text"
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="000000"
                  className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3.5 py-2.5 text-sm tracking-widest"
                />
              </div>
            )}

            {loginError && (
              <p className="text-xs text-red-800 bg-red-50 border border-red-200 px-3 py-2">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="w-full bg-[#49382D] text-[#F7F4EE] py-3 text-xs tracking-[0.18em] uppercase font-medium hover:bg-[#252522] transition-colors"
            >
              Sign In to Dashboard
            </button>
          </form>

          <p className="mt-5 pt-4 border-t border-[#D4C6B2] text-[11px] text-[#49382D]/75">
            First-time setup: provision your Super Admin account via{" "}
            <code>npm run admin:provision</code> on the host server.
          </p>
        </div>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-sm text-[#49382D]">
        Loading Studio CMS...
      </div>
    );
  }

  const availableTabs = [
    data.permissions.enquiries && (["enquiries", "Enquiries Pipeline", Inbox] as const),
    data.permissions.enquiries && (["customers", "Customers & Consent", Users] as const),
    data.permissions.enquiries && (["consultations", "Consultations", Calendar] as const),
    data.permissions.content && (["projects", "Projects CMS", FolderKanban] as const),
    data.permissions.catalogue && (["catalogue", "Material & Furniture", Layers] as const),
    data.permissions.content && (["hotspots", "3D Hotspots", MapPin] as const),
    data.permissions.audit && (["audit", "Audit Trail", History] as const),
    data.permissions.settings && (["settings", "Google Forms & Contact", Settings] as const),
  ].filter(Boolean) as ReadonlyArray<
    readonly [typeof tab, string, typeof Inbox]
  >;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D4C6B2] pb-6">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#49382D] flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="w-4 h-4 text-[#B49A78]" />
            {data.user.role} · {data.user.email}
          </p>
          <h1 className="font-editorial text-4xl text-[#252522] mt-1">
            Studio Operations & CMS
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchOverview}
            className="inline-flex items-center gap-1.5 border border-[#D4C6B2] px-3.5 py-2 text-xs uppercase tracking-wider text-[#49382D] hover:border-[#49382D]"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 bg-[#49382D] text-[#F7F4EE] px-4 py-2 text-xs uppercase tracking-wider hover:bg-[#252522]"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Role-scoped KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {data.permissions.enquiries && (
          <>
            <div className="bg-[#E7DED0]/60 border border-[#D4C6B2] p-4">
              <span className="text-[11px] uppercase tracking-wider text-[#49382D]">
                Enquiries
              </span>
              <p className="font-editorial text-3xl mt-1">
                {data.stats.enquiryCount}
              </p>
            </div>
            <div className="bg-[#E7DED0]/60 border border-[#D4C6B2] p-4">
              <span className="text-[11px] uppercase tracking-wider text-[#49382D]">
                Customers
              </span>
              <p className="font-editorial text-3xl mt-1">
                {data.stats.customerCount}
              </p>
            </div>
            <div className="bg-[#E7DED0]/60 border border-[#D4C6B2] p-4">
              <span className="text-[11px] uppercase tracking-wider text-[#49382D]">
                Consultations
              </span>
              <p className="font-editorial text-3xl mt-1">
                {data.stats.consultationCount}
              </p>
            </div>
          </>
        )}
        {data.permissions.content && (
          <div className="bg-[#E7DED0]/60 border border-[#D4C6B2] p-4">
            <span className="text-[11px] uppercase tracking-wider text-[#49382D]">
              Projects
            </span>
            <p className="font-editorial text-3xl mt-1">
              {data.stats.projectCount}
            </p>
          </div>
        )}
        {data.permissions.catalogue && (
          <>
            <div className="bg-[#E7DED0]/60 border border-[#D4C6B2] p-4">
              <span className="text-[11px] uppercase tracking-wider text-[#49382D]">
                Materials
              </span>
              <p className="font-editorial text-3xl mt-1">
                {data.stats.materialCount}
              </p>
            </div>
            <div className="bg-[#E7DED0]/60 border border-[#D4C6B2] p-4">
              <span className="text-[11px] uppercase tracking-wider text-[#49382D]">
                Furniture
              </span>
              <p className="font-editorial text-3xl mt-1">
                {data.stats.furnitureCount}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#D4C6B2] pb-3">
        {availableTabs.map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs tracking-[0.14em] uppercase transition-colors ${
              tab === id
                ? "bg-[#49382D] text-[#F7F4EE]"
                : "bg-[#E7DED0]/60 text-[#49382D] hover:bg-[#E7DED0]"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === "enquiries" && data.permissions.enquiries && (
        <div className="space-y-4">
          {data.enquiries.length === 0 ? (
            <p className="text-sm text-[#49382D]">No enquiries recorded yet.</p>
          ) : (
            data.enquiries.map((enq) => (
              <div
                key={enq.id}
                className="bg-[#F7F4EE] border border-[#D4C6B2] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold bg-[#E7DED0] px-2 py-0.5">
                      {enq.referenceCode}
                    </span>
                    <span className="text-[#49382D] uppercase tracking-wider font-semibold">
                      {enq.projectType} · {enq.budgetRange}
                    </span>
                    {enq.isDuplicate && (
                      <span className="text-[10px] bg-amber-100 text-amber-900 px-2 py-0.5 uppercase">
                        Possible Duplicate
                      </span>
                    )}
                  </div>
                  <h3 className="font-editorial text-2xl text-[#252522]">
                    {enq.fullName}{" "}
                    <span className="text-sm font-sans text-[#49382D]/80">
                      ({enq.phone})
                    </span>
                  </h3>
                  <p className="text-xs text-[#49382D]/85">
                    Style: {enq.preferredStyle} · Focus: {enq.roomInterest} ·
                    Source: {enq.source}
                  </p>
                  <p className="text-sm text-[#252522] mt-1">{enq.notes}</p>
                  {enq.savedDesign && (
                    <p className="text-[11px] text-[#49382D] bg-[#E7DED0]/60 px-2.5 py-1 inline-block mt-1">
                      Attached Design Board: {enq.savedDesign.boardToken}
                    </p>
                  )}
                </div>

                <div className="shrink-0 flex flex-col items-start lg:items-end gap-2">
                  <label className="text-[10px] uppercase tracking-wider text-[#49382D]">
                    Pipeline Status
                  </label>
                  <select
                    value={enq.status}
                    onChange={(e) =>
                      updateEnquiryStatus(enq.id, e.target.value)
                    }
                    className="bg-[#E7DED0] border border-[#D4C6B2] px-3 py-2 text-xs font-semibold text-[#252522]"
                  >
                    {ENQUIRY_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "customers" && data.permissions.enquiries && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.customers.map((c) => (
            <div
              key={c.id}
              className="border border-[#D4C6B2] bg-[#F7F4EE] p-5 space-y-2"
            >
              <div className="flex justify-between text-xs text-[#49382D]">
                <span>{c.city || "Location Unspecified"}</span>
                <span>
                  {c._count.enquiries} enquiries · {c._count.consultations}{" "}
                  consultations
                </span>
              </div>
              <h3 className="font-editorial text-2xl">{c.name}</h3>
              <p className="text-xs text-[#49382D]">
                {c.phone} {c.email ? `· ${c.email}` : ""} · Style:{" "}
                {c.preferredStyle}
              </p>
              {c.consents[0] && (
                <p className="text-[11px] text-[#49382D]/80 border-t border-[#D4C6B2] pt-2">
                  Consent: Enquiry=
                  {c.consents[0].enquiryConsent ? "Yes" : "No"} · Marketing=
                  {c.consents[0].marketingConsent ? "Opted In" : "No"}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "consultations" && data.permissions.enquiries && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.consultations.map((c) => (
            <div
              key={c.id}
              className="border border-[#D4C6B2] bg-[#F7F4EE] p-5 space-y-2"
            >
              <div className="flex justify-between text-xs">
                <span className="font-mono bg-[#E7DED0] px-2 py-0.5">
                  {c.referenceCode}
                </span>
                <span className="uppercase tracking-wider text-[#49382D] font-semibold">
                  {c.status}
                </span>
              </div>
              <h3 className="font-editorial text-2xl">{c.fullName}</h3>
              <p className="text-xs text-[#49382D]">
                {c.preferredDate} · {c.preferredSlot} · {c.location}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === "projects" && data.permissions.content && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-editorial text-2xl text-[#252522]">
              Portfolio Case Studies
            </h2>
            <button
              type="button"
              onClick={() => setShowNewProject((v) => !v)}
              className="inline-flex items-center gap-2 bg-[#49382D] text-[#F7F4EE] px-4 py-2 text-xs uppercase tracking-wider"
            >
              <Plus className="w-3.5 h-3.5" /> Add Project
            </button>
          </div>

          {showNewProject && (
            <form
              onSubmit={handleCreateProject}
              className="bg-[#E7DED0]/60 border border-[#D4C6B2] p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  required
                  placeholder="Project Title"
                  value={projectForm.title}
                  onChange={(e) =>
                    setProjectForm({
                      ...projectForm,
                      title: e.target.value,
                      slug: e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/(^-|-$)/g, ""),
                    })
                  }
                  className="bg-[#F7F4EE] border border-[#D4C6B2] px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="URL Slug"
                  value={projectForm.slug}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, slug: e.target.value })
                  }
                  className="bg-[#F7F4EE] border border-[#D4C6B2] px-3 py-2 text-sm"
                />
                <select
                  value={projectForm.category}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, category: e.target.value })
                  }
                  className="bg-[#F7F4EE] border border-[#D4C6B2] px-3 py-2 text-sm"
                >
                  <option>Residential</option>
                  <option>Villa</option>
                  <option>Turnkey</option>
                  <option>Commercial</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  required
                  placeholder="Location"
                  value={projectForm.location}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, location: e.target.value })
                  }
                  className="bg-[#F7F4EE] border border-[#D4C6B2] px-3 py-2 text-sm"
                />
                <input
                  required
                  type="number"
                  placeholder="Area Sq Ft"
                  value={projectForm.areaSqFt}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, areaSqFt: e.target.value })
                  }
                  className="bg-[#F7F4EE] border border-[#D4C6B2] px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Scope"
                  value={projectForm.scope}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, scope: e.target.value })
                  }
                  className="bg-[#F7F4EE] border border-[#D4C6B2] px-3 py-2 text-sm"
                />
              </div>
              <textarea
                required
                rows={2}
                placeholder="Architectural Summary"
                value={projectForm.summary}
                onChange={(e) =>
                  setProjectForm({ ...projectForm, summary: e.target.value })
                }
                className="w-full bg-[#F7F4EE] border border-[#D4C6B2] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="bg-[#49382D] text-[#F7F4EE] px-5 py-2 text-xs uppercase tracking-wider"
              >
                Publish Project
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.projects.map((p) => (
              <div
                key={p.id}
                className="border border-[#D4C6B2] bg-[#F7F4EE] p-5 flex justify-between items-start gap-4"
              >
                <div>
                  <span className="text-[10px] tracking-[0.18em] uppercase text-[#49382D]">
                    {p.category} · {p.areaSqFt.toLocaleString()} sq. ft.
                  </span>
                  <h3 className="font-editorial text-2xl">{p.title}</h3>
                  <p className="text-xs text-[#49382D]/80">{p.location}</p>
                </div>
                <span className="text-[10px] uppercase tracking-wider px-2 py-1 bg-[#E7DED0] border border-[#D4C6B2]">
                  {p.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "catalogue" && data.permissions.catalogue && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-editorial text-2xl text-[#252522]">
              Material & Furniture Catalogue
            </h2>
            <button
              type="button"
              onClick={() => setShowNewMaterial((v) => !v)}
              className="inline-flex items-center gap-2 bg-[#49382D] text-[#F7F4EE] px-4 py-2 text-xs uppercase tracking-wider"
            >
              <Plus className="w-3.5 h-3.5" /> Add Material
            </button>
          </div>

          {showNewMaterial && (
            <form
              onSubmit={handleCreateMaterial}
              className="bg-[#E7DED0]/60 border border-[#D4C6B2] p-6 grid grid-cols-1 sm:grid-cols-3 gap-4"
            >
              <input
                required
                placeholder="Code (e.g. MAT-QTZ-009)"
                value={materialForm.code}
                onChange={(e) =>
                  setMaterialForm({ ...materialForm, code: e.target.value })
                }
                className="bg-[#F7F4EE] border border-[#D4C6B2] px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Material Name"
                value={materialForm.name}
                onChange={(e) =>
                  setMaterialForm({ ...materialForm, name: e.target.value })
                }
                className="bg-[#F7F4EE] border border-[#D4C6B2] px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Price (Minor Units)"
                type="number"
                value={materialForm.unitPriceMinor}
                onChange={(e) =>
                  setMaterialForm({
                    ...materialForm,
                    unitPriceMinor: e.target.value,
                  })
                }
                className="bg-[#F7F4EE] border border-[#D4C6B2] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="bg-[#49382D] text-[#F7F4EE] px-4 py-2 text-xs uppercase tracking-wider"
              >
                Save Material
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.materials.map((m) => (
              <div
                key={m.id}
                className="border border-[#D4C6B2] bg-[#F7F4EE] p-5"
              >
                <span className="text-[10px] font-mono uppercase text-[#49382D]/80">
                  {m.code} · {m.category}
                </span>
                <h3 className="font-editorial text-xl text-[#252522] mt-1">
                  {m.name}
                </h3>
                <p className="text-xs text-[#49382D]/85 mt-1">
                  {m.materialType} · {m.finish}
                </p>
                <p className="text-xs font-semibold text-[#252522] mt-2">
                  Unit: {m.unit} · {m.availability}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "hotspots" && data.permissions.content && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.hotspots.map((h) => (
            <div
              key={h.id}
              className="border border-[#D4C6B2] bg-[#F7F4EE] p-5"
            >
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#49382D]">
                Room: {h.roomId}
              </span>
              <h3 className="font-editorial text-xl text-[#252522] mt-1">
                {h.title}
              </h3>
              <p className="text-xs text-[#49382D]/85 mt-1">{h.material}</p>
              <p className="text-[11px] text-[#49382D]/70 mt-2">
                {h.dimensions}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === "audit" && data.permissions.audit && (
        <div className="border border-[#D4C6B2] bg-[#F7F4EE] divide-y divide-[#D4C6B2]">
          {data.auditLogs.map((log) => (
            <div
              key={log.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div>
                <span className="font-semibold text-[#252522]">
                  {log.action}
                </span>{" "}
                <span className="text-[#49382D]/80">
                  by {log.userEmail} on {log.entityType}
                </span>
                {log.details && (
                  <p className="text-[11px] text-[#49382D]/70 mt-0.5">
                    {log.details}
                  </p>
                )}
              </div>
              <span className="text-[11px] text-[#49382D]/70">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === "settings" && data.permissions.settings && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-[#F7F4EE] border border-[#D4C6B2] p-6 space-y-5 max-w-3xl"
        >
          <div>
            <h2 className="font-editorial text-2xl text-[#252522]">
              Contact Channels &amp; Google Forms Integration
            </h2>
            <p className="text-xs text-[#49382D]/85 mt-1">
              Consultation requests and enquiries automatically prepare a WhatsApp message to your number and push form data to your Google Form when the Action URL and entry IDs below are filled.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1">
                Display Phone
              </label>
              <input
                value={settingsForm.phone}
                onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1">
                WhatsApp Number
              </label>
              <input
                value={settingsForm.whatsapp}
                onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
                className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1">
                Studio Email
              </label>
              <input
                value={settingsForm.studio_email}
                onChange={(e) => setSettingsForm({ ...settingsForm, studio_email: e.target.value })}
                className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1">
                Contact Email
              </label>
              <input
                value={settingsForm.email}
                onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1">
              Studio Address / Cities
            </label>
            <input
              value={settingsForm.address}
              onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
              className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1">
              Google Form URL (viewform or formResponse URL)
            </label>
            <input
              placeholder="https://docs.google.com/forms/d/e/.../formResponse"
              value={settingsForm.google_form_url}
              onChange={(e) => setSettingsForm({ ...settingsForm, google_form_url: e.target.value })}
              className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3 py-2 text-sm"
            />
          </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1">
                Google Form Entry Field Mapping (JSON)
              </label>
              <textarea
                rows={7}
                value={settingsForm.google_form_entries}
                onChange={(e) => setSettingsForm({ ...settingsForm, google_form_entries: e.target.value })}
                className="w-full font-mono bg-[#E7DED0]/45 border border-[#D4C6B2] px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#D4C6B2]">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1">
                  Instant WhatsApp Bot Key (CallMeBot API Key)
                </label>
                <input
                  placeholder="Optional free key for +918618369768 alerts"
                  value={settingsForm.whatsapp_callmebot_apikey}
                  onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp_callmebot_apikey: e.target.value })}
                  className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#49382D] mb-1">
                  WhatsApp Automation Webhook (HTTPS URL)
                </label>
                <input
                  placeholder="https://hook.make.com/... or Zapier webhook"
                  value={settingsForm.whatsapp_webhook_url}
                  onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp_webhook_url: e.target.value })}
                  className="w-full bg-[#E7DED0]/45 border border-[#D4C6B2] px-3 py-2 text-sm"
                />
              </div>
            </div>
          {settingsSaved && (
            <p className="text-xs text-[#49382D] font-medium">{settingsSaved}</p>
          )}
          <button
            type="submit"
            className="bg-[#49382D] text-[#F7F4EE] px-5 py-2.5 text-xs tracking-[0.16em] uppercase hover:bg-[#252522]"
          >
            Save Integrations &amp; Contact
          </button>
        </form>
      )}
    </div>
  );
}
