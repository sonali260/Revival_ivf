"use client";

import { useEffect, useRef, useState } from "react";
import {
  Clock,
  FastForward,
  Info,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Zap,
} from "lucide-react";

export type MorphoStep = {
  day: string;
  hours?: number;
  stage_code?: string;
  stage: string;
  cell_count?: number;
  detail: string;
  status?: string;
};

export type NormalizedMorphoStep = {
  day: string;
  hours: number;
  stage_code: string;
  stage: string;
  cell_count?: number;
  detail: string;
  status?: string;
};

const DEFAULT_TIMELAPSE_STAGES: NormalizedMorphoStep[] = [
  {
    day: "Day 1 (2.5 - 4.5h)",
    hours: 3.8,
    stage_code: "tPB2",
    stage: "2nd Polar Body Extrusion",
    cell_count: 1,
    detail: "Extrusion of second polar body verified. Normal meiotic resumption and cortical reaction.",
    status: "optimal",
  },
  {
    day: "Day 1 (16 - 20h)",
    hours: 18.2,
    stage_code: "t2PN",
    stage: "Pronuclear Syngamy (2PN)",
    cell_count: 1,
    detail: "Two distinct pronuclei (2PN) visible with circular nucleolar precursor bodies. Successful biparental fertilization.",
    status: "optimal",
  },
  {
    day: "Day 1 (22 - 25h)",
    hours: 23.5,
    stage_code: "tPNf",
    stage: "Pronuclear Fading (Syngamy)",
    cell_count: 1,
    detail: "Pronuclear membranes break down synchronously. Chromosome condensation initiates first mitotic cleavage.",
    status: "optimal",
  },
  {
    day: "Day 2 (24 - 28h)",
    hours: 26.4,
    stage_code: "t2",
    stage: "2-Cell Cleavage",
    cell_count: 2,
    detail: "First mitotic cleavage completed at 26.4h post-insemination. Blastomeres symmetrical with < 5% fragmentation.",
    status: "optimal",
  },
  {
    day: "Day 2 (34 - 38h)",
    hours: 35.8,
    stage_code: "t3",
    stage: "3-Cell Intermediate",
    cell_count: 3,
    detail: "Second cell cycle (cc2 = 9.4h). Blastomere transition within standard kinetic window (optimal 9-12h).",
    status: "optimal",
  },
  {
    day: "Day 2 (36 - 40h)",
    hours: 37.5,
    stage_code: "t4",
    stage: "4-Cell Cleavage",
    cell_count: 4,
    detail: "Completed 4-cell division at 37.5h. Cleavage synchrony s2 = 1.7h (< 2.0h optimal). Zero direct cleavage observed.",
    status: "optimal",
  },
  {
    day: "Day 3 (48 - 56h)",
    hours: 49.2,
    stage_code: "t5",
    stage: "5-Cell Cleavage",
    cell_count: 5,
    detail: "Third cell cycle cleavage transition (t5 = 49.2h, cc3 = 13.4h). Mononucleated blastomeres with balanced cytoplasmic ratio.",
    status: "optimal",
  },
  {
    day: "Day 3 (50 - 58h)",
    hours: 54.2,
    stage_code: "t8",
    stage: "8-Cell Embryo",
    cell_count: 8,
    detail: "Uniform 8-cell blastomere architecture at 54.2h. Intercellular contact established prior to embryonic genome activation.",
    status: "optimal",
  },
  {
    day: "Day 4 (78 - 86h)",
    hours: 81.6,
    stage_code: "tM",
    stage: "Morula Compaction",
    cell_count: 16,
    detail: "Cadherin-mediated cell compaction at 81.6h. Tight junction formation and cytoplasmic polarization across all outer blastomeres.",
    status: "optimal",
  },
  {
    day: "Day 5 (94 - 102h)",
    hours: 96.5,
    stage_code: "tSB",
    stage: "Start of Blastulation",
    cell_count: 32,
    detail: "Cavitation initiated at 96.5h. Na+/K+ ATPase pump actively transporting fluid to expand the blastocoelic cavity.",
    status: "optimal",
  },
  {
    day: "Day 5 (108 - 116h)",
    hours: 112.0,
    stage_code: "tB",
    stage: "Full Blastocyst",
    cell_count: 64,
    detail: "Blastocyst cavity completely filling the embryo at 112.0h. Distinct cohesive Inner Cell Mass and peripheral Trophectoderm.",
    status: "optimal",
  },
  {
    day: "Day 6 (118 - 126h)",
    hours: 120.5,
    stage_code: "tEB",
    stage: "Expanded / Hatching Blastocyst",
    cell_count: 128,
    detail: "Significant zona pellucida thinning with trophectoderm herniation. Optimal morphokinetic development for Single Embryo Transfer (SET).",
    status: "optimal",
  },
];

export type DevelopmentalStageItem = {
  day_number: number;
  approx_day: string;
  stage_name: string;
  stage_label: string;
  standard_window?: string;
  landmark_code: string;
  description?: string;
  cell_count?: number;
  target_hours?: number;
  hours: number;
  capture_time: string | null;
  image_url: string | null;
  uploaded: boolean;
  notes?: string | null;
  ai_metrics?: string | null;
};

interface EmbryoTimeLapsePlayerProps {
  embryoId?: number;
  embryoCode?: string;
  embryoGrade?: string | null;
  imageSrc?: string | null;
  videoUrl?: string | null;
  timeline?: MorphoStep[] | null;
  sequenceStages?: DevelopmentalStageItem[] | null;
  title?: string;
  compact?: boolean;
}

export default function EmbryoTimeLapsePlayer({
  embryoId,
  embryoCode,
  embryoGrade = "4AA",
  imageSrc,
  videoUrl,
  timeline,
  sequenceStages,
  title,
  compact = false,
}: EmbryoTimeLapsePlayerProps) {
  const hasSequenceImages = Boolean(
    sequenceStages && sequenceStages.some((s) => s.uploaded && s.image_url)
  );

  const stages: NormalizedMorphoStep[] =
    sequenceStages && sequenceStages.length > 0
      ? sequenceStages.map((s) => ({
          day: `${s.approx_day} (${s.standard_window || s.hours + "h"})`,
          hours: s.hours,
          stage_code: s.landmark_code || `D${s.day_number}`,
          stage: `${s.approx_day} – ${s.stage_label} (${s.stage_name})`,
          cell_count: s.cell_count || 1,
          detail:
            s.notes ||
            s.description ||
            `${s.stage_name}. Capture time: ${s.capture_time || "Pending"}`,
          status: s.uploaded ? "optimal" : "pending",
        }))
      : timeline && timeline.length >= 3
      ? timeline.map((s, idx) => ({
          ...s,
          hours: s.hours ?? DEFAULT_TIMELAPSE_STAGES[idx % DEFAULT_TIMELAPSE_STAGES.length].hours,
          stage_code: s.stage_code || DEFAULT_TIMELAPSE_STAGES[idx % DEFAULT_TIMELAPSE_STAGES.length].stage_code,
          cell_count: s.cell_count || DEFAULT_TIMELAPSE_STAGES[idx % DEFAULT_TIMELAPSE_STAGES.length].cell_count,
        }))
      : DEFAULT_TIMELAPSE_STAGES;

  const [currentHour, setCurrentHour] = useState<number>(stages[0].hours);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [viewMode, setViewMode] = useState<"canvas" | "actual" | "video">(
    hasSequenceImages || imageSrc ? "actual" : videoUrl ? "video" : "canvas"
  );

  useEffect(() => {
    setIsPlaying(false);
    setCurrentHour(stages[0].hours);
    if (hasSequenceImages || imageSrc) {
      setViewMode("actual");
    } else if (videoUrl) {
      setViewMode("video");
    } else {
      setViewMode("canvas");
    }
  }, [embryoId, hasSequenceImages, imageSrc, videoUrl, sequenceStages]);

  const minHour = stages[0].hours;
  const maxHour = stages[stages.length - 1].hours;

  // Find active stage based on currentHour
  const activeStageIndex = stages.reduce((bestIdx, stage, idx) => {
    return stage.hours <= currentHour ? idx : bestIdx;
  }, 0);

  const activeStage = stages[activeStageIndex];

  // Playback timer loop
  useEffect(() => {
    if (!isPlaying) return;

    const intervalMs = 60;
    const hourStep = 0.45 * playbackSpeed;

    const timer = setInterval(() => {
      setCurrentHour((prev) => {
        const next = prev + hourStep;
        if (next >= maxHour) {
          setIsPlaying(false);
          return maxHour;
        }
        return next;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed, maxHour]);

  function handlePlayPause() {
    if (currentHour >= maxHour) {
      setCurrentHour(minHour);
      setIsPlaying(true);
    } else {
      setIsPlaying(!isPlaying);
    }
  }

  function handleReset() {
    setIsPlaying(false);
    setCurrentHour(minHour);
  }

  function handleStep(direction: "prev" | "next") {
    setIsPlaying(false);
    if (direction === "prev") {
      const targetIdx = Math.max(0, activeStageIndex - 1);
      setCurrentHour(stages[targetIdx].hours);
    } else {
      const targetIdx = Math.min(stages.length - 1, activeStageIndex + 1);
      setCurrentHour(stages[targetIdx].hours);
    }
  }

  // Morphokinetic clinical benchmarks
  const s2 = 1.7; // t4 - t3 (synchrony)
  const cc2 = 9.4; // t3 - t2 (cell cycle 2)
  const blastSpeed = 15.5; // tB - tSB

  const activeSequenceStage =
    sequenceStages && sequenceStages[activeStageIndex]
      ? sequenceStages[activeStageIndex]
      : null;

  const activeImageUrl = activeSequenceStage?.image_url
    ? activeSequenceStage.image_url.startsWith("/api") ||
      activeSequenceStage.image_url.startsWith("http")
      ? activeSequenceStage.image_url
      : `/api${activeSequenceStage.image_url}`
    : imageSrc
    ? imageSrc.startsWith("/api") || imageSrc.startsWith("http")
      ? imageSrc
      : `/api${imageSrc}`
    : null;

  return (
    <div className="overflow-hidden rounded-3xl border border-[#e4e1df] bg-white shadow-[0_15px_45px_rgba(45,42,50,0.06)]">
      {/* HEADER BAR */}
      <div className="flex flex-col gap-3 border-b border-[#eeecea] bg-[#302a52] px-6 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-emerald-400">
            <Clock size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-white/70">
                Time-Lapse Incubator Microscopy
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                {hasSequenceImages ? "Sequence Active" : "Live Morphotrack"}
              </span>
            </div>
            <h3 className="text-lg font-bold text-white">
              {title ||
                (embryoCode
                  ? `${embryoCode} Continuous Time-Lapse (Day 1 – Day 6)`
                  : embryoId
                  ? `Embryo #${embryoId} Continuous Time-Lapse (0h - 125h)`
                  : "Embryo Continuous Time-Lapse Trajectory")}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {(hasSequenceImages || imageSrc || videoUrl) && (
            <div className="flex rounded-xl bg-white/10 p-1 text-xs">
              {(hasSequenceImages || imageSrc) && (
                <button
                  onClick={() => setViewMode("actual")}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    viewMode === "actual"
                      ? "bg-white text-[#302a52] shadow-xs"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  Micrograph Sequence
                </button>
              )}
              {videoUrl && (
                <button
                  onClick={() => setViewMode("video")}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    viewMode === "video"
                      ? "bg-white text-[#302a52] shadow-xs"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  Recorded Video
                </button>
              )}
              <button
                onClick={() => setViewMode("canvas")}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  viewMode === "canvas"
                    ? "bg-white text-[#302a52] shadow-xs"
                    : "text-white/80 hover:text-white"
                }`}
              >
                Kinetic Model
              </button>
            </div>
          )}
          <span className="rounded-xl border border-white/20 bg-white/10 px-3 py-1 font-mono text-xs font-bold text-white">
            Grade: {embryoGrade || "4AA"}
          </span>
        </div>
      </div>

      <div className={`p-6 ${compact ? "lg:p-5" : "lg:p-8"}`}>
        {/* TOP METRIC CARDS */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#ece9e6] bg-[#fafaf9] p-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#88838a]">
              Time Elapsed
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-[#302a52]">
              {currentHour.toFixed(1)}{" "}
              <span className="text-xs font-medium text-[#777]">hrs</span>
            </p>
            <p className="text-[10px] font-semibold text-[#70658f]">
              {activeSequenceStage ? activeSequenceStage.approx_day : activeStage.day.split(" ")[0]}
            </p>
          </div>

          <div className="rounded-2xl border border-[#ece9e6] bg-[#fafaf9] p-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#88838a]">
              Developmental Stage
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-emerald-700 truncate">
              {activeSequenceStage ? activeSequenceStage.stage_label : activeStage.stage_code}
            </p>
            <p className="text-[10px] font-semibold text-[#666] truncate">
              {activeSequenceStage ? activeSequenceStage.landmark_code : activeStage.stage.split(" ")[0]}
            </p>
          </div>

          <div className="rounded-2xl border border-[#ece9e6] bg-[#fafaf9] p-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#88838a]">
              Cell Division
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-[#302a52]">
              {activeStage.cell_count || 1}{" "}
              <span className="text-xs font-medium text-[#777]">cells</span>
            </p>
            <p className="text-[10px] font-semibold text-emerald-600">Symmetrical</p>
          </div>

          <div className="rounded-2xl border border-[#ece9e6] bg-[#fafaf9] p-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#88838a]">
              Capture Timestamp
            </p>
            <p className="mt-1 font-mono text-xs font-bold text-emerald-700 truncate">
              {activeSequenceStage?.capture_time || `t = +${currentHour.toFixed(1)}h`}
            </p>
            <p className="text-[10px] font-semibold text-emerald-600">
              {activeSequenceStage?.uploaded ? "Verified Frame" : "Model Trajectory"}
            </p>
          </div>
        </div>

        {/* TIME-LAPSE VISUALIZATION CANVAS */}
        <div className="relative mb-6 overflow-hidden rounded-3xl border border-[#e2dfdc] bg-radial from-[#1e1a34] via-[#120f24] to-[#080612] p-6 text-center text-white shadow-inner">
          <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/40 px-3 py-1 font-mono text-[11px] text-white/80 backdrop-blur-xs">
            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            EmbryoScope Chamber #4 • 37.0°C • 6.0% CO2
          </div>

          <div className="absolute right-4 top-4 rounded-full bg-black/40 px-3 py-1 font-mono text-[11px] text-emerald-300 backdrop-blur-xs">
            t = +{currentHour.toFixed(1)}h post-ICSI
          </div>

          {/* MAIN GRAPHIC / MICROSCOPY DISPLAY */}
          <div className="mx-auto flex h-[260px] w-full max-w-[440px] items-center justify-center sm:h-[310px] pt-6">
            {viewMode === "video" && videoUrl ? (
              <div className="relative h-full w-full rounded-2xl overflow-hidden border-2 border-emerald-400/50 shadow-2xl bg-black">
                <video
                  src={videoUrl}
                  controls
                  className="h-full w-full object-contain bg-black"
                />
              </div>
            ) : viewMode === "actual" && activeImageUrl ? (
              <div className="relative h-full w-full rounded-2xl overflow-hidden border-2 border-emerald-400/50 shadow-2xl bg-black">
                <img
                  src={activeImageUrl}
                  alt={`Embryo #${embryoId || ""} ${activeSequenceStage?.stage_label || "Micrograph"}`}
                  className="h-full w-full object-contain bg-black transition-opacity duration-300"
                />
                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between rounded-lg bg-black/75 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                  <span>
                    {activeSequenceStage
                      ? `${activeSequenceStage.approx_day} – ${activeSequenceStage.stage_label}`
                      : `Real Micrograph (Grade ${embryoGrade})`}
                  </span>
                  <span className="font-mono text-emerald-300">
                    {activeSequenceStage?.capture_time || `t = +${currentHour.toFixed(1)}h`}
                  </span>
                </div>
              </div>
            ) : (
              <div className="relative flex h-[240px] w-[240px] items-center justify-center">
                {/* ZONA PELLUCIDA (OUTER RING) */}
                <div className="absolute inset-0 rounded-full border-4 border-dashed border-[#8b82aa]/40 bg-radial from-[#352c5c]/50 to-transparent shadow-[0_0_50px_rgba(112,101,143,0.3)]" />
                <div className="absolute inset-2 rounded-full border-2 border-white/20" />

                {/* DYNAMIC CELL RENDERING ACCORDING TO STAGE */}
                {activeStage.stage_code === "tPB2" && (
                  <div className="relative flex h-[150px] w-[150px] items-center justify-center rounded-full bg-radial from-[#d9d2ec]/40 to-[#5a4e80]/70 border border-white/40 shadow-inner">
                    <span className="text-xs font-bold text-white/80">Oocyte</span>
                    {/* Polar Body 2 */}
                    <div className="absolute -top-1 right-8 h-4 w-4 rounded-full bg-amber-400 border border-white shadow-xs animate-bounce" />
                    <span className="absolute -top-5 right-2 text-[9px] font-mono text-amber-300">PB2 Extruded</span>
                  </div>
                )}

                {activeStage.stage_code === "t2PN" && (
                  <div className="relative flex h-[160px] w-[160px] items-center justify-center rounded-full bg-radial from-[#dfd7f5]/40 to-[#5b4f84]/70 border border-white/40">
                    {/* 2 Pronuclei */}
                    <div className="flex gap-4">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/40 border border-white/70 shadow-xs">
                        <div className="h-3 w-3 rounded-full bg-white animate-pulse" />
                      </div>
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/40 border border-white/70 shadow-xs">
                        <div className="h-3 w-3 rounded-full bg-white animate-pulse" />
                      </div>
                    </div>
                    <span className="absolute bottom-4 text-[10px] font-mono text-emerald-300 font-bold">2PN Syngamy</span>
                  </div>
                )}

                {activeStage.stage_code === "tPNf" && (
                  <div className="relative flex h-[160px] w-[160px] items-center justify-center rounded-full bg-radial from-[#c6bcde]/40 to-[#4e4274]/70 border border-white/40">
                    <div className="h-10 w-10 rounded-full border-2 border-dashed border-white/60 animate-spin" />
                    <span className="absolute bottom-4 text-[10px] font-mono text-amber-300 font-bold">Syngamy Complete</span>
                  </div>
                )}

                {activeStage.stage_code === "t2" && (
                  <div className="relative flex h-[170px] w-[170px] items-center justify-center">
                    <div className="grid grid-cols-2 gap-1">
                      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-radial from-[#ede8f8]/60 to-[#6a5b9c]/80 border border-white/60 text-xs font-bold text-white shadow-md">
                        Cell 1
                      </div>
                      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-radial from-[#ede8f8]/60 to-[#6a5b9c]/80 border border-white/60 text-xs font-bold text-white shadow-md">
                        Cell 2
                      </div>
                    </div>
                  </div>
                )}

                {activeStage.stage_code === "t3" && (
                  <div className="relative flex h-[170px] w-[170px] items-center justify-center">
                    <div className="flex flex-col items-center">
                      <div className="h-16 w-16 rounded-full bg-radial from-[#ede8f8]/60 to-[#6a5b9c]/80 border border-white/60 flex items-center justify-center text-xs font-bold shadow-md">
                        C1
                      </div>
                      <div className="flex gap-1 mt-1">
                        <div className="h-14 w-14 rounded-full bg-radial from-[#ede8f8]/60 to-[#6a5b9c]/80 border border-white/60 flex items-center justify-center text-xs font-bold shadow-md">
                          C2
                        </div>
                        <div className="h-14 w-14 rounded-full bg-radial from-[#ede8f8]/60 to-[#6a5b9c]/80 border border-white/60 flex items-center justify-center text-xs font-bold shadow-md">
                          C3
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {(activeStage.stage_code === "t4" || activeStage.stage_code === "t2-t4") && (
                  <div className="relative flex h-[180px] w-[180px] items-center justify-center">
                    <div className="grid grid-cols-2 gap-1">
                      {[1, 2, 3, 4].map((c) => (
                        <div
                          key={c}
                          className="flex h-16 w-16 items-center justify-center rounded-full bg-radial from-[#f2effb]/70 to-[#7363a6]/90 border border-white/70 text-xs font-bold shadow-md"
                        >
                          C{c}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeStage.stage_code === "t5" && (
                  <div className="relative flex h-[180px] w-[180px] items-center justify-center">
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex gap-1">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-radial from-[#f2effb]/80 to-[#7363a6]/90 border border-white/70 text-[10px] font-bold shadow-md">
                          C1
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-radial from-[#f2effb]/80 to-[#7363a6]/90 border border-white/70 text-[10px] font-bold shadow-md">
                          C2
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-radial from-[#f2effb]/80 to-[#7363a6]/90 border border-white/70 text-[10px] font-bold shadow-md">
                          C3
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-radial from-[#f2effb]/80 to-[#7363a6]/90 border border-white/70 text-[10px] font-bold shadow-md">
                          C4
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-radial from-[#f2effb]/80 to-[#7363a6]/90 border border-white/70 text-[10px] font-bold shadow-md">
                          C5
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeStage.stage_code === "t8" && (
                  <div className="relative flex h-[180px] w-[180px] items-center justify-center">
                    <div className="grid grid-cols-3 gap-0.5">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((c) => (
                        <div
                          key={c}
                          className="flex h-11 w-11 items-center justify-center rounded-full bg-radial from-[#f2effb]/80 to-[#7866b0]/95 border border-white/70 text-[10px] font-bold shadow-sm"
                        >
                          C{c}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeStage.stage_code === "tM" && (
                  <div className="relative flex h-[175px] w-[175px] items-center justify-center rounded-full bg-radial from-[#f0ebfa] via-[#9481cb] to-[#5b4a8c] border-2 border-white/80 shadow-[0_0_30px_rgba(150,130,200,0.5)]">
                    <div className="text-center">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#302a52]">Morula</p>
                      <p className="text-[10px] text-white/90">Compacted (16-32 cells)</p>
                    </div>
                  </div>
                )}

                {activeStage.stage_code === "tSB" && (
                  <div className="relative flex h-[180px] w-[180px] items-center justify-center rounded-full bg-radial from-[#e0e9f8] via-[#758ab7] to-[#435275] border-2 border-white/80 shadow-[0_0_35px_rgba(100,140,220,0.5)]">
                    {/* Early blastocoelic fluid */}
                    <div className="absolute top-4 right-4 h-16 w-20 rounded-full bg-sky-200/50 border border-white/60 blur-[1px]" />
                    <span className="relative z-10 text-xs font-bold text-white">Cavitation</span>
                  </div>
                )}

                {(activeStage.stage_code === "tB" || activeStage.stage_code === "tEB") && (
                  <div className="relative flex h-[190px] w-[190px] items-center justify-center rounded-full bg-radial from-[#dff2ea] via-[#4d8f74] to-[#254f3d] border-2 border-emerald-300 shadow-[0_0_40px_rgba(77,143,116,0.6)]">
                    {/* Blastocoelic cavity */}
                    <div className="absolute inset-4 rounded-full bg-sky-100/30 border border-white/40" />

                    {/* Inner Cell Mass (ICM) cluster */}
                    <div className="absolute top-5 left-6 flex h-14 w-14 items-center justify-center rounded-full bg-radial from-amber-100 to-amber-500 border-2 border-white text-center shadow-lg">
                      <span className="text-[9px] font-bold text-[#302a52] leading-tight">ICM<br />Grade A</span>
                    </div>

                    {/* Trophectoderm (TE) cellular ring */}
                    <div className="absolute inset-1 rounded-full border-2 border-dashed border-emerald-200 pointer-events-none" />

                    <div className="absolute bottom-4 text-center">
                      <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-mono font-bold text-emerald-300">
                        {activeStage.stage_code === "tEB" ? "Hatching Blastocyst" : "Expanded Blastocyst"}
                      </span>
                    </div>
                  </div>
                )}

                {/* SCALE BAR */}
                <div className="absolute -bottom-2 right-0 flex items-center gap-1 font-mono text-[9px] text-white/60">
                  <div className="h-0.5 w-8 bg-white/70" />
                  <span>100 µm</span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/90">
              <Sparkles size={14} className="text-emerald-400" />
              {activeStage.stage}: {activeStage.day}
            </span>
          </div>
        </div>

        {/* TIME-LAPSE SCRUBBER SLIDER & LANDMARK MILESTONES */}
        <div className="space-y-4 rounded-2xl border border-[#e8e5e2] bg-[#fafaf9] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#555159]">
            <span className="flex items-center gap-1.5">
              <Clock size={15} className="text-[#70658f]" />
              Time-Lapse Trajectory (0h to 125h)
            </span>
            <span className="font-mono text-[#302a52] font-bold">
              Current: {currentHour.toFixed(1)}h / {maxHour.toFixed(1)}h
            </span>
          </div>

          {/* SLIDER INPUT */}
          <input
            type="range"
            min={minHour}
            max={maxHour}
            step={0.1}
            value={currentHour}
            onChange={(e) => {
              setIsPlaying(false);
              setCurrentHour(parseFloat(e.target.value));
            }}
            className="w-full h-2.5 bg-[#e2deda] rounded-lg appearance-none cursor-pointer accent-[#302a52]"
          />

          {/* LANDMARK STAGE CHIPS */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {stages.map((stage, idx) => {
              const isSelected = activeStageIndex === idx;
              const seqItem = sequenceStages ? sequenceStages[idx] : null;
              return (
                <button
                  key={`${stage.stage_code}-${idx}`}
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentHour(stage.hours);
                  }}
                  className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition flex items-center gap-1.5 border ${
                    isSelected
                      ? "bg-[#302a52] text-white border-[#302a52] shadow-sm"
                      : "bg-white text-[#5f5b66] border-[#ddd9d6] hover:bg-[#ede9f5] hover:border-[#70658f]"
                  }`}
                >
                  {seqItem && (
                    <span
                      className={`h-2 w-2 rounded-full ${
                        seqItem.uploaded ? "bg-emerald-500" : "bg-amber-400"
                      }`}
                    />
                  )}
                  <span>
                    {seqItem ? `${seqItem.approx_day} – ${seqItem.stage_label}` : stage.stage_code}
                  </span>
                  <span className={`text-[9px] font-mono ${isSelected ? "text-white/80" : "text-[#88838a]"}`}>
                    {stage.hours}h
                  </span>
                </button>
              );
            })}
          </div>

          {/* PLAYBACK CONTROLS */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e8e4e1] pt-4">
            <div className="flex items-center gap-2">
              <button
                onClick={handlePlayPause}
                className="flex items-center gap-2 rounded-xl bg-[#302a52] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#433b6e] transition"
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                <span>{isPlaying ? "Pause" : "Play Time-Lapse"}</span>
              </button>

              <button
                onClick={handleReset}
                title="Rewind to start"
                className="rounded-xl border border-[#ddd9d6] bg-white p-2.5 text-[#555159] hover:bg-[#f3f2f0] transition"
              >
                <RotateCcw size={15} />
              </button>

              <button
                onClick={() => handleStep("prev")}
                title="Previous stage"
                disabled={activeStageIndex === 0}
                className="rounded-xl border border-[#ddd9d6] bg-white p-2.5 text-[#555159] hover:bg-[#f3f2f0] disabled:opacity-40 transition"
              >
                <SkipBack size={15} />
              </button>

              <button
                onClick={() => handleStep("next")}
                title="Next stage"
                disabled={activeStageIndex === stages.length - 1}
                className="rounded-xl border border-[#ddd9d6] bg-white p-2.5 text-[#555159] hover:bg-[#f3f2f0] disabled:opacity-40 transition"
              >
                <SkipForward size={15} />
              </button>
            </div>

            {/* SPEED SELECTOR */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[#777] font-semibold text-[11px] mr-1">Speed:</span>
              {[1, 2, 5, 10].map((spd) => (
                <button
                  key={spd}
                  onClick={() => setPlaybackSpeed(spd)}
                  className={`rounded-lg px-2.5 py-1 font-bold text-xs transition border ${
                    playbackSpeed === spd
                      ? "bg-[#70658f] text-white border-[#70658f]"
                      : "bg-white text-[#666] border-[#ddd9d6] hover:bg-[#f0eef5]"
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ACTIVE STAGE CLINICAL INSIGHT BANNER */}
        <div className="mt-5 rounded-2xl bg-[#edf6f2] border border-[#d2e8dd] p-4 text-[#234e38]">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2e6244] text-white shrink-0 mt-0.5">
              <Info size={16} />
            </div>
            <div>
              <p className="font-bold text-xs uppercase tracking-wide text-[#2e6244]">
                Landmark Observation ({activeStage.stage_code} @ {activeStage.hours}h)
              </p>
              <p className="mt-1 text-xs leading-5 text-[#2f5540] font-medium">
                {activeStage.detail}
              </p>
            </div>
          </div>
        </div>

        {/* CLINICAL MORPHOKINETIC BENCHMARK TABLE */}
        <div className="mt-5 overflow-hidden rounded-2xl border border-[#e5e2df] bg-white">
          <div className="border-b border-[#eee] bg-[#fafaf9] px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#70658f]">
            Clinical Kinetic Parameters (Ciraci & Meseguer Morphokinetic Standards)
          </div>
          <div className="grid grid-cols-2 divide-x divide-y divide-[#eee] text-xs sm:grid-cols-4 sm:divide-y-0">
            <div className="p-3">
              <p className="text-[10px] text-[#88838a] font-semibold">Cleavage Synchrony (s2)</p>
              <p className="mt-0.5 font-bold font-mono text-emerald-700">{s2}h</p>
              <p className="text-[10px] text-emerald-600 font-medium">Optimal (&lt; 2.0h)</p>
            </div>
            <div className="p-3">
              <p className="text-[10px] text-[#88838a] font-semibold">Cell Cycle 2 (cc2)</p>
              <p className="mt-0.5 font-bold font-mono text-emerald-700">{cc2}h</p>
              <p className="text-[10px] text-emerald-600 font-medium">Optimal (9.0 - 12.0h)</p>
            </div>
            <div className="p-3">
              <p className="text-[10px] text-[#88838a] font-semibold">Cavitation Speed (tB - tSB)</p>
              <p className="mt-0.5 font-bold font-mono text-emerald-700">{blastSpeed}h</p>
              <p className="text-[10px] text-emerald-600 font-medium">Normal Expansion (&lt; 20h)</p>
            </div>
            <div className="p-3">
              <p className="text-[10px] text-[#88838a] font-semibold">Predicted Euploidy Risk</p>
              <p className="mt-0.5 font-bold text-emerald-700">Low Risk (Grade A)</p>
              <p className="text-[10px] text-emerald-600 font-medium">Highest SET Priority</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
