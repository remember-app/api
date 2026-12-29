import type {
  MediaId,
  MontageId,
  MontagePreferenceId,
  ProjectId,
  ProjectItemId,
  TemplateId,
  UserId,
} from "./id.ts";
import type { MediaDimension } from "./mediaItem.ts";
import type { Language } from "./user.ts";

export type MontageStatus = "queued" | "processing" | "done" | "failed";

export type MontageLevel = "low" | "medium" | "high";

export type MontageCharge = {
  estimate: number;
  maximum: number;
  actual: number | null;
  status: "quoted" | "charged" | "cancelled";
};

export type Montage = {
  id: MontageId;
  projectId: ProjectId;
  createdBy: UserId;
  status: MontageStatus;
  manifest: MontageManifest;
  journal: MontageJournal;
  charge: MontageCharge | null;
  createdAt: Date;
  error: string | null;
};

export type MontageStage = "analysis" | "material" | "storyboard" | "music" | "render";

export type MontageManifest = {
  preparationConfig: MontagePreparationStageConfig | null;
  directingInput: MontageDirectingStageInput | null;
  brief?: MontageBrief | null;
  editingParams: MontageEditingStageParams | null;
  musicParams?: MontageMusicStageParams | null;
};

export type MontageJournalPreparation = {
  source: "template" | "defaults";
  provided: MontageAdvanceSetting | null;
  resolved: MontageAdvanceSetting;
};

export type MontageStageTiming = {
  startedAt: string;
  finishedAt?: string | null;
};

export type MontageJournal = {
  directing: MontageJournalDirecting | null;
  preparation: MontageJournalPreparation | null;
  music?: MontageJournalMusic | null;
  timing?: Partial<Record<MontageStage, MontageStageTiming>>;
};

export type MontageJournalDirecting = {
  text: string;
  usedItemIds: ProjectItemId[];
};

export type MontageJournalMusic = {
  text: string;
  usedSongIds: MediaId[];
};

export type MontagePreparationStageConfig = Omit<MontageSetting, "preferences"> &
  MontageSource & {
    preferences: MontagePreferenceSelection[];
    templateId: TemplateId | null;
    name: string | null;
    level: MontageLevel;
    advanceSettings: MontageAdvanceSetting | null;
  };

export type MontageDirectingStageInput = {
  mergedMontageData: Record<string, unknown>;
};

export type MontageBrief = {
  story: string;
  moments: unknown[];
};

export type MontageEditingStageParams = {
  commands: unknown[];
};

export type MontageMusicStageParams = {
  cues: unknown[];
};

export type MontageSetting = {
  targetSeconds: number;
  prompt: string | null;
  preferences: MontagePreferenceId[];
  dimensions: MediaDimension;
  musicIds: MediaId[];
};

export type MontageAdvanceSetting = {
  frame: {
    background: "black" | "blur" | "color" | null; // what fills the empty frame
    color: string | null; // hex color for color fill
    blurPx: number | null; // blur radius for blur fill
    // "cover" (fill and crop) is disabled for now.
    // fit: "contain" | "cover" | null; // fit inside or fill by cropping
    fit: "contain" | null;
  } | null;
  photos: {
    motion: "none" | "zoom_in" | "zoom_out" | "auto" | null; // default; director wins
    zoomPct: number | null; // total zoom over a still shot, percent
    panPct: number | null; // horizontal pan over a still shot, percent
  } | null;
  cuts: {
    transitions: ("cut" | "dissolve" | "dip_black" | "flash")[] | null; // allowed transition kinds
    dissolveMs: number | null; // crossfade length
    maxTransitionMs: number | null; // longest overlap
    photos: {
      minDurationMs: number | null; // shortest still
      maxDurationMs: number | null; // longest still
    } | null;
    videos: {
      minDurationMs: number | null; // shortest piece
      maxDurationMs: number | null; // longest piece
    } | null;
    onePerDuplicateGroup: boolean | null; // at most one item per duplicate group
  } | null;
  speech: {
    protectPhrases: boolean | null; // keep cuts out of spoken words
    paddingMs: number | null; // silence kept around a phrase
    maxStretchMs: number | null; // max growth to finish a phrase
    avoidOverlap: boolean | null; // never overlap two speech shots
    minPhraseMs: number | null; // ignore phrases shorter than this
  } | null;
  music: {
    useSections: boolean | null; // pace shots by music sections
    fadeInMs: number | null; // music fade-in
    fadeOutMs: number | null; // music fade-out
    tailMs: number | null; // music after the last shot
    masterGain: number | null; // overall music level
    crossfadeMs: number | null; // crossfade between music cues
    trimSilence: boolean | null; // trim leading and trailing silence
  } | null;
  rhythm: {
    beatSync: boolean | null; // snap cuts to the beat
    toleranceMs: number | null; // how far a cut may move
  } | null;
  audio: {
    ducking: {
      threshold: number | null; // live level that ducks music
      ratio: number | null; // how hard music drops
      attackMs: number | null; // ducking reaction time
      releaseMs: number | null; // ducking recovery time
    } | null;
    loudness: {
      targetLufs: number | null; // final loudness target
      truePeakDb: number | null; // peak ceiling
      rangeLu: number | null; // allowed loudness range
    } | null;
    liveGain: number | null; // overall live sound level
    declickMs: number | null; // edge fade to avoid clicks
    normalizeClips: boolean | null; // even out clips before the mix
    musicToLiveMaxRatio: number | null; // max music level relative to live sound
  } | null;
  output: {
    fps: 24 | 25 | 30 | 50 | 60 | null; // output frame rate
    crf: number | null; // quality; lower is better
    preset: "veryfast" | "fast" | "medium" | "slow" | null; // encoder speed
    audioBitrateKbps: number | null; // output audio bitrate
  } | null;
};

export type MontageSource = {
  includeItemIds: ProjectItemId[];
  requiredItemIds: ProjectItemId[];
};

export type MontagePreferenceGroup = {
  id: string;
  about: Record<Language, { name: string; description: string | null; question: string }>;
  multiple: boolean;
  position: number;
};

export type MontagePreference = {
  id: MontagePreferenceId;
  groupId: string;
  about: Record<Language, { name: string; description: string | null }>;
  prompt: string;
  path: string | null;
  value: unknown;
  position: number;
};

export type MontagePreferenceSelection = {
  id: MontagePreferenceId;
  groupId: string;
  prompt: string;
};

export type MontageTemplateSettings = Omit<MontageSetting, "dimensions" | "preferences"> & {
  dimensions: MediaDimension | null;
  preferences: MontagePreferenceId[];
  advanceSettings: MontageAdvanceSetting | null;
};

export type MontageTemplate = {
  id: TemplateId;
  settings: MontageTemplateSettings;
  coverId: MediaId | null;
  about: Record<
    Language,
    {
      name: string;
      description: string;
    }
  >;
  referenceMediaId: MediaId | null;
  maxSeconds: number;
};
