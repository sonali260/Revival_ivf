"use client";

import { useEffect, useState, FormEvent } from "react";
import {
  Activity,
  CalendarDays,
  Clock,
  CheckCircle2,
  FileText,
  HeartPulse,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  Stethoscope,
  UserRound,
  X,
  AlertCircle,
  MapPin,
  CalendarCheck,
  Ban,
  Video,
} from "lucide-react";
import { safeFetchJson } from "@/lib/api";

const API_URL = "/api";

type Appointment = {
  id: number;
  patient_id: number;
  doctor_id: number;
  doctor_name: string;
  doctor_specialization?: string;
  appointment_date: string;
  time_slot: string;
  appointment_type: string;
  status: string;
  notes?: string;
  doctor_notes?: string;
  created_at?: string;
};

const PROCEDURE_TYPES = [
  {
    title: "IVF Initial Consultation",
    desc: "Comprehensive review of medical history, ovarian reserve, and customized cycle roadmap.",
    duration: "45 mins",
  },
  {
    title: "Follicle Tracking Ultrasound",
    desc: "Transvaginal sonography to monitor follicle recruitment, growth kinetics, and endometrial lining.",
    duration: "30 mins",
  },
  {
    title: "Embryo Transfer Consultation",
    desc: "Review blastocyst grading (Gardner scores), uterine readiness, and transfer day scheduling.",
    duration: "30 mins",
  },
  {
    title: "Egg Retrieval Follow-up",
    desc: "Post-oocyte pickup recovery assessment, fertilisation count, and embryo culture update.",
    duration: "30 mins",
  },
  {
    title: "Hormonal Assessment & Blood Profile",
    desc: "Serum estradiol (E2), progesterone (P4), and beta-hCG monitoring.",
    duration: "20 mins",
  },
];

const TIME_SLOTS = [
  "09:30 AM",
  "10:30 AM",
  "11:30 AM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
];

export default function PatientAppointmentsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState("");

  // Form states
  const [selectedType, setSelectedType] = useState(PROCEDURE_TYPES[0].title);
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split("T")[0];
  });
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [notes, setNotes] = useState("");

  const [patientName, setPatientName] = useState("Patient");

  useEffect(() => {
    loadAppointments();
  }, []);

  async function loadAppointments() {
    setLoading(true);
    setError("");

    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("patient_token") || sessionStorage.getItem("patient_token")
          : null;

      if (!token) {
        window.location.href = "/patient/login";
        return;
      }

      const pFirst = localStorage.getItem("patient_first_name") || "";
      const pLast = localStorage.getItem("patient_last_name") || "";
      if (pFirst || pLast) {
        setPatientName(`${pFirst} ${pLast}`.trim());
      }

      const res = await fetch(`${API_URL}/patients/me/appointments`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await safeFetchJson(res);
      const list = Array.isArray(data) ? data : data?.appointments || [];
      setAppointments(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading appointments.");
    } finally {
      setLoading(false);
    }
  }

  async function handleBookAppointment(e: FormEvent) {
    e.preventDefault();
    setBookingLoading(true);
    setBookingError("");
    setSuccess("");

    try {
      const token =
        localStorage.getItem("patient_token") || sessionStorage.getItem("patient_token");
      if (!token) {
        window.location.href = "/patient/login";
        return;
      }

      const response = await fetch(`${API_URL}/appointments/book`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          appointment_type: selectedType,
          appointment_date: selectedDate,
          time_slot: selectedSlot,
          notes: notes.trim(),
        }),
      });

      await safeFetchJson(response);

      setSuccess("Your appointment has been successfully scheduled and confirmed!");
      setBookingOpen(false);
      setNotes("");
      await loadAppointments();
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Failed to book appointment.");
    } finally {
      setBookingLoading(false);
    }
  }

  async function handleCancelAppointment(id: number) {
    if (!confirm("Are you sure you want to cancel this appointment?")) return;

    try {
      const token =
        localStorage.getItem("patient_token") || sessionStorage.getItem("patient_token");
      if (!token) return;

      const res = await fetch(`${API_URL}/appointments/${id}/cancel`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });

      await safeFetchJson(res);

      setSuccess("Appointment has been cancelled.");
      await loadAppointments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cancelling appointment.");
    }
  }

  function handleLogout() {
    localStorage.clear();
    sessionStorage.clear();
    window.location.href = "/patient/login";
  }

  const upcomingAppointments = appointments.filter(
    (a) => a.status !== "Completed" && a.status !== "Cancelled"
  );
  const pastAppointments = appointments.filter(
    (a) => a.status === "Completed" || a.status === "Cancelled"
  );

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#27252b]">
      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <button
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/20 lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed bottom-0 left-0 top-0 z-50 w-[280px] border-r border-[#e6e3e1] bg-white transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-[92px] items-center justify-between border-b border-[#eeecea] px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#302a52] text-white">
                <HeartPulse size={23} />
              </div>
              <div>
                <p className="text-[15px] font-bold tracking-[0.08em] text-[#302a52]">
                  REVIVAL IVF
                </p>
                <p className="mt-0.5 text-xs text-[#99959a]">Patient Portal</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-2 text-[#77737a] hover:bg-[#f5f4f3] lg:hidden"
            >
              <X size={20} />
            </button>
          </div>

          <div className="px-4 py-7">
            <p className="px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[#aaa6ab]">
              My Care
            </p>
            <nav className="mt-4 space-y-2">
              <a
                href="/patient/dashboard"
                className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-[15px] font-medium text-[#656168] transition hover:bg-[#f5f4f3] hover:text-[#302a52]"
              >
                <Activity size={20} />
                Dashboard
              </a>
              <a
                href="/patient/consultation"
                className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-[15px] font-medium text-[#656168] transition hover:bg-[#f5f4f3] hover:text-[#302a52]"
              >
                <Video size={20} className="text-emerald-600" />
                <span className="flex-1">Video Consultation</span>
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              </a>
              <a
                href="/patient/appointments"
                className="flex items-center gap-3 rounded-xl bg-[#302a52] px-4 py-3.5 text-[15px] font-medium text-white shadow-sm"
              >
                <CalendarDays size={20} />
                Appointments
              </a>
              <a
                href="/patient/reports"
                className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-[15px] font-medium text-[#656168] transition hover:bg-[#f5f4f3] hover:text-[#302a52]"
              >
                <FileText size={20} />
                My Reports
              </a>
            </nav>
          </div>

          <div className="mt-auto p-5">
            <div className="rounded-2xl border border-[#e7e4e2] bg-[#fafaf9] p-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={19} className="text-[#6d6486]" />
                <span className="text-sm font-semibold text-[#49464c]">
                  Encrypted Health Records
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 text-[#858188]">
                All IVF consultations and procedure timings are securely synchronized with clinic coordinators.
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="mt-4 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-medium text-[#77737a] hover:bg-[#f5f4f3] hover:text-[#302a52]"
            >
              <LogOut size={19} />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <div className="lg:pl-[280px]">
        {/* HEADER */}
        <header className="sticky top-0 z-30 flex h-[82px] items-center justify-between border-b border-[#e6e3e1] bg-white/95 px-5 backdrop-blur-md sm:px-8 lg:px-10">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2.5 text-[#555159] hover:bg-[#f4f3f2] lg:hidden"
          >
            <Menu size={23} />
          </button>

          <div>
            <p className="text-sm text-[#969197]">Patient Portal</p>
            <h1 className="mt-1 text-xl font-bold text-[#302a52]">
              Clinical IVF Appointments
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setBookingOpen(true);
                setBookingError("");
              }}
              className="flex items-center gap-2 rounded-xl bg-[#302a52] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#403866]"
            >
              <PlusCircle size={18} />
              Book Consultation
            </button>
          </div>
        </header>

        {/* CONTENT */}
        <main className="mx-auto max-w-[1300px] px-5 py-8 sm:px-8 lg:px-10">
          {error && (
            <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700 flex items-center gap-2">
              <AlertCircle size={18} className="shrink-0" />
              {error}
            </div>
          )}

          {success && (
            <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
              {success}
            </div>
          )}

          {/* UPCOMING APPOINTMENTS SECTION */}
          <section className="mb-10">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-bold text-[#302a52]">
                  Upcoming Appointments ({upcomingAppointments.length})
                </h2>
                <p className="text-xs text-[#87838b] mt-1">
                  Scheduled clinical consultations, ultrasound scans, and embryology reviews
                </p>
              </div>
            </div>

            {loading ? (
              <div className="rounded-3xl border border-[#e4e1df] bg-white p-12 text-center shadow-sm">
                <Activity size={28} className="mx-auto animate-spin text-[#70658f]" />
                <p className="mt-3 text-sm text-[#747078]">Loading your appointments...</p>
              </div>
            ) : upcomingAppointments.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#ddd8d5] bg-white p-10 text-center shadow-sm">
                <CalendarCheck size={40} className="mx-auto text-[#aaa5ac]" />
                <h3 className="mt-3 text-base font-bold text-[#302a52]">
                  No Upcoming Appointments
                </h3>
                <p className="mt-1 text-xs text-[#747078] max-w-sm mx-auto">
                  You currently have no scheduled appointments. Book your next IVF consultation, ultrasound scan, or review session below.
                </p>
                <button
                  onClick={() => setBookingOpen(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#302a52] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#403866]"
                >
                  <PlusCircle size={16} />
                  Book Your First Consultation
                </button>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {upcomingAppointments.map((app) => (
                  <div
                    key={app.id}
                    className="overflow-hidden rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-[0_10px_30px_rgba(45,42,50,0.04)] transition hover:shadow-md"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f0ecfc] text-[#554a7c]">
                          <Stethoscope size={22} />
                        </div>
                        <div>
                          <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 border border-emerald-200">
                            {app.status}
                          </span>
                          <h3 className="mt-1 text-base font-bold text-[#302a52]">
                            {app.appointment_type}
                          </h3>
                        </div>
                      </div>

                      <button
                        onClick={() => handleCancelAppointment(app.id)}
                        className="rounded-lg p-1.5 text-[#969197] hover:bg-red-50 hover:text-red-600 transition"
                        title="Cancel Appointment"
                      >
                        <Ban size={17} />
                      </button>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#eeecea] bg-[#fafaf9] p-4 text-xs">
                      <div>
                        <p className="text-[#9e9a9f] font-semibold uppercase tracking-wider text-[10px]">Date</p>
                        <p className="mt-1 font-bold text-[#302a52] flex items-center gap-1.5">
                          <CalendarDays size={14} className="text-[#70658f]" />
                          {app.appointment_date}
                        </p>
                      </div>

                      <div>
                        <p className="text-[#9e9a9f] font-semibold uppercase tracking-wider text-[10px]">Time Slot</p>
                        <p className="mt-1 font-bold text-[#302a52] flex items-center gap-1.5">
                          <Clock size={14} className="text-[#70658f]" />
                          {app.time_slot}
                        </p>
                      </div>

                      <div className="col-span-2 pt-2 border-t border-[#eeecea]">
                        <p className="text-[#9e9a9f] font-semibold uppercase tracking-wider text-[10px]">Specialist</p>
                        <p className="mt-1 font-semibold text-[#443e48]">
                          {app.doctor_name} ({app.doctor_specialization || "IVF Specialist"})
                        </p>
                      </div>
                    </div>

                    {app.notes && (
                      <div className="mt-4 text-xs text-[#666269] bg-white rounded-xl border border-[#eeecea] p-3">
                        <span className="font-semibold text-[#302a52]">Consultation Notes: </span>
                        {app.notes}
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between pt-3 border-t border-[#eeecea]">
                      <span className="text-[11px] text-[#888] flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        Telehealth Ready
                      </span>
                      <a
                        href="/patient/consultation"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-xs"
                      >
                        <Video size={14} />
                        Join Video Consultation
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* PAST APPOINTMENTS */}
          {pastAppointments.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-bold text-[#302a52] mb-5">
                Past Appointments & History ({pastAppointments.length})
              </h2>

              <div className="rounded-3xl border border-[#e4e1df] bg-white overflow-hidden shadow-sm">
                <div className="divide-y divide-[#eeecea]">
                  {pastAppointments.map((app) => (
                    <div key={app.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              app.status === "Completed"
                                ? "bg-slate-100 text-slate-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {app.status}
                          </span>
                          <h4 className="font-bold text-sm text-[#302a52]">{app.appointment_type}</h4>
                        </div>
                        <p className="mt-1 text-xs text-[#87838b]">
                          {app.appointment_date} at {app.time_slot} • Attending: {app.doctor_name}
                        </p>
                        {app.doctor_notes && (
                          <p className="mt-1 text-xs text-[#555058] bg-[#f7f6f5] p-2 rounded-lg">
                            <span className="font-semibold">Doctor Follow-up:</span> {app.doctor_notes}
                          </p>
                        )}
                      </div>

                      <span className="text-xs font-semibold text-[#8b878f] self-start sm:self-center">
                        Ref #{app.id}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* PROCEDURE INFO GUIDE */}
          <section className="mt-10 rounded-3xl border border-[#e5e1df] bg-white p-7 shadow-sm">
            <h3 className="text-base font-bold text-[#302a52] flex items-center gap-2">
              <Stethoscope size={18} className="text-[#70658f]" />
              IVF Treatment Procedure Guide
            </h3>
            <p className="mt-1 text-xs text-[#858189]">
              Revival IVF clinical appointments follow established evidence-based protocols to maximize cycle outcomes.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PROCEDURE_TYPES.map((proc) => (
                <div key={proc.title} className="rounded-2xl border border-[#eeecea] bg-[#fafaf9] p-4 text-xs">
                  <p className="font-bold text-[#302a52]">{proc.title}</p>
                  <p className="mt-1 text-[#666269] leading-5">{proc.desc}</p>
                  <span className="mt-3 inline-block rounded-md bg-[#302a52]/5 px-2 py-0.5 font-semibold text-[#504575]">
                    Duration: {proc.duration}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>

      {/* BOOKING MODAL */}
      {bookingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-3xl border border-[#dfdcd9] bg-white p-7 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#eeecea] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#99949a]">
                  REVIVAL IVF APPOINTMENTS
                </p>
                <h3 className="text-xl font-bold text-[#302a52] mt-0.5">
                  Book a Clinical Consultation
                </h3>
              </div>
              <button
                onClick={() => setBookingOpen(false)}
                className="rounded-xl p-2 text-[#77737a] hover:bg-[#f5f4f3]"
              >
                <X size={20} />
              </button>
            </div>

            {bookingError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                {bookingError}
              </div>
            )}

            <form onSubmit={handleBookAppointment} className="mt-5 space-y-5">
              {/* PROCEDURE TYPE */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#555159] mb-2">
                  Select Procedure / Consultation Type
                </label>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full h-12 rounded-xl border border-[#d9d5d2] bg-[#fafaf9] px-4 text-sm font-semibold text-[#302a52] outline-none focus:border-[#70658f] focus:bg-white"
                >
                  {PROCEDURE_TYPES.map((p) => (
                    <option key={p.title} value={p.title}>
                      {p.title} ({p.duration})
                    </option>
                  ))}
                </select>
              </div>

              {/* DATE PICKER */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#555159] mb-2">
                  Preferred Date
                </label>
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  required
                  className="w-full h-12 rounded-xl border border-[#d9d5d2] bg-[#fafaf9] px-4 text-sm text-[#302a52] outline-none focus:border-[#70658f] focus:bg-white"
                />
              </div>

              {/* TIME SLOTS */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#555159] mb-2">
                  Select Time Slot
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      type="button"
                      key={slot}
                      onClick={() => setSelectedSlot(slot)}
                      className={`h-10 rounded-xl text-xs font-semibold transition border ${
                        selectedSlot === slot
                          ? "bg-[#302a52] text-white border-[#302a52] shadow-sm"
                          : "bg-[#fafaf9] text-[#555159] border-[#e2dedb] hover:bg-white"
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* NOTES */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#555159] mb-2">
                  Visit Reason or Specific Symptoms (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="e.g. Inquire regarding follicular development, trigger timing, or hormonal protocol adjustments..."
                  className="w-full rounded-xl border border-[#d9d5d2] bg-[#fafaf9] p-3 text-sm text-[#302a52] outline-none focus:border-[#70658f] focus:bg-white"
                />
              </div>

              {/* ACTIONS */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#eeecea]">
                <button
                  type="button"
                  onClick={() => setBookingOpen(false)}
                  className="rounded-xl border border-[#d9d5d2] px-5 py-2.5 text-sm font-semibold text-[#666269] hover:bg-[#f7f6f5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="flex items-center gap-2 rounded-xl bg-[#302a52] px-6 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-[#403866] disabled:opacity-60"
                >
                  {bookingLoading ? (
                    <>
                      <Activity size={16} className="animate-spin" />
                      Scheduling...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} />
                      Confirm & Schedule
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
