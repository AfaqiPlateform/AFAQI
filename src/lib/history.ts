import { valid } from "./orientation";
export type Inputs = {
  regional: number | null;
  controleContinue: number | null;
  national: number | null;
  moyenne: number | null;
};
export type Scenario = {
  id: string;
  date: Date;
  inputs: Inputs;
  result: number;
  type: "reverse";
};
export function readHistory(key: string): Scenario[] {
  const rows: unknown = JSON.parse(localStorage.getItem(key) || "[]");
  if (!Array.isArray(rows)) throw new Error("Historique illisible");
  return rows
    .filter(
      (s) =>
        s &&
        typeof s.id === "string" &&
        Number.isFinite(Date.parse(s.date)) &&
        valid(s.inputs?.moyenne) &&
        [s.inputs.regional, s.inputs.controleContinue].every(
          (v) => v === null || valid(v),
        ),
    )
    .slice(0, 10)
    .map((s) => ({ ...s, result: s.inputs.moyenne, date: new Date(s.date) }));
}
export function saveHistory(
  key: string,
  change: (rows: Scenario[]) => Scenario[],
) {
  const rows = change(readHistory(key)).slice(0, 10);
  localStorage.setItem(key, JSON.stringify(rows));
  return rows;
}
