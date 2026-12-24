"use client";

import { useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  Flame,
  Loader2,
  NotebookPen,
  Printer,
} from "lucide-react";
import DoctorShell from "../../components/DoctorShell";

const API_URL = "/api";

type Patient = {
  patient_id: number;
  id?: number;
  first_name: string;
  last_name: string;
};

type RankedEmbryo = {
  rank: number;
  embryo_id: number;
  image_url: string;
  embryo_grade: string;
  expansion_stage: number;
  icm_grade: string;
  te_grade: string;
  confidence: string;
  implantation_chance: string;
  composite_score: number;
  is_primary_set_candidate: boolean;
  transfer_recommendation: string;
};

export default function DoctorComparePage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientId, setPatientId] = useState<number | null>(null);
  const [embryos, setEmbryos] = useState<RankedEmbryo[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(true);

  const [heatmaps, setHeatmaps] = useState<Record<number, string>>({});
  const [showHeatmap, setShowHeatmap] = useState<Record<number, boolean>>({});

  const [assessment, setAssessment] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState("");

  useEffect(() => {
    void loadPatients();
  }, []);

  async function loadPatients() {
    setLoading(true);
    const token =
      localStorage.getItem("doctor_token") ||
      sessionStorage.getItem("doctor_token");
    if (!token) {
      window.location.href = "/doctor/login";
      return;
    }
    const res = await fetch(`${API_URL}/doctors/patients`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      const list: Patient[] = Array.isArray(data) ? data : data.patients || [];
      setPatients(list);
      if (list.length > 0) {
        const pid = list[0].patient_id || list[0].id!;
        setPatientId(pid);
        await loadComparison(pid, token);
      }
    }
    setLoading(false);
  }

  async function loadComparison(pid: number, tokenOverride?: string) {
    setLoading(true);
    setNoteSaved("");
    const token =
      tokenOverride ||
      localStorage.getItem("doctor_token") ||
      sessionStorage.getItem("doctor_token");
    const res = await fetch(
      `${API_URL}/doctors/patients/${pid}/embryos/comparison`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (res.ok) {
      const data = await res.json();
      const ranked: RankedEmbryo[] = data.ranked_embryos || [];
      setEmbryos(ranked);
      setSelectedIds(ranked.slice(0, 4).map((e) => e.embryo_id));
      setSummary(data.clinical_summary || "");
    } else {
      setEmbryos([]);
      setSelectedIds([]);
    }
    setLoading(false);
  }

  async function toggleHeatmap(embryoId: number) {
    const next = !showHeatmap[embryoId];
    setShowHeatmap((prev) => ({ ...prev, [embryoId]: next }));
    if (next && !heatmaps[embryoId]) {
      const token =
        localStorage.getItem("doctor_token") ||
        sessionStorage.getItem("doctor_token");
      const res = await fetch(`${API_URL}/embryos/${embryoId}/heatmap`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const d = await res.json();
        if (d.gradcam_image_base64) {
          setHeatmaps((prev) => ({ ...prev, [embryoId]: d.gradcam_image_base64 }));
        }
      }
    }
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id]
    );
  }

  async function saveAssessment(e: React.FormEvent) {
    e.preventDefault();
    if (!patientId || !assessment.trim()) return;
    setSavingNote(true);
    setNoteSaved("");
    const token =
      localStorage.getItem("doctor_token") ||
      sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/notes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        patient_id: patientId,
        category: "Clinical Decision",
        title: `Embryo Comparison Assessment (E${selectedIds.join(", E")})`,
        content: assessment.trim(),
      }),
    });
    if (res.ok) {
      setNoteSaved("Clinical comparison assessment saved to Doctor Notes.");
      setAssessment("");
    }
    setSavingNote(false);
  }

  const displayed = embryos.filter((e) => selectedIds.includes(e.embryo_id));

  return (
    <DoctorShell
      activePath="/doctor/compare"
      title="Side-by-Side Embryo Comparison"
      subtitle="Revival IVF • Decision-Support Ranking"
      headerRight={
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#302a52] px-4 py-2 text-xs font-bold text-white hover:bg-[#403866]"
        >
          <Printer size={14} />
          Print Matrix
        </button>
      }
    >
      <div className="space-y-6">
        {/* PATIENT PICKER */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e4e1df] bg-white p-5 shadow-xs print:hidden">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-bold uppercase tracking-wider text-[#666]">
              Select Patient:
            </label>
            <select
              value={patientId ?? ""}
              onChange={(e) => {
                const pid = Number(e.target.value);
                setPatientId(pid);
                void loadComparison(pid);
              }}
              className="rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-4 py-2 text-sm font-semibold text-[#302a52] outline-none"
            >
              {patients.map((p) => {
                const id = p.patient_id || p.id!;
                return (
                  <option key={id} value={id}>
                    {p.first_name} {p.last_name} (P{String(id).padStart(3, "0")})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            {embryos.map((e) => (
              <button
                key={e.embryo_id}
                onClick={() => toggleSelect(e.embryo_id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                  selectedIds.includes(e.embryo_id)
                    ? "bg-[#302a52] text-white border-[#302a52]"
                    : "bg-[#fafaf9] text-[#555] border-[#ddd9d6]"
                }`}
              >
                E{String(e.embryo_id).padStart(3, "0")} • {e.embryo_grade}
              </button>
            ))}
          </div>
        </section>

        {summary && displayed.length > 0 && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-900 flex items-start gap-2.5">
            <Award size={18} className="shrink-0 text-emerald-600 mt-0.5" />
            <div>
              <p>{summary}</p>
              <p className="mt-1 font-normal text-emerald-800/80">
                Note: Ranking is AI decision-support only. Final embryo selection remains with the attending doctor.
              </p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center">
            <Loader2 size={28} className="mx-auto animate-spin text-[#302a52]" />
          </div>
        ) : displayed.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d8d4d1] bg-white p-12 text-center text-sm text-[#77737a]">
            No embryos available for comparison for this patient. Upload 2+ embryos in AI Analysis.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {displayed.map((e) => {
              const hmOn = Boolean(showHeatmap[e.embryo_id] && heatmaps[e.embryo_id]);
              return (
                <div
                  key={e.embryo_id}
                  className={`overflow-hidden rounded-3xl border bg-white shadow-xs ${
                    e.is_primary_set_candidate
                      ? "border-emerald-500 ring-2 ring-emerald-500/20"
                      : "border-[#e4e1df]"
                  }`}
                >
                  <div
                    className={`flex items-center justify-between px-5 py-3.5 ${
                      e.is_primary_set_candidate
                        ? "bg-emerald-600 text-white"
                        : "bg-[#f5f3f9] text-[#302a52]"
                    }`}
                  >
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                        Rank #{e.rank} {e.is_primary_set_candidate ? "• Top AI Pick" : ""}
                      </p>
                      <h3 className="text-lg font-bold">Embryo #{e.embryo_id}</h3>
                    </div>
                    <span className="rounded-xl bg-black/15 px-3 py-1 font-mono text-sm font-bold">
                      {e.embryo_grade}
                    </span>
                  </div>

                  <div className="relative aspect-square bg-[#151224] flex items-center justify-center">
                    <img
                      src={hmOn ? heatmaps[e.embryo_id] : e.image_url}
                      alt={`Embryo #${e.embryo_id}`}
                      className="h-full w-full object-contain p-1"
                    />
                    <button
                      type="button"
                      onClick={() => void toggleHeatmap(e.embryo_id)}
                      className={`absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold shadow-md print:hidden ${
                        hmOn ? "bg-[#e55934] text-white" : "bg-black/70 text-white hover:bg-black"
                      }`}
                    >
                      <Flame size={12} />
                      {hmOn ? "Show Original" : "Grad-CAM"}
                    </button>
                  </div>

                  <div className="p-5 space-y-3 text-xs">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-[#fafaf9] p-2.5 border border-[#eeecea]">
                        <p className="text-[9px] text-[#888] font-bold uppercase">EXP</p>
                        <p className="text-base font-bold text-[#302a52]">{e.expansion_stage}</p>
                      </div>
                      <div className="rounded-xl bg-[#fafaf9] p-2.5 border border-[#eeecea]">
                        <p className="text-[9px] text-[#888] font-bold uppercase">ICM</p>
                        <p className="text-base font-bold text-[#302a52]">{e.icm_grade}</p>
                      </div>
                      <div className="rounded-xl bg-[#fafaf9] p-2.5 border border-[#eeecea]">
                        <p className="text-[9px] text-[#888] font-bold uppercase">TE</p>
                        <p className="text-base font-bold text-[#302a52]">{e.te_grade}</p>
                      </div>
                    </div>

                    <div className="space-y-1.5 border-t border-[#eeecea] pt-3">
                      <div className="flex justify-between">
                        <span className="text-[#666]">Composite Score</span>
                        <span className="font-mono font-bold text-[#302a52]">{e.composite_score} pts</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#666]">AI Confidence</span>
                        <span className="font-mono font-bold">{e.confidence}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#666]">Implantation Estimate</span>
                        <span className="font-mono font-bold text-emerald-700">{e.implantation_chance}</span>
                      </div>
                    </div>

                    <p className="rounded-xl bg-[#fafaf9] border border-[#eeecea] p-2.5 text-[11px] text-[#555]">
                      {e.transfer_recommendation}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* DOCTOR ASSESSMENT FORM */}
        {patientId && displayed.length > 0 && (
          <form
            onSubmit={saveAssessment}
            className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs space-y-3 print:hidden"
          >
            <div className="flex items-center gap-2 text-[#302a52]">
              <NotebookPen size={18} />
              <h3 className="text-base font-bold">
                Record Doctor&apos;s Final Comparison Assessment
              </h3>
            </div>
            {noteSaved && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">
                <CheckCircle2 size={15} /> {noteSaved}
              </div>
            )}
            <textarea
              rows={3}
              required
              value={assessment}
              onChange={(e) => setAssessment(e.target.value)}
              placeholder="Document your selected embryo, clinical reasoning, and transfer/vitrification decision..."
              className="w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] p-3 text-xs outline-none focus:border-[#302a52]"
            />
            <button
              type="submit"
              disabled={savingNote || !assessment.trim()}
              className="rounded-xl bg-[#302a52] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#403866] disabled:opacity-50"
            >
              {savingNote ? "Saving..." : "Save Clinical Decision to Doctor Notes"}
            </button>
          </form>
        )}
      </div>
    </DoctorShell>
  );
}
