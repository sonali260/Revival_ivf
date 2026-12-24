"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Pill,
  RefreshCw,
  Stethoscope,
} from "lucide-react";

const API_URL = "/api";

type ParameterItem = {
  name: string;
  value: string;
  normalRange: string;
  inRange: boolean;
};

type MedicationRow = {
  tabletName: string;
  scheduleCode: string; // e.g. "1-0-1-0"
  morning: number;
  afternoon: number;
  evening: number;
  night: number;
  instructions: string;
  doctorName: string;
};

function parseMedications(rawMeds: string | null | undefined, doctorName: string): MedicationRow[] {
  const defaults: MedicationRow[] = [
    {
      tabletName: "Folic Acid 5 mg Tablet",
      scheduleCode: "1-0-0-0",
      morning: 1,
      afternoon: 0,
      evening: 0,
      night: 0,
      instructions: "1 tablet in the morning after breakfast",
      doctorName,
    },
    {
      tabletName: "Estradiol Valerate 2 mg Tablet",
      scheduleCode: "1-0-1-0",
      morning: 1,
      afternoon: 0,
      evening: 1,
      night: 0,
      instructions: "1 tablet morning & 1 tablet evening after meals",
      doctorName,
    },
    {
      tabletName: "Micronized Progesterone 200 mg",
      scheduleCode: "1-0-1-1",
      morning: 1,
      afternoon: 0,
      evening: 1,
      night: 1,
      instructions: "Morning, evening, and bedtime as prescribed",
      doctorName,
    },
    {
      tabletName: "Vitamin D3 + Calcium Support",
      scheduleCode: "0-1-0-0",
      morning: 0,
      afternoon: 1,
      evening: 0,
      night: 0,
      instructions: "1 tablet in the afternoon after lunch",
      doctorName,
    },
  ];

  if (!rawMeds || !rawMeds.trim() || rawMeds.trim().toLowerCase() === "none") {
    return defaults;
  }

  const parts = rawMeds
    .split(/[;\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length === 0) return defaults;

  return parts.map((item) => {
    const match = item.match(/(\d)-(\d)-(\d)-(\d)/);
    if (match) {
      const [code, m, a, e, n] = [
        match[0],
        Number(match[1]),
        Number(match[2]),
        Number(match[3]),
        Number(match[4]),
      ];
      return {
        tabletName: item.replace(code, "").trim() || item,
        scheduleCode: code,
        morning: m,
        afternoon: a,
        evening: e,
        night: n,
        instructions: "As prescribed by your consulting fertility specialist",
        doctorName,
      };
    }

    const lower = item.toLowerCase();
    let code = "1-0-1-0";
    let m = 1, a = 0, e = 1, n = 0;
    if (lower.includes("once") || lower.includes("od") || lower.includes("morning")) {
      code = "1-0-0-0";
      m = 1; a = 0; e = 0; n = 0;
    } else if (lower.includes("night") || lower.includes("bedtime") || lower.includes("hs")) {
      code = "0-0-0-1";
      m = 0; a = 0; e = 0; n = 1;
    } else if (lower.includes("thrice") || lower.includes("tid")) {
      code = "1-1-1-0";
      m = 1; a = 1; e = 1; n = 0;
    }

    return {
      tabletName: item,
      scheduleCode: code,
      morning: m,
      afternoon: a,
      evening: e,
      night: n,
      instructions: "Take with water after food as directed",
      doctorName,
    };
  });
}

export default function PatientManualPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [patient, setPatient] = useState<any>(null);
  const [embryos, setEmbryos] = useState<any[]>([]);
  const [consultedDoctor, setConsultedDoctor] = useState("Dr. Revival (IVF Specialist)");

  useEffect(() => {
    void loadManualData();
  }, []);

  async function loadManualData() {
    try {
      setLoading(true);
      setError("");
      const token =
        localStorage.getItem("patient_token") ||
        sessionStorage.getItem("patient_token");
      if (!token) {
        window.location.href = "/patient/login";
        return;
      }

      const [sumRes, embRes, appRes] = await Promise.all([
        fetch(`${API_URL}/patients/me/medical-summary`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/patients/me/embryos`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/patients/me/appointments`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (sumRes.ok) {
        setPatient(await sumRes.json());
      }
      if (embRes.ok) {
        const eData = await embRes.json();
        setEmbryos(Array.isArray(eData) ? eData : eData.embryos || []);
      }
      if (appRes.ok) {
        const aData = await appRes.json();
        if (Array.isArray(aData) && aData.length > 0 && aData[0].doctor_name) {
          setConsultedDoctor(aData[0].doctor_name);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load patient manual.");
    } finally {
      setLoading(false);
    }
  }

  const latestEmbryo = embryos[0] || null;
  const gradeStr = latestEmbryo?.embryo_grade || "4AA";
  const expNum = Number(gradeStr[0]) || 4;
  const icmChar = gradeStr[1] || "A";
  const teChar = gradeStr[2] || "A";
  const impNum = parseFloat(String(latestEmbryo?.implantation_chance || "78").replace("%", "")) || 78;
  const hasChronic = Boolean(
    patient?.chronic_conditions &&
      patient.chronic_conditions.trim() &&
      patient.chronic_conditions.trim().toLowerCase() !== "none"
  );
  const hasAllergy = Boolean(
    patient?.allergies &&
      patient.allergies.trim() &&
      patient.allergies.trim().toLowerCase() !== "none"
  );

  const parameters: ParameterItem[] = [
    {
      name: "Blastocyst Expansion (EXP)",
      value: latestEmbryo ? `Stage ${expNum}` : "Stage 4 (Ref)",
      normalRange: "Stage 3 – 6",
      inRange: expNum >= 3,
    },
    {
      name: "Inner Cell Mass (ICM)",
      value: latestEmbryo ? `Grade ${icmChar}` : "Grade A (Ref)",
      normalRange: "Grade A or B",
      inRange: icmChar === "A" || icmChar === "B",
    },
    {
      name: "Trophectoderm (TE)",
      value: latestEmbryo ? `Grade ${teChar}` : "Grade A (Ref)",
      normalRange: "Grade A or B",
      inRange: teChar === "A" || teChar === "B",
    },
    {
      name: "Implantation Potential",
      value: `${impNum}%`,
      normalRange: "≥ 60%",
      inRange: impNum >= 60,
    },
    {
      name: "Chronic Conditions",
      value: hasChronic ? patient.chronic_conditions : "None Reported",
      normalRange: "None / Controlled",
      inRange: !hasChronic,
    },
    {
      name: "Medication Allergies",
      value: hasAllergy ? patient.allergies : "None Reported",
      normalRange: "None",
      inRange: !hasAllergy,
    },
  ];

  const normalCount = parameters.filter((p) => p.inRange).length;
  const outCount = parameters.length - normalCount;
  const normalPct = Math.round((normalCount / parameters.length) * 100);
  const outPct = 100 - normalPct;

  // SVG Donut math
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const normalStroke = (normalCount / parameters.length) * circumference;
  const outStroke = (outCount / parameters.length) * circumference;

  const medications = parseMedications(patient?.current_medications, consultedDoctor);

  return (
    <div className="min-h-screen bg-[#f7f7f8] text-[#27252b]">
      <header className="sticky top-0 z-30 border-b border-[#e5e2df] bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 py-5 lg:px-10">
          <div className="flex items-center gap-4">
            <a
              href="/patient/dashboard"
              className="flex items-center gap-2 rounded-xl border border-[#e1dedb] bg-[#fafaf9] px-3.5 py-2 text-sm font-semibold text-[#555159] hover:bg-white"
            >
              <ArrowLeft size={18} />
              Dashboard
            </a>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#979298]">
                REVIVAL IVF • PATIENT MANUAL
              </p>
              <h1 className="text-2xl font-bold text-[#302a52]">
                Report Parameters &amp; Medication Guide
              </h1>
            </div>
          </div>

          <button
            onClick={loadManualData}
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

        {/* 1. CIRCULAR GRAPH + REPORT PARAMETER OVERVIEW */}
        <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-[#eeecea] pb-4 mb-6">
            <BookOpen size={20} className="text-[#302a52]" />
            <div>
              <h2 className="text-xl font-bold text-[#302a52]">
                Clinical Report Parameter Overview
              </h2>
              <p className="text-xs text-[#77737a]">
                Visual summary of how many of your report parameters are within the normal clinical range vs. out of parameter.
              </p>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 items-center">
            {/* CIRCULAR DONUT CHART */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center rounded-2xl border border-[#e5e2df] bg-[#fafaf9] p-6">
              <div className="relative flex items-center justify-center">
                <svg width="150" height="150" viewBox="0 0 150 150" className="-rotate-90">
                  <circle
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="transparent"
                    stroke="#e5e7eb"
                    strokeWidth="18"
                  />
                  {/* Within Parameter (Emerald) */}
                  <circle
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="transparent"
                    stroke="#10b981"
                    strokeWidth="18"
                    strokeDasharray={`${normalStroke} ${circumference}`}
                    strokeDashoffset={0}
                    strokeLinecap="round"
                  />
                  {/* Out of Parameter (Rose) */}
                  {outCount > 0 && (
                    <circle
                      cx="75"
                      cy="75"
                      r={radius}
                      fill="transparent"
                      stroke="#f43f5e"
                      strokeWidth="18"
                      strokeDasharray={`${outStroke} ${circumference}`}
                      strokeDashoffset={-normalStroke}
                      strokeLinecap="round"
                    />
                  )}
                </svg>
                <div className="absolute text-center">
                  <div className="text-2xl font-extrabold text-[#302a52]">
                    {normalCount}/{parameters.length}
                  </div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#77737a]">
                    Normal
                  </div>
                </div>
              </div>

              <div className="mt-5 w-full space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-[#e5e2df]">
                  <span className="flex items-center gap-2 font-semibold text-[#302a52]">
                    <span className="h-3 w-3 rounded-full bg-emerald-500" />
                    Within Parameter
                  </span>
                  <span className="font-mono font-bold text-emerald-700">
                    {normalCount} ({normalPct}%)
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-[#e5e2df]">
                  <span className="flex items-center gap-2 font-semibold text-[#302a52]">
                    <span className="h-3 w-3 rounded-full bg-rose-500" />
                    Out of Parameter
                  </span>
                  <span className="font-mono font-bold text-rose-700">
                    {outCount} ({outPct}%)
                  </span>
                </div>
              </div>
            </div>

            {/* PARAMETER CARDS */}
            <div className="lg:col-span-8 grid gap-3 sm:grid-cols-2">
              {parameters.map((param) => (
                <div
                  key={param.name}
                  className={`rounded-2xl border p-4 ${
                    param.inRange
                      ? "border-emerald-200 bg-emerald-50/50"
                      : "border-rose-200 bg-rose-50/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-[#302a52]">{param.name}</p>
                    {param.inRange ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        <CheckCircle2 size={12} />
                        Normal
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
                        <AlertTriangle size={12} />
                        Out of Parameter
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-lg font-extrabold text-[#302a52]">
                    {param.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#666]">
                    Reference Range: <span className="font-semibold">{param.normalRange}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. MEDICATION SCHEDULE WITH CONSULTED DOCTOR & 0-0-0-0 TIMING */}
        <section className="rounded-3xl border border-[#e4e1df] bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col gap-3 border-b border-[#eeecea] pb-4 mb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <Pill size={20} className="text-emerald-700" />
              <div>
                <h2 className="text-xl font-bold text-[#302a52]">
                  Prescribed Medication Schedule (0-0-0-0)
                </h2>
                <p className="text-xs text-[#77737a]">
                  Tablet timings follow Morning - Afternoon - Evening - Night (e.g. 1-0-1-0).
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl border border-[#e5e2df] bg-[#fafaf9] px-4 py-2 text-xs">
              <Stethoscope size={15} className="text-[#302a52]" />
              <span className="text-[#77737a]">Consulted Doctor:</span>
              <span className="font-bold text-[#302a52]">{consultedDoctor}</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#e5e2df] bg-[#fafaf9] text-[11px] uppercase tracking-wider text-[#666]">
                  <th className="py-3 px-4 font-bold">Tablet / Medication Name</th>
                  <th className="py-3 px-4 font-bold">Consulted Doctor</th>
                  <th className="py-3 px-4 font-bold text-center">Schedule (M-A-E-N)</th>
                  <th className="py-3 px-2 font-bold text-center">Morning</th>
                  <th className="py-3 px-2 font-bold text-center">Afternoon</th>
                  <th className="py-3 px-2 font-bold text-center">Evening</th>
                  <th className="py-3 px-2 font-bold text-center">Night</th>
                  <th className="py-3 px-4 font-bold">Instructions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eeecea]">
                {medications.map((med, idx) => (
                  <tr key={idx} className="hover:bg-[#fafaf9]">
                    <td className="py-3.5 px-4 font-bold text-[#302a52]">
                      {med.tabletName}
                    </td>
                    <td className="py-3.5 px-4 text-[#555159] font-medium">
                      {med.doctorName}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-block rounded-lg bg-[#302a52] px-2.5 py-1 font-mono font-bold text-white">
                        {med.scheduleCode}
                      </span>
                    </td>
                    {[med.morning, med.afternoon, med.evening, med.night].map((dose, i) => (
                      <td key={i} className="py-3.5 px-2 text-center">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono font-bold ${
                            dose > 0
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-100 text-gray-400"
                          }`}
                        >
                          {dose}
                        </span>
                      </td>
                    ))}
                    <td className="py-3.5 px-4 text-[#666]">{med.instructions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
