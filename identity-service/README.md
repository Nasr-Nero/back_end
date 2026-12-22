# TaskD Backend (`identity-service`)

API NestJS/TypeScript avec PostgreSQL. Les routes utilisent le préfixe
`/api/v1` et le port `4000` par défaut.

## Configuration locale

1. Copier `.env.example` vers `.env`, puis définir les valeurs PostgreSQL et
   remplacer `JWT_SECRET` par une valeur aléatoire privée (au moins 32 octets).
2. Créer la base PostgreSQL indiquée par `DATABASE_NAME`.
3. Installer et démarrer depuis ce dossier :

   ```powershell
   pnpm install
   pnpm run start:dev
   ```

`DatabaseModule` applique la migration versionnée `001_initial_schema` au
démarrage et consigne son application dans `schema_migrations`. La base de
données doit donc être disponible dès le démarrage du service. Avant une
évolution du schéma, ajouter une nouvelle migration versionnée; sauvegarder et
tester les migrations sur une copie de la base avant le déploiement.

`GET /api/v1/health` vérifie que l’API et PostgreSQL répondent. La route renvoie
`503` si la base est indisponible.

## Authentification

Les routes d'authentification posent un JWT dans un cookie `HttpOnly`; le
frontend ne doit ni lire ni fabriquer ce cookie. En production, le cookie est
`Secure` et `SameSite=None`. `SESSION_COOKIE_NAME` permet de choisir son nom.

| Méthode et route | Accès | Corps / résultat |
|---|---|---|
| `POST /api/v1/auth/register` | Public | `{ "firstName", "lastName", "email", "phone", "profession", "password", "role": "CLIENT" }` ; renvoie `{ "user": { "id", "email", "role" } }` et pose le cookie. `role` accepte `CLIENT` ou `PROVIDER` et vaut `CLIENT` par défaut. |
| `POST /api/v1/auth/login` | Public | `{ "identifier": "email", "password" }` ; renvoie le profil et pose le cookie. |
| `GET /api/v1/auth/me` | Session requise | Renvoie l'utilisateur authentifié. |
| `POST /api/v1/auth/logout` | Public | Efface le cookie de session. |

Utiliser `credentials: 'include'` dans le frontend. En production, définir
`JWT_SECRET`, `SESSION_COOKIE_NAME` et `FRONTEND_ORIGIN`. Le secret JWT est
obligatoire en production; en développement, un secret temporaire est généré
au démarrage si aucun n'est fourni.

## Parcours offre, tâches et candidature

1. `POST /api/v1/offers` — rôle `CLIENT`, corps `{ "title", "city", "budget" }`.
   La réponse contient l'offre créée et son identifiant.
2. `POST /api/v1/uploads` — session requise, `multipart/form-data`, champ
   `file`. Limite de 10 Mo; formats autorisés : JPG, PNG, PDF, DOCX et PPT.
   La réponse fournit un identifiant UUID et une URL API.
3. `POST /api/v1/offers/:offerId/tasks` — rôle `CLIENT`, corps :

   ```json
   {
     "title": "Créer la page d'accueil",
     "description": "Concevoir une page responsive",
     "deadline": "2027-01-15",
     "skills": ["Web Design"],
     "level": "Expert",
     "currency": "XOF",
     "budgetMin": 30000,
     "budgetMax": 60000,
     "attachmentIds": []
   }
   ```

   Le propriétaire de l'offre doit être l'utilisateur connecté. Les pièces
   jointes doivent avoir été téléversées par ce même utilisateur.
4. `POST /api/v1/tasks/:taskId/quiz` — rôle `CLIENT`, propriétaire de l'offre
   uniquement. Corps : `{ "title", "questions": [{ "id", "prompt", "options": [{ "id", "label", "correct" }] }] }`.
   `GET /api/v1/tasks/:taskId/quiz` renvoie les questions sans les réponses.
5. `POST /api/v1/applications` — rôle `PROVIDER`, corps
   `{ "offerId": 1, "proposedRate": 30000 }`. L'identité du postulant vient de
   la session, jamais du corps envoyé par le frontend. Une offre doit être
   `OPEN`; une seule candidature par prestataire et offre est permise.
6. `GET /api/v1/applications` — session requise. Un `PROVIDER` reçoit ses
   candidatures; un `CLIENT` reçoit celles associées à ses offres.
7. `GET /api/v1/offers/:offerId/tasks` — liste les tâches de l'offre.
   `GET /api/v1/uploads/:uuid` sert le fichier à une session authentifiée.

Les contrôles de rôle et de session sont côté backend. Les offres peuvent être
consultées publiquement; leur création et celle des tâches/quiz sont réservées
aux `CLIENT`, tandis que les candidatures sont réservées aux `PROVIDER`.

## CORS, fichiers et production

`FRONTEND_ORIGIN` contient l'origine frontend autorisée (plusieurs origines
peuvent être séparées par des virgules). CORS autorise les credentials et les
requêtes de modification provenant uniquement de ces origines.

Les fichiers sont enregistrés dans le dossier local `uploads/`. En production,
monter ce chemin sur un volume persistant ou remplacer le stockage local par un
stockage objet : le disque éphémère d'un hébergeur ne suffit pas.

La configuration backend se fait dans `.env` localement ou dans les secrets de
l'hébergeur. Ne jamais exposer `JWT_SECRET` ou les identifiants PostgreSQL dans
le frontend. `.env.example` contient uniquement les noms de variables et des
valeurs de remplacement.

## Vérification

```powershell
pnpm run build
pnpm test -- --runInBand
```

Le test e2e et les routes nécessitent une base PostgreSQL configurée et
accessible.
