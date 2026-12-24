"use client";

import { useEffect, useState } from "react";
import {
  Eye,
  FileDown,
  Flame,
  History,
  Loader2,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import DoctorShell from "../../components/DoctorShell";

const API_URL = "/api";

type GalleryItem = {
  embryo_id: number;
  patient_id: number;
  patient_name: string;
  patient_code: string;
  image_url: string;
  status: string;
  embryo_grade: string;
  exp_grade: string;
  icm_grade: string;
  te_grade: string;
  confidence: string;
  implantation_chance: string;
  quality_tier: string;
  quality_score: number;
  prediction_count: number;
  analyzed_at: string;
};

type PredictionEntry = {
  id: number;
  exp_grade: string;
  icm_grade: string;
  te_grade: string;
  embryo_grade: string;
  overall_confidence: number;
  implantation_chance: string;
  quality_tier: string;
  model_version: string;
  notes: string;
  created_at: string;
};

export default function DoctorGalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [qualityFilter, setQualityFilter] = useState("all");

  // Heatmap modal
  const [heatmapItem, setHeatmapItem] = useState<GalleryItem | null>(null);
  const [heatmapB64, setHeatmapB64] = useState<string | null>(null);
  const [heatmapLoading, setHeatmapLoading] = useState(false);

  // History modal
  const [historyItem, setHistoryItem] = useState<GalleryItem | null>(null);
  const [historyRows, setHistoryRows] = useState<PredictionEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  async function loadGallery() {
    try {
      setLoading(true);
      setError("");
      const token =
        localStorage.getItem("doctor_token") ||
        sessionStorage.getItem("doctor_token");
      if (!token) {
        window.location.href = "/doctor/login";
        return;
      }
      const params = new URLSearchParams();
      if (qualityFilter !== "all") params.set("quality", qualityFilter);
      if (search.trim()) params.set("search", search.trim());
      const res = await fetch(`${API_URL}/doctors/gallery?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Unable to load embryo gallery.");
      const data = await res.json();
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load gallery.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadGallery();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qualityFilter]);

  async function openHeatmap(item: GalleryItem) {
    setHeatmapItem(item);
    setHeatmapB64(null);
    setHeatmapLoading(true);
    try {
      const token =
        localStorage.getItem("doctor_token") ||
        sessionStorage.getItem("doctor_token");
      const res = await fetch(`${API_URL}/embryos/${item.embryo_id}/heatmap`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setHeatmapB64(data.gradcam_image_base64 || null);
      }
    } finally {
      setHeatmapLoading(false);
    }
  }

  async function openHistory(item: GalleryItem) {
    setHistoryItem(item);
    setHistoryRows([]);
    setHistoryLoading(true);
    try {
      const token =
        localStorage.getItem("doctor_token") ||
        sessionStorage.getItem("doctor_token");
      const res = await fetch(
        `${API_URL}/embryos/${item.embryo_id}/prediction-history`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const data = await res.json();
        setHistoryRows(Array.isArray(data.history) ? data.history : []);
      }
    } finally {
      setHistoryLoading(false);
    }
  }

  async function downloadPdf(embryoId: number) {
    const token =
      localStorage.getItem("doctor_token") ||
      sessionStorage.getItem("doctor_token");
    if (!token) return;
    const res = await fetch(`${API_URL}/embryos/${embryoId}/report/pdf`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Revival_IVF_Embryo_${String(embryoId).padStart(3, "0")}_Report.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const tierStyle = (tier: string) => {
    if (tier === "High") return "bg-emerald-100 text-emerald-800";
    if (tier === "Medium") return "bg-amber-100 text-amber-800";
    if (tier === "Low") return "bg-rose-100 text-rose-800";
    return "bg-gray-100 text-gray-700";
  };

  return (
    <DoctorShell
      activePath="/doctor/gallery"
      title="Embryo Gallery & Prediction Archive"
      subtitle="Revival IVF • AI Embryology Lab"
      headerRight={
        <a
          href="/doctor/patients/analysis"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#302a52] px-4 py-2 text-xs font-bold text-white hover:bg-[#403866]"
        >
          <Sparkles size={14} />
          New AI Analysis
        </a>
      }
    >
      <div className="space-y-6">
        {/* FILTERS */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4e1df] bg-white p-4 shadow-xs">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#99949a]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void loadGallery()}
              placeholder="Search patient, embryo ID, or grade (e.g. 4AA)..."
              className="w-full rounded-xl border border-[#ddd9d6] bg-[#fafaf9] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#302a52]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {["all", "High", "Medium", "Low"].map((q) => (
              <button
                key={q}
                onClick={() => setQualityFilter(q)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  qualityFilter === q
                    ? "bg-[#302a52] text-white"
                    : "bg-[#f4f2f7] text-[#555159] hover:bg-[#e9e6ef]"
                }`}
              >
                {q === "all" ? "All Tiers" : `${q} Quality`}
              </button>
            ))}
            <button
              onClick={() => void loadGallery()}
              className="rounded-xl border border-[#d8d4d1] bg-white px-3.5 py-1.5 text-xs font-bold text-[#302a52] hover:bg-[#fafaf9]"
            >
              Apply
            </button>
          </div>
        </section>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {error}
          </div>
        )}

        {/* GRID */}
        {loading ? (
          <div className="py-16 text-center text-sm text-[#77737a]">
            <Loader2 size={28} className="mx-auto animate-spin text-[#302a52]" />
            <p className="mt-2">Loading embryo gallery...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d8d4d1] bg-white p-12 text-center text-sm text-[#77737a]">
            No embryos match your filters yet. Upload an embryo image in AI Analysis.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <div
                key={item.embryo_id}
                className="flex flex-col overflow-hidden rounded-3xl border border-[#e4e1df] bg-white shadow-xs transition hover:border-[#70658f] hover:shadow-md"
              >
                <div className="relative aspect-square bg-[#151224] overflow-hidden">
                  <img
                    src={item.image_url}
                    alt={`Embryo #${item.embryo_id}`}
                    className="h-full w-full object-contain p-1"
                  />
                  <span
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${tierStyle(
                      item.quality_tier
                    )}`}
                  >
                    {item.quality_tier}
                  </span>
                  <span className="absolute right-3 top-3 rounded-lg bg-black/70 px-2 py-0.5 font-mono text-xs font-bold text-white">
                    {item.embryo_grade}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4 space-y-3 text-xs">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#302a52]">
                        Embryo E{String(item.embryo_id).padStart(3, "0")}
                      </span>
                      <span className="text-[11px] font-mono text-[#77737a]">
                        Score {item.quality_score}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#666]">
                      {item.patient_name} ({item.patient_code})
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#fafaf9] p-2 text-center border border-[#eeecea]">
                    <div>
                      <p className="text-[9px] text-[#888]">EXP</p>
                      <p className="font-bold text-[#302a52]">{item.exp_grade}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-[#888]">ICM</p>
                      <p className="font-bold text-[#302a52]">{item.icm_grade}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-[#888]">TE</p>
                      <p className="font-bold text-[#302a52]">{item.te_grade}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#555]">
                    <span>Confidence: <strong>{item.confidence}</strong></span>
                    <span>{item.analyzed_at.slice(0, 10)}</span>
                  </div>

                  <div className="mt-auto grid grid-cols-3 gap-1.5 pt-2 border-t border-[#eeecea]">
                    <button
                      onClick={() => void openHeatmap(item)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#fff2ee] px-2 py-2 text-[11px] font-bold text-[#c84321] hover:bg-[#ffe4dc]"
                    >
                      <Flame size={12} />
                      Heatmap
                    </button>
                    <button
                      onClick={() => void openHistory(item)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#f3f1f8] px-2 py-2 text-[11px] font-bold text-[#302a52] hover:bg-[#e6e1f2]"
                    >
                      <History size={12} />
                      History ({item.prediction_count})
                    </button>
                    <button
                      onClick={() => void downloadPdf(item.embryo_id)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-50 px-2 py-2 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                    >
                      <FileDown size={12} />
                      PDF
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* GRAD-CAM HEATMAP MODAL */}
      {heatmapItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#eeecea] pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#302a52]">
                  Grad-CAM Explainability — Embryo #{heatmapItem.embryo_id} ({heatmapItem.embryo_grade})
                </h3>
                <p className="text-xs text-[#666]">
                  Original micrograph vs highlighted AI influence regions
                </p>
              </div>
              <button
                onClick={() => setHeatmapItem(null)}
                className="rounded-full p-2 hover:bg-[#f4f3f2]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="overflow-hidden rounded-2xl border border-[#e5e2df] bg-[#141122] p-2">
                <p className="mb-2 flex items-center gap-1 text-[11px] font-bold text-white/80">
                  <Eye size={13} /> Original Microscopy Image
                </p>
                <img
                  src={heatmapItem.image_url}
                  alt="Original"
                  className="aspect-square w-full rounded-xl object-contain"
                />
              </div>
              <div className="overflow-hidden rounded-2xl border border-[#e5e2df] bg-[#141122] p-2">
                <p className="mb-2 flex items-center gap-1 text-[11px] font-bold text-amber-300">
                  <Flame size={13} /> Grad-CAM Heatmap Overlay
                </p>
                {heatmapLoading ? (
                  <div className="flex aspect-square items-center justify-center text-xs text-white/70">
                    <Loader2 size={24} className="animate-spin mr-2" /> Generating Grad-CAM...
                  </div>
                ) : heatmapB64 ? (
                  <img
                    src={heatmapB64}
                    alt="Grad-CAM Heatmap"
                    className="aspect-square w-full rounded-xl object-contain"
                  />
                ) : (
                  <div className="flex aspect-square items-center justify-center text-xs text-white/70">
                    Unable to generate heatmap.
                  </div>
                )}
              </div>
            </div>

            <p className="rounded-xl bg-[#fafaf9] border border-[#eeecea] p-3 text-xs text-[#666]">
              <strong>Interpretability Note:</strong> Grad-CAM highlights image regions that influenced the EfficientNet-B0 output. It serves as an explainability aid for decision support — not proof of biological correctness.
            </p>
          </div>
        </div>
      )}

      {/* PREDICTION HISTORY MODAL */}
      {historyItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#eeecea] pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#302a52]">
                  Prediction History — Embryo #{historyItem.embryo_id}
                </h3>
                <p className="text-xs text-[#666]">
                  All AI evaluations logged for this embryo ({historyItem.patient_name})
                </p>
              </div>
              <button
                onClick={() => setHistoryItem(null)}
                className="rounded-full p-2 hover:bg-[#f4f3f2]"
              >
                <X size={20} />
              </button>
            </div>

            {historyLoading ? (
              <div className="py-10 text-center text-xs text-[#666]">
                <Loader2 size={20} className="mx-auto animate-spin" />
              </div>
            ) : historyRows.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#666]">
                No prediction history entries found.
              </p>
            ) : (
              <div className="max-h-[420px] overflow-y-auto space-y-2.5">
                {historyRows.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-2xl border border-[#e5e2df] bg-[#fafaf9] p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#302a52]">
                        Grade {h.embryo_grade} (EXP {h.exp_grade} / ICM {h.icm_grade} / TE {h.te_grade})
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${tierStyle(h.quality_tier)}`}>
                        {h.quality_tier}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-[#555]">
                      <span>Confidence: <strong>{h.overall_confidence}%</strong></span>
                      <span>Implantation: <strong>{h.implantation_chance}</strong></span>
                      <span>Model: {h.model_version}</span>
                      <span>{h.created_at}</span>
                    </div>
                    {h.notes && <p className="mt-1.5 text-[11px] text-[#666]">{h.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DoctorShell>
  );
}
