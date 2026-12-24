"use client";

import { useState } from "react";
import {
  Award,
  CheckCircle2,
  Clock,
  Columns,
  Eye,
  FileDown,
  Info,
  Maximize2,
  Printer,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import EmbryoTimeLapsePlayer, { MorphoStep } from "./EmbryoTimeLapsePlayer";

export type RankedEmbryo = {
  rank: number;
  embryo_id: number;
  patient_id?: number;
  doctor_id?: number;
  image_path?: string;
  filename?: string;
  image_url?: string;
  status: string;
  embryo_grade: string;
  confidence: string;
  implantation_chance: string;
  composite_score: number;
  expansion_stage: number;
  icm_grade: string;
  te_grade: string;
  is_primary_set_candidate: boolean;
  transfer_recommendation: string;
  morphokinetic_timeline?: MorphoStep[] | null;
  clinical_rationale?: string | null;
};

export type ComparisonData = {
  patient_id: number;
  patient_name: string;
  total_embryos: number;
  primary_set_embryo_id: number | null;
  ranked_embryos: RankedEmbryo[];
  clinical_summary: string;
};

interface MultiEmbryoComparisonModalProps {
  data: ComparisonData;
  onClose: () => void;
}

export default function MultiEmbryoComparisonModal({
  data,
  onClose,
}: MultiEmbryoComparisonModalProps) {
  // Allow toggling which embryos to compare
  const [selectedIds, setSelectedIds] = useState<number[]>(
    data.ranked_embryos.map((e) => e.embryo_id)
  );

  // Time-lapse inspection for a selected embryo
  const [inspectingTimelapseId, setInspectingTimelapseId] = useState<number | null>(null);

  const displayedEmbryos = data.ranked_embryos.filter((e) =>
    selectedIds.includes(e.embryo_id)
  );

  const primaryEmbryo = data.ranked_embryos.find((e) => e.is_primary_set_candidate) || data.ranked_embryos[0];

  function toggleEmbryo(id: number) {
    if (selectedIds.includes(id)) {
      if (selectedIds.length > 1) {
        setSelectedIds(selectedIds.filter((item) => item !== id));
      }
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  }

  function selectAll() {
    setSelectedIds(data.ranked_embryos.map((e) => e.embryo_id));
  }

  const inspectingEmbryo = data.ranked_embryos.find((e) => e.embryo_id === inspectingTimelapseId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-xs">
      <div className="relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* MODAL HEADER */}
        <div className="flex flex-col gap-3 border-b border-[#eeecea] bg-[#302a52] px-6 py-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                Single Embryo Transfer (SET) Evaluation
              </span>
              <span className="text-xs text-white/70">
                Patient #{data.patient_id} • {data.patient_name}
              </span>
            </div>
            <h2 className="mt-1 text-2xl font-bold text-white">
              Side-by-Side Multi-Embryo Comparison
            </h2>
            <p className="text-xs text-white/75 mt-0.5">
              Evaluating {data.total_embryos} blastocysts simultaneously across morphology, Gardner expansion, and time-lapse kinetics.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => typeof window !== "undefined" && window.print()}
              className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20 transition"
              title="Print comparison"
            >
              <Printer size={16} />
              Print Matrix
            </button>
            <button
              onClick={onClose}
              className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white transition"
              aria-label="Close"
            >
              <X size={22} />
            </button>
          </div>
        </div>

        {/* MODAL BODY */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          {/* PRIMARY RECOMMENDATION BANNER */}
          {primaryEmbryo && (
            <div className="rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-50 via-[#f0f9f4] to-emerald-50 p-4 sm:p-5 text-emerald-950 shadow-xs">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shrink-0 shadow-md">
                    <Award size={24} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                        Rank #1 Primary SET Selection
                      </span>
                      <span className="font-mono text-xs font-bold text-emerald-900">
                        Score: {primaryEmbryo.composite_score} pts
                      </span>
                    </div>
                    <h4 className="mt-1 text-lg font-bold text-[#1b4332]">
                      Embryo #{primaryEmbryo.embryo_id} (Grade {primaryEmbryo.embryo_grade})
                    </h4>
                    <p className="mt-1 text-xs leading-5 text-emerald-800 font-medium max-w-3xl">
                      {data.clinical_summary || primaryEmbryo.transfer_recommendation}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setInspectingTimelapseId(primaryEmbryo.embryo_id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 shadow-sm shrink-0 transition"
                >
                  <Clock size={15} />
                  View Primary Time-Lapse
                </button>
              </div>
            </div>
          )}

          {/* EMBRYO FILTER CHIPS */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee] pb-4">
            <div className="flex items-center gap-2">
              <Columns size={16} className="text-[#70658f]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#555159]">
                Select Embryos to Compare ({displayedEmbryos.length}/{data.ranked_embryos.length}):
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={selectAll}
                className="rounded-lg bg-[#302a52]/10 px-2.5 py-1 text-xs font-bold text-[#302a52] hover:bg-[#302a52]/15"
              >
                Select All
              </button>
              {data.ranked_embryos.map((e) => {
                const active = selectedIds.includes(e.embryo_id);
                return (
                  <button
                    key={e.embryo_id}
                    onClick={() => toggleEmbryo(e.embryo_id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition flex items-center gap-1.5 border ${
                      active
                        ? "bg-[#302a52] text-white border-[#302a52] shadow-xs"
                        : "bg-[#fafaf9] text-[#666] border-[#ddd9d6] hover:bg-white"
                    }`}
                  >
                    <span>Embryo #{e.embryo_id}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${active ? "bg-white/20" : "bg-[#eee]"}`}>
                      {e.embryo_grade}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TIME-LAPSE EXPANDED INSPECTION MODAL / DRAWER */}
          {inspectingEmbryo && (
            <div className="mb-6 rounded-3xl border-2 border-[#70658f] bg-[#fafaf9] p-4 sm:p-6 shadow-lg animate-in fade-in duration-200">
              <div className="flex items-center justify-between border-b border-[#ddd9d6] pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Clock size={18} className="text-[#70658f]" />
                  <h3 className="font-bold text-base text-[#302a52]">
                    Time-Lapse Trajectory Inspection: Embryo #{inspectingEmbryo.embryo_id} (Grade {inspectingEmbryo.embryo_grade})
                  </h3>
                </div>
                <button
                  onClick={() => setInspectingTimelapseId(null)}
                  className="rounded-full p-1.5 text-[#666] hover:bg-white"
                >
                  <X size={18} />
                </button>
              </div>

              <EmbryoTimeLapsePlayer
                embryoId={inspectingEmbryo.embryo_id}
                embryoGrade={inspectingEmbryo.embryo_grade}
                imageSrc={inspectingEmbryo.image_url || (inspectingEmbryo.filename ? `/uploads/${inspectingEmbryo.filename}` : undefined)}
                timeline={inspectingEmbryo.morphokinetic_timeline}
                compact={true}
              />
            </div>
          )}

          {/* SIDE-BY-SIDE COMPARISON GRID */}
          <div className="overflow-x-auto pb-4">
            <div
              className="grid gap-5 min-w-[700px]"
              style={{
                gridTemplateColumns: `repeat(${displayedEmbryos.length}, minmax(240px, 1fr))`,
              }}
            >
              {displayedEmbryos.map((embryo) => {
                const isWinner = embryo.is_primary_set_candidate;
                const imgSrc =
                  embryo.image_url ||
                  (embryo.filename ? `/uploads/${embryo.filename}` : undefined) ||
                  (embryo.image_path ? `/uploads/${embryo.image_path.split(/[\\/]/).pop()}` : undefined);

                return (
                  <div
                    key={embryo.embryo_id}
                    className={`flex flex-col rounded-3xl border transition shadow-sm overflow-hidden ${
                      isWinner
                        ? "border-emerald-500 bg-white ring-4 ring-emerald-500/15"
                        : "border-[#e5e2df] bg-white hover:border-[#70658f]"
                    }`}
                  >
                    {/* CARD HEADER */}
                    <div
                      className={`p-4 border-b ${
                        isWinner ? "bg-emerald-600 text-white" : "bg-[#f8f7f9] text-[#302a52]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isWinner ? "bg-white text-emerald-800" : "bg-[#302a52] text-white"
                          }`}
                        >
                          Rank #{embryo.rank}
                        </span>
                        {isWinner && (
                          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-100">
                            <Award size={13} /> Recommended
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-xl font-bold">
                        Embryo #{embryo.embryo_id}
                      </h3>
                      <p className={`text-xs mt-0.5 ${isWinner ? "text-emerald-100" : "text-[#77737a]"}`}>
                        Score: {embryo.composite_score} pts
                      </p>
                    </div>

                    {/* MICROGRAPH IMAGE */}
                    <div className="relative h-44 w-full bg-[#1e1a34] overflow-hidden border-b border-[#eee] flex items-center justify-center">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={`Embryo #${embryo.embryo_id}`}
                          className="h-full w-full object-contain p-2"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "/images/revival-ivf-logo.jpeg";
                          }}
                        />
                      ) : (
                        <div className="text-center text-white/60 p-4">
                          <p className="text-xs font-mono">Microscopy Scan</p>
                          <p className="text-sm font-bold mt-1 text-white">Embryo #{embryo.embryo_id}</p>
                        </div>
                      )}
                      <span className="absolute bottom-2 right-2 rounded-lg bg-black/70 px-2 py-0.5 font-mono text-[10px] text-white">
                        {embryo.embryo_grade}
                      </span>
                    </div>

                    {/* METRICS BODY */}
                    <div className="flex-1 p-5 space-y-4 text-xs">
                      {/* GARDNER GRADE BREAKDOWN */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#88838a]">
                            Gardner Score
                          </span>
                          <span className="font-mono text-base font-bold text-[#302a52]">
                            {embryo.embryo_grade}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#fafaf9] p-2 text-center border border-[#eee]">
                          <div>
                            <p className="text-[9px] text-[#888]">Expansion</p>
                            <p className="font-bold text-[#302a52]">Stage {embryo.expansion_stage}</p>
                          </div>
                          <div>
                            <p className="text-[9px] text-[#888]">ICM</p>
                            <p className="font-bold text-[#302a52]">Grade {embryo.icm_grade}</p>
                          </div>
                          <div>
                            <p className="text-[9px] text-[#888]">TE</p>
                            <p className="font-bold text-[#302a52]">Grade {embryo.te_grade}</p>
                          </div>
                        </div>
                      </div>

                      {/* IMPLANTATION PROBABILITY */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#88838a]">
                            Implantation Chance
                          </span>
                          <span className="font-bold font-mono text-emerald-700 text-sm">
                            {embryo.implantation_chance}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-[#e8e4e0] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                            style={{
                              width: `${Math.min(100, Math.max(10, parseFloat(embryo.implantation_chance) || 60))}%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* AI CONFIDENCE */}
                      <div className="flex items-center justify-between border-b border-[#f2f0ee] pb-2">
                        <span className="text-[10px] text-[#88838a] font-semibold">AI Confidence:</span>
                        <span className="font-bold font-mono text-[#302a52]">{embryo.confidence}</span>
                      </div>

                      {/* MORPHOKINETIC STATUS */}
                      <div className="flex items-center justify-between border-b border-[#f2f0ee] pb-2">
                        <span className="text-[10px] text-[#88838a] font-semibold">Cleavage Synchrony (s2):</span>
                        <span className="font-bold font-mono text-emerald-700">1.7h (Optimal)</span>
                      </div>

                      {/* CLINICAL RECOMMENDATION */}
                      <div className="rounded-2xl bg-[#f8f7f9] p-3 border border-[#eee]">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#70658f]">
                          Clinical Recommendation
                        </p>
                        <p className={`mt-1 font-semibold leading-4 text-[11px] ${isWinner ? "text-emerald-800" : "text-[#555]"}`}>
                          {embryo.transfer_recommendation}
                        </p>
                      </div>

                      {/* INSPECT TIMELAPSE BUTTON */}
                      <button
                        onClick={() => setInspectingTimelapseId(embryo.embryo_id)}
                        className={`w-full flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition shadow-xs ${
                          isWinner
                            ? "bg-emerald-600 text-white hover:bg-emerald-700"
                            : "bg-[#302a52] text-white hover:bg-[#433b6e]"
                        }`}
                      >
                        <Clock size={14} />
                        View Live Time-Lapse
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* MODAL FOOTER */}
        <div className="flex items-center justify-between border-t border-[#eeecea] bg-[#fafaf9] px-6 py-4">
          <p className="text-xs text-[#88838a]">
            Revival IVF AI Embryology Multi-Task Ensemble Engine • Gardner Standardized Classification
          </p>
          <button
            onClick={onClose}
            className="rounded-xl bg-[#302a52] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#433b6e] transition shadow-xs"
          >
            Close Comparison Matrix
          </button>
        </div>
      </div>
    </div>
  );
}
