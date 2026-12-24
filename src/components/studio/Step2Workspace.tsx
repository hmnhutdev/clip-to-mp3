"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CornerScrews, LedDot } from "@/components/ui/HardwarePrimitives";
import { formatBytes } from "@/lib/format";
import { useStudioStore } from "@/store/useStudioStore";
import { AiCleanDemo } from "./AiCleanDemo";
import { AudioSettings } from "./AudioSettings";
import { WaveformTrimmer } from "./WaveformTrimmer";

type StudioTab = "settings" | "clean";

export function Step2Workspace() {
  const { files, activeFileId, settings, setStep } = useStudioStore();
  const [activeTab, setActiveTab] = useState<StudioTab>("settings");

  const activeFile =
    files.find((item) => item.id === activeFileId) ?? files[0] ?? null;

  if (!activeFile) {
    return (
      <section className="hardware-panel relative rounded-lg p-8 text-center space-y-4">
        <CornerScrews inset="inset-2" />
        <p className="text-sm text-text-muted">
          Chưa có video nào được chọn để tinh chỉnh.
        </p>
        <button
          type="button"
          onClick={() => setStep(1)}
          className="hardware-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Quay lại nhập file
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      {/* Step 2 Rack Bar */}
      <div className="hardware-panel relative rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <CornerScrews />
        <div className="min-w-0 px-1">
          <div className="flex items-center gap-2">
            <LedDot active tone="orange" size="xs" />
            <h2 className="font-mono text-xs sm:text-sm font-semibold uppercase tracking-wide text-text-main">
              [ Studio Tinh Chỉnh ]
            </h2>
          </div>
          <p className="font-mono text-[11px] text-text-muted truncate mt-0.5">
            {activeFile.name} • {formatBytes(activeFile.size)}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 px-1">
          <button
            type="button"
            onClick={() => setStep(1)}
            className="hardware-btn flex-1 sm:flex-initial text-xs font-medium px-3.5 py-2 rounded-md"
          >
            Quay lại
          </button>
          <button
            type="button"
            onClick={() => setStep(3)}
            className="hardware-btn-primary flex-1 sm:flex-initial text-xs font-semibold px-4 py-2 rounded-md flex items-center justify-center gap-1.5"
          >
            <span>Tiếp tục: Xuất file</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {/* 2-Column Desktop / 1-Column Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Waveform Trimmer (7 cols) */}
        <div className="lg:col-span-7">
          <WaveformTrimmer activeFile={activeFile} />
        </div>

        {/* Right: Settings & DSP Tabs (5 cols) */}
        <div className="lg:col-span-5 hardware-panel relative rounded-lg p-4 sm:p-5 space-y-4">
          <CornerScrews inset="inset-2" />
          <div className="hardware-recessed grid grid-cols-2 gap-1 p-1 rounded-md text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className={`py-2 px-2 rounded transition font-mono text-[11px] uppercase tracking-wide ${
                activeTab === "settings"
                  ? "hardware-btn text-text-main font-semibold"
                  : "text-text-muted hover:text-text-main"
              }`}
            >
              Thông số &amp; Định dạng
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("clean")}
              className={`py-2 px-2 rounded transition font-mono text-[11px] uppercase tracking-wide flex items-center justify-center gap-1.5 ${
                activeTab === "clean"
                  ? "hardware-btn text-text-main font-semibold"
                  : "text-text-muted hover:text-text-main"
              }`}
            >
              <span>Lọc tạp âm DSP</span>
              <LedDot
                active={settings.noiseReduction !== "off"}
                tone="orange"
                size="xs"
              />
            </button>
          </div>

          {activeTab === "settings" ? (
            <AudioSettings />
          ) : (
            <AiCleanDemo activeFile={activeFile} />
          )}
        </div>
      </div>
    </section>
  );
}
