
"use client";

import { useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleHelp,
  ClipboardCheck,
  FileText,
  FolderKanban,
  Lightbulb,
  LoaderCircle,
  MessageSquareText,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";

import { analyzeClientRequest, ApiError } from "@/lib/api";
import type {
  AnalysisResponse,
  ReviewStatus,
} from "@/types/analysis";

const SAMPLE_REQUEST = `We need an e-commerce website where customers can browse products and view product details. Users should be able to search for products and add items to a shopping cart. The website should work well on mobile and desktop devices. Customers should be able to create accounts and log in. Payment integration may be required in a later phase. We have not decided which payment provider to use yet. An admin should be able to manage products and inventory.`;

function makeBriefText(result: AnalysisResponse): string {
  const section = (heading: string, items: string[]) =>
    `${heading}\n${items.length ? items.map((item) => `- ${item}`).join("\n") : "- None identified"}\n`;

  return [
    "PROJECT BRIEF",
    "",
    "OVERVIEW",
    result.project_brief.overview,
    "",
    section("CONFIRMED REQUIREMENTS", result.project_brief.confirmed_requirements),
    section("UNCLEAR OR MISSING ITEMS", result.project_brief.unclear_or_missing_items),
    section("POTENTIAL ASSUMPTIONS — AWAITING REVIEW", result.project_brief.potential_assumptions),
    section("FUTURE POSSIBILITIES — CURRENT-PHASE STATUS UNRESOLVED", result.project_brief.future_possibilities),
    section("OPEN QUESTIONS", result.project_brief.open_questions),
    section("SCOPE BOUNDARIES", result.project_brief.scope_boundaries),
  ].join("\n");
}

function classificationStyle(classification: string) {
  switch (classification) {
    case "confirmed":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "unclear":
      return "bg-amber-50 text-amber-700 border-amber-200";
    default:
      return "bg-rose-50 text-rose-700 border-rose-200";
  }
}

function priorityStyle(priority: string) {
  switch (priority) {
    case "high":
      return "bg-rose-50 text-rose-700";
    case "medium":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

export default function Home() {
  const [clientRequest, setClientRequest] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [briefText, setBriefText] = useState("");
  const [reviewStatuses, setReviewStatuses] = useState<Record<string, ReviewStatus>>({});
  const [assumptionStatuses, setAssumptionStatuses] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  const confirmedCount =
    analysis?.requirements.filter((item) => item.classification === "confirmed").length ?? 0;

  const unclearCount =
    analysis?.requirements.filter((item) => item.classification === "unclear").length ?? 0;

  const missingCount =
    analysis?.requirements.filter((item) => item.classification === "missing").length ?? 0;

  async function handleAnalyze() {
    if (clientRequest.trim().length < 30) {
      setError("Please enter a client request containing at least 30 characters.");
      return;
    }

    setLoading(true);
    setError("");
    setAnalysis(null);
    setBriefText("");
    setReviewStatuses({});
    setAssumptionStatuses({});

    try {
      const result = await analyzeClientRequest(clientRequest.trim());

      setAnalysis(result);
      setBriefText(makeBriefText(result));
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Something went wrong while analysing the request. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  function updateReview(id: string, current: ReviewStatus) {
    const next: ReviewStatus =
      current === "not_reviewed" ? "reviewed" : "not_reviewed";

    setReviewStatuses((previous) => ({
      ...previous,
      [id]: next,
    }));
  }

  function updateAssumption(id: string, status: string) {
    setAssumptionStatuses((previous) => ({
      ...previous,
      [id]: status,
    }));
  }

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(briefText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy the brief. Please select and copy its text manually.");
    }
  }

  function resetWorkspace() {
    setAnalysis(null);
    setClientRequest("");
    setError("");
    setBriefText("");
    setReviewStatuses({});
    setAssumptionStatuses({});
  }

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-[#172b4d]">
      <div className="flex min-h-screen">
        <aside className="hidden w-[248px] shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
          <div className="flex h-[76px] items-center gap-3 border-b border-slate-100 px-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#172b4d] text-white">
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight">BriefReady</div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Project clarity
              </div>
            </div>
          </div>

          <div className="px-4 py-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Workspace
            </p>

            <a
              href="#workspace"
              className="flex items-center gap-3 rounded-xl bg-[#eaf5f3] px-3 py-3 text-sm font-semibold text-[#147d69]"
            >
              <FolderKanban size={18} />
              Requirement analysis
            </a>

            <a
              href="#evidence"
              className="mt-2 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-600 transition hover:bg-slate-50"
            >
              <ClipboardCheck size={18} />
              Evidence trail
            </a>

            <a
              href="#questions"
              className="mt-2 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-600 transition hover:bg-slate-50"
            >
              <MessageSquareText size={18} />
              Clarification questions
            </a>

            <a
              href="#brief"
              className="mt-2 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-600 transition hover:bg-slate-50"
            >
              <FileText size={18} />
              Project brief
            </a>
          </div>

          <div className="mt-auto border-t border-slate-100 p-5">
            <div className="rounded-xl bg-[#f6f8fb] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#172b4d]">
                <ShieldCheck size={15} className="text-[#16a085]" />
                Evidence-first workflow
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                AI extracts. The backend checks evidence. A human decides.
              </p>
            </div>
            <p className="mt-4 text-center text-[10px] text-slate-400">
              BriefReady · Round 2 MVP
            </p>
          </div>
        </aside>

        <main id="workspace" className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur sm:px-8">
            <div>
              <div className="text-sm font-bold text-[#172b4d]">
                Requirement analysis
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                Turn client requests into evidence-backed project clarity
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600">
              <span className="h-2 w-2 rounded-full bg-[#16a085]" />
              MVP workspace
            </div>
          </header>

          <div className="mx-auto max-w-[1180px] px-5 py-8 sm:px-8 lg:px-10">
            <div className="mb-8">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#16a085]">
                <Sparkles size={15} />
                EVIDENCE-FIRST PROJECT DISCOVERY
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-[#172b4d] sm:text-3xl">
                Bring clarity to every project.
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Analyse a client request, trace requirements to their original
                evidence, identify assumptions and prepare a brief your team can review.
              </p>
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <FileText size={18} className="text-[#16a085]" />
                    Client request
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Paste the original client message. Preserve its wording.
                  </p>
                </div>

                <span className="hidden rounded-lg bg-slate-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:block">
                  Primary input
                </span>
              </div>

              <textarea
                value={clientRequest}
                onChange={(event) => setClientRequest(event.target.value)}
                placeholder="Paste the client's original project request here..."
                rows={8}
                maxLength={20000}
                disabled={loading}
                className="w-full resize-y rounded-xl border border-slate-200 bg-[#fbfcfe] p-4 text-sm leading-7 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#16a085] focus:ring-4 focus:ring-[#16a085]/10 disabled:opacity-60"
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-slate-400">
                  {clientRequest.length.toLocaleString()} / 20,000 characters · Minimum 30
                </span>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setClientRequest(SAMPLE_REQUEST);
                    setError("");
                  }}
                  className="text-xs font-semibold text-[#147d69] hover:underline disabled:opacity-50"
                >
                  Use sample request
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
                >
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={loading || clientRequest.trim().length < 30}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#172b4d] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#223b60] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Analysing request...
                    </>
                  ) : (
                    <>
                      <Sparkles size={17} />
                      Analyse requirements
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>

                {analysis && (
                  <button
                    type="button"
                    onClick={resetWorkspace}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    <RotateCcw size={15} />
                    New analysis
                  </button>
                )}
              </div>
            </section>

            {!analysis && !loading && (
              <div className="mt-7 grid gap-4 sm:grid-cols-3">
                {[
                  {
                    icon: Target,
                    title: "Evidence trail",
                    description: "Trace extracted requirements to the original client wording.",
                  },
                  {
                    icon: CircleHelp,
                    title: "Uncertainty ledger",
                    description: "Separate confirmed details, unclear items and assumptions.",
                  },
                  {
                    icon: FileText,
                    title: "Editable project brief",
                    description: "Prepare a structured brief for human review and refinement.",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#eaf5f3] text-[#147d69]">
                      <item.icon size={19} />
                    </div>
                    <h3 className="text-sm font-bold">{item.title}</h3>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {loading && (
              <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <LoaderCircle size={30} className="mx-auto animate-spin text-[#16a085]" />
                <h2 className="mt-4 text-base font-bold">Analysing your project request</h2>
                <p className="mt-2 text-sm text-slate-500">
                  Extracting requirements and checking their supporting evidence.
                </p>
                <p className="mt-3 text-xs text-slate-400">
                  Please keep this page open.
                </p>
              </div>
            )}

            {analysis && (
              <div className="mt-9 space-y-8">
                <section>
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-bold">Analysis overview</h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Findings extracted from the submitted client request.
                      </p>
                    </div>
                    <span className="text-[10px] font-medium text-slate-400">
                      Schema {analysis.schema_version}
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    {[
                      {
                        label: "Confirmed",
                        count: confirmedCount,
                        color: "text-emerald-700",
                        background: "bg-emerald-50",
                        icon: CheckCircle2,
                      },
                      {
                        label: "Unclear",
                        count: unclearCount,
                        color: "text-amber-700",
                        background: "bg-amber-50",
                        icon: CircleHelp,
                      },
                      {
                        label: "Missing",
                        count: missingCount,
                        color: "text-rose-700",
                        background: "bg-rose-50",
                        icon: AlertCircle,
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl border border-slate-200 bg-white p-5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500">
                            {item.label}
                          </span>
                          <span className={`rounded-lg p-2 ${item.background} ${item.color}`}>
                            <item.icon size={17} />
                          </span>
                        </div>
                        <div className={`mt-3 text-3xl font-bold ${item.color}`}>
                          {item.count}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">
                          Requirements
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section id="evidence" className="scroll-mt-24">
                  <div className="mb-4">
                    <div className="flex items-center gap-2">
                      <ClipboardCheck size={19} className="text-[#16a085]" />
                      <h2 className="text-lg font-bold">Requirement evidence trail</h2>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Each finding is linked to a quotation from the original request.
                    </p>
                  </div>

                  {analysis.requirements.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                      No individual requirements were identified.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {analysis.requirements.map((requirement) => {
                        const reviewStatus =
                          reviewStatuses[requirement.id] ?? requirement.review_status;

                        return (
                          <article
                            key={requirement.id}
                            className="rounded-xl border border-slate-200 bg-white p-5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="flex min-w-0 items-start gap-3">
                                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[10px] font-bold text-slate-500">
                                  {requirement.id}
                                </span>
                                <div>
                                  <h3 className="text-sm font-bold">
                                    {requirement.title}
                                  </h3>
                                  <p className="mt-1 text-xs leading-5 text-slate-500">
                                    {requirement.description}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`shrink-0 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${classificationStyle(requirement.classification)}`}
                              >
                                {requirement.classification}
                              </span>
                            </div>

                            <div className="mt-4 rounded-lg bg-[#f7f9fc] p-4">
                              <div className="mb-2 flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Original evidence
                                </span>

                                <span
                                  className={`flex items-center gap-1 text-[10px] font-semibold ${requirement.evidence.quote_status === "found"
                                      ? "text-emerald-700"
                                      : requirement.evidence.quote_status === "not_found"
                                        ? "text-rose-700"
                                        : "text-slate-500"
                                    }`}
                                >
                                  {requirement.evidence.quote_status === "found" ? (
                                    <CheckCircle2 size={12} />
                                  ) : (
                                    <AlertCircle size={12} />
                                  )}
                                  {requirement.evidence.quote_status.replaceAll("_", " ")}
                                </span>
                              </div>

                              {requirement.evidence.quote ? (
                                <blockquote className="border-l-2 border-[#16a085] pl-3 text-xs italic leading-6 text-slate-600">
                                  “{requirement.evidence.quote}”
                                </blockquote>
                              ) : (
                                <p className="text-xs text-slate-500">
                                  No supporting quotation supplied.
                                </p>
                              )}

                              <p className="mt-3 text-[11px] leading-5 text-slate-500">
                                {requirement.evidence.quote_status === "found" ? (
                                  <>
                                    This quotation appears in the original request. Its relevance
                                    to the requirement still requires human review.
                                  </>
                                ) : requirement.evidence.quote_status === "not_found" ? (
                                  <>
                                    The supplied quotation could not be found in the original
                                    request. This requirement needs human review.
                                  </>
                                ) : (
                                  <>
                                    No supporting quotation was supplied. This requirement needs
                                    human review before it can be treated as confirmed.
                                  </>
                                )}
                              </p>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                              <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                                {reviewStatus === "reviewed" ? (
                                  <CheckCircle2 size={14} className="text-emerald-600" />
                                ) : (
                                  <Activity size={14} />
                                )}
                                Human review: {reviewStatus.replaceAll("_", " ")}
                              </span>

                              <button
                                type="button"
                                onClick={() => updateReview(requirement.id, reviewStatus)}
                                className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 transition hover:border-[#16a085] hover:text-[#147d69]"
                              >
                                {reviewStatus === "reviewed"
                                  ? "Mark not reviewed"
                                  : "Mark reviewed"}
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  <p className="mt-3 text-[11px] leading-5 text-slate-400">
                    Evidence validation checks whether the quotation exists in the
                    original request. It does not establish that the quotation
                    semantically proves the requirement.
                  </p>
                </section>

                <section id="assumptions" className="scroll-mt-24">
                  <div className="mb-4 flex items-center gap-2">
                    <Lightbulb size={19} className="text-amber-600" />
                    <h2 className="text-lg font-bold">Potential assumptions</h2>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-white p-5">
                    <p className="mb-4 text-xs leading-5 text-slate-500">
                      These are possible interpretations, not confirmed client
                      requirements. Review and decide separately.
                    </p>

                    {analysis.potential_assumptions.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No potential assumptions identified.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {analysis.potential_assumptions.map((assumption) => {
                          const status =
                            assumptionStatuses[assumption.id] ?? assumption.status;

                          return (
                            <div
                              key={assumption.id}
                              className="border-t border-slate-100 pt-4 first:border-0 first:pt-0"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <h3 className="text-sm font-bold">{assumption.title}</h3>
                                <span className="rounded-full bg-amber-50 px-3 py-1 text-[10px] font-semibold text-amber-700">
                                  {status.replaceAll("_", " ")}
                                </span>
                              </div>

                              <p className="mt-2 text-xs leading-5 text-slate-600">
                                {assumption.description}
                              </p>

                              <p className="mt-2 text-xs leading-5 text-slate-500">
                                <strong>Why it may be an assumption:</strong>{" "}
                                {assumption.rationale}
                              </p>

                              <div className="mt-3 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => updateAssumption(assumption.id, "approved")}
                                  className="rounded-lg border border-emerald-200 px-3 py-2 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
                                >
                                  <Check size={12} className="mr-1 inline" />
                                  Approve assumption
                                </button>

                                <button
                                  type="button"
                                  onClick={() => updateAssumption(assumption.id, "rejected")}
                                  className="rounded-lg border border-rose-200 px-3 py-2 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                                >
                                  <XCircle size={12} className="mr-1 inline" />
                                  Reject assumption
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>

                <section id="possibilities" className="scroll-mt-24">
                  <div className="mb-4 flex items-center gap-2">
                    <Sparkles size={19} className="text-slate-500" />
                    <h2 className="text-lg font-bold">Future possibilities</h2>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="mb-4 text-xs text-slate-500">
                      Potential later-phase ideas. These are not automatically part
                      of the current project scope.
                    </p>

                    {analysis.future_possibilities.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No future possibilities identified.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {analysis.future_possibilities.map((possibility) => (
                          <div
                            key={possibility.id}
                            className="rounded-lg bg-slate-50 p-4"
                          >
                            <h3 className="text-sm font-semibold">
                              {possibility.title}
                            </h3>
                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              {possibility.description}
                            </p>
                            {possibility.evidence.quote && (
                              <p className="mt-2 border-l-2 border-slate-300 pl-3 text-xs italic text-slate-500">
                                “{possibility.evidence.quote}”
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                <section id="questions" className="scroll-mt-24">
                  <div className="mb-4 flex items-center gap-2">
                    <MessageSquareText size={19} className="text-[#16a085]" />
                    <h2 className="text-lg font-bold">Priority clarification questions</h2>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    {analysis.clarification_questions.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No clarification questions identified.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {analysis.clarification_questions.map((question, index) => (
                          <div
                            key={question.id}
                            className="flex gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                              {index + 1}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${priorityStyle(question.priority)}`}
                                >
                                  {question.priority} priority
                                </span>
                              </div>

                              <h3 className="mt-2 text-sm font-semibold leading-6">
                                {question.question}
                              </h3>

                              <p className="mt-2 text-xs leading-5 text-slate-500">
                                <strong>Why it matters:</strong> {question.rationale}
                              </p>

                              {question.related_requirement_ids.length > 0 && (
                                <p className="mt-2 text-[10px] text-slate-400">
                                  Related requirements:{" "}
                                  {question.related_requirement_ids.join(", ")}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                <section id="brief" className="scroll-mt-24 pb-10">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <FileText size={19} className="text-[#16a085]" />
                        <h2 className="text-lg font-bold">Editable project brief</h2>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Review and edit this draft before sharing it with your team.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={copyBrief}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#172b4d] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#223b60]"
                    >
                      {copied ? <Check size={14} /> : <FileText size={14} />}
                      {copied ? "Copied" : "Copy brief"}
                    </button>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Draft · Human editable
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {briefText.length.toLocaleString()} characters
                      </span>
                    </div>

                    <textarea
                      value={briefText}
                      onChange={(event) => setBriefText(event.target.value)}
                      rows={20}
                      className="w-full resize-y rounded-lg border border-slate-200 bg-[#fbfcfe] p-4 font-mono text-xs leading-6 text-slate-700 outline-none focus:border-[#16a085] focus:ring-4 focus:ring-[#16a085]/10"
                      aria-label="Editable project brief"
                    />

                    <p className="mt-3 text-[11px] leading-5 text-slate-400">
                      Your edits and review decisions are held in this browser
                      session only. Refreshing the page may clear them. Human
                      review does not mean client approval.
                    </p>
                  </div>
                </section>

                <section className="rounded-xl border border-[#d5e9e4] bg-[#edf7f4] p-5">
                  <div className="flex items-start gap-3">
                    <ShieldCheck size={20} className="mt-0.5 shrink-0 text-[#147d69]" />
                    <div>
                      <h3 className="text-sm font-bold text-[#175c50]">
                        Human judgement remains essential
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-[#47776e]">
                        Automated extraction and quotation checks support review.
                        They do not guarantee that an interpretation is correct
                        or that the client has approved the resulting scope.
                      </p>
                    </div>
                  </div>
                </section>

                <div className="border-t border-slate-200 pt-4 text-center text-[10px] text-slate-400">
                  Model: {analysis.analysis_metadata.model} · Evidence check:{" "}
                  {analysis.analysis_metadata.evidence_validation}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
