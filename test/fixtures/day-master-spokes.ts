/**
 * 十日主专页（`/day-master/<slug>`）的**手写文案**。
 *
 * 分工（重要，别混）：
 *   - 本文件只放"人写的部分"：H1/meta/answer-first 首段/该日主的性格读法/常见误读/FAQ；
 *   - 一切**表与数字**（十神映射、藏干扎根、示例盘的干支与五行计数）都由引擎实算，
 *     在页面构建期生成 —— 见 `src/app/day-master/[master]/page.tsx` 与 `reference.tsx`。
 * 理由是 A0 立下的规矩：引擎能算的绝不手抄，手抄的迟早与引擎不一致。
 *
 * 示例盘的安排（10 页共用一条设计）：
 *   日柱每天走一步，所以**连续 10 天恰好走完十个天干**。本项目取 1990-01-30 → 1990-02-08，
 *   中间那 1990-02-04 正是全站基准示例（庚 Yang Metal）。这段还横跨了 1990 年立春的精确时刻
 *   （02-04 10:14）—— 本页示例统一用 10:00 出生，于是 01-30…02-04 六天在立春前（年柱 己巳、
 *   起运逆排），02-05…02-08 四天在立春后（年柱 庚午、起运顺排）。不是设计的，是历法给的。
 *   不变量由 engine selftest M 组钉死。
 */
import type { Gan, WuXing } from '@/engine/constants.ts';

export interface DayMasterSpoke {
  gan: Gan;
  /** URL 段：正好等于搜索词里的说法（"bazi day master yang wood"） */
  slug: string;
  en: string;
  pinyin: string;
  element: WuXing;
  polarity: 'Yang' | 'Yin';
  /** 意象（与 content.ts 的 DAY_MASTERS 同源，这里再写一遍是为了本文件自洽） */
  image: string;
  /** 该页示例盘的出生日期（1990-01-30 → 1990-02-08 连续十天之一） */
  exampleDate: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  lead: string;
  shortVersion: string;
  shortVersionNote: string;
  /** "What X means as a day master" 正文（两段） */
  read: string[];
  /** 藏干扎根说明（地支由引擎给出，解释由人写） */
  rootNote: string;
  /** "The common misreading" 正文 */
  misread: string[];
  faq: { q: string; a: string }[];
}

export const DAY_MASTER_SPOKES: DayMasterSpoke[] = [
  /* ---------------------------------------------------------------- 甲 */
  {
    gan: '甲',
    slug: 'yang-wood',
    en: 'Yang Wood',
    pinyin: 'Jiǎ',
    element: '木',
    polarity: 'Yang',
    image: 'the tall tree',
    exampleDate: '1990-02-08',
    h1: 'Yang Wood Day Master (甲木) in BaZi',
    metaTitle: 'Yang Wood Day Master (甲木) — Meaning in BaZi',
    metaDescription:
      'A Yang Wood day master (甲) is the tall tree: growth with a direction. What 甲 means, how every other stem is named against it, and where it hides.',
    lead: '甲 is yang wood — the tall tree. It is read as growth that has already chosen a direction: structure, principle, and a preference for going straight through an obstacle rather than around it. If your day pillar begins with 甲, this is the one character every other part of your chart is measured against.',
    shortVersion: '甲 is wood at its most structural — a trunk, not a vine.',
    shortVersionNote:
      'A day master is a starting point, not a verdict. 甲 is one character out of eight, and the other seven decide how it reads.',
    read: [
      'There are ten heavenly stems and 甲 is the first. Each stem fixes an element and a polarity, and 甲 is wood at yang: the tree, the beam, the upright trunk. The classical image is not decoration — it is a compression of behaviour. A tree grows upward and outward at the same time, it needs ground it can stay in, and it does not bend to accommodate a wall.',
      'Wood has two stems and the contrast between them is deliberate. 乙 is the vine and the grass, which survives by taking whatever route is already open. 甲 does not work that way: faced with a wall it goes over or through, and the classical reading is that it would rather be cut than curve. That is the trade-off inside the image — the same inflexibility that reads as integrity also reads as stubbornness, depending on what the rest of the chart does with it.',
    ],
    rootNote:
      '甲 turns up inside two branches: 寅, where it is the primary hidden stem, and 亥, where it is the middle one. So a chart whose visible characters never mention yang wood can still be carrying it underneath — which is why hidden stems are read rather than ignored.',
    misread: [
      'The usual mistake is to read "tree" as "solid and dependable". The image is about direction, not stability: 甲 describes a chart that wants to move along the line it has chosen. Two 甲 day masters may be patient or impatient, generous or austere — that comes from the other seven characters, not from the stem.',
    ],
    faq: [
      {
        q: 'What does a Yang Wood day master mean?',
        a: '甲 is wood at the yang pole: the trunk rather than the vine. In practice it means the chart is read for direction and structure first — where does this growth point, and what is it planted in. It is a starting material for a reading, not a character description of a person.',
      },
      {
        q: 'Is 甲 strong because it is yang?',
        a: 'No. Yang and yin are a polarity, not a strength scale. 甲 and 乙 are both wood and neither is inherently stronger; whether a chart is "strong" in the classical sense depends on the month of birth, the roots in the branches and the support the whole chart supplies — a judgement we print the inputs for rather than a score.',
      },
      {
        q: 'How do I know whether my day master is 甲?',
        a: 'Look at the heavenly stem of your day pillar — the third pillar. In 甲辰 the day master is 甲. The day pillar advances one step per calendar day with no gaps, so your birth date alone is enough to determine it; the birth time is not needed.',
      },
      {
        q: 'Does a 甲 day master need water?',
        a: 'Water generates wood, so in the classical cycle water is what feeds 甲 — but "needs" is the wrong question to answer mechanically. Whether a chart wants more water depends on the season, the roots and the relative weight of everything else. That is the useful-god question, and it is exactly where published schools disagree, so we do not print an answer.',
      },
    ],
  },

  /* ---------------------------------------------------------------- 乙 */
  {
    gan: '乙',
    slug: 'yin-wood',
    en: 'Yin Wood',
    pinyin: 'Yǐ',
    element: '木',
    polarity: 'Yin',
    image: 'the vine',
    exampleDate: '1990-01-30',
    h1: 'Yin Wood Day Master (乙木) in BaZi',
    metaTitle: 'Yin Wood Day Master (乙木) — Meaning in BaZi',
    metaDescription:
      'A Yin Wood day master (乙) is the vine: growth by adaptation. What 乙 means, why it is not "weaker" than 甲, and how the ten gods are named against it.',
    lead: '乙 is yin wood — the vine, the grass, the climbing plant. It is read as growth by adaptation: resilience, relationship, and a habit of taking the route that is already open rather than forcing a new one. If your day pillar begins with 乙, this is the character the whole chart is described relative to.',
    shortVersion: 'Where 甲 is a trunk, 乙 is what grows around things.',
    shortVersionNote:
      'Yin is not a downgrade. 乙 is a different strategy for the same element, not a weaker version of 甲.',
    read: [
      '乙 is wood in its yin form: pliable, surface-seeking, structurally light. The classical images are the vine, the blade of grass, the flower and the climbing plant, and they share one trait — none of them stands up by being rigid. They stand up by attaching to something that already stands.',
      'Against 甲 the contrast is the point. 甲 grows along a line it chose; 乙 grows along a line that was available. Classical practice reads that as social intelligence, the ability to find the opening, and also as a chart that is shaped more readily by its environment. Neither reading is a compliment or a criticism — they are two strategies for the same element.',
    ],
    rootNote:
      '乙 appears inside three branches: 卯, where it is the primary hidden stem, and 辰 and 未, where it is a secondary one. Yin wood is therefore easy to carry invisibly — a chart can hold it without showing a single 乙 on the surface.',
    misread: [
      '"Vine" gets read as "weak", and that is a mistake with consequences: it makes people treat 乙 charts as fragile and read every difficult luck pillar as a threat. 乙 is a chart that reads its surroundings before committing. What it is genuinely short of is not strength but something to climb — and that is a statement about the whole chart, not about the stem.',
    ],
    faq: [
      {
        q: 'What does a Yin Wood day master mean?',
        a: '乙 is wood at the yin pole: the vine rather than the trunk. The chart is read for adaptability and connection first — what is this growth attached to, and what does it do when there is nothing to attach to. It describes the starting material of a chart, not a personality type.',
      },
      {
        q: 'Is a 乙 day master weaker than a 甲 day master?',
        a: 'No — that is a common misreading of polarity. 甲 and 乙 are both wood; they differ in orientation, not in quantity. Classical strength judgements are about whether the month of birth, the roots and the rest of the chart supply more than they drain, and that assessment is made per chart, not per stem.',
      },
      {
        q: 'Why is 乙 found in so many branches?',
        a: 'Because the branches carry hidden stems, and yin wood appears as a secondary one in 辰 and 未 in addition to being the primary stem of 卯. Those are the transitional earth branches at the end of spring and summer, which is why a small amount of wood is classically said to survive inside them.',
      },
      {
        q: 'Can I have 乙 as my day master without knowing my birth time?',
        a: 'Yes. The day pillar changes at midnight rather than at an hour boundary, so a birth anywhere between 00:00 and 22:59 on a given date resolves to exactly one day master. Only a birth between 23:00 and 23:59 needs care, because that hour belongs to the next day’s 子 hour.',
      },
    ],
  },

  /* ---------------------------------------------------------------- 丙 */
  {
    gan: '丙',
    slug: 'yang-fire',
    en: 'Yang Fire',
    pinyin: 'Bǐng',
    element: '火',
    polarity: 'Yang',
    image: 'the sun',
    exampleDate: '1990-01-31',
    h1: 'Yang Fire Day Master (丙火) in BaZi',
    metaTitle: 'Yang Fire Day Master (丙火) — Meaning in BaZi',
    metaDescription:
      'A Yang Fire day master (丙) is the sun: light without a target. What 丙 means, how it differs from 丁, and how the ten gods are named against it.',
    lead: '丙 is yang fire — the sun. It is the most outwardly visible of the ten stems: light that falls on everything rather than on one chosen thing. If your day pillar begins with 丙, this is the character the rest of your chart is measured against.',
    shortVersion: '丙 is fire without an aim — light cast on everything at once.',
    shortVersionNote:
      'The sun image cuts both ways in classical practice: reach and consistency come with the fact that nothing is singled out.',
    read: [
      '丙 is fire at yang: the sun, the large flame, daylight itself. Where the other nine stems can be read as a thing with a boundary, 丙 is read as an emission — it is defined by what it reaches rather than by what it is. Classical texts pair it with visibility: reputations, public roles, warmth that arrives without being asked for.',
      '丁 is its counterpart and the contrast is instructive. 丁 is the lamp or the candle: fire with an intention, pointed at one thing. 丙 has no target. The practical reading is that 丙 charts are read for range and presence, and for the corresponding difficulty — the sun does not get to be selective about what it illuminates.',
    ],
    rootNote:
      '丙 appears inside two branches: 巳, where it is the primary hidden stem, and 寅, where it is a secondary one. So yang fire can be present in a chart that never shows a 丙 on the surface — worth knowing, because the branch it hides in also carries wood, which is what produces it.',
    misread: [
      'The sun image gets read as "extrovert", which is too narrow and too personal. 丙 is a statement about visibility, not about temperament: it describes a chart whose energies are read in public terms. A 丙 day master can be withdrawn — what the stem actually predicts is that things tend to become visible, whether or not the person wants them to.',
    ],
    faq: [
      {
        q: 'What does a Yang Fire day master mean?',
        a: '丙 is fire at the yang pole: the sun rather than the lamp. The chart is read for reach and visibility first — what does this energy fall on, and what does it cost to be seen. It is a classical image of a starting material, not a description of an individual.',
      },
      {
        q: 'What is the difference between 丙 and 丁?',
        a: 'Direction. 丁 is fire with a target — the lamp, the candle, attention concentrated on one thing. 丙 is fire with no target — the sun, which lights everything in range. Same element, opposite polarity, and the two are read as different kinds of energy rather than different amounts.',
      },
      {
        q: 'Is 丙 always a good thing to have in a chart?',
        a: 'Not in itself. Classical practice treats fire in a chart the way it treats any other element: it depends on the season and on the day master. A summer 丙 chart and a winter 丙 chart are not read alike, and a site that tells you an element is simply "good" or "bad" has skipped the part that matters.',
      },
      {
        q: 'Where does 丙 appear if it is not the day master?',
        a: 'As a stem in any of the other three pillars, or hidden inside 巳 and 寅. When it is not the day master it is named by its relationship to the day master instead — a 丙 seen from 甲 is an Eating God, from 庚 it is Seven Killings. Our ten gods calculator names it for your own chart.',
      },
    ],
  },

  /* ---------------------------------------------------------------- 丁 */
  {
    gan: '丁',
    slug: 'yin-fire',
    en: 'Yin Fire',
    pinyin: 'Dīng',
    element: '火',
    polarity: 'Yin',
    image: 'the lamp',
    exampleDate: '1990-02-01',
    h1: 'Yin Fire Day Master (丁火) in BaZi',
    metaTitle: 'Yin Fire Day Master (丁火) — Meaning in BaZi',
    metaDescription:
      'A Yin Fire day master (丁) is the lamp: fire with an aim. What 丁 means, why it is not a dimmer 丙, and how the ten gods are named against it.',
    lead: '丁 is yin fire — the lamp, the candle, the hearth. It is fire with an intention: attention pointed at one thing at a time rather than spread over everything. If your day pillar begins with 丁, this is the character every other part of your chart is described relative to.',
    shortVersion: '丁 is fire that has chosen a target — small, deliberate, and hard to ignore.',
    shortVersionNote:
      'Classical practice treats 丁 as concentrated rather than lesser: the candle is read as more decisive than the daylight it is compared to.',
    read: [
      '丁 is fire at yin: the lamp, the candle, the fire in a hearth. Its defining feature is not size but aim. Light with a target behaves differently from light with none — it can be kept alive in a small space, it is steady where the sun is periodic, and it is read as focus, selective warmth and quiet intensity.',
      'Compared with 丙, the reading is often described as sharper. A lamp in a bright room is nothing; a lamp in a dark room is the only thing. Classical practice reads 丁 charts as sensitive to circumstance in exactly that way: the same chart reads very differently depending on whether the rest of it provides contrast or washes it out.',
    ],
    rootNote:
      '丁 appears inside three branches: 午, where it is the primary hidden stem, and 未 and 戌, where it is a secondary one. Those last two are transitional earth branches at the end of summer and autumn, which is why classical practice says a little fire survives inside them.',
    misread: [
      'The most common error is to read 丁 as "less fire" — a dimmer version of 丙. Polarity is not intensity. 丁 is read as the more concentrated of the two, and the classical claim is the opposite of instinct: a candle can be the decisive light in a room where the sun is only general illumination.',
    ],
    faq: [
      {
        q: 'What does a Yin Fire day master mean?',
        a: '丁 is fire at the yin pole: the lamp rather than the sun. The chart is read for focus and selective warmth — where attention is directed, and how it behaves when there is nothing to contrast against. It is a starting material for a reading, not a personality verdict.',
      },
      {
        q: 'Why is 丁 called "the lamp"?',
        a: 'Because the classical image captures aimed light: it can be carried, kept alive in a small space, and made steady. It also captures dependence on circumstance — a lamp matters in a dark room and is invisible in a bright one, which is the same kind of conditional statement classical practice makes about charts.',
      },
      {
        q: 'Is a 丁 day master meant to be reserved?',
        a: 'Not necessarily. The image describes how the chart’s fire behaves, not how a person talks at parties. Focused intensity can express itself as reserve or as single-mindedness; which one shows up is decided by the other seven characters and by the luck pillars, not by the stem alone.',
      },
      {
        q: 'Where else can 丁 appear in my chart?',
        a: 'As a stem in any other pillar, or hidden inside 午, 未 and 戌. When it is not the day master, it is named by its relation to the day master — 丁 seen from 庚 is a Direct Officer, from 壬 a Direct Wealth. The ten gods calculator names all of them for your own chart.',
      },
    ],
  },

  /* ---------------------------------------------------------------- 戊 */
  {
    gan: '戊',
    slug: 'yang-earth',
    en: 'Yang Earth',
    pinyin: 'Wù',
    element: '土',
    polarity: 'Yang',
    image: 'the mountain',
    exampleDate: '1990-02-02',
    h1: 'Yang Earth Day Master (戊土) in BaZi',
    metaTitle: 'Yang Earth Day Master (戊土) — Meaning in BaZi',
    metaDescription:
      'A Yang Earth day master (戊) is the mountain: mass and stability. What 戊 means, how it differs from 己, and the ten gods named against it.',
    lead: '戊 is yang earth — the mountain, the high ground, the dry bank. It is read as mass and stability: the thing other things get built on. If your day pillar begins with 戊, this is the character the rest of your chart is measured against.',
    shortVersion: '戊 is earth as structure — what everything else stands on.',
    shortVersionNote:
      'Earth is the element with four branches (辰 戌 丑 未), which is why 戊 is read as a chart that has somewhere to be rather than a chart that moves.',
    read: [
      '戊 is earth at yang: the mountain, the plateau, the raised bank of a river. Every other element is legible as a thing in motion or a thing that grows; 戊 is the surface those things happen on. Classical practice reads it as reliability, endurance and the willingness to hold a position — and treats the corresponding cost honestly, which is immobility.',
      '己 is its counterpart: the field, the soil in the pot, the earth that is worked. The difference is one of function rather than quantity. 己 provides conditions for things to grow in; 戊 provides the ground they stand on. In practice 戊 charts are read for weight and 己 charts for cultivation, and both are read with the season attached — earth is the element most obviously altered by the month it is born in.',
    ],
    rootNote:
      '戊 appears inside five branches — 寅, 辰, 巳, 申 and 戌 — more than any other stem. That is why earth is described as carried by the transitions: it is scattered through the branches that end each season, rather than concentrated in one.',
    misread: [
      '"Mountain" gets read as immovable, and people then read every luck pillar that moves the chart as bad news. Classical practice treats 戊 as needing an outlet: a mountain with nothing draining it is not stability, it is accumulation. The stem says the chart holds ground; it does not say the chart should never leave it.',
    ],
    faq: [
      {
        q: 'What does a Yang Earth day master mean?',
        a: '戊 is earth at the yang pole: the mountain rather than the field. The chart is read for weight and endurance — what it holds, and how it behaves under load. It describes a starting material, not a fixed temperament.',
      },
      {
        q: 'Why does earth have four branches?',
        a: 'Because 辰 戌 丑 未 sit at the end of each season and are classified as earth rather than as the season they close. That is also why earth is described as the element of transitions, and why the month of birth matters more for earth day masters than for most.',
      },
      {
        q: 'Is 戊 supposed to be unambitious?',
        a: 'No — that is a misreading of the stability image. Classical practice reads 戊 as a chart that accumulates and holds rather than one that moves quickly, and it treats the need for motion as coming from the rest of the chart. Wood, in particular, is what turns earth into something that produces.',
      },
      {
        q: 'What generates 戊, and what does 戊 generate?',
        a: 'Fire generates earth (ash, and the classical claim that heat creates soil), so a 丙 or 丁 in the chart is a Resource relative to 戊. Earth generates metal, so 庚 and 辛 are Output. Both relationships are shown in full on this page, computed against your day master rather than quoted.',
      },
    ],
  },

  /* ---------------------------------------------------------------- 己 */
  {
    gan: '己',
    slug: 'yin-earth',
    en: 'Yin Earth',
    pinyin: 'Jǐ',
    element: '土',
    polarity: 'Yin',
    image: 'the field',
    exampleDate: '1990-02-03',
    h1: 'Yin Earth Day Master (己土) in BaZi',
    metaTitle: 'Yin Earth Day Master (己土) — Meaning in BaZi',
    metaDescription:
      'A Yin Earth day master (己) is the field: earth that is worked. What 己 means, why it is the most accommodating of the ten, and the ten gods.',
    lead: '己 is yin earth — the field, the garden soil, the earth in a pot. It is read as cultivation: patience, accommodation, and giving other things the conditions they need to grow. If your day pillar begins with 己, this is the character the rest of your chart is measured against.',
    shortVersion: '己 is the most accommodating of the ten stems — and that is a description, not a compliment.',
    shortVersionNote:
      'What makes 己 flexible is the same thing that makes it easy to overlook: it is read by what it produces, not by what it is.',
    read: [
      '己 is earth at yin: the worked field, the loam, the soil in a container. Unlike 戊, which is the ground things stand on, 己 is the medium things grow in. Classical practice reads it as receptivity and patience — a chart that adapts its conditions to whatever it is carrying.',
      'The cost inside the image is legitimate and classical texts do not hide it. Soil is defined by what it grows; a 己 chart with nothing planted in it reads as untapped rather than as stable. This is why 己 is often read alongside wood: wood is what turns a field into a harvest, and its absence is more noticeable here than in most charts.',
    ],
    rootNote:
      '己 appears inside three branches: 丑 and 未, where it is the primary hidden stem, and 午, where it is a secondary one. So yin earth is concentrated in the transitional branches at the end of winter and summer rather than in one seasonal position.',
    misread: [
      '己 is frequently read as "weak earth" next to 戊, which misses the point. They are not the same thing in different sizes; one is a surface and the other is a medium. The real risk with 己 is not weakness but vagueness — a chart that takes the shape of its contents can be described accurately without ever being described specifically.',
    ],
    faq: [
      {
        q: 'What does a Yin Earth day master mean?',
        a: '己 is earth at the yin pole: the field rather than the mountain. The chart is read for cultivation and adaptability — what it is growing, and whose conditions it is providing. It is a classical starting material, not a personality result.',
      },
      {
        q: 'Is 己 weaker than 戊?',
        a: 'No. 戊 is a surface and 己 is a medium; the polarity describes orientation, not size. Classical strength judgements look at the month of birth, the roots in the branches and the balance of support and drain — all of which we print as raw counts instead of collapsing into a score.',
      },
      {
        q: 'Why is 己 associated with being overlooked?',
        a: 'Because soil is read by its yield. The classical image is a medium rather than an object, so a 己 chart with strong output reads clearly and one without a crop reads blankly. That is a statement about the whole chart, and it is the reason 己 is usually discussed together with what the chart produces.',
      },
      {
        q: 'What does 己 relate to in the ten gods?',
        a: 'Fire generates earth, so 丙 and 丁 are Resource. Earth generates metal, so 庚 and 辛 are Output. What 己 produces and what it controls are both listed on this page, computed against 己 rather than quoted — change the day master and every one of those ten names changes.',
      },
    ],
  },

  /* ---------------------------------------------------------------- 庚 */
  {
    gan: '庚',
    slug: 'yang-metal',
    en: 'Yang Metal',
    pinyin: 'Gēng',
    element: '金',
    polarity: 'Yang',
    image: 'the blade',
    exampleDate: '1990-02-04',
    h1: 'Yang Metal Day Master (庚金) in BaZi',
    metaTitle: 'Yang Metal Day Master (庚金) — Meaning in BaZi',
    metaDescription:
      'A Yang Metal day master (庚) is the blade: material made useful by being worked. What 庚 means, how it differs from 辛, and the ten gods named against it.',
    lead: '庚 is yang metal — the blade, the raw ore, the axe. It is read as material that becomes useful by being worked: directness, decisiveness, and a low tolerance for ambiguity. If your day pillar begins with 庚, this is the character the rest of your chart is measured against.',
    shortVersion: '庚 is metal before it is finished — valued for what it can be put to, not for polish.',
    shortVersionNote:
      'This page carries the site-wide worked example, 4 February 1990, Taipei. It is the only day master of the ten whose example is also the example used on the methodology page.',
    read: [
      '庚 is metal at yang: iron ore, a blade, an axe, the raw bar rather than the finished ornament. The classical image carries two ideas at once — hardness and workability. Metal is the only element whose usefulness is entirely a function of what is done to it, and 庚 is read exactly that way: potential that wants a process.',
      '辛 is the counterpart: the jewel, the polished object, metal valued for quality and finish. The pair is the clearest example in the system of why polarity is not intensity. 庚 is read as force and bluntness, 辛 as precision and discernment — both are metal, and neither is the improved version of the other.',
    ],
    rootNote:
      '庚 appears inside two branches: 申, where it is the primary hidden stem, and 巳, where it is a secondary one. 巳 is a fire branch, which is the classical reason metal is described as being born inside fire — it is extracted rather than found ready-made.',
    misread: [
      'The blade image gets read as aggression, which is one step too far. Classical practice reads 庚 as intolerance of ambiguity — a preference for a decision over a discussion — and treats the sharpness as a property of the material rather than a prediction about behaviour. A 庚 chart with strong, well-placed output reads very differently from one without.',
    ],
    faq: [
      {
        q: 'What does a Yang Metal day master mean?',
        a: '庚 is metal at the yang pole: raw, hard and workable, read as directness and decisiveness. It is the starting material of a chart rather than a character description — what the chart does with that material is the reading.',
      },
      {
        q: 'What is the difference between 庚 and 辛?',
        a: 'Finish, not strength. 庚 is metal that becomes useful through being worked — ore, a blade, an axe. 辛 is metal valued for what it already is — a jewel, a finished edge. Same element, opposite polarity, read as two different things rather than two grades of one thing.',
      },
      {
        q: 'Why is 庚 used as the worked example on this site?',
        a: 'Because the example chart — 4 February 1990, 10:00, Taipei — has a day pillar of 庚子, and that date falls fourteen minutes before the exact moment of 立春. It demonstrates the year-boundary rule, the solar-month rule and true solar time in a single reproducible case, so every page can point at the same numbers.',
      },
      {
        q: 'Does 庚 need fire?',
        a: 'Fire controls metal, so in the classical cycle 丙 and 丁 are what acts on 庚 — and the tradition also says metal is drawn out of the earth by fire, which is why a completely fireless 庚 chart is read differently from one with some. Whether a specific chart "needs" more is the useful-god question, which we do not answer mechanically.',
      },
    ],
  },

  /* ---------------------------------------------------------------- 辛 */
  {
    gan: '辛',
    slug: 'yin-metal',
    en: 'Yin Metal',
    pinyin: 'Xīn',
    element: '金',
    polarity: 'Yin',
    image: 'the jewel',
    exampleDate: '1990-02-05',
    h1: 'Yin Metal Day Master (辛金) in BaZi',
    metaTitle: 'Yin Metal Day Master (辛金) — Meaning in BaZi',
    metaDescription:
      'A Yin Metal day master (辛) is the jewel: precision and finish. What 辛 means, why it is not a softer 庚, and how the ten gods are named against it.',
    lead: '辛 is yin metal — the jewel, the polished edge, the finished instrument. It is read as refinement and discernment: metal valued for what it already is rather than for what force can make of it. If your day pillar begins with 辛, this is the character the rest of your chart is measured against.',
    shortVersion: '辛 is metal after the work — read for quality, standards and selectivity.',
    shortVersionNote:
      'Classical practice treats 辛 as the more discriminating of the two metals: it is defined by what it refuses, not only by what it is.',
    read: [
      '辛 is metal at yin: the jewel, the fine blade, the tuned instrument. Where 庚 is read through a process — raw material that becomes useful when it is worked — 辛 is read through a standard. It is the stem most associated with quality judgements, taste and the ability to tell two similar things apart.',
      'The comparison to 庚 is where most confusion starts. 辛 is not "softer metal": it is the same element at the opposite pole, and the classical treatment gives it the sharper edge in a different sense. 庚 cuts through an argument; 辛 notices that the argument was badly made. Both are metal, and neither is the improved version of the other.',
    ],
    rootNote:
      '辛 appears inside three branches: 酉, where it is the primary hidden stem, and 丑 and 戌, where it is a secondary one. Both of those are transitional earth branches, which is the classical reason a small amount of worked metal is said to survive inside them.',
    misread: [
      '辛 gets read as delicate, and then every hard luck pillar is read as damage. The classical image is not fragility — it is specificity. A finished object is defined by tolerances, which is why 辛 charts are read for standards and for how they respond when the standard is not met. That is a sharper statement than "sensitive".',
    ],
    faq: [
      {
        q: 'What does a Yin Metal day master mean?',
        a: '辛 is metal at the yin pole: the jewel or the finished instrument, read as refinement and discernment. It describes the starting material of a chart — what the chart does with a preference for quality is the reading, and that depends on all eight characters.',
      },
      {
        q: 'Is 辛 a softer version of 庚?',
        a: 'No. Polarity is orientation, not intensity. 庚 is read as force that becomes useful through work; 辛 is read as a standard that is applied. Classical practice actually treats 辛 as the more discriminating of the two, which is not the same as either stronger or weaker.',
      },
      {
        q: 'Why does metal appear inside earth branches?',
        a: 'Because earth generates metal in the classical cycle, so the transitional earth branches 丑 and 戌 are said to carry a small amount of it — along with 酉, where 辛 is the primary hidden stem. This is a fixed mapping rather than an interpretation, and the table on this page is generated from it.',
      },
      {
        q: 'What controls 辛, and what does 辛 control?',
        a: 'Fire controls metal, so 丙 and 丁 are what act on 辛 — Direct Officer and Seven Killings respectively, since 丙 is opposite in polarity and 丁 is the same. Metal controls wood, so 甲 and 乙 are its Wealth. The full stem-by-stem map for 辛 is on this page.',
      },
    ],
  },

  /* ---------------------------------------------------------------- 壬 */
  {
    gan: '壬',
    slug: 'yang-water',
    en: 'Yang Water',
    pinyin: 'Rén',
    element: '水',
    polarity: 'Yang',
    image: 'the ocean',
    exampleDate: '1990-02-06',
    h1: 'Yang Water Day Master (壬水) in BaZi',
    metaTitle: 'Yang Water Day Master (壬水) — Meaning in BaZi',
    metaDescription:
      'A Yang Water day master (壬) is the ocean: the largest thing in a chart by volume. What 壬 means, how it differs from 癸, and the ten gods named against it.',
    lead: '壬 is yang water — the ocean, the great river, water in motion at scale. It is read as range and adaptability: the largest thing in a chart by volume, taking the shape of whatever contains it. If your day pillar begins with 壬, this is the character the rest of your chart is measured against.',
    shortVersion: '壬 is water that moves — defined by flow and by what it can carry.',
    shortVersionNote:
      'Water is the element most dependent on the month of birth: a winter 壬 and a summer 壬 are read as different propositions entirely.',
    read: [
      '壬 is water at yang: the ocean, the long river, the flood. Its defining property in classical practice is that it takes the shape of its container while remaining unchanged in substance — which is why 壬 is read as adaptability rather than as softness. It is also the stem most associated with movement: the ocean does not settle.',
      '癸 is the counterpart: rain, mist, dew, water that arrives quietly and gets into everything. The contrast is scale and mode. 壬 is read as capacity — what a chart can absorb and carry — and 癸 as penetration — what a chart can reach without being noticed. Water is the element where the two poles are least alike in texture.',
    ],
    rootNote:
      '壬 appears inside two branches: 亥, where it is the primary hidden stem, and 申, where it is a secondary one. Both are autumn and winter branches, which is why water is the element most obviously strengthened or starved by the month a chart is born in.',
    misread: [
      'The ocean image gets read as "emotional" or "unstable", neither of which is classical. The image is about volume and movement: 壬 is read for how much a chart can hold and how readily it changes direction. Whether that shows up as restlessness or as range is decided by the rest of the chart, and mostly by the season.',
    ],
    faq: [
      {
        q: 'What does a Yang Water day master mean?',
        a: '壬 is water at the yang pole: the ocean or the great river, read as range, movement and capacity. It is the starting material of a chart rather than a temperament, and how it reads depends on the month of birth and the other seven characters.',
      },
      {
        q: 'What is the difference between 壬 and 癸?',
        a: 'Scale and mode. 壬 is water at volume that takes the shape of its container; 癸 is water that arrives quietly — rain, mist, dew — and works by penetration rather than by mass. Same element, opposite polarity, and classical practice reads them as two very different energies.',
      },
      {
        q: 'Is a 壬 day master always in a strong chart?',
        a: 'No. Volume is not strength. A chart born in summer can carry 壬 and still be drained overall; we print the raw support and drain counts instead of a score, precisely because "strong enough" depends on how the month, the roots and the hidden stems are weighted — and published systems disagree on that weighting.',
      },
      {
        q: 'What does water relate to in the ten gods?',
        a: 'Metal generates water, so 庚 and 辛 are Resource relative to 壬. Water generates wood, so 甲 and 乙 are Output. What 壬 controls, and what controls 壬, are both listed in the computed table on this page — ten names that change the moment the day master changes.',
      },
    ],
  },

  /* ---------------------------------------------------------------- 癸 */
  {
    gan: '癸',
    slug: 'yin-water',
    en: 'Yin Water',
    pinyin: 'Guǐ',
    element: '水',
    polarity: 'Yin',
    image: 'the rain',
    exampleDate: '1990-02-07',
    h1: 'Yin Water Day Master (癸水) in BaZi',
    metaTitle: 'Yin Water Day Master (癸水) — Meaning in BaZi',
    metaDescription:
      'A Yin Water day master (癸) is the rain: it arrives quietly and gets into everything. What 癸 means, why it is not a weaker 壬, and its ten gods.',
    lead: '癸 is yin water — rain, mist, dew, groundwater. It is read as subtlety and persistence through softness: it does not move things by force, it gets into them. If your day pillar begins with 癸, this is the character every other part of your chart is described relative to.',
    shortVersion: '癸 is water that works by penetration rather than by volume.',
    shortVersionNote:
      'The ten stems’ smallest image carries the system’s largest claim: that arriving quietly is a mechanism, not an absence of one.',
    read: [
      '癸 is water at yin: rain, mist, dew, the water table. Classical practice reads it through penetration — it is the only stem whose image reaches everything without displacing anything. Rain does not push a landscape around; it gets into it, and then things grow on their own schedule.',
      '壬 is its counterpart, and the difference is not quantity. 壬 is read as volume and movement; 癸 is read as subtlety and reach. Neither is described as stronger, and the tradition is explicit that water is the element most dependent on timing — a 癸 chart born in winter and one born in summer are read as entirely different propositions.',
    ],
    rootNote:
      '癸 appears inside three branches: 子, where it is the primary hidden stem, and 丑 and 辰, where it is a secondary one. Those two are the transitional earth branches of winter and spring, which is why a trace of water is classically said to survive inside them.',
    misread: [
      '癸 is routinely read as the weakest of the ten stems, and that reading does the most damage of any in this list. The image is not smallness — it is a different mechanism. Rain is not a weak river; it is water that does not need to be a river in order to reach the roots of everything in the field.',
    ],
    faq: [
      {
        q: 'What does a Yin Water day master mean?',
        a: '癸 is water at the yin pole: rain, mist and groundwater, read as subtlety, persistence and reach. It describes the starting material of a chart, not a temperament — the reading depends on the month of birth and on the other seven characters.',
      },
      {
        q: 'Is 癸 the weakest day master?',
        a: 'No, and the framing is the problem. Polarity is orientation, not quantity, and strength in classical BaZi is a judgement about the whole chart — the month of birth, the roots in the branches and the balance of support and drain. Ranking the ten stems by strength is not something the tradition actually does.',
      },
      {
        q: 'Why is 癸 described as "getting into everything"?',
        a: 'Because the classical image is rain and dew rather than a river: water that reaches a surface without moving it. Read as a chart, that means influence that works by contact and accumulation, and it is why 癸 is usually discussed alongside what it nourishes rather than alongside what it can displace.',
      },
      {
        q: 'What generates 癸, and what does 癸 generate?',
        a: 'Metal generates water, so 庚 and 辛 are Resource relative to 癸. Water generates wood, so 甲 and 乙 are Output — Hurting Officer and Eating God respectively, since 甲 is opposite in polarity to 癸 and 乙 is the same. Every one of those relations is computed for your own chart on the ten gods page.',
      },
    ],
  },
];

export const DAY_MASTER_SLUGS: Record<Gan, string> = Object.fromEntries(
  DAY_MASTER_SPOKES.map((s) => [s.gan, s.slug]),
) as Record<Gan, string>;

export function spokeBySlug(slug: string): DayMasterSpoke | undefined {
  return DAY_MASTER_SPOKES.find((s) => s.slug === slug);
}

export function spokeByGan(gan: Gan): DayMasterSpoke {
  const s = DAY_MASTER_SPOKES.find((x) => x.gan === gan);
  if (!s) throw new Error(`no day-master spoke for ${gan}`);
  return s;
}
