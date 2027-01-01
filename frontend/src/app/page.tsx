"use client";

import { useEffect, useRef, useState } from "react";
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
  AssumptionStatus,
  Evidence,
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
      return "bg-amber-50 text-amber-800 border-amber-200";
    default:
      return "bg-rose-50 text-rose-700 border-rose-200";
  }
}

function priorityStyle(priority: string) {
  switch (priority) {
    case "high":
      return "bg-rose-50 text-rose-700";
    case "medium":
      return "bg-amber-50 text-amber-800";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

function evidenceStatusLabel(status: Evidence["quote_status"]) {
  return status.replaceAll("_", " ");
}

function evidenceStatusStyle(status: Evidence["quote_status"]) {
  switch (status) {
    case "found":
      return "text-emerald-700";
    case "not_found":
      return "text-rose-700";
    default:
      return "text-slate-600";
  }
}

function evidenceHelpText(
  status: Evidence["quote_status"],
  itemType: "requirement" | "assumption" | "possibility",
) {
  if (status === "found") {
    return itemType === "requirement"
      ? "This quotation appears in the original request. Quote presence alone does not prove semantic correctness; its relevance still requires human review."
      : "This quotation appears in the original request. Quote presence alone does not prove semantic correctness; human review is still required.";
  }

  if (status === "not_found") {
    return `The supplied quotation could not be found in the original request. This ${itemType === "possibility" ? "item" : itemType} needs human review.`;
  }

  return itemType === "requirement"
    ? "No supporting quotation was supplied. This requirement needs human review before it can be treated as confirmed."
    : "No supporting quotation was supplied. Human review is required.";
}

function EvidenceBlock({
  evidence,
  itemType,
  compact = false,
}: {
  evidence: Evidence;
  itemType: "requirement" | "assumption" | "possibility";
  compact?: boolean;
}) {
  const quoteBorderClass =
    evidence.quote_status === "found"
      ? "border-[#16a085]"
      : evidence.quote_status === "not_found"
        ? "border-rose-400"
        : "border-slate-300";

  return (
    <div
      className={`rounded-lg border border-slate-100 bg-[#f7f9fc] ${
        compact ? "mt-3 p-3" : "mt-4 p-4"
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
          Original evidence
        </span>

        <span
          className={`inline-flex items-center gap-1 text-[11px] font-semibold capitalize ${evidenceStatusStyle(evidence.quote_status)}`}
        >
          {evidence.quote_status === "found" ? (
            <CheckCircle2 size={13} aria-hidden="true" />
          ) : evidence.quote_status === "not_found" ? (
            <AlertCircle size={13} aria-hidden="true" />
          ) : (
            <CircleHelp size={13} aria-hidden="true" />
          )}
          {evidenceStatusLabel(evidence.quote_status)}
        </span>
      </div>

      {evidence.quote ? (
        <blockquote
          className={`break-words [overflow-wrap:anywhere] border-l-2 pl-3 text-xs italic leading-6 text-slate-700 ${quoteBorderClass}`}
        >
          “{evidence.quote}”
        </blockquote>
      ) : (
        <p className="text-xs text-slate-600">
          No supporting quotation supplied.
        </p>
      )}

      <p className="mt-2.5 text-[11px] leading-5 text-slate-600">
        {evidenceHelpText(evidence.quote_status, itemType)}
      </p>
    </div>
  );
}

const RESULT_NAV_ITEMS = [
  { href: "#evidence", label: "Evidence trail", icon: ClipboardCheck },
  { href: "#assumptions", label: "Potential assumptions", icon: Lightbulb },
  { href: "#possibilities", label: "Future possibilities", icon: Sparkles },
  { href: "#questions", label: "Clarification questions", icon: MessageSquareText },
  { href: "#brief", label: "Project brief", icon: FileText },
] as const;

export default function Home() {
  const [clientRequest, setClientRequest] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [statusNotice, setStatusNotice] = useState("");
  const [briefText, setBriefText] = useState("");
  const [reviewStatuses, setReviewStatuses] = useState<Record<string, ReviewStatus>>({});
  const [assumptionStatuses, setAssumptionStatuses] = useState<Record<string, AssumptionStatus>>({});
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  const abortControllerRef = useRef<AbortController | null>(null);
  const cancelledByUserRef = useRef(false);
  const copyTimeoutRef = useRef<number | null>(null);

  function clearCopyTimeout() {
    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }
  }

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = null;
      }

      if (abortControllerRef.current) {
        cancelledByUserRef.current = true;
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, []);

  const trimmedLength = clientRequest.trim().length;
  const isWhitespaceOnly =
    clientRequest.length > 0 && trimmedLength === 0;
  const needsMoreChars =
    clientRequest.length > 0 && trimmedLength < 30;

  const confirmedCount =
    analysis?.requirements.filter((item) => item.classification === "confirmed").length ?? 0;

  const unclearCount =
    analysis?.requirements.filter((item) => item.classification === "unclear").length ?? 0;

  const missingCount =
    analysis?.requirements.filter((item) => item.classification === "missing").length ?? 0;

  const reviewedCount =
    analysis?.requirements.filter((item) => {
      const status = reviewStatuses[item.id] ?? item.review_status;
      return status === "reviewed" || status === "resolved";
    }).length ?? 0;

  async function handleAnalyze() {
    if (trimmedLength < 30) {
      setError(
        isWhitespaceOnly
          ? "Please enter a client request containing at least 30 non-whitespace characters."
          : "Please enter a client request containing at least 30 characters.",
      );
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    cancelledByUserRef.current = false;

    clearCopyTimeout();
    setLoading(true);
    setError("");
    setStatusNotice("");
    setCopyError("");
    setCopied(false);
    setAnalysis(null);
    setBriefText("");
    setReviewStatuses({});
    setAssumptionStatuses({});

    try {
      const result = await analyzeClientRequest(
        clientRequest.trim(),
        controller.signal,
      );

      if (abortControllerRef.current === controller) {
        setAnalysis(result);
        setBriefText(makeBriefText(result));
      }
    } catch (err) {
      if (abortControllerRef.current !== controller) return;

      if (
        cancelledByUserRef.current ||
        (err instanceof Error && err.name === "AbortError")
      ) {
        setStatusNotice(
          "Analysis cancelled. Your client request is still ready to edit or resubmit.",
        );
        return;
      }

      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Something went wrong while analysing the request. Please try again.");
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        cancelledByUserRef.current = false;
        setLoading(false);
      }
    }
  }

  function handleCancelAnalysis() {
    if (!abortControllerRef.current) {
      return;
    }

    cancelledByUserRef.current = true;
    abortControllerRef.current.abort();
  }

  function updateReview(id: string, current: ReviewStatus) {
    const next: ReviewStatus =
      current === "not_reviewed" ? "reviewed" : "not_reviewed";

    setReviewStatuses((previous) => ({
      ...previous,
      [id]: next,
    }));
  }

  function updateAssumption(id: string, target: AssumptionStatus) {
    setAssumptionStatuses((previous) => ({
      ...previous,
      [id]: target,
    }));
  }

  function toggleAssumption(
    id: string,
    current: AssumptionStatus,
    target: "approved" | "rejected",
  ) {
    const next: AssumptionStatus =
      current === target ? "awaiting_review" : target;

    updateAssumption(id, next);
  }

  async function copyBrief() {
    setCopyError("");
    clearCopyTimeout();

    try {
      await navigator.clipboard.writeText(briefText);
      setCopied(true);
      copyTimeoutRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimeoutRef.current = null;
      }, 2000);
    } catch {
      setCopied(false);
      setCopyError(
        "Unable to copy the brief. Please select and copy its text manually.",
      );
    }
  }

  function resetWorkspace() {
    if (abortControllerRef.current) {
      cancelledByUserRef.current = true;
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    clearCopyTimeout();
    setLoading(false);
    setAnalysis(null);
    setClientRequest("");
    setError("");
    setStatusNotice("");
    setBriefText("");
    setReviewStatuses({});
    setAssumptionStatuses({});
    setCopied(false);
    setCopyError("");
  }

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-[#172b4d]">
      <div className="flex min-h-screen">
        <aside className="hidden w-[248px] shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
          <div className="flex h-[76px] items-center gap-3 border-b border-slate-100 px-6">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#172b4d] text-white">
              <ShieldCheck size={22} aria-hidden="true" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight">BriefReady</div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Project clarity
              </div>
            </div>
          </div>

          <nav aria-label="Workspace sections" className="px-4 py-7">
            <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
              Workspace
            </p>

            <a
              href="#workspace"
              className="flex items-center gap-3 rounded-xl bg-[#eaf5f3] px-3 py-3 text-sm font-semibold text-[#147d69]"
            >
              <FolderKanban size={18} aria-hidden="true" />
              Requirement analysis
            </a>

            {analysis ? (
              <div className="mt-2 space-y-1">
                {RESULT_NAV_ITEMS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-[#172b4d]"
                  >
                    <item.icon size={17} aria-hidden="true" />
                    {item.label}
                  </a>
                ))}
              </div>
            ) : (
              <p className="mt-4 px-3 text-xs leading-5 text-slate-500">
                Section links appear after you run an analysis.
              </p>
            )}
          </nav>

          <div className="mt-auto border-t border-slate-100 p-5">
            <div className="rounded-xl bg-[#f6f8fb] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#172b4d]">
                <ShieldCheck size={15} className="text-[#16a085]" aria-hidden="true" />
                Evidence-first workflow
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-600">
                AI extracts. The backend checks evidence. A human decides.
              </p>
            </div>
            <p className="mt-4 text-center text-[11px] text-slate-500">
              BriefReady · Round 2 MVP
            </p>
          </div>
        </aside>

        <main id="workspace" className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex min-h-[76px] items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-5 py-3 backdrop-blur sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#172b4d] text-white lg:hidden">
                <ShieldCheck size={19} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#172b4d] lg:hidden">
                    BriefReady
                  </span>
                  <span className="text-slate-300 lg:hidden" aria-hidden="true">
                    ·
                  </span>
                  <span className="truncate text-sm font-bold text-[#172b4d]">
                    Requirement analysis
                  </span>
                </div>
                <div className="mt-0.5 truncate text-xs text-slate-500">
                  Turn client requests into evidence-backed project clarity
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
              <span className="h-2 w-2 rounded-full bg-[#16a085]" aria-hidden="true" />
              MVP workspace
            </div>
          </header>

          {analysis && (
            <nav
              aria-label="Result sections"
              className="sticky top-[76px] z-10 border-b border-slate-200 bg-white/95 px-5 py-2 backdrop-blur lg:hidden sm:px-8"
            >
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                {RESULT_NAV_ITEMS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#16a085] hover:text-[#147d69]"
                  >
                    <item.icon size={13} aria-hidden="true" />
                    {item.label}
                  </a>
                ))}
              </div>
            </nav>
          )}

          <div className="mx-auto max-w-[1180px] px-5 py-8 sm:px-8 lg:px-10">
            <div className="mb-8">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#147d69]">
                <Sparkles size={15} aria-hidden="true" />
                EVIDENCE-FIRST PROJECT DISCOVERY
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-[#172b4d] sm:text-3xl">
                Bring clarity to every project.
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Analyse a client request, trace requirements to their original
                evidence, identify assumptions and prepare a brief your team can review.
              </p>
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <label
                    htmlFor="client-request"
                    className="flex items-center gap-2 text-sm font-bold text-[#172b4d]"
                  >
                    <FileText size={18} className="text-[#16a085]" aria-hidden="true" />
                    Client request
                  </label>
                  <p className="mt-1 text-xs text-slate-600">
                    Paste the original client message. Preserve its wording.
                  </p>
                </div>

                <span className="hidden rounded-lg bg-slate-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600 sm:block">
                  Primary input
                </span>
              </div>

              <textarea
                id="client-request"
                aria-describedby="client-request-help"
                aria-invalid={needsMoreChars && clientRequest.length >= 30 ? true : undefined}
                value={clientRequest}
                onChange={(event) => {
                  setClientRequest(event.target.value);
                  if (statusNotice) {
                    setStatusNotice("");
                  }
                }}
                placeholder="Paste the client's original project request here..."
                rows={8}
                maxLength={20000}
                disabled={loading}
                className="w-full resize-y rounded-xl border border-slate-200 bg-[#fbfcfe] p-4 text-sm leading-7 text-slate-700 outline-none transition placeholder:text-slate-500 focus:border-[#16a085] focus:ring-4 focus:ring-[#16a085]/10 disabled:opacity-60"
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <div id="client-request-help" className="text-xs text-slate-600">
                  <span>
                    {clientRequest.length.toLocaleString()} / 20,000 characters · Minimum 30
                  </span>
                  {needsMoreChars && (
                    <span className="ml-2 text-amber-800">
                      {isWhitespaceOnly
                        ? "(whitespace only — enter at least 30 non-whitespace characters)"
                        : `(${30 - trimmedLength} more non-whitespace ${
                            30 - trimmedLength === 1 ? "character" : "characters"
                          } needed)`}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setClientRequest(SAMPLE_REQUEST);
                    setError("");
                    setStatusNotice("");
                  }}
                  className="text-xs font-semibold text-[#147d69] hover:underline disabled:opacity-50"
                >
                  Use sample request
                </button>
              </div>

              {statusNotice && !error && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-4 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700"
                >
                  <AlertCircle size={18} className="mt-0.5 shrink-0 text-slate-500" aria-hidden="true" />
                  <span>{statusNotice}</span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
                >
                  <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={loading || trimmedLength < 30}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#172b4d] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#223b60] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <LoaderCircle
                        size={17}
                        className="animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                      Analysing request...
                    </>
                  ) : (
                    <>
                      <Sparkles size={17} aria-hidden="true" />
                      Analyse requirements
                      <ArrowRight size={16} aria-hidden="true" />
                    </>
                  )}
                </button>

                {analysis && (
                  <button
                    type="button"
                    onClick={resetWorkspace}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <RotateCcw size={15} aria-hidden="true" />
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
                      <item.icon size={19} aria-hidden="true" />
                    </div>
                    <h3 className="text-sm font-bold">{item.title}</h3>
                    <p className="mt-2 text-xs leading-5 text-slate-600">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {loading && (
              <div
                role="status"
                aria-live="polite"
                className="mt-7 rounded-2xl border border-slate-200 bg-white p-8 text-center sm:p-10"
              >
                <LoaderCircle
                  size={30}
                  className="mx-auto animate-spin text-[#16a085] motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <h2 className="mt-4 text-base font-bold text-[#172b4d]">
                  Analysing your project request
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Extracting requirements and checking their supporting evidence.
                </p>
                <p className="mx-auto mt-3 max-w-md text-xs leading-5 text-slate-600">
                  If the free-tier backend is waking up from idle, the first request may take up to a minute. Please keep this page open.
                </p>

                <button
                  type="button"
                  onClick={handleCancelAnalysis}
                  className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <XCircle size={15} aria-hidden="true" />
                  Cancel analysis
                </button>
              </div>
            )}

            {analysis && (
              <div className="mt-9 space-y-8">
                <section>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold">Analysis overview</h2>
                      <p className="mt-1 text-xs text-slate-600">
                        Findings extracted from the submitted client request.
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-500">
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
                        color: "text-amber-800",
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
                          <span className="text-xs font-semibold text-slate-600">
                            {item.label}
                          </span>
                          <span className={`rounded-lg p-2 ${item.background} ${item.color}`}>
                            <item.icon size={17} aria-hidden="true" />
                          </span>
                        </div>
                        <div className={`mt-3 text-3xl font-bold ${item.color}`}>
                          {item.count}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Requirements
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      {
                        label: "Review progress",
                        value: `${reviewedCount} / ${analysis.requirements.length} reviewed`,
                      },
                      {
                        label: "Potential assumptions",
                        value: `${analysis.potential_assumptions.length}`,
                      },
                      {
                        label: "Future possibilities",
                        value: `${analysis.future_possibilities.length}`,
                      },
                      {
                        label: "Clarification questions",
                        value: `${analysis.clarification_questions.length}`,
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-3"
                      >
                        <div className="text-[11px] font-medium text-slate-600">
                          {item.label}
                        </div>
                        <div className="mt-1 text-sm font-bold text-[#172b4d]">
                          {item.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section id="evidence" className="scroll-mt-32 lg:scroll-mt-24">
                  <div className="mb-4">
                    <div className="flex items-center gap-2">
                      <ClipboardCheck size={19} className="text-[#16a085]" aria-hidden="true" />
                      <h2 className="text-lg font-bold">Requirement evidence trail</h2>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Each finding is linked to a quotation from the original request.
                    </p>
                  </div>

                  {analysis.requirements.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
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
                              <div className="flex min-w-0 flex-1 items-start gap-3">
                                <span className="mt-0.5 inline-flex h-7 min-w-7 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-slate-100 px-2 text-[11px] font-bold text-slate-700">
                                  {requirement.id}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <h3 className="break-words text-sm font-bold text-[#172b4d]">
                                    {requirement.title}
                                  </h3>
                                  <p className="mt-1 break-words text-xs leading-5 text-slate-600">
                                    {requirement.description}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${classificationStyle(requirement.classification)}`}
                              >
                                {requirement.classification}
                              </span>
                            </div>

                            <EvidenceBlock
                              evidence={requirement.evidence}
                              itemType="requirement"
                            />

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                              <span className="flex items-center gap-1.5 text-xs text-slate-600">
                                {reviewStatus === "reviewed" ? (
                                  <CheckCircle2 size={14} className="text-emerald-600" aria-hidden="true" />
                                ) : (
                                  <Activity size={14} aria-hidden="true" />
                                )}
                                Human review: {reviewStatus.replaceAll("_", " ")}
                              </span>

                              <button
                                type="button"
                                aria-pressed={reviewStatus === "reviewed"}
                                onClick={() => updateReview(requirement.id, reviewStatus)}
                                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                                  reviewStatus === "reviewed"
                                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                    : "border-slate-200 text-slate-700 hover:border-[#16a085] hover:text-[#147d69]"
                                }`}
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

                  <p className="mt-3 text-xs leading-5 text-slate-600">
                    Evidence validation checks whether the quotation exists in the
                    original request. It does not establish that the quotation
                    semantically proves the requirement.
                  </p>
                </section>

                <section id="assumptions" className="scroll-mt-32 lg:scroll-mt-24">
                  <div className="mb-4 flex items-center gap-2">
                    <Lightbulb size={19} className="text-amber-700" aria-hidden="true" />
                    <h2 className="text-lg font-bold">Potential assumptions</h2>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-white p-5">
                    <p className="mb-4 text-xs leading-5 text-slate-600">
                      These are possible interpretations, not confirmed client
                      requirements. Approving or rejecting an assumption records
                      human review only—it does not mean client confirmation.
                    </p>

                    {analysis.potential_assumptions.length === 0 ? (
                      <p className="text-sm text-slate-600">
                        No potential assumptions identified.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {analysis.potential_assumptions.map((assumption) => {
                          const status =
                            assumptionStatuses[assumption.id] ?? assumption.status;

                          const statusBadgeClass =
                            status === "approved"
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                              : status === "rejected"
                                ? "border border-rose-200 bg-rose-50 text-rose-800"
                                : "border border-amber-200 bg-amber-50 text-amber-800";

                          return (
                            <div
                              key={assumption.id}
                              className="border-t border-slate-100 pt-4 first:border-0 first:pt-0"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <h3 className="break-words text-sm font-bold text-[#172b4d]">
                                  {assumption.title}
                                </h3>
                                <span
                                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${statusBadgeClass}`}
                                >
                                  {status.replaceAll("_", " ")}
                                </span>
                              </div>

                              <p className="mt-2 break-words text-xs leading-5 text-slate-700">
                                {assumption.description}
                              </p>

                              <p className="mt-2 break-words text-xs leading-5 text-slate-600">
                                <strong>Why it may be an assumption:</strong>{" "}
                                {assumption.rationale}
                              </p>

                              <EvidenceBlock
                                evidence={assumption.evidence}
                                itemType="assumption"
                                compact
                              />

                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  aria-pressed={status === "approved"}
                                  onClick={() =>
                                    toggleAssumption(assumption.id, status, "approved")
                                  }
                                  className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                                    status === "approved"
                                      ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                                      : "border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                                  }`}
                                >
                                  <Check size={13} aria-hidden="true" />
                                  Approve assumption
                                </button>

                                <button
                                  type="button"
                                  aria-pressed={status === "rejected"}
                                  onClick={() =>
                                    toggleAssumption(assumption.id, status, "rejected")
                                  }
                                  className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                                    status === "rejected"
                                      ? "border-rose-600 bg-rose-600 text-white hover:bg-rose-700"
                                      : "border-rose-200 text-rose-800 hover:bg-rose-50"
                                  }`}
                                >
                                  <XCircle size={13} aria-hidden="true" />
                                  Reject assumption
                                </button>

                                {status !== "awaiting_review" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateAssumption(assumption.id, "awaiting_review")
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                                  >
                                    <RotateCcw size={12} aria-hidden="true" />
                                    Reset review
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>

                <section id="possibilities" className="scroll-mt-32 lg:scroll-mt-24">
                  <div className="mb-4 flex items-center gap-2">
                    <Sparkles size={19} className="text-slate-600" aria-hidden="true" />
                    <h2 className="text-lg font-bold">Future possibilities</h2>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="mb-4 text-xs leading-5 text-slate-600">
                      Potential later-phase ideas. These are not automatically
                      included in or explicitly excluded from the current project
                      scope unless the client clearly states so.
                    </p>

                    {analysis.future_possibilities.length === 0 ? (
                      <p className="text-sm text-slate-600">
                        No future possibilities identified.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {analysis.future_possibilities.map((possibility) => (
                          <div
                            key={possibility.id}
                            className="rounded-lg border border-slate-200 bg-white p-4"
                          >
                            <h3 className="break-words text-sm font-semibold text-[#172b4d]">
                              {possibility.title}
                            </h3>
                            <p className="mt-1 break-words text-xs leading-5 text-slate-600">
                              {possibility.description}
                            </p>

                            <EvidenceBlock
                              evidence={possibility.evidence}
                              itemType="possibility"
                              compact
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                <section id="questions" className="scroll-mt-32 lg:scroll-mt-24">
                  <div className="mb-4 flex items-center gap-2">
                    <MessageSquareText size={19} className="text-[#16a085]" aria-hidden="true" />
                    <h2 className="text-lg font-bold">Priority clarification questions</h2>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    {analysis.clarification_questions.length === 0 ? (
                      <p className="text-sm text-slate-600">
                        No clarification questions identified.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {analysis.clarification_questions.map((question, index) => (
                          <div
                            key={question.id}
                            className="flex gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                              {index + 1}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${priorityStyle(question.priority)}`}
                                >
                                  {question.priority} priority
                                </span>
                              </div>

                              <h3 className="mt-2 break-words text-sm font-semibold leading-6 text-[#172b4d]">
                                {question.question}
                              </h3>

                              <p className="mt-2 break-words text-xs leading-5 text-slate-600">
                                <strong>Why it matters:</strong> {question.rationale}
                              </p>

                              {question.related_requirement_ids.length > 0 && (
                                <p className="mt-2 text-[11px] text-slate-500">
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

                <section id="brief" className="scroll-mt-32 lg:scroll-mt-24 pb-10">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <FileText size={19} className="text-[#16a085]" aria-hidden="true" />
                        <h2 className="text-lg font-bold">Editable project brief</h2>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Review and edit this draft before sharing it with your team.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={copyBrief}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#172b4d] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#223b60]"
                    >
                      {copied ? (
                        <Check size={14} aria-hidden="true" />
                      ) : (
                        <FileText size={14} aria-hidden="true" />
                      )}
                      {copied ? "Copied" : "Copy brief"}
                    </button>
                  </div>

                  <span className="sr-only" role="status" aria-live="polite">
                    {copied ? "Project brief copied to clipboard." : ""}
                  </span>

                  {copyError && (
                    <div
                      role="alert"
                      className="mb-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
                    >
                      <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{copyError}</span>
                    </div>
                  )}

                  <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Draft · Human editable
                      </span>
                      <span className="text-xs text-slate-500">
                        {briefText.length.toLocaleString()} characters
                      </span>
                    </div>

                    <textarea
                      value={briefText}
                      onChange={(event) => {
                        setBriefText(event.target.value);
                        if (copyError) {
                          setCopyError("");
                        }
                      }}
                      rows={14}
                      className="min-h-[280px] w-full resize-y rounded-lg border border-slate-200 bg-[#fbfcfe] p-4 font-mono text-xs leading-6 text-slate-700 outline-none focus:border-[#16a085] focus:ring-4 focus:ring-[#16a085]/10 sm:min-h-[420px]"
                      aria-label="Editable project brief"
                    />

                    <p className="mt-3 text-xs leading-5 text-slate-600">
                      Your edits and review decisions are held in this browser
                      session only. Refreshing the page may clear them. Human
                      review does not mean client approval.
                    </p>
                  </div>
                </section>

                <section className="rounded-xl border border-[#d5e9e4] bg-[#edf7f4] p-5">
                  <div className="flex items-start gap-3">
                    <ShieldCheck size={20} className="mt-0.5 shrink-0 text-[#147d69]" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-bold text-[#175c50]">
                        Human judgement remains essential
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-[#2f5f56]">
                        Automated extraction and quotation checks support review.
                        They do not guarantee that an interpretation is correct
                        or that the client has approved the resulting scope.
                      </p>
                    </div>
                  </div>
                </section>

                <div className="border-t border-slate-200 pt-4 text-center text-xs leading-5 text-slate-600">
                  Model: {analysis.analysis_metadata.model} · Evidence check:{" "}
                  {analysis.analysis_metadata.evidence_validation ===
                  "exact_quote_presence_only"
                    ? "Exact quotation presence only (not semantic verification)"
                    : analysis.analysis_metadata.evidence_validation}{" "}
                  · Human review required:{" "}
                  {analysis.analysis_metadata.human_review_required ? "Yes" : "No"}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
