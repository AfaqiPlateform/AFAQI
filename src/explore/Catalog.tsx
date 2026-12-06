import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  catalogEnabled,
  summaries,
  schoolDetails,
  BackendSchool,
  BackendSchoolDetail,
} from "../lib/api";
import { latestThresholds } from "../lib/orientation";
import { paths } from "./paths";
function useLoad<T>(load: (signal: AbortSignal) => Promise<T>, id: string) {
  const [data, set] = useState<T | null>(null),
    [error, fail] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    if (!catalogEnabled) return;
    const ctrl = new AbortController();
    set(null);
    fail(false);
    load(ctrl.signal)
      .then((x) => {
        if (!ctrl.signal.aborted) set(x);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) fail(true);
      });
    return () => ctrl.abort();
  }, [id, attempt]);
  const status = !catalogEnabled ? (
    <p>
      Cette version donne accès à la sélection pilote. Le catalogue national
      reste à connecter.
    </p>
  ) : error ? (
    <p role="alert">
      Le catalogue est indisponible.{" "}
      <button onClick={() => retry(attempt + 1)}>Réessayer</button>
    </p>
  ) : !data ? (
    <p role="status">Chargement…</p>
  ) : null;
  return { data, status };
}
const norm = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function Catalog() {
  const { data, status } = useLoad<BackendSchool[]>(summaries, "list");
  const [params, set] = useSearchParams(),
    q = params.get("q") || "";
  const matches = (v: string) =>
    norm(q)
      .trim()
      .split(/\s+/)
      .every((w) => norm(v).includes(w));
  const sample = paths.filter((p) =>
    matches([p.title, p.degree, p.school, p.city].join(" ")),
  );
  const schools =
    data?.filter((s) => matches([s.name, s.city, s.domaine].join(" "))) || [];
  return (
    <>
      <label>Explorer</label>
      <h1>Annuaire des études</h1>
      <input
        type="search"
        aria-label="Rechercher dans l’annuaire"
        placeholder="École, domaine, ville…"
        value={q}
        onChange={(e) => set({ q: e.target.value }, { replace: true })}
      />
      <h2>Formations du pilote</h2>
      {sample.map((p) => (
        <Link className="row" key={p.id} to={"/formation/" + p.id}>
          <strong>
            {p.title} · {p.degree}
          </strong>
          <span>
            {p.school} · {p.city} →
          </span>
        </Link>
      ))}
      {!sample.length && <p>Aucune formation pilote pour cette recherche.</p>}
      <h2>Établissements</h2>
      {status}
      {data && <Link to="/carte">Carte et filtres avancés →</Link>}
      {schools.map((s) => (
        <Link className="row" key={s.id} to={"/ecole/" + s.id + "?" + params}>
          <strong>{s.name}</strong>
          <span>{s.city} →</span>
        </Link>
      ))}
      {data && !schools.length && <p>Aucun établissement trouvé.</p>}
    </>
  );
}
export function School() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const { data: s, status } = useLoad<BackendSchoolDetail>(
    (signal) => schoolDetails(Number(id), signal),
    id,
  );
  const rows = latestThresholds(s?.thresholds || []);
  return (
    <>
      <Link to={"/platform?" + params}>← Annuaire</Link>
      {status}
      {s && s.id === Number(id) && (
        <>
          <h1>{s.name}</h1>
          <p>
            {s.city} · {s.description}
          </p>
          <h2>Formations</h2>
          {s.programs.map((p) => (
            <div key={p.id} className="row">
              {p.program_name} · {p.diploma}{" "}
              {p.duration_years && p.duration_years + " ans"}
            </div>
          ))}
          <h2>Repères de l’établissement</h2>
          <p>
            {s.admission_mode || "Modalités à confirmer"}. Vérifie la campagne
            et la filière sur le site de l’établissement.
          </p>
          {rows.length ? (
            rows.map((r, i) => (
              <div className="row" key={i}>
                {r.bac_type} · {r.year} · {r.admission_mode} ·{" "}
                {r.threshold == null ? "à vérifier" : r.threshold + "/20"}
              </div>
            ))
          ) : (
            <p>Seuil daté indisponible.</p>
          )}
          {s.website && /^https?:\/\//i.test(s.website) && (
            <a href={s.website}>Site de l’établissement ↗</a>
          )}
        </>
      )}
    </>
  );
}
