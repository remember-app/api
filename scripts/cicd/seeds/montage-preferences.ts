import { sql } from "../../../src/integrations/db/index.ts";

type About = Record<"ru" | "en", { name: string; description: string | null }>;

type GroupAbout = Record<
  "ru" | "en",
  { name: string; description: string | null; question: string }
>;

type Group = {
  id: string;
  about: GroupAbout;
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

const groupAbout = (
  ru: string,
  en: string,
  questionRu: string,
  questionEn: string,
): GroupAbout => ({
  ru: { name: ru, description: null, question: questionRu },
  en: { name: en, description: null, question: questionEn },
});

export const PREFERENCE_IDS = {
  chronologyYes: "cccccccc-cccc-4ccc-8ccc-cccccccccc05",
  chronologyNo: "cccccccc-cccc-4ccc-8ccc-cccccccccc06",
  beautyLooks: "cccccccc-cccc-4ccc-8ccc-cccccccccc07",
  beautyValue: "cccccccc-cccc-4ccc-8ccc-cccccccccc08",
  paceFast: "cccccccc-cccc-4ccc-8ccc-cccccccccc09",
  paceCalm: "cccccccc-cccc-4ccc-8ccc-cccccccccc10",
  formatTeaser: "cccccccc-cccc-4ccc-8ccc-cccccccccc13",
  formatTrailer: "cccccccc-cccc-4ccc-8ccc-cccccccccc14",
  formatShort: "cccccccc-cccc-4ccc-8ccc-cccccccccc15",
  formatFilm: "cccccccc-cccc-4ccc-8ccc-cccccccccc16",
  profanityYes: "cccccccc-cccc-4ccc-8ccc-cccccccccc17",
  profanityNo: "cccccccc-cccc-4ccc-8ccc-cccccccccc18",
  soundLive: "cccccccc-cccc-4ccc-8ccc-cccccccccc19",
  soundMusic: "cccccccc-cccc-4ccc-8ccc-cccccccccc20",
  frameBlurYes: "cccccccc-cccc-4ccc-8ccc-cccccccccc21",
  frameBlurNo: "cccccccc-cccc-4ccc-8ccc-cccccccccc22",
  balancePhotos: "cccccccc-cccc-4ccc-8ccc-cccccccccc25",
  balanceEven: "cccccccc-cccc-4ccc-8ccc-cccccccccc26",
  balanceVideo: "cccccccc-cccc-4ccc-8ccc-cccccccccc27",
} as const;

const GROUPS: Group[] = [
  {
    id: "chronology",
    about: groupAbout(
      "Хронология",
      "Chronology",
      "Сохранить историю события или просто накидать разные файлы?",
      "Keep the story of the event or just use the files in any order?",
    ),
    multiple: false,
    position: 1,
  },
  {
    id: "beauty",
    about: groupAbout(
      "Красота и ценность",
      "Looks or value",
      "Важнее красота кадра или его ценность?",
      "What matters more: a beautiful shot or a valuable one?",
    ),
    multiple: false,
    position: 2,
  },
  {
    id: "pace",
    about: groupAbout(
      "Темп",
      "Pace",
      "Быстрый или спокойный темп у ролика?",
      "Fast or calm pacing?",
    ),
    multiple: false,
    position: 3,
  },
  {
    id: "format",
    about: groupAbout(
      "Формат",
      "Format",
      "Что ближе всего к желаемому?",
      "What is closest to what you want?",
    ),
    multiple: false,
    position: 4,
  },
  {
    id: "profanity",
    about: groupAbout("Мат", "Swearing", "Фильтровать мат?", "Filter out swearing?"),
    multiple: false,
    position: 5,
  },
  {
    id: "sound",
    about: groupAbout(
      "Звук",
      "Sound",
      "На видео должна доминировать музыка или звук из видео?",
      "Should music or live sound dominate?",
    ),
    multiple: false,
    position: 6,
  },
  {
    id: "frame",
    about: groupAbout(
      "Пустые поля",
      "Empty frame",
      "Размывать пустые области на файлах другой ориентации?",
      "Blur empty areas on files of a different orientation?",
    ),
    multiple: false,
    position: 7,
  },
  {
    id: "balance",
    about: groupAbout(
      "Фото и видео",
      "Photos and video",
      "Чего должно быть больше — фотографий или видео?",
      "What should there be more of: photos or video?",
    ),
    multiple: false,
    position: 8,
  },
];

const PREFERENCES: Preference[] = [
  {
    id: PREFERENCE_IDS.chronologyYes,
    groupId: "chronology",
    about: about("Сохранить историю", "Keep the story"),
    prompt:
      "Сохранить историю события: ролик в целом идёт от начала события к финалу и читается как рассказ о том, как всё было. Но это не жёсткая хронология: внутри сцен кадры можно переставлять, брать соседние моменты в любом порядке, немного забегать вперёд или возвращаться назад, а фото и видео чередовать по ритму и смыслу, а не по времени съёмки. Важно, чтобы общая нить события сохранилась и не превращалась в механический список по времени.",
    path: null,
    value: null,
    position: 1,
  },
  {
    id: PREFERENCE_IDS.chronologyNo,
    groupId: "chronology",
    about: about("Вперемешку", "Any order"),
    prompt:
      "Вперемешку: порядок времени соблюдать не нужно — бери любые файлы и складывай из них ролик по силе, настроению и ритму. Это подборка лучших моментов, а не рассказ о ходе события.",
    path: null,
    value: null,
    position: 2,
  },
  {
    id: PREFERENCE_IDS.beautyLooks,
    groupId: "beauty",
    about: about("Красота", "Beauty"),
    prompt: "Главное — красота кадра: свет, композиция, качество.",
    path: null,
    value: null,
    position: 1,
  },
  {
    id: PREFERENCE_IDS.beautyValue,
    groupId: "beauty",
    about: about("Ценность", "Value"),
    prompt: "Главное — ценность момента, даже если кадр технически слабый.",
    path: null,
    value: null,
    position: 2,
  },
  {
    id: PREFERENCE_IDS.paceFast,
    groupId: "pace",
    about: about("Быстрый", "Fast"),
    prompt: "Быстрый темп: короткие кадры, много движения.",
    path: null,
    value: null,
    position: 1,
  },
  {
    id: PREFERENCE_IDS.paceCalm,
    groupId: "pace",
    about: about("Спокойный", "Calm"),
    prompt: "Спокойный темп: кадры дышат, ничего не спешит.",
    path: null,
    value: null,
    position: 2,
  },
  {
    id: PREFERENCE_IDS.formatTeaser,
    groupId: "format",
    about: about("Тизер", "Teaser"),
    prompt: "Тизер: намёк, интрига, самое сильное вперёд.",
    path: null,
    value: null,
    position: 1,
  },
  {
    id: PREFERENCE_IDS.formatTrailer,
    groupId: "format",
    about: about("Трейлер", "Trailer"),
    prompt: "Трейлер: нарастание и обещание большого фильма.",
    path: null,
    value: null,
    position: 2,
  },
  {
    id: PREFERENCE_IDS.formatShort,
    groupId: "format",
    about: about("Короткометражка", "Short film"),
    prompt: "Короткометражка: цельная небольшая история.",
    path: null,
    value: null,
    position: 3,
  },
  {
    id: PREFERENCE_IDS.formatFilm,
    groupId: "format",
    about: about("Фильм", "Film"),
    prompt: "Фильм: полная история с началом, развитием и финалом.",
    path: null,
    value: null,
    position: 4,
  },
  {
    id: PREFERENCE_IDS.profanityYes,
    groupId: "profanity",
    about: about("Да", "Yes"),
    prompt: "Мат вырезать: ролик без крепких выражений.",
    path: null,
    value: null,
    position: 1,
  },
  {
    id: PREFERENCE_IDS.profanityNo,
    groupId: "profanity",
    about: about("Нет", "No"),
    prompt: "Мат не вырезать: живая речь как есть.",
    path: null,
    value: null,
    position: 2,
  },
  {
    id: PREFERENCE_IDS.soundLive,
    groupId: "sound",
    about: about("Звук из видео", "Live sound"),
    prompt: "Главный звук — из видео: речь, смех, атмосфера.",
    path: null,
    value: null,
    position: 1,
  },
  {
    id: PREFERENCE_IDS.soundMusic,
    groupId: "sound",
    about: about("Музыка", "Music"),
    prompt: "Главная музыка: живой звук тише, музыку вперёд.",
    path: null,
    value: null,
    position: 2,
  },
  {
    id: PREFERENCE_IDS.frameBlurYes,
    groupId: "frame",
    about: about("Да", "Yes"),
    prompt: "Пустые области на кадрах другой ориентации размывать.",
    path: null,
    value: null,
    position: 1,
  },
  {
    id: PREFERENCE_IDS.frameBlurNo,
    groupId: "frame",
    about: about("Нет", "No"),
    prompt: "Пустые области не размывать: ровный фон по краям.",
    path: null,
    value: null,
    position: 2,
  },
  {
    id: PREFERENCE_IDS.balancePhotos,
    groupId: "balance",
    about: about("Больше фото", "More photos"),
    prompt: "Больше фотографий: строй ролик на снимках, видео — короткими вставками.",
    path: null,
    value: null,
    position: 1,
  },
  {
    id: PREFERENCE_IDS.balanceEven,
    groupId: "balance",
    about: about("Поровну", "Even mix"),
    prompt: "Фотографий и видео примерно поровну; чередуй их, чтобы ролик не выглядел слайд-шоу.",
    path: null,
    value: null,
    position: 2,
  },
  {
    id: PREFERENCE_IDS.balanceVideo,
    groupId: "balance",
    about: about("Больше видео", "More video"),
    prompt:
      "Больше видео: где есть живой момент, дай ему идти дольше; фотографии — для пауз и деталей.",
    path: null,
    value: null,
    position: 3,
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
