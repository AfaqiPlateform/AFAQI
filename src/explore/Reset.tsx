import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
export function Reset() {
  const [msg, set] = useState(""),
    [busy, wait] = useState(false),
    [done, finish] = useState(false);
  return (
    <>
      <h1>Nouveau mot de passe</h1>
      {!done && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const password = String(
              new FormData(e.currentTarget).get("password"),
            );
            wait(true);
            try {
              const { error } = await supabase.auth.updateUser({ password });
              if (error) throw error;
              finish(true);
              set("Mot de passe mis à jour.");
            } catch {
              set(
                "Mise à jour impossible. Vérifie ton mot de passe ou demande un nouveau lien.",
              );
            } finally {
              wait(false);
            }
          }}
        >
          <label>
            Mot de passe · 8 caractères minimum
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </label>
          <button disabled={busy}>Enregistrer</button>
        </form>
      )}
      <p role="status">{msg}</p>
      <Link to="/login">Connexion</Link>
    </>
  );
}
