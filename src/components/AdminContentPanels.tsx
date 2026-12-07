"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Award,
  Globe2,
  Loader2,
  PlusCircle,
  Trash2,
  Pencil,
  Save,
  Upload,
  Eye,
} from "lucide-react";

type Section = "tutors" | "certificate" | "website";

interface TutorRow {
  id: number;
  name: string;
  title: string;
  qualifications: string[];
  bio: string | null;
  email: string | null;
  country: string | null;
  avatarUrl: string | null;
  isActive: boolean;
  portalEmail?: string | null;
  programmes: { id: number; code: string; title: string }[];
}

interface ProgrammeRow {
  id: number;
  code: string;
  title: string;
  tutorId: number | null;
}

interface TemplateFields {
  academyName: string;
  tagline: string;
  certificateTitle: string;
  recipientIntro: string;
  programmeIntro: string;
  standingLabel: string;
  accreditationNotice: string;
  founderName: string;
  founderTitle: string;
  facultyLabel: string;
  issueLabel: string;
  verificationLabel: string;
  qrLabel: string;
  bodyStatement: string;
  borderColour: string;
  accentColour: string;
  showQr: string;
  signatureImageBase64: string;
}

interface SiteSection {
  section: string;
  items: { key: string; label: string; value: string; fieldType: string }[];
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-[#F4F6F9] px-3.5 py-2.5 text-xs focus:border-[#2457C5] focus:bg-white focus:outline-none";
const labelClass = "mb-1 block text-[11px] font-semibold text-[#111827]";

export function AdminContentPanels() {
  const [section, setSection] = useState<Section>("tutors");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "tutors" as Section, label: "Tutors & Faculty", icon: GraduationCap },
          { id: "certificate" as Section, label: "Certificate Template", icon: Award },
          { id: "website" as Section, label: "Website Content", icon: Globe2 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                section === t.id
                  ? "bg-[#111827] text-white"
                  : "border border-slate-200 bg-white text-[#111827] hover:bg-[#F4F6F9]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {section === "tutors" && <TutorsPanel />}
      {section === "certificate" && <CertificatePanel />}
      {section === "website" && <WebsitePanel />}
    </div>
  );
}

/* ---------------------------------------------------------------- Tutors */

function TutorsPanel() {
  const [tutors, setTutors] = useState<TutorRow[]>([]);
  const [programmes, setProgrammes] = useState<ProgrammeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  // Create / edit form
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [bio, setBio] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/tutors", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setTutors(data.tutors || []);
      setProgrammes(data.programmes || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setTitle("");
    setQualifications("");
    setBio("");
    setEmail("");
    setCountry("");
    setAvatarUrl("");
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/admin/tutors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          title,
          qualifications,
          bio,
          email,
          country,
          avatarUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error || "The tutor could not be saved.");
        return;
      }
      setNotice(editingId ? "Tutor updated." : "Tutor added.");
      resetForm();
      await load();
    } finally {
      setBusy(false);
    }
  };

  const assign = async (programmeId: number, tutorId: string) => {
    const res = await fetch("/api/admin/tutors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "assign", programmeId, tutorId: tutorId ? Number(tutorId) : null }),
    });
    if (res.ok) {
      setNotice("Tutor assigned to programme.");
      await load();
    }
  };

  const remove = async (id: number) => {
    const res = await fetch(`/api/admin/tutors?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setNotice("Tutor removed.");
      await load();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-[#64748B]">
        <Loader2 className="h-4 w-4 animate-spin text-[#2457C5]" /> Loading tutors…
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form onSubmit={save} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2457C5]">
            <PlusCircle className="h-4 w-4" />
            <span>{editingId ? "Edit Tutor" : "Add Tutor"}</span>
          </div>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-[#64748B] hover:text-[#090D16]">
              Cancel
            </button>
          )}
        </div>

        {notice && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{notice}</p>}

        <div>
          <label className={labelClass}>Full name</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dr. Amina Yusuf" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Academic title</label>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Senior Faculty, Applied NLP" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Qualifications (one per line)</label>
          <textarea
            required
            rows={5}
            value={qualifications}
            onChange={(e) => setQualifications(e.target.value)}
            placeholder={"PhD, Machine Learning — …\nAWS Certified Machine Learning – Specialty"}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Biography</label>
          <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Professional background shown on the public tutor directory." className={inputClass} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Portal account email (optional)</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="faculty@aiea.academy" className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Country</label>
            <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="e.g. Ghana" className={inputClass} />
          </div>
        </div>
        <div>
          <label className={labelClass}>Portrait image URL (optional)</label>
          <input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="/images/instructor-mentor.jpg" className={inputClass} />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          {editingId ? "Save tutor" : "Add tutor"}
        </button>
      </form>

      <div className="space-y-5 lg:col-span-7">
        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-sm font-extrabold text-[#090D16]">Tutors ({tutors.length})</h3>
            <Link href="/tutors" className="text-xs font-semibold text-[#2457C5] hover:underline">
              View public directory →
            </Link>
          </div>
          <div className="mt-4 space-y-4">
            {tutors.length === 0 && <p className="text-xs text-[#64748B]">No tutors yet.</p>}
            {tutors.map((t) => (
              <div key={t.id} className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-heading text-sm font-bold text-[#090D16]">{t.name}</p>
                    <p className="text-[11px] text-[#2457C5]">{t.title}</p>
                    {t.country && <p className="mt-0.5 text-[10px] text-[#64748B]">{t.country}</p>}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      title="Edit tutor"
                      onClick={() => {
                        setEditingId(t.id);
                        setName(t.name);
                        setTitle(t.title);
                        setQualifications(t.qualifications.join("\n"));
                        setBio(t.bio || "");
                        setEmail(t.email || "");
                        setCountry(t.country || "");
                        setAvatarUrl(t.avatarUrl || "");
                      }}
                      className="rounded-lg p-1.5 text-[#64748B] hover:bg-white hover:text-[#2457C5]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Remove tutor"
                      onClick={() => remove(t.id)}
                      className="rounded-lg p-1.5 text-[#64748B] hover:bg-white hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <ul className="mt-2 space-y-1">
                  {t.qualifications.map((q) => (
                    <li key={q} className="flex gap-1.5 text-[11px] text-[#111827]">
                      <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-[#2457C5]" />
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
                {t.programmes.length > 0 && (
                  <p className="mt-2 text-[10px] font-semibold text-[#64748B]">
                    Teaches: {t.programmes.map((p) => p.code).join(", ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6">
          <h3 className="font-heading text-sm font-extrabold text-[#090D16]">Assign a tutor to every programme</h3>
          <p className="mt-1 text-[11px] text-[#64748B]">
            Each course must have a named tutor whose qualifications appear on the public site.
          </p>
          <div className="mt-4 space-y-2.5">
            {programmes.map((p) => {
              const assigned = tutors.find((t) => t.id === p.tutorId);
              return (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F4F6F9] px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#2457C5]">{p.code}</p>
                    <p className="truncate text-[#111827]">{p.title}</p>
                  </div>
                  <select
                    value={p.tutorId ?? ""}
                    onChange={(e) => assign(p.id, e.target.value)}
                    className="max-w-[220px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="">Unassigned</option>
                    {tutors.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
          {programmes.some((p) => !p.tutorId) && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
              {programmes.filter((p) => !p.tutorId).length} programme(s) still need a tutor.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- Certificate */

function CertificatePanel() {
  const [fields, setFields] = useState<TemplateFields | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    fetch("/api/admin/certificate-template", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => setFields(data.fields || null));
  }, []);

  if (!fields) {
    return (
      <div className="flex items-center gap-2 text-sm text-[#64748B]">
        <Loader2 className="h-4 w-4 animate-spin text-[#2457C5]" /> Loading certificate template…
      </div>
    );
  }

  const set = (key: keyof TemplateFields, value: string) =>
    setFields((prev) => (prev ? { ...prev, [key]: value } : prev));

  const save = async () => {
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/admin/certificate-template", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error || "The template could not be saved.");
        return;
      }
      setFields(data.fields);
      setNotice("Certificate template saved. New PDFs use it immediately.");
    } finally {
      setBusy(false);
    }
  };

  const uploadSignature = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setNotice("The signature image must be under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => set("signatureImageBase64", String(reader.result));
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const textFields: { key: keyof TemplateFields; label: string; area?: boolean }[] = [
    { key: "academyName", label: "Academy name" },
    { key: "tagline", label: "Tagline" },
    { key: "certificateTitle", label: "Certificate title" },
    { key: "recipientIntro", label: "Recipient introduction", area: true },
    { key: "programmeIntro", label: "Programme introduction", area: true },
    { key: "bodyStatement", label: "Body statement", area: true },
    { key: "standingLabel", label: "Standing label" },
    { key: "founderName", label: "Founder name" },
    { key: "founderTitle", label: "Founder title" },
    { key: "facultyLabel", label: "Tutor signature label" },
    { key: "issueLabel", label: "Issue date label" },
    { key: "verificationLabel", label: "Verification label" },
    { key: "qrLabel", label: "QR label" },
    { key: "borderColour", label: "Border colour (hex)" },
    { key: "accentColour", label: "Accent colour (hex)" },
    { key: "accreditationNotice", label: "Footer accreditation notice", area: true },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-7">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-sm font-extrabold text-[#090D16]">A4 Certificate Template</h3>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPreview((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold text-[#111827] hover:border-[#2457C5]"
            >
              <Eye className="h-3 w-3" />
              {preview ? "Hide preview" : "Preview"}
            </button>
            <button
              type="button"
              onClick={save}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2457C5] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
              Save template
            </button>
          </div>
        </div>

        {notice && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">{notice}</p>}

        <div className="grid gap-3 sm:grid-cols-2">
          {textFields.map((f) => (
            <div key={f.key} className={f.area ? "sm:col-span-2" : ""}>
              <label htmlFor={"tpl-" + f.key} className={labelClass}>
                {f.label}
              </label>
              {f.area ? (
                <textarea id={"tpl-" + f.key} rows={2} value={fields[f.key]} onChange={(e) => set(f.key, e.target.value)} className={inputClass} />
              ) : (
                <input id={"tpl-" + f.key} value={fields[f.key]} onChange={(e) => set(f.key, e.target.value)} className={inputClass} />
              )}
            </div>
          ))}
          <div className="sm:col-span-2">
            <label htmlFor="tpl-showQr" className={labelClass}>Show QR verification code</label>
            <select id="tpl-showQr" value={fields.showQr} onChange={(e) => set("showQr", e.target.value)} className={inputClass}>
              <option value="true">Show QR code</option>
              <option value="false">Hide QR code</option>
            </select>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-[#F4F6F9] p-4">
          <p className="text-[11px] font-bold text-[#090D16]">Founder signature</p>
          <p className="mt-1 text-[10px] text-[#64748B]">
            The bundled signature is used unless you upload a replacement. PNG or JPEG under 2 MB.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                fields.signatureImageBase64 ||
                "/images/founder-signature.png"
              }
              alt="Founder signature"
              className="h-12 w-40 border-b border-slate-300 object-contain object-left pb-1"
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#111827] hover:border-[#2457C5]">
              <Upload className="h-3 w-3" />
              Replace signature
              <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={uploadSignature} />
            </label>
            {fields.signatureImageBase64 && (
              <button
                type="button"
                onClick={() => set("signatureImageBase64", "")}
                className="text-[11px] font-semibold text-red-600 hover:underline"
              >
                Use bundled signature
              </button>
            )}
          </div>
        </div>

        <p className="text-[10px] text-[#64748B]">
          The certificate is always a single A4 portrait page. The{" "}
          <Link href="/verify/AIEA-2026-FND-8492" className="font-semibold text-[#2457C5] hover:underline">
            sample credential
          </Link>{" "}
          shows the result.
        </p>
      </div>

      {preview && (
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Live A4 preview</p>
            <div
              className="relative mx-auto w-full bg-white p-4 shadow-lg"
              style={{ aspectRatio: "210 / 297" }}
            >
              <div className="absolute inset-1.5 border-[6px]" style={{ borderColor: fields.borderColour }} />
              <div className="absolute inset-3 border" style={{ borderColor: fields.accentColour }} />
              <div className="relative flex h-full flex-col px-3 py-2 text-center">
                <p className="text-[7px] font-extrabold leading-tight text-[#090D16]">{fields.academyName}</p>
                <p className="text-[5px] font-bold tracking-[0.2em]" style={{ color: fields.accentColour }}>
                  {fields.tagline}
                </p>
                <div className="my-1 h-px bg-slate-200" />
                <p className="text-[8px] font-extrabold tracking-[0.2em]" style={{ color: fields.accentColour }}>
                  {fields.certificateTitle}
                </p>
                <p className="mt-1 text-[6px] text-[#64748B]">{fields.recipientIntro}</p>
                <p className="font-heading text-[11px] font-extrabold text-[#090D16]">Kwame A. Mensah</p>
                <p className="mt-0.5 text-[5px] text-[#64748B]">{fields.programmeIntro}</p>
                <div className="mt-1 bg-[#F4F6F9] px-2 py-1">
                  <p className="text-[7px] font-extrabold text-[#111827]">Applied Machine Learning & LLM Engineering Diploma</p>
                  <p className="text-[5px] font-bold" style={{ color: fields.accentColour }}>
                    {fields.standingLabel}: Completed with Merit
                  </p>
                </div>
                <p className="mt-1 text-[5px] italic text-[#64748B]">{fields.bodyStatement}</p>
                <div className="my-1 h-px bg-slate-200" />
                <div className="grid flex-1 grid-cols-2 items-end gap-3 text-left">
                  <div>
                    <p className="text-[6px] font-bold text-[#090D16]">Prof. Kwame Mensah</p>
                    <p className="text-[5px] text-[#64748B]">{fields.facultyLabel}</p>
                  </div>
                  <div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={fields.signatureImageBase64 || "/images/founder-signature.png"}
                      alt="Founder signature"
                      className="h-6 w-full border-b border-slate-200 object-contain object-left pb-0.5"
                    />
                    <p className="text-[6px] font-bold text-[#090D16]">{fields.founderName}</p>
                    <p className="text-[5px] font-semibold" style={{ color: fields.accentColour }}>
                      {fields.founderTitle}
                    </p>
                  </div>
                </div>
                <p className="text-[5px] font-bold uppercase text-[#64748B]">{fields.issueLabel}</p>
                <p className="mt-auto bg-[#F4F6F9] px-2 py-1 text-[4.5px] leading-relaxed text-[#64748B]">
                  {fields.accreditationNotice}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ Website */

function WebsitePanel() {
  const [sections, setSections] = useState<SiteSection[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/site-content", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      const list: SiteSection[] = data.sections || [];
      setSections(list);
      const initial: Record<string, string> = {};
      for (const s of list) for (const item of s.items) initial[item.key] = item.value;
      setDrafts(initial);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/admin/site-content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates: drafts }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error || "Website content could not be saved.");
        return;
      }
      setNotice(`Saved ${data.applied} field(s). Changes are live.`);
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-[#64748B]">
        <Loader2 className="h-4 w-4 animate-spin text-[#2457C5]" /> Loading website content…
      </div>
    );
  }

  const total = sections.reduce((sum, s) => sum + s.items.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5">
        <div>
          <h3 className="font-heading text-sm font-extrabold text-[#090D16]">Editable website content</h3>
          <p className="mt-1 text-[11px] text-[#64748B]">
            {total} fields across {sections.length} sections. Saving updates the live site and the AI assistant's
            knowledge base.
          </p>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-[#2457C5] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Save all changes
        </button>
      </div>

      {notice && <p className="rounded-lg bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">{notice}</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        {sections.map((section) => (
          <div key={section.section} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6">
            <h4 className="font-heading text-xs font-extrabold uppercase tracking-wider text-[#2457C5]">
              {section.section}
            </h4>
            {section.items.map((item) => (
              <div key={item.key}>
                <label htmlFor={"field-" + item.key} className={labelClass}>
                  {item.label}
                </label>
                {item.fieldType === "textarea" ? (
                  <textarea
                    id={"field-" + item.key}
                    rows={3}
                    value={drafts[item.key] ?? item.value}
                    onChange={(e) => setDrafts((prev) => ({ ...prev, [item.key]: e.target.value }))}
                    className={inputClass}
                  />
                ) : (
                  <input
                    id={"field-" + item.key}
                    value={drafts[item.key] ?? item.value}
                    onChange={(e) => setDrafts((prev) => ({ ...prev, [item.key]: e.target.value }))}
                    className={inputClass}
                  />
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
