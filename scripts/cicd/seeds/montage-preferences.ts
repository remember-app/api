import { sql } from "../../../src/integrations/db/index.ts";

type About = Record<"ru" | "en", { name: string; description: string | null }>;

type Group = {
  id: string;
  about: About;
  multiple: boolean;
  position: number;
};

type Preference = {
  id: string;
  groupId: string;
  about: About;
  prompt: string;
  path: string | null;
  value: unknown;
  position: number;
};

const about = (ru: string, en: string): About => ({
  ru: { name: ru, description: null },
  en: { name: en, description: null },
});

export const PREFERENCE_IDS = {
  paceSlow: "cccccccc-cccc-4ccc-8ccc-cccccccccc01",
  paceCalm: "cccccccc-cccc-4ccc-8ccc-cccccccccc02",
  paceMedium: "cccccccc-cccc-4ccc-8ccc-cccccccccc03",
  paceFast: "cccccccc-cccc-4ccc-8ccc-cccccccccc04",
  paceVeryFast: "cccccccc-cccc-4ccc-8ccc-cccccccccc05",
  motionStill: "cccccccc-cccc-4ccc-8ccc-cccccccccc06",
  motionSoft: "cccccccc-cccc-4ccc-8ccc-cccccccccc07",
  motionDynamic: "cccccccc-cccc-4ccc-8ccc-cccccccccc08",
  motionOut: "cccccccc-cccc-4ccc-8ccc-cccccccccc09",
  cutsOnly: "cccccccc-cccc-4ccc-8ccc-cccccccccc10",
  dissolves: "cccccccc-cccc-4ccc-8ccc-cccccccccc11",
  flashes: "cccccccc-cccc-4ccc-8ccc-cccccccccc12",
  mixed: "cccccccc-cccc-4ccc-8ccc-cccccccccc13",
  voicesFirst: "cccccccc-cccc-4ccc-8ccc-cccccccccc14",
  musicFirst: "cccccccc-cccc-4ccc-8ccc-cccccccccc15",
  chronological: "cccccccc-cccc-4ccc-8ccc-cccccccccc16",
  highlights: "cccccccc-cccc-4ccc-8ccc-cccccccccc17",
  storyArc: "cccccccc-cccc-4ccc-8ccc-cccccccccc18",
  noRepeats: "cccccccc-cccc-4ccc-8ccc-cccccccccc19",
  repeatsAllowed: "cccccccc-cccc-4ccc-8ccc-cccccccccc20",
} as const;

const GROUPS: Group[] = [
  { id: "pace", about: about("Темп", "Pace"), multiple: false, position: 1 },
  { id: "motion", about: about("Движение", "Camera motion"), multiple: false, position: 2 },
  { id: "transitions", about: about("Склейки", "Transitions"), multiple: false, position: 3 },
  { id: "speech", about: about("Живой звук", "Live sound"), multiple: false, position: 4 },
  { id: "story", about: about("Сюжет", "Story"), multiple: false, position: 5 },
  { id: "duplicates", about: about("Повторы", "Repeats"), multiple: false, position: 6 },
];

const PREFERENCES: Preference[] = [
  {
    id: PREFERENCE_IDS.paceSlow,
    groupId: "pace",
    about: about("Не спешить", "Slow"),
    prompt: "Не спешить: кадры по 3–6 секунд, дать каждому моменту подышать.",
    path: null,
    value: null,
    position: 1,
  },
  {
    id: PREFERENCE_IDS.paceCalm,
    groupId: "pace",
    about: about("Спокойно", "Calm"),
    prompt: "Спокойный темп: кадры по 3–5 секунд, мягко и без суеты.",
    path: null,
    value: null,
    position: 2,
  },
  {
    id: PREFERENCE_IDS.paceMedium,
    groupId: "pace",
    about: about("Средне", "Medium"),
    prompt: "Средний темп: кадры по 1–2,5 секунды, держать внимание.",
    path: null,
    value: null,
    position: 3,
  },
  {
    id: PREFERENCE_IDS.paceFast,
    groupId: "pace",
    about: about("Быстро", "Fast"),
    prompt: "Быстрый темп: кадры по 1–2 секунды, к концу короче.",
    path: null,
    value: null,
    position: 4,
  },
  {
    id: PREFERENCE_IDS.paceVeryFast,
    groupId: "pace",
    about: about("Очень быстро", "Very fast"),
    prompt: "Очень быстро: 0,5–1,5 секунды на кадр, почти без пауз.",
    path: null,
    value: null,
    position: 5,
  },
  {
    id: PREFERENCE_IDS.motionStill,
    groupId: "motion",
    about: about("Без движения", "Still"),
    prompt: "Без наездов и панорам: кадры стоят.",
    path: "photos.motion",
    value: "none",
    position: 1,
  },
  {
    id: PREFERENCE_IDS.motionSoft,
    groupId: "motion",
    about: about("Мягкие наезды", "Soft zooms"),
    prompt: "Мягкие наезды: лёгкое приближение на статичных кадрах.",
    path: "photos.motion",
    value: "zoom_in",
    position: 2,
  },
  {
    id: PREFERENCE_IDS.motionDynamic,
    groupId: "motion",
    about: about("Динамично", "Dynamic"),
    prompt: "Динамичные наезды и панорамы на сильных кадрах.",
    path: "photos.motion",
    value: "auto",
    position: 3,
  },
  {
    id: PREFERENCE_IDS.motionOut,
    groupId: "motion",
    about: about("Плавные отъезды", "Pull back"),
    prompt: "Плавные отъезды: кадр раскрывается.",
    path: "photos.motion",
    value: "zoom_out",
    position: 4,
  },
  {
    id: PREFERENCE_IDS.cutsOnly,
    groupId: "transitions",
    about: about("Только склейки", "Cuts only"),
    prompt: "Только прямые склейки, без переходов.",
    path: "cuts.transitions",
    value: ["cut"],
    position: 1,
  },
  {
    id: PREFERENCE_IDS.dissolves,
    groupId: "transitions",
    about: about("Наплывания", "Dissolves"),
    prompt: "Мягкие наплывания между кадрами.",
    path: "cuts.transitions",
    value: ["cut", "dissolve"],
    position: 2,
  },
  {
    id: PREFERENCE_IDS.flashes,
    groupId: "transitions",
    about: about("Со вспышками", "Flashes"),
    prompt: "Резкие склейки с вспышками на акцентах.",
    path: "cuts.transitions",
    value: ["cut", "flash"],
    position: 3,
  },
  {
    id: PREFERENCE_IDS.mixed,
    groupId: "transitions",
    about: about("Смешанно", "Mixed"),
    prompt: "Склейки встык, наплывания и вспышки — по моменту.",
    path: "cuts.transitions",
    value: ["cut", "dissolve", "flash"],
    position: 4,
  },
  {
    id: PREFERENCE_IDS.voicesFirst,
    groupId: "speech",
    about: about("Речь главнее", "Voices first"),
    prompt: "Живой звук и речь — главное; музыка тихо под ними.",
    path: "speech.protectPhrases",
    value: true,
    position: 1,
  },
  {
    id: PREFERENCE_IDS.musicFirst,
    groupId: "speech",
    about: about("Музыка главнее", "Music first"),
    prompt: "Ведёт музыка; живой звук — короткими акцентами.",
    path: "speech.protectPhrases",
    value: false,
    position: 2,
  },
  {
    id: PREFERENCE_IDS.chronological,
    groupId: "story",
    about: about("По ходу события", "Chronological"),
    prompt: "По ходу события: начало, разгар, финал.",
    path: null,
    value: null,
    position: 1,
  },
  {
    id: PREFERENCE_IDS.highlights,
    groupId: "story",
    about: about("Лучшие моменты", "Highlights"),
    prompt: "Без сюжета: лучшие моменты, первый кадр — самый сильный.",
    path: null,
    value: null,
    position: 2,
  },
  {
    id: PREFERENCE_IDS.storyArc,
    groupId: "story",
    about: about("История с дугой", "Story arc"),
    prompt: "История с дугой: тихое начало, развитие, сильный спокойный финал.",
    path: null,
    value: null,
    position: 3,
  },
  {
    id: PREFERENCE_IDS.noRepeats,
    groupId: "duplicates",
    about: about("Без повторов", "No repeats"),
    prompt: "Не повторять кадры: каждый момент один раз.",
    path: "cuts.onePerDuplicateGroup",
    value: true,
    position: 1,
  },
  {
    id: PREFERENCE_IDS.repeatsAllowed,
    groupId: "duplicates",
    about: about("Повторы допустимы", "Repeats allowed"),
    prompt: "Повторы допустимы, если кадр работает.",
    path: "cuts.onePerDuplicateGroup",
    value: false,
    position: 2,
  },
];

export async function seedMontagePreferences(): Promise<void> {
  for (const group of GROUPS) {
    await sql`
      insert into montage_preference_groups (id, about, multiple, position)
      values (${group.id}, ${sql.json(group.about)}, ${group.multiple}, ${group.position})
      on conflict (id) do update
      set about = excluded.about,
          multiple = excluded.multiple,
          position = excluded.position
    `;
  }

  for (const preference of PREFERENCES) {
    await sql`
      insert into montage_preferences (id, group_id, about, prompt, path, value, position)
      values (
        ${preference.id},
        ${preference.groupId},
        ${sql.json(preference.about)},
        ${preference.prompt},
        ${preference.path},
        ${preference.value === null ? null : sql.json(preference.value as never)},
        ${preference.position}
      )
      on conflict (id) do update
      set group_id = excluded.group_id,
          about = excluded.about,
          prompt = excluded.prompt,
          path = excluded.path,
          value = excluded.value,
          position = excluded.position
    `;
  }

  const ids = PREFERENCES.map((preference) => preference.id);
  await sql`delete from montage_preferences where id::text <> all(${ids})`;
  const groupIds = GROUPS.map((group) => group.id);
  await sql`delete from montage_preference_groups where id <> all(${groupIds})`;
  console.log(`essentials: ${PREFERENCES.length} montage preferences`);
}
