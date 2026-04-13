"use client";

import { useState } from "react";

interface VerifyResult {
  score: number;
  grade: "PASS" | "REVIEW" | "FAIL";
  summary: string;
  issues: Array<{
    type: string;
    severity: string;
    description: string;
    suggestion: string;
  }>;
  gaps: Array<{
    type: string;
    description: string;
    priority: string;
  }>;
  claim_count: number;
  verified_count: number;
  flagged_count: number;
}

function gradeColor(grade: string) {
  if (grade === "PASS") return "text-emerald-400";
  if (grade === "REVIEW") return "text-amber-400";
  return "text-red-400";
}

function scoreColor(score: number) {
  if (score >= 80) return "text-emerald-400";
  if (score >= 50) return "text-amber-400";
  return "text-red-400";
}

export default function Home() {
  const [task, setTask] = useState("");
  const [output, setOutput] = useState("");
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPaid, setShowPaid] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState("");

  async function handleCheck() {
    if (!task.trim() || !output.trim()) {
      setError("Both fields are required.");
      return;
    }
    setError("");
    setLoading(true);
    setResult(null);
    setShowPaid(false);

    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, output, mode: "verify" }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        setResult(data);
      }
    } catch {
      setError("Failed to connect to verification service.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCheckout(tier: "report" | "enhance") {
    setCheckoutLoading(tier);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier, task, output }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError("Failed to create checkout session.");
      }
    } catch {
      setError("Payment service unavailable.");
    } finally {
      setCheckoutLoading("");
    }
  }

  return (
    <main className="flex-1 flex flex-col">
      {/* Hero */}
      <section className="px-4 pt-16 pb-8 text-center">
        <h1 className="text-5xl font-bold tracking-tight mb-4">
          <span className="text-red-400">Hubris</span>
        </h1>
        <p className="text-xl text-zinc-400 max-w-2xl mx-auto mb-2">
          Your AI has hubris. We don&apos;t.
        </p>
        <p className="text-sm text-zinc-500 max-w-xl mx-auto">
          Other services detect if AI wrote it. We detect if AI wrote it{" "}
          <span className="text-zinc-300 font-medium">well</span>.
          Independent adversarial verification — no flattery, just the real score.
        </p>
      </section>

      {/* Input Form */}
      <section className="px-4 pb-8 max-w-3xl mx-auto w-full">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">
              What was the AI asked to do?
            </label>
            <input
              type="text"
              value={task}
              onChange={(e) => setTask(e.target.value)}
              placeholder='e.g. "Analyze whether IREN is a good investment"'
              className="w-full px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-red-400/50 focus:ring-1 focus:ring-red-400/25"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">
              The AI&apos;s output (paste it here)
            </label>
            <textarea
              value={output}
              onChange={(e) => setOutput(e.target.value)}
              placeholder="Paste the AI-generated text you want to verify..."
              rows={8}
              className="w-full px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-red-400/50 focus:ring-1 focus:ring-red-400/25 resize-y"
            />
          </div>
          <button
            onClick={handleCheck}
            disabled={loading}
            className="w-full py-3 bg-red-500 hover:bg-red-600 disabled:bg-zinc-700 disabled:text-zinc-500 text-white font-semibold rounded-lg transition-colors"
          >
            {loading ? "Analyzing..." : "Check Quality — Free"}
          </button>
          {error && (
            <p className="text-red-400 text-sm text-center">{error}</p>
          )}
          <p className="text-xs text-zinc-600 text-center">
            Free: 3 checks per day. Score + grade included. Detailed report: $1.
          </p>
        </div>
      </section>

      {/* Results */}
      {result && (
        <section className="px-4 pb-16 max-w-3xl mx-auto w-full">
          {/* Score Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center mb-6">
            <div className={`text-7xl font-bold mb-2 ${scoreColor(result.score)}`}>
              {result.score}
            </div>
            <div className={`text-2xl font-semibold mb-4 ${gradeColor(result.grade)}`}>
              {result.grade}
            </div>
            <p className="text-zinc-400 text-sm max-w-lg mx-auto">
              {result.summary}
            </p>
            <div className="flex justify-center gap-8 mt-4 text-sm text-zinc-500">
              <span>{result.claim_count} claims found</span>
              <span>{result.verified_count} verified</span>
              <span className="text-red-400">{result.flagged_count} flagged</span>
            </div>
          </div>

          {/* Issues Preview (blurred until paid) */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 mb-4 relative">
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
              Issues Found
              <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">
                {result.issues.length}
              </span>
            </h3>

            {!showPaid ? (
              <>
                <div className="space-y-3 blur-sm select-none pointer-events-none">
                  {result.issues.slice(0, 3).map((issue, i) => (
                    <div key={i} className="bg-zinc-800/50 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-red-400">{issue.type}</span>
                        <span className="text-xs text-zinc-500">{issue.severity}</span>
                      </div>
                      <p className="text-sm text-zinc-300">{issue.description}</p>
                    </div>
                  ))}
                </div>
                <div className="absolute inset-0 flex items-center justify-center bg-zinc-900/60 rounded-xl">
                  <div className="text-center">
                    <p className="text-zinc-300 font-medium mb-3">
                      {result.issues.length} issues + {result.gaps.length} gaps detected
                    </p>
                    <button
                      onClick={() => handleCheckout("report")}
                      disabled={!!checkoutLoading}
                      className="px-6 py-2 bg-white text-zinc-900 font-semibold rounded-lg hover:bg-zinc-200 transition-colors text-sm"
                    >
                      {checkoutLoading === "report" ? "Loading..." : "Unlock Full Report — $1"}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                {result.issues.map((issue, i) => (
                  <div key={i} className="bg-zinc-800/50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-red-400">{issue.type}</span>
                      <span className="text-xs text-zinc-500">{issue.severity}</span>
                    </div>
                    <p className="text-sm text-zinc-300 mb-1">{issue.description}</p>
                    <p className="text-xs text-zinc-500">Fix: {issue.suggestion}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Gaps */}
          {result.gaps.length > 0 && showPaid && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 mb-6">
              <h3 className="text-lg font-semibold mb-3">Capability Gaps</h3>
              <div className="space-y-3">
                {result.gaps.map((gap, i) => (
                  <div key={i} className="bg-zinc-800/50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-amber-400">{gap.type}</span>
                      <span className="text-xs text-zinc-500">{gap.priority}</span>
                    </div>
                    <p className="text-sm text-zinc-300">{gap.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Enhance CTA */}
          <div className="mt-4">
            <button
              onClick={() => handleCheckout("enhance")}
              disabled={!!checkoutLoading}
              className="w-full py-3 px-6 bg-red-500 text-white font-semibold rounded-lg hover:bg-red-600 disabled:bg-zinc-700 disabled:text-zinc-500 transition-colors"
            >
              {checkoutLoading === "enhance"
                ? "Loading..."
                : `Enhance to S+++ with real data — $5`}
            </button>
          </div>

          <p className="text-xs text-zinc-600 text-center mt-6">
            AI-based assessment. Not a guarantee of accuracy.
            Not financial, medical, or legal advice.
          </p>
        </section>
      )}

      {/* Footer */}
      <footer className="mt-auto py-6 text-center text-xs text-zinc-600 border-t border-zinc-900">
        Hubris — adversarial AI quality verification
      </footer>
    </main>
  );
}
