"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Columns,
  FileImage,
  FileVideo,
  HeartPulse,
  ImageIcon,
  Layers,
  Menu,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Upload,
  Users,
  Video,
  X,
} from "lucide-react";
import EmbryoTimeLapsePlayer, {
  DevelopmentalStageItem,
  MorphoStep,
} from "../../components/EmbryoTimeLapsePlayer";
import MultiEmbryoComparisonModal, {
  ComparisonData,
} from "../../components/MultiEmbryoComparisonModal";

const API_URL = "/api";

type Patient = {
  patient_id?: number;
  id?: number;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  ongoing_treatments?: string | null;
};

type Embryo = {
  embryo_id: number;
  patient_id?: number;
  doctor_id?: number;
  image_path: string;
  filename?: string;
  image_url?: string;
  status: string;
  embryo_grade: string | null;
  confidence: string | null;
  implantation_chance: string | null;
  clinical_rationale?: string | null;
  morphokinetic_timeline?: MorphoStep[] | null;
};

type SequenceResponse = {
  status: string;
  embryo_id: number;
  embryo_code: string;
  patient_id: number;
  doctor_id: number;
  embryo_grade: string;
  confidence: string;
  implantation_chance: string;
  video_url: string | null;
  incubator_telemetry: {
    chamber: string;
    temperature: string;
    co2: string;
    o2: string;
    ph: string;
    humidity: string;
    incubation_status: string;
  };
  stages: DevelopmentalStageItem[];
};

type ExtractedFrame = {
  frame_id: number;
  frame_number: number;
  video_timestamp_sec: number;
  capture_timestamp: string | null;
  developmental_hours: number;
  image_url: string;
  predicted_grade: string | null;
  exp_grade: string | null;
  icm_grade: string | null;
  te_grade: string | null;
  confidence: number | null;
  stage_label: string | null;
};

type TimeLapseSessionData = {
  session_id: number;
  patient_id: number;
  embryo_id: number;
  development_start_day: number;
  culture_start_time: string | null;
  video_filename: string | null;
  video_url: string | null;
  file_size_bytes: number;
  video_fps: number;
  video_duration_sec: number;
  frame_interval_sec: number;
  total_frames_extracted: number;
  ai_grade: string | null;
  ai_confidence: string | null;
  temporal_score: number | null;
  temporal_stage_prediction: string | null;
  temporal_model_status: string | null;
  doctor_observations: string | null;
  final_clinical_review: string | null;
  frames: ExtractedFrame[];
};

const STAGE_DEFAULTS = [
  {
    day_number: 1,
    approx_day: "Day 1",
    stage_name: "Fertilization and pronuclear observation",
    stage_label: "Zygote",
    defaultHours: 18.2,
    defaultCapture: "Day 1 08:30 (+18.2h)",
  },
  {
    day_number: 2,
    approx_day: "Day 2",
    stage_name: "Early cleavage",
    stage_label: "Cleavage",
    defaultHours: 26.4,
    defaultCapture: "Day 2 16:45 (+26.4h)",
  },
  {
    day_number: 3,
    approx_day: "Day 3",
    stage_name: "Further cleavage",
    stage_label: "8 cell",
    defaultHours: 54.2,
    defaultCapture: "Day 3 20:30 (+54.2h)",
  },
  {
    day_number: 4,
    approx_day: "Day 4",
    stage_name: "Compaction and morula",
    stage_label: "Morula",
    defaultHours: 81.6,
    defaultCapture: "Day 4 23:50 (+81.6h)",
  },
  {
    day_number: 5,
    approx_day: "Day 5",
    stage_name: "Blastocyst development",
    stage_label: "Blastocyst",
    defaultHours: 112.0,
    defaultCapture: "Day 5 02:15 (+112.0h)",
  },
  {
    day_number: 6,
    approx_day: "Day 6",
    stage_name: "Expanded or hatching blastocyst",
    stage_label: "Expanded",
    defaultHours: 120.5,
    defaultCapture: "Day 6 10:40 (+120.5h)",
  },
  {
    day_number: 7,
    approx_day: "Day 7",
    stage_name: "Further blastocyst development",
    stage_label: "Day 7 Blastocyst",
    defaultHours: 148.0,
    defaultCapture: "Day 7 14:00 (+148.0h)",
  },
];

export default function DoctorTimelapseWorkbenchPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const playerSectionRef = useRef<HTMLDivElement>(null);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [embryos, setEmbryos] = useState<Embryo[]>([]);
  const [selectedEmbryoId, setSelectedEmbryoId] = useState<number>(1);

  const [sequenceData, setSequenceData] = useState<SequenceResponse | null>(null);
  const [loadingSequence, setLoadingSequence] = useState(false);
  const [loadingPatients, setLoadingPatients] = useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Per-day form state for developmental image uploads
  const [stageFiles, setStageFiles] = useState<Record<number, File | null>>({});
  const [stageCaptureTimes, setStageCaptureTimes] = useState<Record<number, string>>({
    1: "Day 1 08:30 (+18.2h)",
    2: "Day 2 16:45 (+26.4h)",
    3: "Day 3 20:30 (+54.2h)",
    4: "Day 4 23:50 (+81.6h)",
    5: "Day 5 02:15 (+112.0h)",
    6: "Day 6 10:40 (+120.5h)",
  });
  const [stageHours, setStageHours] = useState<Record<number, string>>({
    1: "18.2",
    2: "26.4",
    3: "54.2",
    4: "81.6",
    5: "112.0",
    6: "120.5",
  });
  const [uploadingDay, setUploadingDay] = useState<number | null>(null);

  // Separate video upload state (/upload-video)
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  // OpenCV frame extraction + EfficientNet-B0 + Temporal LSTM session state
  const [cultureStartTime, setCultureStartTime] = useState<string>(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });
  const [frameIntervalSec, setFrameIntervalSec] = useState<string>("60");
  const [developmentStartDay, setDevelopmentStartDay] = useState<string>("1");
  const [activeSession, setActiveSession] = useState<TimeLapseSessionData | null>(null);
  const [activeFrameIdx, setActiveFrameIdx] = useState<number>(0);
  const [doctorObservations, setDoctorObservations] = useState<string>("");
  const [finalClinicalReview, setFinalClinicalReview] = useState<string>("");
  const [savingReview, setSavingReview] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Multi-embryo comparison modal
  const [showComparisonModal, setShowComparisonModal] = useState(false);
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);
  const [loadingComparison, setLoadingComparison] = useState(false);

  useEffect(() => {
    loadPatients();
  }, []);

  useEffect(() => {
    if (selectedEmbryoId) {
      void loadDevelopmentalSequence(selectedEmbryoId);
    }
  }, [selectedEmbryoId]);

  async function loadPatients() {
    try {
      setLoadingPatients(true);
      setError("");

      const token =
        localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");

      if (!token) {
        window.location.href = "/doctor/login";
        return;
      }

      const res = await fetch(`${API_URL}/doctors/patients`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Unable to fetch patient roster.");
      const list = await res.json();
      const patientList = Array.isArray(list) ? list : list.patients || [];
      setPatients(patientList);

      if (patientList.length > 0) {
        const firstId = patientList[0].patient_id || patientList[0].id;
        setSelectedPatientId(firstId);
        await loadPatientEmbryos(firstId, token);
      } else {
        await loadDevelopmentalSequence(1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading patients.");
    } finally {
      setLoadingPatients(false);
    }
  }

  async function loadPatientEmbryos(patientId: number, tokenOverride?: string) {
    try {
      setError("");
      const token =
        tokenOverride ||
        localStorage.getItem("doctor_token") ||
        sessionStorage.getItem("doctor_token");

      if (!token) return;

      const res = await fetch(`${API_URL}/doctors/patients/${patientId}/embryos`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        setEmbryos([]);
        return;
      }

      const data = await res.json();
      const list: Embryo[] = data.embryos || (Array.isArray(data) ? data : []);
      setEmbryos(list);

      if (list.length > 0) {
        setSelectedEmbryoId(list[0].embryo_id);
      }
    } catch {
      setEmbryos([]);
    }
  }

  async function loadDevelopmentalSequence(embryoId: number) {
    try {
      setLoadingSequence(true);
      const token =
        localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");

      const res = await fetch(`${API_URL}/embryos/${embryoId}/developmental-sequence`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!res.ok) {
        setSequenceData(null);
        return;
      }

      const data: SequenceResponse = await res.json();
      setSequenceData(data);

      // Populate capture times and hours from DB if available
      if (data.stages) {
        const nextTimes: Record<number, string> = { ...stageCaptureTimes };
        const nextHours: Record<number, string> = { ...stageHours };
        data.stages.forEach((st) => {
          if (st.capture_time) nextTimes[st.day_number] = st.capture_time;
          if (st.hours) nextHours[st.day_number] = String(st.hours);
        });
        setStageCaptureTimes(nextTimes);
        setStageHours(nextHours);
      }

      if (data.video_url) {
        const vUrl = data.video_url.startsWith("/api")
          ? data.video_url
          : `/api${data.video_url}`;
        setVideoPreviewUrl(vUrl);
      } else {
        setVideoPreviewUrl(null);
      }

      // Also fetch latest OpenCV + EfficientNet-B0 + LSTM timelapse session
      const sessRes = await fetch(`${API_URL}/embryos/${embryoId}/timelapse-sessions`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (sessRes.ok) {
        const sessJson = await sessRes.json();
        const latest: TimeLapseSessionData | null = sessJson.latest_session || null;
        setActiveSession(latest);
        setActiveFrameIdx(0);
        setDoctorObservations(latest?.doctor_observations || "");
        setFinalClinicalReview(latest?.final_clinical_review || "");
      } else {
        setActiveSession(null);
      }
    } catch (err) {
      console.error("Failed to load sequence:", err);
    } finally {
      setLoadingSequence(false);
    }
  }

  async function handlePatientChange(pId: number) {
    setSelectedPatientId(pId);
    await loadPatientEmbryos(pId);
  }

  async function handleStageImageUpload(dayNumber: number) {
    const file = stageFiles[dayNumber];
    if (!file) {
      setError(`Please select an actual microscopy image file for Day ${dayNumber}.`);
      return;
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (["mp4", "webm", "avi", "mov", "mkv"].includes(ext)) {
      setError(
        "Do not send a video through the image-sequence endpoint. Use the dedicated Video Upload section (/upload-video) below."
      );
      return;
    }

    const captureTime = stageCaptureTimes[dayNumber]?.trim();
    if (!captureTime) {
      setError(`Capture timestamp is required for Day ${dayNumber}.`);
      return;
    }

    try {
      setUploadingDay(dayNumber);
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
      formData.append("day_number", String(dayNumber));
      formData.append("capture_time", captureTime);
      formData.append("hours", stageHours[dayNumber] || "18.2");

      const res = await fetch(
        `${API_URL}/embryos/${selectedEmbryoId}/developmental-sequence`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.detail || "Failed to upload developmental stage image.");
      }

      setSuccess(
        `Day ${dayNumber} (${data.stage_label}) micrograph uploaded with timestamp "${captureTime}".`
      );
      setStageFiles((prev) => ({ ...prev, [dayNumber]: null }));
      await loadDevelopmentalSequence(selectedEmbryoId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingDay(null);
    }
  }

  async function handleSeparateVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (["png", "jpg", "jpeg", "webp", "bmp"].includes(ext)) {
      setError(
        "Static image files cannot be sent to /upload-video. Please upload individual stage images in the Day 1 – Day 6 section above."
      );
      return;
    }

    if (!["mp4", "webm", "avi", "mov", "mkv"].includes(ext)) {
      setError("Supported video formats: .mp4, .webm, .avi, .mov");
      return;
    }

    try {
      setUploadingVideo(true);
      setError("");
      setSuccess("");
      setVideoFile(file);

      const token =
        localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
      if (!token) {
        window.location.href = "/doctor/login";
        return;
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("embryo_id", String(selectedEmbryoId));
      if (selectedPatientId) {
        formData.append("patient_id", String(selectedPatientId));
      }
      formData.append("culture_start_time", cultureStartTime);
      formData.append("frame_interval_sec", frameIntervalSec || "60");
      formData.append("development_start_day", developmentStartDay || "1");
      formData.append("max_frames", "24");

      const res = await fetch(`${API_URL}/upload-video`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.detail || "Video upload failed.");
      }

      const vUrl = data.video_url.startsWith("/api")
        ? data.video_url
        : `/api${data.video_url}`;
      setVideoPreviewUrl(vUrl);
      if (data.session) {
        setActiveSession(data.session);
        setActiveFrameIdx(0);
        setDoctorObservations(data.session.doctor_observations || "");
        setFinalClinicalReview(data.session.final_clinical_review || "");
      }
      setSuccess(
        data.message || `Video "${file.name}" uploaded, frames extracted via OpenCV, and analyzed.`
      );
      await loadDevelopmentalSequence(selectedEmbryoId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Video upload failed.");
    } finally {
      setUploadingVideo(false);
    }
  }

  async function handleSaveClinicalReview() {
    if (!activeSession) return;
    try {
      setSavingReview(true);
      setError("");
      setSuccess("");
      const token =
        localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
      if (!token) {
        window.location.href = "/doctor/login";
        return;
      }
      const res = await fetch(
        `${API_URL}/timelapse/sessions/${activeSession.session_id}/review`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            doctor_observations: doctorObservations,
            final_clinical_review: finalClinicalReview,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.detail || "Failed to save clinical review.");
      if (data.session) setActiveSession(data.session);
      setSuccess("Doctor observations and final clinical review saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save review.");
    } finally {
      setSavingReview(false);
    }
  }

  async function handleDownloadPdfReport() {
    try {
      setDownloadingPdf(true);
      setError("");
      const token =
        localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
      if (!token) {
        window.location.href = "/doctor/login";
        return;
      }
      const sessionQuery = activeSession ? `?session_id=${activeSession.session_id}` : "";
      const res = await fetch(
        `${API_URL}/embryos/${selectedEmbryoId}/report/pdf${sessionQuery}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) throw new Error("Failed to generate PDF clinical report.");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Revival_IVF_Embryo_${String(selectedEmbryoId).padStart(3, "0")}_Report.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setSuccess("Clinical PDF report downloaded.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF download failed.");
    } finally {
      setDownloadingPdf(false);
    }
  }

  async function handleOpenComparison() {
    if (!selectedPatientId) return;
    try {
      setLoadingComparison(true);
      setError("");
      const token =
        localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
      if (!token) return;

      const res = await fetch(
        `${API_URL}/doctors/patients/${selectedPatientId}/embryos/comparison`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!res.ok) throw new Error("Failed to load side-by-side comparison matrix.");
      const cData = await res.json();
      setComparisonData(cData);
      setShowComparisonModal(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load comparison.");
    } finally {
      setLoadingComparison(false);
    }
  }

  function handleLoadEmbryoIntoPlayer(embId: number) {
    setError("");
    setSelectedEmbryoId(embId);
    void loadDevelopmentalSequence(embId);
    setSuccess(`Loaded EMB-${String(embId).padStart(3, "0")} into the Time-Lapse Player.`);
    playerSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const activeEmbryo = embryos.find((e) => e.embryo_id === selectedEmbryoId) || embryos[0];
  const activeEmbryoFilename = activeEmbryo?.image_path
    ? activeEmbryo.image_path.split(/[\\/]/).pop()
    : "";
  const activeEmbryoFallbackImg =
    activeEmbryo?.image_url ||
    (activeEmbryoFilename ? `/api/uploads/${activeEmbryoFilename}` : null);
  const selectedPatient = patients.find(
    (p) => (p.patient_id || p.id) === selectedPatientId
  );

  const embryoCode = sequenceData?.embryo_code || `EMB-${String(selectedEmbryoId).padStart(3, "0")}`;

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#27252b]">
      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/20 lg:hidden print:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed bottom-0 left-0 top-0 z-50 w-[280px] border-r border-[#e6e3e1] bg-white transition-transform duration-300 print:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex h-full flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between border-b border-[#eeecea] pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#70658f]">
                  Clinical Portal
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#302a52]">
                  REVIVAL IVF
                </h1>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="rounded-xl p-2 text-[#777] hover:bg-[#f3f2f0] lg:hidden"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="mt-6 space-y-1">
              <a
                href="/doctor/dashboard"
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#5e5a63] hover:bg-[#f3f2f0]"
              >
                <BarChart3 size={18} />
                Dashboard
              </a>
              <a
                href="/doctor/patients"
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#5e5a63] hover:bg-[#f3f2f0]"
              >
                <Users size={18} />
                Patients
              </a>
              <a
                href="/doctor/embryos"
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#5e5a63] hover:bg-[#f3f2f0]"
              >
                <ImageIcon size={18} />
                Embryo Gallery
              </a>
              <a
                href="/doctor/timelapse"
                className="flex items-center gap-3 rounded-xl bg-[#302a52] px-4 py-3 text-sm font-semibold text-white shadow-sm"
              >
                <Clock size={18} />
                Incubator Time-Lapse
              </a>
              <a
                href="/doctor/reports"
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#5e5a63] hover:bg-[#f3f2f0]"
              >
                <Activity size={18} />
                Clinical Reports
              </a>
            </nav>
          </div>

          <div className="rounded-2xl border border-[#eeecea] bg-[#fafaf9] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#302a52]">
              <HeartPulse size={15} className="text-emerald-600" />
              <span>EmbryoScope+ Online</span>
            </div>
            <p className="mt-1 text-[11px] leading-4 text-[#777]">
              Closed tri-gas culture monitoring Day 1 – Day 6/7 with automated timestamps.
            </p>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="lg:pl-[280px]">
        {/* HEADER */}
        <header className="sticky top-0 z-30 flex h-[80px] items-center justify-between border-b border-[#e6e3e1] bg-white/95 px-5 backdrop-blur-md sm:px-8 print:hidden">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-[#555] hover:bg-[#f3f2f0] lg:hidden"
            >
              <Menu size={22} />
            </button>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8b878c]">
                Incubator Stage Workflow & Time-Lapse Microscopy
              </p>
              <h2 className="text-xl font-bold text-[#302a52]">
                Embryo Culture Trajectory (Day 1 – Day 6/7)
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {embryos.length >= 2 && (
              <button
                onClick={handleOpenComparison}
                disabled={loadingComparison}
                className="flex items-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 transition"
              >
                <Columns size={15} />
                {loadingComparison ? "Loading..." : `Compare (${embryos.length})`}
              </button>
            )}
            <button
              onClick={() => typeof window !== "undefined" && window.print()}
              className="flex items-center gap-2 rounded-xl border border-[#ddd9d6] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#444] hover:bg-[#fafaf9] transition shadow-xs"
            >
              <Printer size={15} />
              Print Log
            </button>
          </div>
        </header>

        {/* BODY */}
        <main className="mx-auto max-w-7xl space-y-8 p-5 sm:p-8 lg:p-10">
          {/* INCUBATOR TELEMETRY BANNER */}
          <section className="overflow-hidden rounded-3xl border border-[#3f3868] bg-linear-to-r from-[#1c182c] via-[#2a2448] to-[#1a162b] p-6 text-white shadow-xl">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Incubator Chamber #4 • Active Culture Telemetry
                  </span>
                </div>
                <h3 className="text-2xl font-bold tracking-tight text-white">
                  Embryo ID: <span className="text-emerald-300 font-mono">{embryoCode}</span>
                </h3>
                <p className="text-xs text-white/75 max-w-2xl leading-relaxed">
                  Undisturbed tri-gas incubation workflow tracking Day 1 fertilization through Day 6–7 blastocyst expansion with recorded micrograph timestamps.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
                  <p className="text-[10px] font-bold uppercase text-white/50">Core Temp</p>
                  <p className="font-mono text-lg font-bold text-white">37.0°C</p>
                  <p className="text-[10px] text-emerald-400 font-semibold">± 0.05°C Stable</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
                  <p className="text-[10px] font-bold uppercase text-white/50">CO₂ Tri-Gas</p>
                  <p className="font-mono text-lg font-bold text-white">6.0%</p>
                  <p className="text-[10px] text-emerald-400 font-semibold">pH 7.28 Optimal</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
                  <p className="text-[10px] font-bold uppercase text-white/50">O₂ Reduced</p>
                  <p className="font-mono text-lg font-bold text-white">5.0%</p>
                  <p className="text-[10px] text-emerald-400 font-semibold">Physiological</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
                  <p className="text-[10px] font-bold uppercase text-white/50">Specimen</p>
                  <p className="font-mono text-lg font-bold text-emerald-300">{embryoCode}</p>
                  <p className="text-[10px] text-white/60">Well #04</p>
                </div>
              </div>
            </div>
          </section>

          {/* PATIENT & EMBRYO SELECTOR */}
          <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-[0_8px_30px_rgba(45,42,50,0.04)]">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                <div className="w-full sm:w-64">
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#8b878c]">
                    Patient Roster
                  </label>
                  <select
                    value={selectedPatientId || ""}
                    onChange={(e) => handlePatientChange(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3.5 py-2.5 text-xs font-bold text-[#302a52] outline-none focus:border-[#70658f]"
                  >
                    {patients.map((p) => {
                      const pId = p.patient_id || p.id || 0;
                      return (
                        <option key={pId} value={pId}>
                          Patient #{pId} • {p.first_name} {p.last_name}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="w-full sm:w-72">
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#8b878c]">
                    Embryo ID
                  </label>
                  <select
                    value={selectedEmbryoId}
                    onChange={(e) => setSelectedEmbryoId(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3.5 py-2.5 text-xs font-bold text-[#302a52] outline-none focus:border-[#70658f]"
                  >
                    {embryos.length > 0 ? (
                      embryos.map((emb) => (
                        <option key={emb.embryo_id} value={emb.embryo_id}>
                          EMB-{String(emb.embryo_id).padStart(3, "0")} • Grade {emb.embryo_grade || "Pending"}
                        </option>
                      ))
                    ) : (
                      <option value={1}>EMB-001 (Primary Specimen)</option>
                    )}
                  </select>
                </div>
              </div>

              <button
                onClick={() => loadDevelopmentalSequence(selectedEmbryoId)}
                disabled={loadingSequence}
                className="flex items-center gap-2 rounded-xl border border-[#ddd9d6] bg-white px-4 py-2.5 text-xs font-bold text-[#302a52] hover:bg-[#fafaf9] transition"
              >
                <RefreshCw size={14} className={loadingSequence ? "animate-spin" : ""} />
                Refresh Sequence
              </button>
            </div>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                <AlertTriangle size={15} className="shrink-0" />
                {error}
              </div>
            )}

            {success && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                <CheckCircle2 size={15} className="shrink-0" />
                {success}
              </div>
            )}
          </section>

          {/* 1. WORKING TIME-LAPSE PLAYER */}
          <section ref={playerSectionRef} className="scroll-mt-24">
            <EmbryoTimeLapsePlayer
              embryoId={selectedEmbryoId}
              embryoCode={embryoCode}
              embryoGrade={sequenceData?.embryo_grade || activeEmbryo?.embryo_grade || "5AA"}
              imageSrc={activeEmbryoFallbackImg}
              videoUrl={videoPreviewUrl}
              sequenceStages={sequenceData?.stages || null}
              title={`${embryoCode} Incubator Time-Lapse Player (Day 1 – Day 6/7)`}
            />
          </section>

          {/* 2. INCUBATOR DEVELOPMENTAL STAGE WORKFLOW TABLE */}
          <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgba(45,42,50,0.04)]">
            <div className="border-b border-[#eeecea] pb-4">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#f0eef8] px-3 py-1 text-xs font-bold text-[#70658f]">
                  Incubator Stage Workflow
                </span>
              </div>
              <h3 className="mt-2 text-xl font-bold text-[#302a52]">
                Approximate Day &amp; Developmental Stage Timeline
              </h3>
              <p className="mt-1 text-xs text-[#77737a]">
                Standard clinical progression checkpoints inside the EmbryoScope incubator for {embryoCode}.
              </p>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#eeecea] bg-[#fafaf9] text-[11px] font-bold uppercase tracking-wider text-[#70658f]">
                    <th className="px-4 py-3">Approximate Day</th>
                    <th className="px-4 py-3">Developmental Stage</th>
                    <th className="px-4 py-3">Stage Label</th>
                    <th className="px-4 py-3">Target Timing</th>
                    <th className="px-4 py-3">Recorded Capture Time</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eeecea]">
                  {(sequenceData?.stages || STAGE_DEFAULTS.map((d) => ({
                    day_number: d.day_number,
                    approx_day: d.approx_day,
                    stage_name: d.stage_name,
                    stage_label: d.stage_label,
                    hours: d.defaultHours,
                    capture_time: null,
                    uploaded: false,
                    image_url: null,
                    landmark_code: "",
                  }))).map((st) => (
                    <tr key={st.day_number} className="hover:bg-[#fafaf9] transition">
                      <td className="px-4 py-3.5 font-bold text-[#302a52]">{st.approx_day}</td>
                      <td className="px-4 py-3.5 font-medium text-[#444]">{st.stage_name}</td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-lg bg-[#f0eef8] px-2.5 py-1 font-semibold text-[#302a52]">
                          {st.stage_label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[#666]">+{st.hours}h</td>
                      <td className="px-4 py-3.5 font-mono text-emerald-700 font-semibold">
                        {st.capture_time || "Awaiting capture"}
                      </td>
                      <td className="px-4 py-3.5">
                        {st.uploaded ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                            <CheckCircle2 size={12} /> Captured
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                            <Clock size={12} /> Pending
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 3. DEVELOPMENTAL IMAGES SEQUENCE UPLOADER (DAY 1 - DAY 6) */}
          <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgba(45,42,50,0.04)]">
            <div className="flex flex-col gap-3 border-b border-[#eeecea] pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#302a52] px-3 py-1 font-mono text-xs font-bold text-white">
                    Embryo ID: {embryoCode}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    Image-Sequence Endpoint
                  </span>
                </div>
                <h3 className="mt-2 text-xl font-bold text-[#302a52]">
                  Developmental Images &amp; Capture Timestamps
                </h3>
                <p className="mt-1 text-xs text-[#77737a]">
                  Illustrative interface only; actual image files and timestamps are required for each stage.
                  Do not upload videos here—use the dedicated <code className="rounded bg-gray-100 px-1 py-0.5 font-mono text-[#302a52]">/upload-video</code> section below.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {STAGE_DEFAULTS.map((cfg) => {
                const dbStage = sequenceData?.stages?.find(
                  (s) => s.day_number === cfg.day_number
                );
                const previewImgUrl = dbStage?.image_url
                  ? dbStage.image_url.startsWith("/api")
                    ? dbStage.image_url
                    : `/api${dbStage.image_url}`
                  : null;
                const selectedFile = stageFiles[cfg.day_number];
                const isUploading = uploadingDay === cfg.day_number;

                return (
                  <div
                    key={cfg.day_number}
                    className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                      dbStage?.uploaded
                        ? "border-emerald-300 bg-[#f9fdfa]"
                        : "border-[#e4e1df] bg-[#fafaf9]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-[#302a52]">
                          {cfg.approx_day} – {cfg.stage_label}
                        </h4>
                        {dbStage?.uploaded ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            Saved ✓
                          </span>
                        ) : (
                          <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-600">
                            Empty
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#777]">{cfg.stage_name}</p>

                      {/* IMAGE PREVIEW */}
                      <div className="mt-3 flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border border-[#dedad6] bg-black">
                        {selectedFile ? (
                          <img
                            src={URL.createObjectURL(selectedFile)}
                            alt="Selected preview"
                            className="h-full w-full object-contain"
                          />
                        ) : previewImgUrl ? (
                          <img
                            src={previewImgUrl}
                            alt={`${cfg.approx_day} ${cfg.stage_label}`}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <div className="flex flex-col items-center text-white/50">
                            <FileImage size={24} />
                            <span className="mt-1 text-[10px]">No micrograph uploaded</span>
                          </div>
                        )}
                      </div>

                      {/* CAPTURE TIME & HOURS */}
                      <div className="mt-3 space-y-2.5">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#666]">
                            Capture Time (Required)
                          </label>
                          <input
                            type="text"
                            value={stageCaptureTimes[cfg.day_number] || ""}
                            onChange={(e) =>
                              setStageCaptureTimes((prev) => ({
                                ...prev,
                                [cfg.day_number]: e.target.value,
                              }))
                            }
                            placeholder={cfg.defaultCapture}
                            className="mt-1 w-full rounded-lg border border-[#d8d4d1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#302a52] outline-none focus:border-[#70658f]"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#666]">
                            Hours Post-ICSI
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            value={stageHours[cfg.day_number] || String(cfg.defaultHours)}
                            onChange={(e) =>
                              setStageHours((prev) => ({
                                ...prev,
                                [cfg.day_number]: e.target.value,
                              }))
                            }
                            className="mt-1 w-full rounded-lg border border-[#d8d4d1] bg-white px-2.5 py-1.5 font-mono text-xs text-[#302a52] outline-none focus:border-[#70658f]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* FILE PICKER + UPLOAD BUTTON */}
                    <div className="mt-4 flex flex-col gap-2">
                      <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#70658f] bg-white px-3 py-2 text-xs font-semibold text-[#302a52] hover:bg-[#f5f3fa] transition">
                        <Upload size={14} />
                        <span className="truncate">
                          {selectedFile ? selectedFile.name : "Choose Image File"}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/bmp"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            setStageFiles((prev) => ({ ...prev, [cfg.day_number]: f }));
                          }}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => handleStageImageUpload(cfg.day_number)}
                        disabled={isUploading || !selectedFile}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-[#302a52] py-2 text-xs font-bold text-white shadow-xs hover:bg-[#433b6e] disabled:cursor-not-allowed disabled:opacity-50 transition"
                      >
                        {isUploading ? "Uploading..." : `Upload Day ${cfg.day_number} & Timestamp`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 4. SEPARATE DEDICATED VIDEO UPLOAD SECTION (/upload-video) */}
          <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgba(45,42,50,0.04)]">
            <div className="border-b border-[#eeecea] pb-5">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-amber-100 px-3 py-1 font-mono text-xs font-bold text-amber-900">
                  Dedicated Endpoint: POST /upload-video
                </span>
              </div>
              <h3 className="mt-2 text-xl font-bold text-[#302a52]">
                Actual Time-Lapse Video Recording Upload
              </h3>
              <p className="mt-1 text-xs text-[#77737a]">
                For actual video uploads (.mp4, .webm, .avi, .mov), this section submits directly to the separate{" "}
                <code className="rounded bg-gray-100 px-1 py-0.5 font-mono text-[#302a52]">/upload-video</code>{" "}
                endpoint. Videos are never sent through the image-sequence endpoint.
              </p>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              {/* VIDEO UPLOAD DROPZONE & CONFIGURATION */}
              <div className="flex flex-col justify-between rounded-2xl border-2 border-dashed border-[#d8d4d1] bg-[#fafaf9] p-6 hover:bg-[#f5f4f3] transition">
                <div className="grid gap-3 sm:grid-cols-3 text-left mb-5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#666]">
                      Culture Start Time
                    </label>
                    <input
                      type="datetime-local"
                      value={cultureStartTime}
                      onChange={(e) => setCultureStartTime(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#d8d4d1] bg-white px-2.5 py-1.5 text-xs text-[#302a52] outline-none focus:border-[#70658f]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#666]">
                      Start Day
                    </label>
                    <select
                      value={developmentStartDay}
                      onChange={(e) => setDevelopmentStartDay(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#d8d4d1] bg-white px-2.5 py-1.5 text-xs text-[#302a52] outline-none focus:border-[#70658f]"
                    >
                      {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                        <option key={d} value={String(d)}>
                          Day {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#666]">
                      Frame Interval (sec)
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={frameIntervalSec}
                      onChange={(e) => setFrameIntervalSec(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#d8d4d1] bg-white px-2.5 py-1.5 font-mono text-xs text-[#302a52] outline-none focus:border-[#70658f]"
                    />
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#302a52] text-white shadow-md">
                    <FileVideo size={22} />
                  </div>
                  <h4 className="mt-3 text-sm font-bold text-[#302a52]">
                    Upload Time-Lapse Video for {embryoCode}
                  </h4>
                  <p className="mt-1 max-w-xs text-xs text-[#88838a]">
                    OpenCV extracts frames automatically &amp; runs EfficientNet-B0 + Temporal LSTM.
                  </p>
                  <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 transition">
                    <Video size={15} />
                    <span>{uploadingVideo ? "Extracting Frames & Analyzing..." : "Select Video File (.mp4/.webm/.avi)"}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/x-msvideo"
                      onChange={handleSeparateVideoUpload}
                      disabled={uploadingVideo}
                      className="hidden"
                    />
                  </label>
                  {videoFile && (
                    <p className="mt-3 text-xs font-semibold text-emerald-700">
                      Selected: {videoFile.name}
                    </p>
                  )}
                </div>
              </div>

              {/* VIDEO PLAYER PREVIEW */}
              <div className="flex flex-col justify-center rounded-2xl border border-[#e4e1df] bg-black p-4">
                {videoPreviewUrl ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-white/80">
                      <span className="font-bold text-emerald-400">
                        Recorded Time-Lapse Stream ({embryoCode})
                      </span>
                      <span className="font-mono text-[10px]">/upload-video</span>
                    </div>
                    <video
                      src={videoPreviewUrl}
                      controls
                      className="h-60 w-full rounded-xl bg-black object-contain"
                    />
                  </div>
                ) : (
                  <div className="flex h-60 flex-col items-center justify-center text-white/50">
                    <Video size={36} />
                    <p className="mt-2 text-xs font-medium">
                      No video recording uploaded yet for {embryoCode}.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* 4B. OPENCV EXTRACTED FRAMES VIEWER, TEMPORAL AI & DOCTOR PDF REPORT */}
          <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgba(45,42,50,0.04)]">
            <div className="flex flex-col gap-3 border-b border-[#eeecea] pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-indigo-100 px-3 py-1 font-mono text-xs font-bold text-indigo-900">
                    OpenCV Frame Extraction + EfficientNet-B0 + Temporal LSTM
                  </span>
                  {activeSession && (
                    <span className="rounded-full bg-emerald-100 px-3 py-1 font-mono text-xs font-bold text-emerald-800">
                      Session #{activeSession.session_id} • {activeSession.total_frames_extracted} Frames
                    </span>
                  )}
                </div>
                <h3 className="mt-2 text-xl font-bold text-[#302a52]">
                  Extracted Frame-by-Frame Viewer &amp; Clinical Review
                </h3>
                <p className="mt-1 text-xs text-[#77737a]">
                  Inspect individual frames extracted from the time-lapse video, review per-frame EfficientNet-B0 (EXP / ICM / TE) &amp; Temporal LSTM outputs, record observations, and download the clinical PDF report.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadPdfReport}
                disabled={downloadingPdf}
                className="inline-flex items-center gap-2 rounded-xl bg-[#302a52] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#433b6e] disabled:opacity-50 transition"
              >
                <Printer size={15} />
                {downloadingPdf ? "Generating PDF..." : "Download PDF Report"}
              </button>
            </div>

            {activeSession && activeSession.frames && activeSession.frames.length > 0 ? (
              <div className="mt-6 space-y-6">
                {/* AI SUMMARY STRIP */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-[#e5e2df] bg-[#fafaf9] p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#666]">
                      EfficientNet-B0 Grade
                    </span>
                    <div className="mt-1 text-2xl font-extrabold text-[#302a52]">
                      {activeSession.ai_grade || "N/A"}
                    </div>
                    <div className="text-xs text-[#77737a]">
                      Confidence: {activeSession.ai_confidence || "N/A"}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#e5e2df] bg-[#fafaf9] p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#666]">
                      Temporal LSTM Score
                    </span>
                    <div className="mt-1 text-2xl font-extrabold text-emerald-700">
                      {activeSession.temporal_score ?? "N/A"} / 100
                    </div>
                    <div className="text-xs text-[#77737a]">
                      {activeSession.temporal_stage_prediction || "Sequence analyzed"}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#e5e2df] bg-[#fafaf9] p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#666]">
                      Video Metadata
                    </span>
                    <div className="mt-1 text-sm font-bold text-[#302a52]">
                      {activeSession.video_duration_sec}s @ {activeSession.video_fps} fps
                    </div>
                    <div className="text-xs text-[#77737a]">
                      Interval: {activeSession.frame_interval_sec}s • {activeSession.total_frames_extracted} frames
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#e5e2df] bg-[#fafaf9] p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#666]">
                      Culture Start
                    </span>
                    <div className="mt-1 text-sm font-bold text-[#302a52]">
                      Day {activeSession.development_start_day}
                    </div>
                    <div className="text-xs text-[#77737a] truncate">
                      {activeSession.culture_start_time || "Baseline"}
                    </div>
                  </div>
                </div>

                {activeSession.temporal_model_status && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                    <strong>Model Architecture Note:</strong> {activeSession.temporal_model_status}
                  </div>
                )}

                {/* FRAME-BY-FRAME VIEWER */}
                {(() => {
                  const curFrame =
                    activeSession.frames[activeFrameIdx] || activeSession.frames[0];
                  const frameUrl = curFrame.image_url.startsWith("/api")
                    ? curFrame.image_url
                    : `/api${curFrame.image_url}`;
                  return (
                    <div className="grid gap-6 lg:grid-cols-12">
                      <div className="lg:col-span-7 rounded-2xl border border-[#e4e1df] bg-black p-4">
                        <div className="mb-2 flex items-center justify-between text-xs text-white/80">
                          <span className="font-mono font-bold text-emerald-400">
                            Frame #{curFrame.frame_number} / {activeSession.frames.length}
                          </span>
                          <span className="font-mono">
                            Video: {curFrame.video_timestamp_sec}s • Dev: +{curFrame.developmental_hours}h
                          </span>
                        </div>
                        <img
                          src={frameUrl}
                          alt={`Frame ${curFrame.frame_number}`}
                          className="h-72 w-full rounded-xl bg-black object-contain"
                        />
                        <div className="mt-3 flex items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => setActiveFrameIdx((i) => Math.max(0, i - 1))}
                            disabled={activeFrameIdx === 0}
                            className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-40"
                          >
                            Prev Frame
                          </button>
                          <input
                            type="range"
                            min={0}
                            max={activeSession.frames.length - 1}
                            value={activeFrameIdx}
                            onChange={(e) => setActiveFrameIdx(Number(e.target.value))}
                            className="w-full accent-emerald-500"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setActiveFrameIdx((i) =>
                                Math.min(activeSession.frames.length - 1, i + 1)
                              )
                            }
                            disabled={activeFrameIdx >= activeSession.frames.length - 1}
                            className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-40"
                          >
                            Next Frame
                          </button>
                        </div>
                      </div>

                      <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-[#e5e2df] bg-[#fafaf9] p-5">
                        <div className="space-y-3">
                          <h4 className="text-sm font-bold text-[#302a52]">
                            Frame #{curFrame.frame_number} Telemetry &amp; AI Grading
                          </h4>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="rounded-lg bg-white p-2.5 border border-[#e5e2df]">
                              <div className="text-[10px] text-[#77737a] uppercase font-bold">Capture Time</div>
                              <div className="font-semibold text-[#302a52]">{curFrame.capture_timestamp || "N/A"}</div>
                            </div>
                            <div className="rounded-lg bg-white p-2.5 border border-[#e5e2df]">
                              <div className="text-[10px] text-[#77737a] uppercase font-bold">Stage</div>
                              <div className="font-semibold text-[#302a52]">{curFrame.stage_label || "N/A"}</div>
                            </div>
                            <div className="rounded-lg bg-white p-2.5 border border-[#e5e2df]">
                              <div className="text-[10px] text-[#77737a] uppercase font-bold">Gardner (EXP/ICM/TE)</div>
                              <div className="font-mono font-bold text-emerald-700">
                                {curFrame.predicted_grade || "N/A"} (EXP {curFrame.exp_grade}, ICM {curFrame.icm_grade}, TE {curFrame.te_grade})
                              </div>
                            </div>
                            <div className="rounded-lg bg-white p-2.5 border border-[#e5e2df]">
                              <div className="text-[10px] text-[#77737a] uppercase font-bold">Confidence</div>
                              <div className="font-mono font-bold text-[#302a52]">
                                {curFrame.confidence != null ? `${curFrame.confidence}%` : "N/A"}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* DOCTOR OBSERVATIONS & FINAL CLINICAL REVIEW */}
                        <div className="mt-4 space-y-3 border-t border-[#e5e2df] pt-4">
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#666]">
                              Doctor / Embryologist Observations
                            </label>
                            <textarea
                              rows={2}
                              value={doctorObservations}
                              onChange={(e) => setDoctorObservations(e.target.value)}
                              placeholder="Enter morphology, cleavage symmetry, fragmentation notes..."
                              className="mt-1 w-full rounded-lg border border-[#d8d4d1] bg-white px-3 py-2 text-xs text-[#302a52] outline-none focus:border-[#70658f]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#666]">
                              Final Clinical Review &amp; Decision
                            </label>
                            <textarea
                              rows={2}
                              value={finalClinicalReview}
                              onChange={(e) => setFinalClinicalReview(e.target.value)}
                              placeholder="e.g. Recommended for Day 5 Single Embryo Transfer / Vitrification..."
                              className="mt-1 w-full rounded-lg border border-[#d8d4d1] bg-white px-3 py-2 text-xs text-[#302a52] outline-none focus:border-[#70658f]"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={handleSaveClinicalReview}
                            disabled={savingReview}
                            className="w-full rounded-xl bg-emerald-700 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 transition"
                          >
                            {savingReview ? "Saving Clinical Review..." : "Save Observations & Clinical Review"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* THUMBNAIL STRIP */}
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {activeSession.frames.map((fr, idx) => {
                    const tUrl = fr.image_url.startsWith("/api")
                      ? fr.image_url
                      : `/api${fr.image_url}`;
                    return (
                      <button
                        key={fr.frame_id || fr.frame_number}
                        type="button"
                        onClick={() => setActiveFrameIdx(idx)}
                        className={`flex-shrink-0 rounded-xl border p-1.5 text-left transition ${
                          idx === activeFrameIdx
                            ? "border-[#302a52] bg-[#f5f3fa] ring-2 ring-[#302a52]/30"
                            : "border-[#e5e2df] bg-white hover:bg-[#fafaf9]"
                        }`}
                      >
                        <img
                          src={tUrl}
                          alt={`Frame ${fr.frame_number}`}
                          className="h-14 w-20 rounded-lg bg-black object-contain"
                        />
                        <div className="mt-1 font-mono text-[10px] font-bold text-[#302a52]">
                          #{fr.frame_number} • +{fr.developmental_hours}h
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-[#d8d4d1] bg-[#fafaf9] p-8 text-center">
                <p className="text-sm font-semibold text-[#302a52]">
                  No extracted video frame session yet for {embryoCode}.
                </p>
                <p className="mt-1 text-xs text-[#77737a]">
                  Upload a time-lapse video above to automatically extract frames via OpenCV, run EfficientNet-B0 + Temporal LSTM, and enable the frame-by-frame viewer. You can still download the current Embryo PDF Report using the button above.
                </p>
              </div>
            )}
          </section>

          {/* 5. MULTI-EMBRYO SPECIMEN LIST (IF MULTIPLE) */}
          {embryos.length >= 2 && (
            <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgba(45,42,50,0.04)]">
              <div className="flex flex-col gap-3 border-b border-[#eeecea] pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-xl font-bold text-[#302a52]">
                    Patient Embryo Specimens ({embryos.length})
                  </h3>
                  <p className="mt-1 text-xs text-[#77737a]">
                    Click &ldquo;Load Time-Lapse Player&rdquo; on any embryo to inspect its Day 1 – Day 6 trajectory.
                  </p>
                </div>
                <button
                  onClick={handleOpenComparison}
                  disabled={loadingComparison}
                  className="flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 transition"
                >
                  <Columns size={15} />
                  Open Comparison Matrix
                </button>
              </div>

              <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {embryos.map((emb, idx) => {
                  const eFilename = emb.image_path ? emb.image_path.split(/[\\/]/).pop() : "";
                  const eImgSrc = emb.image_url || (eFilename ? `/api/uploads/${eFilename}` : undefined);

                  return (
                    <div
                      key={emb.embryo_id}
                      className={`rounded-2xl border p-5 transition ${
                        emb.embryo_id === selectedEmbryoId
                          ? "border-[#302a52] bg-[#f8f7fb] ring-2 ring-[#302a52]/20"
                          : "border-[#e5e2df] bg-white"
                      }`}
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="font-mono text-sm font-bold text-[#302a52]">
                          EMB-{String(emb.embryo_id).padStart(3, "0")}
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                          Rank #{idx + 1} • Grade {emb.embryo_grade || "4AA"}
                        </span>
                      </div>

                      <div className="mb-4 h-40 w-full overflow-hidden rounded-xl border border-[#e4e1df] bg-black">
                        {eImgSrc ? (
                          <img
                            src={eImgSrc}
                            alt={`EMB-${emb.embryo_id}`}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-white/50">
                            No scan available
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleLoadEmbryoIntoPlayer(emb.embryo_id)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#302a52] py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#433b6e] transition"
                      >
                        <Clock size={14} />
                        Load Time-Lapse Player
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* FULL-SCREEN MULTI-EMBRYO COMPARISON MODAL */}
      {showComparisonModal && comparisonData && (
        <MultiEmbryoComparisonModal
          data={comparisonData}
          onClose={() => setShowComparisonModal(false)}
        />
      )}
    </div>
  );
}
