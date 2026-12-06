import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useOutletContext,
  useSearchParams,
  useLocation,
} from "react-router-dom";
import {
  Route as Road,
  ArrowUpRight,
  ArrowRight,
  MapPin,
  Bookmark,
  Check,
  BookOpen,
  Layers,
  Code,
  GitCompareArrows,
  GraduationCap,
  UserRound,
  Compass,
} from "lucide-react";
import { Theme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";
import { Button } from "@astryxdesign/core/Button";
import "@astryxdesign/core/astryx.css";
import "@astryxdesign/theme-neutral/theme.css";
import "./workspace.css";
import campus from "./campus.webp";
import { paths, Path } from "./paths";
import { useAuth } from "../contexts/AuthContext";

type Plan = { saved: string[]; toggle: (id: string) => void };
function read(key: string): string[] {
  const data = JSON.parse(localStorage.getItem(key) || "[]");
  if (!Array.isArray(data)) throw Error();
  return paths.filter((p) => data.includes(p.id)).map((p) => p.id);
}
export function Workspace() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const key = "afaqi.plan.v1." + (user?.id || "guest");
  const [saved, setSaved] = useState<string[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    function sync() {
      try {
        setSaved(read(key));
        setError(false);
      } catch {
        setSaved([]);
        setError(true);
      }
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);
  function toggle(id: string) {
    try {
      const current = read(key);
      const next = current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id];
      localStorage.setItem(key, JSON.stringify(next));
      setSaved(next);
      setError(false);
    } catch {
      setError(true);
    }
  }
  return (
    <Theme theme={neutralTheme}>
      <div className="aq">
        <header>
          <div className="wrap bar">
            <Link to="/" className="brand">
              <span>
                <Road size={23} />
              </span>
              Afaqi
            </Link>
            <nav aria-label="Navigation principale">
              {[
                ["/", "Trajectoires"],
                ["/platform", "Annuaire"],
                ["/simulateur", "Simulateur"],
              ].map(([to, label]) => (
                <NavLink key={to} to={to} end>
                  {label}
                </NavLink>
              ))}
            </nav>
            <Link className="plan" to="/plan">
              <Bookmark size={16} />
              Mon plan {saved.length > 0 && "(" + saved.length + ")"}
            </Link>
            <Link
              aria-label={user ? "Profil" : "Connexion"}
              to={user ? "/profile" : "/login"}
            >
              <UserRound size={18} />
            </Link>
          </div>
        </header>
        <main className="wrap">
          {error && (
            <p role="alert">
              Le plan local est indisponible. Vérifie le stockage de ton
              navigateur.
            </p>
          )}
          <Outlet context={{ saved, toggle }} />
        </main>
        <footer className="wrap">
          Afaqi <span>Orientation post-bac au Maroc · v1.1.0-rc.1</span>
        </footer>
      </div>
    </Theme>
  );
}
function Save({ p }: { p: Path }) {
  const { saved, toggle } = useOutletContext<Plan>();
  const on = saved.includes(p.id);
  return (
    <button
      className="save"
      aria-pressed={on}
      aria-label={
        (on ? "Retirer du plan" : "Garder dans mon plan") + " · " + p.degree
      }
      onClick={() => toggle(p.id)}
    >
      <Bookmark size={18} fill={on ? "currentColor" : "none"} />
    </button>
  );
}
function Card({ p, on, select }: { p: Path; on: boolean; select: () => void }) {
  const Icon = p.id === "dut" ? Code : p.id === "licence" ? BookOpen : Layers;
  return (
    <article className={"path " + p.id}>
      <div className="cap">
        <b>
          <Icon size={21} />
        </b>
        <strong>{p.degree}</strong>
        <Save p={p} />
      </div>
      <section>
        <h3>{p.title}</h3>
        <p>{p.school}</p>
        <small>
          <MapPin size={13} />
          {p.city}
        </small>
        <ol>
          {p.steps.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        <div className="actions">
          <Link to={"/formation/" + p.id}>
            Voir le parcours <ArrowRight size={15} />
          </Link>
          <button aria-pressed={on} onClick={select}>
            {on ? <Check size={14} /> : <GitCompareArrows size={14} />}{" "}
            {on ? "Choisi" : "Comparer"}
          </button>
        </div>
      </section>
    </article>
  );
}
export function Paths({ plan = false }: { plan?: boolean }) {
  const { saved } = useOutletContext<Plan>();
  const [q, set] = useSearchParams();
  const city = q.get("ville") || "";
  const list = paths.filter(
    (p) => (!plan || saved.includes(p.id)) && (!city || p.city === city),
  );
  const chosen = list.filter((p) => q.getAll("choix").includes(p.id));
  function select(id: string) {
    const n = new URLSearchParams(q);
    n.delete("choix");
    const ids = chosen.map((p) => p.id);
    (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]).forEach(
      (x) => n.append("choix", x),
    );
    set(n, { replace: true });
  }
  return (
    <>
      {!plan && (
        <div className="hero">
          <section>
            <label>
              <i />
              Orientation post-bac · Maroc
            </label>
            <h1>
              Ton avenir,
              <br />
              <em>plusieurs chemins.</em>
            </h1>
            <p>
              Explore les formations et compare les voies qui te mènent vers un
              même domaine.
            </p>
            <Button
              label="Explorer les trajectoires →"
              onClick={() => {
                const el = document.getElementById("parcours");
                el?.focus();
                el?.scrollIntoView();
              }}
            />
          </section>
          <figure>
            <img
              src={campus}
              alt="Façade d’un campus marocain bordée de palmiers"
            />
          </figure>
        </div>
      )}
      <div className="sectionhead">
        <div>
          <label>
            <i />
            {plan ? "Sur cet appareil" : "Domaine pilote"}
          </label>
          <h2 id="parcours" tabIndex={-1}>
            {plan ? "Mon plan" : "Les chemins de l’informatique"}
          </h2>
          <p>
            {plan
              ? "Tes parcours enregistrés dans ce navigateur."
              : "Choisis au moins deux parcours pour voir leurs différences."}
          </p>
        </div>
        {!plan && (
          <select
            aria-label="Ville d’études"
            value={city}
            onChange={(e) =>
              set(e.target.value ? { ville: e.target.value } : {})
            }
          >
            <option value="">Toutes les villes</option>
            <option>Marrakech</option>
            <option>Essaouira</option>
          </select>
        )}
      </div>
      {chosen.length > 0 && (
        <div role="status" className="tray">
          {chosen.length} parcours sélectionné{chosen.length > 1 ? "s" : ""}{" "}
          {chosen.length > 1 ? (
            <Link
              to={"/comparer?" + chosen.map((p) => "choix=" + p.id).join("&")}
            >
              Voir la comparaison →
            </Link>
          ) : (
            <span>Choisis un deuxième parcours.</span>
          )}
        </div>
      )}
      <div className="gridpaths">
        {list.map((p) => (
          <Card
            key={p.id}
            p={p}
            on={chosen.includes(p)}
            select={() => select(p.id)}
          />
        ))}
      </div>
      {list.length === 1 && city && (
        <button
          onClick={() => {
            q.delete("ville");
            set(q);
          }}
        >
          Élargir à toutes les villes pour comparer →
        </button>
      )}
      {!list.length && (
        <Link to="/">
          Explore les trajectoires et touche le marque-page pour les garder →
        </Link>
      )}
    </>
  );
}
export function Compare({ single = false }: { single?: boolean }) {
  const [q] = useSearchParams();
  const { pathname } = useLocation();
  const items = paths.filter((p) =>
    single
      ? pathname === "/formation/" + p.id
      : q.getAll("choix").includes(p.id),
  );
  if (items.length < (single ? 1 : 2))
    return <Link to="/">Choisir des parcours →</Link>;
  return (
    <>
      <Link to={"/?" + q}>← Trajectoires</Link>
      <h1>{single ? items[0].title : "Comparer mes chemins"}</h1>
      <p>
        Repères de formation · Les conditions de la prochaine campagne sont à
        confirmer.
      </p>
      <div className="comparison">
        {[
          [
            "Diplôme visé",
            (p: Path) => (
              <strong>
                {p.degree} <Save p={p} />
              </strong>
            ),
          ],
          ["Formation", (p: Path) => p.title],
          ["Lieu", (p: Path) => p.school + " · " + p.city],
          ["Étapes", (p: Path) => p.steps.join(" → ")],
          ["Ce que tu explores", (p: Path) => p.focus],
          ["Prochaine étape", (p: Path) => p.next],
          [
            "Source universitaire",
            (p: Path) => <a href={p.source}>Fiche officielle ↗</a>,
          ],
        ].map(([name, render]) => (
          <section key={String(name)}>
            <label>{String(name)}</label>
            <div
              style={{
                gridTemplateColumns:
                  "repeat(" + items.length + ",minmax(0,1fr))",
              }}
            >
              {items.map((p) => (
                <div key={p.id}>
                  {typeof render === "function" && render(p)}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      {single && (
        <Link to={"/?choix=" + items[0].id}>
          Comparer avec un autre chemin →
        </Link>
      )}
    </>
  );
}
