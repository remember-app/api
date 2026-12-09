import { sql } from "../../integrations/db/index.ts";
import type { MontagePreferenceId } from "../../types/id.ts";
import type {
  MontagePreference,
  MontagePreferenceGroup,
  MontagePreferenceSelection,
} from "../../types/montage.ts";
import type { AdvanceChange } from "./advance.ts";
import { advancePathExists } from "./advance.ts";

export type MontagePreferenceCatalog = {
  groups: MontagePreferenceGroup[];
  preferences: MontagePreference[];
};

export type ResolvedPreferences = {
  problems: string[];
  selections: MontagePreferenceSelection[];
  changes: AdvanceChange[];
};

export async function listPreferences(): Promise<MontagePreferenceCatalog> {
  const groups = await sql<MontagePreferenceGroup[]>`
    select id, about, multiple, position
    from montage_preference_groups
    order by position, id
  `;
  const preferences = await sql<MontagePreference[]>`
    select
      p.id,
      p.group_id as "groupId",
      p.about,
      p.prompt,
      p.path,
      p.value,
      p.position
    from montage_preferences p
    join montage_preference_groups g on g.id = p.group_id
    order by g.position, g.id, p.position, p.id
  `;
  return { groups, preferences };
}

export async function resolvePreferences(
  ids: readonly MontagePreferenceId[],
): Promise<ResolvedPreferences> {
  const problems: string[] = [];
  if (new Set(ids).size !== ids.length) problems.push("preferences contains duplicates");
  const catalog = await listPreferences();
  const chosen = new Set(ids);
  const picked = catalog.preferences.filter((preference) => chosen.has(preference.id));
  const found = new Set(picked.map((preference) => preference.id));
  for (const id of ids) {
    if (!found.has(id)) problems.push(`preference ${id} does not exist`);
  }
  const perGroup = new Map<string, number>();
  for (const preference of picked) {
    perGroup.set(preference.groupId, (perGroup.get(preference.groupId) ?? 0) + 1);
  }
  for (const group of catalog.groups) {
    if (!group.multiple && (perGroup.get(group.id) ?? 0) > 1) {
      problems.push(`preference group ${group.id} allows a single choice`);
    }
  }
  const changes: AdvanceChange[] = [];
  for (const preference of picked) {
    if (preference.path === null) continue;
    if (!advancePathExists(preference.path)) {
      problems.push(`preference ${preference.id} points at unknown setting ${preference.path}`);
      continue;
    }
    changes.push({ path: preference.path, value: preference.value });
  }
  return {
    problems,
    selections: picked.map((preference) => ({
      id: preference.id,
      groupId: preference.groupId,
      prompt: preference.prompt,
    })),
    changes,
  };
}
