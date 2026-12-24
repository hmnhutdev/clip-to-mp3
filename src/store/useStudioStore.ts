"use client";

import { create } from "zustand";

export type StudioStep = 1 | 2 | 3;

export type OutputFormat = "mp3" | "wav";

export type BitrateOption = "128k" | "192k" | "320k";

export type NoiseReductionLevel = "off" | "light" | "strong";

export interface StudioFile {
  id: string;
  file: File;
  name: string;
  size: number;
  duration: number;
  objectUrl: string;
}

export interface TrimRange {
  start: number;
  end: number;
}

export interface AudioSettings {
  format: OutputFormat;
  bitrate: BitrateOption;
  fadeIn: boolean;
  fadeOut: boolean;
  /** Volume percentage from 50 to 200 (100 = original volume) */
  gain: number;
  /** Broadcast / Podcast loudness normalization (-14 LUFS) */
  normalizeLufs: boolean;
  /** Client-side FFmpeg DSP noise reduction */
  noiseReduction: NoiseReductionLevel;
}

export interface Id3State {
  title: string;
  artist: string;
  album: string;
  coverFile: File | null;
  coverPreviewUrl: string | null;
}

export type AddFileInput = StudioFile | File;

export interface StudioState {
  currentStep: StudioStep;
  files: StudioFile[];
  activeFileId: string | null;
  trimRange: TrimRange;
  settings: AudioSettings;
  id3: Id3State;

  addFiles: (incoming: AddFileInput[]) => void;
  removeFile: (id: string) => void;
  setActiveFile: (id: string | null) => void;
  updateFileDuration: (id: string, duration: number) => void;
  setStep: (step: StudioStep) => void;
  updateTrimRange: (range: Partial<TrimRange>) => void;
  updateSettings: (settings: Partial<AudioSettings>) => void;
  updateId3: (id3: Partial<Id3State>) => void;
  resetAll: () => void;
}

const DEFAULT_SETTINGS: AudioSettings = {
  format: "mp3",
  bitrate: "192k",
  fadeIn: false,
  fadeOut: false,
  gain: 100,
  normalizeLufs: false,
  noiseReduction: "off",
};

const DEFAULT_ID3: Id3State = {
  title: "",
  artist: "",
  album: "",
  coverFile: null,
  coverPreviewUrl: null,
};

const DEFAULT_TRIM_RANGE: TrimRange = {
  start: 0,
  end: 0,
};

function generateFileId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `file_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function stripFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf(".");
  if (lastDot <= 0) {
    return filename;
  }
  return filename.slice(0, lastDot);
}

function safeRevokeObjectUrl(url: string | null | undefined): void {
  if (typeof URL !== "undefined" && url && url.startsWith("blob:")) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore revoke errors on invalid or already-revoked URLs
    }
  }
}

function normalizeFileInput(input: AddFileInput): StudioFile {
  if (typeof File !== "undefined" && input instanceof File) {
    return {
      id: generateFileId(),
      file: input,
      name: input.name,
      size: input.size,
      duration: 0,
      objectUrl: URL.createObjectURL(input),
    };
  }

  const studioFile = input as StudioFile;
  return {
    id: studioFile.id || generateFileId(),
    file: studioFile.file,
    name: studioFile.name || studioFile.file.name,
    size: Number.isFinite(studioFile.size) ? studioFile.size : studioFile.file.size,
    duration: Number.isFinite(studioFile.duration)
      ? Math.max(0, studioFile.duration)
      : 0,
    objectUrl: studioFile.objectUrl || URL.createObjectURL(studioFile.file),
  };
}

export const useStudioStore = create<StudioState>((set) => ({
  currentStep: 1,
  files: [],
  activeFileId: null,
  trimRange: { ...DEFAULT_TRIM_RANGE },
  settings: { ...DEFAULT_SETTINGS },
  id3: { ...DEFAULT_ID3 },

  addFiles: (incoming) =>
    set((state) => {
      if (!incoming.length) {
        return state;
      }

      const normalized = incoming.map(normalizeFileInput);
      const nextFiles = [...state.files, ...normalized];

      if (!state.activeFileId && normalized.length > 0) {
        const firstFile = normalized[0];
        return {
          files: nextFiles,
          activeFileId: firstFile.id,
          trimRange: {
            start: 0,
            end: firstFile.duration,
          },
          id3: {
            ...state.id3,
            title: state.id3.title || stripFileExtension(firstFile.name),
          },
        };
      }

      return { files: nextFiles };
    }),

  removeFile: (id) =>
    set((state) => {
      const target = state.files.find((item) => item.id === id);
      if (!target) {
        return state;
      }

      safeRevokeObjectUrl(target.objectUrl);

      const remaining = state.files.filter((item) => item.id !== id);
      const wasActive = state.activeFileId === id;

      if (!wasActive) {
        return { files: remaining };
      }

      const nextActive = remaining[0] ?? null;

      return {
        files: remaining,
        activeFileId: nextActive ? nextActive.id : null,
        currentStep: nextActive ? state.currentStep : 1,
        trimRange: nextActive
          ? { start: 0, end: nextActive.duration }
          : { ...DEFAULT_TRIM_RANGE },
        id3: {
          ...state.id3,
          title: nextActive ? stripFileExtension(nextActive.name) : "",
        },
      };
    }),

  setActiveFile: (id) =>
    set((state) => {
      if (id === null) {
        return {
          activeFileId: null,
          trimRange: { ...DEFAULT_TRIM_RANGE },
        };
      }

      const target = state.files.find((item) => item.id === id);
      if (!target) {
        return state;
      }

      return {
        activeFileId: target.id,
        trimRange: {
          start: 0,
          end: target.duration,
        },
        id3: {
          ...state.id3,
          title: stripFileExtension(target.name),
        },
      };
    }),

  updateFileDuration: (id, duration) =>
    set((state) => {
      if (!Number.isFinite(duration) || duration <= 0) {
        return state;
      }

      const files = state.files.map((item) =>
        item.id === id ? { ...item, duration } : item
      );

      if (state.activeFileId === id && state.trimRange.end <= 0) {
        return {
          files,
          trimRange: {
            start: state.trimRange.start,
            end: duration,
          },
        };
      }

      return { files };
    }),

  setStep: (step) => set({ currentStep: step }),

  updateTrimRange: (range) =>
    set((state) => {
      const start = Math.max(
        0,
        range.start !== undefined && Number.isFinite(range.start)
          ? range.start
          : state.trimRange.start
      );
      const rawEnd =
        range.end !== undefined && Number.isFinite(range.end)
          ? range.end
          : state.trimRange.end;
      const end = Math.max(start, rawEnd);

      return {
        trimRange: { start, end },
      };
    }),

  updateSettings: (partial) =>
    set((state) => {
      const nextGain =
        partial.gain !== undefined && Number.isFinite(partial.gain)
          ? Math.max(50, Math.min(200, partial.gain))
          : state.settings.gain;

      return {
        settings: {
          ...state.settings,
          ...partial,
          gain: nextGain,
        },
      };
    }),

  updateId3: (partial) =>
    set((state) => {
      let nextCoverPreviewUrl = state.id3.coverPreviewUrl;

      if (partial.coverPreviewUrl !== undefined) {
        if (
          state.id3.coverPreviewUrl &&
          state.id3.coverPreviewUrl !== partial.coverPreviewUrl
        ) {
          safeRevokeObjectUrl(state.id3.coverPreviewUrl);
        }
        nextCoverPreviewUrl = partial.coverPreviewUrl;
      } else if (partial.coverFile !== undefined) {
        safeRevokeObjectUrl(state.id3.coverPreviewUrl);
        nextCoverPreviewUrl = partial.coverFile
          ? URL.createObjectURL(partial.coverFile)
          : null;
      }

      return {
        id3: {
          ...state.id3,
          ...partial,
          coverPreviewUrl: nextCoverPreviewUrl,
        },
      };
    }),

  resetAll: () =>
    set((state) => {
      for (const item of state.files) {
        safeRevokeObjectUrl(item.objectUrl);
      }
      safeRevokeObjectUrl(state.id3.coverPreviewUrl);

      return {
        currentStep: 1,
        files: [],
        activeFileId: null,
        trimRange: { ...DEFAULT_TRIM_RANGE },
        settings: { ...DEFAULT_SETTINGS },
        id3: { ...DEFAULT_ID3 },
      };
    }),
}));
