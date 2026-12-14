# Clés de signature

Le compte signe les jetons d'identité et les jetons de déconnexion qu'il donne aux outils. Les outils vérifient
ces signatures avec les clés publiques publiées à `COMPTE_URL/api/auth/jwks`.

## Comment elles tournent (automatique)

- Une clé signe pendant **90 jours**.
- **7 jours avant** sa fin, la suivante est créée et publiée dans `/jwks`, sans encore signer. Un outil qui a
  gardé la liste en cache connaît donc déjà la nouvelle clé le jour où elle sert.
- À la date prévue, la nouvelle clé signe. L'ancienne reste publiée **1 jour** (les jetons qu'elle a signés vivent
  10 minutes), puis elle est supprimée.
- Les clés privées sont chiffrées dans la base avec `AUTH_SECRET`. Sans ce secret, une copie de la base ne permet
  pas de signer.

Rien à lancer : le compte vérifie tout ça à chaque fois qu'il signe ou publie ses clés (`src/server/signing-keys.ts`).

## En cas de fuite (procédure d'urgence)

À faire si une clé privée a pu fuiter : `AUTH_SECRET` et la base ensemble, une sauvegarde déchiffrée perdue, un
accès non prévu au VPS.

1. Retirer toutes les clés tout de suite :

   ```sh
   ssh antoine-vps 'docker exec compte node scripts/cle-de-signature-urgence.mjs /data'
   ```

   Les jetons signés avec les anciennes clés ne passent plus. Le compte crée et publie une nouvelle clé à la
   demande suivante, sans redémarrer.

2. Vérifier que `/jwks` ne montre plus que la nouvelle clé :

   ```sh
   curl -s https://compte.postmelo.ch/api/auth/jwks
   ```

3. Si `AUTH_SECRET` lui-même a pu fuiter, l'étape 1 ne suffit pas, mais **ne le change pas à la va-vite**. Ce
   secret chiffre aussi les secrets de double authentification, signe les sessions et scelle le journal
   d'audit. Le changer sans plan déconnecte tout le monde et casse la double authentification de chaque compte.
   Il faut une opération préparée : nouveau secret, nouvelles clés, double authentification à refaire. Ouvre un
   ticket COMPTE en priorité haute.

4. Les outils n'ont rien à faire : à la première signature inconnue, ils relisent `/jwks`. Les personnes restent
   connectées à leurs outils. Seul un jeton en cours de vérification au moment du retrait est refusé, et l'outil
   redemande la connexion.

5. Noter l'incident (date, cause, ce qui a été fait) et vérifier le journal d'audit de l'admin pour la période.
