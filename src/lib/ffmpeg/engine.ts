import type { FFmpeg } from "@ffmpeg/ffmpeg";
import type {
  BitrateOption,
  NoiseReductionLevel,
  OutputFormat,
} from "@/store/useStudioStore";
import { buildFfmpegArgs } from "./commands";

export type EngineCoreMode = "mt" | "st" | null;

export interface ConvertVideoToAudioOptions {
  file: File;
  format?: OutputFormat;
  trimStart: number;
  trimEnd: number;
  duration: number;
  bitrate: BitrateOption;
  fadeIn: boolean;
  fadeOut: boolean;
  /** Volume percentage (50..200, where 100 = 1.0x original volume) */
  gain: number;
  normalizeLufs?: boolean;
  noiseReduction?: NoiseReductionLevel;
  onProgress?: (percent: number) => void;
}

export type ConvertVideoToMp3Options = ConvertVideoToAudioOptions;

const FFMPEG_CORE_VERSION = "0.12.10";

/**
 * Use UMD builds because Next.js Webpack bundles @ffmpeg/ffmpeg's worker
 * as a classic worker (which loads `coreURL` via `importScripts`).
 */
const CORE_MT_BASE_URLS = [
  `https://unpkg.com/@ffmpeg/core-mt@${FFMPEG_CORE_VERSION}/dist/umd`,
  `https://cdn.jsdelivr.net/npm/@ffmpeg/core-mt@${FFMPEG_CORE_VERSION}/dist/umd`,
];

const CORE_ST_BASE_URLS = [
  `https://unpkg.com/@ffmpeg/core@${FFMPEG_CORE_VERSION}/dist/umd`,
  `https://cdn.jsdelivr.net/npm/@ffmpeg/core@${FFMPEG_CORE_VERSION}/dist/umd`,
];

function extractSafeExtension(filename: string): string {
  const match = filename.toLowerCase().match(/\.([a-z0-9]{1,8})$/);
  return match ? `.${match[1]}` : ".mp4";
}

function revokeBlobUrls(urls: string[]): void {
  if (typeof URL === "undefined") {
    return;
  }
  for (const url of urls) {
    if (url.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}

function formatFfmpegFailure(exitCode: number, recentLogs: string[]): string {
  const joined = recentLogs.join("\n").toLowerCase();

  if (
    joined.includes("does not contain any stream") ||
    joined.includes("matches no streams")
  ) {
    return "Video này không có luồng âm thanh (audio track) để tách âm thanh.";
  }

  if (
    joined.includes("invalid data found when processing input") ||
    joined.includes("moov atom not found")
  ) {
    return "File video bị lỗi cấu trúc hoặc chưa tải hoàn chỉnh nên không thể giải mã.";
  }

  return `FFmpeg xử lý âm thanh thất bại (mã lỗi ${exitCode}). Vui lòng thử lại với file video khác.`;
}

export class AudioEngine {
  private static instance: AudioEngine | null = null;

  private ffmpeg: FFmpeg | null = null;
  private loadPromise: Promise<void> | null = null;
  private coreMode: EngineCoreMode = null;
  private coreBlobUrls: string[] = [];
  private isProcessing = false;
  private jobCounter = 0;

  private constructor() {}

  public static getInstance(): AudioEngine {
    if (!AudioEngine.instance) {
      AudioEngine.instance = new AudioEngine();
    }
    return AudioEngine.instance;
  }

  public isLoaded(): boolean {
    return Boolean(this.ffmpeg?.loaded);
  }

  public getCoreMode(): EngineCoreMode {
    return this.coreMode;
  }

  public supportsMultiThread(): boolean {
    return (
      typeof window !== "undefined" &&
      typeof SharedArrayBuffer !== "undefined" &&
      window.crossOriginIsolated
    );
  }

  public async load(): Promise<void> {
    if (typeof window === "undefined") {
      throw new Error(
        "AudioEngine chỉ hỗ trợ chạy trên trình duyệt (client-side)."
      );
    }

    if (this.ffmpeg?.loaded) {
      return;
    }

    if (!this.loadPromise) {
      this.loadPromise = this.performLoad().catch((error) => {
        this.loadPromise = null;
        throw error;
      });
    }

    await this.loadPromise;
  }

  private async performLoad(): Promise<void> {
    const canUseMultiThread =
      typeof SharedArrayBuffer !== "undefined" && window.crossOriginIsolated;

    if (canUseMultiThread) {
      for (const baseUrl of CORE_MT_BASE_URLS) {
        try {
          await this.loadCore(true, baseUrl);
          return;
        } catch (mtError) {
          console.warn(
            `[AudioEngine] Không thể tải @ffmpeg/core-mt từ ${baseUrl}:`,
            mtError
          );
        }
      }
      console.warn(
        "[AudioEngine] Chuyển sang chế độ đơn luồng (@ffmpeg/core)..."
      );
    }

    let lastError: unknown = null;
    for (const baseUrl of CORE_ST_BASE_URLS) {
      try {
        await this.loadCore(false, baseUrl);
        return;
      } catch (stError) {
        lastError = stError;
        console.warn(
          `[AudioEngine] Không thể tải @ffmpeg/core từ ${baseUrl}:`,
          stError
        );
      }
    }

    throw (
      lastError ??
      new Error(
        "Không thể tải lõi FFmpeg WebAssembly từ CDN. Vui lòng kiểm tra kết nối mạng."
      )
    );
  }

  private async loadCore(multiThread: boolean, baseUrl: string): Promise<void> {
    const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
      import("@ffmpeg/ffmpeg"),
      import("@ffmpeg/util"),
    ]);

    const ffmpeg = new FFmpeg();
    const allocatedUrls: string[] = [];

    try {
      const [coreURL, wasmURL] = await Promise.all([
        toBlobURL(`${baseUrl}/ffmpeg-core.js`, "text/javascript"),
        toBlobURL(`${baseUrl}/ffmpeg-core.wasm`, "application/wasm"),
      ]);
      allocatedUrls.push(coreURL, wasmURL);

      if (multiThread) {
        const workerURL = await toBlobURL(
          `${baseUrl}/ffmpeg-core.worker.js`,
          "text/javascript"
        );
        allocatedUrls.push(workerURL);
        await ffmpeg.load({ coreURL, wasmURL, workerURL });
      } else {
        await ffmpeg.load({ coreURL, wasmURL });
      }

      revokeBlobUrls(this.coreBlobUrls);
      this.coreBlobUrls = allocatedUrls;
      this.ffmpeg = ffmpeg;
      this.coreMode = multiThread ? "mt" : "st";
    } catch (error) {
      revokeBlobUrls(allocatedUrls);
      try {
        ffmpeg.terminate();
      } catch {
        // Ignore terminate errors on failed init
      }
      throw error;
    }
  }

  public async convertVideoToAudio(
    options: ConvertVideoToAudioOptions
  ): Promise<Uint8Array> {
    if (this.isProcessing) {
      throw new Error(
        "AudioEngine đang xử lý một tác vụ khác. Vui lòng chờ hoàn tất trước khi chuyển đổi file mới."
      );
    }

    this.isProcessing = true;

    try {
      await this.load();

      if (!this.ffmpeg) {
        throw new Error("Không thể khởi tạo FFmpeg WebAssembly.");
      }

      const ffmpeg = this.ffmpeg;
      const { fetchFile } = await import("@ffmpeg/util");

      const format: OutputFormat = options.format ?? "mp3";
      const jobId = `clip_${Date.now()}_${++this.jobCounter}`;
      const inputExt = extractSafeExtension(options.file.name);
      const inputName = `${jobId}_input${inputExt}`;
      const outputName = `${jobId}_output.${format}`;

      const safeDuration =
        Number.isFinite(options.duration) && options.duration > 0
          ? options.duration
          : 0;
      const safeStart =
        Number.isFinite(options.trimStart) && options.trimStart > 0
          ? options.trimStart
          : 0;
      const safeEnd =
        Number.isFinite(options.trimEnd) && options.trimEnd > safeStart
          ? options.trimEnd
          : safeDuration;
      const expectedDuration =
        safeEnd > safeStart ? safeEnd - safeStart : safeDuration;

      let lastReportedPercent = 0;
      const recentLogs: string[] = [];

      const handleLog = ({ message }: { message: string }) => {
        if (message) {
          recentLogs.push(message);
          if (recentLogs.length > 30) {
            recentLogs.shift();
          }
        }
      };

      const handleProgress = ({
        progress,
        time,
      }: {
        progress: number;
        time: number;
      }) => {
        if (!options.onProgress) {
          return;
        }

        let ratio = 0;
        if (expectedDuration > 0 && Number.isFinite(time) && time > 0) {
          ratio = time / (expectedDuration * 1_000_000);
        } else if (Number.isFinite(progress) && progress >= 0) {
          ratio = progress;
        }

        const clampedPercent = Math.min(
          99,
          Math.max(0, Math.round(ratio * 100))
        );

        if (clampedPercent >= lastReportedPercent) {
          lastReportedPercent = clampedPercent;
          options.onProgress(clampedPercent);
        }
      };

      ffmpeg.on("log", handleLog);
      ffmpeg.on("progress", handleProgress);

      let inputWritten = false;

      try {
        options.onProgress?.(0);

        const inputData = await fetchFile(options.file);
        await ffmpeg.writeFile(inputName, inputData);
        inputWritten = true;

        const args = buildFfmpegArgs({
          inputName,
          outputName,
          format,
          trimStart: options.trimStart,
          trimEnd: options.trimEnd,
          duration: options.duration,
          bitrate: options.bitrate,
          fadeIn: options.fadeIn,
          fadeOut: options.fadeOut,
          gain: options.gain,
          normalizeLufs: options.normalizeLufs,
          noiseReduction: options.noiseReduction,
        });

        const exitCode = await ffmpeg.exec(args);
        if (exitCode !== 0) {
          throw new Error(formatFfmpegFailure(exitCode, recentLogs));
        }

        const outputData = await ffmpeg.readFile(outputName);
        if (typeof outputData === "string") {
          throw new Error("Dữ liệu âm thanh đầu ra không đúng định dạng nhị phân.");
        }

        const audioBytes = new Uint8Array(outputData.byteLength);
        audioBytes.set(outputData);

        options.onProgress?.(100);
        return audioBytes;
      } finally {
        ffmpeg.off("log", handleLog);
        ffmpeg.off("progress", handleProgress);

        // Mandatory RAM cleanup inside WASM virtual filesystem
        if (inputWritten) {
          try {
            await ffmpeg.deleteFile(inputName);
          } catch {
            // Ignore if input file was already removed
          }
        }

        try {
          await ffmpeg.deleteFile(outputName);
        } catch {
          // Ignore if output file was not created due to earlier error
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }

  public async convertVideoToMp3(
    options: ConvertVideoToMp3Options
  ): Promise<Uint8Array> {
    return this.convertVideoToAudio({ ...options, format: options.format ?? "mp3" });
  }

  public terminate(): void {
    if (this.ffmpeg) {
      try {
        this.ffmpeg.terminate();
      } catch {
        // Ignore terminate errors
      }
      this.ffmpeg = null;
    }

    revokeBlobUrls(this.coreBlobUrls);
    this.coreBlobUrls = [];
    this.loadPromise = null;
    this.coreMode = null;
    this.isProcessing = false;
  }
}

export const audioEngine = AudioEngine.getInstance();
