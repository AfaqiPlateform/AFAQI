export function valid(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 20
  );
}
export function required(
  target: unknown,
  regional: unknown,
  continuous: unknown,
) {
  if (!valid(target) || !valid(regional) || !valid(continuous)) return null;
  const score = 2 * target - (regional + continuous) / 2;
  return Math.max(0, Math.ceil(score * 100 - 1e-10) / 100);
}

type Threshold = {
  bac_type: string | null;
  year: number | null;
  threshold: number | null;
  admission_mode?: string | null;
};
export function latestThresholds(rows: Threshold[]) {
  const latest = new Map<string, Threshold>();
  for (const row of rows) {
    const series = row.bac_type?.trim();
    if (!series || !row.year || !Number.isInteger(row.year) || row.year < 1900)
      continue;
    const key = JSON.stringify([series, row.admission_mode || ""]);
    const previous = latest.get(key);
    const threshold = valid(row.threshold) ? row.threshold : null;
    if (!previous || row.year > previous.year!) {
      latest.set(key, { ...row, bac_type: series, threshold });
    } else if (row.year === previous.year && threshold !== previous.threshold) {
      previous.threshold = null;
    }
  }
  return [...latest.values()];
}
