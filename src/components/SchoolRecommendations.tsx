import { Link } from "react-router-dom";
export default function SchoolRecommendations(_: { notes: unknown }) {
  return (
    <section>
      <h3>Explorer les formations</h3>
      <p>
        Chaque formation a ses propres critères de candidature. Consulte ses
        conditions et les repères par série.
      </p>
      <Link to="/platform">Ouvrir l’annuaire →</Link>
    </section>
  );
}
