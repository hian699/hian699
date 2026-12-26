import { createRng } from './utils.mjs';

/**
 * Deterministic sample dataset used ONLY when profile/data/github.json is absent.
 * Cards rendered from this dataset display a "Sample data" label.
 */
export function buildSampleData(username = 'hian699') {
  const rng = createRng(`${username}-sample-2026`);
  const end = new Date('2026-12-26T00:00:00Z');
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 370);
  // Align start to Sunday
  while (start.getUTCDay() !== 0) {
    start.setUTCDate(start.getUTCDate() - 1);
  }

  const weeks = [];
  const allDays = [];
  const cursor = new Date(start);
  let totalContributions = 0;
  let dayIdx = 0;

  while (cursor <= end) {
    const week = [];
    for (let d = 0; d < 7; d += 1) {
      if (cursor > end) break;
      const iso = cursor.toISOString().slice(0, 10);
      // Carve a realistic 21-day longest streak in autumn and an active 6-day current streak
      const inLongest = dayIdx >= 255 && dayIdx <= 275;
      const inCurrent = cursor >= new Date('2026-12-21T00:00:00Z');
      let count = 0;
      if (inLongest) {
        count = 2 + Math.floor(rng() * 9);
      } else if (inCurrent) {
        count = 1 + Math.floor(rng() * 7);
      } else {
        const roll = rng();
        if (roll > 0.45) count = 1 + Math.floor(rng() * 3);
        if (roll > 0.78) count = 4 + Math.floor(rng() * 6);
        if (roll > 0.92) count = 10 + Math.floor(rng() * 8);
      }
      totalContributions += count;
      let level = 0;
      if (count >= 10) level = 4;
      else if (count >= 6) level = 3;
      else if (count >= 3) level = 2;
      else if (count >= 1) level = 1;

      const day = { date: iso, count, level };
      week.push(day);
      allDays.push(day);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      dayIdx += 1;
    }
    if (week.length > 0) weeks.push(week);
  }

  // Recompute streaks from generated days
  let best = { length: 0, start: null, end: null, dates: [] };
  let run = [];
  for (const day of allDays) {
    if (day.count > 0) {
      run.push(day.date);
      if (run.length >= best.length) {
        best = { length: run.length, start: run[0], end: run[run.length - 1], dates: [...run] };
      }
    } else {
      run = [];
    }
  }
  let cur = [];
  for (let i = allDays.length - 1; i >= 0; i -= 1) {
    if (allDays[i].count > 0) cur.unshift(allDays[i].date);
    else break;
  }

  return {
    username,
    fetchedAt: null,
    isSample: true,
    stats: {
      commits: 642,
      prs: 38,
      issues: 24,
      stars: 19,
      repos: 18,
      followers: 12
    },
    languages: [
      { name: 'TypeScript', size: 420000, percent: 38 },
      { name: 'Rust', size: 280000, percent: 25 },
      { name: 'C#', size: 200000, percent: 18 },
      { name: 'JavaScript', size: 110000, percent: 10 },
      { name: 'Other', size: 100000, percent: 9 }
    ],
    calendar: {
      totalContributions,
      weeks
    },
    streaks: {
      current: {
        length: cur.length,
        start: cur[0] ?? null,
        end: cur[cur.length - 1] ?? null
      },
      longest: best
    }
  };
}
