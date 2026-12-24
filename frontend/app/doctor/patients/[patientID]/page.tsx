"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Columns,
  FileImage,
  Loader2,
  Play,
  Sparkles,
  Upload,
  UserRound,
  X,
  Trash2,
  AlertTriangle,
  ShieldAlert,
} from "lucide-react";
import EmbryoTimeLapsePlayer, {
  DevelopmentalStageItem,
  MorphoStep,
} from "../../../components/EmbryoTimeLapsePlayer";
import MultiEmbryoComparisonModal, { ComparisonData } from "../../../components/MultiEmbryoComparisonModal";

interface Embryo {
  embryo_id: number;
  image_path: string;
  filename?: string;
  image_url?: string;
  status: string;
  embryo_grade: string | null;
  confidence: string | null;
  implantation_chance: string | null;
  morphokinetic_timeline?: MorphoStep[] | null;
  clinical_rationale?: string | null;
}

interface PatientData {
  patient: {
    patient_id: number;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    dob: string;
    gender: string;
    blood_group: string | null;
    medical_history: string | null;
    ongoing_treatments: string | null;
    current_medications: string | null;
    doctor_notes: string | null;
    emergency_contact_name: string | null;
    emergency_contact_phone: string | null;
  };
  embryo_count: number;
  embryos: Embryo[];
}

export default function PatientEmbryosPage() {
  const params = useParams();
  const router = useRouter();

  const patientID = params?.patientID;

  const [data, setData] = useState<PatientData | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [savingMedical, setSavingMedical] = useState(false);
  const [medicalMessage, setMedicalMessage] = useState("");
  const [medicalError, setMedicalError] = useState("");

  // Multi-embryo comparison & Time-lapse state
  const [showComparisonModal, setShowComparisonModal] = useState(false);
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);
  const [loadingComparison, setLoadingComparison] = useState(false);
  const [activeTimelapseId, setActiveTimelapseId] = useState<number | null>(null);
  const [activeSequenceStages, setActiveSequenceStages] = useState<DevelopmentalStageItem[] | null>(null);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!activeTimelapseId) {
      setActiveSequenceStages(null);
      setActiveVideoUrl(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/embryos/${activeTimelapseId}/developmental-sequence`)
      .then((res) => (res.ok ? res.json() : null))
      .then((seq) => {
        if (cancelled || !seq) return;
        setActiveSequenceStages(seq.stages || null);
        if (seq.video_url) {
          setActiveVideoUrl(
            seq.video_url.startsWith("/api") ? seq.video_url : `/api${seq.video_url}`
          );
        } else {
          setActiveVideoUrl(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setActiveSequenceStages(null);
          setActiveVideoUrl(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeTimelapseId]);

  // Patient deletion state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingPatient, setDeletingPatient] = useState(false);

  useEffect(() => {
    if (!patientID) return;

    const fetchEmbryos = async () => {
      try {
        setLoading(true);
        setError("");

        const token =
          localStorage.getItem("doctor_token") ||
          sessionStorage.getItem("doctor_token");

        if (!token) {
          router.push("/doctor/login");
          return;
        }

        const response = await fetch(
          `/api/doctors/patients/${patientID}/embryos`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.detail || "Unable to load embryos"
          );
        }

        setData(result);
      } catch (err) {
        console.error(err);

        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Unable to load embryos");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchEmbryos();
  }, [patientID, router]);

  const analyzeEmbryo = async (embryoID: number) => {
    try {
      const token =
        localStorage.getItem("doctor_token") ||
        sessionStorage.getItem("doctor_token");

      if (!token) {
        router.push("/doctor/login");
        return;
      }

      setAnalyzing(embryoID);

      const response = await fetch(
        `/api/embryos/${embryoID}/analyze`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Analysis failed"
        );
      }

      setData((previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          embryos: previous.embryos.map((embryo) =>
            embryo.embryo_id === embryoID
              ? {
                  ...embryo,
                  status: result.status,
                  embryo_grade: result.embryo_grade,
                  confidence: result.confidence,
                  implantation_chance:
                    result.implantation_chance,
                }
              : embryo
          ),
        };
      });
    } catch (err) {
      console.error(err);

      if (err instanceof Error) {
        alert(err.message);
      } else {
        alert("Analysis failed");
      }
    } finally {
      setAnalyzing(null);
    }
  };

  const goToUpload = () => {
    if (!data) return;

    router.push(
      `/doctor/upload?patient_id=${data.patient.patient_id}`
    );
  };

  const handleOpenComparison = async () => {
    if (!patientID) return;
    try {
      setLoadingComparison(true);
      setError("");
      const token =
        localStorage.getItem("doctor_token") ||
        sessionStorage.getItem("doctor_token");
      if (!token) {
        router.push("/doctor/login");
        return;
      }
      const response = await fetch(
        `/api/patients/${patientID}/embryos/comparison`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      if (!response.ok) {
        throw new Error("Unable to fetch embryo comparison matrix.");
      }
      const compData = await response.json();
      setComparisonData(compData);
      setShowComparisonModal(true);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to load embryo comparison.");
    } finally {
      setLoadingComparison(false);
    }
  };

  const handleDeletePatient = async () => {
    if (!patientID) return;
    try {
      setDeletingPatient(true);
      const token =
        localStorage.getItem("doctor_token") ||
        sessionStorage.getItem("doctor_token");
      if (!token) {
        router.push("/doctor/login");
        return;
      }
      const response = await fetch(`/api/doctors/patients/${patientID}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.detail || "Unable to delete patient.");
      }
      router.push("/doctor/patients");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete patient.");
    } finally {
      setDeletingPatient(false);
    }
  };

  const saveMedicalInformation = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const token =
      localStorage.getItem("doctor_token") ||
      sessionStorage.getItem("doctor_token");

    if (!token || !data) {
      router.push("/doctor/login");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const medicalHistory = String(formData.get("medical_history") || "");
    const treatmentType = String(formData.get("treatment_type") || "");
    const treatmentDetails = String(formData.get("treatment_details") || "");
    const ongoingTreatments = treatmentType
      ? `${treatmentType}${treatmentDetails ? " - " + treatmentDetails : ""}`
      : String(formData.get("ongoing_treatments") || "");
    const currentMedications = String(
      formData.get("current_medications") || ""
    );
    const doctorNotes = String(formData.get("doctor_notes") || "");
    const emergencyContactName = String(formData.get("emergency_contact_name") || "");
    const emergencyContactPhone = String(formData.get("emergency_contact_phone") || "");

    setSavingMedical(true);
    setMedicalError("");
    setMedicalMessage("");

    try {
      const response = await fetch(
        `/api/doctors/patients/${data.patient.patient_id}/medical`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            medical_history: medicalHistory || null,
            ongoing_treatments: ongoingTreatments || null,
            current_medications: currentMedications || null,
            doctor_notes: doctorNotes || null,
            emergency_contact_name: emergencyContactName || null,
            emergency_contact_phone: emergencyContactPhone || null,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Unable to save medical information."
        );
      }

      setData((previous) =>
        previous
          ? {
              ...previous,
              patient: {
                ...previous.patient,
                medical_history: result.patient.medical_history,
                ongoing_treatments: result.patient.ongoing_treatments,
                current_medications: result.patient.current_medications,
                doctor_notes: result.patient.doctor_notes,
                emergency_contact_name: result.patient.emergency_contact_name,
                emergency_contact_phone: result.patient.emergency_contact_phone,
              },
            }
          : previous
      );
      setMedicalMessage("Medical information and ongoing treatment updated successfully.");
    } catch (err) {
      setMedicalError(
        err instanceof Error
          ? err.message
          : "Unable to save medical information."
      );
    } finally {

      setSavingMedical(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f7f8] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 text-[#70658f] animate-spin" />

          <p className="text-slate-600">
            Loading embryo information...
          </p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#f7f7f8] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <h1 className="text-xl font-bold text-slate-800 mb-3">
            Unable to Load Embryos
          </h1>

          <p className="text-slate-500 mb-6">
            {error || "No patient information found."}
          </p>

          <button
            onClick={() => router.back()}
            className="px-5 py-3 rounded-xl bg-[#302a52] text-white hover:bg-[#403866]"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#27252b]">

      {/* HEADER */}

      <header className="border-b border-[#e6e3e1] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-5">

          <button
            onClick={() => router.back()}
            className="mb-5 flex items-center gap-2 text-[#77737a] hover:text-[#302a52]"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Patient
          </button>

          <div className="flex items-center justify-between gap-6">

            {/* PATIENT */}

            <div className="flex items-center gap-4">

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e9e6ef]">
                <UserRound className="h-7 w-7 text-[#51486f]" />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-[#302a52]">
                  {data.patient.first_name}{" "}
                  {data.patient.last_name}
                </h1>

                <p className="text-[#969197]">
                  Patient ID: #{data.patient.patient_id}
                </p>
              </div>

            </div>

            {/* RIGHT SIDE */}

            <div className="flex items-center gap-5">

              <div className="text-right">
                <p className="text-sm text-[#969197]">
                  Embryos
                </p>

                <p className="text-2xl font-bold text-[#302a52]">
                  {data.embryo_count}
                </p>
              </div>

              {/* ACTIONS */}
              <div className="flex items-center gap-3">
                <button
                  onClick={goToUpload}
                  className="flex items-center gap-2 rounded-xl bg-[#302a52] px-5 py-3 font-medium text-white transition hover:bg-[#403866]"
                >
                  <Upload className="w-5 h-5" />
                  Upload Embryo
                </button>

                <button
                  onClick={() => setShowDeleteModal(true)}
                  className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 font-semibold text-red-600 transition hover:bg-red-100 hover:border-red-300"
                  title="Permanently Delete Patient"
                >
                  <Trash2 className="w-5 h-5" />
                  Delete Patient
                </button>
              </div>

            </div>

          </div>
        </div>
      </header>

      {/* MAIN */}

      <main className="max-w-7xl mx-auto px-6 py-8">

        {/* PATIENT SUMMARY */}

        <section className="mb-6 rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-[0_12px_40px_rgba(45,42,50,0.05)]">

          <h2 className="text-lg font-semibold text-slate-800 mb-4">
            Patient Summary
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">

            <div>
              <p className="text-sm text-slate-500">
                Email
              </p>

              <p className="font-medium text-slate-800 mt-1">
                {data.patient.email}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Phone
              </p>

              <p className="font-medium text-slate-800 mt-1">
                {data.patient.phone}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Gender
              </p>

              <p className="font-medium text-slate-800 mt-1">
                {data.patient.gender}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Blood Group
              </p>

              <p className="font-medium text-slate-800 mt-1">
                {data.patient.blood_group || "Not provided"}
              </p>
            </div>

          </div>
        </section>

        <section className="mb-6 rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-[0_12px_40px_rgba(45,42,50,0.05)]">
          <div className="mb-6 border-b border-[#eeecea] pb-5">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#979298]">
              Patient Care
            </p>
            <h2 className="mt-2 text-xl font-bold text-[#302a52]">
              Medical Information
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#77737a]">
              Update the information your patient can view in their portal.
            </p>
          </div>

          <form onSubmit={saveMedicalInformation} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-[#555159]">
                Select Ongoing IVF Treatment Protocol
              </label>
              <select
                name="treatment_type"
                defaultValue={
                  data.patient.ongoing_treatments?.split(" - ")[0] || "Standard IVF Cycle"
                }
                className="mt-2 w-full rounded-xl border border-[#ddd9d6] bg-[#fafaf9] px-4 py-3 text-sm font-medium text-[#403b44] outline-none transition focus:border-[#70658f] focus:bg-white"
              >
                <option value="Standard IVF Cycle">Standard In Vitro Fertilization (IVF Cycle)</option>
                <option value="ICSI (Intracytoplasmic Sperm Injection)">ICSI (Intracytoplasmic Sperm Injection)</option>
                <option value="IUI (Intrauterine Insemination)">IUI (Intrauterine Insemination)</option>
                <option value="Frozen Embryo Transfer (FET)">Frozen Embryo Transfer (FET)</option>
                <option value="Controlled Ovarian Hyperstimulation (COH)">Controlled Ovarian Hyperstimulation (COH)</option>
                <option value="PGT-A / PGT-M Genetic Testing Cycle">PGT-A / PGT-M Genetic Testing Cycle</option>
                <option value="Donor Egg / Sperm / Embryo Cycle">Donor Egg / Sperm / Embryo Cycle</option>
                <option value="Testicular Sperm Extraction (TESE / MESA)">Testicular Sperm Extraction (TESE / MESA)</option>
                <option value="Fertility Preservation / Cryopreservation">Fertility Preservation / Cryopreservation</option>
                <option value="Blastocyst Culture & Extended Monitoring">Blastocyst Culture & Extended Monitoring</option>
              </select>
            </div>

            <MedicalField
              label="Treatment Notes & Protocol Stage"
              name="treatment_details"
              defaultValue={
                data.patient.ongoing_treatments?.includes(" - ")
                  ? data.patient.ongoing_treatments.split(" - ").slice(1).join(" - ")
                  : data.patient.ongoing_treatments || ""
              }
            />

            <MedicalField
              label="Medical History"
              name="medical_history"
              defaultValue={data.patient.medical_history || ""}
            />

            <MedicalField
              label="Current Medications"
              name="current_medications"
              defaultValue={data.patient.current_medications || ""}
            />

            <MedicalField
              label="Doctor Clinical Notes"
              name="doctor_notes"
              defaultValue={data.patient.doctor_notes || ""}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#555159]">
                  Emergency Contact Name
                </label>
                <input
                  type="text"
                  name="emergency_contact_name"
                  defaultValue={data.patient.emergency_contact_name || ""}
                  className="mt-2 w-full rounded-xl border border-[#ddd9d6] bg-[#fafaf9] px-4 py-3 text-sm text-[#403b44] outline-none transition focus:border-[#70658f] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#555159]">
                  Emergency Contact Phone
                </label>
                <input
                  type="text"
                  name="emergency_contact_phone"
                  defaultValue={data.patient.emergency_contact_phone || ""}
                  className="mt-2 w-full rounded-xl border border-[#ddd9d6] bg-[#fafaf9] px-4 py-3 text-sm text-[#403b44] outline-none transition focus:border-[#70658f] focus:bg-white"
                />
              </div>
            </div>


            {medicalError && (
              <p className="text-sm font-medium text-[#a45d64]">
                {medicalError}
              </p>
            )}
            {medicalMessage && (
              <p className="text-sm font-medium text-[#3d7657]">
                {medicalMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={savingMedical}
              className="rounded-xl bg-[#302a52] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#403866] disabled:opacity-60"
            >
              {savingMedical ? "Saving..." : "Save Medical Information"}
            </button>
          </form>
        </section>

        {/* EMBRYO SECTION */}
        <section>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#88838a]">
                  Morphokinetics & Evaluation
                </span>
                <span className="rounded-full bg-[#f0eef8] px-2.5 py-0.5 text-xs font-bold text-[#554b77]">
                  {data.embryos.length} Blastocysts
                </span>
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mt-1">
                Embryo Analysis & Time-Lapse Monitoring
              </h2>
              <p className="text-slate-500 text-sm mt-0.5">
                AI grading, morphokinetic continuous time-lapse trajectories, and multi-embryo selection.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="/doctor/timelapse"
                className="flex items-center gap-2 rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-4 py-2.5 text-sm font-semibold text-[#302a52] hover:bg-white transition shadow-xs"
              >
                <Clock className="w-4 h-4 text-emerald-700" />
                Time-Lapse Workbench
              </a>

              {data.embryos.length >= 2 && (
                <button
                  onClick={handleOpenComparison}
                  disabled={loadingComparison}
                  className="flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 transition"
                >
                  <Columns size={16} />
                  {loadingComparison ? "Loading Matrix..." : `Compare All (${data.embryos.length}) Side-by-Side`}
                </button>
              )}

              <button
                onClick={goToUpload}
                className="flex items-center gap-2 rounded-xl bg-[#302a52] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#403866] shadow-sm"
              >
                <Upload className="w-4 h-4" />
                Upload New Embryo
              </button>
            </div>
          </div>

          {/* ACTIVE INLINE TIME-LAPSE PLAYER */}
          {activeTimelapseId && (
            <div className="mb-8 animate-in fade-in duration-200">
              {(() => {
                const targetEmb = data.embryos.find((e) => e.embryo_id === activeTimelapseId);
                if (!targetEmb) return null;
                const filename = targetEmb.image_path ? targetEmb.image_path.split(/[\\/]/).pop() : "";
                const imgSrc = targetEmb.image_url || (filename ? `/uploads/${filename}` : undefined);

                return (
                  <div className="relative">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#70658f]">
                        Active Time-Lapse Player: Embryo #{targetEmb.embryo_id}
                      </span>
                      <button
                        onClick={() => setActiveTimelapseId(null)}
                        className="rounded-xl border border-[#ddd9d6] bg-white px-3 py-1 text-xs font-bold text-[#555] hover:bg-[#f5f4f3]"
                      >
                        Close Time-Lapse
                      </button>
                    </div>
                    <EmbryoTimeLapsePlayer
                      embryoId={targetEmb.embryo_id}
                      embryoCode={`EMB-${String(targetEmb.embryo_id).padStart(3, "0")}`}
                      embryoGrade={targetEmb.embryo_grade}
                      imageSrc={imgSrc}
                      videoUrl={activeVideoUrl}
                      sequenceStages={activeSequenceStages}
                      timeline={targetEmb.morphokinetic_timeline}
                    />
                  </div>
                );
              })()}
            </div>
          )}

          {/* NO EMBRYOS */}
          {data.embryos.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#d8d4d1] bg-white p-12 text-center">
              <FileImage className="w-14 h-14 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-700">
                No embryos uploaded
              </h3>
              <p className="text-slate-500 mt-2">
                Upload an embryo image for this patient.
              </p>
              <button
                onClick={goToUpload}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#302a52] px-5 py-3 text-white hover:bg-[#403866]"
              >
                <Upload className="w-5 h-5" />
                Upload Embryo
              </button>
            </div>
          ) : (
            /* EMBRYO CARDS */
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {data.embryos.map((embryo) => {
                const filename = embryo.image_path ? embryo.image_path.split(/[\\/]/).pop() : "";
                const imgSrc = embryo.image_url || (filename ? `/uploads/${filename}` : undefined);
                const isTimelapseActive = activeTimelapseId === embryo.embryo_id;

                return (
                  <div
                    key={embryo.embryo_id}
                    className={`overflow-hidden rounded-3xl border bg-white shadow-[0_10px_30px_rgba(45,42,50,0.04)] transition ${
                      isTimelapseActive ? "border-[#70658f] ring-2 ring-[#70658f]/20" : "border-[#e4e1df]"
                    }`}
                  >
                    {/* IMAGE AREA */}
                    <div className="relative flex h-56 items-center justify-center bg-[#1e1a34] overflow-hidden">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={`Embryo #${embryo.embryo_id} Micrograph`}
                          className="h-full w-full object-contain p-2"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "/images/revival-ivf-logo.jpeg";
                          }}
                        />
                      ) : (
                        <div className="text-center text-white/70">
                          <FileImage className="w-12 h-12 mx-auto mb-2 opacity-60" />
                          <p className="text-xs">Microscopy Scan #{embryo.embryo_id}</p>
                        </div>
                      )}

                      {embryo.embryo_grade && (
                        <div className="absolute top-3 right-3 rounded-full bg-black/70 px-3 py-1 font-mono text-xs font-bold text-emerald-300 backdrop-blur-xs">
                          {embryo.embryo_grade}
                        </div>
                      )}
                    </div>

                    {/* DETAILS */}
                    <div className="p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-[#f2f0ee] pb-3">
                        <div>
                          <h3 className="font-bold text-slate-800 text-base">
                            Embryo #{embryo.embryo_id}
                          </h3>
                          <p className="text-[11px] text-[#777] mt-0.5">
                            Blastocyst Culture Day 5-6
                          </p>
                        </div>

                        {embryo.status === "analyzed" ? (
                          <span className="flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                            Analyzed
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-orange-700 bg-orange-100 px-3 py-1 rounded-full">
                            Uploaded
                          </span>
                        )}
                      </div>

                      {/* RESULTS */}
                      {embryo.status === "analyzed" ? (
                        <div className="space-y-3 text-xs">
                          <div className="flex justify-between items-center">
                            <span className="text-[#88838a] font-medium">
                              Gardner Blastocyst Grade
                            </span>
                            <span className="font-bold font-mono text-base text-[#302a52]">
                              {embryo.embryo_grade || "N/A"}
                            </span>
                          </div>

                          <div className="flex justify-between items-center">
                            <span className="text-[#88838a] font-medium">
                              AI Diagnostic Confidence
                            </span>
                            <span className="font-semibold font-mono text-slate-800">
                              {embryo.confidence || "N/A"}
                            </span>
                          </div>

                          <div>
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[#88838a] font-medium">
                                Implantation Likelihood
                              </span>
                              <span className="font-bold font-mono text-emerald-700 text-sm">
                                {embryo.implantation_chance || "N/A"}
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[#e8e4e0] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                                style={{
                                  width: `${Math.min(100, Math.max(10, parseFloat(embryo.implantation_chance || "60") || 60))}%`,
                                }}
                              />
                            </div>
                          </div>

                          {/* ACTION BUTTONS: TIME-LAPSE & COMPARISON */}
                          <div className="pt-2 flex flex-col gap-2">
                            <button
                              onClick={() => {
                                setActiveTimelapseId(isTimelapseActive ? null : embryo.embryo_id);
                              }}
                              className={`w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition shadow-xs ${
                                isTimelapseActive
                                  ? "bg-[#70658f] text-white"
                                  : "bg-[#302a52] text-white hover:bg-[#433b6e]"
                              }`}
                            >
                              <Clock size={15} />
                              {isTimelapseActive ? "Hide Time-Lapse Player" : "View Continuous Time-Lapse (0h-125h)"}
                            </button>

                            {data.embryos.length >= 2 && (
                              <button
                                onClick={handleOpenComparison}
                                className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-[#ddd9d6] bg-[#fafaf9] py-2 text-xs font-semibold text-[#444] hover:bg-white transition"
                              >
                                <Columns size={14} className="text-[#70658f]" />
                                Compare with Other Embryos
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => analyzeEmbryo(embryo.embryo_id)}
                          disabled={analyzing === embryo.embryo_id}
                          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#302a52] px-4 py-3 font-semibold text-white hover:bg-[#403866] disabled:opacity-60 shadow-xs"
                        >
                          {analyzing === embryo.embryo_id ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Analyzing Microscopy...
                            </>
                          ) : (
                            <>
                              <Play className="w-4 h-4" />
                              Start AI Analysis
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* MULTI-EMBRYO COMPARISON MODAL */}
        {showComparisonModal && comparisonData && (
          <MultiEmbryoComparisonModal
            data={comparisonData}
            onClose={() => setShowComparisonModal(false)}
          />
        )}

        {/* DELETE PATIENT CONFIRMATION MODAL */}
        {showDeleteModal && data && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5 backdrop-blur-xs">
            <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl border border-red-100">
              <div className="border-b border-[#f2eeee] bg-red-50/80 px-6 py-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-red-950">
                      Delete Patient File
                    </h3>
                    <p className="text-xs text-red-700/80 mt-0.5">
                      Permanent clinical record deletion
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <p className="text-sm text-[#4d4851] leading-relaxed">
                  Are you sure you want to permanently delete patient{" "}
                  <span className="font-bold text-[#302a52]">
                    {data.patient.first_name} {data.patient.last_name}
                  </span>{" "}
                  (Patient #{data.patient.patient_id})?
                </p>

                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs text-amber-900 leading-5">
                  <p className="font-semibold flex items-center gap-1.5 text-amber-950">
                    <ShieldAlert className="w-4 h-4 text-amber-700" />
                    Irreversible Clinical Action:
                  </p>
                  <p className="mt-1">
                    This will permanently delete this patient's complete file, including medical history, all {data.embryo_count} embryo scan micrographs, Gardner AI rankings, and scheduled appointments.
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={deletingPatient}
                    onClick={() => setShowDeleteModal(false)}
                    className="rounded-xl border border-[#ddd9d6] bg-white px-5 py-2.5 text-sm font-semibold text-[#555159] hover:bg-[#fafafa]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deletingPatient}
                    onClick={handleDeletePatient}
                    className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-50"
                  >
                    {deletingPatient ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" />
                        Permanently Delete
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

    </div>
  );
}

function MedicalField({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue: string;
}) {
  return (
    <div>
      <label className="block text-sm font-semibold text-[#555159]">
        {label}
      </label>
      <textarea
        key={`${name}-${defaultValue}`}
        name={name}
        defaultValue={defaultValue}
        rows={3}
        className="mt-2 w-full rounded-xl border border-[#ddd9d6] bg-[#fafaf9] px-4 py-3 text-sm leading-6 text-[#403b44] outline-none transition focus:border-[#70658f] focus:bg-white focus:ring-2 focus:ring-[#70658f]/10"
      />
    </div>
  );
}
