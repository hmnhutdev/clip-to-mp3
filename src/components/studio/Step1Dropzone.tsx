"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import Link from "next/link";
import { zipSync } from "fflate";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Film,
  FolderArchive,
  Layers,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  CornerScrews,
  HardwareToggle,
  LedDot,
  LedProgressBar,
  OscilloscopePlaceholder,
  VuMeterBar,
} from "@/components/ui/HardwarePrimitives";
import { applyId3Tags, audioEngine } from "@/lib/ffmpeg";
import {
  formatBytes,
  formatDuration,
  isMobileDevice,
  sanitizeDownloadFilename,
  stripFileExtension,
} from "@/lib/format";
import type { SeoFaqItem } from "@/lib/seo-config";
import {
  useStudioStore,
  type BitrateOption,
  type StudioFile,
} from "@/store/useStudioStore";

const ALLOWED_EXTENSIONS = [".mp4", ".mov", ".mkv", ".webm", ".avi"];
const MOBILE_LARGE_FILE_BYTES = 200 * 1024 * 1024; // 200MB

const QUICK_TOOL_LINKS = [
  { slug: "mp4-to-mp3", label: "MP4" },
  { slug: "mov-to-mp3", label: "MOV" },
  { slug: "mkv-to-mp3", label: "MKV" },
  { slug: "webm-to-mp3", label: "WebM" },
  { slug: "avi-to-mp3", label: "AVI" },
  { slug: "iphone-video-to-mp3", label: "iPhone" },
  { slug: "zoom-recording-to-mp3", label: "Zoom" },
  { slug: "video-to-podcast-audio", label: "Podcast" },
  { slug: "cat-nhac-tu-video", label: "Cắt nhạc" },
];

export interface Step1DropzoneProps {
  heroTitle?: string;
  heroSubtitle?: string;
  faqs?: SeoFaqItem[];
}

interface BatchConvertedItem {
  fileId: string;
  filename: string;
  bytes: Uint8Array;
  downloadUrl: string;
  outputSize: number;
}

type BatchFileStatus = "idle" | "processing" | "done" | "error";

const DEFAULT_HERO_SUBTITLE =
  "Tách nhanh MP3 320kbps & WAV trực tiếp trên trình duyệt — không upload server.";

function isSupportedVideoFile(file: File): boolean {
  const lowerName = file.name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
}

function readVideoDuration(objectUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    let settled = false;

    const cleanup = () => {
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("error", onError);
      video.removeAttribute("src");
      video.load();
    };

    const finish = (duration: number) => {
      if (settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve(Number.isFinite(duration) && duration > 0 ? duration : 0);
    };

    const onLoadedMetadata = () => finish(video.duration);
    const onError = () => finish(0);

    const timer = window.setTimeout(() => finish(0), 5000);

    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("error", onError);
    video.src = objectUrl;
  });
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `vid_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function triggerDownload(url: string, filename: string): void {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function Step1Dropzone({
  heroTitle,
  heroSubtitle = DEFAULT_HERO_SUBTITLE,
  faqs,
}: Step1DropzoneProps) {
  const {
    files,
    activeFileId,
    settings,
    addFiles,
    removeFile,
    setActiveFile,
    updateSettings,
    setStep,
  } = useStudioStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const batchOutputsRef = useRef<Map<string, BatchConvertedItem>>(new Map());

  const [isDragging, setIsDragging] = useState(false);
  const [isReadingFiles, setIsReadingFiles] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [isMtSupported, setIsMtSupported] = useState<boolean | null>(null);

  // Batch conversion states
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [batchProgressText, setBatchProgressText] = useState("");
  const [batchOverallPercent, setBatchOverallPercent] = useState(0);
  const [batchStatuses, setBatchStatuses] = useState<
    Record<string, { status: BatchFileStatus; percent?: number; error?: string }>
  >({});
  const [batchOutputs, setBatchOutputs] = useState<
    Record<string, BatchConvertedItem>
  >({});

  useEffect(() => {
    const checkMobile = () => setIsMobile(isMobileDevice());
    checkMobile();
    setIsMtSupported(audioEngine.supportsMultiThread());
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Revoke any batch download URLs on unmount
  useEffect(() => {
    const outputsMap = batchOutputsRef.current;
    return () => {
      outputsMap.forEach((item) => {
        if (item.downloadUrl.startsWith("blob:")) {
          URL.revokeObjectURL(item.downloadUrl);
        }
      });
      outputsMap.clear();
    };
  }, []);

  const hasLargeFileOnMobile =
    isMobile && files.some((item) => item.size > MOBILE_LARGE_FILE_BYTES);

  const processIncomingFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (!incoming.length) {
      return;
    }

    setNotice(null);
    setUploadSuccessMsg(null);

    const validFiles = incoming.filter(isSupportedVideoFile);
    const invalidCount = incoming.length - validFiles.length;

    if (invalidCount > 0 && validFiles.length === 0) {
      setNotice(
        "Định dạng chưa hỗ trợ. Vui lòng chọn file MP4, MOV, MKV, WebM hoặc AVI."
      );
      return;
    }

    if (invalidCount > 0) {
      setNotice(`Đã bỏ qua ${invalidCount} file không đúng định dạng video.`);
    }

    setIsReadingFiles(true);
    try {
      const preparedFiles: StudioFile[] = await Promise.all(
        validFiles.map(async (file) => {
          const objectUrl = URL.createObjectURL(file);
          const duration = await readVideoDuration(objectUrl);
          return {
            id: generateId(),
            file,
            name: file.name,
            size: file.size,
            duration,
            objectUrl,
          };
        })
      );

      addFiles(preparedFiles);

      if (preparedFiles.length === 1) {
        setUploadSuccessMsg(
          `Đã tải file lên thành công: "${preparedFiles[0].name}".`
        );
      } else {
        setUploadSuccessMsg(
          `Đã tải lên thành công ${preparedFiles.length} file vào hàng đợi.`
        );
      }
    } finally {
      setIsReadingFiles(false);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      void processIncomingFiles(event.target.files);
    }
    event.target.value = "";
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);

    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      void processIncomingFiles(event.dataTransfer.files);
    }
  };

  const handleEditFile = (id: string) => {
    setActiveFile(id);
    setStep(2);
  };

  const handleRemoveFile = (file: StudioFile) => {
    const existingOutput = batchOutputsRef.current.get(file.id);
    if (existingOutput) {
      URL.revokeObjectURL(existingOutput.downloadUrl);
      batchOutputsRef.current.delete(file.id);
      setBatchOutputs((prev) => {
        const next = { ...prev };
        delete next[file.id];
        return next;
      });
    }

    if (file.objectUrl && file.objectUrl.startsWith("blob:")) {
      URL.revokeObjectURL(file.objectUrl);
    }
    removeFile(file.id);
  };

  const runBatchConversion = async (): Promise<BatchConvertedItem[]> => {
    if (isBatchRunning || files.length === 0) {
      return [];
    }

    setIsBatchRunning(true);
    setNotice(null);
    setBatchOverallPercent(0);

    const results: BatchConvertedItem[] = [];
    const total = files.length;

    try {
      for (let i = 0; i < total; i += 1) {
        const item = files[i];
        setBatchProgressText(`Đang xử lý (${i + 1}/${total}): ${item.name}`);
        setBatchStatuses((prev) => ({
          ...prev,
          [item.id]: { status: "processing", percent: 0 },
        }));

        try {
          const rawAudio = await audioEngine.convertVideoToAudio({
            file: item.file,
            format: settings.format,
            trimStart: 0,
            trimEnd: item.duration,
            duration: item.duration,
            bitrate: settings.bitrate,
            fadeIn: settings.fadeIn,
            fadeOut: settings.fadeOut,
            gain: settings.gain,
            normalizeLufs: settings.normalizeLufs,
            noiseReduction: settings.noiseReduction,
            onProgress: (percent) => {
              setBatchStatuses((prev) => ({
                ...prev,
                [item.id]: { status: "processing", percent },
              }));
              const overall = Math.round(((i + percent / 100) / total) * 100);
              setBatchOverallPercent(overall);
            },
          });

          const baseTitle = stripFileExtension(item.name);
          const outputBlob =
            settings.format === "mp3"
              ? await applyId3Tags(rawAudio, { title: baseTitle })
              : new Blob(
                  [new Uint8Array(rawAudio.byteLength).map((_, idx) => rawAudio[idx])],
                  { type: "audio/wav" }
                );

          const finalBytes = new Uint8Array(await outputBlob.arrayBuffer());
          const filename = sanitizeDownloadFilename(baseTitle, settings.format);

          const prevItem = batchOutputsRef.current.get(item.id);
          if (prevItem) {
            URL.revokeObjectURL(prevItem.downloadUrl);
          }

          const downloadUrl = URL.createObjectURL(outputBlob);
          const converted: BatchConvertedItem = {
            fileId: item.id,
            filename,
            bytes: finalBytes,
            downloadUrl,
            outputSize: outputBlob.size,
          };

          batchOutputsRef.current.set(item.id, converted);
          results.push(converted);

          setBatchOutputs((prev) => ({ ...prev, [item.id]: converted }));
          setBatchStatuses((prev) => ({
            ...prev,
            [item.id]: { status: "done", percent: 100 },
          }));
          setBatchOverallPercent(Math.round(((i + 1) / total) * 100));
        } catch (error) {
          const errMsg =
            error instanceof Error ? error.message : "Chuyển đổi thất bại.";
          setBatchStatuses((prev) => ({
            ...prev,
            [item.id]: { status: "error", error: errMsg },
          }));
        }
      }

      if (results.length > 0) {
        setBatchProgressText(
          `Hoàn tất ${results.length}/${total} file (${
            settings.format === "wav"
              ? "WAV"
              : `MP3 ${settings.bitrate.toUpperCase()}`
          }).`
        );
      } else {
        setBatchProgressText("");
        setNotice("Không có file nào chuyển đổi thành công.");
      }

      return results;
    } finally {
      setIsBatchRunning(false);
    }
  };

  const handleDownloadZip = async () => {
    if (isBatchRunning || files.length === 0) {
      return;
    }

    let itemsToZip: BatchConvertedItem[] = files
      .map((f) => batchOutputsRef.current.get(f.id))
      .filter((x): x is BatchConvertedItem => Boolean(x));

    if (itemsToZip.length < files.length) {
      itemsToZip = await runBatchConversion();
    }

    if (itemsToZip.length === 0) {
      return;
    }

    const zipEntries: Record<string, Uint8Array> = {};
    const usedNames = new Map<string, number>();

    for (const entry of itemsToZip) {
      const count = usedNames.get(entry.filename) ?? 0;
      usedNames.set(entry.filename, count + 1);

      let uniqueName = entry.filename;
      if (count > 0) {
        const dotIdx = entry.filename.lastIndexOf(".");
        const stem = dotIdx > 0 ? entry.filename.slice(0, dotIdx) : entry.filename;
        const ext = dotIdx > 0 ? entry.filename.slice(dotIdx) : "";
        uniqueName = `${stem} (${count})${ext}`;
      }

      zipEntries[uniqueName] = entry.bytes;
    }

    const zippedBytes = zipSync(zipEntries, { level: 0 });
    const ownedZip = new Uint8Array(zippedBytes.byteLength);
    ownedZip.set(zippedBytes);
    const zipBlob = new Blob([ownedZip.buffer], { type: "application/zip" });
    const zipUrl = URL.createObjectURL(zipBlob);

    triggerDownload(zipUrl, "cliptomp3-batch.zip");

    window.setTimeout(() => {
      URL.revokeObjectURL(zipUrl);
    }, 30_000);
  };

  const convertedCount = files.filter((f) => Boolean(batchOutputs[f.id])).length;
  const vuLevel = isBatchRunning
    ? Math.max(25, batchOverallPercent)
    : files.length > 0
      ? 42
      : 0;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 lg:h-full min-h-0">
      {/* LEFT COLUMN: Rack Panel with Status LED Banner, Hero & 4 Hardware Modules (5 cols) */}
      <div className="lg:col-span-5 hardware-panel relative rounded-lg p-4 sm:p-5 flex flex-col justify-between gap-3.5 min-h-0">
        <CornerScrews inset="inset-2" />

        {/* Dark horizontal LED Status Banner */}
        <div className="hardware-screen rounded-md px-3.5 py-2 flex items-center gap-2 shrink-0">
          <LedDot active tone="orange" size="xs" />
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-screen-amber truncate">
            100% xử lý tại máy • Miễn phí • Open Source MIT
          </span>
        </div>

        {/* Hero Copy */}
        <div className="space-y-1.5 px-0.5">
          <h1 className="text-[18px] sm:text-[20px] xl:text-[22px] font-bold tracking-[-0.03em] text-text-main leading-tight whitespace-nowrap">
            {heroTitle ?? "Chuyển đổi Video thành Âm thanh (MP3, WAV)"}
          </h1>
          <p className="text-xs sm:text-[13px] text-text-muted leading-relaxed">
            {heroSubtitle}
          </p>
        </div>

        {/* 2x2 Hardware Feature Modules */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Module 01: Info-only (Local processing status LED) */}
          <div className="hardware-panel relative rounded-md p-3.5 flex flex-col justify-between gap-2.5">
            <CornerScrews />
            <div className="space-y-1 px-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[10.5px] font-bold tracking-wider text-primary">
                  01 // 100% TẠI MÁY
                </span>
                <LedDot active tone="green" size="xs" />
              </div>
              <p className="text-[11.5px] text-text-muted leading-snug">
                Không upload server, riêng tư tuyệt đối.
              </p>
            </div>
            <div className="px-1 pt-1.5 border-t border-subtle/80 flex items-center justify-between text-[10.5px] font-mono text-text-muted">
              <span>CLIENT-SIDE</span>
              <span className="text-text-main font-semibold">NO UPLOAD</span>
            </div>
          </div>

          {/* Module 02: Configurable (Real MP3 / WAV & Bitrate/LUFS controls) */}
          <div className="hardware-panel relative rounded-md p-3.5 flex flex-col justify-between gap-2.5">
            <CornerScrews />
            <div className="space-y-1.5 px-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[10.5px] font-bold tracking-wider text-primary">
                  02 // {settings.format === "wav" ? "WAV" : settings.bitrate.toUpperCase()}
                </span>
                <LedDot active={settings.normalizeLufs} tone="amber" size="xs" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <HardwareToggle
                  checked={settings.format === "wav"}
                  onChange={(isWav) =>
                    updateSettings({ format: isWav ? "wav" : "mp3" })
                  }
                  leftLabel="MP3"
                  rightLabel="WAV"
                  ariaLabel="Chọn định dạng MP3 hoặc WAV"
                />
              </div>
            </div>
            <div className="px-1 pt-1.5 border-t border-subtle/80 flex items-center justify-between gap-1">
              {settings.format === "mp3" ? (
                <div className="flex items-center gap-1">
                  {(["128k", "192k", "320k"] as BitrateOption[]).map((br) => (
                    <button
                      key={br}
                      type="button"
                      onClick={() => updateSettings({ bitrate: br })}
                      className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-medium border transition ${
                        settings.bitrate === br
                          ? "bg-primary text-white border-[#9A3412]"
                          : "bg-card text-text-muted border-subtle hover:border-text-muted hover:text-text-main"
                      }`}
                    >
                      {br.replace("k", "")}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="font-mono text-[10px] font-medium text-text-muted">
                  PCM 16-BIT
                </span>
              )}
              <button
                type="button"
                onClick={() =>
                  updateSettings({ normalizeLufs: !settings.normalizeLufs })
                }
                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-medium border transition ${
                  settings.normalizeLufs
                    ? "bg-[#141413] text-screen-amber border-[#0B0B0A]"
                    : "bg-card text-text-muted border-subtle hover:border-text-muted hover:text-text-main"
                }`}
              >
                -14 LUFS
              </button>
            </div>
          </div>

          {/* Module 03: Configurable (Real Noise Reduction DSP toggle) */}
          <div className="hardware-panel relative rounded-md p-3.5 flex flex-col justify-between gap-2.5">
            <CornerScrews />
            <div className="space-y-1 px-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[10.5px] font-bold tracking-wider text-primary">
                  03 // CẮT SÓNG &amp; LỌC ỒN
                </span>
                <LedDot
                  active={settings.noiseReduction !== "off"}
                  tone="orange"
                  size="xs"
                />
              </div>
              <p className="text-[11.5px] text-text-muted leading-snug">
                Waveform trực quan + lọc tạp âm DSP.
              </p>
            </div>
            <div className="px-1 pt-1.5 border-t border-subtle/80 flex items-center justify-between gap-2">
              <HardwareToggle
                checked={settings.noiseReduction !== "off"}
                onChange={(enabled) =>
                  updateSettings({
                    noiseReduction: enabled ? "light" : "off",
                  })
                }
                leftLabel="OFF"
                rightLabel="DSP"
                ariaLabel="Bật hoặc tắt lọc tạp âm DSP"
              />
              <span className="font-mono text-[10px] font-medium text-text-muted uppercase">
                {settings.noiseReduction === "off"
                  ? "BYPASS"
                  : settings.noiseReduction}
              </span>
            </div>
          </div>

          {/* Module 04: Info-only (Batch / WASM status LED) */}
          <div className="hardware-panel relative rounded-md p-3.5 flex flex-col justify-between gap-2.5">
            <CornerScrews />
            <div className="space-y-1 px-1">
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[10.5px] font-bold tracking-wider text-primary">
                  04 // BATCH &amp; .ZIP
                </span>
                <LedDot
                  active={isMtSupported === true}
                  tone={isMtSupported ? "green" : "amber"}
                  size="xs"
                />
              </div>
              <p className="text-[11.5px] text-text-muted leading-snug">
                Không giới hạn file, nén .ZIP tại trình duyệt.
              </p>
            </div>
            <div className="px-1 pt-1.5 border-t border-subtle/80 flex items-center justify-between text-[10.5px] font-mono text-text-muted">
              <span>WASM</span>
              <span className="text-text-main font-semibold">
                {isMtSupported === null
                  ? "CHECKING"
                  : isMtSupported
                    ? "MULTI-THREAD"
                    : "SINGLE-THREAD"}
              </span>
            </div>
          </div>
        </div>

        {/* Keycap Format Links (Home) OR Compact FAQ (SEO pages) */}
        {faqs && faqs.length > 0 ? (
          <div className="space-y-1.5 px-0.5">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group hardware-panel rounded-md px-3 py-2 text-xs"
              >
                <summary className="cursor-pointer font-medium text-text-main list-none flex items-center justify-between gap-2">
                  <span className="truncate">{faq.question}</span>
                  <span className="font-mono text-text-muted text-[10px] group-open:rotate-180 transition">
                    ▼
                  </span>
                </summary>
                <p className="text-[11px] text-text-muted leading-relaxed pt-1.5">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        ) : (
          <div className="space-y-1.5 px-0.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-text-muted">
              Định dạng &amp; công cụ nhanh:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TOOL_LINKS.map((item) => (
                <Link
                  key={item.slug}
                  href={`/${item.slug}`}
                  className="hardware-btn rounded px-2.5 py-1 text-[11px] font-mono font-medium"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: Dropzone Bay + Queue Oscilloscope Panel (7 cols) */}
      <div className="lg:col-span-7 flex flex-col gap-4 min-h-0">
        {/* TOP BAY: Recessed Dropzone Panel */}
        <div className="hardware-panel relative rounded-lg p-3.5 sm:p-4 shrink-0">
          <CornerScrews inset="inset-2" />
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              if (!isBatchRunning) {
                fileInputRef.current?.click();
              }
            }}
            onKeyDown={(event) => {
              if ((event.key === "Enter" || event.key === " ") && !isBatchRunning) {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`hardware-recessed rounded-md px-5 py-6 sm:py-7 text-center cursor-pointer transition-all border-2 border-dashed ${
              isDragging
                ? "dropzone-drag-glow"
                : "border-primary/70 hover:border-primary"
            } ${isBatchRunning ? "opacity-60 pointer-events-none" : ""}`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".mp4,.mov,.mkv,.webm,.avi,video/mp4,video/quicktime,video/x-matroska,video/webm,video/x-msvideo"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Orange Waveform Frame SVG Icon */}
            <div className="w-14 h-12 mx-auto mb-2.5 flex items-center justify-center">
              <svg viewBox="0 0 64 48" className="w-full h-full" aria-hidden="true">
                <path
                  d="M12 6H6V12M52 6H58V12M12 42H6V36M52 42H58V36"
                  fill="none"
                  stroke="#EA580C"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <rect x="17" y="20" width="3" height="8" rx="1.5" fill="#EA580C" opacity="0.7" />
                <rect x="23" y="14" width="3" height="20" rx="1.5" fill="#EA580C" />
                <rect x="29" y="9" width="3" height="30" rx="1.5" fill="#EA580C" />
                <rect x="35" y="16" width="3" height="16" rx="1.5" fill="#EA580C" />
                <rect x="41" y="12" width="3" height="24" rx="1.5" fill="#EA580C" opacity="0.85" />
                <rect x="47" y="21" width="3" height="6" rx="1.5" fill="#EA580C" opacity="0.65" />
              </svg>
            </div>

            <p className="font-bold tracking-tight text-sm sm:text-base text-text-main uppercase">
              {isReadingFiles
                ? "Đang đọc thông tin video..."
                : "Thả video hoặc click để chọn..."}
            </p>
            <p className="text-xs font-mono text-text-muted mt-1 mb-3.5">
              MP4, MOV, MKV, WebM, AVI • Không giới hạn số lượng file
            </p>

            <span className="hardware-btn-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-xs font-bold uppercase tracking-wider">
              <Upload className="w-3.5 h-3.5" />
              Kéo thả video vào đây
            </span>
          </div>
        </div>

        {/* Inline Status Alerts (dark LED style) */}
        {uploadSuccessMsg && (
          <div
            role="status"
            aria-live="polite"
            className="shrink-0 hardware-screen rounded-md px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-screen-text"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-[#84CC16] shrink-0" />
              <span className="font-mono text-[11px] truncate">
                {uploadSuccessMsg}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setUploadSuccessMsg(null)}
              aria-label="Đóng thông báo"
              className="p-0.5 text-[#A8A29A] hover:text-screen-text shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="shrink-0 hardware-screen rounded-md px-3.5 py-2 flex items-center gap-2 text-xs text-screen-amber"
          >
            <AlertTriangle className="w-4 h-4 text-primary shrink-0" />
            <span className="font-mono text-[11px] truncate">{notice}</span>
          </div>
        )}

        {hasLargeFileOnMobile && (
          <div
            role="alert"
            className="shrink-0 hardware-screen rounded-md px-3.5 py-2 flex items-start gap-2 text-xs text-screen-text"
          >
            <AlertTriangle className="w-4 h-4 text-screen-amber shrink-0 mt-0.5" />
            <span className="text-[11px] leading-snug">
              <strong className="text-screen-amber font-mono">
                FILE &gt; 200 MB (MOBILE):
              </strong>{" "}
              Nên xử lý từng file hoặc dùng máy tính để tránh tràn RAM.
            </span>
          </div>
        )}

        {/* BOTTOM BAY: Queue Panel with VU Meter + Dark Oscilloscope Screen */}
        <div className="flex-1 min-h-[220px] hardware-panel relative rounded-lg p-3.5 sm:p-4 flex flex-col gap-3 overflow-hidden">
          <CornerScrews inset="inset-2" />

          {/* Header Bar */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wide text-text-main">
                [ Hàng đợi xử lý ]{" "}
                <span className="text-text-muted font-normal">
                  ({files.length} FILE)
                </span>
              </h2>
              <div className="hidden sm:block">
                <VuMeterBar level={vuLevel} segments={12} />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={files.length === 0 || isBatchRunning}
                onClick={() => void runBatchConversion()}
                className="hardware-btn rounded px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {isBatchRunning ? (
                  <Loader2 className="w-3.5 h-3.5 text-primary animate-spin shrink-0" />
                ) : (
                  <Layers className="w-3.5 h-3.5 text-text-muted shrink-0" />
                )}
                <span>
                  {isBatchRunning ? `${batchOverallPercent}%` : "Chuyển hàng loạt"}
                </span>
              </button>

              <button
                type="button"
                disabled={files.length === 0 || isBatchRunning}
                onClick={() => void handleDownloadZip()}
                className="hardware-btn rounded px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <FolderArchive className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>
                  Tải .ZIP{convertedCount > 0 ? ` (${convertedCount})` : ""}
                </span>
              </button>
            </div>
          </div>

          {/* Segmented LED Batch Progress */}
          {(isBatchRunning || batchProgressText) && (
            <div className="shrink-0 space-y-1 px-1">
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-text-muted">
                <span className="truncate">{batchProgressText}</span>
                <span className="text-primary font-semibold shrink-0">
                  {batchOverallPercent}%
                </span>
              </div>
              <LedProgressBar percent={batchOverallPercent} segments={28} heightClass="h-2" />
            </div>
          )}

          {/* Dark Oscilloscope Queue Screen */}
          <div className="flex-1 min-h-[130px] hardware-screen rounded-md overflow-hidden flex flex-col">
            {files.length === 0 ? (
              <OscilloscopePlaceholder
                title="Chưa có video nào trong hàng đợi"
                subtitle="Chọn 1 hoặc nhiều video phía trên để tách âm thanh đơn lẻ hoặc hàng loạt."
              />
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#2A2825] px-3 py-1">
                {files.map((item) => {
                  const isActive = item.id === activeFileId;
                  const statusInfo = batchStatuses[item.id];
                  const converted = batchOutputs[item.id];

                  return (
                    <div
                      key={item.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-8 h-8 rounded bg-[#252320] border border-[#383530] flex items-center justify-center shrink-0">
                          <Film
                            className={`w-4 h-4 ${
                              isActive ? "text-primary" : "text-[#A8A29A]"
                            }`}
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <p className="text-xs font-medium text-screen-text truncate">
                              {item.name}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 text-[10px] font-mono text-[#A8A29A]">
                            <span>{formatBytes(item.size)}</span>
                            <span>•</span>
                            <span>
                              {item.duration > 0
                                ? formatDuration(item.duration)
                                : "AUTO"}
                            </span>
                            {statusInfo?.status === "processing" && (
                              <span className="text-screen-amber">
                                • {statusInfo.percent ?? 0}%
                              </span>
                            )}
                            {statusInfo?.status === "done" && converted && (
                              <span className="text-[#84CC16]">
                                • DONE ({formatBytes(converted.outputSize)})
                              </span>
                            )}
                            {statusInfo?.status === "error" && (
                              <span className="text-primary">• ERROR</span>
                            )}
                          </div>
                          {statusInfo?.status === "processing" && (
                            <LedProgressBar
                              percent={statusInfo.percent ?? 0}
                              segments={18}
                              heightClass="h-1.5"
                            />
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {converted && (
                          <button
                            type="button"
                            onClick={() =>
                              triggerDownload(
                                converted.downloadUrl,
                                converted.filename
                              )
                            }
                            className="px-2 py-1 rounded bg-[#252320] border border-[#F59E0B]/50 text-screen-amber hover:bg-[#F59E0B]/15 font-mono text-[10px] transition flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            <span className="hidden sm:inline">Tải</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBatchRunning}
                          onClick={() => handleEditFile(item.id)}
                          className={`px-2.5 py-1 rounded text-[11px] font-medium transition disabled:opacity-50 ${
                            isActive
                              ? "hardware-btn-primary"
                              : "bg-[#2C2A26] border border-[#423E38] text-screen-text hover:border-primary"
                          }`}
                        >
                          Tinh chỉnh
                        </button>

                        <button
                          type="button"
                          disabled={isBatchRunning}
                          onClick={() => handleRemoveFile(item)}
                          aria-label={`Xóa ${item.name}`}
                          className="p-1.5 rounded text-[#A8A29A] hover:text-screen-text hover:bg-[#2C2A26] transition disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* System Telemetry Line */}
          <div className="shrink-0 text-center font-mono text-[10.5px] font-medium uppercase tracking-[0.05em] text-text-muted truncate">
            [ SYSTEM: WASM{" "}
            {isMtSupported ? "MULTI-THREAD" : "SINGLE-THREAD"} ONLINE //{" "}
            {files.length > 0 ? `${files.length} QUEUED` : "READY"} // OUTPUT:{" "}
            {settings.format === "wav"
              ? "WAV PCM"
              : `MP3 ${settings.bitrate.toUpperCase()}`}
            {settings.normalizeLufs ? " // -14 LUFS" : ""} ]
          </div>
        </div>
      </div>
    </section>
  );
}
