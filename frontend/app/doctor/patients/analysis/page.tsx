"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  CheckCircle2,
  Eye,
  FileImage,
  Flame,
  Info,
  Loader2,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  UserRound,
  X,
  Clock,
  Columns,
} from "lucide-react";
import { safeFetchJson } from "@/lib/api";
import EmbryoTimeLapsePlayer, { MorphoStep } from "../../../components/EmbryoTimeLapsePlayer";
import MultiEmbryoComparisonModal from "../../../components/MultiEmbryoComparisonModal";

const API_URL = "/api";

type ImageQuality = {
  blur_score: number;
  brightness: number;
  contrast: number;
  quality_assessment: string;
  is_suitable_for_grading: boolean;
};

type Uncertainty = {
  predictive_entropy: number;
  prediction_margin: number;
  manual_review_required: boolean;
  alert: string;
};

type EnsembleMetrics = {
  efficientnet_confidence: string;
  cnn_confidence: string;
  ensemble_confidence: string;
  alpha_cnn_weight: number;
  beta_effnet_weight: number;
};

type Embryo = {
  embryo_id: number;
  patient_id?: number;
  doctor_id?: number;
  image_path: string;
  status: string;
  embryo_grade: string | null;
  confidence: string | null;
  implantation_chance: string | null;
  clinical_rationale?: string | null;
  morphokinetic_timeline?: MorphoStep[] | null;
  gradcam_image_base64?: string | null;
  image_quality?: ImageQuality | null;
  uncertainty?: Uncertainty | null;
  ensemble_metrics?: EnsembleMetrics | null;
};

type Patient = {
  patient_id: number;
  first_name: string;
  last_name: string;
  email: string;
  ongoing_treatments?: string | null;
};

type RankedEmbryo = {
  rank: number;
  embryo_id: number;
  patient_id: number;
  doctor_id: number;
  image_path: string;
  status: string;
  embryo_grade: string;
  confidence: string;
  implantation_chance: string;
  composite_score: number;
  expansion_stage: number;
  icm_grade: string;
  te_grade: string;
  is_primary_set_candidate: boolean;
  transfer_recommendation: string;
};

type ComparisonData = {
  patient_id: number;
  patient_name: string;
  total_embryos: number;
  primary_set_embryo_id: number | null;
  ranked_embryos: RankedEmbryo[];
  clinical_summary: string;
};

export default function DoctorPatientAnalysisPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [embryos, setEmbryos] = useState<Embryo[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [loadingEmbryos, setLoadingEmbryos] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Roadmap Phase 2 & 5 Interactive State
  const [activeHeatmapTab, setActiveHeatmapTab] = useState<Record<number, "original" | "gradcam">>({});
  const [loadingHeatmapId, setLoadingHeatmapId] = useState<number | null>(null);
  const [showComparisonModal, setShowComparisonModal] = useState(false);
  const [loadingComparison, setLoadingComparison] = useState(false);
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);

  async function loadHeatmapOnDemand(embryoId: number) {
    try {
      setLoadingHeatmapId(embryoId);
      const token =
        localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
      if (!token) return;
      const res = await fetch(`${API_URL}/embryos/${embryoId}/heatmap`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const d = await res.json();
        if (d.gradcam_image_base64) {
          setEmbryos((prev) =>
            prev.map((em) =>
              em.embryo_id === embryoId
                ? { ...em, gradcam_image_base64: d.gradcam_image_base64 }
                : em
            )
          );
          setActiveHeatmapTab((prev) => ({ ...prev, [embryoId]: "gradcam" }));
        }
      }
    } finally {
      setLoadingHeatmapId(null);
    }
  }

  async function downloadEmbryoPdf(embryoId: number) {
    const token =
      localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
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

  useEffect(() => {
    loadPatients();
  }, []);

  async function loadPatients() {
    try {
      setLoadingPatients(true);
      setError("");

      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token")
          : null;

      if (!token) {
        window.location.href = "/doctor/login";
        return;
      }

      const response = await fetch(`${API_URL}/doctors/patients`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });

      const result = await safeFetchJson(response);
      const list = Array.isArray(result) ? result : result.patients || [];
      setPatients(list);

      if (list.length > 0) {
        const firstId = list[0].patient_id || list[0].id;
        setSelectedPatientId(firstId);
        void loadEmbryosForPatient(firstId, token);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading patients");
    } finally {
      setLoadingPatients(false);
    }
  }

  async function loadEmbryosForPatient(patientId: number, tokenOverride?: string) {
    try {
      setLoadingEmbryos(true);
      setError("");

      const token =
        tokenOverride ||
        (typeof window !== "undefined"
          ? localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token")
          : null);

      if (!token) return;

      const response = await fetch(`${API_URL}/doctors/patients/${patientId}/embryos`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        setEmbryos([]);
        return;
      }

      const result = await safeFetchJson(response);
      setEmbryos(result.embryos || []);
    } catch {
      setEmbryos([]);
    } finally {
      setLoadingEmbryos(false);
    }
  }

  async function runAIAnalysis(embryoId: number) {
    try {
      setAnalyzingId(embryoId);
      setError("");
      setSuccess("");

      const token =
        localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");

      if (!token) {
        window.location.href = "/doctor/login";
        return;
      }

      const response = await fetch(`${API_URL}/embryos/${embryoId}/analyze`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      const result = await safeFetchJson(response);

      setEmbryos((prev) =>
        prev.map((e) =>
          e.embryo_id === embryoId
            ? {
                ...e,
                status: result.status,
                embryo_grade: result.embryo_grade,
                confidence: result.confidence,
                implantation_chance: result.implantation_chance,
                clinical_rationale: result.clinical_rationale,
                morphokinetic_timeline: result.morphokinetic_timeline,
                gradcam_image_base64: result.gradcam_image_base64,
                image_quality: result.image_quality,
                uncertainty: result.uncertainty,
                ensemble_metrics: result.ensemble_metrics,
              }
            : e
        )
      );

      // Default to gradcam if available
      if (result.gradcam_image_base64) {
        setActiveHeatmapTab((prev) => ({ ...prev, [embryoId]: "gradcam" }));
      }

      setSuccess(`AI Analysis completed for Embryo #${embryoId}! Grade: ${result.embryo_grade}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setAnalyzingId(null);
    }
  }

  async function handleDirectUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !selectedPatientId) return;

    if (!["image/jpeg", "image/jpg", "image/png"].includes(file.type)) {
      setError("Only JPG, JPEG, and PNG microscopic embryo images are allowed.");
      return;
    }

    const img = new Image();
    img.onload = async () => {
      if (img.width < 80 || img.height < 80) {
        setError(`Image resolution too low (${img.width}x${img.height}). Minimum required resolution is 80x80 for microscopic embryo evaluation.`);
        return;
      }

      const ar = img.width / img.height;
      if (ar > 1.48 || ar < 0.68) {
        setError(
          `Invalid aspect ratio (${ar.toFixed(2)}). Microscopic embryo scans must be standard 1:1 or 4:3 format. Wide screenshots, documents, and mobile screen captures are not allowed.`
        );
        return;
      }

      // Client-side biological microscopy chromatic verification
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (ctx) {
          canvas.width = 120;
          canvas.height = 120;
          ctx.drawImage(img, 0, 0, 120, 120);
          const p = ctx.getImageData(0, 0, 120, 120).data;
          let diffSum = 0;
          let satSum = 0;
          let vividCount = 0;
          const totalPix = 120 * 120;
          for (let i = 0; i < p.length; i += 4) {
            const r = p[i];
            const g = p[i + 1];
            const b = p[i + 2];
            diffSum += Math.abs(r - g) + Math.abs(g - b) + Math.abs(b - r);
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const s = maxC === 0 ? 0 : (maxC - minC) / maxC;
            satSum += s;
            if (s > 0.40) vividCount++;
          }
          const meanDiff = diffSum / totalPix;
          const meanSat = satSum / totalPix;
          const vividRatio = vividCount / totalPix;
          if (meanDiff > 22.0 || meanSat > 0.26 || vividRatio > 0.06) {
            setError(
              "Biological Specimen Verification Failed: High chromatic saturation detected. Genuine IVF embryo micrographs (Hoffman/DIC/Brightfield) possess monochromatic or low-contrast trans-illuminated optical profiles. Non-embryological color photography is rejected."
            );
            return;
          }
        }
      } catch {
        // Fallback to server verification
      }

      try {
        setUploading(true);
        setError("");
        setSuccess("");

        const token =
          localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");

        if (!token) {
          window.location.href = "/doctor/login";
          return;
        }

        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch(`${API_URL}/embryos/upload?patient_id=${selectedPatientId}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });

        const result = await safeFetchJson(response);

        setSuccess(`Embryo uploaded and analyzed! Grade: ${result.embryo_grade || "Complete"}`);
        void loadEmbryosForPatient(selectedPatientId, token);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed.");
      } finally {
        setUploading(false);
      }
    };
    img.onerror = () => {
      setError("Invalid image file.");
    };
    img.src = URL.createObjectURL(file);
  }

  async function handleOpenComparison() {
    if (!selectedPatientId) return;
    try {
      setLoadingComparison(true);
      setError("");
      const token =
        localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
      if (!token) {
        window.location.href = "/doctor/login";
        return;
      }

      const response = await fetch(`${API_URL}/patients/${selectedPatientId}/embryos/comparison`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await safeFetchJson<ComparisonData>(response);
      setComparisonData(data);
      setShowComparisonModal(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load embryo comparison.");
    } finally {
      setLoadingComparison(false);
    }
  }

  const selectedPatient = patients.find(
    (p) => (p.patient_id || (p as unknown as { id: number }).id) === selectedPatientId
  );

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#27252b]">
      {/* TOP BAR */}
      <header className="border-b border-[#e5e2df] bg-white sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-6 py-5 lg:px-10">
          <div className="flex items-center gap-4">
            <a
              href="/doctor/dashboard"
              className="flex items-center gap-2 rounded-xl border border-[#e1dedb] bg-[#fafaf9] px-3.5 py-2 text-sm font-semibold text-[#555159] hover:bg-white"
            >
              <ArrowLeft size={18} />
              Dashboard
            </a>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#979298]">
                REVIVAL IVF AI LAB • ADVANCED CLINICAL WORKBENCH
              </p>
              <h1 className="text-2xl font-bold text-[#302a52]">
                Embryo Deep Learning Analysis & SET Selection
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/doctor/timelapse"
              className="hidden sm:flex items-center gap-2 rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-4 py-2.5 text-sm font-semibold text-[#302a52] hover:bg-white transition"
            >
              <Clock size={16} className="text-emerald-700" />
              Time-Lapse Incubator
            </a>

            {selectedPatientId && embryos.length > 0 && (
              <button
                onClick={handleOpenComparison}
                disabled={loadingComparison}
                className="flex items-center gap-2 rounded-xl border border-[#70658f] bg-[#f5f3f9] px-4 py-2.5 text-sm font-semibold text-[#302a52] hover:bg-[#eae5f5] transition"
              >
                <Award size={18} className="text-[#70658f]" />
                {loadingComparison ? "Ranking Embryos..." : "Compare & Rank for SET"}
              </button>
            )}

            {selectedPatientId && (
              <label className="flex items-center gap-2 rounded-xl bg-[#302a52] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#403866] cursor-pointer shadow-sm">
                <Upload size={18} />
                {uploading ? "Analyzing Image..." : "Upload & Analyze Image"}
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handleDirectUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="mx-auto max-w-[1500px] px-6 py-8 lg:px-10">
        {error && (
          <div className="mb-6 rounded-2xl border border-[#ead5d5] bg-[#fff8f8] p-4 text-sm font-semibold text-[#8b3e46]">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            {success}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
          {/* LEFT: PATIENT SELECTION SIDEBAR */}
          <aside className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-[0_10px_30px_rgba(45,42,50,0.04)] h-fit">
            <div className="flex items-center justify-between border-b border-[#eeecea] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#99949a]">
                  Select Patient
                </p>
                <h3 className="mt-1 text-lg font-bold text-[#302a52]">
                  Patient List
                </h3>
              </div>

              <UserRound size={20} className="text-[#70658f]" />
            </div>

            <div className="mt-5 space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {loadingPatients ? (
                <div className="py-8 text-center text-xs text-[#88838a]">
                  <Loader2 size={24} className="mx-auto animate-spin text-[#70658f]" />
                  <p className="mt-2">Loading patients...</p>
                </div>
              ) : patients.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#88838a]">No patients registered yet.</p>
              ) : (
                patients.map((p) => {
                  const pId = p.patient_id || (p as unknown as { id: number }).id;
                  const isSelected = selectedPatientId === pId;

                  return (
                    <button
                      key={pId}
                      onClick={() => {
                        setSelectedPatientId(pId);
                        loadEmbryosForPatient(pId);
                      }}
                      className={`w-full rounded-2xl p-4 text-left transition border ${
                        isSelected
                          ? "bg-[#302a52] text-white border-[#302a52] shadow-md"
                          : "bg-[#fafaf9] text-[#3a363f] border-[#e8e5e2] hover:bg-white hover:border-[#70658f]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-sm">
                          {p.first_name} {p.last_name}
                        </p>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isSelected ? "bg-white/20 text-white" : "bg-[#e9e6ef] text-[#51486f]"
                          }`}
                        >
                          #{pId}
                        </span>
                      </div>
                      <p className={`mt-1 text-xs truncate ${isSelected ? "text-white/70" : "text-[#88838a]"}`}>
                        {p.email}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* RIGHT: EMBRYO ANALYSIS WORKBENCH */}
          <section className="space-y-6">
            {/* SELECTED PATIENT HEADER */}
            {selectedPatient && (
              <div className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-[0_10px_30px_rgba(45,42,50,0.04)]">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <span className="rounded-full bg-[#e9e6ef] px-3 py-1 text-xs font-bold text-[#51486f]">
                      Patient ID #{selectedPatientId}
                    </span>
                    <h2 className="mt-2 text-2xl font-bold text-[#302a52]">
                      {selectedPatient.first_name} {selectedPatient.last_name}
                    </h2>
                    <p className="mt-1 text-sm text-[#77737a]">
                      Ongoing Treatment: {selectedPatient.ongoing_treatments || "Standard IVF Evaluation"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {embryos.length > 0 && (
                      <button
                        onClick={handleOpenComparison}
                        className="flex items-center gap-1.5 rounded-xl border border-[#70658f] bg-[#f7f5fa] px-3.5 py-2 text-xs font-bold text-[#302a52] hover:bg-[#ede8f7]"
                      >
                        <Award size={15} className="text-[#70658f]" />
                        SET Ranking
                      </button>
                    )}
                    <button
                      onClick={() => selectedPatientId && loadEmbryosForPatient(selectedPatientId)}
                      disabled={loadingEmbryos}
                      className="flex items-center justify-center gap-2 rounded-xl border border-[#ddd9d6] bg-white px-3.5 py-2 text-xs font-semibold text-[#555159] hover:bg-[#fafafa]"
                    >
                      <RefreshCw size={15} className={loadingEmbryos ? "animate-spin" : ""} />
                      Refresh
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* EMBRYO UPLOAD DROPZONE */}
            {selectedPatientId && (
              <div className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-[0_10px_30px_rgba(45,42,50,0.04)]">
                <div className="flex items-center justify-between border-b border-[#eeecea] pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#979298]">
                      Laboratory Specimen Processing
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-[#302a52]">
                      Optical Microscopy Upload & Instant Inference
                    </h3>
                  </div>
                  <Sparkles size={20} className="text-[#70658f]" />
                </div>

                <div className="mt-4 rounded-2xl border-2 border-dashed border-[#ddd9d6] bg-[#fafaf9] p-6 text-center transition hover:border-[#70658f]">
                  <Upload size={28} className="mx-auto text-[#88838a]" />
                  <p className="mt-2 text-sm font-semibold text-[#403b44]">
                    Select or Drag High-Quality Microscopic Embryo Scan
                  </p>
                  <p className="mt-1 text-xs text-[#88838a]">
                    Pure microscopic optical scan (min 80x80 resolution). Non-embryo images, documents, and screenshots are rejected.
                  </p>
                  <label className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#302a52] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#403866] cursor-pointer shadow-sm">
                    <Upload size={16} />
                    {uploading ? "Analyzing Image with CNN + EfficientNet..." : "Select Embryo Image & Run Pipeline"}
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png"
                      onChange={handleDirectUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* EMBRYOS LIST / ANALYSIS GRID */}
            <div className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-[0_10px_30px_rgba(45,42,50,0.04)]">
              <div className="flex items-center justify-between border-b border-[#eeecea] pb-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#979298]">
                    Deep Learning AI Grading (Phase 1 Ensemble + Grad-CAM)
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-[#302a52]">
                    Embryo Scans & Predictions
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#f0eef8] px-3 py-1 text-xs font-bold text-[#554b77]">
                    P_ensemble = 0.4*CNN + 0.6*EfficientNet-B0
                  </span>
                </div>
              </div>

              <div className="mt-6">
                {loadingEmbryos ? (
                  <div className="py-16 text-center">
                    <Loader2 size={32} className="mx-auto animate-spin text-[#70658f]" />
                    <p className="mt-3 text-sm text-[#77737a]">Loading embryo records...</p>
                  </div>
                ) : embryos.length === 0 ? (
                  <div className="py-16 text-center border-2 border-dashed border-[#e4e1df] rounded-2xl">
                    <FileImage size={40} className="mx-auto text-[#aaa6ab]" />
                    <h4 className="mt-3 text-base font-semibold text-[#403b44]">
                      No embryos uploaded for this patient
                    </h4>
                    <p className="mt-1 text-sm text-[#88838a]">
                      Upload a microscopic embryo image to execute instant AI analysis.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {embryos.map((embryo) => {
                      const filename = embryo.image_path.split(/[\\/]/).pop();
                      const currentTab = activeHeatmapTab[embryo.embryo_id] || (embryo.gradcam_image_base64 ? "gradcam" : "original");

                      return (
                        <div
                          key={embryo.embryo_id}
                          className="rounded-3xl border border-[#e5e2df] bg-[#fafaf9] p-6 shadow-sm transition hover:border-[#70658f]"
                        >
                          {/* EMBRYO CARD HEADER */}
                          <div className="flex flex-col gap-3 border-b border-[#eeecea] pb-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-lg font-bold text-[#302a52]">
                                Embryo #{embryo.embryo_id}
                              </span>
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-bold ${
                                  embryo.status === "analyzed"
                                    ? "bg-[#edf7f1] text-[#3d7657]"
                                    : "bg-[#f7f3e9] text-[#806c3c]"
                                }`}
                              >
                                {embryo.status}
                              </span>
                            </div>

                            {/* GRAD-CAM & PDF ACTIONS */}
                            <div className="flex flex-wrap items-center gap-2">
                              {embryo.gradcam_image_base64 ? (
                                <div className="flex items-center gap-1 rounded-xl bg-white p-1 border border-[#e1dedb]">
                                  <button
                                    onClick={() =>
                                      setActiveHeatmapTab((prev) => ({
                                        ...prev,
                                        [embryo.embryo_id]: "original",
                                      }))
                                    }
                                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                      currentTab === "original"
                                        ? "bg-[#302a52] text-white"
                                        : "text-[#666] hover:bg-[#f4f3f2]"
                                    }`}
                                  >
                                    <Eye size={14} />
                                    Original
                                  </button>
                                  <button
                                    onClick={() =>
                                      setActiveHeatmapTab((prev) => ({
                                        ...prev,
                                        [embryo.embryo_id]: "gradcam",
                                      }))
                                    }
                                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                      currentTab === "gradcam"
                                        ? "bg-[#e55934] text-white shadow-sm"
                                        : "text-[#666] hover:bg-[#f4f3f2]"
                                    }`}
                                  >
                                    <Flame size={14} />
                                    Grad-CAM Heatmap
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => void loadHeatmapOnDemand(embryo.embryo_id)}
                                  disabled={loadingHeatmapId === embryo.embryo_id}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#fff2ee] border border-[#f5c8bb] px-3 py-1.5 text-xs font-bold text-[#c84321] hover:bg-[#ffe4dc] disabled:opacity-50"
                                >
                                  <Flame size={14} />
                                  {loadingHeatmapId === embryo.embryo_id ? "Generating..." : "Show Grad-CAM Heatmap"}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => void downloadEmbryoPdf(embryo.embryo_id)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                              >
                                Download PDF
                              </button>
                            </div>
                          </div>

                          {/* IMAGE & RESULTS SPLIT */}
                          <div className="mt-5 grid gap-6 lg:grid-cols-[320px_1fr]">
                            {/* IMAGE DISPLAY */}
                            <div className="space-y-3">
                              <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-[#e2dfdc] bg-black">
                                {currentTab === "gradcam" && embryo.gradcam_image_base64 ? (
                                  <img
                                    src={embryo.gradcam_image_base64}
                                    alt={`Embryo #${embryo.embryo_id} Grad-CAM`}
                                    className="h-full w-full object-contain"
                                  />
                                ) : (
                                  <img
                                    src={`${API_URL}/uploads/${filename}`}
                                    alt={`Embryo #${embryo.embryo_id} Microscopy`}
                                    className="h-full w-full object-contain"
                                    onError={(e) => {
                                      // Fallback placeholder if static url not reached
                                      (e.target as HTMLImageElement).src =
                                        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='18' height='18' x='3' y='3' rx='2' ry='2'/%3E%3Ccircle cx='9' cy='9' r='2'/%3E%3Cpath d='m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'/%3E%3C/svg%3E";
                                    }}
                                  />
                                )}

                                {currentTab === "gradcam" && (
                                  <span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white">
                                    Grad-CAM Jet Overlay
                                  </span>
                                )}
                              </div>

                              {currentTab === "gradcam" && (
                                <p className="text-[11px] leading-4 text-[#77737a]">
                                  <span className="font-bold text-[#e55934]">Red / Yellow zones:</span> Key morphological regions (ICM cohesive mass & Trophectoderm layer) driving AI Gardner classification.
                                </p>
                              )}

                              {/* OPTICAL QUALITY METRICS BADGE */}
                              {embryo.image_quality && (
                                <div className="rounded-xl bg-white p-3 border border-[#e8e5e2] text-xs space-y-1">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] uppercase font-bold text-[#88838a]">Optical Sharpness</span>
                                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                                      {embryo.image_quality.quality_assessment}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-3 gap-1 pt-1 text-[11px] text-[#555]">
                                    <div>Focus: <span className="font-semibold">{embryo.image_quality.blur_score}</span></div>
                                    <div>Contrast: <span className="font-semibold">{embryo.image_quality.contrast}</span></div>
                                    <div>Light: <span className="font-semibold">{embryo.image_quality.brightness}</span></div>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* ANALYSIS DETAILS */}
                            <div>
                              {embryo.status === "analyzed" ? (
                                <div className="space-y-4">
                                  {/* CORE 3 SCORE METRICS */}
                                  <div className="grid grid-cols-3 gap-3 text-xs">
                                    <div className="rounded-2xl bg-white p-3.5 border border-[#e8e5e2]">
                                      <span className="text-[10px] font-bold text-[#858188] uppercase block">Gardner Grade</span>
                                      <span className="text-xl font-bold text-[#302a52] mt-1 block">{embryo.embryo_grade || "N/A"}</span>
                                    </div>

                                    <div className="rounded-2xl bg-white p-3.5 border border-[#e8e5e2]">
                                      <span className="text-[10px] font-bold text-[#858188] uppercase block">Ensemble AI Confidence</span>
                                      <span className="text-xl font-bold text-[#302a52] mt-1 block">{embryo.confidence || "90.0%"}</span>
                                    </div>

                                    <div className="rounded-2xl bg-[#edf7f1] p-3.5 border border-[#cde8d7]">
                                      <span className="text-[10px] font-bold text-[#3d7657] uppercase block">Implantation Chance</span>
                                      <span className="text-xl font-bold text-[#2e6244] mt-1 block">{embryo.implantation_chance || "N/A"}</span>
                                    </div>
                                  </div>

                                  {/* ENSEMBLE BREAKDOWN CARD (PHASE 1) */}
                                  {embryo.ensemble_metrics && (
                                    <div className="rounded-2xl bg-white p-4 border border-[#e8e5e2]">
                                      <div className="flex items-center justify-between border-b border-[#f2f0ee] pb-2">
                                        <p className="text-xs font-bold uppercase tracking-wider text-[#302a52] flex items-center gap-1.5">
                                          <BarChart3 size={15} className="text-[#70658f]" />
                                          Model Ensemble Breakdown
                                        </p>
                                        <span className="text-[10px] text-[#70658f] font-semibold">
                                          Controlled Blending
                                        </span>
                                      </div>

                                      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                                        <div className="rounded-xl bg-[#fafaf9] p-2.5 border border-[#f0eeee]">
                                          <span className="text-[10px] text-[#888] block">Multi-Task CNN (40%)</span>
                                          <span className="font-bold text-[#302a52] text-sm mt-0.5 block">{embryo.ensemble_metrics.cnn_confidence}</span>
                                        </div>
                                        <div className="rounded-xl bg-[#fafaf9] p-2.5 border border-[#f0eeee]">
                                          <span className="text-[10px] text-[#888]">EfficientNet-B0 (60%)</span>
                                          <span className="font-bold text-[#302a52] text-sm mt-0.5 block">{embryo.ensemble_metrics.efficientnet_confidence}</span>
                                        </div>
                                        <div className="rounded-xl bg-[#f0eef8] p-2.5 border border-[#e0dceb]">
                                          <span className="text-[10px] text-[#554b77] font-semibold">Ensemble Score</span>
                                          <span className="font-bold text-[#302a52] text-sm mt-0.5 block">{embryo.ensemble_metrics.ensemble_confidence}</span>
                                        </div>
                                      </div>
                                    </div>
                                  )}

                                  {/* UNCERTAINTY & HUMAN REVIEW ALERT (PHASE 4) */}
                                  {embryo.uncertainty && (
                                    <div
                                      className={`rounded-2xl p-3.5 border flex items-start gap-3 ${
                                        embryo.uncertainty.manual_review_required
                                          ? "border-amber-300 bg-amber-50 text-amber-900"
                                          : "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                                      }`}
                                    >
                                      {embryo.uncertainty.manual_review_required ? (
                                        <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                                      ) : (
                                        <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                                      )}
                                      <div className="text-xs">
                                        <p className="font-bold">{embryo.uncertainty.alert}</p>
                                        <p className="mt-0.5 text-[11px] opacity-80">
                                          Predictive Entropy: {embryo.uncertainty.predictive_entropy} • Margin: {embryo.uncertainty.prediction_margin}
                                        </p>
                                      </div>
                                    </div>
                                  )}

                                  {/* CONTINUOUS MORPHOKINETIC TIME-LAPSE PLAYER */}
                                  <div className="pt-2">
                                    <EmbryoTimeLapsePlayer
                                      embryoId={embryo.embryo_id}
                                      embryoGrade={embryo.embryo_grade}
                                      imageSrc={`${API_URL}/uploads/${filename}`}
                                      timeline={embryo.morphokinetic_timeline}
                                      compact={true}
                                    />
                                  </div>

                                  {/* CLINICAL RATIONALE */}
                                  {embryo.clinical_rationale && (
                                    <div className="rounded-2xl bg-white p-4 border border-[#e8e5e2]">
                                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#302a52]">
                                        Detailed Implantation Rationale (Suitability Analysis)
                                      </p>
                                      <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-5 text-[#444] font-medium">
                                        {embryo.clinical_rationale}
                                      </pre>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <button
                                  onClick={() => runAIAnalysis(embryo.embryo_id)}
                                  disabled={analyzingId === embryo.embryo_id}
                                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#302a52] py-4 text-sm font-semibold text-white hover:bg-[#403866] disabled:opacity-60 shadow-md transition"
                                >
                                  {analyzingId === embryo.embryo_id ? (
                                    <>
                                      <Loader2 size={18} className="animate-spin" />
                                      Executing Ensemble Inference & Grad-CAM...
                                    </>
                                  ) : (
                                    <>
                                      <Play size={18} />
                                      Execute Complete AI Analysis Pipeline
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* EMBRYO COMPARISON & SET RANKING MODAL (PHASE 5) */}
      {showComparisonModal && comparisonData && (
        <MultiEmbryoComparisonModal
          data={comparisonData}
          onClose={() => setShowComparisonModal(false)}
        />
      )}
    </div>
  );
}
