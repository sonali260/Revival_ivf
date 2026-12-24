"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import DoctorShell from "../../components/DoctorShell";

const API_URL = "/api";

type Patient = { patient_id: number; id?: number; first_name: string; last_name: string; ongoing_treatments?: string };
type Milestone = {
  id: number;
  stage_order: number;
  stage_name: string;
  category: string;
  status: string;
  target_date: string;
  completed_date: string;
  notes: string;
  updated_at: string;
};

export default function DoctorTreatmentsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientId, setPatientId] = useState<number | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [progress, setProgress] = useState(0);
  const [counts, setCounts] = useState({ completed: 0, in_progress: 0, pending: 0, total: 0 });
  const [ongoing, setOngoing] = useState("");
  const [loading, setLoading] = useState(true);

  const [newName, setNewName] = useState("");
  const [newCat, setNewCat] = useState("IVF Cycle");
  const [newDate, setNewDate] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void loadPatients();
  }, []);

  async function loadPatients() {
    setLoading(true);
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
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
        await loadTreatments(pid, token);
      }
    }
    setLoading(false);
  }

  async function loadTreatments(pid: number, tok?: string) {
    setLoading(true);
    const token = tok || localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/patients/${pid}/treatments`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setMilestones(data.milestones || []);
      setProgress(data.progress_percent || 0);
      setCounts(data.counts || { completed: 0, in_progress: 0, pending: 0, total: 0 });
      setOngoing(data.ongoing_treatments || "");
    }
    setLoading(false);
  }

  async function updateStatus(id: number, status: string) {
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/treatments/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    if (res.ok && patientId) await loadTreatments(patientId);
  }

  async function addMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!patientId || !newName.trim()) return;
    setSaving(true);
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/patients/${patientId}/treatments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        stage_name: newName.trim(),
        category: newCat,
        status: "Pending",
        target_date: newDate || null,
        notes: newNotes,
      }),
    });
    if (res.ok) {
      setNewName("");
      setNewDate("");
      setNewNotes("");
      await loadTreatments(patientId);
    }
    setSaving(false);
  }

  async function removeMilestone(id: number) {
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/treatments/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok && patientId) await loadTreatments(patientId);
  }

  return (
    <DoctorShell
      activePath="/doctor/treatments"
      title="Patient Treatment Progress Dashboard"
      subtitle="Revival IVF • IVF Cycle Tracking"
    >
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e4e1df] bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <label className="text-xs font-bold uppercase text-[#666]">Patient:</label>
            <select
              value={patientId ?? ""}
              onChange={(e) => {
                const pid = Number(e.target.value);
                setPatientId(pid);
                void loadTreatments(pid);
              }}
              className="rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-4 py-2 text-sm font-semibold text-[#302a52]"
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
          <div className="text-xs text-[#666]">
            Active Protocol: <strong className="text-[#302a52]">{ongoing || "Standard IVF Cycle"}</strong>
          </div>
        </section>

        {/* PROGRESS OVERVIEW */}
        <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[#302a52]">Overall Cycle Progress</h3>
              <p className="text-xs text-[#666]">
                {counts.completed} completed • {counts.in_progress} in progress • {counts.pending} pending
              </p>
            </div>
            <span className="text-3xl font-bold text-emerald-700">{progress}%</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-[#eeecea]">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          {/* MILESTONE LIST */}
          <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs space-y-3">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52] mb-2">
              <Activity size={18} />
              Treatment Procedures & Milestones
            </h3>
            {loading ? (
              <div className="py-12 text-center"><Loader2 size={24} className="mx-auto animate-spin text-[#302a52]" /></div>
            ) : (
              milestones.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e5e2df] bg-[#fafaf9] p-4"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        m.status === "Completed"
                          ? "bg-emerald-100 text-emerald-700"
                          : m.status === "In Progress"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {m.status === "Completed" ? <CheckCircle2 size={16} /> : <Clock size={15} />}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#302a52]">{m.stage_name}</p>
                      <p className="text-[11px] text-[#666]">
                        {m.category}
                        {m.target_date ? ` • Target: ${m.target_date}` : ""}
                        {m.completed_date ? ` • Done: ${m.completed_date}` : ""}
                      </p>
                      {m.notes && <p className="mt-1 text-[11px] text-[#555]">{m.notes}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={m.status}
                      onChange={(e) => void updateStatus(m.id, e.target.value)}
                      className="rounded-lg border border-[#d8d4d1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#302a52]"
                    >
                      <option>Pending</option>
                      <option>In Progress</option>
                      <option>Completed</option>
                    </select>
                    <button
                      onClick={() => void removeMilestone(m.id)}
                      className="rounded-lg p-1.5 text-[#888] hover:bg-rose-50 hover:text-rose-700"
                      title="Delete milestone"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>

          {/* ADD MILESTONE */}
          <form
            onSubmit={addMilestone}
            className="h-fit rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs space-y-4"
          >
            <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52]">
              <Plus size={18} /> Add Procedure / Step
            </h3>
            <div>
              <label className="text-[11px] font-bold text-[#555]">Procedure Name</label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Endometrial Receptivity Check"
                className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-[#555]">Category</label>
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
                >
                  <option>Evaluation</option>
                  <option>Stimulation</option>
                  <option>Laboratory</option>
                  <option>Embryology</option>
                  <option>Transfer</option>
                  <option>Follow-up</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#555]">Target Date</label>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#555]">Notes</label>
              <textarea
                rows={3}
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Optional clinical instructions..."
                className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] p-3 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={saving || !patientId}
              className="w-full rounded-xl bg-[#302a52] py-2.5 text-xs font-bold text-white hover:bg-[#403866] disabled:opacity-50"
            >
              {saving ? "Adding..." : "Add Treatment Milestone"}
            </button>
          </form>
        </div>
      </div>
    </DoctorShell>
  );
}
