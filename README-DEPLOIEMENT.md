# Simboard — CC Sims 4 : guide de déploiement pas à pas

Ce dossier contient le vrai site public Simboard, prêt à mettre en ligne.
Tu n'as aucun code à écrire : tu crées 3 comptes gratuits, tu colles un
texte SQL, tu copies 2 clés publiques, et Cloudflare publie le site.

**Architecture choisie (et pourquoi)**
- **Cloudflare Pages** héberge le site : gratuit, et l'usage commercial
  y est autorisé (contrairement à l'offre gratuite de Vercel).
- **Supabase** gère les comptes, la base de données et les petites
  images : offre gratuite pour démarrer.
- **Cloudflare R2** stocke les fichiers CC (`.package`, `.zip`) :
  **10 Go gratuits** et **téléchargements gratuits sans limite**,
  contre 1 Go seulement chez Supabase. Au-delà, environ 0,015 $ par
  Go et par mois (vérifie le tarif du moment). Les fichiers ne sont
  jamais publics en direct : le site les sert via des fonctions
  serveur qui vérifient les droits (gratuit publié = tout le monde ;
  accès anticipé ou brouillon = propriétaire/admin uniquement).
- **Stripe** viendra en phase 2 pour encaisser accès anticipé et Premium.
  En attendant, chaque créateur peut mettre son propre lien de paiement
  (Payhip, Gumroad…) sur ses publications payantes. Simboard n'encaisse
  rien et ne fait jamais semblant.

---

## Étape 1 — Compte GitHub (le coffre du code)

1. Va sur **github.com** → **Sign up**, crée ton compte gratuit.
2. Clique **+** en haut à droite → **New repository**.
3. Nom : `simboard`. Laisse **Public** ou choisis **Private**, les deux
   marchent avec Cloudflare. Clique **Create repository**.
4. Sur la page du dépôt vide, clique **uploading an existing file**.
5. Glisse-dépose **tout le contenu de ce dossier** (`simboard-site-public`),
   pas le dossier lui-même : `package.json`, `index.html`, `src/`,
   `public/`, `supabase/`, les fichiers `.md`, etc.
   ⚠️ Ne dépose jamais de fichier `.env` avec de vraies clés, ni le dossier
   `node_modules` s'il existe chez toi.
6. Clique **Commit changes**.

> Si l'envoi de dossiers coince dans le navigateur, dis-le à Bulle :
> elle te guidera autrement. Ne mets aucun mot de passe dans le dépôt.

## Étape 2 — Compte Supabase (comptes + données + fichiers)

1. Va sur **supabase.com** → **Start your project** → inscris-toi
   (tu peux utiliser ton compte GitHub).
2. **New project** :
   - Nom : `simboard`
   - Mot de passe de base de données : génère-en un fort et **garde-le
     dans ton gestionnaire de mots de passe**. Tu n'en auras pas besoin
     au quotidien, mais il ne se récupère pas facilement.
   - Région : choisis une région européenne (Paris ou Francfort si proposées).
   - Plan : **Free**.
3. Attends la création du projet (quelques minutes).
4. Dans le menu de gauche, ouvre **SQL Editor** → **New query**.
5. Ouvre le fichier `supabase/schema.sql` de ce dossier, copie **tout**
   son contenu, colle-le dans l'éditeur, clique **Run**.
   Tu dois voir un message de succès. Ce script crée les tables, la
   sécurité (chaque membre ne peut toucher qu'à ses affaires, les
   brouillons sont privés, toi seule modères), l'espace des images,
   ton profil créateur à réclamer et tes 2 premiers CC en brouillon.
6. Récupère tes 2 clés publiques : **Project Settings** (engrenage) →
   **API**. Note :
   - **Project URL** (ressemble à `https://abcdefgh.supabase.co`)
   - la clé **anon / public** (longue suite de caractères)
   ⚠️ La clé **service_role** est un secret absolu : ne la copie nulle
   part dans le site, ne l'envoie à personne, pas même à Bulle.

## Étape 3 — Compte Cloudflare (mise en ligne + fichiers R2)

1. Va sur **cloudflare.com** → **Sign up**, crée ton compte gratuit.
2. Active le stockage des fichiers : menu **R2 Object Storage** →
   **Purchase R2 Plan** / activer R2.
   ⚠️ **Honnêtement : Cloudflare demande un moyen de paiement**
   (carte, PayPal…) pour activer R2, **même pour rester dans le
   gratuit**. Tant que tu restes sous 10 Go de fichiers, tu paies
   **0 €** ; au-delà, le dépassement est facturé sur ce moyen de
   paiement, sans plafond automatique. Pour te protéger : dans
   Cloudflare, active une **alerte de facturation** (Billing →
   notifications) et jette un œil à l'usage R2 de temps en temps.
3. Crée le bucket : **R2 Object Storage** → **Create bucket** →
   nom exact : `simboard-cc-files`. Laisse-le **privé** (ne pas
   activer l'accès public : le site sert les fichiers lui-même,
   après vérification des droits).
4. Menu de gauche : **Workers & Pages** → **Create** → onglet **Pages**
   → **Connect to Git**.
5. Autorise Cloudflare à accéder à ton GitHub, choisis le dépôt `simboard`.
6. Réglages de construction :
   - Framework preset : **Vite** (ou « None » si Vite n'est pas proposé)
   - Build command : `npm run build`
   - Build output directory : `dist`
7. Avant de déployer, ouvre **Environment variables** et ajoute :
   - `VITE_SUPABASE_URL` = ton Project URL Supabase
   - `VITE_SUPABASE_ANON_KEY` = ta clé anon/public
   (Les fonctions serveur qui servent les fichiers R2 réutilisent ces
   deux mêmes valeurs publiques ; aucun secret supplémentaire.)
9. Vérifie le branchement du bucket : projet Pages `simboard` →
   **Settings** → **Functions** → **R2 bucket bindings** → ajoute
   si absent : nom de variable `CC_FILES`, bucket `simboard-cc-files`,
   puis **Retry deployment** si tu viens de l'ajouter.
8. Clique **Save and Deploy**. Au bout d'une ou deux minutes, Cloudflare
   te donne l'adresse du site, du type `https://simboard.pages.dev`.

## Étape 4 — Brancher les e-mails de connexion

1. Retourne dans Supabase → **Authentication** → **URL Configuration**.
2. **Site URL** : mets l'adresse Cloudflare de ton site.
3. **Redirect URLs** : ajoute la même adresse suivie de `/**`
   (ex. `https://simboard.pages.dev/**`).
4. Enregistre.

⚠️ **Limite connue** : les e-mails d'inscription intégrés de Supabase
gratuit sont très limités (quelques envois par heure) et peuvent arriver
en spam. Dès que tu ouvres au public, branche un SMTP personnalisé :
crée un compte gratuit chez **Resend** ou **Brevo**, puis dans Supabase →
**Authentication** → **SMTP Settings**, recopie l'hôte, le port,
l'identifiant et le mot de passe SMTP qu'ils te donnent, avec ton adresse
d'expéditeur. Bulle peut te guider écran par écran.

## Étape 5 — Devenir admin et réclamer tes 2 CC

1. Ouvre ton site, clique **Inscription**, crée ton compte avec ton
   e-mail et le pseudo que tu veux.
2. Confirme ton e-mail si on te le demande, puis connecte-toi.
3. Dans Supabase → **Authentication** → **Users**, clique sur ton
   utilisateur et copie son **UUID** (long identifiant).
4. Supabase → **SQL Editor** → **New query**, colle ceci en remplaçant
   `TON-UUID` par l'identifiant copié, puis **Run** :

```sql
begin;
delete from public.profiles
 where owner_id = 'TON-UUID' and username <> 'creatrice-simboard';
update public.profiles
   set owner_id = 'TON-UUID', role = 'admin'
 where username = 'creatrice-simboard';
commit;
```

5. Recharge ton site : tu es admin (menu **Modération** visible), et tes
   2 brouillons t'attendent dans **Espace créateur** :
   la table basse 6 matières et les baskets crème/bordeaux.
   Tu peux changer ton pseudo et ta bio dans **Mon profil**.

## Étape 6 — Publier tes premiers CC

1. **Espace créateur** → ta table basse → **Modifier**.
2. Dépose le fichier `.package` (ou `.zip`) quand il est prêt,
   vérifie les images et la description, clique **Publier**.
   En tant qu'admin, ta publication apparaît immédiatement.
3. Les autres créateurs, eux, passent par ta modération :
   menu **Modération** → **Approuver** ou **Refuser**.
4. Pour les baskets : publie seulement la version **sans logos de
   marques**, surtout si un jour tu la vends.

## Étape 7 — Nom de domaine (quand tu veux, payant)

1. Achète un domaine chez un registrar (Cloudflare Registrar, OVH,
   Porkbun…). « Simboard » seul est déjà utilisé par des produits sans
   rapport : vise un nom du type `simboard-cc.fr` ou `simboard.gg`
   (disponibilité et prix à vérifier au moment de l'achat, en général
   une dizaine d'euros par an).
2. Cloudflare → ton projet Pages → **Custom domains** → **Set up a
   custom domain** → suis les instructions (si le domaine est chez
   Cloudflare, tout est automatique ; sinon, on te donnera un
   enregistrement DNS à copier chez ton registrar).
3. Mets à jour **Site URL** et **Redirect URLs** dans Supabase
   (étape 4) avec la nouvelle adresse.
4. Partout (bio TikTok, descriptions), écris **« Simboard — CC Sims 4 »**
   pour qu'on te trouve facilement.

## Limites gratuites et quand passer en payant

- **Cloudflare R2 gratuit** : 10 Go de fichiers CC, téléchargements
  gratuits sans limite, 50 Mo maximum par fichier côté Simboard.
  Au-delà de 10 Go : environ 0,015 $/Go/mois, facturé sur le moyen de
  paiement ajouté à l'activation (étape 3.2), sans plafond automatique
  → alerte de facturation conseillée.
- **Supabase gratuit** : 500 Mo de base de données, 1 Go pour les
  images, et le projet se met **en pause après 1 semaine sans
  activité** (il se réactive depuis le tableau de bord Supabase,
  bouton **Restore** ; pendant la pause, le site ne peut ni connecter
  ni télécharger). Passe à l'offre payante quand : la pause te gêne,
  ou tu veux des sauvegardes automatiques.
- **Cloudflare Pages gratuit** : largement suffisant pour démarrer,
  usage commercial autorisé.
- **E-mails** : SMTP personnalisé dès l'ouverture publique (étape 4).
- **Stripe (phase 2)** : quand tu voudras encaisser l'accès anticipé et
  le Premium directement sur Simboard, avec reversement aux créateurs
  (Stripe Connect). Stripe demandera ton identité et un compte bancaire,
  prendra des frais par transaction, et vendre régulièrement suppose un
  statut adapté (micro-entreprise par exemple) et de déclarer les revenus.
  On fera cette étape ensemble, rien à créer maintenant.

## Checklist de test avant d'ouvrir au public

- [ ] Inscription d'un compte test + e-mail de confirmation reçu
- [ ] Connexion / déconnexion
- [ ] Publier un CC avec images + fichier `.package`, le voir en
      modération, l'approuver, le télécharger depuis un autre compte
- [ ] CC en accès anticipé : bouton d'achat = ton lien externe,
      fichier non téléchargeable avant la date gratuite
- [ ] Like, favori, tableau, commentaire, suivre un créateur, signalement
- [ ] Recherche par mot et recherche par image (📷)
- [ ] Bascule FR/EN, affichage sur téléphone
- [ ] Pages légales complétées : ton nom ou raison sociale et un e-mail
      de contact dans les mentions légales (brouillons fournis dans le site)
- [ ] Publicités : désactivées par défaut, activables dans **Modération**

## En cas de souci

- **Le site affiche « Aperçu local »** : les variables
  `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` manquent dans
  Cloudflare (étape 3.7), ou le déploiement date d'avant leur ajout :
  ajoute-les puis **Retry deployment**.
- **Inscription impossible / e-mail jamais reçu** : vérifie les spams,
  puis la limite d'e-mails Supabase → branche le SMTP (étape 4).
- **Erreur SQL à l'étape 2.5** : recopie tout le fichier sans rien
  tronquer ; le script peut être relancé sans danger.
- **Le site ne charge plus les données** : projet Supabase en pause
  après 1 semaine d'inactivité → tableau de bord Supabase → **Restore**.
- **Upload refusé** : fichier de plus de 50 Mo, ou format non prévu
  (`.package`, `.zip`, `.ts4script` pour les fichiers ; images pour
  les visuels).
- **« Stockage R2 non branché »** : le bucket `simboard-cc-files`
  n'existe pas encore ou le binding `CC_FILES` manque dans
  **Settings → Functions → R2 bucket bindings** (étape 3.9),
  puis redéploie.
