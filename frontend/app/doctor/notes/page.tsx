"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, NotebookPen, Plus, Trash2 } from "lucide-react";
import DoctorShell from "../../components/DoctorShell";

const API_URL = "/api";

type Patient = { patient_id: number; id?: number; first_name: string; last_name: string };
type NoteItem = {
  id: number;
  patient_id: number;
  patient_name: string;
  embryo_id: number | null;
  doctor_name: string;
  category: string;
  title: string;
  content: string;
  created_at: string;
};

export default function DoctorNotesPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [filterCat, setFilterCat] = useState("all");
  const [loading, setLoading] = useState(true);

  const [patientId, setPatientId] = useState<number | "">("");
  const [embryoId, setEmbryoId] = useState("");
  const [category, setCategory] = useState("Embryo Observation");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  async function loadAll() {
    setLoading(true);
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    if (!token) {
      window.location.href = "/doctor/login";
      return;
    }
    const [pRes, nRes] = await Promise.all([
      fetch(`${API_URL}/doctors/patients`, { headers: { Authorization: `Bearer ${token}` } }),
      fetch(`${API_URL}/doctors/notes?category=${encodeURIComponent(filterCat)}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);
    if (pRes.ok) {
      const pd = await pRes.json();
      const list: Patient[] = Array.isArray(pd) ? pd : pd.patients || [];
      setPatients(list);
      if (list.length > 0 && patientId === "") {
        setPatientId(list[0].patient_id || list[0].id!);
      }
    }
    if (nRes.ok) {
      const nd = await nRes.json();
      setNotes(nd.notes || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterCat]);

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!patientId || !content.trim()) return;
    setSaving(true);
    setMsg("");
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        patient_id: Number(patientId),
        embryo_id: embryoId ? Number(embryoId) : null,
        category,
        title: title.trim(),
        content: content.trim(),
      }),
    });
    if (res.ok) {
      setTitle("");
      setContent("");
      setEmbryoId("");
      setMsg("Clinical note saved successfully.");
      await loadAll();
    }
    setSaving(false);
  }

  async function deleteNote(id: number) {
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/notes/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) await loadAll();
  }

  return (
    <DoctorShell
      activePath="/doctor/notes"
      title="Digital Doctor Notes"
      subtitle="Revival IVF • Clinical Observations & Decisions"
    >
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* NOTES FEED */}
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2 rounded-2xl border border-[#e4e1df] bg-white p-3.5 shadow-xs">
            {["all", "Embryo Observation", "Treatment Note", "Clinical Decision", "Recommendation"].map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCat(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  filterCat === cat ? "bg-[#302a52] text-white" : "bg-[#f4f2f7] text-[#555]"
                }`}
              >
                {cat === "all" ? "All Notes" : cat}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="py-12 text-center"><Loader2 size={24} className="mx-auto animate-spin text-[#302a52]" /></div>
          ) : notes.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#d8d4d1] bg-white p-12 text-center text-sm text-[#777]">
              No clinical notes recorded yet. Add your first observation on the right.
            </div>
          ) : (
            <div className="space-y-3">
              {notes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl border border-[#e4e1df] bg-white p-5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#f0eef6] px-2.5 py-0.5 text-[10px] font-bold text-[#302a52]">
                          {n.category}
                        </span>
                        <span className="text-xs font-semibold text-[#666]">
                          {n.patient_name} (P{String(n.patient_id).padStart(3, "0")})
                          {n.embryo_id ? ` • Embryo #${n.embryo_id}` : ""}
                        </span>
                      </div>
                      {n.title && (
                        <h4 className="mt-2 text-sm font-bold text-[#302a52]">{n.title}</h4>
                      )}
                      <p className="mt-1.5 text-xs leading-6 text-[#403b44] whitespace-pre-wrap">
                        {n.content}
                      </p>
                      <p className="mt-2 text-[10px] text-[#888]">
                        {n.doctor_name} • {n.created_at}
                      </p>
                    </div>
                    <button
                      onClick={() => void deleteNote(n.id)}
                      className="rounded-lg p-1.5 text-[#888] hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* CREATE NOTE */}
        <form
          onSubmit={handleAddNote}
          className="h-fit rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs space-y-4"
        >
          <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52]">
            <NotebookPen size={18} /> Add Clinical Note
          </h3>

          {msg && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
              <CheckCircle2 size={14} /> {msg}
            </div>
          )}

          <div>
            <label className="text-[11px] font-bold text-[#555]">Patient</label>
            <select
              required
              value={patientId}
              onChange={(e) => setPatientId(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-[#555]">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
              >
                <option>Embryo Observation</option>
                <option>Treatment Note</option>
                <option>Clinical Decision</option>
                <option>Recommendation</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#555]">Embryo ID (optional)</label>
              <input
                type="number"
                value={embryoId}
                onChange={(e) => setEmbryoId(e.target.value)}
                placeholder="e.g. 1"
                className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#555]">Title (optional)</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Day 5 Blastocyst Review"
              className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-[#555]">Note Content</label>
            <textarea
              required
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Enter embryo observations, treatment decision, or follow-up recommendation..."
              className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] p-3 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#302a52] py-2.5 text-xs font-bold text-white hover:bg-[#403866] disabled:opacity-50"
          >
            <Plus size={14} /> {saving ? "Saving..." : "Save Doctor Note"}
          </button>
        </form>
      </div>
    </DoctorShell>
  );
}
