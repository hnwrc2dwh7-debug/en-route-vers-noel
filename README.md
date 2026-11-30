# En route vers Noël

Calendrier de Noël illustré : un rébus, une énigme et une petite découverte par jour, du 1er au 24 décembre 2026.

Site public : https://en-route-vers-noel-24-surprises.tomitom74.chatgpt.site

## Utilisation

Les cases s’ouvrent à minuit, heure de Paris. Les jours à venir restent fermés et les anciennes cases peuvent toujours être rouvertes. La progression et le choix d’afficher la neige sont conservés dans le navigateur, sans compte.

## Développement

Node.js 20 ou supérieur. Aucune dépendance à installer pour construire le site et tester le serveur.

```sh
npm test
npm run build
```

- `client/` : interface et illustrations originales générées pour le calendrier, au format WebP.
- `data/puzzles.mjs` : les 24 paires de jeux et leurs explications.
- `worker/` : serveur et calendrier de publication.
- `scripts/build.mjs` : construction du Worker autonome dans `dist/server/index.js`.
- `tests/` : tests des dates, du verrouillage et des réponses de l’API.

Le serveur sert l’interface et les seules énigmes déjà débloquées. Les réponses des jours futurs ne sont pas envoyées au navigateur. Le serveur utilise son propre horaire : changer la date du téléphone ou modifier un lien ne débloque pas les cadeaux.

Pour le développement local, un environnement compatible Cloudflare Workers peut lancer `dist/server/index.js` après la construction. Ne pas héberger seulement le dossier `client/` : le calendrier a besoin de l’API du Worker.

## Publication

La configuration `.openai/hosting.json` conserve l’identité du site Sites. L’archive de publication contient ce manifeste et le Worker construit, sans les données sources servies séparément. Publier les sources sur GitHub ne met pas automatiquement à jour le site hébergé.

Un dépôt privé évite de révéler les futures réponses dans le code source. Le site destiné aux copains reste public.
