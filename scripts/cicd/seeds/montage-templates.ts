import { sql } from "../../../src/integrations/db/index.ts";
import type { MontageAdvanceSetting } from "../../../src/types/montage.ts";
import { musicMediaId } from "./music.manifest.ts";

type Template = {
  id: string;
  about: Record<"ru" | "en", { name: string; description: string }>;
  settings: {
    advanceSettings?: MontageAdvanceSetting | null;
    targetSeconds: number;
    prompt: string;
    dimensions: { width: number; height: number };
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
  // For the family chat
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb09": advance({
    frame: { background: "blur", color: null, blurPx: 24, fit: "contain" },
    photos: { motion: "zoom_in", zoomPct: 8, panPct: 0 },
    cuts: {
      minDurationMs: 3000,
      maxDurationMs: 5000,
      transitions: ["cut", "dissolve"],
      dissolveMs: 600,
      maxTransitionMs: 1000,
      onePerDuplicateGroup: true,
      maxUsesPerItem: 2,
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
      ducking: null,
      loudness: null,
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.5,
    },
  }),
  // Reels
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb10": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "cover" },
    photos: { motion: "auto", zoomPct: 15, panPct: 20 },
    cuts: {
      minDurationMs: 500,
      maxDurationMs: 1500,
      transitions: ["cut", "flash"],
      dissolveMs: 200,
      maxTransitionMs: 400,
      onePerDuplicateGroup: true,
      maxUsesPerItem: 1,
    },
    speech: {
      protectPhrases: true,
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
      ducking: null,
      loudness: null,
      liveGain: 0.4,
      declickMs: 40,
      normalizeClips: false,
      musicToLiveMaxRatio: null,
    },
  }),
  // Just for me
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb11": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "contain" },
    photos: { motion: "none", zoomPct: 0, panPct: 0 },
    cuts: {
      minDurationMs: 3000,
      maxDurationMs: 6000,
      transitions: ["cut"],
      dissolveMs: 0,
      maxTransitionMs: 0,
      onePerDuplicateGroup: true,
      maxUsesPerItem: 2,
    },
    speech: {
      protectPhrases: true,
      paddingMs: 250,
      maxStretchMs: 1500,
      avoidOverlap: true,
      minPhraseMs: 250,
    },
    music: {
      useSections: false,
      fadeInMs: 800,
      fadeOutMs: 1000,
      tailMs: 2500,
      masterGain: 0.45,
      crossfadeMs: 800,
      trimSilence: true,
    },
    rhythm: { beatSync: false, toleranceMs: 500 },
    audio: {
      ducking: null,
      loudness: null,
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.35,
    },
  }),
  // Teaser
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "cover" },
    photos: { motion: "zoom_in", zoomPct: 12, panPct: 10 },
    cuts: {
      minDurationMs: 800,
      maxDurationMs: 3000,
      transitions: ["cut", "dissolve", "flash"],
      dissolveMs: 300,
      maxTransitionMs: 600,
      onePerDuplicateGroup: true,
      maxUsesPerItem: 1,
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
      fadeOutMs: 400,
      tailMs: 800,
      masterGain: 0.9,
      crossfadeMs: 300,
      trimSilence: true,
    },
    rhythm: { beatSync: true, toleranceMs: 300 },
    audio: {
      ducking: null,
      loudness: null,
      liveGain: 0.8,
      declickMs: 40,
      normalizeClips: false,
      musicToLiveMaxRatio: 1.5,
    },
  }),
  // Bloopers
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb12": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "cover" },
    photos: { motion: "auto", zoomPct: 12, panPct: 15 },
    cuts: {
      minDurationMs: 1000,
      maxDurationMs: 2000,
      transitions: ["cut", "flash"],
      dissolveMs: 150,
      maxTransitionMs: 300,
      onePerDuplicateGroup: true,
      maxUsesPerItem: 1,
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
      ducking: null,
      loudness: null,
      liveGain: 1.1,
      declickMs: 40,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.9,
    },
  }),
  // For the friends
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb13": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "cover" },
    photos: { motion: "zoom_out", zoomPct: 10, panPct: 0 },
    cuts: {
      minDurationMs: 1000,
      maxDurationMs: 2500,
      transitions: ["cut", "flash"],
      dissolveMs: 150,
      maxTransitionMs: 300,
      onePerDuplicateGroup: true,
      maxUsesPerItem: 2,
    },
    speech: {
      protectPhrases: true,
      paddingMs: 100,
      maxStretchMs: 500,
      avoidOverlap: false,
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
      ducking: null,
      loudness: null,
      liveGain: 1.2,
      declickMs: 40,
      normalizeClips: true,
      musicToLiveMaxRatio: 1,
    },
  }),
  // Short
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb14": advance({
    frame: { background: "blur", color: null, blurPx: 20, fit: "cover" },
    photos: { motion: "zoom_in", zoomPct: 10, panPct: 0 },
    cuts: {
      minDurationMs: 1000,
      maxDurationMs: 2000,
      transitions: ["cut"],
      dissolveMs: 0,
      maxTransitionMs: 0,
      onePerDuplicateGroup: true,
      maxUsesPerItem: 1,
    },
    speech: {
      protectPhrases: true,
      paddingMs: 60,
      maxStretchMs: 300,
      avoidOverlap: false,
      minPhraseMs: 300,
    },
    music: {
      useSections: true,
      fadeInMs: 150,
      fadeOutMs: 250,
      tailMs: 500,
      masterGain: 1,
      crossfadeMs: 200,
      trimSilence: true,
    },
    rhythm: { beatSync: true, toleranceMs: 250 },
    audio: {
      ducking: null,
      loudness: null,
      liveGain: 0.7,
      declickMs: 40,
      normalizeClips: false,
      musicToLiveMaxRatio: 1.2,
    },
  }),
  // Film
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb04": advance({
    frame: { background: "blur", color: null, blurPx: 28, fit: "contain" },
    photos: { motion: "auto", zoomPct: 8, panPct: 0 },
    cuts: {
      minDurationMs: 3000,
      maxDurationMs: 6000,
      transitions: ["cut", "dissolve"],
      dissolveMs: 700,
      maxTransitionMs: 1200,
      onePerDuplicateGroup: true,
      maxUsesPerItem: 2,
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
      ducking: null,
      loudness: null,
      liveGain: 1,
      declickMs: 50,
      normalizeClips: true,
      musicToLiveMaxRatio: 0.5,
    },
  }),
};

const TEMPLATES: Template[] = [
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb09",
    about: {
      ru: {
        name: "В семейный чат",
        description: "Тёплый ролик для родных: по-доброму и без спешки.",
      },
      en: {
        name: "For the family chat",
        description: "A warm cut for the relatives: kind and unhurried.",
      },
    },
    settings: {
      targetSeconds: 45,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("family-music-andriig.mp3"),
        musicMediaId("forever-in-my-heart.mp3"),
        musicMediaId("i-love-you-grandma.mp3"),
        musicMediaId("our-journey.mp3"),
      ],
      prompt:
        "Ролик для семейного чата: смотреть будут с телефона, часто старшие. Спокойный темп, " +
        "кадры по 3–5 секунд, мягкие наплывания, без быстрой резки. Живой звук и голоса — " +
        "главное, музыка тихо под ними и никогда не закрывает речь. Простые склейки, ничего " +
        "лишнего и никакой суеты.",
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb10",
    about: {
      ru: {
        name: "Reels",
        description: "Вертикальный ролик для Reels: хук в первую секунду и монтаж на бит.",
      },
      en: {
        name: "Reels",
        description: "A vertical reel: hook in the first second, cut on the beat.",
      },
    },
    settings: {
      targetSeconds: 20,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("hip-hop-02.mp3"),
        musicMediaId("c-b-p-d.mp3"),
        musicMediaId("karma.mp3"),
      ],
      prompt:
        "Вертикальный ролик для Reels. Первая секунда — самый сильный кадр, дальше не " +
        "отпускать: кадры по 0,5–1,5 секунды, склейки строго на бит музыки, к концу темп " +
        "нарастает. Живой звук почти выключить, ритм держит музыка. Только кадры, которые " +
        "работают сами по себе: действие, эмоции, движение; ничего статичного, пустого и " +
        "затянутого. На самых сильных кадрах — короткий резкий наезд. Сюжета нет: открыть " +
        "самым громким моментом, закончить вторым по силе.",
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb11",
    about: {
      ru: {
        name: "Для себя",
        description: "Личная память: по-честному и без спешки, не на показ.",
      },
      en: {
        name: "Just for me",
        description: "A personal memory: honest and unhurried, not for show.",
      },
    },
    settings: {
      targetSeconds: 90,
      dimensions: LANDSCAPE,
      musicIds: [
        musicMediaId("thinking-of-home.mp3"),
        musicMediaId("these-nights.mp3"),
        musicMediaId("sweet-september.mp3"),
        musicMediaId("day-dreamin-with-u.mp3"),
      ],
      prompt:
        "Ролик для себя, не на показ: сохранить событие таким, каким оно было. Порядок по ходу " +
        "съёмки, каждый кадр держать столько, сколько нужно, чтобы вспомнить момент — 3–6 " +
        "секунд. Не резать то, что дорого, даже если рядом есть кадр красивее. Живой звук и " +
        "разговоры сохранить, музыку держать тихо и только фоном. Никаких наездов и нарядных " +
        "переходов: простые склейки. Пропустить пустые и повторяющиеся кадры, но не выбрасывать " +
        "ничего характерного.",
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02",
    about: {
      ru: {
        name: "Тизер",
        description: "Зацепить с первых секунд и не показать главного.",
      },
      en: {
        name: "Teaser",
        description: "Hook from the first seconds and never show the payoff.",
      },
    },
    settings: {
      targetSeconds: 30,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("i-wont-surrender.mp3"),
        musicMediaId("epical-drums-01.mp3"),
        musicMediaId("epical-drums-05.mp3"),
      ],
      prompt:
        "Интрига: начать с одной цепляющей детали и вести к нарастанию. Чем дальше, тем " +
        "короче кадры и резче склейки, в конце кульминация под музыку. Главное не " +
        "показывать целиком и не выдавать финал. Живой звук — короткими акцентами, ведёт " +
        "музыка.",
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb12",
    about: {
      ru: {
        name: "Блуперс",
        description: "Неудачные дубли, нелепые лица и моменты не туда — под весёлую музыку.",
      },
      en: {
        name: "Bloopers",
        description: "Failed takes, silly faces and moments going wrong, on cheerful music.",
      },
    },
    settings: {
      targetSeconds: 40,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("bob.mp3"),
        musicMediaId("fun-and-games.mp3"),
        musicMediaId("kidding-around.mp3"),
      ],
      prompt:
        "Смешное и неловкое, если оно есть в материале: провалы, неудачные дубли, нелепые " +
        "лица, кто-то не туда посмотрел или влез в кадр. Искать нелепость и неожиданность, а " +
        "не красоту: идеальный кадр сюда не нужен. Коротко и резко: 1–2 секунды, склейки встык, " +
        "на самом смешном — резкий наезд. Живой звук поднять там, где смех, вскрик или неловкая " +
        "тишина; музыка весёлая и лёгкая. Финальный кадр — самый нелепый.",
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb13",
    about: {
      ru: {
        name: "Друзьям",
        description: "Громко, грязно и весело: живой звук на полную.",
      },
      en: {
        name: "For the friends",
        description: "Loud, loose and fun: live sound turned up.",
      },
    },
    settings: {
      targetSeconds: 45,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("funkee-monkeee.mp3"),
        musicMediaId("funky-martian.mp3"),
        musicMediaId("this-our-year.mp3"),
        musicMediaId("c-b-p-d.mp3"),
      ],
      prompt:
        "Ролик для своих: громко, грязно и весело. Кадры по 1–2,5 секунды, склейки резкие, " +
        "ритм держат живой звук и музыка наравне. Живой звук поднять до максимума там, где " +
        "смех и крик; музыку не глушить. Показать всех, кто был, никого не забыть. Порядок — " +
        "как шло событие: начало, разгар, самый угарный момент в конце. Никакой " +
        "сентиментальности и долгих планов.",
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb14",
    about: {
      ru: {
        name: "Коротко",
        description: "Самое главное за пятнадцать секунд.",
      },
      en: {
        name: "Short",
        description: "The essence in fifteen seconds.",
      },
    },
    settings: {
      targetSeconds: 15,
      dimensions: PORTRAIT,
      musicIds: [
        musicMediaId("follow-me-home.mp3"),
        musicMediaId("positive-energy.mp3"),
        musicMediaId("sounds-good.mp3"),
      ],
      prompt:
        "Очень коротко: пятнадцать секунд, не больше. Пять-восемь лучших кадров по 1–2 " +
        "секунды, склейки на бит, без переходов и пауз. Начать с самого сильного кадра и " +
        "закончить не менее сильным. Живой звук — только на одном-двух акцентах (смех, крик, " +
        "аплодисменты), остальное держит музыка. Каждый кадр должен что-то показывать: " +
        "ничего лишнего и ничего статичного.",
    },
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb04",
    about: {
      ru: {
        name: "Фильм",
        description: "Полная история события: начало, развитие, финал.",
      },
      en: {
        name: "Film",
        description: "The full story of the event: beginning, middle, ending.",
      },
    },
    settings: {
      targetSeconds: 120,
      dimensions: LANDSCAPE,
      musicIds: [
        musicMediaId("drifting-pines.mp3"),
        musicMediaId("we-will-get-it.mp3"),
        musicMediaId("a-new-life.mp3"),
        musicMediaId("lifes-a-movie.mp3"),
      ],
      prompt:
        "Настоящая история с дугой: начать с общего плана или тихой детали, пройти через " +
        "событие, дать реакциям подышать, закончить сильным спокойным кадром. Кадры по 3–6 " +
        "секунд, дольше, если момент того стоит. Живой звук и речь — там, где они несут " +
        "историю, в остальном музыка. Наезды и наплывания мягкие, быстрой резки нет.",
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
