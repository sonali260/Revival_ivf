"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  GitCommitHorizontal,
  Info,
  Loader2,
  Plus,
} from "lucide-react";
import DoctorShell from "../../components/DoctorShell";

const API_URL = "/api";

type Patient = { patient_id: number; id?: number; first_name: string; last_name: string };
type Embryo = { embryo_id: number; embryo_grade: string | null; status: string };
type Stage = {
  id: number;
  day_number: number;
  approx_day: string;
  stage_name: string;
  stage_label: string;
  hours: number;
  capture_time?: string;
  image_url?: string;
  notes?: string;
};

const STAGE_PRESETS = [
  { day: 1, label: "Fertilization (2PN)", name: "Pronuclear check & fertilization confirmation", hours: 18 },
  { day: 2, label: "Cleavage (2–4 Cell)", name: "Early mitotic cleavage & symmetry check", hours: 42 },
  { day: 3, label: "Cleavage (8 Cell)", name: "Day 3 8-cell stage evaluation", hours: 68 },
  { day: 4, label: "Morula", name: "Compaction & morula formation", hours: 92 },
  { day: 5, label: "Blastocyst", name: "Blastocoel expansion, ICM & TE grading", hours: 116 },
  { day: 6, label: "Expanded / Hatching", name: "Zona pellucida thinning or cryopreservation", hours: 138 },
];

export default function DoctorTimelinePage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientId, setPatientId] = useState<number | null>(null);
  const [embryos, setEmbryos] = useState<Embryo[]>([]);
  const [embryoId, setEmbryoId] = useState<number | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [loading, setLoading] = useState(false);

  // Manual observation form
  const [dayNum, setDayNum] = useState(1);
  const [stageLabel, setStageLabel] = useState("Fertilization (2PN)");
  const [stageName, setStageName] = useState("Pronuclear check & fertilization confirmation");
  const [hours, setHours] = useState("18");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    void loadPatients();
  }, []);

  async function loadPatients() {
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
        await loadEmbryos(pid, token);
      }
    }
  }

  async function loadEmbryos(pid: number, tok?: string) {
    const token =
      tok ||
      localStorage.getItem("doctor_token") ||
      sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/patients/${pid}/embryos`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      const list: Embryo[] = data.embryos || [];
      setEmbryos(list);
      if (list.length > 0) {
        setEmbryoId(list[0].embryo_id);
        await loadStages(list[0].embryo_id, token);
      } else {
        setEmbryoId(null);
        setStages([]);
      }
    }
  }

  async function loadStages(eid: number, tok?: string | null) {
    setLoading(true);
    const token =
      tok ||
      localStorage.getItem("doctor_token") ||
      sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/embryos/${eid}/developmental-sequence`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setStages(Array.isArray(data.stages) ? data.stages : []);
    } else {
      setStages([]);
    }
    setLoading(false);
  }

  async function handleAddStage(e: React.FormEvent) {
    e.preventDefault();
    if (!embryoId) return;
    setSaving(true);
    setMsg("");
    setErr("");
    try {
      const token =
        localStorage.getItem("doctor_token") ||
        sessionStorage.getItem("doctor_token");
      const form = new FormData();
      form.append("day_number", String(dayNum));
      form.append("approx_day", `Day ${dayNum}`);
      form.append("stage_name", stageName);
      form.append("stage_label", stageLabel);
      form.append("hours", hours);
      form.append("notes", notes);
      if (file) form.append("file", file);

      const res = await fetch(
        `${API_URL}/embryos/${embryoId}/developmental-sequence`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: form,
        }
      );
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.detail || "Failed to save stage observation.");
      }
      setMsg(`Saved Day ${dayNum} (${stageLabel}) milestone.`);
      setNotes("");
      setFile(null);
      await loadStages(embryoId);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Could not save stage.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DoctorShell
      activePath="/doctor/timeline"
      title="Embryo Development Timeline"
      subtitle="Revival IVF • Fertilization → Blastocyst Tracking"
      headerRight={
        <a
          href="/doctor/timelapse"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8d4d1] bg-white px-4 py-2 text-xs font-bold text-[#302a52] hover:bg-[#fafaf9]"
        >
          <Clock size={14} className="text-emerald-700" />
          Open Time-Lapse Video Lab
        </a>
      }
    >
      <div className="space-y-6">
        <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-xs text-indigo-900">
          <Info size={16} className="shrink-0 mt-0.5 text-indigo-600" />
          <p>
            This timeline records <strong>manual or laboratory-data-based observations and dated images</strong> (Fertilization, Cleavage, Morula, Blastocyst). For automated frame extraction from incubator videos, open the <strong>Time-Lapse Video Lab</strong>.
          </p>
        </div>

        {/* SELECTORS */}
        <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#e4e1df] bg-white p-5 shadow-xs">
          <div>
            <label className="block text-[10px] font-bold uppercase text-[#888]">
              Patient
            </label>
            <select
              value={patientId ?? ""}
              onChange={(e) => {
                const pid = Number(e.target.value);
                setPatientId(pid);
                void loadEmbryos(pid);
              }}
              className="mt-1 rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs font-semibold text-[#302a52]"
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

          <div>
            <label className="block text-[10px] font-bold uppercase text-[#888]">
              Embryo
            </label>
            <select
              value={embryoId ?? ""}
              onChange={(e) => {
                const eid = Number(e.target.value);
                setEmbryoId(eid);
                void loadStages(eid);
              }}
              className="mt-1 rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs font-semibold text-[#302a52]"
            >
              {embryos.length === 0 ? (
                <option value="">No embryos</option>
              ) : (
                embryos.map((em) => (
                  <option key={em.embryo_id} value={em.embryo_id}>
                    Embryo #{em.embryo_id} ({em.embryo_grade || em.status})
                  </option>
                ))
              )}
            </select>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          {/* TIMELINE LIST */}
          <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52] mb-5">
              <GitCommitHorizontal size={18} />
              Recorded Development Stages
            </h3>

            {loading ? (
              <div className="py-12 text-center">
                <Loader2 size={24} className="mx-auto animate-spin text-[#302a52]" />
              </div>
            ) : stages.length === 0 ? (
              <div className="space-y-4">
                <p className="text-xs text-[#666]">
                  Standard IVF developmental milestones (add dated lab notes or images on the right):
                </p>
                <div className="relative border-l-2 border-[#e5e2df] pl-5 space-y-4">
                  {STAGE_PRESETS.map((p) => (
                    <div key={p.day} className="relative">
                      <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-[#302a52] bg-white" />
                      <p className="text-xs font-bold text-[#302a52]">
                        Day {p.day} • {p.label}{" "}
                        <span className="font-mono text-[10px] text-[#888]">
                          (~{p.hours}h)
                        </span>
                      </p>
                      <p className="text-[11px] text-[#666]">{p.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="relative border-l-2 border-emerald-500/40 pl-6 space-y-5">
                {stages.map((st) => (
                  <div
                    key={st.id}
                    className="relative rounded-2xl border border-[#e5e2df] bg-[#fafaf9] p-4"
                  >
                    <span className="absolute -left-[31px] top-5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-4 ring-white" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#302a52]">
                        {st.approx_day} — {st.stage_label}
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                        +{st.hours}h
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#555]">{st.stage_name}</p>
                    {st.notes && (
                      <p className="mt-1.5 text-xs text-[#666]">{st.notes}</p>
                    )}
                    {st.image_url && (
                      <img
                        src={st.image_url}
                        alt={st.stage_label}
                        className="mt-3 h-32 w-32 rounded-xl border border-[#ddd] bg-[#161326] object-contain"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ADD OBSERVATION */}
          <form
            onSubmit={handleAddStage}
            className="h-fit rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs space-y-4"
          >
            <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52]">
              <Plus size={18} />
              Log Stage Observation
            </h3>

            {msg && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
                <CheckCircle2 size={14} /> {msg}
              </div>
            )}
            {err && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
                {err}
              </div>
            )}

            <div>
              <label className="text-[11px] font-bold text-[#555]">Stage Preset</label>
              <select
                value={dayNum}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  const preset = STAGE_PRESETS.find((x) => x.day === d);
                  setDayNum(d);
                  if (preset) {
                    setStageLabel(preset.label);
                    setStageName(preset.name);
                    setHours(String(preset.hours));
                  }
                }}
                className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
              >
                {STAGE_PRESETS.map((p) => (
                  <option key={p.day} value={p.day}>
                    Day {p.day} — {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-[#555]">Stage Label</label>
                <input
                  value={stageLabel}
                  onChange={(e) => setStageLabel(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#555]">Hours Post-ICSI</label>
                <input
                  type="number"
                  step="0.1"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-[#555]">Clinical Observations</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Blastomere symmetry, fragmentation %, compaction status..."
                className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] p-3 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-[#555]">
                Optional Stage Image (JPG/PNG)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="mt-1 block w-full text-xs text-[#666]"
              />
            </div>

            <button
              type="submit"
              disabled={saving || !embryoId}
              className="w-full rounded-xl bg-[#302a52] py-2.5 text-xs font-bold text-white hover:bg-[#403866] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Development Stage"}
            </button>
          </form>
        </div>
      </div>
    </DoctorShell>
  );
}
