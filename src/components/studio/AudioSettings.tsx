"use client";

import { SlidersHorizontal } from "lucide-react";
import { HardwareToggle, LedDot } from "@/components/ui/HardwarePrimitives";
import {
  useStudioStore,
  type BitrateOption,
  type OutputFormat,
} from "@/store/useStudioStore";

export function AudioSettings() {
  const { settings, updateSettings } = useStudioStore();

  const handleSelectMp3 = (bitrate: BitrateOption) => {
    updateSettings({ format: "mp3", bitrate });
  };

  const handleSelectWav = () => {
    updateSettings({ format: "wav" as OutputFormat });
  };

  return (
    <div className="space-y-4">
      {/* Format & Bitrate Selector */}
      <div className="space-y-2">
        <label className="font-mono text-[10px] uppercase tracking-wider text-text-muted block">
          Định dạng &amp; Chất lượng đầu ra
        </label>
        <div className="grid grid-cols-2 gap-2 font-mono text-xs">
          {(["128k", "192k", "320k"] as BitrateOption[]).map((br) => {
            const active =
              settings.format === "mp3" && settings.bitrate === br;
            return (
              <button
                key={br}
                type="button"
                onClick={() => handleSelectMp3(br)}
                className={`py-2.5 px-2 rounded-md flex items-center justify-center gap-1.5 transition ${
                  active
                    ? "hardware-btn-primary font-semibold"
                    : "hardware-btn font-medium"
                }`}
              >
                <LedDot active={active} tone="amber" size="xs" />
                <span>MP3 {br.toUpperCase()}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleSelectWav}
            className={`py-2.5 px-2 rounded-md flex items-center justify-center gap-1.5 transition ${
              settings.format === "wav"
                ? "hardware-btn-primary font-semibold"
                : "hardware-btn font-medium"
            }`}
          >
            <LedDot active={settings.format === "wav"} tone="amber" size="xs" />
            <span>WAV PCM</span>
          </button>
        </div>
      </div>

      {/* Volume Gain Fader */}
      <div className="hardware-recessed rounded-md p-3 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <label
            htmlFor="studio-gain-slider"
            className="font-mono text-[10px] uppercase tracking-wider text-text-muted"
          >
            Gain / Âm lượng
          </label>
          <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-[#1A1917] text-screen-amber">
            {settings.gain}%
          </span>
        </div>
        <input
          id="studio-gain-slider"
          type="range"
          min={50}
          max={200}
          step={5}
          value={settings.gain}
          onChange={(event) =>
            updateSettings({ gain: Number(event.target.value) })
          }
          className="w-full cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-text-muted font-mono">
          <span>50%</span>
          <span>100% (0dB)</span>
          <span>200%</span>
        </div>
      </div>

      {/* Fade In / Fade Out Switches */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="hardware-recessed rounded-md px-3 py-2.5 flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase text-text-main font-medium">
            Fade In
          </span>
          <HardwareToggle
            checked={settings.fadeIn}
            onChange={(next) => updateSettings({ fadeIn: next })}
            leftLabel="0"
            rightLabel="1.5s"
            ariaLabel="Bật hoặc tắt Fade In"
          />
        </div>

        <div className="hardware-recessed rounded-md px-3 py-2.5 flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase text-text-main font-medium">
            Fade Out
          </span>
          <HardwareToggle
            checked={settings.fadeOut}
            onChange={(next) => updateSettings({ fadeOut: next })}
            leftLabel="0"
            rightLabel="1.5s"
            ariaLabel="Bật hoặc tắt Fade Out"
          />
        </div>
      </div>

      {/* -14 LUFS Normalization */}
      <div className="hardware-recessed rounded-md p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-primary shrink-0" />
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold text-text-main">
              Chuẩn hóa -14 LUFS
            </p>
            <p className="text-[10.5px] text-text-muted">
              Chuẩn Podcast, Spotify &amp; YouTube
            </p>
          </div>
        </div>
        <HardwareToggle
          checked={settings.normalizeLufs}
          onChange={(next) => updateSettings({ normalizeLufs: next })}
          leftLabel="OFF"
          rightLabel="ON"
          ariaLabel="Chuẩn hóa âm lượng -14 LUFS"
        />
      </div>
    </div>
  );
}
