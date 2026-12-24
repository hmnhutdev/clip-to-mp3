"use client";

import Link from "next/link";
import { AudioWaveform } from "lucide-react";
import { Step1Dropzone } from "@/components/studio/Step1Dropzone";
import { Step2Workspace } from "@/components/studio/Step2Workspace";
import { Step3Export } from "@/components/studio/Step3Export";
import { ScrewHead } from "@/components/ui/HardwarePrimitives";
import type { SeoFaqItem } from "@/lib/seo-config";
import { useStudioStore, type StudioStep } from "@/store/useStudioStore";

const GITHUB_REPO_URL = "https://github.com/hmnhutdev/clip-to-mp3";

const STEPS: { step: StudioStep; code: string; label: string }[] = [
  { step: 1, code: "STEP 01", label: "NHẬP FILE" },
  { step: 2, code: "STEP 02", label: "STUDIO" },
  { step: 3, code: "STEP 03", label: "XUẤT FILE" },
];

export interface StudioAppProps {
  heroTitle?: string;
  heroSubtitle?: string;
  faqs?: SeoFaqItem[];
}

export function StudioApp({ heroTitle, heroSubtitle, faqs }: StudioAppProps) {
  const { currentStep, files, activeFileId, setStep, setActiveFile } =
    useStudioStore();

  const hasFiles = files.length > 0;

  const handleNavigateStep = (targetStep: StudioStep) => {
    if (targetStep === 1) {
      setStep(1);
      return;
    }

    if (!hasFiles) {
      return;
    }

    if (!activeFileId && files[0]) {
      setActiveFile(files[0].id);
    }

    setStep(targetStep);
  };

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex items-stretch justify-center bg-chassis text-text-main">
      {/* LEFT RACK EAR (Desktop only) */}
      <aside
        aria-hidden="true"
        className="hidden lg:flex w-7 shrink-0 rack-ear border-r border-[#C8C8C2] flex-col items-center justify-between py-6 select-none"
      >
        <div className="flex flex-col items-center gap-6">
          <div className="w-3.5 h-2 rounded-full bg-[#3A3834] shadow-inner border border-white/50" />
          <ScrewHead className="w-3 h-3" />
        </div>
        <ScrewHead className="w-3 h-3" />
        <div className="flex flex-col items-center gap-6">
          <ScrewHead className="w-3 h-3" />
          <div className="w-3.5 h-2 rounded-full bg-[#3A3834] shadow-inner border border-white/50" />
        </div>
      </aside>

      {/* MAIN RACK CHASSIS */}
      <div className="flex-1 min-w-0 flex flex-col max-w-[1440px] mx-auto">
        {/* HEADER: Nameplate + LED Stepper + GitHub Keycap */}
        <header className="shrink-0 border-b border-[#CECEC8] shadow-[0_1px_0_rgba(255,255,255,0.95)] bg-gradient-to-b from-[#FAF9F6] to-[#EFEFEB] z-30">
          <div className="px-3 sm:px-6 h-auto sm:h-16 py-2.5 sm:py-0 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
            {/* Metallic Nameplate Logo */}
            <Link
              href="/"
              onClick={() => setStep(1)}
              className="hardware-nameplate relative rounded-md px-3.5 sm:px-4 py-1.5 flex items-center gap-2.5 shrink-0"
            >
              <ScrewHead className="absolute top-1 left-1 w-2 h-2 opacity-70" />
              <ScrewHead className="absolute bottom-1 left-1 w-2 h-2 opacity-70" />
              <ScrewHead className="absolute top-1 right-1 w-2 h-2 opacity-70" />
              <ScrewHead className="absolute bottom-1 right-1 w-2 h-2 opacity-70" />

              <div className="w-6 h-6 rounded bg-[#141413] text-[#FAF9F5] flex items-center justify-center shrink-0">
                <AudioWaveform className="w-4 h-4" />
              </div>
              <div className="leading-none pr-1">
                <span className="font-bold tracking-tight text-sm sm:text-base text-text-main block">
                  ClipToMp3
                </span>
                <span className="hidden md:block font-mono text-[9.5px] font-medium uppercase tracking-[0.07em] text-text-muted mt-0.5">
                  Broadcast Audio • CTM-01 • MIT
                </span>
              </div>
            </Link>

            {/* 3-Step Round LED Indicator */}
            <nav
              aria-label="Các bước chuyển đổi"
              className="relative flex items-center justify-center gap-4 sm:gap-10 order-3 sm:order-2 w-full sm:w-auto pt-1 sm:pt-0"
            >
              {/* Connecting horizontal track line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-10 right-10 bottom-[11px] h-[2px] bg-[#C8C8C2] shadow-[0_1px_0_rgba(255,255,255,0.9)]"
              />

              {STEPS.map((item) => {
                const isCurrent = currentStep === item.step;
                const isCompleted = currentStep > item.step;
                const isDisabled = item.step > 1 && !hasFiles;

                return (
                  <button
                    key={item.step}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleNavigateStep(item.step)}
                    className={`relative z-10 flex flex-col items-center gap-1.5 group transition ${
                      isDisabled ? "cursor-not-allowed opacity-65" : "cursor-pointer"
                    }`}
                  >
                    <span
                      className={`font-mono text-[10.5px] tracking-[0.06em] whitespace-nowrap transition-colors ${
                        isCurrent
                          ? "text-text-main font-bold"
                          : isCompleted
                            ? "text-primary font-semibold"
                            : "text-text-muted font-medium group-hover:text-text-main"
                      }`}
                    >
                      <span className="hidden md:inline">[ {item.code} : {item.label} ]</span>
                      <span className="md:hidden">[ {item.step}. {item.label} ]</span>
                    </span>

                    <span
                      className={`w-5 h-5 rounded-full border-2 border-[#8F8F88] flex items-center justify-center transition-all ${
                        isCurrent
                          ? "led-glow border-[#9A3412]"
                          : isCompleted
                            ? "bg-[#EA580C]/85 border-[#9A3412] shadow-inner"
                            : "led-off"
                      }`}
                    >
                      {isCurrent && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white/90" />
                      )}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Right GitHub Metallic Keycap */}
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hardware-btn order-2 sm:order-3 relative rounded-md px-3 sm:px-3.5 py-2 font-mono text-[11px] font-medium tracking-wide flex items-center gap-1.5 shrink-0"
            >
              <span className="text-text-muted">&lt;</span>
              <span className="text-text-main">GitHub / MIT</span>
              <span className="text-text-muted">&gt;</span>
            </a>
          </div>
        </header>

        {/* MAIN WORKSPACE */}
        <main
          className={`flex-1 min-h-0 w-full px-3 sm:px-6 py-4 flex flex-col ${
            currentStep === 1 ? "lg:overflow-hidden" : "lg:overflow-y-auto"
          }`}
        >
          {currentStep === 1 && (
            <Step1Dropzone
              heroTitle={heroTitle}
              heroSubtitle={heroSubtitle}
              faqs={faqs}
            />
          )}
          {currentStep === 2 && <Step2Workspace />}
          {currentStep === 3 && <Step3Export />}
        </main>

        {/* SLIM CHASSIS FOOTER */}
        <footer className="shrink-0 border-t border-[#C0BDB3] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] px-3 sm:px-6 py-2">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-1 text-[11px] font-mono text-text-muted">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2">
              <span className="font-semibold text-text-main">ClipToMp3</span>
              <span>•</span>
              <span>mp3.davintek.com</span>
              <span>•</span>
              <span className="font-sans">100% xử lý tại máy, không lưu trữ tệp</span>
            </div>

            <div className="flex items-center gap-x-2">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-text-main transition"
              >
                MIT License
              </a>
              <span>•</span>
              <a
                href="https://github.com/ffmpegwasm/ffmpeg.wasm"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-text-main transition"
              >
                FFmpeg WASM (GPL-2.0+)
              </a>
            </div>
          </div>
        </footer>
      </div>

      {/* RIGHT RACK EAR (Desktop only) */}
      <aside
        aria-hidden="true"
        className="hidden lg:flex w-7 shrink-0 rack-ear border-l border-[#C8C8C2] flex-col items-center justify-between py-6 select-none"
      >
        <div className="flex flex-col items-center gap-6">
          <div className="w-3.5 h-2 rounded-full bg-[#3A3834] shadow-inner border border-white/50" />
          <ScrewHead className="w-3 h-3" />
        </div>
        <ScrewHead className="w-3 h-3" />
        <div className="flex flex-col items-center gap-6">
          <ScrewHead className="w-3 h-3" />
          <div className="w-3.5 h-2 rounded-full bg-[#3A3834] shadow-inner border border-white/50" />
        </div>
      </aside>
    </div>
  );
}
