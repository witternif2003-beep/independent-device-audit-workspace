import fs from 'node:fs';

const dataPath = process.argv[2] || 'public/tab11-data.json';
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const errors = [];
const refs = [];

for (const rec of data.records ?? []) {
  if (!rec.source_refs || !Array.isArray(rec.source_refs)) {
    errors.push(`${rec.anomaly_id}: source_refs missing`);
    continue;
  }
  for (const [i, s] of rec.source_refs.entries()) {
    refs.push({ id: `${rec.anomaly_id}#${i}`, s });
    if (!s.url) errors.push(`${rec.anomaly_id}#${i}: missing url`);
    if (!s.publisher) errors.push(`${rec.anomaly_id}#${i}: missing publisher`);
    if (!s.content_hash) errors.push(`${rec.anomaly_id}#${i}: missing content_hash`);
    if (!s.retrieved_at || !ISO.test(s.retrieved_at)) {
      errors.push(`${rec.anomaly_id}#${i}: missing/invalid retrieved_at`);
    }
    if (s.published_at === null || s.published_at === undefined) {
      if (s.published_at_status !== 'UNVERIFIED_PUBLICATION_DATE') {
        errors.push(`${rec.anomaly_id}#${i}: null published_at requires UNVERIFIED_PUBLICATION_DATE`);
      }
    } else if (!ISO.test(s.published_at)) {
      errors.push(`${rec.anomaly_id}#${i}: invalid published_at`);
    }
  }
}

const records = data.records?.length ?? 0;
const cards = records * 20;
if (data.stats?.cards !== undefined && data.stats.cards !== cards) {
  errors.push(`cards mismatch: expected ${cards}, got ${data.stats.cards}`);
}
if (!records) errors.push('records empty');
if (records === 13 && data.hardcodedCountFlag) {
  errors.push('hardcoded count detected');
}

const summary = {
  records,
  cards,
  source_refs: refs.length,
  retrieved_at_coverage: refs.filter(r => ISO.test(r.s.retrieved_at ?? '')).length / (refs.length || 1),
  published_at_or_unverified_coverage: refs.filter(r =>
    (r.s.published_at && ISO.test(r.s.published_at)) ||
    r.s.published_at_status === 'UNVERIFIED_PUBLICATION_DATE'
  ).length / (refs.length || 1),
  errors,
};
console.log(JSON.stringify(summary, null, 2));
if (errors.length) process.exit(1);
