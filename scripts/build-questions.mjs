import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const NAMED_ENTITIES = {
  quot: '"',
  apos: "'",
  amp: '&',
  lt: '<',
  gt: '>',
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  ldquo: '“',
  rdquo: '”',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  eacute: 'é',
  Eacute: 'É',
  egrave: 'è',
  ecirc: 'ê',
  euml: 'ë',
  aacute: 'á',
  agrave: 'à',
  acirc: 'â',
  auml: 'ä',
  aring: 'å',
  atilde: 'ã',
  iacute: 'í',
  igrave: 'ì',
  icirc: 'î',
  iuml: 'ï',
  oacute: 'ó',
  ograve: 'ò',
  ocirc: 'ô',
  ouml: 'ö',
  otilde: 'õ',
  oslash: 'ø',
  uacute: 'ú',
  ugrave: 'ù',
  ucirc: 'û',
  uuml: 'ü',
  Uuml: 'Ü',
  Ouml: 'Ö',
  Auml: 'Ä',
  ntilde: 'ñ',
  Ntilde: 'Ñ',
  ccedil: 'ç',
  Ccedil: 'Ç',
  szlig: 'ß',
  pound: '£',
  euro: '€',
  yen: '¥',
  cent: '¢',
  deg: '°',
  plusmn: '±',
  times: '×',
  divide: '÷',
  frac12: '½',
  frac14: '¼',
  frac34: '¾',
  sup2: '²',
  sup3: '³',
  micro: 'µ',
  prime: '′',
  Prime: '″',
  shy: '',
  lrm: '',
  rlm: '',
  reg: '®',
  copy: '©',
  trade: '™',
};

function decodeHtml(str) {
  if (!str || typeof str !== 'string') return '';
  let out = str;
  // Pass twice in case of double-encoded entities like &amp;quot;
  for (let pass = 0; pass < 2; pass++) {
    out = out
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
        const code = parseInt(hex, 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : _;
      })
      .replace(/&#([0-9]+);/g, (_, dec) => {
        const code = parseInt(dec, 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : _;
      })
      .replace(/&([a-zA-Z0-9]+);/g, (full, name) => {
        return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, name)
          ? NAMED_ENTITIES[name]
          : full;
      });
  }
  return out.replace(/\s+/g, ' ').trim();
}

function normalizeForDedup(qText) {
  return qText
    .toLowerCase()
    .replace(/['’‘"“”`.,?!:;()[\]{}\-–—/\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const REQUIRES_CHOICES_RE =
  /\b(which of the following|which of these|which one of these|which one of the following|all of the following|none of the following|not one of the following)\b/i;

// Exclude hyper-niche US-only local trivia while keeping global/major US knowledge (Presidents, Hollywood, NASA, major geography/politics)
const HYPER_US_NICHE_RE =
  /\b(ncaa|college football|heisman trophy|march madness|minor league baseball|arena football|nascar cup|american idol season|jeopardy! host|us interstate|interstate highway \d+|zip code \d+|area code \d+|state bird of|state flower of|state motto of|state tree of)\b/i;

const POLITICS_TAGS = new Set([
  'topic:politics',
  'topic:uk-politics',
  'topic:us-politics',
  'topic:political-ideologies',
  'person:uk-prime-ministers',
  'person:us-presidents',
  'event:elections',
  'org:political-parties',
  'org:united-nations',
]);

const TECH_TAGS = new Set([
  'science:technology',
  'science:computing',
  'science:inventions',
  'org:tech-companies',
  'topic:video-games',
  'org:video-game-companies',
  'science:the-internet',
  'science:consumer-electronics',
  'topic:internet-culture',
]);

const EXCLUDED_TAGS = new Set([
  'sport:college-football',
  'sport:college-basketball',
  'org:ncaa',
]);

function mapTtaCategory(rawCat, tags = []) {
  for (const t of tags) {
    if (POLITICS_TAGS.has(t)) return 'politics';
  }
  for (const t of tags) {
    if (TECH_TAGS.has(t)) return 'technology_and_gaming';
  }
  switch (rawCat) {
    case 'general_knowledge':
      return 'general_knowledge';
    case 'science':
      return 'science_and_nature';
    case 'history':
      return 'history';
    case 'geography':
      return 'geography';
    case 'music':
      return 'music';
    case 'film_and_tv':
      return 'film_and_tv';
    case 'sport_and_leisure':
      return 'sport_and_leisure';
    case 'arts_and_literature':
      return 'arts_and_literature';
    case 'food_and_drink':
      return 'food_and_drink';
    case 'society_and_culture':
      return 'society_and_culture';
    default:
      return 'general_knowledge';
  }
}

function mapOpenTdbCategory(rawCat, questionText) {
  if (rawCat === 'Entertainment: Japanese Anime & Manga') return null; // skip niche anime category
  if (/\b(prime minister|parliament|president|election|senator|political party|chancellor|brexit|house of commons|congress)\b/i.test(questionText) && (rawCat === 'History' || rawCat === 'General Knowledge')) {
    return 'politics';
  }
  switch (rawCat) {
    case 'General Knowledge':
      return 'general_knowledge';
    case 'Science & Nature':
    case 'Animals':
    case 'Science: Mathematics':
      return 'science_and_nature';
    case 'History':
      return 'history';
    case 'Geography':
      return 'geography';
    case 'Politics':
      return 'politics';
    case 'Entertainment: Music':
    case 'Entertainment: Musicals & Theatres':
      return 'music';
    case 'Entertainment: Film':
    case 'Entertainment: Television':
    case 'Entertainment: Cartoon & Animations':
      return 'film_and_tv';
    case 'Sports':
    case 'Vehicles':
    case 'Entertainment: Board Games':
      return 'sport_and_leisure';
    case 'Entertainment: Books':
    case 'Art':
    case 'Entertainment: Comics':
      return 'arts_and_literature';
    case 'Mythology':
    case 'Celebrities':
      return 'society_and_culture';
    case 'Science: Computers':
    case 'Science: Gadgets':
    case 'Entertainment: Video Games':
      return 'technology_and_gaming';
    default:
      return 'general_knowledge';
  }
}

async function fetchJsonWithRetry(url, retries = 3) {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const res = await fetch(url);
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (attempt === retries - 1) throw err;
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  return [];
}

async function main() {
  const seenTextHashes = new Set();
  const seenIds = new Set();
  const finalQuestions = [];

  function tryAddQuestion({ id, category, difficulty, question, correctAnswer, incorrectAnswers }) {
    const q = decodeHtml(question);
    const a = decodeHtml(correctAnswer);
    const inc = (incorrectAnswers || []).map(decodeHtml).filter(Boolean);

    if (!q || !a || inc.length !== 3) return false;
    if (!['easy', 'medium', 'hard'].includes(difficulty)) return false;

    // Ensure all 4 choices are distinct
    const choiceSet = new Set([a.toLowerCase(), ...inc.map((x) => x.toLowerCase())]);
    if (choiceSet.size !== 4) return false;

    // Filter hyper-niche US-only items
    if (HYPER_US_NICHE_RE.test(q)) return false;

    // Filter food questions if miscategorized? Actually OpenTDB has some food questions in General Knowledge!
    let finalCat = category;
    if (
      finalCat === 'general_knowledge' &&
      /\b(ingredient|cuisine|dish|cheese|wine|cocktail|whisky|whiskey|beer|chocolate|pasta|fruit|vegetable|spice|culinary|recipe|dessert|pastry)\b/i.test(q)
    ) {
      finalCat = 'food_and_drink';
    }

    const norm = normalizeForDedup(q);
    if (norm.length < 10 || seenTextHashes.has(norm) || seenIds.has(id)) return false;

    seenTextHashes.add(norm);
    seenIds.add(id);

    const item = {
      id,
      c: finalCat,
      d: difficulty,
      q,
      a,
      i: inc,
    };
    if (REQUIRES_CHOICES_RE.test(q) || /\b(all of the above|none of the above)\b/i.test([a, ...inc].join(' '))) {
      item.rc = 1;
    }
    finalQuestions.push(item);
    return true;
  }

  console.log('1/3 Fetching Politics & Tech tagged questions from The Trivia API (UK + Global)...');
  const specialTagGroups = [
    [...POLITICS_TAGS].join(','),
    [...TECH_TAGS].join(','),
  ];

  for (const tagParam of specialTagGroups) {
    for (const diff of ['easy', 'medium', 'hard']) {
      for (let pass = 0; pass < 8; pass++) {
        const url = `https://the-trivia-api.com/v2/questions?limit=50&tags=${encodeURIComponent(tagParam)}&difficulties=${diff}&regions=GB&types=text_choice`;
        const items = await fetchJsonWithRetry(url);
        let added = 0;
        for (const item of items) {
          if ((item.tags || []).some((t) => EXCLUDED_TAGS.has(t))) continue;
          const ok = tryAddQuestion({
            id: `tta_${item.id}`,
            category: mapTtaCategory(item.category, item.tags),
            difficulty: item.difficulty,
            question: item.question?.text,
            correctAnswer: item.correctAnswer,
            incorrectAnswers: item.incorrectAnswers,
          });
          if (ok) added++;
        }
        if (added < 3) break;
      }
    }
  }
  console.log(`   Collected ${finalQuestions.length} special-tag questions so far.`);

  console.log('2/3 Fetching all 10 base categories × 3 difficulties from The Trivia API (regions=GB)...');
  const ttaCategories = [
    'general_knowledge',
    'science',
    'history',
    'geography',
    'music',
    'film_and_tv',
    'sport_and_leisure',
    'arts_and_literature',
    'food_and_drink',
    'society_and_culture',
  ];

  const buckets = [];
  for (const cat of ttaCategories) {
    for (const diff of ['easy', 'medium', 'hard']) {
      buckets.push({ cat, diff });
    }
  }

  // Run buckets with polite concurrency of 3
  let bucketIdx = 0;
  async function worker() {
    while (bucketIdx < buckets.length) {
      const current = buckets[bucketIdx++];
      for (let pass = 0; pass < 14; pass++) {
        const url = `https://the-trivia-api.com/v2/questions?limit=50&categories=${current.cat}&difficulties=${current.diff}&regions=GB&types=text_choice`;
        const items = await fetchJsonWithRetry(url);
        let added = 0;
        for (const item of items) {
          if ((item.tags || []).some((t) => EXCLUDED_TAGS.has(t))) continue;
          const ok = tryAddQuestion({
            id: `tta_${item.id}`,
            category: mapTtaCategory(item.category, item.tags),
            difficulty: item.difficulty,
            question: item.question?.text,
            correctAnswer: item.correctAnswer,
            incorrectAnswers: item.incorrectAnswers,
          });
          if (ok) added++;
        }
        // Stop sampling this bucket once diminishing returns hit
        if (added < 5) break;
        await new Promise((r) => setTimeout(r, 60));
      }
    }
  }

  await Promise.all([worker(), worker(), worker()]);
  console.log(`   Total unique questions after The Trivia API: ${finalQuestions.length}`);

  console.log('3/3 Fetching verified OpenTDB dataset & merging...');
  const openTdbData = await fetchJsonWithRetry(
    'https://raw.githubusercontent.com/kickturn/opentdb-scraper/master/opentdb.json'
  );
  const openTdbResults = openTdbData.results || [];
  let videoGameCount = { easy: 0, medium: 0, hard: 0 };
  let openTdbAdded = 0;

  for (const item of openTdbResults) {
    if (item.type !== 'multiple') continue;
    const rawCat = decodeHtml(item.category);
    const qDecoded = decodeHtml(item.question);
    const mappedCat = mapOpenTdbCategory(rawCat, qDecoded);
    if (!mappedCat) continue;

    // Cap Video Games to 90 per difficulty (270 total) so Technology & Gaming stays balanced with Computing/Gadgets/Tech
    if (rawCat === 'Entertainment: Video Games') {
      if ((videoGameCount[item.difficulty] || 0) >= 90) continue;
    }

    const hash = crypto
      .createHash('sha1')
      .update(normalizeForDedup(qDecoded))
      .digest('hex')
      .slice(0, 14);

    const ok = tryAddQuestion({
      id: `otdb_${hash}`,
      category: mappedCat,
      difficulty: item.difficulty,
      question: qDecoded,
      correctAnswer: item.correct_answer,
      incorrectAnswers: item.incorrect_answers,
    });

    if (ok) {
      openTdbAdded++;
      if (rawCat === 'Entertainment: Video Games') {
        videoGameCount[item.difficulty] = (videoGameCount[item.difficulty] || 0) + 1;
      }
    }
  }
  console.log(`   Added ${openTdbAdded} verified OpenTDB questions.`);

  // Shuffle deterministically so initial storage order isn't grouped by source
  for (let i = finalQuestions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.abs(Math.sin(i + 42) * 1000000)) % (i + 1);
    [finalQuestions[i], finalQuestions[j]] = [finalQuestions[j], finalQuestions[i]];
  }

  // Compute category & difficulty stats
  const stats = {};
  for (const q of finalQuestions) {
    if (!stats[q.c]) stats[q.c] = { total: 0, easy: 0, medium: 0, hard: 0 };
    stats[q.c].total++;
    stats[q.c][q.d]++;
  }

  const outDir = path.resolve('public/data');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'questions.json');
  const payload = {
    version: 1,
    generatedAt: new Date().toISOString(),
    totalCount: finalQuestions.length,
    stats,
    questions: finalQuestions,
  };
  fs.writeFileSync(outPath, JSON.stringify(payload), 'utf8');

  const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
  console.log(`\nSaved ${finalQuestions.length} curated questions to public/data/questions.json (${sizeMb} MB)`);
  console.table(stats);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
