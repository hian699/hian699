import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const CONFIG_PATH = resolve(__dirname, 'config.json');
const OUTPUT_PATH = resolve(__dirname, 'data', 'github.json');

const GRAPHQL_QUERY = `
  query($login: String!) {
    user(login: $login) {
      login
      name
      followers {
        totalCount
      }
      repositories(
        first: 100
        ownerAffiliations: OWNER
        isFork: false
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        totalCount
        nodes {
          name
          stargazerCount
          isArchived
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
              }
            }
          }
        }
      }
      pullRequests(states: [OPEN, CLOSED, MERGED]) {
        totalCount
      }
      issues(states: [OPEN, CLOSED]) {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

function computeStreaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length === 0) {
    return {
      current: { length: 0, start: null, end: null },
      longest: { length: 0, start: null, end: null, dates: [] }
    };
  }

  // Longest streak
  let bestLen = 0;
  let bestStart = null;
  let bestEnd = null;
  let bestDates = [];

  let runLen = 0;
  let runStart = null;
  let runDates = [];

  for (const day of sorted) {
    if (day.contributionCount > 0) {
      if (runLen === 0) {
        runStart = day.date;
        runDates = [];
      }
      runLen += 1;
      runDates.push(day.date);
      if (runLen >= bestLen) {
        bestLen = runLen;
        bestStart = runStart;
        bestEnd = day.date;
        bestDates = [...runDates];
      }
    } else {
      runLen = 0;
      runStart = null;
      runDates = [];
    }
  }

  // Current streak (if today has 0, allow streak ending yesterday)
  let idx = sorted.length - 1;
  if (sorted[idx].contributionCount === 0 && idx > 0 && sorted[idx - 1].contributionCount > 0) {
    idx -= 1;
  }

  let curLen = 0;
  let curStart = null;
  let curEnd = null;

  if (sorted[idx].contributionCount > 0) {
    curEnd = sorted[idx].date;
    while (idx >= 0 && sorted[idx].contributionCount > 0) {
      curLen += 1;
      curStart = sorted[idx].date;
      idx -= 1;
    }
  }

  return {
    current: { length: curLen, start: curStart, end: curEnd },
    longest: { length: bestLen, start: bestStart, end: bestEnd, dates: bestDates }
  };
}

function normalizeLevel(level) {
  switch (level) {
    case 'FIRST_QUARTILE': return 1;
    case 'SECOND_QUARTILE': return 2;
    case 'THIRD_QUARTILE': return 3;
    case 'FOURTH_QUARTILE': return 4;
    default: return 0;
  }
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log('GITHUB_TOKEN not set; skipping fetch. Render will use sample data if profile/data/github.json is absent.');
    process.exit(0);
  }

  const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${username}-profile-cards`
    },
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: { login: username }
    })
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL API failed (${res.status}): ${body}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors, null, 2)}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found.`);
  }

  const repos = user.repositories.nodes ?? [];
  const stars = repos.reduce((sum, r) => sum + (r.stargazerCount ?? 0), 0);

  const langTotals = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node?.name;
      if (!name) continue;
      langTotals.set(name, (langTotals.get(name) ?? 0) + (edge.size ?? 0));
    }
  }

  const totalLangBytes = [...langTotals.values()].reduce((a, b) => a + b, 0);
  const languages = [...langTotals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, size]) => ({
      name,
      size,
      percent: totalLangBytes > 0 ? Number(((size / totalLangBytes) * 100).toFixed(2)) : 0
    }));

  const rawWeeks = user.contributionsCollection.contributionCalendar.weeks ?? [];
  const weeks = rawWeeks.map((w) =>
    w.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: normalizeLevel(d.contributionLevel)
    }))
  );

  const allDays = weeks.flatMap((w) => w.map((d) => ({ date: d.date, contributionCount: d.count })));
  const streaks = computeStreaks(allDays);

  const contrib = user.contributionsCollection;
  const payload = {
    username: user.login,
    fetchedAt: new Date().toISOString(),
    isSample: false,
    stats: {
      commits: contrib.totalCommitContributions ?? 0,
      prs: Math.max(user.pullRequests?.totalCount ?? 0, contrib.totalPullRequestContributions ?? 0),
      issues: Math.max(user.issues?.totalCount ?? 0, contrib.totalIssueContributions ?? 0),
      stars,
      repos: user.repositories.totalCount ?? repos.length,
      followers: user.followers?.totalCount ?? 0
    },
    languages,
    calendar: {
      totalContributions: contrib.contributionCalendar.totalContributions ?? 0,
      weeks
    },
    streaks
  };

  await mkdir(dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(`Fetched GitHub data (public + private accessible repos) for @${user.login} -> ${OUTPUT_PATH.replace(ROOT + '\\', '')}`);
  console.log(
    `  contributions=${payload.calendar.totalContributions}, commits=${payload.stats.commits}, prs=${payload.stats.prs}, issues=${payload.stats.issues}, stars=${payload.stats.stars}, repos=${payload.stats.repos}, languages=${payload.languages.length}`
  );
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
