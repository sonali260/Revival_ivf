"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, ShieldCheck, UserRound } from "lucide-react";
import DoctorShell from "../../components/DoctorShell";

const API_URL = "/api";

type AuditEntry = {
  id: number;
  user_id: number;
  role: string;
  action: string;
  resource: string;
  details: string;
  created_at: string;
};

export default function DoctorSettingsPage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  const [curPwd, setCurPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [pwdMsg, setPwdMsg] = useState("");
  const [pwdErr, setPwdErr] = useState("");

  const [logs, setLogs] = useState<AuditEntry[]>([]);

  useEffect(() => {
    void loadSettings();
  }, []);

  async function loadSettings() {
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    if (!token) {
      window.location.href = "/doctor/login";
      return;
    }
    const [meRes, logRes] = await Promise.all([
      fetch(`${API_URL}/doctors/me`, { headers: { Authorization: `Bearer ${token}` } }),
      fetch(`${API_URL}/doctors/audit-logs?limit=40`, { headers: { Authorization: `Bearer ${token}` } }),
    ]);
    if (meRes.ok) {
      const d = await meRes.json();
      setFirstName(d.first_name || "");
      setLastName(d.last_name || "");
      setSpecialization(d.specialization || "");
      setPhone(d.phone || "");
      setEmail(d.email || "");
    }
    if (logRes.ok) {
      const ld = await logRes.json();
      setLogs(ld.logs || []);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/me/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ first_name: firstName, last_name: lastName, specialization, phone }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setProfileErr(d.detail || "Could not update profile.");
    } else {
      setProfileMsg("Doctor profile updated successfully.");
      localStorage.setItem("doctor_first_name", firstName);
      localStorage.setItem("doctor_last_name", lastName);
      void loadSettings();
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdMsg("");
    setPwdErr("");
    const token = localStorage.getItem("doctor_token") || sessionStorage.getItem("doctor_token");
    const res = await fetch(`${API_URL}/doctors/me/password`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ current_password: curPwd, new_password: newPwd }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPwdErr(d.detail || "Password update failed.");
    } else {
      setPwdMsg("Password hash updated securely.");
      setCurPwd("");
      setNewPwd("");
      void loadSettings();
    }
  }

  return (
    <DoctorShell
      activePath="/doctor/settings"
      title="Settings, Security & Access Logs"
      subtitle="Revival IVF • Role-Based Access Control"
    >
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* PROFILE */}
          <form
            onSubmit={saveProfile}
            className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs space-y-4"
          >
            <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52]">
              <UserRound size={18} /> Doctor Profile
            </h3>
            {profileMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
                <CheckCircle2 size={14} /> {profileMsg}
              </div>
            )}
            {profileErr && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">{profileErr}</div>}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-[#555]">First Name</label>
                <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#555]">Last Name</label>
                <input value={lastName} onChange={(e) => setLastName(e.target.value)} className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs" />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#555]">Specialization</label>
              <input value={specialization} onChange={(e) => setSpecialization(e.target.value)} className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-[#555]">Phone</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#555]">Email (Login ID)</label>
                <input value={email} disabled className="mt-1 w-full rounded-xl border border-[#e5e2df] bg-[#f2f0ee] px-3 py-2 text-xs text-[#777]" />
              </div>
            </div>
            <button type="submit" className="rounded-xl bg-[#302a52] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#403866]">
              Save Profile Changes
            </button>
          </form>

          {/* PASSWORD */}
          <form
            onSubmit={savePassword}
            className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs space-y-4"
          >
            <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52]">
              <KeyRound size={18} /> Security & Password
            </h3>
            {pwdMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
                <CheckCircle2 size={14} /> {pwdMsg}
              </div>
            )}
            {pwdErr && <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">{pwdErr}</div>}
            <div>
              <label className="text-[11px] font-bold text-[#555]">Current Password</label>
              <input type="password" required value={curPwd} onChange={(e) => setCurPwd(e.target.value)} className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#555]">New Password (min 8 chars)</label>
              <input type="password" required minLength={8} value={newPwd} onChange={(e) => setNewPwd(e.target.value)} className="mt-1 w-full rounded-xl border border-[#d8d4d1] bg-[#fafaf9] px-3 py-2 text-xs" />
            </div>
            <button type="submit" className="rounded-xl bg-[#302a52] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#403866]">
              Update Password
            </button>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] text-emerald-900">
              <strong>Role-Based Access Active:</strong> Embryo micrographs, Grad-CAM heatmaps, comparison rankings, and clinical notes are restricted exclusively to authenticated <code>doctor</code> JWT tokens.
            </div>
          </form>
        </div>

        {/* AUDIT LOGS */}
        <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 shadow-xs">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#302a52] mb-4">
            <ShieldCheck size={18} /> Patient Data Access & Action Audit Logs
          </h3>
          {logs.length === 0 ? (
            <p className="text-xs text-[#777]">No audit log entries recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#eeecea] text-[10px] uppercase text-[#888]">
                    <th className="py-2 pr-3">Timestamp</th>
                    <th className="py-2 px-3">Role</th>
                    <th className="py-2 px-3">Action</th>
                    <th className="py-2 px-3">Resource</th>
                    <th className="py-2 pl-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f2f0ee]">
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-[#666]">{l.created_at}</td>
                      <td className="py-2.5 px-3"><span className="rounded-full bg-[#f0eef6] px-2 py-0.5 text-[10px] font-bold text-[#302a52]">{l.role}</span></td>
                      <td className="py-2.5 px-3 font-semibold text-[#302a52]">{l.action}</td>
                      <td className="py-2.5 px-3">{l.resource}</td>
                      <td className="py-2.5 pl-3 text-[#666]">{l.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </DoctorShell>
  );
}
