"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Pause,
  Play,
  Sparkles,
  Volume2,
} from "lucide-react";
import { LedDot } from "@/components/ui/HardwarePrimitives";
import { audioEngine } from "@/lib/ffmpeg";
import {
  useStudioStore,
  type NoiseReductionLevel,
  type StudioFile,
} from "@/store/useStudioStore";

interface AiCleanDemoProps {
  activeFile: StudioFile;
}

const NOISE_LEVELS: {
  value: NoiseReductionLevel;
  label: string;
  desc: string;
}[] = [
  {
    value: "off",
    label: "BYPASS",
    desc: "Giữ nguyên âm thanh gốc",
  },
  {
    value: "light",
    label: "LIGHT",
    desc: "Lọc tiếng quạt, điều hòa, ù nền nhẹ (80Hz + FFT)",
  },
  {
    value: "strong",
    label: "STRONG",
    desc: "Lọc tạp âm môi trường lớn, ưu tiên giọng nói",
  },
];

export function AiCleanDemo({ activeFile }: AiCleanDemoProps) {
  const { settings, trimRange, updateSettings } = useStudioStore();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlRef = useRef<{
    fileId: string;
    level: NoiseReductionLevel;
    start: number;
    url: string;
  } | null>(null);

  const [playingMode, setPlayingMode] = useState<"original" | "cleaned" | null>(
    null
  );
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingMode(null);
  };

  useEffect(() => {
    return () => {
      stopPlayback();
      if (previewUrlRef.current?.url.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrlRef.current.url);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const handlePlayOriginal = () => {
    if (playingMode === "original") {
      stopPlayback();
      return;
    }

    stopPlayback();
    setPreviewError(null);

    const startSec = Math.max(0, trimRange.start);
    const audio = new Audio(activeFile.objectUrl);
    audioRef.current = audio;

    const handleLoaded = () => {
      try {
        audio.currentTime = startSec;
      } catch {
        // Ignore seek errors
      }
      void audio.play().catch(() => {
        setPreviewError("Trình duyệt không thể phát trực tiếp định dạng gốc.");
        setPlayingMode(null);
      });
    };

    const handleTimeUpdate = () => {
      if (audio.currentTime >= startSec + 5) {
        stopPlayback();
      }
    };

    audio.addEventListener("loadedmetadata", handleLoaded, { once: true });
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", stopPlayback, { once: true });
    setPlayingMode("original");
  };

  const handlePlayCleaned = async () => {
    if (playingMode === "cleaned") {
      stopPlayback();
      return;
    }

    stopPlayback();
    setPreviewError(null);

    const effectiveLevel: NoiseReductionLevel =
      settings.noiseReduction === "off" ? "light" : settings.noiseReduction;

    if (settings.noiseReduction === "off") {
      updateSettings({ noiseReduction: "light" });
    }

    const startSec = Math.max(0, trimRange.start);
    const cached = previewUrlRef.current;

    let previewUrl: string;

    if (
      cached &&
      cached.fileId === activeFile.id &&
      cached.level === effectiveLevel &&
      Math.abs(cached.start - startSec) < 0.2
    ) {
      previewUrl = cached.url;
    } else {
      setIsGeneratingPreview(true);
      try {
        const previewEnd =
          activeFile.duration > 0
            ? Math.min(activeFile.duration, startSec + 5)
            : startSec + 5;

        const bytes = await audioEngine.convertVideoToAudio({
          file: activeFile.file,
          format: "mp3",
          trimStart: startSec,
          trimEnd: previewEnd,
          duration: activeFile.duration,
          bitrate: "128k",
          fadeIn: false,
          fadeOut: false,
          gain: settings.gain,
          normalizeLufs: false,
          noiseReduction: effectiveLevel,
        });

        const owned = new Uint8Array(bytes.byteLength);
        owned.set(bytes);
        const blob = new Blob([owned.buffer], { type: "audio/mpeg" });

        if (previewUrlRef.current?.url.startsWith("blob:")) {
          URL.revokeObjectURL(previewUrlRef.current.url);
        }

        previewUrl = URL.createObjectURL(blob);
        previewUrlRef.current = {
          fileId: activeFile.id,
          level: effectiveLevel,
          start: startSec,
          url: previewUrl,
        };
      } catch (error) {
        setPreviewError(
          error instanceof Error
            ? error.message
            : "Không thể tạo bản nghe thử lọc tạp âm."
        );
        return;
      } finally {
        setIsGeneratingPreview(false);
      }
    }

    const audio = new Audio(previewUrl);
    audioRef.current = audio;
    audio.addEventListener("ended", stopPlayback, { once: true });
    setPlayingMode("cleaned");
    void audio.play().catch(() => {
      setPreviewError("Không thể phát âm thanh nghe thử.");
      setPlayingMode(null);
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-[10px] uppercase tracking-wider text-text-muted flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            Bộ lọc FFmpeg DSP
          </span>
          <span className="font-mono text-[10px] text-primary font-semibold uppercase">
            {settings.noiseReduction === "off"
              ? "BYPASS"
              : settings.noiseReduction}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
          {NOISE_LEVELS.map((option) => {
            const isSelected = settings.noiseReduction === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => updateSettings({ noiseReduction: option.value })}
                className={`py-2.5 px-2 rounded-md flex items-center justify-center gap-1.5 transition ${
                  isSelected
                    ? "hardware-btn-primary font-semibold"
                    : "hardware-btn font-medium"
                }`}
              >
                <LedDot active={isSelected} tone="amber" size="xs" />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-text-muted leading-relaxed">
          {
            NOISE_LEVELS.find((item) => item.value === settings.noiseReduction)
              ?.desc
          }
        </p>
      </div>

      {/* A/B Monitor Box */}
      <div className="hardware-screen rounded-md p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <p className="font-mono text-[11px] text-screen-text leading-relaxed">
            A/B Monitor (5s trực tiếp trên file của bạn):
          </p>
          <Volume2 className="w-4 h-4 text-screen-amber shrink-0" />
        </div>

        <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
          <button
            type="button"
            disabled={isGeneratingPreview}
            onClick={handlePlayOriginal}
            className={`py-2 px-3 rounded border transition flex items-center justify-center gap-1.5 disabled:opacity-50 ${
              playingMode === "original"
                ? "bg-primary border-[#9A3412] text-white font-semibold"
                : "bg-[#252320] border-[#3A3630] text-screen-text hover:border-[#F59E0B]"
            }`}
          >
            {playingMode === "original" ? (
              <Pause className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Play className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>Gốc (A)</span>
          </button>

          <button
            type="button"
            disabled={isGeneratingPreview}
            onClick={() => void handlePlayCleaned()}
            className={`py-2 px-3 rounded border transition flex items-center justify-center gap-1.5 disabled:opacity-50 ${
              playingMode === "cleaned"
                ? "bg-primary border-[#9A3412] text-white font-semibold"
                : "bg-[#252320] border-[#F59E0B]/60 text-screen-amber hover:bg-[#F59E0B]/15"
            }`}
          >
            {isGeneratingPreview ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>Đang lọc</span>
              </>
            ) : playingMode === "cleaned" ? (
              <>
                <Pause className="w-3.5 h-3.5 shrink-0" />
                <span>Dừng (B)</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 shrink-0" />
                <span>Sau lọc (B)</span>
              </>
            )}
          </button>
        </div>

        {previewError && (
          <div className="flex items-start gap-2 text-[11px] text-screen-amber">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{previewError}</span>
          </div>
        )}
      </div>

      <p className="text-[11px] text-text-muted leading-relaxed">
        Mức lọc đã chọn sẽ tự động áp dụng khi xuất file ở Bước 3.
      </p>
    </div>
  );
}
