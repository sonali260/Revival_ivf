"use client";

import { useEffect, useState } from "react";
import { Award, BarChart3, Loader2, RefreshCw, Sparkles, TrendingUp } from "lucide-react";
import DoctorShell from "../../components/DoctorShell";

const API_URL = "/api";

type AnalyticsResponse = {
  summary: {
    total_patients: number;
    total_embryos: number;
    total_analyzed: number;
    total_prediction_runs: number;
    ongoing_treatments: number;
    avg_quality_score: number;
    avg_confidence: number;
    total_doctor_notes: number;
    upcoming_appointments: number;
    missed_appointments: number;
    pending_followups: number;
  };
  quality_distribution: Record<string, number>;
  exp_distribution: Record<string, number>;
  icm_distribution: Record<string, number>;
  te_distribution: Record<string, number>;
  monthly_trends: { month: string; count: number }[];
  model_metrics: {
    architecture: string;
    validation_mean: number;
    exp_accuracy: number;
    icm_accuracy: number;
    te_accuracy: number;
    note: string;
  };
  recent_predictions: {
    id: number;
    embryo_id: number;
    patient_name: string;
    embryo_grade: string;
    exp_grade: string;
    icm_grade: string;
    te_grade: string;
    overall_confidence: number;
    quality_tier: string;
    created_at: string;
  }[];
};

export default function DoctorAnalyticsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadAnalytics() {
    setLoading(true);
    const token =
      localStorage.getItem("doctor_token") ||
      sessionStorage.getItem("doctor_token");
    if (!token) {
      window.location.href = "/doctor/login";
      return;
    }
    const res = await fetch(`${API_URL}/doctors/analytics`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setData(await res.json());
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadAnalytics();
  }, []);

  const maxTrend = Math.max(1, ...(data?.monthly_trends || []).map((t) => t.count));
  const qd = data?.quality_distribution || {};
  const qTotal = Math.max(1, (qd.High || 0) + (qd.Medium || 0) + (qd.Low || 0) + (qd.Pending || 0));

  return (
    <DoctorShell
      activePath="/doctor/analytics"
      title="AI Analytics & Model Performance"
      subtitle="Revival IVF • System-Level Insights"
      headerRight={
        <button
          onClick={() => void loadAnalytics()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8d4d1] bg-white px-3.5 py-2 text-xs font-bold text-[#302a52]"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      }
    >
      {loading || !data ? (
        <div className="py-20 text-center">
          <Loader2 size={28} className="mx-auto animate-spin text-[#302a52]" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* TOP KPIS */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricBox label="Embryos Analyzed" value={String(data.summary.total_analyzed)} sub={`${data.summary.total_prediction_runs} total AI runs`} />
            <MetricBox label="Avg Quality Score" value={`${data.summary.avg_quality_score} / 100`} sub="Composite Gardner score" />
            <MetricBox label="Avg AI Confidence" value={`${data.summary.avg_confidence}%`} sub="Across analyzed blastocysts" />
            <MetricBox label="Validation Mean" value={`${data.model_metrics.validation_mean}%`} sub="EfficientNet-B0 benchmark" accent />
          </section>

          {/* QUALITY + MONTHLY TRENDS */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs space-y-4">
              <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52]">
                <BarChart3 size={18} />
                Quality Prediction Breakdown
              </h3>
              <BarRow label="High Quality" value={qd.High || 0} total={qTotal} color="bg-emerald-500" />
              <BarRow label="Medium Quality" value={qd.Medium || 0} total={qTotal} color="bg-amber-500" />
              <BarRow label="Low Quality" value={qd.Low || 0} total={qTotal} color="bg-rose-500" />
              <BarRow label="Pending Analysis" value={qd.Pending || 0} total={qTotal} color="bg-slate-400" />
            </section>

            <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs">
              <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52] mb-5">
                <TrendingUp size={18} />
                Monthly Analysis Volume
              </h3>
              <div className="flex h-44 items-end gap-4 border-b border-[#e5e2df] px-2 pb-2">
                {data.monthly_trends.map((t) => (
                  <div key={t.month} className="flex flex-1 flex-col items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#302a52]">
                      {t.count}
                    </span>
                    <div
                      className="w-full max-w-[54px] rounded-t-xl bg-gradient-to-t from-[#302a52] to-[#70658f] transition-all"
                      style={{ height: `${Math.max(12, Math.round((t.count / maxTrend) * 120))}px` }}
                    />
                    <span className="text-[11px] font-semibold text-[#777]">{t.month}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* EXP / ICM / TE DISTRIBUTIONS */}
          <div className="grid gap-6 md:grid-cols-3">
            <DistCard title="EXP Expansion Stage" dist={data.exp_distribution} color="bg-[#302a52]" />
            <DistCard title="ICM Inner Cell Mass" dist={data.icm_distribution} color="bg-emerald-600" />
            <DistCard title="TE Trophectoderm" dist={data.te_distribution} color="bg-indigo-600" />
          </div>

          {/* MODEL METRICS */}
          <section className="rounded-3xl bg-[#302a52] p-6 text-white shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <Sparkles size={14} /> {data.model_metrics.architecture}
                </p>
                <h3 className="mt-1 text-xl font-bold">Model Validation Metrics</h3>
                <p className="mt-1 text-xs text-white/75 max-w-2xl">
                  {data.model_metrics.note}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-white/10 px-4 py-3">
                  <p className="text-[10px] uppercase text-white/60">EXP Acc</p>
                  <p className="text-lg font-bold">{data.model_metrics.exp_accuracy}%</p>
                </div>
                <div className="rounded-2xl bg-white/10 px-4 py-3">
                  <p className="text-[10px] uppercase text-white/60">ICM Acc</p>
                  <p className="text-lg font-bold">{data.model_metrics.icm_accuracy}%</p>
                </div>
                <div className="rounded-2xl bg-white/10 px-4 py-3">
                  <p className="text-[10px] uppercase text-white/60">TE Acc</p>
                  <p className="text-lg font-bold">{data.model_metrics.te_accuracy}%</p>
                </div>
              </div>
            </div>
          </section>

          {/* RECENT PREDICTION LOG */}
          <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52] mb-4">
              <Award size={18} />
              Recent AI Prediction Runs
            </h3>
            {data.recent_predictions.length === 0 ? (
              <p className="text-xs text-[#777]">
                No prediction history logged yet. New analyses automatically appear here.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#eeecea] text-[10px] uppercase text-[#888]">
                      <th className="py-2 pr-3">Embryo</th>
                      <th className="py-2 px-3">Patient</th>
                      <th className="py-2 px-3">Grade</th>
                      <th className="py-2 px-3">EXP / ICM / TE</th>
                      <th className="py-2 px-3">Confidence</th>
                      <th className="py-2 px-3">Tier</th>
                      <th className="py-2 pl-3">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2f0ee]">
                    {data.recent_predictions.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3 font-bold text-[#302a52]">E{String(p.embryo_id).padStart(3, "0")}</td>
                        <td className="py-2.5 px-3">{p.patient_name}</td>
                        <td className="py-2.5 px-3 font-mono font-bold">{p.embryo_grade}</td>
                        <td className="py-2.5 px-3 font-mono">{p.exp_grade} / {p.icm_grade} / {p.te_grade}</td>
                        <td className="py-2.5 px-3 font-mono">{p.overall_confidence}%</td>
                        <td className="py-2.5 px-3">
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            {p.quality_tier}
                          </span>
                        </td>
                        <td className="py-2.5 pl-3 text-[#777]">{p.created_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </DoctorShell>
  );
}

function MetricBox({ label, value, sub, accent = false }: { label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border p-5 shadow-xs ${accent ? "border-emerald-200 bg-emerald-50" : "border-[#e4e1df] bg-white"}`}>
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#777]">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${accent ? "text-emerald-900" : "text-[#302a52]"}`}>{value}</p>
      <p className="mt-1 text-xs text-[#888]">{sub}</p>
    </div>
  );
}

function BarRow({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = Math.round((value / total) * 100);
  return (
    <div className="text-xs">
      <div className="mb-1 flex justify-between font-semibold">
        <span>{label}</span>
        <span className="font-mono text-[#302a52]">{value} ({pct}%)</span>
      </div>
      <div className="h-2.5 rounded-full bg-[#eeecea] overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function DistCard({ title, dist, color }: { title: string; dist: Record<string, number>; color: string }) {
  const total = Math.max(1, Object.values(dist).reduce((a, b) => a + b, 0));
  return (
    <div className="rounded-3xl border border-[#e4e1df] bg-white p-5 shadow-xs space-y-3">
      <h3 className="text-sm font-bold text-[#302a52]">{title}</h3>
      {Object.entries(dist).map(([k, v]) => (
        <BarRow key={k} label={k} value={v} total={total} color={color} />
      ))}
    </div>
  );
}
