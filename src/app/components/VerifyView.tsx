import { useState } from "react";
import { CheckCircle2, Loader2, PlayCircle, ShieldCheck, XCircle } from "lucide-react";
import { api } from "../api";

interface VerifyViewProps {
  userRole: "student" | "teacher";
  demoMode: boolean;
}

export function VerifyView({ userRole, demoMode }: VerifyViewProps) {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<{
    verdict: string;
    runId: string;
    results: Array<{
      id: string;
      name: string;
      status: "PASS" | "FAIL" | "NOT RUN";
      evidence: string;
    }>;
    timings: Record<string, number>;
    usage: Record<string, unknown> | null;
    spacesBefore: string[];
    cleanedSpaces: string[];
    spacesAfter: string[];
  } | null>(null);

  async function handleRun() {
    setRunning(true);
    setError(null);
    try {
      const res = await api.runSelfTest();
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Self-test failed.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-[16px] bg-[#CCFBF1] dark:bg-[#115E59] text-[#005C55] dark:text-[#5EEAD4] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight">
              Memory Self-Test
            </h1>
            <p className="text-base text-[#334155] dark:text-[#CBD5E1] mt-1">
              Runs isolated checks against temporary selftest spaces and cleans them up afterwards.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={running || userRole !== "teacher" || !demoMode}
          onClick={() => void handleRun()}
          className="min-h-[48px] px-6 py-2.5 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] disabled:opacity-60 text-white font-semibold text-base inline-flex items-center gap-2"
        >
          {running ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <PlayCircle className="w-4 h-4" />
          )}
          <span>{running ? "Running checks…" : "Run self-test"}</span>
        </button>
      </div>

      {(userRole !== "teacher" || !demoMode) && (
        <div className="p-4 rounded-[16px] bg-[#FFFBEB] dark:bg-[#332106] border border-[#FDE68A] dark:border-[#92400E] text-sm font-semibold text-[#B45309] dark:text-[#FCD34D]">
          Self-test requires Teacher sign-in and DEMO_MODE enabled.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-4 rounded-[16px] bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] text-sm font-semibold text-[#BE123C] dark:text-[#FDA4AF]"
        >
          {error}
        </div>
      )}

      {report && (
        <div className="space-y-5">
          <div className="p-5 rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                Run ID: {report.runId}
              </p>
              <p className="text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                Verdict: {report.verdict}
              </p>
            </div>
            <p className="text-sm font-semibold text-[#334155] dark:text-[#CBD5E1] tabular-nums">
              Cleaned: {report.cleanedSpaces.length} · Remaining spaces: {report.spacesAfter.length}
            </p>
          </div>

          <div className="bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] shadow-sm divide-y divide-[#CBD5E1]/70 dark:divide-[#2D3D47] overflow-hidden">
            {report.results.map((r) => (
              <div key={r.id} className="p-4 sm:px-5 flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {r.id} · {r.name}
                  </p>
                  <p className="text-xs text-[#334155] dark:text-[#CBD5E1] break-words">
                    {r.evidence}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                    r.status === "PASS"
                      ? "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]"
                      : r.status === "FAIL"
                        ? "bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]"
                        : "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                  }`}
                >
                  {r.status === "PASS" ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5" />
                  )}
                  <span>{r.status}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
