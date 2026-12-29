import type { MontageAdvanceSetting } from "../../types/montage.ts";
import type { Language } from "./user.ts";

export type MontageStage = "analysis" | "material" | "storyboard" | "music" | "render";

export type MontageStatus = "queued" | "processing" | "done" | "failed";

export type MontageLevel = "low" | "medium" | "high";

export type MontageSettingsResponse = {
  targetSeconds: number;
  prompt: string | null;
  preferences: string[];
  dimensions: { width: number; height: number };
  musicIds: string[];
  level?: MontageLevel;
};

export type MontageOrderResponse = Omit<MontageSettingsResponse, "preferences"> & {
  preferences: MontagePreferenceSelectionResponse[];
  includeItemIds: string[];
  requiredItemIds: string[];
  templateId: string | null;
  name: string | null;
  level: MontageLevel;
  advanceSettings: MontageAdvanceSetting | null;
};

export type MontageTemplateSettingsResponse = Omit<
  MontageSettingsResponse,
  "dimensions" | "preferences"
> & {
  dimensions: { width: number; height: number } | null;
  preferences: string[];
  advanceSettings: MontageAdvanceSetting | null;
};

export type MontagePreferenceSelectionResponse = {
  id: string;
  groupId: string;
  prompt: string;
};

export type MontagePreferenceGroupResponse = {
  id: string;
  about: Record<Language, { name: string; description: string | null; question: string }>;
  multiple: boolean;
  position: number;
};

export type MontagePreferenceResponse = {
  id: string;
  groupId: string;
  about: Record<Language, { name: string; description: string | null }>;
  prompt: string;
  path: string | null;
  value: unknown;
  position: number;
};

export type MontagePreferencesResponse = {
  groups: MontagePreferenceGroupResponse[];
  preferences: MontagePreferenceResponse[];
};

export type MontageChargeResponse = {
  estimate: number;
  maximum: number;
  actual: number | null;
  status: "quoted" | "charged" | "cancelled";
};

export type MontagePreviewResponse = {
  problems: string[];
  estimate: number;
  maximum: number;
  maxSeconds: number;
  maxFiles: number;
  generationQuote: number;
};

export type MontageManifestResponse = {
  preparationConfig: MontageOrderResponse | null;
  directingInput: { mergedMontageData: Record<string, unknown> } | null;
  brief?: { story: string; moments: unknown[] } | null;
  editingParams: { commands: unknown[] } | null;
  musicParams?: { cues: unknown[] } | null;
};

export type MontageJournalDirectingResponse = {
  text: string;
  usedItemIds: string[];
};

export type MontageJournalMusicResponse = {
  text: string;
  usedSongIds: string[];
};

export type MontageJournalPreparationResponse = {
  source: "template" | "defaults";
  provided: MontageAdvanceSetting | null;
  resolved: MontageAdvanceSetting;
};

export type MontageStageTimingResponse = {
  startedAt: string;
  finishedAt?: string | null;
};

export type MontageJournalResponse = {
  directing: MontageJournalDirectingResponse | null;
  preparation: MontageJournalPreparationResponse | null;
  music?: MontageJournalMusicResponse | null;
  timing?: Partial<Record<MontageStage, MontageStageTimingResponse>>;
};

export type MontageResponse = {
  id: string;
  projectId: string;
  createdBy: string;
  status: MontageStatus;
  manifest: MontageManifestResponse;
  journal: MontageJournalResponse;
  charge: MontageChargeResponse | null;
  createdAt: string;
  error: string | null;
};

export type MontageCreateRequest = {
  templateId?: string | null;
  payFrom: "project" | "user";
  config: MontageSettingsResponse & {
    name?: string | null;
    includeItemIds: string[];
    requiredItemIds?: string[];
  };
};

export type MontageTemplateResponse = {
  id: string;
  about: Record<
    Language,
    {
      name: string;
      description: string;
    }
  >;
  settings: MontageTemplateSettingsResponse;
  coverId: string | null;
  coverUrl: string | null;
  referenceMediaId: string | null;
  maxSeconds: number;
};
