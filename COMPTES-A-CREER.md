# Comptes à créer pour lancer Simboard — dans cet ordre

## Maintenant (tous gratuits)

1. **GitHub** (github.com) — le coffre du code.
   → Crée un dépôt nommé `simboard` et déposes-y le contenu du dossier
   `simboard-site-public` (guide : README-DEPLOIEMENT.md, étape 1).
2. **Supabase** (supabase.com) — comptes des membres, base de données,
   fichiers CC. Plan **Free**, région européenne.
   → Colle `supabase/schema.sql` dans le SQL Editor et clique **Run**
   (étape 2 du guide).
3. **Cloudflare** (cloudflare.com) — héberge le site ET stocke les
   fichiers CC sur **R2** (10 Go gratuits, téléchargements gratuits,
   contre 1 Go chez Supabase).
   → Active **R2 Object Storage** et crée le bucket privé
   `simboard-cc-files`, puis **Workers & Pages → Create → Pages →
   Connect to Git**, dépôt `simboard`, build `npm run build`, sortie
   `dist`, les 2 variables ci-dessous, et le binding R2 `CC_FILES`
   (étape 3 du guide).
   ⚠️ Activer R2 demande un **moyen de paiement** (carte, PayPal…),
   même pour rester dans le gratuit. Sous 10 Go : **0 €**. Au-delà,
   environ 0,015 $/Go/mois facturés sans plafond automatique →
   active une alerte de facturation Cloudflare.

## À me renvoyer ensuite (uniquement du public, jamais de secret)

- L'adresse du site donnée par Cloudflare (ex. `https://simboard.pages.dev`)
- L'URL de ton dépôt GitHub
- Le **Project URL** Supabase (ex. `https://abcdefgh.supabase.co`)
- La clé **anon / public** Supabase (elle est faite pour être publique)

🚫 **Ne m'envoie jamais** : mot de passe, clé **service_role** Supabase,
mot de passe de base de données, codes de connexion. Si un écran te
demande de partager un secret, arrête-toi et demande-moi.

## Plus tard (quand le site tourne)

4. **SMTP e-mail** — Resend ou Brevo (gratuit pour démarrer), pour que
   les e-mails d'inscription arrivent vraiment. Dès l'ouverture publique.
5. **Nom de domaine** — payant (environ une dizaine d'euros par an),
   chez Cloudflare Registrar, OVH ou Porkbun. Vise du type
   `simboard-cc.fr` ; « Simboard » seul est déjà pris ailleurs.
6. **Stripe** — phase 2, quand tu voudras encaisser accès anticipé et
   Premium sur Simboard. Demandera identité + compte bancaire, et un
   statut adapté pour vendre régulièrement. Rien à créer maintenant :
   en attendant, lien de paiement externe par publication (Payhip…).
