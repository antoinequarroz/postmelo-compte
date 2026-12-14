# Brancher un outil sur le compte

Un outil branché n'a plus à connaître de mot de passe : il envoie la personne vers le service de compte,
qui la lui renvoie avec son identité. C'est le standard OpenID Connect.

## 1. Déclarer l'outil côté compte

Dans le `.env` du service de compte, deux lignes par outil, puis redémarrage :

```env
CAIRN_URL=https://cairn.antoinequarroz.ch
CAIRN_CLIENT_SECRET=<openssl rand -base64 32>
```

Les outils connus sont `lamio`, `cairn`, `metricove`, `tickup`, `alfred`, `nino`, `orbi`, `stickup` et `devsign` (liste dans `src/lib/suite-tools.ts`).
L'adresse de retour n'est pas un paramètre : c'est toujours `<adresse de l'outil>/api/auth/compte/callback`.

## 2. Configurer l'outil

```env
COMPTE_URL=https://compte.postmelo.ch
COMPTE_CLIENT_ID=cairn
COMPTE_CLIENT_SECRET=<le même secret>
APP_URL=https://cairn.antoinequarroz.ch
```

Sans ces variables, l'outil garde sa connexion actuelle : c'est le retour en arrière.

## 3. Ajouter deux routes à l'outil

Copie [`clients/compte.ts`](../clients/compte.ts) dans l'outil (par exemple `src/server/compte.ts`). Il n'a aucune dépendance.

```ts
// src/app/api/auth/compte/start/route.ts
import { PENDING_COOKIE, PENDING_MAX_AGE, startSignIn } from "@/server/compte";

export async function GET() {
  const { url, cookie } = await startSignIn();
  const res = new Response(null, { status: 302, headers: { Location: url } });
  res.headers.append("Set-Cookie", `${PENDING_COOKIE}=${cookie}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${PENDING_MAX_AGE}`);
  return res;
}
```

```ts
// src/app/api/auth/compte/callback/route.ts
import { cookies } from "next/headers";
import { finishSignIn, PENDING_COOKIE } from "@/server/compte";

export async function GET(req: Request) {
  try {
    const person = await finishSignIn(req.url, (await cookies()).get(PENDING_COOKIE)?.value);
    // person = { id, name, email, role: "admin" | "member", twoFactor, authTime, level, amr, idToken, sessionId, next }
    // Ici : retrouver ou créer le compte local par person.id (ou par e-mail), puis ouvrir la session de l'outil.
  } catch (error) {
    // Retour à la page de connexion de l'outil avec (error as Error).message
  }
}
```

Pense à exclure `/api/auth/compte` du middleware qui protège l'outil, comme pour `api/auth/lamio` aujourd'hui.

[`exemples/outil-demo.ts`](../exemples/outil-demo.ts) montre le tout en 60 lignes.

## Ce que l'outil reçoit

| Champ | Contenu |
| --- | --- |
| `id` | Identifiant stable de la personne, le même dans tous les outils. Pour un compte repris de Lamio, c'est son identifiant Lamio |
| `name`, `email` | Nom affiché et e-mail |
| `role` | `admin` ou `member`, comme dans Lamio |
| `twoFactor` | `true` si le compte est protégé par une double authentification |
| `authTime` | Quand la personne a prouvé son identité pour la dernière fois |
| `level` | Comment cette connexion a été prouvée : `2` deux preuves, `1` le mot de passe seul, `0` inconnu (voir plus bas) |
| `amr` | Les moyens utilisés (RFC 8176) : `pwd`, `otp`, `hwk` ou `swk` (clé d'accès), `user`, `mfa` |

Le service refuse de donner une identité à un outil qui n'est pas ouvert à la personne. L'outil n'a donc pas à vérifier les droits d'accès.

## Niveaux de preuve et reconnexion à la demande

Chaque session du compte retient comment la personne a prouvé son identité. L'ID token le dit à l'outil
(OpenID Connect Core §2) :

| `acr` | `amr` | Connexion |
| --- | --- | --- |
| `urn:postmelo:acr:2fa` | `pwd otp mfa` | mot de passe et code de l'application (ou code de secours) |
| `urn:postmelo:acr:2fa` | `hwk user mfa` ou `swk user mfa` | clé d'accès, vérifiée par l'appareil (empreinte, visage ou code) ; `swk` si elle est synchronisée entre appareils |
| `urn:postmelo:acr:2fa` | `pwd mfa` | mot de passe sur un appareil de confiance : le code y a été tapé il y a moins de 30 jours |
| `urn:postmelo:acr:1fa` | `pwd` | mot de passe seul (compte sans double authentification) |
| `0` | (absent) | inconnu : session ouverte avant ces niveaux, ou admin qui agit à la place d'un membre |

`person.twoFactor` dit seulement que le compte a une double authentification. Pour savoir si *cette* connexion l'a utilisée, lire `person.level`.

**Demander deux preuves.** `startSignIn({ twoFactors: true })` (paramètre standard `acr_values=urn:postmelo:acr:2fa`,
ou une demande `claims` avec `"acr": { "essential": true, "values": [...] }`). Une session plus faible se reconnecte,
et la page de connexion dit pourquoi. Une personne sans code ni clé d'accès arrive sur une page qui lui explique
comment en ajouter une, et l'outil ne reçoit rien. Avec `prompt=none`, l'outil reçoit l'erreur `login_required`.
`finishSignIn` vérifie de son côté que la réponse a bien le niveau demandé.

**Exiger deux preuves pour tout l'outil.** Côté compte, `<OUTIL>_TWO_FACTOR=1` (par exemple `CAIRN_TWO_FACTOR=1`) :
le compte n'ouvre l'outil qu'à une session à deux preuves, quoi que l'outil demande, et refuse de renouveler les
jetons d'une session plus faible (par exemple ouverte avant la règle).

**Demander une connexion récente.** `startSignIn({ maxAge: 300 })` oblige à s'être connecté dans les cinq dernières minutes ;
`maxAge: 0` (ou `prompt=login`) redemande toujours. `authTime` donne alors l'heure de cette nouvelle connexion, et `finishSignIn` la vérifie.

### Le cas de Cairn (coffre de clés)

Cairn demande `startSignIn({ twoFactors: true })` et ouvre le coffre si `person.level === 2`, sans redemander son
propre code : la double vérification de Cairn n'est plus utile. Côté compte, `CAIRN_TWO_FACTOR=1` ferme la porte
même à une ancienne version de Cairn. Pour une action sensible (exporter le coffre), `startSignIn({ twoFactors: true, maxAge: 300 })`.

L'admin du compte suit la même règle : il ne s'ouvre qu'à une session de moins de 12 heures ouverte avec deux preuves.

## Se déconnecter partout

`signOutUrl(person.idToken)` donne l'adresse qui ferme aussi la session du compte. Sans elle, « se déconnecter » ne quitte que l'outil.

### Et dans l'autre sens : le compte prévient l'outil

Quand la session du compte se termine (déconnexion, appareil déconnecté depuis la page du compte, action de
l'admin), le compte peut prévenir l'outil tout de suite, de serveur à serveur (OpenID Connect Back-Channel
Logout). Pour ça :

1. côté outil, une route `POST /api/auth/compte/backchannel-logout` :
   `const ended = await readLogoutToken(await req.text())`, puis fermer les sessions de l'outil ouvertes avec
   `person.sessionId === ended.sessionId`, et répondre 200 (400 si `readLogoutToken` refuse) ;
2. côté compte, `<OUTIL>_BACKCHANNEL_LOGOUT=1`.

`readLogoutToken` vérifie tout : signature par une clé du compte, émetteur, destinataire, âge, type de jeton,
et qu'il ne sert qu'une fois. `exemples/outil-demo.ts` montre la route complète.

## Jetons de renouvellement

Un outil qui demande `offline_access` reçoit un jeton de renouvellement. Il ne vit pas plus longtemps que la
session du compte d'où il vient : il cesse de marcher quand la personne se déconnecte (de l'outil « partout »
ou du compte), quand cet appareil est déconnecté depuis la page du compte, et pour tous les appareils après un
nouveau mot de passe ou une action de l'admin sur le compte (mot de passe provisoire, appareils déconnectés,
rôle changé, compte bloqué ou supprimé). L'outil renvoie alors la personne vers la page de connexion.

Un jeton d'accès (et le jeton d'identité) vit 10 minutes. Chaque renouvellement donne un nouveau jeton de
renouvellement et révoque l'ancien : l'outil doit toujours garder le dernier reçu. Un jeton de renouvellement
présenté une deuxième fois veut dire qu'une copie circule : le compte refuse, révoque tous les jetons de cet outil
pour cette personne et l'inscrit au journal (`outil.jeton-rejoue`). L'outil peut aussi rendre ses jetons à la
déconnexion (`/oauth2/revoke`, RFC 7009) ; un jeton déjà mort y répond 200 comme les autres.

## Apps Mac et iOS

Même parcours, dans une fenêtre du navigateur du système (`ASWebAuthenticationSession`), avec une bibliothèque
OpenID Connect comme AppAuth. Il faudra alors déclarer un client « public » (sans secret) : pas encore prévu dans cette version.

## Adresses standard

Tout est annoncé à `COMPTE_URL/api/auth/.well-known/openid-configuration`. L'émetteur (`iss`) est `COMPTE_URL/api/auth`.
Les clés de signature changent tous les 90 jours, la suivante étant publiée une semaine avant : un outil qui
relit `/jwks` quand il voit une clé inconnue (openid-client et `clients/compte.ts` le font) n'a rien à prévoir.
Voir [CLES-DE-SIGNATURE.md](CLES-DE-SIGNATURE.md).

## Règles du protocole (OAuth 2.1)

Le compte refuse tout ce qui sort de ce parcours :

- seulement le code d'autorisation (`response_type=code`), toujours avec PKCE `S256` ; ni flux implicite, ni mot de
  passe envoyé par l'outil, ni `client_credentials` ;
- l'adresse de retour doit être exactement celle déclarée : pas de barre finale, de paramètre ou de fragment en plus ;
- le secret part dans l'en-tête `Authorization` (`client_secret_basic`), jamais dans le corps ;
- la réponse d'autorisation porte toujours `iss` (RFC 9207). L'outil doit vérifier qu'il vaut l'émetteur, et refuser
  la réponse s'il manque. openid-client le fait tout seul ; `clients/compte.ts` aussi depuis COMPTE-23 : un outil qui
  en garde une copie plus ancienne doit reprendre la nouvelle.
