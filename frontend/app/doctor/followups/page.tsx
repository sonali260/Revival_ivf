"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CalendarClock, CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";
import DoctorShell from "../../components/DoctorShell";

const API_URL = "/api";

type Patient = { patient_id: number; id?: number; first_name: string; last_name: string };
type Reminder = {
  id: number;
  patient_id: number;
  patient_name: string;
  title: string;
  due_date: string;
  due_time: string;
  priority: string;
  status: string;
  notes: string;
};
type AppItem = {
  id: number;
  patient_id: number;
  patient_name: string;
  appointment_date: string;
  time_slot: string;
  appointment_type: string;
  status: string;
  notes: string;
};

export default function DoctorFollowupsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [appointments, setAppointments] = useState<AppItem[]>([]);
  const [summary, setSummary] = useState({
    pending_reminders: 0,
    missed_reminders: 0,
    upcoming_appointments: 0,
    missed_appointments: 0,
  });
  const [loading, setLoading] = useState(true);

  const [patientId, setPatientId] = useState<number | "">("");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("10:30 AM");
  const [priority, setPriority] = useState("Normal");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadAll() {
    setLoading(true);
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    if (!token) {
      window.location.href = "/doctor/login";
      return;
    }
    const [pRes, fRes] = await Promise.all([
      fetch(`${API_URL}/doctors/patients`, { headers: { Authorization: `Bearer ${token}` } }),
      fetch(`${API_URL}/doctors/followups`, { headers: { Authorization: `Bearer ${token}` } }),
    ]);
    if (pRes.ok) {
      const pd = await pRes.json();
      const list: Patient[] = Array.isArray(pd) ? pd : pd.patients || [];
      setPatients(list);
      if (list.length > 0 && patientId === "") setPatientId(list[0].patient_id || list[0].id!);
    }
    if (fRes.ok) {
      const fd = await fRes.json();
      setReminders(fd.reminders || []);
      setAppointments(fd.appointments || []);
      setSummary(fd.summary || summary);
    }
    setLoading(false);
  }

  useEffect(() => {
    setDueDate(new Date().toISOString().split("T")[0]);
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createReminder(e: React.FormEvent) {
    e.preventDefault();
    if (!patientId || !title.trim() || !dueDate) return;
    setSaving(true);
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/followups`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        patient_id: Number(patientId),
        title: title.trim(),
        due_date: dueDate,
        due_time: dueTime,
        priority,
        notes,
      }),
    });
    if (res.ok) {
      setTitle("");
      setNotes("");
      await loadAll();
    }
    setSaving(false);
  }

  async function markReminder(id: number, status: string) {
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/followups/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    if (res.ok) await loadAll();
  }

  async function deleteReminder(id: number) {
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/followups/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) await loadAll();
  }

  return (
    <DoctorShell
      activePath="/doctor/followups"
      title="Follow-up Reminders & Appointments"
      subtitle="Revival IVF • Schedule & Missed Visit Tracking"
      notificationCount={summary.pending_reminders + summary.missed_appointments}
    >
      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Pending Reminders" value={summary.pending_reminders} />
          <Stat label="Missed Reminders" value={summary.missed_reminders} warn={summary.missed_reminders > 0} />
          <Stat label="Upcoming Appointments" value={summary.upcoming_appointments} />
          <Stat label="Missed Appointments" value={summary.missed_appointments} warn={summary.missed_appointments > 0} />
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-6">
            {/* REMINDERS */}
            <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs space-y-3">
              <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52]">
                <CalendarClock size={18} /> Doctor Follow-up Reminders
              </h3>
              {loading ? (
                <div className="py-10 text-center"><Loader2 size={22} className="mx-auto animate-spin text-[#302a52]" /></div>
              ) : reminders.length === 0 ? (
                <p className="text-xs text-[#777]">No follow-up reminders created yet.</p>
              ) : (
                reminders.map((r) => (
                  <div
                    key={r.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-xs ${
                      r.status === "Missed" ? "border-rose-200 bg-rose-50/60" : "border-[#e5e2df] bg-[#fafaf9]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-[#302a52]">{r.title}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            r.status === "Completed"
                              ? "bg-emerald-100 text-emerald-800"
                              : r.status === "Missed"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {r.status}
                        </span>
                        <span className="text-[10px] font-bold text-[#666]">[{r.priority}]</span>
                      </div>
                      <p className="mt-1 text-[#555]">
                        {r.patient_name} • Due {r.due_date} {r.due_time ? `at ${r.due_time}` : ""}
                      </p>
                      {r.notes && <p className="mt-1 text-[#666]">{r.notes}</p>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {r.status !== "Completed" && (
                        <button
                          onClick={() => void markReminder(r.id, "Completed")}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 size={13} /> Done
                        </button>
                      )}
                      <button
                        onClick={() => void deleteReminder(r.id)}
                        className="rounded-lg p-1.5 text-[#888] hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>

            {/* APPOINTMENTS */}
            <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs space-y-3">
              <h3 className="text-base font-bold text-[#302a52]">Scheduled & Missed Patient Appointments</h3>
              {appointments.length === 0 ? (
                <p className="text-xs text-[#777]">No patient appointments found.</p>
              ) : (
                appointments.map((a) => (
                  <div
                    key={a.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3.5 text-xs ${
                      a.status === "Missed" ? "border-rose-200 bg-rose-50/60" : "border-[#e5e2df] bg-[#fafaf9]"
                    }`}
                  >
                    <div>
                      <p className="font-bold text-[#302a52]">{a.patient_name} — {a.appointment_type}</p>
                      <p className="text-[11px] text-[#666]">{a.appointment_date} • {a.time_slot}</p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold inline-flex items-center gap-1 ${
                        a.status === "Missed"
                          ? "bg-rose-100 text-rose-800"
                          : a.status === "Completed"
                          ? "bg-gray-200 text-gray-700"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {a.status === "Missed" && <AlertTriangle size={11} />}
                      {a.status}
                    </span>
                  </div>
                ))
              )}
            </section>
          </div>

          {/* ADD REMINDER */}
          <form
            onSubmit={createReminder}
            className="h-fit rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs space-y-4"
          >
            <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52]">
              <Plus size={18} /> New Follow-up Reminder
            </h3>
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
                      {p.first_name} {p.last_name}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#555]">Reminder Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Review Day 5 blastocyst report"
                className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-[#555]">Due Date</label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#555]">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs"
                >
                  <option>High</option>
                  <option>Normal</option>
                  <option>Low</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#555]">Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] p-3 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-[#302a52] py-2.5 text-xs font-bold text-white hover:bg-[#403866] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Create Reminder"}
            </button>
          </form>
        </div>
      </div>
    </DoctorShell>
  );
}

function Stat({ label, value, warn = false }: { label: string; value: number; warn?: boolean }) {
  return (
    <div className={`rounded-2xl border p-5 shadow-xs ${warn ? "border-rose-200 bg-rose-50" : "border-[#e4e1df] bg-white"}`}>
      <p className="text-[11px] font-bold uppercase text-[#777]">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${warn ? "text-rose-800" : "text-[#302a52]"}`}>{value}</p>
    </div>
  );
}
