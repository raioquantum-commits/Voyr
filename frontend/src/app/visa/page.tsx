"use client";

import React, { useMemo, useState } from "react";
import {
  PiArrowRightBold,
  PiCaretDownBold,
  PiCheckCircleFill,
  PiFileTextFill,
  PiMagicWandFill,
  PiPaperPlaneRightFill,
  PiSealWarningFill,
  PiShieldCheckFill,
  PiSparkleFill,
  PiUploadSimpleFill,
  PiWarningCircleFill,
} from "react-icons/pi";

type VisaPathway = "f1_opt_stem" | "h1b_specialty" | "marriage_aos";
type ChecklistStatus = "present" | "missing" | "warning" | "needs_review" | "sponsor_action" | "not_applicable";

interface DocumentDraft {
  type: string;
  name: string;
  text: string;
  expires_at: string;
}

interface ChecklistItem {
  id: string;
  title: string;
  owner: "applicant" | "sponsor" | "school" | "joint";
  priority: "required" | "conditional" | "recommended";
  status: ChecklistStatus;
  explanation: string;
  next_action: string;
  matched_document?: string;
  sources: Array<{ label: string; url: string; last_reviewed: string }>;
}

interface RiskFlag {
  id: string;
  severity: "low" | "medium" | "high";
  title: string;
  explanation: string;
  next_action: string;
  human_review_recommended: boolean;
}

interface VisaAnalysis {
  pathway_label: string;
  generated_at: string;
  legal_boundary: string;
  ocr: { provider: string; note: string };
  scores: {
    completeness: number;
    consistency: number;
    deadline_risk: number;
    human_review_need: number;
  };
  checklist: ChecklistItem[];
  risk_flags: RiskFlag[];
  next_actions: string[];
  coach_response: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

const pathways: Array<{ id: VisaPathway; title: string; subtitle: string; meta: string }> = [
  {
    id: "f1_opt_stem",
    title: "F-1 OPT / STEM OPT",
    subtitle: "DSO documents, I-765 readiness, employer obligations, and timing.",
    meta: "Applicant + school",
  },
  {
    id: "h1b_specialty",
    title: "H-1B Specialty Occupation",
    subtitle: "Role, salary, LCA, degree match, sponsor actions, and status evidence.",
    meta: "Employer-sponsored",
  },
  {
    id: "marriage_aos",
    title: "Marriage Green Card",
    subtitle: "Relationship proof, lawful entry, affidavit of support, and AOS packet readiness.",
    meta: "Applicant + sponsor",
  },
];

const sampleDocuments: Record<VisaPathway, DocumentDraft[]> = {
  f1_opt_stem: [
    { type: "passport", name: "Passport.pdf", text: "", expires_at: "2030-01-01" },
    { type: "i-20", name: "I-20 with DSO recommendation.pdf", text: "OPT recommendation", expires_at: "" },
  ],
  h1b_specialty: [
    { type: "passport", name: "Passport.pdf", text: "", expires_at: "2030-01-01" },
    { type: "offer letter", name: "Offer letter.pdf", text: "Software Engineer salary worksite", expires_at: "" },
    { type: "degree certificate", name: "Degree and transcripts.pdf", text: "Computer Science degree transcript", expires_at: "" },
  ],
  marriage_aos: [
    { type: "marriage certificate", name: "Marriage certificate.pdf", text: "", expires_at: "" },
    { type: "i-94", name: "I-94.pdf", text: "Most recent admission", expires_at: "" },
  ],
};

const highRiskFacts = [
  ["prior_denial", "Prior denial"],
  ["rfe_received", "RFE received"],
  ["overstay", "Overstay or status gap"],
  ["unauthorized_employment", "Unauthorized employment"],
  ["criminal_history", "Arrest or criminal history"],
  ["misrepresentation_concern", "Misrepresentation concern"],
] as const;

function Logo() {
  return (
    <a href="/" className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-lg shadow-violet-200">
        <PiPaperPlaneRightFill className="h-5 w-5" />
      </div>
      <div>
        <div className="text-2xl font-bold tracking-tight text-slate-950">Tripora</div>
        <div className="text-xs font-medium text-slate-500">Visa readiness</div>
      </div>
    </a>
  );
}

function statusStyle(status: ChecklistStatus) {
  if (status === "present") return "bg-emerald-100 text-emerald-700";
  if (status === "warning") return "bg-amber-100 text-amber-700";
  if (status === "sponsor_action") return "bg-blue-100 text-blue-700";
  if (status === "missing") return "bg-rose-100 text-rose-700";
  return "bg-slate-100 text-slate-600";
}

function scoreTone(value: number, inverse = false) {
  const normalized = inverse ? 100 - value : value;
  if (normalized >= 75) return "text-emerald-600";
  if (normalized >= 45) return "text-amber-600";
  return "text-rose-600";
}

function ScoreCard({ label, value, inverse }: { label: string; value: number; inverse?: boolean }) {
  const width = `${Math.min(100, Math.max(0, value))}%`;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">{label}</span>
        <span className={`text-2xl font-extrabold tabular-nums ${scoreTone(value, inverse)}`}>{value}</span>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-violet-600 transition-all duration-500" style={{ width }} />
      </div>
    </div>
  );
}

export default function VisaPhaseOnePage() {
  const [pathway, setPathway] = useState<VisaPathway>("h1b_specialty");
  const [applicantName, setApplicantName] = useState("Demo Applicant");
  const [citizenship, setCitizenship] = useState("India");
  const [currentStatus, setCurrentStatus] = useState("F-1 OPT");
  const [documents, setDocuments] = useState<DocumentDraft[]>(sampleDocuments.h1b_specialty);
  const [facts, setFacts] = useState<Record<string, boolean>>({});
  const [question, setQuestion] = useState("What should I fix first?");
  const [analysis, setAnalysis] = useState<VisaAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedPathway = useMemo(() => pathways.find((item) => item.id === pathway)!, [pathway]);

  const handlePathwayChange = (next: VisaPathway) => {
    setPathway(next);
    setDocuments(sampleDocuments[next]);
    setAnalysis(null);
    setCurrentStatus(next === "f1_opt_stem" ? "F-1" : next === "marriage_aos" ? "B-2 visitor" : "F-1 OPT");
  };

  const updateDocument = (index: number, key: keyof DocumentDraft, value: string) => {
    setDocuments((current) =>
      current.map((document, docIndex) => (docIndex === index ? { ...document, [key]: value } : document)),
    );
  };

  const runAnalysis = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/visa/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": "demo-user" },
        body: JSON.stringify({
          pathway,
          applicant_name: applicantName,
          citizenship,
          current_status: currentStatus,
          location: "inside_us",
          facts,
          documents: documents.filter((document) => document.type.trim()),
          question,
        }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error?.message || "Analysis failed");
      }
      setAnalysis(await res.json());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-white text-slate-950">
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
          <Logo />
          <nav className="hidden items-center gap-10 text-sm font-medium text-slate-700 lg:flex">
            <a className="text-violet-600" href="/visa">Visa readiness</a>
            <a className="hover:text-violet-600" href="/chat">AI Planner</a>
            <a className="hover:text-violet-600" href="/trips">Trips</a>
            <a className="hover:text-violet-600" href="/bookings">Bookings</a>
          </nav>
          <div className="flex items-center gap-3">
            <a href="/login" className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
              Log in
            </a>
            <button
              onClick={runAnalysis}
              disabled={isLoading}
              className="btn-press hidden rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-200 transition-all duration-200 hover:bg-violet-700 disabled:opacity-60 md:block"
            >
              {isLoading ? "Analyzing..." : "Analyze"}
            </button>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-violet-50 via-white to-white" />
        <div className="relative mx-auto max-w-7xl px-6 pb-10 pt-12 lg:px-10 lg:pt-16">
          <div className="grid gap-8 lg:grid-cols-[1fr_420px] lg:items-end">
            <div>
              <p className="mb-5 text-sm font-bold uppercase tracking-[0.25em] text-violet-600">AI immigration document coach</p>
              <h1 className="max-w-4xl text-5xl font-extrabold leading-[1.05] tracking-tight text-slate-950 md:text-6xl">
                Source-backed visa readiness before you file.
              </h1>
              <p className="mt-6 max-w-2xl text-xl leading-8 text-slate-700">
                Check documents, sponsor blockers, risk flags, and next actions for the first Phase 1 visa workflows.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-200">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-600">
                  <PiShieldCheckFill className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-950">Phase 1 scope</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    This is preparation support, not legal representation. High-risk facts are routed to professional review prompts.
                  </p>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                {["3 pathways", "Citations", "OCR-ready"].map((item) => (
                  <div key={item} className="rounded-xl bg-slate-50 px-3 py-3 text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-6 px-6 pb-16 lg:grid-cols-[380px_1fr] lg:px-10">
        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <label className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Pathway</label>
            <div className="mt-4 space-y-3">
              {pathways.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handlePathwayChange(item.id)}
                  className={`btn-press w-full rounded-xl border p-4 text-left transition-all duration-200 ${
                    pathway === item.id
                      ? "border-violet-200 bg-violet-50 shadow-sm"
                      : "border-slate-200 bg-white hover:border-violet-200 hover:bg-violet-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold text-slate-950">{item.title}</span>
                    <PiCaretDownBold className={`h-4 w-4 text-violet-500 transition-transform ${pathway === item.id ? "-rotate-90" : ""}`} />
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{item.subtitle}</p>
                  <p className="mt-3 text-xs font-bold uppercase tracking-[0.14em] text-violet-600">{item.meta}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-950">Coach question</h2>
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              className="mt-3 min-h-28 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-200"
            />
            <button
              onClick={runAnalysis}
              disabled={isLoading}
              className="btn-press mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-200 transition-all duration-200 hover:bg-violet-700 disabled:opacity-60"
            >
              {isLoading ? "Analyzing..." : "Analyze case"}
              <PiArrowRightBold className="h-4 w-4" />
            </button>
            {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600">{error}</p>}
          </div>
        </aside>

        <section className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600">Current case</p>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">{selectedPathway.title}</h2>
              </div>
              <PiMagicWandFill className="hidden h-8 w-8 text-violet-300 md:block" />
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                ["Applicant", applicantName, setApplicantName],
                ["Citizenship", citizenship, setCitizenship],
                ["Current status", currentStatus, setCurrentStatus],
              ].map(([label, value, setter]) => (
                <label key={label as string} className="block">
                  <span className="mb-2 block text-sm font-bold text-slate-700">{label as string}</span>
                  <input
                    value={value as string}
                    onChange={(event) => (setter as React.Dispatch<React.SetStateAction<string>>)(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-200"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-950">Document set</h2>
                <p className="mt-1 text-sm text-slate-500">Paste extracted text for now. DeepSeek-OCR can populate this same contract later.</p>
              </div>
              <button
                onClick={() => setDocuments((current) => [...current, { type: "", name: "", text: "", expires_at: "" }])}
                className="btn-press flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
              >
                <PiUploadSimpleFill className="h-4 w-4" />
                Add
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {documents.map((document, index) => (
                <div key={index} className="grid gap-3 p-6 md:grid-cols-[1fr_1fr_150px_auto]">
                  <input
                    value={document.type}
                    onChange={(event) => updateDocument(index, "type", event.target.value)}
                    placeholder="Document type"
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-200"
                  />
                  <input
                    value={document.name}
                    onChange={(event) => updateDocument(index, "name", event.target.value)}
                    placeholder="File name"
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-200"
                  />
                  <input
                    value={document.expires_at}
                    onChange={(event) => updateDocument(index, "expires_at", event.target.value)}
                    placeholder="YYYY-MM-DD"
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-200"
                  />
                  <button
                    onClick={() => setDocuments((current) => current.filter((_, docIndex) => docIndex !== index))}
                    className="rounded-xl px-3 py-2 text-sm font-bold text-rose-500 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                  <textarea
                    value={document.text}
                    onChange={(event) => updateDocument(index, "text", event.target.value)}
                    placeholder="Extracted text or notes"
                    className="min-h-20 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-200 md:col-span-4"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-950">Risk screen</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {highRiskFacts.map(([key, label]) => (
                <label key={key} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50/40">
                  <input
                    type="checkbox"
                    checked={!!facts[key]}
                    onChange={(event) => setFacts((current) => ({ ...current, [key]: event.target.checked }))}
                    className="h-4 w-4 accent-violet-600"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          {analysis && (
            <section className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/70">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600">Analysis result</p>
                    <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">{analysis.pathway_label}</h2>
                    <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{analysis.legal_boundary}</p>
                    <p className="mt-2 text-xs font-semibold text-slate-400">{analysis.ocr.note}</p>
                  </div>
                  <button
                    onClick={() => window.print()}
                    className="btn-press flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                  >
                    <PiFileTextFill className="h-4 w-4" />
                    Export / Print
                  </button>
                </div>
                <div className="mt-6 grid gap-4 md:grid-cols-4">
                  <ScoreCard label="Completeness" value={analysis.scores.completeness} />
                  <ScoreCard label="Consistency" value={analysis.scores.consistency} />
                  <ScoreCard label="Deadline risk" value={analysis.scores.deadline_risk} inverse />
                  <ScoreCard label="Review need" value={analysis.scores.human_review_need} inverse />
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
                <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-200 px-6 py-5">
                    <h2 className="text-lg font-bold text-slate-950">Source-backed checklist</h2>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {analysis.checklist.map((item) => (
                      <article key={item.id} className="p-6">
                        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              {item.status === "present" ? (
                                <PiCheckCircleFill className="h-5 w-5 text-emerald-500" />
                              ) : item.status === "warning" ? (
                                <PiWarningCircleFill className="h-5 w-5 text-amber-500" />
                              ) : (
                                <PiSealWarningFill className="h-5 w-5 text-rose-500" />
                              )}
                              <h3 className="font-bold text-slate-950">{item.title}</h3>
                            </div>
                            <p className="mt-2 text-sm leading-6 text-slate-500">{item.explanation}</p>
                            <p className="mt-2 text-sm font-semibold text-slate-700">{item.next_action}</p>
                            {item.matched_document && <p className="mt-2 text-xs font-bold text-emerald-600">Matched: {item.matched_document}</p>}
                          </div>
                          <div className="flex shrink-0 flex-wrap gap-2">
                            <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.1em] ${statusStyle(item.status)}`}>
                              {item.status.replace("_", " ")}
                            </span>
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.1em] text-slate-500">{item.owner}</span>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {item.sources.map((source) => (
                            <a key={`${item.id}-${source.url}`} href={source.url} target="_blank" rel="noreferrer" className="text-xs font-bold text-violet-600 underline">
                              {source.label} · reviewed {source.last_reviewed}
                            </a>
                          ))}
                        </div>
                      </article>
                    ))}
                  </div>
                </div>

                <aside className="space-y-5">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="font-bold text-slate-950">Next actions</h2>
                    <ol className="mt-4 space-y-3">
                      {analysis.next_actions.map((action, index) => (
                        <li key={action} className="flex gap-3 text-sm leading-6 text-slate-600">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-600">{index + 1}</span>
                          <span>{action}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-2">
                      <PiSparkleFill className="h-4 w-4 text-violet-500" />
                      <h2 className="font-bold text-slate-950">Coach boundary</h2>
                    </div>
                    <p className="mt-3 text-sm leading-6 text-slate-600">{analysis.coach_response}</p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="font-bold text-slate-950">Risk flags</h2>
                    <div className="mt-4 space-y-3">
                      {analysis.risk_flags.length === 0 ? (
                        <p className="text-sm leading-6 text-slate-500">No high-priority risk flags in this readiness scan.</p>
                      ) : (
                        analysis.risk_flags.map((risk) => (
                          <div key={risk.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <div className="flex items-center justify-between gap-3">
                              <h3 className="text-sm font-bold text-slate-950">{risk.title}</h3>
                              <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold uppercase text-rose-600">{risk.severity}</span>
                            </div>
                            <p className="mt-2 text-sm leading-6 text-slate-500">{risk.explanation}</p>
                            <p className="mt-2 text-sm font-semibold text-slate-700">{risk.next_action}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </aside>
              </div>
            </section>
          )}
        </section>
      </section>
    </main>
  );
}
