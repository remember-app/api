import type { MontageAdvanceSetting } from "../../types/montage.ts";
import type { Language } from "./user.ts";

export type MontageStage = "analysis" | "preparation" | "directing" | "editing";

export type MontageStatus = "queued" | "processing" | "done" | "failed";

export type MontageLevel = "low" | "medium" | "high";

export type MontageSettingsResponse = {
  targetSeconds: number;
  prompt: string | null;
  dimensions: { width: number; height: number };
  musicIds: string[];
  level?: MontageLevel;
};

export type MontageOrderResponse = MontageSettingsResponse & {
  includeItemIds: string[];
  requiredItemIds: string[];
  templateId: string | null;
  name: string | null;
  level: MontageLevel;
  advanceSettings: MontageAdvanceSetting | null;
};

export type MontageTemplateSettingsResponse = MontageSettingsResponse & {
  advanceSettings: MontageAdvanceSetting | null;
};

export type MontageChargeResponse = {
  quote: number;
  actual: number | null;
  status: "quoted" | "charged" | "cancelled";
};

export type MontagePreviewResponse = {
  problems: string[];
  quote: number;
};

export type MontageManifestResponse = {
  preparationConfig: MontageOrderResponse | null;
  directingInput: { mergedMontageData: Record<string, unknown> } | null;
  editingParams: { commands: unknown[] } | null;
};

export type MontageJournalDirectingResponse = {
  text: string;
  usedItemIds: string[];
};

export type MontageJournalPreparationResponse = {
  source: "template" | "defaults";
  provided: MontageAdvanceSetting | null;
  resolved: MontageAdvanceSetting;
};

export type MontageJournalResponse = {
  directing: MontageJournalDirectingResponse | null;
  preparation: MontageJournalPreparationResponse | null;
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
};
