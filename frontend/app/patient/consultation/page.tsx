"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  FileText,
  HeartPulse,
  Menu,
  Phone,
  ShieldCheck,
  Video,
  X,
} from "lucide-react";
import VideoConsultationRoom from "../../components/VideoConsultationRoom";

const API_URL = "/api";

type Patient = {
  patient_id?: number;
  user_id?: number;
  first_name?: string;
  last_name?: string;
  email?: string;
  ongoing_treatments?: string;
  current_medications?: string;
};

type VideoBooking = {
  id: number;
  appointment_date: string;
  time_slot: string;
  appointment_type: string;
  status: string;
  notes?: string;
  doctor_name?: string;
};

export default function PatientConsultationPage() {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [token, setToken] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Active video room selection
  const [activeRoom, setActiveRoom] = useState<{
    roomId: string;
    appointmentId: number | null;
    label: string;
  } | null>(null);

  // Video consultation bookings
  const [videoBookings, setVideoBookings] = useState<VideoBooking[]>([]);
  const [videoDate, setVideoDate] = useState("");
  const [videoSlot, setVideoSlot] = useState("10:30 AM");
  const [videoNotes, setVideoNotes] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState("");
  const [bookingError, setBookingError] = useState("");

  useEffect(() => {
    // Avoid SSR/client date mismatch
    const d = new Date();
    d.setDate(d.getDate() + 1);
    setVideoDate(d.toISOString().split("T")[0]);

    const t =
      localStorage.getItem("patient_token") ||
      sessionStorage.getItem("patient_token") ||
      "";
    if (!t) {
      window.location.href = "/patient/login";
      return;
    }
    setToken(t);
    void loadPatientData(t);
  }, []);

  async function loadPatientData(authToken?: string) {
    try {
      const t = authToken || token;
      if (!t) return;

      const [meRes, appRes] = await Promise.all([
        fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${t}` },
        }),
        fetch(`${API_URL}/patients/me/appointments`, {
          headers: { Authorization: `Bearer ${t}` },
        }),
      ]);

      if (meRes.ok) {
        const data = await meRes.json();
        setPatient(data);
      }

      if (appRes.ok) {
        const appData = await appRes.json();
        const onlyVideo = (Array.isArray(appData) ? appData : []).filter(
          (a: VideoBooking) =>
            (a.appointment_type || "").toLowerCase().includes("video")
        );
        setVideoBookings(onlyVideo);
      }
    } catch {
      // Keep UI functional
    }
  }

  async function handleBookVideoConsultation(e: React.FormEvent) {
    e.preventDefault();
    try {
      setBookingLoading(true);
      setBookingError("");
      setBookingSuccess("");
      if (!token) {
        window.location.href = "/patient/login";
        return;
      }
      const res = await fetch(`${API_URL}/appointments/book`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          appointment_date: videoDate,
          time_slot: videoSlot,
          appointment_type: "Video Consultation",
          notes: videoNotes || "Patient requested video consultation",
        }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data?.detail || "Failed to book video consultation.");
      setBookingSuccess(
        `Video consultation booked for ${videoDate} at ${videoSlot}. Your doctor can now see it in Doctor Telehealth.`
      );
      setVideoNotes("");
      await loadPatientData();
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Booking failed.");
    } finally {
      setBookingLoading(false);
    }
  }

  const patientName = patient?.first_name
    ? `${patient.first_name} ${patient.last_name || ""}`.trim()
    : "Patient";

  const activeBookings = videoBookings.filter(
    (b) => b.status !== "Cancelled" && b.status !== "Completed"
  );

  return (
    <div className="min-h-screen bg-[#1c182c] text-white">
      {sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed bottom-0 left-0 top-0 z-50 w-[280px] border-r border-white/10 bg-[#25203b] transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-[88px] items-center justify-between border-b border-white/10 px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#70658f] to-[#403866] text-white shadow-md">
                <HeartPulse size={23} />
              </div>
              <div>
                <p className="text-[15px] font-bold tracking-[0.08em] text-white">
                  REVIVAL IVF
                </p>
                <p className="mt-0.5 text-xs text-white/60">Patient Portal</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-2 text-white/60 hover:bg-white/10 lg:hidden"
            >
              <X size={20} />
            </button>
          </div>

          <div className="px-4 py-7">
            <p className="px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-white/40">
              Navigation
            </p>
            <nav className="mt-4 space-y-2">
              <a
                href="/patient/dashboard"
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-[14px] font-medium text-white/70 hover:bg-white/10 hover:text-white"
              >
                <Activity size={18} />
                Dashboard
              </a>
              <a
                href="/patient/consultation"
                className="flex items-center gap-3 rounded-xl bg-[#302a52] border border-white/20 px-4 py-3 text-[14px] font-semibold text-white shadow-sm"
              >
                <Video size={18} className="text-emerald-400" />
                <span>Video Consultation</span>
                <span className="ml-auto flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              </a>
              <a
                href="/patient/appointments"
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-[14px] font-medium text-white/70 hover:bg-white/10 hover:text-white"
              >
                <CalendarDays size={18} />
                Appointments
              </a>
              <a
                href="/patient/reports"
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-[14px] font-medium text-white/70 hover:bg-white/10 hover:text-white"
              >
                <FileText size={18} />
                My Reports
              </a>
            </nav>
          </div>

          <div className="mt-auto border-t border-white/10 p-5">
            <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#70658f]/40 font-bold text-white">
                {patient?.first_name?.[0] || "P"}
              </div>
              <div className="overflow-hidden">
                <p className="truncate text-xs font-bold text-white">
                  {patientName}
                </p>
                <p className="truncate text-[10px] text-white/50">
                  {patient?.email || "Patient Account"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <div className="lg:pl-[280px]">
        <header className="flex h-16 items-center justify-between border-b border-white/10 bg-[#221d37] px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-white/70 hover:bg-white/10 lg:hidden"
            >
              <Menu size={22} />
            </button>
            <a
              href="/patient/dashboard"
              className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/15"
            >
              <ArrowLeft size={14} />
              Return to Dashboard
            </a>
          </div>
          <div className="flex items-center gap-2 text-xs text-white/70">
            <ShieldCheck size={16} className="text-emerald-400" />
            <span>Encrypted WebRTC Telehealth</span>
          </div>
        </header>

        <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8 space-y-6">
          {/* LIVE VIDEO ROOM */}
          {activeRoom && token ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Connected Room: {activeRoom.roomId} • {activeRoom.label}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveRoom(null)}
                  className="rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Leave Room
                </button>
              </div>
              <VideoConsultationRoom
                key={activeRoom.roomId}
                roomId={activeRoom.roomId}
                appointmentId={activeRoom.appointmentId}
                role="patient"
                displayName={patientName}
                remoteLabel="Dr. Revival"
                token={token}
                onCallEnded={() => setActiveRoom(null)}
              />
            </div>
          ) : (
            <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-r from-[#2c254d] to-[#1f3b3c] p-6 sm:p-8 shadow-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                Direct Built-In WebRTC Video Call
              </span>
              <h1 className="mt-3 text-2xl sm:text-3xl font-bold text-white">
                Video Consultation with Dr. Revival
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-white/75 leading-6">
                Join a secure peer-to-peer video call directly inside Revival IVF with working microphone, camera, screen sharing, and live synced doctor chat. No third-party login required.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setActiveRoom({
                      roomId: "clinic-live-room",
                      appointmentId: null,
                      label: "Instant Clinic Video Lobby",
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-lg hover:bg-emerald-600 transition"
                >
                  <Video size={18} />
                  Start Live Video Call with Doctor
                </button>
                <a
                  href="https://wa.me/916363684443?text=Hello%20Doctor%2C%20I%20am%20calling%20for%20my%20Revival%20IVF%20video%20consultation."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-xs font-bold text-white hover:bg-white/20 transition"
                >
                  <Video size={15} />
                  Backup: WhatsApp Video
                </a>
                <a
                  href="tel:+916363684443"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-xs font-bold text-white hover:bg-white/20 transition"
                >
                  <Phone size={15} />
                  Backup: Call +91 6363684443
                </a>
              </div>
            </div>
          )}

          {/* SCHEDULED VIDEO CALLS + BOOKING FORM */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* YOUR SCHEDULED VIDEO CONSULTATIONS */}
            <div className="rounded-3xl border border-white/10 bg-[#25203b] p-6 shadow-xl">
              <h2 className="text-lg font-bold text-white">
                Your Scheduled Video Calls ({activeBookings.length})
              </h2>
              <p className="mt-1 text-xs text-white/60">
                Each booked appointment has its own private encrypted video room.
              </p>

              <div className="mt-4 space-y-3">
                {activeBookings.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-5 text-xs text-white/60">
                    No scheduled video consultations yet. Book a slot on the right or join the Instant Clinic Video Lobby above.
                  </p>
                ) : (
                  activeBookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-white">
                          {b.doctor_name || "Dr. Revival"} • {b.appointment_date}
                        </p>
                        <p className="text-xs text-white/65">
                          Time: {b.time_slot} • Room: appointment-{b.id}
                        </p>
                        <span className="mt-1 inline-block rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          {b.status}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveRoom({
                            roomId: `appointment-${b.id}`,
                            appointmentId: b.id,
                            label: `${b.appointment_date} at ${b.time_slot}`,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                      >
                        <Video size={14} />
                        Join Room
                      </button>
                    </div>
                  ))
                )}
              </div>

              {patient && (
                <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs">
                  <p className="font-bold uppercase tracking-wider text-emerald-300 text-[10px]">
                    Active Treatment Protocol
                  </p>
                  <p className="mt-1 text-white/85">
                    {patient.ongoing_treatments ||
                      "Standard IVF Evaluation & Monitoring"}
                  </p>
                  <p className="mt-2 font-bold uppercase tracking-wider text-emerald-300 text-[10px]">
                    Current Medications
                  </p>
                  <p className="mt-1 text-white/75">
                    {patient.current_medications || "As prescribed by your specialist"}
                  </p>
                </div>
              )}
            </div>

            {/* BOOK A VIDEO CONSULTATION */}
            <form
              onSubmit={handleBookVideoConsultation}
              className="rounded-3xl border border-white/10 bg-[#25203b] p-6 shadow-xl space-y-4"
            >
              <div>
                <h2 className="text-lg font-bold text-white">
                  Schedule a Video Consultation
                </h2>
                <p className="mt-1 text-xs text-white/60">
                  Your booking appears directly in the Doctor Telehealth queue.
                </p>
              </div>

              {bookingSuccess && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 p-3 text-xs text-emerald-200">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                  <span>{bookingSuccess}</span>
                </div>
              )}
              {bookingError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/15 p-3 text-xs text-rose-200">
                  {bookingError}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-bold uppercase text-white/60">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={videoDate}
                    onChange={(e) => setVideoDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-white/60">
                    Preferred Slot
                  </label>
                  <select
                    value={videoSlot}
                    onChange={(e) => setVideoSlot(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#1c182c] px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-400"
                  >
                    <option>09:30 AM</option>
                    <option>10:30 AM</option>
                    <option>11:30 AM</option>
                    <option>02:00 PM</option>
                    <option>04:00 PM</option>
                    <option>06:00 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-white/60">
                  Notes / Topics to Discuss
                </label>
                <textarea
                  rows={3}
                  value={videoNotes}
                  onChange={(e) => setVideoNotes(e.target.value)}
                  placeholder="Optional question or update for Dr. Revival..."
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs text-white placeholder:text-white/40 outline-none focus:border-emerald-400"
                />
              </div>

              <button
                type="submit"
                disabled={bookingLoading || !videoDate}
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50 transition"
              >
                {bookingLoading ? "Booking..." : "Book Video Consultation"}
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
