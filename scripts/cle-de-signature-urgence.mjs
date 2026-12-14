#!/usr/bin/env node
/**
 * En cas de fuite d'une clé de signature (ou du doute) : retire tout de suite toutes les clés de signature.
 * Les jetons qu'elles ont signés ne passent plus. Le compte en crée une nouvelle à la demande suivante,
 * et la publie aussitôt. Voir docs/CLES-DE-SIGNATURE.md.
 *
 *   node scripts/cle-de-signature-urgence.mjs [dossier de données du compte]
 *   (sur le VPS : docker exec compte node scripts/cle-de-signature-urgence.mjs /data)
 *
 * Rien n'est effacé ici : les clés retirées restent dans la base, marquées comme expirées, et le compte
 * les supprime lui-même au passage suivant. Le serveur n'a pas besoin de redémarrer.
 */
import Database from "better-sqlite3";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** Ends every signing key: expired long enough ago that the key set no longer shows it. Returns their ids. */
export function endSigningKeys(file, now = new Date()) {
  const db = new Database(file, { fileMustExist: true });
  try {
    // Older than the grace period of signing-keys.ts (1 day) by a day: gone from /jwks at once.
    const past = new Date(now.getTime() - 2 * 24 * 3600 * 1000).toISOString();
    const ids = db.prepare(`select "id" from "jwks" where "expiresAt" is null or "expiresAt" > ?`).all(past).map((r) => r.id);
    db.prepare(`update "jwks" set "expiresAt" = ? where "expiresAt" is null or "expiresAt" > ?`).run(past, past);
    return ids;
  } finally {
    db.close();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const dataDir = path.resolve(process.argv[2] ?? process.env.DATA_DIR ?? "./data");
  const ids = endSigningKeys(path.join(dataDir, "compte.db"));
  console.log(ids.length ? `${ids.length} clé(s) retirée(s) : ${ids.join(", ")}` : "Aucune clé à retirer.");
  console.log("Une nouvelle clé sera créée et publiée à la prochaine demande (/api/auth/jwks ou une connexion).");
}
