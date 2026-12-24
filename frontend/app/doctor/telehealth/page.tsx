"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  Phone,
  RefreshCw,
  Stethoscope,
  UserRound,
  Video,
  Wifi,
} from "lucide-react";
import VideoConsultationRoom from "../../components/VideoConsultationRoom";

const API_URL = "/api";

type DoctorAppointment = {
  id: number;
  patient_id: number;
  patient_name: string;
  patient_phone?: string;
  doctor_id?: number;
  appointment_date: string;
  time_slot: string;
  appointment_type: string;
  status: string;
  notes?: string;
  doctor_notes?: string;
  created_at?: string;
};

type ActiveRoom = {
  room_id: string;
  peers: Record<string, { name: string; role: string }>;
};

export default function DoctorTelehealthPage() {
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [activeRooms, setActiveRooms] = useState<ActiveRoom[]>([]);
  const [token, setToken] = useState<string>("");
  const [doctorName, setDoctorName] = useState<string>("Dr. Revival");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [selectedRoom, setSelectedRoom] = useState<{
    roomId: string;
    appointmentId: number | null;
    patientLabel: string;
  } | null>(null);

  useEffect(() => {
    const t =
      localStorage.getItem("doctor_token") ||
      sessionStorage.getItem("doctor_token") ||
      "";
    if (!t) {
      window.location.href = "/doctor/login";
      return;
    }
    setToken(t);
    const fn =
      localStorage.getItem("doctor_first_name") ||
      sessionStorage.getItem("doctor_first_name") ||
      "Dr.";
    const ln =
      localStorage.getItem("doctor_last_name") ||
      sessionStorage.getItem("doctor_last_name") ||
      "Revival";
    setDoctorName(`${fn} ${ln}`.trim());

    void loadVideoConsultations(t);
    void loadActiveRooms(t);

    const poll = setInterval(() => {
      void loadActiveRooms(t);
    }, 4000);
    return () => clearInterval(poll);
  }, []);

  async function loadVideoConsultations(t?: string) {
    try {
      setLoading(true);
      setError("");
      const auth = t || token;
      if (!auth) return;

      const res = await fetch(`${API_URL}/doctors/me/appointments`, {
        headers: { Authorization: `Bearer ${auth}` },
      });

      if (!res.ok) {
        throw new Error("Unable to load patient video consultation bookings.");
      }

      const data: DoctorAppointment[] = await res.json();
      const videoOnly = (Array.isArray(data) ? data : []).filter((a) =>
        (a.appointment_type || "").toLowerCase().includes("video")
      );
      setAppointments(videoOnly);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load video consultations."
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadActiveRooms(t?: string) {
    try {
      const auth = t || token;
      if (!auth) return;
      const res = await fetch(`${API_URL}/telehealth/active-rooms`, {
        headers: { Authorization: `Bearer ${auth}` },
      });
      if (res.ok) {
        const data = await res.json();
        setActiveRooms(Array.isArray(data.rooms) ? data.rooms : []);
      }
    } catch {
      // ignore transient error
    }
  }

  async function updateStatus(appId: number, status: string) {
    try {
      setUpdatingId(appId);
      if (!token) return;
      const res = await fetch(`${API_URL}/appointments/${appId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        await loadVideoConsultations();
      }
    } finally {
      setUpdatingId(null);
    }
  }

  const upcoming = appointments.filter(
    (a) => a.status !== "Cancelled" && a.status !== "Completed"
  );
  const past = appointments.filter(
    (a) => a.status === "Completed" || a.status === "Cancelled"
  );

  const isPatientWaiting = (roomId: string) =>
    activeRooms.some((r) => r.room_id === roomId && Boolean(r.peers?.patient));

  const lobbyWaiting = isPatientWaiting("clinic-live-room");

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#27252b]">
      <header className="sticky top-0 z-30 border-b border-[#e5e2df] bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 py-5 lg:px-10">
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
                REVIVAL IVF • DOCTOR TELEHEALTH (WEBRTC)
              </p>
              <h1 className="text-2xl font-bold text-[#302a52]">
                Live Patient Video Consultations
              </h1>
            </div>
          </div>

          <button
            onClick={() => {
              void loadVideoConsultations();
              void loadActiveRooms();
            }}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-[#ddd9d6] bg-white px-4 py-2.5 text-sm font-semibold text-[#4d4851] hover:bg-[#fafafa]"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-6 py-8 lg:px-10 space-y-8">
        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {error}
          </div>
        )}

        {/* SUMMARY BANNER */}
        <section className="rounded-3xl bg-gradient-to-r from-[#302a52] to-[#4e467a] p-6 sm:p-8 text-white shadow-lg">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-emerald-300">
                <Stethoscope size={14} />
                Built-In Encrypted WebRTC Video Room
              </div>
              <h2 className="mt-2 text-2xl font-bold">
                {upcoming.length} Upcoming Video Consultation{upcoming.length === 1 ? "" : "s"}
              </h2>
              <p className="mt-1 text-sm text-white/80 max-w-2xl">
                Connect directly with patients using real peer-to-peer WebRTC video, audio, screen sharing, and synced chat — no external Jitsi login required.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedRoom({
                    roomId: "clinic-live-room",
                    appointmentId: null,
                    patientLabel: "Instant Consultation Patient",
                  })
                }
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-emerald-600 transition"
              >
                <Video size={18} />
                {lobbyWaiting ? "Patient Waiting — Join Live Lobby" : "Open Instant Video Room"}
                {lobbyWaiting && <span className="h-2.5 w-2.5 rounded-full bg-white animate-ping" />}
              </button>
            </div>
          </div>
        </section>

        {/* ACTIVE WAITING PATIENTS ALERT */}
        {activeRooms.filter((r) => r.peers?.patient).length > 0 && (
          <section className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-emerald-900">
              <Wifi size={20} className="text-emerald-600 animate-pulse" />
              <div className="text-sm">
                <strong>Patient online in video room!</strong>{" "}
                {activeRooms
                  .filter((r) => r.peers?.patient)
                  .map((r) => `${r.peers.patient.name} (${r.room_id})`)
                  .join(", ")}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const waiting = activeRooms.find((r) => r.peers?.patient);
                if (waiting) {
                  const appMatch = waiting.room_id.startsWith("appointment-")
                    ? Number(waiting.room_id.replace("appointment-", "")) || null
                    : null;
                  setSelectedRoom({
                    roomId: waiting.room_id,
                    appointmentId: appMatch,
                    patientLabel: waiting.peers.patient.name,
                  });
                }
              }}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
            >
              Answer Video Call Now
            </button>
          </section>
        )}

        {/* LIVE WEBRTC CALL STAGE */}
        {selectedRoom && token && (
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#555159]">
                Active Room: <span className="text-[#302a52]">{selectedRoom.roomId}</span> •{" "}
                {selectedRoom.patientLabel}
              </p>
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                className="rounded-lg border border-[#d8d4d1] bg-white px-3 py-1 text-xs font-semibold text-[#302a52] hover:bg-[#f5f4f3]"
              >
                Close Video Stage
              </button>
            </div>
            <VideoConsultationRoom
              key={selectedRoom.roomId}
              roomId={selectedRoom.roomId}
              appointmentId={selectedRoom.appointmentId}
              role="doctor"
              displayName={doctorName}
              remoteLabel={selectedRoom.patientLabel}
              token={token}
              onCallEnded={() => {
                setSelectedRoom(null);
                void loadActiveRooms();
              }}
            />
          </section>
        )}

        {/* SCHEDULED PATIENT VIDEO BOOKINGS */}
        <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 sm:p-8 shadow-sm">
          <h3 className="text-lg font-bold text-[#302a52] mb-5">
            Scheduled Patient Video Consultations
          </h3>

          {loading ? (
            <p className="text-sm text-[#77737a]">Loading patient video bookings...</p>
          ) : upcoming.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d8d4d1] bg-[#fafaf9] p-8 text-center">
              <Video size={32} className="mx-auto text-[#979298]" />
              <p className="mt-3 text-sm font-semibold text-[#302a52]">
                No upcoming patient video consultations booked yet.
              </p>
              <p className="mt-1 text-xs text-[#77737a]">
                Patients who book a Video Consultation appear here with a dedicated WebRTC call room.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {upcoming.map((app) => {
                const roomId = `appointment-${app.id}`;
                const waiting = isPatientWaiting(roomId);
                const cleanPhone = (app.patient_phone || "").replace(/\D/g, "");
                return (
                  <div
                    key={app.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                      waiting
                        ? "border-emerald-400 bg-emerald-50/40 ring-2 ring-emerald-400/30"
                        : "border-[#e5e2df] bg-[#fafaf9]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e9e6ef] text-[#302a52]">
                            <UserRound size={18} />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#302a52]">
                              {app.patient_name}
                            </p>
                            <p className="text-xs text-[#77737a]">
                              P{String(app.patient_id).padStart(3, "0")} • Room: {roomId}
                              {app.patient_phone ? ` • ${app.patient_phone}` : ""}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            waiting
                              ? "bg-emerald-600 text-white animate-pulse"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {waiting ? "Waiting Online" : app.status}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                        <div className="flex items-center gap-2 rounded-xl bg-white p-2.5 border border-[#e5e2df]">
                          <CalendarDays size={14} className="text-[#70658f]" />
                          <span className="font-semibold text-[#302a52]">
                            {app.appointment_date}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 rounded-xl bg-white p-2.5 border border-[#e5e2df]">
                          <Clock size={14} className="text-[#70658f]" />
                          <span className="font-semibold text-[#302a52]">
                            {app.time_slot}
                          </span>
                        </div>
                      </div>

                      {app.notes && (
                        <p className="mt-3 rounded-xl bg-white p-3 text-xs text-[#555159] border border-[#e5e2df]">
                          <strong>Patient Note:</strong> {app.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#e5e2df]">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedRoom({
                            roomId,
                            appointmentId: app.id,
                            patientLabel: app.patient_name,
                          })
                        }
                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition ${
                          waiting
                            ? "bg-emerald-600 hover:bg-emerald-700"
                            : "bg-[#302a52] hover:bg-[#433b6e]"
                        }`}
                      >
                        <Video size={14} />
                        {waiting ? "Answer Live Call" : "Start Video Call"}
                      </button>
                      {cleanPhone && (
                        <a
                          href={`tel:${cleanPhone}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8d4d1] bg-white px-3 py-2 text-xs font-semibold text-[#302a52] hover:bg-[#f5f4f3]"
                        >
                          <Phone size={14} />
                          Call Phone
                        </a>
                      )}
                      {app.status !== "Confirmed" && (
                        <button
                          onClick={() => updateStatus(app.id, "Confirmed")}
                          disabled={updatingId === app.id}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          <CheckCircle2 size={14} />
                          Confirm
                        </button>
                      )}
                      <button
                        onClick={() => updateStatus(app.id, "Completed")}
                        disabled={updatingId === app.id}
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        Mark Completed
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {past.length > 0 && (
          <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 sm:p-8 shadow-sm">
            <h3 className="text-base font-bold text-[#302a52] mb-4">
              Past / Completed Video Consultations ({past.length})
            </h3>
            <div className="space-y-2">
              {past.map((app) => (
                <div
                  key={app.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5e2df] bg-[#fafaf9] px-4 py-3 text-xs"
                >
                  <span className="font-bold text-[#302a52]">{app.patient_name}</span>
                  <span className="text-[#666]">
                    {app.appointment_date} • {app.time_slot}
                  </span>
                  <span className="rounded-full bg-gray-200 px-2.5 py-0.5 font-semibold text-gray-700">
                    {app.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
