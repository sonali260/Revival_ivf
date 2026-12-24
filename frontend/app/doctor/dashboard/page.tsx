"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Award,
  CalendarClock,
  ChevronRight,
  Columns,
  FileText,
  Flame,
  GitCommitHorizontal,
  ImageIcon,
  NotebookPen,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Users,
  Video,
} from "lucide-react";
import DoctorShell from "../../components/DoctorShell";

const API_URL = "/api";

type ActivityItem = {
  id: number;
  action: string;
  resource: string;
  details: string;
  created_at: string;
};

type DashboardStats = {
  total_patients: number;
  total_embryos: number;
  analyzed_embryos: number;
  total_reports: number;
  ongoing_treatments: number;
  avg_confidence: number;
  model_validation_mean: number;
  quality_distribution: { high: number; medium: number; low: number };
  upcoming_appointments_count: number;
  upcoming_video_consultations_count: number;
  upcoming_followups_count: number;
  recent_activities: ActivityItem[];
  latest_embryo: {
    embryo_id: number;
    patient_id: number;
    filename?: string;
    image_path: string;
    status: string;
    embryo_grade: string | null;
    exp_grade?: string;
    icm_grade?: string;
    te_grade?: string;
    confidence: string | null;
    implantation_chance: string | null;
    quality_tier?: string;
  } | null;
};

type DoctorAppointment = {
  id: number;
  patient_id: number;
  patient_name: string;
  appointment_date: string;
  time_slot: string;
  appointment_type: string;
  status: string;
};

export default function DoctorDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [heatmapB64, setHeatmapB64] = useState<string | null>(null);
  const [showHeatmap, setShowHeatmap] = useState(false);

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const token =
        localStorage.getItem("doctor_token") ||
        sessionStorage.getItem("doctor_token");
      if (!token) {
        window.location.href = "/doctor/login";
        return;
      }

      const [statsRes, appsRes] = await Promise.all([
        fetch(`${API_URL}/doctors/dashboard-stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/doctors/me/appointments`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (!statsRes.ok) {
        throw new Error("Your doctor session has expired. Please sign in again.");
      }

      const statsData: DashboardStats = await statsRes.json();
      setStats(statsData);

      if (appsRes.ok) {
        const appsData = await appsRes.json();
        setAppointments(Array.isArray(appsData) ? appsData : []);
      }

      if (statsData.latest_embryo?.embryo_id) {
        fetch(`${API_URL}/embryos/${statsData.latest_embryo.embryo_id}/heatmap`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (d?.gradcam_image_base64) setHeatmapB64(d.gradcam_image_base64);
          })
          .catch(() => {});
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  const upcomingApps = appointments.filter(
    (a) => a.status !== "Cancelled" && a.status !== "Completed"
  );
  const qDist = stats?.quality_distribution || { high: 0, medium: 0, low: 0 };
  const qTotal = Math.max(1, qDist.high + qDist.medium + qDist.low);
  const latest = stats?.latest_embryo;

  return (
    <DoctorShell
      activePath="/doctor/dashboard"
      title="Clinical Dashboard Overview"
      notificationCount={stats?.upcoming_followups_count ?? upcomingApps.length}
      headerRight={
        <button
          onClick={() => void loadDashboard()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[#ddd9d6] bg-white px-3.5 py-2 text-xs font-semibold text-[#302a52] hover:bg-[#fafaf9] disabled:opacity-60"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      }
    >
      <div className="space-y-7">
        {/* WELCOME BANNER */}
        <section className="rounded-3xl bg-gradient-to-r from-[#302a52] via-[#3c3468] to-[#274b4a] p-6 sm:p-8 text-white shadow-lg">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-emerald-300">
                <Sparkles size={13} />
                EfficientNet-B0 Decision-Support System
              </p>
              <h2 className="mt-3 text-2xl sm:text-3xl font-bold">
                Welcome to Revival IVF Doctor Portal
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-white/80 leading-6">
                Manage patients, run AI embryo grading with Grad-CAM explainability, compare blastocysts side-by-side, track development timelines, and generate clinical PDF reports. AI outputs are strictly decision-support — final clinical decisions remain with you.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a
                href="/doctor/patients/analysis"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-600 transition shadow-md"
              >
                <Sparkles size={15} />
                Analyze Embryo
              </a>
              <a
                href="/doctor/compare"
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25 transition"
              >
                <Columns size={15} />
                Compare Embryos
              </a>
              <a
                href="/doctor/telehealth"
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25 transition"
              >
                <Video size={15} />
                Video Calls ({stats?.upcoming_video_consultations_count ?? 0})
              </a>
            </div>
          </div>
        </section>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
            {error}
          </div>
        )}

        {/* KPI CARDS */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            icon={<Users size={21} />}
            label="Total Patients"
            value={loading ? "..." : String(stats?.total_patients ?? 0)}
            sub="Registered patient profiles"
            href="/doctor/patients"
          />
          <KpiCard
            icon={<ImageIcon size={21} />}
            label="Embryos Analyzed"
            value={loading ? "..." : String(stats?.analyzed_embryos ?? 0)}
            sub={`${stats?.total_embryos ?? 0} total embryo records`}
            href="/doctor/gallery"
          />
          <KpiCard
            icon={<Activity size={21} />}
            label="Ongoing Treatments"
            value={loading ? "..." : String(stats?.ongoing_treatments ?? 0)}
            sub="Active IVF patient cycles"
            href="/doctor/treatments"
          />
          <KpiCard
            icon={<Award size={21} />}
            label="Model Validation Mean"
            value={loading ? "..." : `${stats?.model_validation_mean ?? 89.9}%`}
            sub={`Live avg confidence: ${stats?.avg_confidence ?? 0}%`}
            href="/doctor/analytics"
          />
        </section>

        {/* MAIN GRID */}
        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          {/* LEFT: LATEST EMBRYO + QUALITY DISTRIBUTION */}
          <div className="space-y-6">
            <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eeecea] pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#979298]">
                    Latest AI Result
                  </p>
                  <h3 className="mt-0.5 text-lg font-bold text-[#302a52]">
                    {latest ? `Embryo #${latest.embryo_id} (Patient P${String(latest.patient_id).padStart(3, "0")})` : "Embryo Analysis"}
                  </h3>
                </div>
                {heatmapB64 && (
                  <div className="flex rounded-xl border border-[#e1dedb] bg-[#fafaf9] p-1 text-xs">
                    <button
                      onClick={() => setShowHeatmap(false)}
                      className={`rounded-lg px-3 py-1 font-semibold transition ${
                        !showHeatmap ? "bg-[#302a52] text-white" : "text-[#666]"
                      }`}
                    >
                      Original
                    </button>
                    <button
                      onClick={() => setShowHeatmap(true)}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 font-semibold transition ${
                        showHeatmap ? "bg-[#e55934] text-white" : "text-[#666]"
                      }`}
                    >
                      <Flame size={12} />
                      Grad-CAM
                    </button>
                  </div>
                )}
              </div>

              {latest ? (
                <div className="mt-5 grid gap-5 md:grid-cols-[240px_1fr]">
                  <div className="overflow-hidden rounded-2xl border border-[#e5e2df] bg-[#161326] aspect-square flex items-center justify-center">
                    <img
                      src={
                        showHeatmap && heatmapB64
                          ? heatmapB64
                          : `/uploads/${latest.filename || latest.image_path.split(/[\\/]/).pop()}`
                      }
                      alt={`Embryo #${latest.embryo_id}`}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="flex flex-col justify-between space-y-4">
                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <MiniScore label="EXP Stage" value={latest.exp_grade || "—"} />
                      <MiniScore label="ICM Grade" value={latest.icm_grade || "—"} />
                      <MiniScore label="TE Grade" value={latest.te_grade || "—"} />
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <MiniScore label="Gardner Grade" value={latest.embryo_grade || "—"} highlight />
                      <MiniScore label="Confidence" value={latest.confidence || "—"} />
                      <MiniScore label="Implantation" value={latest.implantation_chance || "—"} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href="/doctor/patients/analysis"
                        className="rounded-xl bg-[#302a52] px-4 py-2 text-xs font-bold text-white hover:bg-[#403866]"
                      >
                        Open Full AI Workbench
                      </a>
                      <a
                        href="/doctor/reports"
                        className="rounded-xl border border-[#d8d4d1] bg-white px-4 py-2 text-xs font-bold text-[#302a52] hover:bg-[#fafaf9]"
                      >
                        Download PDF Report
                      </a>
                    </div>
                    <p className="text-[11px] text-[#77737a]">
                      Grad-CAM highlights image regions influencing the AI output — an explainability aid, not proof of biological correctness.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-[#77737a]">
                  No embryos analyzed yet. Upload an embryo image in AI Analysis to begin.
                </div>
              )}
            </section>

            {/* AI QUALITY DISTRIBUTION SNAPSHOT */}
            <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#979298]">
                    AI Analytics Snapshot
                  </p>
                  <h3 className="text-lg font-bold text-[#302a52]">
                    Embryo Quality Distribution
                  </h3>
                </div>
                <a
                  href="/doctor/analytics"
                  className="text-xs font-bold text-[#302a52] hover:underline inline-flex items-center gap-1"
                >
                  Full Analytics <ChevronRight size={14} />
                </a>
              </div>
              <div className="space-y-3.5 text-xs">
                <QualityBar label="High Quality (4AA / 4AB / 5AA+)" count={qDist.high} total={qTotal} color="bg-emerald-500" />
                <QualityBar label="Medium Quality (3AB–4BB)" count={qDist.medium} total={qTotal} color="bg-amber-500" />
                <QualityBar label="Low Quality / Needs Review" count={qDist.low} total={qTotal} color="bg-rose-500" />
              </div>
            </section>
          </div>

          {/* RIGHT: QUICK MODULES, ACTIVITIES & FOLLOW-UPS */}
          <div className="space-y-6">
            <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs">
              <h3 className="text-base font-bold text-[#302a52] mb-4">
                Doctor Portal Modules
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <Tile href="/doctor/gallery" icon={<ImageIcon size={17} />} label="Embryo Gallery" />
                <Tile href="/doctor/compare" icon={<Columns size={17} />} label="Compare Embryos" />
                <Tile href="/doctor/timeline" icon={<GitCommitHorizontal size={17} />} label="Dev Timeline" />
                <Tile href="/doctor/treatments" icon={<Activity size={17} />} label="Treatments" />
                <Tile href="/doctor/notes" icon={<NotebookPen size={17} />} label="Doctor Notes" />
                <Tile href="/doctor/analytics" icon={<TrendingUp size={17} />} label="AI Analytics" />
                <Tile href="/doctor/reports" icon={<FileText size={17} />} label="PDF Reports" />
                <Tile href="/doctor/followups" icon={<CalendarClock size={17} />} label="Follow-ups" />
              </div>
            </section>

            {/* RECENT ACTIVITIES */}
            <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs">
              <h3 className="text-base font-bold text-[#302a52] mb-3">
                Recent Activities
              </h3>
              <div className="space-y-2.5">
                {(stats?.recent_activities || []).length === 0 ? (
                  <p className="text-xs text-[#77737a]">No recent activities logged yet.</p>
                ) : (
                  (stats?.recent_activities || []).slice(0, 5).map((act) => (
                    <div
                      key={act.id}
                      className="rounded-xl border border-[#eeecea] bg-[#fafaf9] px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#302a52]">{act.action}</span>
                        <span className="text-[10px] text-[#88838a]">{act.created_at}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#666]">
                        {act.resource} {act.details ? `• ${act.details}` : ""}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* UPCOMING FOLLOW-UPS */}
            <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-[#302a52]">
                  Upcoming Appointments
                </h3>
                <a href="/doctor/followups" className="text-xs font-bold text-[#302a52] hover:underline">
                  View all
                </a>
              </div>
              <div className="space-y-2">
                {upcomingApps.length === 0 ? (
                  <p className="text-xs text-[#77737a]">No upcoming scheduled visits.</p>
                ) : (
                  upcomingApps.slice(0, 4).map((a) => (
                    <a
                      key={a.id}
                      href={
                        (a.appointment_type || "").toLowerCase().includes("video")
                          ? "/doctor/telehealth"
                          : "/doctor/followups"
                      }
                      className="block rounded-xl border border-[#eeecea] bg-[#fafaf9] p-3 text-xs hover:border-[#70658f] transition"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#302a52]">{a.patient_name}</span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          {a.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#555]">
                        {a.appointment_type} • {a.appointment_date} at {a.time_slot}
                      </p>
                    </a>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </DoctorShell>
  );
}

function KpiCard({
  icon,
  label,
  value,
  sub,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  href: string;
}) {
  return (
    <a
      href={href}
      className="group rounded-2xl border border-[#e4e1df] bg-white p-5 shadow-xs transition hover:border-[#70658f] hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f0eef6] text-[#302a52] group-hover:bg-[#302a52] group-hover:text-white transition">
          {icon}
        </div>
        <ChevronRight size={16} className="text-[#aaa6ab] group-hover:translate-x-0.5 transition" />
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#858188]">
        {label}
      </p>
      <p className="mt-1 text-3xl font-bold text-[#302a52]">{value}</p>
      <p className="mt-1 text-xs text-[#8f8a92]">{sub}</p>
    </a>
  );
}

function MiniScore({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-3 ${
        highlight
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-[#e5e2df] bg-[#fafaf9] text-[#302a52]"
      }`}
    >
      <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">{label}</p>
      <p className="mt-1 text-lg font-bold">{value}</p>
    </div>
  );
}

function QualityBar({
  label,
  count,
  total,
  color,
}: {
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const pct = Math.round((count / total) * 100);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="font-semibold text-[#3d3940]">{label}</span>
        <span className="font-mono font-bold text-[#302a52]">
          {count} ({pct}%)
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#eeecea]">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Tile({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <a
      href={href}
      className="flex items-center gap-2.5 rounded-xl border border-[#e7e4e2] bg-[#fafaf9] px-3 py-2.5 text-xs font-semibold text-[#302a52] transition hover:border-[#302a52] hover:bg-[#f0eef6]"
    >
      <span className="text-[#6d6486]">{icon}</span>
      <span className="truncate">{label}</span>
    </a>
  );
}
