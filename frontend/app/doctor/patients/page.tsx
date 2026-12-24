"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  Plus,
  Search,
  UserRound,
  X,
  Phone,
  Mail,
  CalendarDays,
  Droplets,
  Trash2,
  AlertTriangle,
  ShieldAlert,
  ArrowLeft,
  CheckCircle2,
  Clock,
} from "lucide-react";

const API_URL = "/api";

type Patient = {
  id: number;
  patient_id?: number;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  dob: string | null;
  gender: string | null;
  blood_group: string | null;
};

type FormData = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  dob: string;
  gender: string;
  blood_group: string;
};

const emptyForm: FormData = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  dob: "",
  gender: "",
  blood_group: "",
};

export default function DoctorPatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showAddPatient, setShowAddPatient] = useState(false);
  const [patientToDelete, setPatientToDelete] = useState<Patient | null>(null);
  const [search, setSearch] = useState("");

  const [form, setForm] = useState<FormData>(emptyForm);

  useEffect(() => {
    loadPatients();
  }, []);

  async function loadPatients() {
    try {
      setLoading(true);
      setError("");

      const token =
        localStorage.getItem("doctor_token") ||
        sessionStorage.getItem("doctor_token") ||
        localStorage.getItem("access_token") ||
        sessionStorage.getItem("access_token");

      if (!token) {
        window.location.href = "/doctor/login";
        return;
      }

      const response = await fetch(`${API_URL}/doctors/patients`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to load patients.");
      }

      const result = await response.json();
      const patientList = Array.isArray(result)
        ? result
        : result.patients || [];

      const normalizedPatients: Patient[] = patientList.map(
        (item: Record<string, unknown>) => ({
          id: Number(item.id || item.patient_id),
          patient_id: Number(item.id || item.patient_id),
          first_name: String(item.first_name || ""),
          last_name: String(item.last_name || ""),
          email: item.email ? String(item.email) : null,
          phone: item.phone ? String(item.phone) : null,
          dob: item.dob ? String(item.dob) : null,
          gender: item.gender ? String(item.gender) : null,
          blood_group: item.blood_group ? String(item.blood_group) : null,
        })
      );

      setPatients(normalizedPatients);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Unable to load patients."
      );
    } finally {
      setLoading(false);
    }
  }

  function updateField(field: keyof FormData, value: string) {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  async function addPatient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const token =
        localStorage.getItem("doctor_token") ||
        sessionStorage.getItem("doctor_token") ||
        localStorage.getItem("access_token") ||
        sessionStorage.getItem("access_token");

      if (!token) {
        window.location.href = "/doctor/login";
        return;
      }

      const response = await fetch(`${API_URL}/doctors/patients`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          dob: form.dob,
          gender: form.gender,
          blood_group: form.blood_group.trim() || null,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.detail || "Unable to add patient.");
      }

      setSuccess("Patient registered successfully.");
      setForm(emptyForm);
      setShowAddPatient(false);
      await loadPatients();
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Unable to add patient."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePatient() {
    if (!patientToDelete) return;
    try {
      setDeleting(true);
      setError("");
      setSuccess("");

      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("doctor_token") ||
            sessionStorage.getItem("doctor_token")
          : null;

      if (!token) {
        window.location.href = "/doctor/login";
        return;
      }

      const pId = patientToDelete.id || patientToDelete.patient_id;
      const response = await fetch(`${API_URL}/doctors/patients/${pId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.detail || "Unable to delete patient.");
      }

      const result = await response.json();
      setSuccess(
        result.message || `Patient #${pId} deleted successfully.`
      );
      setPatients((prev) =>
        prev.filter((p) => (p.id || p.patient_id) !== pId)
      );
      setPatientToDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error deleting patient.");
    } finally {
      setDeleting(false);
    }
  }

  const filteredPatients = patients.filter((patient) => {
    const fullName = `${patient.first_name} ${patient.last_name}`.toLowerCase();
    const searchText = search.toLowerCase();

    return (
      fullName.includes(searchText) ||
      patient.email?.toLowerCase().includes(searchText) ||
      patient.phone?.toLowerCase().includes(searchText) ||
      String(patient.id).includes(searchText)
    );
  });

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#27252b]">
      {/* HEADER */}
      <header className="border-b border-[#e5e2df] bg-white sticky top-0 z-30">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-6 py-5 lg:px-10">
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
                REVIVAL IVF CLINICAL PORTAL
              </p>
              <h1 className="text-2xl font-bold text-[#302a52]">
                Patient Roster & Records
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/doctor/timelapse"
              className="hidden sm:flex items-center gap-2 rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-4 py-2.5 text-xs font-bold text-[#302a52] hover:bg-white transition"
            >
              <Clock size={16} className="text-emerald-700" />
              Time-Lapse Incubator
            </a>
            <button
              onClick={() => {
                setError("");
                setSuccess("");
                setForm(emptyForm);
                setShowAddPatient(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-[#302a52] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#252040]"
            >
              <Plus size={18} />
              Add Patient
            </button>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <main className="mx-auto max-w-[1500px] px-6 py-8 lg:px-10">
        {/* SUCCESS */}
        {success && (
          <div className="mb-6 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-800">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            {success}
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="mb-6 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700">
            <AlertTriangle size={18} className="text-red-600 shrink-0" />
            {error}
          </div>
        )}

        {/* SEARCH & FILTER BAR */}
        <section className="rounded-2xl border border-[#e4e1df] bg-white p-4 shadow-sm">
          <div className="relative max-w-xl">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#99949a]"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search patients by name, email, phone or ID..."
              className="w-full rounded-xl border border-[#e1dedb] bg-[#fafaf9] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#70658f] focus:bg-white"
            />
          </div>
        </section>

        {/* PATIENT COUNT & REFRESH */}
        <div className="mt-7 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#302a52]">
              Active Clinical Patients
            </h2>
            <p className="mt-1 text-sm text-[#88838a]">
              {filteredPatients.length} patient
              {filteredPatients.length === 1 ? "" : "s"} under management
            </p>
          </div>

          <button
            onClick={loadPatients}
            className="rounded-xl border border-[#ddd9d6] bg-white px-4 py-2 text-xs font-semibold text-[#555159] hover:bg-[#fafafa]"
          >
            Refresh List
          </button>
        </div>

        {/* PATIENTS GRID */}
        {loading ? (
          <div className="mt-6 flex min-h-[300px] items-center justify-center rounded-3xl border border-[#e4e1df] bg-white">
            <div className="text-center">
              <Loader2 size={30} className="mx-auto animate-spin text-[#70658f]" />
              <p className="mt-4 text-sm text-[#77737a]">Loading patient records...</p>
            </div>
          </div>
        ) : filteredPatients.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-[#d8d4d1] bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f0eef3] text-[#70658f]">
              <UserRound size={30} />
            </div>
            <h3 className="mt-5 text-lg font-bold text-[#403b44]">
              No patients found
            </h3>
            <p className="mt-2 text-sm text-[#858188]">
              Add your first patient to begin managing their IVF records.
            </p>
            <button
              onClick={() => {
                setError("");
                setSuccess("");
                setForm(emptyForm);
                setShowAddPatient(true);
              }}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#302a52] px-5 py-3 text-sm font-semibold text-white hover:bg-[#252040]"
            >
              <Plus size={18} />
              Add Patient
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredPatients.map((patient) => (
              <div
                key={patient.id}
                className="group relative flex flex-col justify-between rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-[0_10px_30px_rgba(45,42,50,0.04)] transition hover:border-[#70658f] hover:shadow-[0_15px_40px_rgba(45,42,50,0.07)]"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#e9e6ef] text-[#51486f]">
                        <UserRound size={22} />
                      </div>
                      <div>
                        <h3 className="font-bold text-[#302a52]">
                          {patient.first_name} {patient.last_name}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#969197]">
                          Patient #{patient.id}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setPatientToDelete(patient)}
                      title="Delete patient record"
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-[#a8a3a9] transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>

                  <div className="mt-6 space-y-3">
                    <PatientDetail
                      icon={<Mail size={16} />}
                      value={patient.email || "Not provided"}
                    />
                    <PatientDetail
                      icon={<Phone size={16} />}
                      value={patient.phone || "Not provided"}
                    />
                    <PatientDetail
                      icon={<CalendarDays size={16} />}
                      value={patient.dob || "Not provided"}
                    />
                    <PatientDetail
                      icon={<Droplets size={16} />}
                      value={patient.blood_group || "Not provided"}
                    />
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2 pt-2 border-t border-[#f2f0ee]">
                  <button
                    onClick={() =>
                      (window.location.href = `/doctor/patients/${patient.id}`)
                    }
                    className="flex-1 rounded-xl bg-[#302a52] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#252040]"
                  >
                    View Patient File
                  </button>
                  <button
                    onClick={() => setPatientToDelete(patient)}
                    className="flex items-center justify-center rounded-xl border border-red-200 bg-red-50/70 p-2.5 text-red-600 transition hover:bg-red-100 hover:border-red-300"
                    title="Delete Patient"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* ADD PATIENT MODAL */}
      {showAddPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-5">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between border-b border-[#ebe8e6] px-6 py-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#979298]">
                  Patient Management
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#302a52]">
                  Add New Patient
                </h2>
              </div>
              <button
                onClick={() => setShowAddPatient(false)}
                className="rounded-xl p-2 text-[#77737a] hover:bg-[#f5f4f3]"
              >
                <X size={21} />
              </button>
            </div>

            {/* FORM */}
            <form onSubmit={addPatient} className="p-6">
              <div className="grid gap-5 sm:grid-cols-2">
                <FormInput
                  label="First Name"
                  required
                  value={form.first_name}
                  onChange={(value) => updateField("first_name", value)}
                  placeholder="e.g. Sarah"
                />

                <FormInput
                  label="Last Name"
                  required
                  value={form.last_name}
                  onChange={(value) => updateField("last_name", value)}
                  placeholder="e.g. Jenkins"
                />

                <FormInput
                  label="Email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(value) => updateField("email", value)}
                  placeholder="patient@example.com"
                />

                <FormInput
                  label="Phone Number"
                  required
                  value={form.phone}
                  onChange={(value) => updateField("phone", value)}
                  placeholder="+1 (555) 000-0000"
                />

                <FormInput
                  label="Date of Birth"
                  type="date"
                  required
                  value={form.dob}
                  onChange={(value) => updateField("dob", value)}
                />

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#666269]">
                    Gender <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) => updateField("gender", e.target.value)}
                    required
                    className="w-full rounded-xl border border-[#e1dedb] bg-[#fafaf9] px-4 py-3 text-sm outline-none transition focus:border-[#70658f] focus:bg-white"
                  >
                    <option value="">Select Gender</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#666269]">
                    Blood Group
                  </label>
                  <select
                    value={form.blood_group}
                    onChange={(e) => updateField("blood_group", e.target.value)}
                    className="w-full rounded-xl border border-[#e1dedb] bg-[#fafaf9] px-4 py-3 text-sm outline-none transition focus:border-[#70658f] focus:bg-white"
                  >
                    <option value="">Select Blood Group</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>
              </div>

              <div className="mt-8 flex items-center justify-end gap-3 border-t border-[#f0eeee] pt-5">
                <button
                  type="button"
                  onClick={() => setShowAddPatient(false)}
                  className="rounded-xl border border-[#ddd9d6] bg-white px-5 py-2.5 text-sm font-semibold text-[#555159] hover:bg-[#fafafa]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-[#302a52] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#252040] disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Saving Patient...
                    </>
                  ) : (
                    "Register Patient"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {patientToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl border border-red-100">
            <div className="border-b border-[#f2eeee] bg-red-50/80 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-red-950">
                    Delete Patient Record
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
                  {patientToDelete.first_name} {patientToDelete.last_name}
                </span>{" "}
                (Patient #{patientToDelete.id || patientToDelete.patient_id})?
              </p>

              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs text-amber-900 leading-5">
                <p className="font-semibold flex items-center gap-1.5 text-amber-950">
                  <ShieldAlert size={15} className="text-amber-700" />
                  Irreversible Clinical Action:
                </p>
                <p className="mt-1">
                  This will permanently delete this patient's medical records, all associated embryo scans/micrographs, Gardner AI evaluations, and scheduled appointments.
                </p>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setPatientToDelete(null)}
                  className="rounded-xl border border-[#ddd9d6] bg-white px-5 py-2.5 text-sm font-semibold text-[#555159] hover:bg-[#fafafa]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeletePatient}
                  className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-50"
                >
                  {deleting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={16} />
                      Permanently Delete
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PatientDetail({
  icon,
  value,
}: {
  icon: React.ReactNode;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 text-xs text-[#77737a]">
      <div className="text-[#70658f]">{icon}</div>
      <span className="truncate">{value}</span>
    </div>
  );
}

function FormInput({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  placeholder = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#666269]">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[#e1dedb] bg-[#fafaf9] px-4 py-3 text-sm outline-none transition focus:border-[#70658f] focus:bg-white"
      />
    </div>
  );
}
