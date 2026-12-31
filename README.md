# Koyi Admin Studio

## Configuration Supabase

1. Copiez `.env.example` vers `.env.local`, puis renseignez l’URL Supabase et la clé publishable du projet.
2. Ouvrez `supabase/setup.sql` dans le SQL Editor et exécutez le script complet. Il est réexécutable pour le schéma Koyi : tables existantes conservées, politiques et triggers nommés recréés. Il n’insère pas de cours, langues ni statistiques de démonstration. Il ne corrige pas automatiquement un schéma existant incompatible.
3. Créez le compte administrateur dans **Authentication → Users**. Pour tester avec une adresse qui ne reçoit pas de courrier, désactivez temporairement la confirmation des e-mails dans les paramètres du fournisseur Email. Réactivez-la ensuite avec un fournisseur e-mail configuré.
4. Après la création du compte, copiez la requête commentée à la fin de `supabase/setup.sql`, remplacez `ADMIN_EMAIL_HERE` par son e-mail, puis exécutez-la dans le SQL Editor. Cela attribue le rôle admin; l’inscription publique ne peut pas se donner ce rôle.
5. Pour ajouter les cours de base dans les deux sens, exécutez `supabase/cours_debutant_fr_en.sql`. Ce fichier ajoute aussi les langues français et anglais si elles n’existent pas.
6. Lancez `npm install`, puis `npm run dev`.

Les interfaces partagent le même projet Supabase :

- Utilisateur : http://localhost:5173/app
- Administrateur : http://localhost:5173/admin

Ajoutez et activez les langues dans l’admin avant de créer des cours. Seules les langues enregistrées et actives dans Supabase sont proposées.

Dans `supabase/setup.sql`, chaque bloc `TABLE PURPOSE` explique à quoi sert la table correspondante. `auth.users` conserve les identifiants; `public.user_profiles` conserve uniquement le profil applicatif.

Ne placez jamais la clé `service_role` dans les variables `VITE_` ou dans le navigateur. L’application utilise uniquement la clé publishable; les autorisations sont contrôlées par RLS.

## Variables d’environnement

`VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` sont nécessaires au démarrage. `.env.local` est ignoré par Git; ne partagez pas ses valeurs.

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
