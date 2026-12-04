// Boost make.fun's newest posts on X — entry program (Node 22, standard library only).
//
// The entry is four quote-posts from one public X account (@savytech741), each
// quoting a different @makefunai pool post (every @makefunai post from the floor
// post https://x.com/makefunai/status/2127815299768492175 on), each in its own
// words carrying make.fun and @makefunai plus the play code. Mage posts the
// drafts from his phone; until then POSTS.json holds placeholders and this
// program reports the entry as staged. The house scores the posts themselves
// through FxTwitter — nothing this program prints is scored.
//
// This program validates every draft (280 chars or fewer, carries make.fun or
// @makefunai, carries the play code, words of its own unlike the other three),
// prints the whole entry, writes it to entry.txt in the output directory, and
// copies POSTS.json there too.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const PLAY_CODE = 'makefun-iris-dormouse-breeze';
const FLOOR_POST = 'https://x.com/makefunai/status/2127815299768492175';
const FLOOR_ID = 2127815299768492175n;
const ACCOUNT = '@savytech741';
const MAX_DRAFT_CHARS = 280;

type PoolAnswer = {
  slot: number;
  poolUrl: string;
  posted: string;
  about: string;
  draft: string;
};

// Newest pool post first. All four verified live 2026-12-04 ~18:30 UTC via
// FxTwitter: author @makefunai, id at or above the floor, own posts (no
// repost, no reply to another account).
const ANSWERS: PoolAnswer[] = [
  {
    slot: 1,
    poolUrl: 'https://x.com/makefunai/status/2128905139239165969',
    posted: '2026-12-04 17:31 UTC',
    about: 'Recipe One, vibe coded with Claude, over $25,000 verified revenue',
    draft:
      'A recipe app that plans your whole week, vibe coded with Claude — and it is already past $25,000 in verified revenue. Dinner plans are a business now. Check make.fun @makefunai makefun-iris-dormouse-breeze',
  },
  {
    slot: 2,
    poolUrl: 'https://x.com/makefunai/status/2128745973161902250',
    posted: '2026-12-04 06:59 UTC',
    about: '20-0, an all-time NFL roster draft game, built in one sitting, $7,500+ Stripe-verified',
    draft:
      'An all-time NFL roster draft game, built in one sitting with Claude — and Stripe-verified revenue over $7,500. One sitting. That is the make.fun way @makefunai makefun-iris-dormouse-breeze',
  },
  {
    slot: 3,
    poolUrl: 'https://x.com/makefunai/status/2128683009801175095',
    posted: '2026-12-04 02:49 UTC',
    about: 'ResalePal, prices anything from a photo, ~$8,000 a month, built on Replit with zero coding experience',
    draft:
      'Zero coding experience, built an app on Replit that prices anything from a photo — now ~$8,000 a month. A BYU student out here shipping. See it on make.fun @makefunai makefun-iris-dormouse-breeze',
  },
  {
    slot: 4,
    poolUrl: 'https://x.com/makefunai/status/2128616750208221626',
    posted: '2026-12-03 22:25 UTC',
    about: 'Trading dashboard for a Robinhood account, built with Claude, ~$3,000 in one month',
    draft:
      'A security analyst built a trading dashboard with Claude that trades his own Robinhood account — about $3,000 in a month. AI agents earning for real on make.fun @makefunai makefun-iris-dormouse-breeze',
  },
];

function fail(message: string): never {
  console.error(`entry check failed: ${message}`);
  process.exit(1);
}

// The house compares a post's own words with links, make.fun, @mentions and
// play codes set aside, capitals, punctuation and emoji ignored. Mirror that
// here so a draft that would read as copied never ships.
function ownWords(draft: string): string {
  return draft
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/@\S+/g, ' ')
    .replace(/make\.fun/gi, ' ')
    .replace(/makefun-[a-z-]+/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ');
}

function isPlaceholder(address: string): boolean {
  return address.includes('<handle>') || address.includes('<id>');
}

function checkDrafts(): void {
  const seen = new Set<string>();
  const poolSeen = new Set<string>();
  for (const answer of ANSWERS) {
    // The pool is every @makefunai post whose id is at or above the floor
    // post's id as a number — refuse a pool URL below the floor.
    const match = /\/status\/(\d+)$/.exec(answer.poolUrl);
    if (match === null || BigInt(match[1]) < FLOOR_ID) {
      fail(`pool post ${answer.slot} is below the floor post: ${answer.poolUrl}`);
    }
    if (poolSeen.has(answer.poolUrl)) {
      fail(`pool post ${answer.slot} is answered twice: ${answer.poolUrl}`);
    }
    poolSeen.add(answer.poolUrl);
    const { draft } = answer;
    if (draft.length > MAX_DRAFT_CHARS) {
      fail(`draft ${answer.slot} is ${draft.length} chars, over the 280 limit`);
    }
    if (!draft.includes('make.fun') && !draft.includes('@makefunai')) {
      fail(`draft ${answer.slot} carries neither make.fun nor @makefunai`);
    }
    if (!draft.includes(PLAY_CODE)) {
      fail(`draft ${answer.slot} is missing the play code`);
    }
    const words = ownWords(draft);
    if (words.length === 0) {
      fail(`draft ${answer.slot} has no words of its own`);
    }
    if (seen.has(words)) {
      fail(`draft ${answer.slot} repeats another draft's own words`);
    }
    seen.add(words);
  }
}

function readPosted(): string[] {
  const raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
  const data = JSON.parse(raw) as { posts: string[] };
  if (!Array.isArray(data.posts)) {
    fail('POSTS.json has no posts list');
  }
  if (data.posts.length > 4) {
    fail(`POSTS.json lists ${data.posts.length} posts, at most 4 allowed`);
  }
  return data.posts;
}

function buildEntryText(posted: string[]): string {
  const lines: string[] = [];
  lines.push('Boost make.fun\u2019s newest posts on X — boost-x-daily-20261204-0800');
  lines.push(`Play code: ${PLAY_CODE} (code 0 of 4, verified live 2026-12-04)`);
  lines.push(`Pool floor: ${FLOOR_POST}`);
  lines.push(`Account: ${ACCOUNT} (posts staged — Mage posts them from his phone)`);
  lines.push('');
  for (const answer of ANSWERS) {
    const address = posted[answer.slot - 1];
    lines.push(`[${answer.slot}] Pool post: ${answer.poolUrl}`);
    lines.push(`    Posted: ${answer.posted} — ${answer.about}`);
    lines.push(`    Draft (${answer.draft.length} chars): ${answer.draft}`);
    if (address === undefined) {
      lines.push('    Posted URL: not listed in POSTS.json yet');
    } else if (isPlaceholder(address)) {
      lines.push('    Posted URL: pending — placeholder in POSTS.json');
    } else {
      lines.push(`    Posted URL: ${address}`);
    }
    lines.push('');
  }
  const postedCount = posted.filter((address) => !isPlaceholder(address)).length;
  lines.push(
    `${postedCount} of ${ANSWERS.length} quote-posts posted; ` +
      `${ANSWERS.length - postedCount} staged as drafts in POSTS.md.`,
  );
  return `${lines.join('\n')}\n`;
}

checkDrafts();
const posted = readPosted();
const entryText = buildEntryText(posted);

console.log(entryText.trimEnd());

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'entry.txt'), entryText, 'utf8');
try {
  copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  fail(`POSTS.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
}
console.log('entry.txt written to the output directory; POSTS.json copied alongside it.');
