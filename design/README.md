# Design system PostMelo (Storybook)

Catalogue vivant des tokens et des composants de la suite. Il lit directement le code du hub
(`../src/app/globals.css`, `../src/components/`) : rien n'est recopié, donc rien ne peut diverger.

## En local

```sh
pnpm install            # à la racine du dépôt (les composants du hub en ont besoin)
cd design
pnpm install
pnpm dev                # http://localhost:6006
pnpm check              # contrastes des tokens et des accents, jour et nuit
pnpm build              # site statique dans design/dist
```

Barre d'outils : **Thème** (auto, jour, nuit) et **Logiciel** (accent de Lamio, Cairn, TickUp…).

## Où sont les choses

- `stories/fondations/` : couleurs (contrastes calculés en direct), accents de la suite, typographie, forme, mouvement.
- `stories/composants/` : Button, Field, Badge, Card/Stat/Panel, Avatar, Kbd, pictos, PageHeader, Modal.
- `stories/modeles/` : la vraie barre latérale de l'admin, le gabarit d'un logiciel, les toasts.
- `src/accents.ts` : l'accent jour et nuit de chaque logiciel. À tenir à jour avec les apps.
- `checks/contrast.mjs` : refuse tout texte sous 4.5:1 (encres et accents). Lancé par la CI (`.github/workflows/design.yml`).

## Mise en ligne sur design.postmelo.ch

La CI construit le site et le garde comme artefact `storybook-static`. Sur le VPS, Caddy le sert tel quel :

```caddy
design.postmelo.ch {
	root * /srv/design
	file_server
	encode zstd gzip
}
```

Copie du build (depuis un poste avec l'artefact décompressé dans `dist/`) :
`rsync -a --delete dist/ antoine-vps:/srv/design/`, puis recharger Caddy. Ne jamais construire sur le VPS.
