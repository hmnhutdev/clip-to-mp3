"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileAudio,
  ImagePlus,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import {
  CornerScrews,
  LedDot,
  LedProgressBar,
} from "@/components/ui/HardwarePrimitives";
import { applyId3Tags, audioEngine } from "@/lib/ffmpeg";
import {
  formatBytes,
  formatDuration,
  sanitizeDownloadFilename,
  stripFileExtension,
} from "@/lib/format";
import { useStudioStore, type OutputFormat } from "@/store/useStudioStore";

interface ExportResult {
  format: OutputFormat;
  originalSize: number;
  outputSize: number;
  reductionPercent: number;
  downloadUrl: string;
  filename: string;
}

function triggerFileDownload(url: string, filename: string): void {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function Step3Export() {
  const {
    files,
    activeFileId,
    trimRange,
    settings,
    id3,
    updateId3,
    setStep,
  } = useStudioStore();

  const activeFile =
    files.find((item) => item.id === activeFileId) ?? files[0] ?? null;

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const activeDownloadUrlRef = useRef<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);

  const isWav = settings.format === "wav";

  useEffect(() => {
    if (activeFile && !id3.title) {
      updateId3({ title: stripFileExtension(activeFile.name) });
    }
  }, [activeFile, id3.title, updateId3]);

  useEffect(() => {
    return () => {
      if (activeDownloadUrlRef.current) {
        URL.revokeObjectURL(activeDownloadUrlRef.current);
        activeDownloadUrlRef.current = null;
      }
    };
  }, []);

  if (!activeFile) {
    return (
      <section className="max-w-3xl mx-auto hardware-panel relative rounded-lg p-8 text-center space-y-4">
        <CornerScrews inset="inset-2" />
        <p className="text-sm text-text-muted">
          Chưa có video nào được chọn để xuất âm thanh.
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

  const handleCoverChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    if (selected && selected.type.startsWith("image/")) {
      updateId3({ coverFile: selected });
    }
    event.target.value = "";
  };

  const handleClearCover = () => {
    updateId3({ coverFile: null, coverPreviewUrl: null });
  };

  const revokePreviousDownload = () => {
    if (activeDownloadUrlRef.current) {
      URL.revokeObjectURL(activeDownloadUrlRef.current);
      activeDownloadUrlRef.current = null;
    }
  };

  const handleExportAudio = async () => {
    if (isExporting) {
      return;
    }

    setIsExporting(true);
    setExportError(null);
    setProgress(0);
    setStatusLabel(
      audioEngine.isLoaded()
        ? "PREPARING VIDEO BUFFER..."
        : "LOADING FFMPEG WASM CORE..."
    );

    revokePreviousDownload();
    setExportResult(null);

    try {
      const effectiveEnd =
        trimRange.end > trimRange.start ? trimRange.end : activeFile.duration;

      const rawAudio = await audioEngine.convertVideoToAudio({
        file: activeFile.file,
        format: settings.format,
        trimStart: trimRange.start,
        trimEnd: effectiveEnd,
        duration: activeFile.duration,
        bitrate: settings.bitrate,
        fadeIn: settings.fadeIn,
        fadeOut: settings.fadeOut,
        gain: settings.gain,
        normalizeLufs: settings.normalizeLufs,
        noiseReduction: settings.noiseReduction,
        onProgress: (percent) => {
          setProgress(percent);
          if (percent < 100) {
            setStatusLabel(
              isWav
                ? "ENCODING WAV LOSSLESS..."
                : "ENCODING MP3 STREAM..."
            );
          }
        },
      });

      const finalTitle =
        id3.title.trim() || stripFileExtension(activeFile.name);

      let outputBlob: Blob;

      if (isWav) {
        const ownedBytes = new Uint8Array(rawAudio.byteLength);
        ownedBytes.set(rawAudio);
        outputBlob = new Blob([ownedBytes.buffer], { type: "audio/wav" });
      } else {
        setStatusLabel("WRITING ID3v2.3 TAGS...");
        outputBlob = await applyId3Tags(rawAudio, {
          title: finalTitle,
          artist: id3.artist,
          album: id3.album,
          coverFile: id3.coverFile,
        });
      }

      const downloadUrl = URL.createObjectURL(outputBlob);
      activeDownloadUrlRef.current = downloadUrl;

      const filename = sanitizeDownloadFilename(finalTitle, settings.format);
      const originalSize = activeFile.size;
      const outputSize = outputBlob.size;
      const reductionPercent =
        originalSize > 0
          ? Math.round(((originalSize - outputSize) / originalSize) * 100)
          : 0;

      setProgress(100);
      setStatusLabel("DONE");
      setExportResult({
        format: settings.format,
        originalSize,
        outputSize,
        reductionPercent,
        downloadUrl,
        filename,
      });

      triggerFileDownload(downloadUrl, filename);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Không thể xuất file âm thanh. Vui lòng thử lại.";
      setExportError(message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleProcessAnother = () => {
    revokePreviousDownload();
    setExportResult(null);
    setProgress(0);
    setStatusLabel("");
    setExportError(null);
    setStep(1);
  };

  const clipLength = Math.max(
    0,
    (trimRange.end > trimRange.start ? trimRange.end : activeFile.duration) -
      trimRange.start
  );

  return (
    <section className="max-w-3xl w-full mx-auto space-y-4">
      {/* Header Rack Bar */}
      <div className="hardware-panel relative rounded-lg px-4 py-3 flex items-center justify-between gap-3">
        <CornerScrews />
        <div className="px-1 min-w-0">
          <div className="flex items-center gap-2">
            <LedDot active tone="orange" size="xs" />
            <h2 className="font-mono text-xs sm:text-sm font-semibold uppercase tracking-wide text-text-main">
              {isWav
                ? "[ Xuất file WAV Lossless ]"
                : "[ Đóng gói ID3 & Xuất MP3 ]"}
            </h2>
          </div>
          <p className="font-mono text-[10.5px] text-text-muted mt-0.5 truncate">
            {isWav ? "WAV PCM 16-BIT" : `MP3 ${settings.bitrate.toUpperCase()}`}{" "}
            // GAIN {settings.gain}%
            {clipLength > 0 ? ` // ${formatDuration(clipLength)}` : ""}
            {settings.normalizeLufs ? " // -14 LUFS" : ""}
            {settings.noiseReduction !== "off"
              ? ` // DSP ${settings.noiseReduction.toUpperCase()}`
              : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setStep(2)}
          disabled={isExporting}
          className="hardware-btn text-xs font-medium px-3.5 py-2 rounded-md shrink-0 disabled:opacity-50"
        >
          Quay lại Studio
        </button>
      </div>

      {/* Main Export Module */}
      <div className="hardware-panel relative rounded-lg p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-3 gap-5">
        <CornerScrews inset="inset-2" />

        {/* Left: Cover Art or WAV badge */}
        {isWav ? (
          <div className="hardware-screen flex flex-col items-center justify-center rounded-md p-5 aspect-square text-center space-y-2">
            <div className="w-12 h-12 rounded-md bg-[#2A2825] text-screen-amber flex items-center justify-center">
              <FileAudio className="w-6 h-6" />
            </div>
            <p className="font-mono text-xs font-semibold text-screen-text">
              WAV LOSSLESS
            </p>
            <p className="text-[11px] text-[#A8A29A] leading-relaxed">
              PCM 16-bit không nén (không dùng ảnh bìa ID3).
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="hardware-recessed relative aspect-square rounded-md overflow-hidden border-2 border-dashed border-primary/60 hover:border-primary transition">
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverChange}
                disabled={isExporting}
                className="hidden"
              />

              {id3.coverPreviewUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={id3.coverPreviewUrl}
                    alt="Ảnh bìa MP3"
                    className="w-full h-full object-cover cursor-pointer"
                    onClick={() => {
                      if (!isExporting) {
                        coverInputRef.current?.click();
                      }
                    }}
                  />
                  {!isExporting && (
                    <button
                      type="button"
                      onClick={handleClearCover}
                      aria-label="Xóa ảnh bìa"
                      className="hardware-btn absolute top-2 right-2 p-1 rounded"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => coverInputRef.current?.click()}
                  className="w-full h-full flex flex-col items-center justify-center p-4 text-center cursor-pointer disabled:opacity-50"
                >
                  <ImagePlus className="w-7 h-7 text-primary mb-2" />
                  <span className="font-mono text-[11px] text-text-muted">
                    ẢNH BÌA 1:1
                    <br />
                    (JPG / PNG)
                  </span>
                </button>
              )}
            </div>
            {id3.coverFile && (
              <p className="font-mono text-[10px] text-text-muted truncate text-center">
                {id3.coverFile.name}
              </p>
            )}
          </div>
        )}

        {/* Right: Metadata Fields & Export CTA */}
        <div className="sm:col-span-2 flex flex-col justify-between gap-4 text-xs">
          <div className="space-y-3">
            <div>
              <label
                htmlFor="id3-title"
                className="font-mono text-[10px] uppercase tracking-wider text-text-muted block mb-1"
              >
                {isWav ? "Tên file xuất ra" : "Tên bài / Podcast (TIT2)"}
              </label>
              <input
                id="id3-title"
                type="text"
                disabled={isExporting}
                value={id3.title}
                onChange={(event) => updateId3({ title: event.target.value })}
                placeholder="Nhập tên file âm thanh..."
                className="hardware-screen w-full px-3 py-2.5 rounded-md text-screen-text placeholder:text-[#787268] focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
              />
            </div>

            {!isWav && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="id3-artist"
                    className="font-mono text-[10px] uppercase tracking-wider text-text-muted block mb-1"
                  >
                    Tác giả (TPE1)
                  </label>
                  <input
                    id="id3-artist"
                    type="text"
                    disabled={isExporting}
                    value={id3.artist}
                    onChange={(event) =>
                      updateId3({ artist: event.target.value })
                    }
                    placeholder="VD: ClipToMp3"
                    className="hardware-screen w-full px-3 py-2.5 rounded-md text-screen-text placeholder:text-[#787268] focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="id3-album"
                    className="font-mono text-[10px] uppercase tracking-wider text-text-muted block mb-1"
                  >
                    Album (TALB)
                  </label>
                  <input
                    id="id3-album"
                    type="text"
                    disabled={isExporting}
                    value={id3.album}
                    onChange={(event) => updateId3({ album: event.target.value })}
                    placeholder="VD: Season 1"
                    className="hardware-screen w-full px-3 py-2.5 rounded-md text-screen-text placeholder:text-[#787268] focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-60"
                  />
                </div>
              </div>
            )}
          </div>

          {isExporting && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-text-muted">{statusLabel}</span>
                <span className="font-semibold text-primary">{progress}%</span>
              </div>
              <LedProgressBar percent={progress} segments={28} heightClass="h-2.5" />
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleExportAudio()}
            disabled={isExporting}
            className="hardware-btn-primary w-full py-3 rounded-md font-bold uppercase tracking-wider text-xs sm:text-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang xử lý ({progress}%)...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>
                  {isWav ? "Xuất file WAV ngay" : "Xuất file MP3 ngay"}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {exportError && (
        <div
          role="alert"
          className="hardware-screen rounded-md p-4 flex items-start gap-3 text-xs"
        >
          <AlertCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-mono font-semibold text-screen-amber">
              EXPORT ERROR
            </p>
            <p className="text-screen-text leading-relaxed">{exportError}</p>
          </div>
        </div>
      )}

      {/* Result Banner */}
      {exportResult && (
        <div className="hardware-screen rounded-md p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-md bg-[#2A2825] text-[#84CC16] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-screen-text">
                Xuất file thành công!
              </p>
              <p className="font-mono text-[11px] text-[#A8A29A]">
                Video {formatBytes(exportResult.originalSize)} →{" "}
                {exportResult.format.toUpperCase()}{" "}
                {formatBytes(exportResult.outputSize)}{" "}
                {exportResult.reductionPercent > 0 ? (
                  <span className="text-screen-amber font-semibold">
                    (Giảm {exportResult.reductionPercent}%)
                  </span>
                ) : exportResult.format === "wav" ? (
                  <span className="text-screen-amber font-semibold">
                    (WAV Lossless)
                  </span>
                ) : null}
              </p>
              <p className="font-mono text-[10px] text-[#787268] truncate mt-0.5">
                {exportResult.filename}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                triggerFileDownload(
                  exportResult.downloadUrl,
                  exportResult.filename
                )
              }
              className="hardware-btn-primary flex-1 sm:flex-initial text-xs font-semibold px-3.5 py-2 rounded-md flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải lại {exportResult.format.toUpperCase()}</span>
            </button>

            <button
              type="button"
              onClick={handleProcessAnother}
              className="hardware-btn flex-1 sm:flex-initial text-xs font-medium px-3.5 py-2 rounded-md flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xử lý file khác</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
