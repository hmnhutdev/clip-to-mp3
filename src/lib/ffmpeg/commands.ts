import type {
  BitrateOption,
  NoiseReductionLevel,
  OutputFormat,
} from "@/store/useStudioStore";

export interface BuildFfmpegArgsParams {
  inputName?: string;
  outputName?: string;
  format?: OutputFormat;
  trimStart: number;
  trimEnd: number;
  duration: number;
  bitrate: BitrateOption;
  fadeIn: boolean;
  fadeOut: boolean;
  /** Volume percentage (50..200, where 100 = 1.0x original volume) */
  gain: number;
  /** Apply EBU R128 loudness normalization (-14 LUFS) */
  normalizeLufs?: boolean;
  /** Client-side FFmpeg DSP noise reduction */
  noiseReduction?: NoiseReductionLevel;
  /** Fade duration in seconds (defaults to 1.5s) */
  fadeDuration?: number;
}

const DEFAULT_FADE_DURATION_SECONDS = 1.5;

function formatSeconds(seconds: number): string {
  return Math.max(0, seconds).toFixed(3);
}

/**
 * Builds the FFmpeg CLI argument array for extracting and processing MP3 or WAV audio.
 *
 * Places `-ss` and `-to` before `-i` so seeking is fast in WebAssembly and
 * decoded audio timestamps start at 0s, ensuring `afade` filters align cleanly
 * with the trimmed clip boundaries.
 */
export function buildFfmpegArgs({
  inputName = "input",
  outputName,
  format = "mp3",
  trimStart,
  trimEnd,
  duration,
  bitrate,
  fadeIn,
  fadeOut,
  gain,
  normalizeLufs = false,
  noiseReduction = "off",
  fadeDuration = DEFAULT_FADE_DURATION_SECONDS,
}: BuildFfmpegArgsParams): string[] {
  const resolvedOutputName =
    outputName ?? (format === "wav" ? "output.wav" : "output.mp3");

  const safeDuration =
    Number.isFinite(duration) && duration > 0 ? duration : 0;

  let start = Number.isFinite(trimStart) && trimStart > 0 ? trimStart : 0;
  let end =
    Number.isFinite(trimEnd) && trimEnd > 0 ? trimEnd : safeDuration;

  if (safeDuration > 0 && end > safeDuration) {
    end = safeDuration;
  }

  if (end > 0 && start >= end) {
    start = 0;
  }

  const clipDuration =
    end > start ? end - start : Math.max(0, safeDuration - start);

  const args: string[] = [];

  if (start > 0) {
    args.push("-ss", formatSeconds(start));
  }

  if (end > start && (safeDuration === 0 || end < safeDuration)) {
    args.push("-to", formatSeconds(end));
  }

  args.push("-i", inputName);

  // Strip video streams completely
  args.push("-vn");

  const audioFilters: string[] = [];

  // 1. Noise reduction first so downstream gain/loudnorm doesn't amplify background hum
  if (noiseReduction === "light") {
    audioFilters.push("highpass=f=80", "afftdn=nf=-25");
  } else if (noiseReduction === "strong") {
    audioFilters.push("highpass=f=100", "lowpass=f=11000", "afftdn=nf=-18");
  }

  // 2. Manual Gain
  const safeGain = Number.isFinite(gain)
    ? Math.max(0, Math.min(400, gain))
    : 100;

  if (safeGain !== 100) {
    const volumeFactor = (safeGain / 100).toFixed(2);
    audioFilters.push(`volume=${volumeFactor}`);
  }

  // 3. -14 LUFS loudness normalization (Podcast / YouTube standard)
  if (normalizeLufs) {
    audioFilters.push("loudnorm=I=-14:TP=-1.5:LRA=11");
  }

  // 4. Fade In / Fade Out last so fades are preserved cleanly
  const requestedFade =
    Number.isFinite(fadeDuration) && fadeDuration > 0
      ? fadeDuration
      : DEFAULT_FADE_DURATION_SECONDS;

  const maxAllowedFade =
    clipDuration > 0 ? Math.min(requestedFade, clipDuration / 2) : requestedFade;

  if (fadeIn && maxAllowedFade > 0) {
    audioFilters.push(`afade=t=in:st=0:d=${formatSeconds(maxAllowedFade)}`);
  }

  if (fadeOut && clipDuration > 0 && maxAllowedFade > 0) {
    const fadeOutStart = Math.max(0, clipDuration - maxAllowedFade);
    audioFilters.push(
      `afade=t=out:st=${formatSeconds(fadeOutStart)}:d=${formatSeconds(maxAllowedFade)}`
    );
  }

  if (audioFilters.length > 0) {
    args.push("-af", audioFilters.join(","));
  }

  if (format === "wav") {
    args.push("-c:a", "pcm_s16le", resolvedOutputName);
  } else {
    args.push("-c:a", "libmp3lame", "-b:a", bitrate, resolvedOutputName);
  }

  return args;
}
