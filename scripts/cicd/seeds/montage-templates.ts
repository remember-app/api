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

const ADVANCE: Record<string, MontageAdvanceSetting> = {
  // Short memory, for yourself
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "contain" },
    photos: { motion: "zoom_in", zoomPct: 8, panPct: 0 },
    cuts: {
      transitions: ["cut", "dissolve"],
      dissolveMs: 500,
      maxTransitionMs: 800,
      photos: { minDurationMs: 2000, maxDurationMs: 5000 },
      videos: { minDurationMs: 1500, maxDurationMs: 12_000 },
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
      ducking: { threshold: 0.05, ratio: 6, attackMs: 20, releaseMs: 400 },
      loudness: { targetLufs: -14, truePeakDb: -1.5, rangeLu: 11 },
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.8,
    },
    output: { fps: 30, crf: 20, preset: "veryfast", audioBitrateKbps: 192 },
  }),
  // Full memory, for yourself
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02": advance({
    frame: { background: "blur", color: null, blurPx: 28, fit: "contain" },
    photos: { motion: "zoom_in", zoomPct: 8, panPct: 0 },
    cuts: {
      transitions: ["cut", "dissolve"],
      dissolveMs: 700,
      maxTransitionMs: 1200,
      photos: { minDurationMs: 3000, maxDurationMs: 7000 },
      videos: { minDurationMs: 3000, maxDurationMs: 20_000 },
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
      masterGain: 0.6,
      crossfadeMs: 1000,
      trimSilence: true,
    },
    rhythm: { beatSync: false, toleranceMs: 500 },
    audio: {
      ducking: { threshold: 0.05, ratio: 8, attackMs: 20, releaseMs: 400 },
      loudness: { targetLufs: -14, truePeakDb: -1.5, rangeLu: 11 },
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.5,
    },
    output: { fps: 30, crf: 20, preset: "veryfast", audioBitrateKbps: 192 },
  }),
  // For the parents
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb03": advance({
    frame: { background: "blur", color: null, blurPx: 24, fit: "contain" },
    photos: { motion: "zoom_in", zoomPct: 8, panPct: 0 },
    cuts: {
      transitions: ["cut", "dissolve"],
      dissolveMs: 600,
      maxTransitionMs: 1000,
      photos: { minDurationMs: 3000, maxDurationMs: 6000 },
      videos: { minDurationMs: 2500, maxDurationMs: 16_000 },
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
      ducking: { threshold: 0.05, ratio: 8, attackMs: 20, releaseMs: 400 },
      loudness: { targetLufs: -14, truePeakDb: -1.5, rangeLu: 11 },
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.5,
    },
    output: { fps: 30, crf: 20, preset: "veryfast", audioBitrateKbps: 192 },
  }),
  // Teaser
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb04": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "contain" },
    photos: { motion: "auto", zoomPct: 15, panPct: 20 },
    cuts: {
      transitions: ["cut", "flash"],
      dissolveMs: 200,
      maxTransitionMs: 400,
      photos: { minDurationMs: 500, maxDurationMs: 1500 },
      videos: { minDurationMs: 800, maxDurationMs: 6000 },
      onePerDuplicateGroup: true,
    },
    speech: {
      protectPhrases: false,
      paddingMs: 80,
      maxStretchMs: 400,
      avoidOverlap: false,
      minPhraseMs: 200,
    },
    music: {
      useSections: true,
      fadeInMs: 120,
      fadeOutMs: 200,
      tailMs: 600,
      masterGain: 1,
      crossfadeMs: 200,
      trimSilence: true,
    },
    rhythm: { beatSync: true, toleranceMs: 250 },
    audio: {
      ducking: { threshold: 0.05, ratio: 8, attackMs: 20, releaseMs: 400 },
      loudness: { targetLufs: -14, truePeakDb: -1.5, rangeLu: 11 },
      liveGain: 0.4,
      declickMs: 40,
      normalizeClips: false,
      musicToLiveMaxRatio: null,
    },
    output: { fps: 30, crf: 20, preset: "veryfast", audioBitrateKbps: 192 },
  }),
  // Highlights
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb05": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "contain" },
    photos: { motion: "auto", zoomPct: 12, panPct: 15 },
    cuts: {
      transitions: ["cut", "flash"],
      dissolveMs: 200,
      maxTransitionMs: 400,
      photos: { minDurationMs: 1000, maxDurationMs: 2500 },
      videos: { minDurationMs: 1000, maxDurationMs: 10_000 },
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
      ducking: { threshold: 0.05, ratio: 8, attackMs: 20, releaseMs: 400 },
      loudness: { targetLufs: -14, truePeakDb: -1.5, rangeLu: 11 },
      liveGain: 0.8,
      declickMs: 40,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.9,
    },
    output: { fps: 30, crf: 20, preset: "veryfast", audioBitrateKbps: 192 },
  }),
  // Bloopers
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb06": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "contain" },
    photos: { motion: "auto", zoomPct: 12, panPct: 15 },
    cuts: {
      transitions: ["cut", "flash"],
      dissolveMs: 150,
      maxTransitionMs: 300,
      photos: { minDurationMs: 800, maxDurationMs: 2000 },
      videos: { minDurationMs: 1000, maxDurationMs: 6000 },
      onePerDuplicateGroup: true,
    },
    speech: {
      protectPhrases: true,
      paddingMs: 80,
      maxStretchMs: 400,
      avoidOverlap: true,
      minPhraseMs: 200,
    },
    music: {
      useSections: true,
      fadeInMs: 200,
      fadeOutMs: 300,
      tailMs: 800,
      masterGain: 0.9,
      crossfadeMs: 250,
      trimSilence: true,
    },
    rhythm: { beatSync: true, toleranceMs: 250 },
    audio: {
      ducking: { threshold: 0.05, ratio: 8, attackMs: 20, releaseMs: 400 },
      loudness: { targetLufs: -14, truePeakDb: -1.5, rangeLu: 11 },
      liveGain: 1.1,
      declickMs: 40,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.9,
    },
    output: { fps: 30, crf: 20, preset: "veryfast", audioBitrateKbps: 192 },
  }),
  // Film
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb07": advance({
    frame: { background: "blur", color: null, blurPx: 28, fit: "contain" },
    photos: { motion: "auto", zoomPct: 8, panPct: 0 },
    cuts: {
      transitions: ["cut", "dissolve"],
      dissolveMs: 700,
      maxTransitionMs: 1200,
      photos: { minDurationMs: 3000, maxDurationMs: 6000 },
      videos: { minDurationMs: 3000, maxDurationMs: 20_000 },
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
      ducking: { threshold: 0.05, ratio: 8, attackMs: 20, releaseMs: 400 },
      loudness: { targetLufs: -14, truePeakDb: -1.5, rangeLu: 11 },
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.5,
    },
    output: { fps: 30, crf: 20, preset: "veryfast", audioBitrateKbps: 192 },
  }),
  // Video report, the whole story quickly
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb08": advance({
    frame: { background: "blur", color: null, blurPx: 24, fit: "contain" },
    photos: { motion: "none", zoomPct: 0, panPct: 0 },
    cuts: {
      transitions: ["cut"],
      dissolveMs: 0,
      maxTransitionMs: 0,
      photos: { minDurationMs: 1500, maxDurationMs: 4000 },
      videos: { minDurationMs: 2000, maxDurationMs: 10_000 },
      onePerDuplicateGroup: true,
    },
    speech: {
      protectPhrases: true,
      paddingMs: 150,
      maxStretchMs: 1000,
      avoidOverlap: false,
      minPhraseMs: 250,
    },
    music: {
      useSections: false,
      fadeInMs: 300,
      fadeOutMs: 500,
      tailMs: 1500,
      masterGain: 0.5,
      crossfadeMs: 300,
      trimSilence: true,
    },
    rhythm: { beatSync: false, toleranceMs: 500 },
    audio: {
      ducking: { threshold: 0.05, ratio: 8, attackMs: 20, releaseMs: 400 },
      loudness: { targetLufs: -14, truePeakDb: -1.5, rangeLu: 11 },
      liveGain: 1.2,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 1.5,
    },
    output: { fps: 30, crf: 20, preset: "veryfast", audioBitrateKbps: 192 },
  }),
};

const TEMPLATES: Template[] = [
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01",
    about: {
      ru: {
        name: "Короткое воспоминание (для себя)",
        description: "Небольшая личная память о событии.",
      },
      en: {
        name: "A short memory (for myself)",
        description: "A small personal memory of the event.",
      },
    },
    settings: {
      targetSeconds: 30,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("all-over-again.mp3"),
        musicMediaId("c-b-p-d.mp3"),
        musicMediaId("positive-energy.mp3"),
        musicMediaId("this-our-year.mp3"),
      ],
      prompt: null,
      preferences: [
        PREFERENCE_IDS.audienceSelf,
        PREFERENCE_IDS.chronologyYes,
        PREFERENCE_IDS.beautyValue,
        PREFERENCE_IDS.paceCalm,
        PREFERENCE_IDS.paceAdaptive,
        PREFERENCE_IDS.formatShort,
        PREFERENCE_IDS.soundLive,
        PREFERENCE_IDS.frameBlurYes,
        PREFERENCE_IDS.repeatsNo,
        PREFERENCE_IDS.balanceEven,
      ],
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02",
    about: {
      ru: {
        name: "Полное воспоминание (для себя)",
        description: "Вся история события для себя, не на показ.",
      },
      en: {
        name: "A full memory (for myself)",
        description: "The whole story of the event, just for yourself.",
      },
    },
    settings: {
      targetSeconds: 180,
      dimensions: null,
      musicIds: [
        musicMediaId("drifting-pines.mp3"),
        musicMediaId("family-music-andriig.mp3"),
        musicMediaId("forever-in-my-heart.mp3"),
        musicMediaId("i-love-you-grandma.mp3"),
        musicMediaId("thinking-of-home.mp3"),
      ],
      prompt: null,
      preferences: [
        PREFERENCE_IDS.audienceSelf,
        PREFERENCE_IDS.chronologyYes,
        PREFERENCE_IDS.beautyValue,
        PREFERENCE_IDS.paceCalm,
        PREFERENCE_IDS.paceUniform,
        PREFERENCE_IDS.formatFilm,
        PREFERENCE_IDS.profanityNo,
        PREFERENCE_IDS.soundLive,
        PREFERENCE_IDS.frameBlurYes,
        PREFERENCE_IDS.repeatsYes,
        PREFERENCE_IDS.balanceEven,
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
      targetSeconds: 90,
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
        PREFERENCE_IDS.audienceFamily,
        PREFERENCE_IDS.chronologyYes,
        PREFERENCE_IDS.beautyValue,
        PREFERENCE_IDS.paceCalm,
        PREFERENCE_IDS.paceUniform,
        PREFERENCE_IDS.formatShort,
        PREFERENCE_IDS.profanityYes,
        PREFERENCE_IDS.soundLive,
        PREFERENCE_IDS.frameBlurYes,
        PREFERENCE_IDS.repeatsYes,
        PREFERENCE_IDS.balanceEven,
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
      targetSeconds: 15,
      dimensions: PORTRAIT,
      musicIds: [musicMediaId("phantom-cascade-kaino.mp3")],
      prompt: null,
      preferences: [
        PREFERENCE_IDS.audienceSocial,
        PREFERENCE_IDS.chronologyNo,
        PREFERENCE_IDS.beautyLooks,
        PREFERENCE_IDS.paceFast,
        PREFERENCE_IDS.paceAdaptive,
        PREFERENCE_IDS.formatTeaser,
        PREFERENCE_IDS.profanityYes,
        PREFERENCE_IDS.soundMusic,
        PREFERENCE_IDS.frameBlurYes,
        PREFERENCE_IDS.repeatsNo,
        PREFERENCE_IDS.balanceVideo,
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
      targetSeconds: 45,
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
        PREFERENCE_IDS.audienceFriends,
        PREFERENCE_IDS.chronologyNo,
        PREFERENCE_IDS.beautyLooks,
        PREFERENCE_IDS.paceFast,
        PREFERENCE_IDS.paceAdaptive,
        PREFERENCE_IDS.formatShort,
        PREFERENCE_IDS.profanityNo,
        PREFERENCE_IDS.soundMusic,
        PREFERENCE_IDS.frameBlurYes,
        PREFERENCE_IDS.repeatsNo,
        PREFERENCE_IDS.balanceVideo,
      ],
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb06",
    about: {
      ru: {
        name: "Блуперс",
        description: "Неудачные дубли, нелепые лица и смех.",
      },
      en: {
        name: "Bloopers",
        description: "Failed takes, silly faces and laughter.",
      },
    },
    settings: {
      targetSeconds: 40,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("fun-and-games.mp3"),
        musicMediaId("funkee-monkeee.mp3"),
        musicMediaId("funky-martian.mp3"),
      ],
      prompt: null,
      preferences: [
        PREFERENCE_IDS.audienceFriends,
        PREFERENCE_IDS.chronologyNo,
        PREFERENCE_IDS.beautyValue,
        PREFERENCE_IDS.paceFast,
        PREFERENCE_IDS.paceAdaptive,
        PREFERENCE_IDS.formatShort,
        PREFERENCE_IDS.profanityNo,
        PREFERENCE_IDS.soundLive,
        PREFERENCE_IDS.frameBlurYes,
        PREFERENCE_IDS.repeatsYes,
        PREFERENCE_IDS.balanceVideo,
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
      targetSeconds: 120,
      dimensions: LANDSCAPE,
      musicIds: [
        musicMediaId("drifting-pines.mp3"),
        musicMediaId("forever-in-my-heart.mp3"),
        musicMediaId("thinking-of-home.mp3"),
      ],
      prompt: null,
      preferences: [
        PREFERENCE_IDS.audienceFamily,
        PREFERENCE_IDS.chronologyYes,
        PREFERENCE_IDS.beautyLooks,
        PREFERENCE_IDS.paceCalm,
        PREFERENCE_IDS.paceAdaptive,
        PREFERENCE_IDS.formatFilm,
        PREFERENCE_IDS.profanityYes,
        PREFERENCE_IDS.soundLive,
        PREFERENCE_IDS.frameBlurYes,
        PREFERENCE_IDS.repeatsYes,
        PREFERENCE_IDS.balanceVideo,
      ],
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb08",
    about: {
      ru: {
        name: "Видеоотчёт",
        description: "Вся история события бегло, без длинных сцен.",
      },
      en: {
        name: "Video report",
        description: "The whole event quickly, without long scenes.",
      },
    },
    settings: {
      targetSeconds: 120,
      dimensions: LANDSCAPE,
      musicIds: [
        musicMediaId("bob.mp3"),
        musicMediaId("drifting-pines.mp3"),
        musicMediaId("i-love-you-grandma.mp3"),
        musicMediaId("thinking-of-home.mp3"),
      ],
      prompt: null,
      preferences: [
        PREFERENCE_IDS.audienceFamily,
        PREFERENCE_IDS.chronologyYes,
        PREFERENCE_IDS.beautyValue,
        PREFERENCE_IDS.paceFast,
        PREFERENCE_IDS.paceUniform,
        PREFERENCE_IDS.formatShort,
        PREFERENCE_IDS.profanityYes,
        PREFERENCE_IDS.soundLive,
        PREFERENCE_IDS.frameBlurYes,
        PREFERENCE_IDS.repeatsYes,
        PREFERENCE_IDS.balanceEven,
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
