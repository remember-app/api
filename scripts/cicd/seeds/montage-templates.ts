import { sql } from "../../../src/integrations/db/index.ts";
import type { MontageAdvanceSetting } from "../../../src/types/montage.ts";
import { PREFERENCE_IDS } from "./montage-preferences.ts";
import { musicMediaId } from "./music.manifest.ts";

type Template = {
  id: string;
  about: Record<"ru" | "en", { name: string; description: string }>;
  settings: {
    advanceSettings?: MontageAdvanceSetting | null;
    targetSeconds: number;
    prompt: string | null;
    preferences: string[];
    dimensions: { width: number; height: number } | null;
    musicIds: string[];
  };
};

const PORTRAIT = { width: 1080, height: 1920 };
const LANDSCAPE = { width: 1920, height: 1080 };

const EMPTY: MontageAdvanceSetting = {
  frame: null,
  photos: null,
  cuts: null,
  speech: null,
  music: null,
  rhythm: null,
  audio: null,
  output: null,
};

const advance = (overrides: Partial<MontageAdvanceSetting>): MontageAdvanceSetting => ({
  ...EMPTY,
  ...overrides,
});

const DUCKING = { threshold: 0.05, ratio: 8, attackMs: 20, releaseMs: 400 };
const LOUDNESS = { targetLufs: -14, truePeakDb: -1.5, rangeLu: 11 };
const OUTPUT = { fps: 30, crf: 20, preset: "veryfast", audioBitrateKbps: 192 } as const;

const ADVANCE: Record<string, MontageAdvanceSetting> = {
  // Воспоминание
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "contain" },
    photos: { motion: "zoom_in", zoomPct: 8, panPct: 0 },
    cuts: {
      transitions: ["cut", "dissolve"],
      dissolveMs: 500,
      maxTransitionMs: 800,
      photos: { minDurationMs: 1500, maxDurationMs: 3000 },
      videos: { minDurationMs: 1000, maxDurationMs: 30_000 },
      onePerDuplicateGroup: true,
    },
    speech: {
      protectPhrases: true,
      paddingMs: 200,
      maxStretchMs: 1200,
      avoidOverlap: true,
      minPhraseMs: 300,
    },
    music: {
      useSections: true,
      fadeInMs: 300,
      fadeOutMs: 500,
      tailMs: 1200,
      masterGain: 0.8,
      crossfadeMs: 400,
      trimSilence: true,
    },
    rhythm: { beatSync: false, toleranceMs: 400 },
    audio: {
      ducking: { ...DUCKING, ratio: 6 },
      loudness: { ...LOUDNESS },
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.8,
    },
    output: { ...OUTPUT },
  }),
  // Родителям
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb03": advance({
    frame: { background: "blur", color: null, blurPx: 24, fit: "contain" },
    photos: { motion: "zoom_in", zoomPct: 8, panPct: 0 },
    cuts: {
      transitions: ["cut", "dissolve"],
      dissolveMs: 600,
      maxTransitionMs: 1000,
      photos: { minDurationMs: 1500, maxDurationMs: 3000 },
      videos: { minDurationMs: 1000, maxDurationMs: 30_000 },
      onePerDuplicateGroup: true,
    },
    speech: {
      protectPhrases: true,
      paddingMs: 200,
      maxStretchMs: 1200,
      avoidOverlap: true,
      minPhraseMs: 300,
    },
    music: {
      useSections: true,
      fadeInMs: 600,
      fadeOutMs: 800,
      tailMs: 2000,
      masterGain: 0.6,
      crossfadeMs: 800,
      trimSilence: true,
    },
    rhythm: { beatSync: false, toleranceMs: 500 },
    audio: {
      ducking: { ...DUCKING },
      loudness: { ...LOUDNESS },
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.5,
    },
    output: { ...OUTPUT },
  }),
  // Тизер
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb04": advance({
    frame: { background: "black", color: null, blurPx: 0, fit: "contain" },
    photos: { motion: "auto", zoomPct: 15, panPct: 20 },
    cuts: {
      transitions: ["cut", "flash"],
      dissolveMs: 200,
      maxTransitionMs: 400,
      photos: { minDurationMs: 1000, maxDurationMs: 3000 },
      videos: { minDurationMs: 1000, maxDurationMs: 6000 },
      onePerDuplicateGroup: true,
    },
    speech: {
      protectPhrases: false,
      paddingMs: 80,
      maxStretchMs: 400,
      avoidOverlap: false,
      minPhraseMs: 200,
    },
    rhythm: { beatSync: true, toleranceMs: 250 },
    output: { ...OUTPUT },
  }),
  // Яркие моменты
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb05": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "contain" },
    photos: { motion: "auto", zoomPct: 12, panPct: 15 },
    cuts: {
      transitions: ["cut", "flash"],
      dissolveMs: 200,
      maxTransitionMs: 400,
      photos: { minDurationMs: 1500, maxDurationMs: 3000 },
      videos: { minDurationMs: 1000, maxDurationMs: 30_000 },
      onePerDuplicateGroup: true,
    },
    speech: {
      protectPhrases: true,
      paddingMs: 100,
      maxStretchMs: 500,
      avoidOverlap: true,
      minPhraseMs: 250,
    },
    music: {
      useSections: true,
      fadeInMs: 200,
      fadeOutMs: 300,
      tailMs: 1000,
      masterGain: 0.9,
      crossfadeMs: 250,
      trimSilence: true,
    },
    rhythm: { beatSync: true, toleranceMs: 300 },
    audio: {
      ducking: { ...DUCKING },
      loudness: { ...LOUDNESS },
      liveGain: 0.8,
      declickMs: 40,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.9,
    },
    output: { ...OUTPUT },
  }),
  // Фильм
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb07": advance({
    frame: { background: "blur", color: null, blurPx: 28, fit: "contain" },
    photos: { motion: "auto", zoomPct: 8, panPct: 0 },
    cuts: {
      transitions: ["cut", "dissolve"],
      dissolveMs: 700,
      maxTransitionMs: 1200,
      photos: { minDurationMs: 1500, maxDurationMs: 3000 },
      videos: { minDurationMs: 1000, maxDurationMs: 60_000 },
      onePerDuplicateGroup: true,
    },
    speech: {
      protectPhrases: true,
      paddingMs: 250,
      maxStretchMs: 1500,
      avoidOverlap: true,
      minPhraseMs: 250,
    },
    music: {
      useSections: true,
      fadeInMs: 800,
      fadeOutMs: 1200,
      tailMs: 2500,
      masterGain: 0.65,
      crossfadeMs: 1000,
      trimSilence: true,
    },
    rhythm: { beatSync: false, toleranceMs: 500 },
    audio: {
      ducking: { ...DUCKING },
      loudness: { ...LOUDNESS },
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.5,
    },
    output: { ...OUTPUT },
  }),
  // Слайдшоу
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb09": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "contain" },
    photos: { motion: "zoom_in", zoomPct: 8, panPct: 5 },
    cuts: {
      transitions: ["dissolve"],
      dissolveMs: 800,
      maxTransitionMs: 1200,
      photos: { minDurationMs: 1500, maxDurationMs: 4000 },
      videos: { minDurationMs: 1000, maxDurationMs: 6000 },
      onePerDuplicateGroup: true,
    },
    speech: {
      protectPhrases: false,
      paddingMs: 0,
      maxStretchMs: 0,
      avoidOverlap: false,
      minPhraseMs: 0,
    },
    music: {
      useSections: true,
      fadeInMs: 800,
      fadeOutMs: 1200,
      tailMs: 1500,
      masterGain: 1,
      crossfadeMs: 800,
      trimSilence: true,
    },
    rhythm: { beatSync: true, toleranceMs: 300 },
    audio: {
      ducking: { ...DUCKING },
      loudness: { ...LOUDNESS },
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: null,
    },
    output: { ...OUTPUT },
  }),
  // Без фоток
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb10": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "contain" },
    photos: { motion: "none", zoomPct: 0, panPct: 0 },
    cuts: {
      transitions: ["cut", "dissolve"],
      dissolveMs: 400,
      maxTransitionMs: 800,
      photos: { minDurationMs: 1000, maxDurationMs: 1000 },
      videos: { minDurationMs: 1000, maxDurationMs: 60_000 },
      onePerDuplicateGroup: true,
    },
    speech: {
      protectPhrases: true,
      paddingMs: 200,
      maxStretchMs: 1200,
      avoidOverlap: true,
      minPhraseMs: 300,
    },
    music: {
      useSections: true,
      fadeInMs: 300,
      fadeOutMs: 500,
      tailMs: 1200,
      masterGain: 0.8,
      crossfadeMs: 400,
      trimSilence: true,
    },
    rhythm: { beatSync: true, toleranceMs: 400 },
    audio: {
      ducking: { ...DUCKING },
      loudness: { ...LOUDNESS },
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.9,
    },
    output: { ...OUTPUT },
  }),
  // Самые красивые
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb11": advance({
    frame: { background: "blur", color: null, blurPx: 24, fit: "contain" },
    photos: { motion: "zoom_in", zoomPct: 6, panPct: 4 },
    cuts: {
      transitions: ["cut", "dissolve"],
      dissolveMs: 800,
      maxTransitionMs: 1200,
      photos: { minDurationMs: 2000, maxDurationMs: 4000 },
      videos: { minDurationMs: 2000, maxDurationMs: 30_000 },
      onePerDuplicateGroup: true,
    },
    speech: {
      protectPhrases: true,
      paddingMs: 250,
      maxStretchMs: 1500,
      avoidOverlap: true,
      minPhraseMs: 250,
    },
    music: {
      useSections: true,
      fadeInMs: 800,
      fadeOutMs: 1200,
      tailMs: 2000,
      masterGain: 0.8,
      crossfadeMs: 800,
      trimSilence: true,
    },
    rhythm: { beatSync: false, toleranceMs: 500 },
    audio: {
      ducking: { ...DUCKING },
      loudness: { ...LOUDNESS },
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.8,
    },
    output: { ...OUTPUT },
  }),
};

const TEMPLATES: Template[] = [
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01",
    about: {
      ru: {
        name: "Воспоминание",
        description: "Личная память о событии.",
      },
      en: {
        name: "Memory",
        description: "A personal memory of the event.",
      },
    },
    settings: {
      targetSeconds: 180,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("all-over-again.mp3"),
        musicMediaId("c-b-p-d.mp3"),
        musicMediaId("positive-energy.mp3"),
        musicMediaId("this-our-year.mp3"),
      ],
      prompt: null,
      preferences: [
        PREFERENCE_IDS.chronologyYes,
        PREFERENCE_IDS.beautyValue,
        PREFERENCE_IDS.paceCalm,
        PREFERENCE_IDS.formatShort,
        PREFERENCE_IDS.soundLive,
        PREFERENCE_IDS.frameBlurYes,
      ],
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb03",
    about: {
      ru: {
        name: "Родителям",
        description: "Тёплый ролик для родных, понятный и без спешки.",
      },
      en: {
        name: "For the parents",
        description: "A warm, unhurried video for the family.",
      },
    },
    settings: {
      targetSeconds: 240,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("c-b-p-d.mp3"),
        musicMediaId("drifting-pines.mp3"),
        musicMediaId("family-music-andriig.mp3"),
        musicMediaId("i-love-you-grandma.mp3"),
        musicMediaId("thinking-of-home.mp3"),
      ],
      prompt: null,
      preferences: [
        PREFERENCE_IDS.chronologyYes,
        PREFERENCE_IDS.beautyValue,
        PREFERENCE_IDS.paceCalm,
        PREFERENCE_IDS.formatShort,
        PREFERENCE_IDS.profanityYes,
        PREFERENCE_IDS.soundLive,
        PREFERENCE_IDS.frameBlurYes,
      ],
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb04",
    about: {
      ru: {
        name: "Тизер",
        description: "Намёк на событие, интрига с первых секунд.",
      },
      en: {
        name: "Teaser",
        description: "A hint of the event, intrigue from the first seconds.",
      },
    },
    settings: {
      targetSeconds: 60,
      dimensions: PORTRAIT,
      musicIds: [],
      prompt: null,
      preferences: [
        PREFERENCE_IDS.chronologyNo,
        PREFERENCE_IDS.beautyLooks,
        PREFERENCE_IDS.paceFast,
        PREFERENCE_IDS.formatTeaser,
        PREFERENCE_IDS.profanityNo,
        PREFERENCE_IDS.frameBlurNo,
      ],
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb05",
    about: {
      ru: {
        name: "Яркие моменты",
        description: "Лучшее за несколько минут, без длинных сцен.",
      },
      en: {
        name: "Highlights",
        description: "The best moments in a few minutes, no long scenes.",
      },
    },
    settings: {
      targetSeconds: 180,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("c-b-p-d.mp3"),
        musicMediaId("drifting-pines.mp3"),
        musicMediaId("i-love-you-grandma.mp3"),
        musicMediaId("positive-energy.mp3"),
        musicMediaId("this-our-year.mp3"),
      ],
      prompt: null,
      preferences: [
        PREFERENCE_IDS.chronologyNo,
        PREFERENCE_IDS.beautyLooks,
        PREFERENCE_IDS.formatShort,
        PREFERENCE_IDS.profanityNo,
        PREFERENCE_IDS.soundMusic,
        PREFERENCE_IDS.frameBlurYes,
      ],
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb07",
    about: {
      ru: {
        name: "Фильм",
        description: "Полная история с началом, развитием и финалом.",
      },
      en: {
        name: "Film",
        description: "The full story with a beginning, middle and ending.",
      },
    },
    settings: {
      targetSeconds: 420,
      dimensions: LANDSCAPE,
      musicIds: [
        musicMediaId("drifting-pines.mp3"),
        musicMediaId("forever-in-my-heart.mp3"),
        musicMediaId("thinking-of-home.mp3"),
      ],
      prompt: null,
      preferences: [
        PREFERENCE_IDS.chronologyYes,
        PREFERENCE_IDS.beautyLooks,
        PREFERENCE_IDS.paceCalm,
        PREFERENCE_IDS.formatFilm,
        PREFERENCE_IDS.profanityYes,
        PREFERENCE_IDS.soundLive,
        PREFERENCE_IDS.frameBlurYes,
      ],
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb09",
    about: {
      ru: {
        name: "Слайдшоу",
        description: "Ролик из одних фотографий под музыку.",
      },
      en: {
        name: "Slideshow",
        description: "A video made of photos alone, set to music.",
      },
    },
    settings: {
      targetSeconds: 120,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("all-over-again.mp3"),
        musicMediaId("c-b-p-d.mp3"),
        musicMediaId("sweet-september.mp3"),
        musicMediaId("day-dreamin-with-u.mp3"),
        musicMediaId("follow-me-home.mp3"),
      ],
      prompt: "Только фотографии: слайд-шоу под музыку, без видео.",
      preferences: [
        PREFERENCE_IDS.chronologyNo,
        PREFERENCE_IDS.beautyLooks,
        PREFERENCE_IDS.paceCalm,
        PREFERENCE_IDS.formatShort,
        PREFERENCE_IDS.soundMusic,
        PREFERENCE_IDS.frameBlurYes,
        PREFERENCE_IDS.balancePhotos,
      ],
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb10",
    about: {
      ru: {
        name: "Без фоток",
        description: "Ролик из одних видеокадров, без фотографий.",
      },
      en: {
        name: "No photos",
        description: "A video made of video footage alone, no photos.",
      },
    },
    settings: {
      targetSeconds: 300,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("bob.mp3"),
        musicMediaId("c-b-p-d.mp3"),
        musicMediaId("positive-energy.mp3"),
        musicMediaId("this-our-year.mp3"),
      ],
      prompt: "Только видео: ролик без фотографий, из одних видеокадров.",
      preferences: [
        PREFERENCE_IDS.chronologyNo,
        PREFERENCE_IDS.beautyValue,
        PREFERENCE_IDS.paceFast,
        PREFERENCE_IDS.formatShort,
        PREFERENCE_IDS.profanityNo,
        PREFERENCE_IDS.soundLive,
        PREFERENCE_IDS.frameBlurYes,
        PREFERENCE_IDS.balanceVideo,
      ],
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb11",
    about: {
      ru: {
        name: "Самые красивые",
        description: "Лучшие кадры события, не спеша, без суеты.",
      },
      en: {
        name: "The most beautiful",
        description: "The most beautiful shots of the event, unhurried.",
      },
    },
    settings: {
      targetSeconds: 180,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("drifting-pines.mp3"),
        musicMediaId("forever-in-my-heart.mp3"),
        musicMediaId("thinking-of-home.mp3"),
        musicMediaId("day-dreamin-with-u.mp3"),
        musicMediaId("sweet-september.mp3"),
      ],
      prompt: "Сфокусируйся на самых красивых кадрах: покажи все самые красивые файлы, не спеша.",
      preferences: [
        PREFERENCE_IDS.chronologyNo,
        PREFERENCE_IDS.beautyLooks,
        PREFERENCE_IDS.paceCalm,
        PREFERENCE_IDS.formatFilm,
        PREFERENCE_IDS.profanityYes,
        PREFERENCE_IDS.soundMusic,
        PREFERENCE_IDS.frameBlurYes,
      ],
    },
  },
];

for (const template of TEMPLATES) {
  template.settings.advanceSettings = ADVANCE[template.id] ?? null;
}

export async function seedMontageTemplates(): Promise<void> {
  for (const template of TEMPLATES) {
    await sql`
      insert into montage_templates (id, about, settings, reference_media_id)
      values (${template.id}, ${sql.json(template.about)}, ${sql.json(template.settings)}, null)
      on conflict (id) do update
      set about = excluded.about,
          settings = excluded.settings,
          reference_media_id = excluded.reference_media_id
    `;
    console.log(`essentials: template ${template.about.en.name}`);
  }

  const ids = TEMPLATES.map((template) => template.id);
  await sql`
    delete from montage_templates
    where id::text <> all(${ids})
  `;
}
