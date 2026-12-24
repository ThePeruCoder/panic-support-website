/**
 * Written summary for the report: plain-language paragraphs generated
 * from combined data (check-ins + notes + episodes + sleep/mood logs +
 * drama practice), numbers cited, honest non-causal wording.
 * Rule-based only — no AI, no diagnosis, no labels.
 */
import { mean, noteKeywords, topCounts, type AllReportData } from './allData';
import { round1, type ReportData } from './aggregate';
import type { Lang } from './types';

export interface SummaryInput {
  d: ReportData;
  extra: AllReportData;
  daysInPeriod: number;
}

const f = (x: number | null) => (x == null ? '–' : String(round1(x)));

export function buildSummary({ d, extra, daysInPeriod }: SummaryInput, lang: Lang): string[] {
  const bn = lang === 'bn';
  const out: string[] = [];
  const cbt = extra.notes.filter((n) => n.kind === 'cbt').length;
  const quick = extra.notes.filter((n) => n.kind === 'quick').length;
  const otherNotes = extra.notes.length - cbt - quick;
  const sleepLogMean = mean(extra.sleepLogs.map((s) => s.hours));
  const sleepMean = d.sleepMean ?? sleepLogMean;
  const moodCounts = topCounts(extra.moodLogs.map((m) => m.mood), 3);
  const tracker = extra.trackerEpisodes;
  const totalEpisodes = d.panicTotal + tracker.length;
  const keywords = noteKeywords(extra.notes, 5);
  const feelings = topCounts(extra.notes.flatMap((n) => n.feelings ?? []), 4);
  const symptoms = topCounts(tracker.flatMap((e) => e.symptoms), 4);
  const dramaExits = extra.drama.filter((x) => x.exited).length;
  const roleCounts = topCounts(extra.drama.map((x) => x.enteredAs), 3);

  // 1. What this summary is built from (denominators per source).
  out.push(bn
    ? `এই সারসংক্ষেপ তৈরি হয়েছে ${daysInPeriod} দিনের মধ্যে ${d.daysLogged} দিনের চেক-ইন, ${cbt}টি CBT নোট, ${quick}টি quick নোট${otherNotes ? `, ${otherNotes}টি অন্যান্য নোট` : ''}, এপিসোড ট্র্যাকারের ${tracker.length}টি এন্ট্রি, ${extra.sleepLogs.length}টি ঘুমের লগ, ${extra.moodLogs.length}টি মেজাজের লগ এবং ${extra.drama.length}টি Drama Triangle অনুশীলন থেকে। যা লগ করা হয়নি তা অনুমান করা হয়নি।`
    : `This summary is built from ${d.daysLogged} check-in days out of ${daysInPeriod}, ${cbt} CBT notes, ${quick} quick notes${otherNotes ? `, ${otherNotes} other notes` : ''}, ${tracker.length} episode-tracker entries, ${extra.sleepLogs.length} sleep logs, ${extra.moodLogs.length} mood logs and ${extra.drama.length} Drama Triangle practices. Anything not logged was not guessed.`);

  // 2. Overall state.
  const state: string[] = [];
  if (d.moodMean != null) state.push(bn ? `গড় মেজাজ ${f(d.moodMean)}/10` : `average mood ${f(d.moodMean)}/10`);
  if (d.anxietyMean != null) state.push(bn ? `গড় উদ্বেগ ${f(d.anxietyMean)}/10` : `average anxiety ${f(d.anxietyMean)}/10`);
  if (sleepMean != null) state.push(bn ? `গড় ঘুম ${f(sleepMean)} ঘণ্টা` : `average sleep ${f(sleepMean)} hours`);
  if (moodCounts.length) state.push(bn
    ? `মেজাজের লগে সবচেয়ে বেশি এসেছে ${moodCounts.map(([k, v]) => `${k} (${v} বার)`).join(', ')}`
    : `mood logs most often said ${moodCounts.map(([k, v]) => `${k} (${v}×)`).join(', ')}`);
  if (state.length) out.push(bn
    ? `সার্বিক অবস্থা: ${state.join('; ')}।`
    : `Overall state: ${state.join('; ')}.`);

  // 3. Best / hardest days.
  if (d.bestDay && d.worstDay && d.bestDay.date !== d.worstDay.date) {
    out.push(bn
      ? `সবচেয়ে ভালো দিন ছিল ${d.bestDay.date} (মেজাজ ${d.bestDay.mood}/10), সবচেয়ে কঠিন দিন ${d.worstDay.date} (মেজাজ ${d.worstDay.mood}/10)। একটা দিন দিয়ে নিজেকে বিচার করবেন না — ধারাটাই আসল।`
      : `Best day was ${d.bestDay.date} (mood ${d.bestDay.mood}/10), hardest was ${d.worstDay.date} (mood ${d.worstDay.mood}/10). One day does not define you — the trend matters more.`);
  }

  // 4. Panic episodes combined.
  if (totalEpisodes > 0) {
    const parts: string[] = [bn
      ? `এই সময়ে মোট ${totalEpisodes}টি প্যানিক এপিসোড লগ হয়েছে (চেক-ইনে ${d.panicTotal}, ট্র্যাকারে ${tracker.length})`
      : `${totalEpisodes} panic episodes were logged this period (${d.panicTotal} in check-ins, ${tracker.length} in the tracker)`];
    if (symptoms.length) parts.push(bn
      ? `সাধারণ লক্ষণ: ${symptoms.map(([k, v]) => `${k} (${v})`).join(', ')}`
      : `common symptoms: ${symptoms.map(([k, v]) => `${k} (${v})`).join(', ')}`);
    if (d.topPlaces.length) parts.push(bn
      ? `জায়গা: ${d.topPlaces.map(([k, v]) => `${k} (${v})`).join(', ')}`
      : `places: ${d.topPlaces.map(([k, v]) => `${k} (${v})`).join(', ')}`);
    if (d.beliefDrop != null) parts.push(bn
      ? `এপিসোডের পর ভয়ের বিশ্বাস গড়ে ${f(d.beliefDrop)} পয়েন্ট কমেছে — মস্তিষ্ক নিরাপত্তা শিখছে, এটা ভালো লক্ষণ`
      : `belief in the feared thought fell by ${f(d.beliefDrop)} points on average after episodes — your brain is learning safety, a good sign`);
    out.push(parts.join('; ') + '।'.replace('।', bn ? '।' : '.'));
  } else if (d.daysLogged > 0 || tracker.length === 0) {
    out.push(bn
      ? 'এই সময়ে কোনো প্যানিক এপিসোড লগ হয়নি। লগ না হওয়া মানেই হয়নি এমন নয়, তবে লগ করা তথ্যে এপিসোড নেই।'
      : 'No panic episodes were logged this period. Not logging one does not prove none happened, but none appear in your data.');
  }

  // 5. Notes themes (counts only).
  if (extra.notes.length) {
    const parts: string[] = [];
    if (feelings.length) parts.push(bn
      ? `নোটে বারবার এসেছে অনুভূতি: ${feelings.map(([k, v]) => `${k} (${v}টি নোটে)`).join(', ')}`
      : `Feelings named most in notes: ${feelings.map(([k, v]) => `${k} (${v} notes)`).join(', ')}`);
    if (keywords.length) parts.push(bn
      ? `বারবার আসা শব্দ: ${keywords.map(([k, v]) => `"${k}" (${v}টি নোটে)`).join(', ')} — এগুলো শুধু শব্দের হিসাব, কোনো ব্যাখ্যা নয়`
      : `repeated words: ${keywords.map(([k, v]) => `"${k}" (${v} notes)`).join(', ')} — simple word counts, not an interpretation`);
    if (parts.length) out.push(parts.join('; ') + (bn ? '।' : '.'));
  }

  // 6. What helped + avoidance.
  const helped = d.topHelped;
  if (helped.length || d.avoidanceDays > 0) {
    const parts: string[] = [];
    if (helped.length) parts.push(bn
      ? `যা সাহায্য করেছে বলে লগ হয়েছে: ${helped.map(([k, v]) => `${k} (${v})`).join(', ')}`
      : `Logged as helpful: ${helped.map(([k, v]) => `${k} (${v})`).join(', ')}`);
    if (d.avoidanceDays > 0) parts.push(bn
      ? `এড়িয়ে চলা লগ হয়েছে ${d.avoidanceDays} দিনে — এড়ানো তখন শান্ত করে, কিন্তু পরে প্যানিককে শক্ত রাখতে পারে`
      : `avoidance was logged on ${d.avoidanceDays} days — it calms in the moment but can keep panic strong later`);
    out.push(parts.join('; ') + (bn ? '।' : '.'));
  }

  // 7. Drama practice.
  if (extra.drama.length) {
    out.push(bn
      ? `Drama Triangle অনুশীলন ${extra.drama.length} বার, তার মধ্যে ${dramaExits} বার Adult সাড়া দিয়ে খেলা থেকে বেরিয়ে এসেছেন। সবচেয়ে বেশি ঢুকেছেন ${roleCounts[0]?.[0] ?? '–'} ভূমিকায় (${roleCounts[0]?.[1] ?? 0} বার) — এটি লেবেল নয়, লক্ষ করার মতো একটি ধারা।`
      : `Drama Triangle practice: ${extra.drama.length} sessions, exited with an Adult response ${dramaExits} times. Most-entered role: ${roleCounts[0]?.[0] ?? '–'} (${roleCounts[0]?.[1] ?? 0}×) — a pattern to notice, not a label.`);
  }

  // 8. Lackings / missed (questions) + next focus, from combined data.
  const lack: string[] = [];
  if (d.daysLogged < Math.ceil(daysInPeriod / 2)) lack.push(bn ? 'চেক-ইন অনেক দিন বাদ গেছে, তাই ধারা অস্পষ্ট' : 'many check-in days are missing, so trends are unclear');
  if (sleepMean != null && sleepMean < 6.5) lack.push(bn ? `ঘুম গড়ে কম (${f(sleepMean)} ঘণ্টা)` : `sleep is short on average (${f(sleepMean)}h)`);
  const intimacy = d.timePct.intimacy;
  if (intimacy != null && intimacy < 3) lack.push(bn ? 'আন্তরিক সংযোগের সময় খুব কম' : 'genuine-connection time is very low');
  const games = d.timePct.games;
  if (games != null && games > 20) lack.push(bn ? `মানসিক চক্রে জেগে থাকা সময়ের ${f(games)}% গেছে` : `mental loops took ${f(games)}% of waking time`);
  if (!extra.notes.length) lack.push(bn ? 'কোনো নোট লেখা হয়নি — নোট থাকলে ভাবনার ধারা বোঝা সহজ হয়' : 'no notes were written — notes make thought patterns easier to see');
  if (lack.length) out.push(bn
    ? `যা কম/বাদ পড়েছে বলে মনে হচ্ছে: ${lack.join('; ')}। এগুলো দোষ নয়, পরের সময়ের জন্য ইঙ্গিত।`
    : `What looks lacking or missed: ${lack.join('; ')}. These are pointers for next period, not faults.`);

  out.push(bn
    ? 'পরের সময়ের ফোকাস: একটি ছোট process goal বেছে নিন (যেমন রাত ১১টায় ফোন দূরে, বা প্রতিদিন ২ মিনিটের চেক-ইন), WOOP পরিকল্পনায় লিখুন, পরের প্রতিবেদনে মিলিয়ে দেখুন।'
    : 'Next-period focus: pick one small process goal (for example phone away at 11pm, or a 2-minute daily check-in), write it in the WOOP plan, and compare in the next report.');

  return out;
}
