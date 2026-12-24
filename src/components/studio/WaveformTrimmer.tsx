"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Scissors,
} from "lucide-react";
import WaveSurfer from "wavesurfer.js";
import { CornerScrews, VuMeterBar } from "@/components/ui/HardwarePrimitives";
import { formatDuration, parseTimeToSeconds } from "@/lib/format";
import { useStudioStore, type StudioFile } from "@/store/useStudioStore";

interface WaveformTrimmerProps {
  activeFile: StudioFile;
}

const MIN_TRIM_GAP_SECONDS = 0.5;

export function WaveformTrimmer({ activeFile }: WaveformTrimmerProps) {
  const { trimRange, updateTrimRange, updateFileDuration } = useStudioStore();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const trimRangeRef = useRef(trimRange);
  const fileDurationRef = useRef(activeFile.duration);
  const draggingHandleRef = useRef<"start" | "end" | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [decodeError, setDecodeError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [decodedDuration, setDecodedDuration] = useState<number>(
    activeFile.duration
  );
  const [draggingHandle, setDraggingHandle] = useState<"start" | "end" | null>(
    null
  );
  const [startInput, setStartInput] = useState(formatDuration(trimRange.start));
  const [endInput, setEndInput] = useState(
    formatDuration(trimRange.end || activeFile.duration)
  );

  trimRangeRef.current = trimRange;
  fileDurationRef.current = activeFile.duration;

  useEffect(() => {
    setStartInput(formatDuration(trimRange.start));
    setEndInput(formatDuration(trimRange.end));
  }, [trimRange.start, trimRange.end]);

  // Initialize WaveSurfer (editor overlay handles IN/OUT trimming cleanly)
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !activeFile.objectUrl) {
      return;
    }

    let isDisposed = false;
    const initialFileDuration = fileDurationRef.current;
    setIsLoading(true);
    setDecodeError(null);
    setIsPlaying(false);
    setDecodedDuration(initialFileDuration);

    const ws = WaveSurfer.create({
      container,
      url: activeFile.objectUrl,
      waveColor: "#57534E",
      progressColor: "#EA580C",
      cursorColor: "#FBBF24",
      cursorWidth: 2,
      barWidth: 2,
      barGap: 2,
      barRadius: 2,
      height: 140,
      normalize: true,
      dragToSeek: true,
    });

    wavesurferRef.current = ws;

    const handleReady = (duration: number) => {
      if (isDisposed) {
        return;
      }

      const safeDuration =
        Number.isFinite(duration) && duration > 0
          ? duration
          : fileDurationRef.current;

      setDecodedDuration(safeDuration);
      setIsLoading(false);

      if (safeDuration > 0 && fileDurationRef.current <= 0) {
        updateFileDuration(activeFile.id, safeDuration);
      }

      const currentTrim = trimRangeRef.current;
      const initialStart =
        currentTrim.start > 0 && currentTrim.start < safeDuration
          ? currentTrim.start
          : 0;
      const initialEnd =
        currentTrim.end > initialStart && currentTrim.end <= safeDuration
          ? currentTrim.end
          : safeDuration;

      updateTrimRange({
        start: Number(initialStart.toFixed(2)),
        end: Number(initialEnd.toFixed(2)),
      });
    };

    ws.on("ready", handleReady);

    ws.on("play", () => {
      if (!isDisposed) {
        setIsPlaying(true);
      }
    });

    ws.on("pause", () => {
      if (!isDisposed) {
        setIsPlaying(false);
      }
    });

    ws.on("finish", () => {
      if (!isDisposed) {
        setIsPlaying(false);
      }
    });

    ws.on("timeupdate", (currentTime: number) => {
      if (isDisposed || !ws.isPlaying()) {
        return;
      }
      const { end, start } = trimRangeRef.current;
      if (end > 0 && currentTime >= end) {
        ws.pause();
        ws.setTime(start);
      }
    });

    ws.on("error", () => {
      if (isDisposed) {
        return;
      }
      setIsLoading(false);
      setDecodeError(
        "Trình duyệt không giải mã được sóng âm trực tiếp cho định dạng video này. Bạn vẫn có thể nhập thời gian Start / End thủ công và xuất âm thanh bình thường bằng FFmpeg."
      );
    });

    return () => {
      isDisposed = true;
      wavesurferRef.current = null;
      ws.destroy();
    };
  }, [activeFile.id, activeFile.objectUrl, updateFileDuration, updateTrimRange]);

  const effectiveDuration =
    decodedDuration > 0 ? decodedDuration : activeFile.duration;
  const safeEnd =
    trimRange.end > trimRange.start ? trimRange.end : effectiveDuration;
  const trimmedDuration = Math.max(0, safeEnd - trimRange.start);

  const startPct =
    effectiveDuration > 0
      ? Math.max(0, Math.min(100, (trimRange.start / effectiveDuration) * 100))
      : 0;
  const endPct =
    effectiveDuration > 0
      ? Math.max(startPct, Math.min(100, (safeEnd / effectiveDuration) * 100))
      : 100;

  // Pointer drag handlers for editor-style IN / OUT handles
  const updateFromPointerX = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      const handle = draggingHandleRef.current;
      if (!track || !handle || effectiveDuration <= 0) {
        return;
      }

      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) {
        return;
      }

      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const targetSec = ratio * effectiveDuration;
      const minGap = Math.min(MIN_TRIM_GAP_SECONDS, effectiveDuration * 0.1);

      if (handle === "start") {
        const currentEnd =
          trimRangeRef.current.end > 0
            ? trimRangeRef.current.end
            : effectiveDuration;
        const clamped = Math.max(0, Math.min(targetSec, currentEnd - minGap));
        updateTrimRange({ start: Number(clamped.toFixed(2)) });
      } else {
        const currentStart = trimRangeRef.current.start;
        const clamped = Math.min(
          effectiveDuration,
          Math.max(targetSec, currentStart + minGap)
        );
        updateTrimRange({ end: Number(clamped.toFixed(2)) });
      }
    },
    [effectiveDuration, updateTrimRange]
  );

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (!draggingHandleRef.current) {
        return;
      }
      updateFromPointerX(event.clientX);
    };

    const handlePointerUp = () => {
      if (!draggingHandleRef.current) {
        return;
      }
      draggingHandleRef.current = null;
      setDraggingHandle(null);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [updateFromPointerX]);

  const startHandleDrag =
    (handle: "start" | "end") => (event: React.PointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      draggingHandleRef.current = handle;
      setDraggingHandle(handle);
    };

  const handleTogglePlay = () => {
    const ws = wavesurferRef.current;
    if (!ws || isLoading || decodeError) {
      return;
    }

    if (ws.isPlaying()) {
      ws.pause();
      return;
    }

    const currentTime = ws.getCurrentTime();
    if (currentTime < trimRange.start || currentTime >= safeEnd - 0.05) {
      ws.setTime(trimRange.start);
    }
    void ws.play();
  };

  const commitStartInput = () => {
    const parsed = parseTimeToSeconds(startInput);
    if (parsed === null) {
      setStartInput(formatDuration(trimRange.start));
      return;
    }

    const maxEnd = safeEnd > 0 ? safeEnd : effectiveDuration;
    const clampedStart =
      maxEnd > MIN_TRIM_GAP_SECONDS
        ? Math.min(Math.max(0, parsed), maxEnd - MIN_TRIM_GAP_SECONDS)
        : Math.max(0, parsed);

    updateTrimRange({ start: Number(clampedStart.toFixed(2)) });
  };

  const commitEndInput = () => {
    const parsed = parseTimeToSeconds(endInput);
    if (parsed === null) {
      setEndInput(formatDuration(safeEnd));
      return;
    }

    const upperBound = effectiveDuration > 0 ? effectiveDuration : parsed;
    const clampedEnd = Math.max(
      trimRange.start + MIN_TRIM_GAP_SECONDS,
      Math.min(upperBound, parsed)
    );

    updateTrimRange({ end: Number(clampedEnd.toFixed(2)) });
  };

  const handleResetTrim = () => {
    if (effectiveDuration <= 0) {
      return;
    }
    updateTrimRange({
      start: 0,
      end: Number(effectiveDuration.toFixed(2)),
    });
  };

  // Build 5 evenly spaced ruler ticks
  const rulerTicks =
    effectiveDuration > 0
      ? [0, 0.25, 0.5, 0.75, 1].map((ratio) =>
          formatDuration(effectiveDuration * ratio)
        )
      : ["00:00", "--:--", "--:--", "--:--", "--:--"];

  return (
    <div className="hardware-panel relative rounded-lg p-4 sm:p-5 flex flex-col justify-between gap-4 h-full">
      <CornerScrews inset="inset-2" />

      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="font-mono text-xs font-semibold uppercase tracking-wide text-text-main flex items-center gap-1.5">
            <Scissors className="w-3.5 h-3.5 text-primary" />
            [ Cắt sóng âm ]
          </span>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-chassis-dark border border-subtle text-text-muted">
            KÉO 2 ĐẦU ĐỂ CẮT
          </span>
          <div className="hidden sm:block">
            <VuMeterBar
              level={isPlaying ? 78 : isLoading ? 20 : 35}
              segments={10}
            />
          </div>
        </div>
        <span className="font-mono text-xs text-text-muted">
          ĐOẠN CHỌN:{" "}
          <strong className="text-primary">
            {formatDuration(trimmedDuration)}
          </strong>
          {effectiveDuration > 0 && (
            <span className="text-text-muted/80">
              {" "}
              / {formatDuration(effectiveDuration)}
            </span>
          )}
        </span>
      </div>

      {/* Editor-Style Oscilloscope Timeline */}
      <div className="hardware-screen rounded-md px-3.5 pt-7 pb-3 select-none relative">
        {/* Time Ruler */}
        <div
          aria-hidden="true"
          className="absolute top-1.5 left-3.5 right-3.5 flex justify-between font-mono text-[10px] text-[#8A847A] pointer-events-none"
        >
          {rulerTicks.map((tick, idx) => (
            <span key={`${tick}-${idx}`}>{tick}</span>
          ))}
        </div>

        {/* Waveform Track + Trim Overlay */}
        <div
          ref={trackRef}
          className="relative min-h-[144px] w-full flex items-center justify-center rounded"
        >
          {isLoading && (
            <div className="absolute inset-0 z-30 bg-screen/90 flex flex-col items-center justify-center gap-2 font-mono text-xs text-screen-amber rounded">
              <Loader2 className="w-5 h-5 text-primary animate-spin" />
              <span>LOADING WAVEFORM...</span>
            </div>
          )}

          {decodeError ? (
            <div className="flex items-start gap-2.5 text-xs text-screen-text max-w-md py-4 px-2">
              <AlertCircle className="w-4 h-4 text-screen-amber shrink-0 mt-0.5" />
              <p className="leading-relaxed">{decodeError}</p>
            </div>
          ) : (
            <>
              {/* WaveSurfer Canvas */}
              <div ref={containerRef} className="w-full" />

              {/* Editor Overlays (visible once waveform duration is ready) */}
              {!isLoading && effectiveDuration > 0 && (
                <>
                  {/* Dimmed Left Cut Zone */}
                  <div
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 left-0 bg-black/65 pointer-events-none rounded-l z-10"
                    style={{ width: `${startPct}%` }}
                  />

                  {/* Dimmed Right Cut Zone */}
                  <div
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 right-0 bg-black/65 pointer-events-none rounded-r z-10"
                    style={{ width: `${Math.max(0, 100 - endPct)}%` }}
                  />

                  {/* Active Selection Frame */}
                  <div
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 border-y-2 border-primary bg-primary/10 pointer-events-none z-10"
                    style={{
                      left: `${startPct}%`,
                      right: `${Math.max(0, 100 - endPct)}%`,
                    }}
                  />

                  {/* LEFT (IN) DRAG HANDLE */}
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label="Điểm bắt đầu cắt (IN)"
                    aria-valuemin={0}
                    aria-valuemax={Math.round(safeEnd)}
                    aria-valuenow={Math.round(trimRange.start)}
                    onPointerDown={startHandleDrag("start")}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowLeft") {
                        updateTrimRange({
                          start: Math.max(0, trimRange.start - 1),
                        });
                      } else if (event.key === "ArrowRight") {
                        updateTrimRange({
                          start: Math.min(
                            safeEnd - MIN_TRIM_GAP_SECONDS,
                            trimRange.start + 1
                          ),
                        });
                      }
                    }}
                    className="absolute top-[-3px] bottom-[-3px] w-4 -ml-2 z-20 flex flex-col items-center cursor-ew-resize touch-none focus:outline-none"
                    style={{ left: `${startPct}%` }}
                  >
                    {/* Floating timecode badge */}
                    <span
                      className={`absolute -top-6 px-1.5 py-0.5 rounded bg-primary text-white font-mono text-[10px] font-bold whitespace-nowrap shadow transition-transform ${
                        draggingHandle === "start" ? "scale-110" : ""
                      } ${startPct < 6 ? "left-0 translate-x-0" : "left-1/2 -translate-x-1/2"}`}
                    >
                      {formatDuration(trimRange.start)}
                    </span>

                    <div className="w-3.5 h-full rounded-l-md rounded-r-[2px] bg-primary border border-[#9A3412] shadow-[0_0_10px_rgba(234,88,12,0.55)] flex items-center justify-center hover:brightness-110 transition">
                      <div className="flex gap-[2px]">
                        <span className="w-[1.5px] h-6 rounded-full bg-white/90" />
                        <span className="w-[1.5px] h-6 rounded-full bg-white/90" />
                      </div>
                    </div>
                  </div>

                  {/* RIGHT (OUT) DRAG HANDLE */}
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label="Điểm kết thúc cắt (OUT)"
                    aria-valuemin={Math.round(trimRange.start)}
                    aria-valuemax={Math.round(effectiveDuration)}
                    aria-valuenow={Math.round(safeEnd)}
                    onPointerDown={startHandleDrag("end")}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowLeft") {
                        updateTrimRange({
                          end: Math.max(
                            trimRange.start + MIN_TRIM_GAP_SECONDS,
                            safeEnd - 1
                          ),
                        });
                      } else if (event.key === "ArrowRight") {
                        updateTrimRange({
                          end: Math.min(effectiveDuration, safeEnd + 1),
                        });
                      }
                    }}
                    className="absolute top-[-3px] bottom-[-3px] w-4 -ml-2 z-20 flex flex-col items-center cursor-ew-resize touch-none focus:outline-none"
                    style={{ left: `${endPct}%` }}
                  >
                    {/* Floating timecode badge */}
                    <span
                      className={`absolute -top-6 px-1.5 py-0.5 rounded bg-primary text-white font-mono text-[10px] font-bold whitespace-nowrap shadow transition-transform ${
                        draggingHandle === "end" ? "scale-110" : ""
                      } ${endPct > 94 ? "right-0 left-auto translate-x-0" : "left-1/2 -translate-x-1/2"}`}
                    >
                      {formatDuration(safeEnd)}
                    </span>

                    <div className="w-3.5 h-full rounded-r-md rounded-l-[2px] bg-primary border border-[#9A3412] shadow-[0_0_10px_rgba(234,88,12,0.55)] flex items-center justify-center hover:brightness-110 transition">
                      <div className="flex gap-[2px]">
                        <span className="w-[1.5px] h-6 rounded-full bg-white/90" />
                        <span className="w-[1.5px] h-6 rounded-full bg-white/90" />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {/* Legend */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#B8B2A8]">
          <span>■ Vùng tối = phần bị cắt bỏ</span>
          <span className="text-screen-amber">
            ■ Vùng sáng = đoạn giữ lại xuất âm thanh
          </span>
        </div>
      </div>

      {/* Transport Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlay}
            disabled={isLoading || Boolean(decodeError)}
            className="hardware-btn-primary px-4 py-2 rounded-md text-xs font-semibold flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                Tạm dừng
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Nghe thử đoạn cắt
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleResetTrim}
            disabled={effectiveDuration <= 0}
            title="Chọn toàn bộ thời lượng"
            className="hardware-btn px-3 py-2 rounded-md text-xs font-mono flex items-center gap-1.5 disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Chọn toàn bộ</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <label className="hardware-screen px-2.5 py-1.5 rounded flex items-center gap-1.5">
            <span className="text-[#A8A29A] text-[10px]">IN:</span>
            <input
              type="text"
              value={startInput}
              onChange={(event) => setStartInput(event.target.value)}
              onBlur={commitStartInput}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  commitStartInput();
                }
              }}
              aria-label="Thời gian bắt đầu cắt"
              className="w-14 bg-transparent text-screen-amber focus:outline-none text-right"
            />
          </label>

          <label className="hardware-screen px-2.5 py-1.5 rounded flex items-center gap-1.5">
            <span className="text-[#A8A29A] text-[10px]">OUT:</span>
            <input
              type="text"
              value={endInput}
              onChange={(event) => setEndInput(event.target.value)}
              onBlur={commitEndInput}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  commitEndInput();
                }
              }}
              aria-label="Thời gian kết thúc cắt"
              className="w-14 bg-transparent text-screen-amber focus:outline-none text-right"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
