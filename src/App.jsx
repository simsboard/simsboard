import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase, isConfigured } from './supabaseClient.js';

/* ------------------------------------------------------------------ */
/* Textes FR / EN                                                      */
/* ------------------------------------------------------------------ */
const T = {
  fr: {
    tagline: 'Le Pinterest des CC, mods et terrains Sims 4',
    search: 'Rechercher un CC, un style, un créateur…',
    visual: 'Recherche par image',
    visualHint: 'Importe une photo : Simboard classe les créations par couleurs proches.',
    all: 'Tout', cc: 'CC', mod: 'Mods', lot: 'Terrains',
    publish: 'Publier', login: 'Connexion', signup: 'Inscription', logout: 'Déconnexion',
    dashboard: 'Espace créateur', boards: 'Mes tableaux', favorites: 'Favoris',
    following: 'Abonnements', admin: 'Modération', premium: 'Premium',
    profile: 'Mon profil', free: 'Gratuit', early: 'Accès anticipé',
    download: 'Télécharger', external: 'Télécharger chez le créateur',
    buyExternal: 'Acheter via le lien du créateur',
    noFile: 'Fichier à ajouter par le créateur',
    paymentsSoon: 'Paiements bientôt disponibles',
    freeOn: 'Gratuit le', by: 'par', follow: 'Suivre', unfollow: 'Ne plus suivre',
    like: 'J’aime', save: 'Enregistrer', comment: 'Commenter',
    comments: 'Commentaires', report: 'Signaler', similar: 'Créations similaires',
    emptyFeed: 'Rien ici pour l’instant — le site démarre à peine. Sois la première personne à publier !',
    emptySearch: 'Aucune création ne correspond. Essaie un autre mot ou une autre image.',
    needAccount: 'Crée un compte gratuit pour faire ça.',
    demo: 'Aperçu local : connecte Supabase (voir README-DEPLOIEMENT.md) pour activer comptes, publication et téléchargements.',
    draft: 'Brouillon', pending: 'En modération', published: 'Publié', rejected: 'Refusé',
    featured: 'À la une', ad: 'Publicité', downloads: 'téléchargements',
    followers: 'abonnés', creations: 'créations',
    heroTitle: 'Trouve tes CC par l’image, garde-les dans tes tableaux.',
    heroSub: 'CC, mods et terrains pour Les Sims 4, publiés par les créateurs eux-mêmes. Téléchargement direct ou lien vers leur site, à leur choix.',
    creatorsTitle: 'Créateurs : 0 % de commission sur vos 3 premières publications payantes',
    creatorsSub: 'Ensuite 8 % en standard, 5 % en Créateur Pro (frais de paiement en plus).',
    back: 'Retour', edit: 'Modifier', del: 'Supprimer', saveBtn: 'Enregistrer',
    cancel: 'Annuler', loading: 'Chargement…', error: 'Oups : ',
    install: 'Comment installer un CC', rules: 'Règles créateurs',
    legal: 'Mentions légales', terms: 'CGU', privacy: 'Confidentialité', about: 'À propos',
    fanNote: 'Simboard est un projet de fan, non affilié à EA, Maxis ou Les Sims.',
    sortRecent: 'Plus récents', sortPopular: 'Plus téléchargés', sortLiked: 'Plus aimés',
    match: 'de ressemblance',
  },
  en: {
    tagline: 'The Pinterest for Sims 4 CC, mods and lots',
    search: 'Search CC, a style, a creator…',
    visual: 'Search by image',
    visualHint: 'Upload a photo: Simboard ranks creations by similar colours.',
    all: 'All', cc: 'CC', mod: 'Mods', lot: 'Lots',
    publish: 'Publish', login: 'Log in', signup: 'Sign up', logout: 'Log out',
    dashboard: 'Creator space', boards: 'My boards', favorites: 'Favourites',
    following: 'Following', admin: 'Moderation', premium: 'Premium',
    profile: 'My profile', free: 'Free', early: 'Early access',
    download: 'Download', external: 'Download from the creator',
    buyExternal: 'Buy via the creator’s link',
    noFile: 'File to be added by the creator',
    paymentsSoon: 'Payments coming soon',
    freeOn: 'Free on', by: 'by', follow: 'Follow', unfollow: 'Unfollow',
    like: 'Like', save: 'Save', comment: 'Comment',
    comments: 'Comments', report: 'Report', similar: 'Similar creations',
    emptyFeed: 'Nothing here yet — the site is just starting. Be the first to publish!',
    emptySearch: 'No creation matches. Try another word or image.',
    needAccount: 'Create a free account to do that.',
    demo: 'Local preview: connect Supabase (see README-DEPLOIEMENT.md) to enable accounts, publishing and downloads.',
    draft: 'Draft', pending: 'In moderation', published: 'Published', rejected: 'Rejected',
    featured: 'Featured', ad: 'Advertisement', downloads: 'downloads',
    followers: 'followers', creations: 'creations',
    heroTitle: 'Find CC by image, keep it in your boards.',
    heroSub: 'CC, mods and lots for The Sims 4, published by creators themselves. Direct download or link to their site, their choice.',
    creatorsTitle: 'Creators: 0% commission on your first 3 paid publications',
    creatorsSub: 'Then 8% standard, 5% Creator Pro (payment fees extra).',
    back: 'Back', edit: 'Edit', del: 'Delete', saveBtn: 'Save',
    cancel: 'Cancel', loading: 'Loading…', error: 'Oops: ',
    install: 'How to install CC', rules: 'Creator rules',
    legal: 'Legal notice', terms: 'Terms', privacy: 'Privacy', about: 'About',
    fanNote: 'Simboard is a fan project, not affiliated with EA, Maxis or The Sims.',
    sortRecent: 'Newest', sortPopular: 'Most downloaded', sortLiked: 'Most liked',
    match: 'match',
  },
};

const CATEGORIES = [
  'mobilier', 'construction', 'vêtements', 'chaussures', 'cheveux',
  'maquillage', 'accessoires', 'gameplay', 'poses', 'terrains', 'autre',
];

const DEMO_CREATOR = {
  id: '11111111-1111-1111-1111-111111111111', username: 'creatrice-simboard',
  display_name: 'Créatrice Simboard', avatar_color: '#ff5a76', role: 'creator',
  bio: 'Fondatrice de Simboard — CC Sims 4.', tiktok_url: 'https://www.tiktok.com/@simboard7',
};
const DEMO = [
  {
    id: '22222222-2222-2222-2222-222222222222', creator_id: DEMO_CREATOR.id,
    creator: DEMO_CREATOR, title: 'Table basse sphérique — 6 matières',
    title_en: 'Spherical coffee table — 6 finishes',
    description: 'Table basse ronde à pieds sphériques, style méditerranéen moderne. 6 matières. Gratuite, fichier .package à déposer avant publication.',
    description_en: 'Round coffee table with spherical legs, modern Mediterranean style. 6 finishes. Free, .package to be uploaded before publishing.',
    type: 'cc', category: 'mobilier', tags: ['table basse', 'méditerranéen', 'bois'],
    colors: ['#5b3a29', '#d9b48f', '#c96f52', '#8a9160'], style: 'Méditerranéen moderne',
    access: 'free', price_cents: 0, download_kind: 'none', status: 'draft',
    downloads_count: 0, likes_count: 0, featured: false,
    creation_images: [
      { image_url: '/seed/table-principale.jpg', sort: 0 },
      { image_url: '/seed/table-01.jpg', sort: 1 },
      { image_url: '/seed/table-04.jpg', sort: 2 },
      { image_url: '/seed/table-06.jpg', sort: 3 },
    ],
  },
  {
    id: '33333333-3333-3333-3333-333333333333', creator_id: DEMO_CREATOR.id,
    creator: DEMO_CREATOR, title: 'Baskets basses crème et bordeaux',
    title_en: 'Cream and burgundy low-top sneakers',
    description: 'En préparation : version sans logos de marques à finaliser avant publication.',
    description_en: 'In preparation: version without brand logos to finish before release.',
    type: 'cc', category: 'chaussures', tags: ['baskets', 'sneakers', 'chaussures'],
    colors: ['#f3ead8', '#7a2436', '#c99a5b'], style: 'Réaliste',
    access: 'free', price_cents: 0, download_kind: 'none', status: 'draft',
    downloads_count: 0, likes_count: 0, featured: false,
    creation_images: [{ image_url: '/seed/baskets-01.jpg', sort: 0 }],
  },
];

/* ------------------------------------------------------------------ */
/* Petits utilitaires                                                  */
/* ------------------------------------------------------------------ */
const price = (cents, lang) =>
  new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-GB',
    { style: 'currency', currency: 'EUR' }).format((cents || 0) / 100);

function hexToRgb(hex) {
  const h = (hex || '#888888').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function colorDistance(a, b) {
  const [r1, g1, b1] = hexToRgb(a); const [r2, g2, b2] = hexToRgb(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}
function matchScore(palette, colors) {
  if (!palette.length || !colors?.length) return 0;
  const best = palette.map((p) => Math.min(...colors.map((c) => colorDistance(p, c))));
  const avg = best.reduce((s, v) => s + v, 0) / best.length;
  return Math.max(0, Math.round(100 - avg / 2.2));
}
async function extractPalette(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url;
    });
    const canvas = document.createElement('canvas');
    const S = 60; canvas.width = S; canvas.height = S;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, S, S);
    const data = ctx.getImageData(0, 0, S, S).data;
    const buckets = new Map();
    for (let i = 0; i < data.length; i += 16) {
      const r = data[i] & 0xe0, g = data[i + 1] & 0xe0, b = data[i + 2] & 0xe0;
      if (r > 235 && g > 235 && b > 235) continue; // fond blanc ignoré
      const key = `${r},${g},${b}`;
      buckets.set(key, (buckets.get(key) || 0) + 1);
    }
    return [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([key]) => '#' + key.split(',')
        .map((v) => Number(v).toString(16).padStart(2, '0')).join(''));
  } finally { URL.revokeObjectURL(url); }
}
const titleOf = (c, lang) => (lang === 'en' && c.title_en) ? c.title_en : c.title;
const descOf = (c, lang) => (lang === 'en' && c.description_en) ? c.description_en : c.description;
const coverOf = (c) => [...(c.creation_images || [])]
  .sort((a, b) => a.sort - b.sort)[0]?.image_url || null;

/* ------------------------------------------------------------------ */
/* Application                                                         */
/* ------------------------------------------------------------------ */
export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('simboard-lang') || 'fr');
  const t = T[lang];
  const [view, setView] = useState({ name: 'home' });
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [creations, setCreations] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [likes, setLikes] = useState(new Set());
  const [favorites, setFavorites] = useState(new Set());
  const [boards, setBoards] = useState([]);
  const [boardItems, setBoardItems] = useState([]);
  const [follows, setFollows] = useState(new Set());
  const [adsEnabled, setAdsEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [catFilter, setCatFilter] = useState('all');
  const [sort, setSort] = useState('recent');
  const [palette, setPalette] = useState([]);
  const visualRef = useRef(null);

  const go = (name, extra = {}) => { setView({ name, ...extra }); window.scrollTo(0, 0); };
  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(''), 4500); };
  const fail = (e) => flash(t.error + (e?.message || e));

  const loadAll = useCallback(async () => {
    if (!isConfigured) {
      setCreations(DEMO); setProfiles([DEMO_CREATOR]); setLoading(false);
      return;
    }
    try {
      const [c, p, s] = await Promise.all([
        supabase.from('creations')
          .select('*, creator:profiles!creations_creator_id_fkey(*), creation_images(*)')
          .order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').order('created_at'),
        supabase.from('site_settings').select('*').eq('key', 'ads_enabled').maybeSingle(),
      ]);
      if (c.error) throw c.error;
      setCreations(c.data || []);
      setProfiles(p.data || []);
      setAdsEnabled(s.data?.value === true);
    } catch (e) { fail(e); }
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadMine = useCallback(async (prof) => {
    if (!isConfigured || !prof) return;
    const [l, f, b, fo] = await Promise.all([
      supabase.from('likes').select('creation_id').eq('user_id', prof.id),
      supabase.from('favorites').select('creation_id').eq('user_id', prof.id),
      supabase.from('boards').select('*').eq('owner_id', prof.id).order('created_at'),
      supabase.from('follows').select('creator_id').eq('follower_id', prof.id),
    ]);
    setLikes(new Set((l.data || []).map((r) => r.creation_id)));
    setFavorites(new Set((f.data || []).map((r) => r.creation_id)));
    setBoards(b.data || []);
    setFollows(new Set((fo.data || []).map((r) => r.creator_id)));
    if (b.data?.length) {
      const bi = await supabase.from('board_items').select('*')
        .in('board_id', b.data.map((x) => x.id));
      setBoardItems(bi.data || []);
    } else setBoardItems([]);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);
  useEffect(() => { localStorage.setItem('simboard-lang', lang); }, [lang]);

  useEffect(() => {
    if (!isConfigured) return;
    const apply = async (session) => {
      setUser(session?.user || null);
      if (session?.user) {
        const { data } = await supabase.from('profiles').select('*')
          .eq('owner_id', session.user.id).maybeSingle();
        setProfile(data || null);
        if (data) loadMine(data);
      } else { setProfile(null); }
    };
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => apply(session));
    return () => sub.subscription.unsubscribe();
  }, [loadMine]);

  const requireAccount = () => {
    if (!isConfigured) { flash(t.demo); return false; }
    if (!profile) { flash(t.needAccount); go('auth'); return false; }
    return true;
  };

  /* ----- actions sociales ----- */
  const toggleLike = async (c) => {
    if (!requireAccount()) return;
    const has = likes.has(c.id);
    const next = new Set(likes); has ? next.delete(c.id) : next.add(c.id);
    setLikes(next);
    const q = has
      ? supabase.from('likes').delete().eq('user_id', profile.id).eq('creation_id', c.id)
      : supabase.from('likes').insert({ user_id: profile.id, creation_id: c.id });
    const { error } = await q;
    if (error) { fail(error); loadAll(); } else loadAll();
  };
  const toggleFavorite = async (c) => {
    if (!requireAccount()) return;
    const has = favorites.has(c.id);
    const next = new Set(favorites); has ? next.delete(c.id) : next.add(c.id);
    setFavorites(next);
    const { error } = has
      ? await supabase.from('favorites').delete()
          .eq('user_id', profile.id).eq('creation_id', c.id)
      : await supabase.from('favorites').insert({ user_id: profile.id, creation_id: c.id });
    if (error) fail(error);
  };
  const toggleFollow = async (creatorId) => {
    if (!requireAccount()) return;
    const has = follows.has(creatorId);
    const next = new Set(follows); has ? next.delete(creatorId) : next.add(creatorId);
    setFollows(next);
    const { error } = has
      ? await supabase.from('follows').delete()
          .eq('follower_id', profile.id).eq('creator_id', creatorId)
      : await supabase.from('follows').insert(
          { follower_id: profile.id, creator_id: creatorId });
    if (error) fail(error);
  };

  const download = async (c) => {
    if (!isConfigured) { flash(t.demo); return; }
    try {
      if (c.download_kind === 'external' && c.external_url) {
        await supabase.rpc('record_download', { cid: c.id });
        window.open(c.external_url, '_blank', 'noopener');
      } else if (c.download_kind === 'file' && c.file_path) {
        // Fichier hébergé sur Cloudflare R2, servi par la fonction
        // /api/files/download après vérification des droits.
        const { data: sess } = await supabase.auth.getSession();
        const res = await fetch(
          `/api/files/download?creation_id=${encodeURIComponent(c.id)}`,
          { headers: sess.session
              ? { Authorization: `Bearer ${sess.session.access_token}` } : {} });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || `Téléchargement refusé (${res.status})`);
        }
        const blob = await res.blob();
        const name = (res.headers.get('Content-Disposition') || '')
          .match(/filename="([^"]+)"/)?.[1] || `${c.title}.package`;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        await supabase.rpc('record_download', { cid: c.id });
      } else flash(t.noFile);
      loadAll();
    } catch (e) { fail(e); }
  };

  const isEarlyLocked = (c) => c.access === 'early_access'
    && (!c.free_release_date || new Date(c.free_release_date) > new Date())
    && profile?.id !== c.creator_id && profile?.role !== 'admin';

  /* ----- catalogue filtré ----- */
  const visible = useMemo(() => {
    let list = creations.filter((c) => c.status === 'published'
      || (!isConfigured && c.status === 'draft'));
    if (typeFilter !== 'all') list = list.filter((c) => c.type === typeFilter);
    if (catFilter !== 'all') list = list.filter((c) => c.category === catFilter);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((c) => [c.title, c.title_en, c.description, c.style,
        c.category, ...(c.tags || []), c.creator?.display_name, c.creator?.username]
        .join(' ').toLowerCase().includes(q));
    }
    if (palette.length) {
      list = list.map((c) => ({ ...c, _score: matchScore(palette, c.colors) }))
        .filter((c) => c._score > 25).sort((a, b) => b._score - a._score);
    } else if (sort === 'popular') {
      list = [...list].sort((a, b) => b.downloads_count - a.downloads_count);
    } else if (sort === 'liked') {
      list = [...list].sort((a, b) => b.likes_count - a.likes_count);
    } else {
      list = [...list].sort((a, b) =>
        (b.featured - a.featured) || new Date(b.created_at) - new Date(a.created_at));
    }
    return list;
  }, [creations, typeFilter, catFilter, query, palette, sort]);

  const mine = creations.filter((c) => profile && c.creator_id === profile.id);
  const current = view.id ? creations.find((c) => c.id === view.id) : null;

  const onVisual = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setPalette(await extractPalette(file));
      go('home');
    } catch (err) { fail(err); }
    e.target.value = '';
  };

  return (
    <div className="app">
      <header className="topbar">
        <button className="logo" onClick={() => go('home')}>
          <img className="logoimg" src="/logo.png" alt="" /> Simboard
          <small>{t.tagline}</small>
        </button>
        <div className="searchbar">
          <input value={query} onChange={(e) => { setQuery(e.target.value); go('home'); }}
            placeholder={t.search} aria-label={t.search} />
          <button className="iconbtn" title={t.visual}
            onClick={() => visualRef.current?.click()}>📷</button>
          <input ref={visualRef} type="file" accept="image/*" hidden onChange={onVisual} />
        </div>
        <nav className="topnav">
          <button className="btn primary" onClick={() => requireAccount() && go('publish')}>
            + {t.publish}
          </button>
          <button onClick={() => go('requests')}>
            {lang === 'fr' ? '💡 Demandes' : '💡 Requests'}
          </button>
          {profile ? (
            <>
              <button onClick={() => go('dashboard')}>{t.dashboard}</button>
              <button onClick={() => go('boards')}>{t.boards}</button>
              <button onClick={() => go('following')}>{t.following}</button>
              {profile.role === 'admin' &&
                <button onClick={() => go('admin')}>{t.admin}</button>}
              <button className="avatar" style={{ background: profile.avatar_color }}
                title={profile.display_name} onClick={() => go('profile')}>
                {(profile.display_name || '?')[0].toUpperCase()}
              </button>
              <button onClick={async () => { await supabase.auth.signOut(); go('home'); }}>
                {t.logout}
              </button>
            </>
          ) : (
            <button className="btn" onClick={() => go('auth')}>{t.login}</button>
          )}
          <button className="langbtn" onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}>
            {lang === 'fr' ? 'EN' : 'FR'}
          </button>
        </nav>
      </header>

      {!isConfigured && <div className="banner">{t.demo}</div>}
      {notice && <div className="toast">{notice}</div>}

      <main>
        {loading && <p className="center">{t.loading}</p>}
        {!loading && view.name === 'home' && (
          <Home t={t} lang={lang} list={visible} palette={palette}
            clearPalette={() => setPalette([])}
            typeFilter={typeFilter} setTypeFilter={setTypeFilter}
            catFilter={catFilter} setCatFilter={setCatFilter}
            sort={sort} setSort={setSort} adsEnabled={adsEnabled}
            go={go} likes={likes} toggleLike={toggleLike}
            favorites={favorites} toggleFavorite={toggleFavorite}
            onVisualClick={() => visualRef.current?.click()} />
        )}
        {view.name === 'detail' && current && (
          <Detail t={t} lang={lang} c={current} all={creations} profile={profile}
            go={go} download={download} isEarlyLocked={isEarlyLocked}
            likes={likes} toggleLike={toggleLike}
            favorites={favorites} toggleFavorite={toggleFavorite}
            follows={follows} toggleFollow={toggleFollow}
            boards={boards} boardItems={boardItems} setBoardItems={setBoardItems}
            requireAccount={requireAccount} flash={flash} fail={fail}
            reload={loadAll} />
        )}
        {view.name === 'auth' && (
          <Auth t={t} lang={lang} go={go} flash={flash} fail={fail} />
        )}
        {(view.name === 'publish' || view.name === 'edit') && profile && (
          <PublishForm t={t} lang={lang} profile={profile} go={go}
            existing={view.name === 'edit' ? current : null}
            flash={flash} fail={fail} reload={loadAll} />
        )}
        {view.name === 'dashboard' && profile && (
          <Dashboard t={t} lang={lang} profile={profile} mine={mine}
            followsCount={follows.size} go={go} reload={loadAll}
            flash={flash} fail={fail} />
        )}
        {view.name === 'boards' && profile && (
          <Boards t={t} lang={lang} profile={profile} boards={boards}
            setBoards={setBoards} boardItems={boardItems}
            setBoardItems={setBoardItems} creations={creations} go={go}
            favorites={favorites} fail={fail}
            likes={likes} toggleLike={toggleLike} toggleFavorite={toggleFavorite} />
        )}
        {view.name === 'creator' && (
          <CreatorPage t={t} lang={lang} username={view.username}
            profiles={profiles} creations={creations} go={go}
            follows={follows} toggleFollow={toggleFollow} profile={profile}
            likes={likes} toggleLike={toggleLike}
            favorites={favorites} toggleFavorite={toggleFavorite} />
        )}
        {view.name === 'profile' && profile && (
          <ProfileForm t={t} lang={lang} profile={profile}
            setProfile={setProfile} flash={flash} fail={fail} reload={loadAll} />
        )}
        {view.name === 'admin' && profile?.role === 'admin' && (
          <Admin t={t} lang={lang} creations={creations} profiles={profiles}
            adsEnabled={adsEnabled} setAdsEnabled={setAdsEnabled}
            go={go} reload={loadAll} flash={flash} fail={fail} />
        )}
        {view.name === 'following' && profile && (
          <section className="page">
            <h1>{t.following}</h1>
            {creations.filter((c) => c.status === 'published'
              && follows.has(c.creator_id)).length === 0
              ? <div className="empty"><p>💚</p><p>{lang === 'fr'
                  ? 'Suis des créateurs pour voir leurs nouveautés ici.'
                  : 'Follow creators to see their new creations here.'}</p></div>
              : (
                <section className="masonry">
                  {creations.filter((c) => c.status === 'published'
                    && follows.has(c.creator_id)).map((c) => (
                    <Card key={c.id} t={t} lang={lang} c={c} go={go}
                      likes={likes} toggleLike={toggleLike}
                      favorites={favorites} toggleFavorite={toggleFavorite} />
                  ))}
                </section>
              )}
          </section>
        )}
        {view.name === 'requests' && (
          <Requests t={t} lang={lang} profile={profile} go={go}
            requireAccount={requireAccount} flash={flash} fail={fail} />
        )}
        {view.name === 'feedback' && (
          <Feedback t={t} lang={lang} profile={profile} go={go}
            requireAccount={requireAccount} flash={flash} fail={fail} />
        )}
        {view.name === 'premium' && <Premium t={t} lang={lang} go={go} />}
        {view.name === 'page' && <StaticPage t={t} lang={lang} page={view.page} />}
      </main>

      <footer>
        <div className="footlinks">
          <button onClick={() => go('feedback')}>
            {lang === 'fr' ? '⭐ Donner mon avis' : '⭐ Give feedback'}
          </button>
          <button onClick={() => go('premium')}>{t.premium}</button>
          <button onClick={() => go('page', { page: 'install' })}>{t.install}</button>
          <button onClick={() => go('page', { page: 'rules' })}>{t.rules}</button>
          <button onClick={() => go('page', { page: 'about' })}>{t.about}</button>
          <button onClick={() => go('page', { page: 'legal' })}>{t.legal}</button>
          <button onClick={() => go('page', { page: 'terms' })}>{t.terms}</button>
          <button onClick={() => go('page', { page: 'privacy' })}>{t.privacy}</button>
          <a href="https://www.tiktok.com/@simboard7" target="_blank" rel="noreferrer">
            TikTok @simboard7
          </a>
        </div>
        <p>Simboard — CC Sims 4 · {t.fanNote}</p>
      </footer>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Accueil + cartes                                                    */
/* ------------------------------------------------------------------ */
function Card({ t, lang, c, go, likes, toggleLike, favorites, toggleFavorite }) {
  const cover = coverOf(c);
  return (
    <article className="card">
      <button className="cardimg" onClick={() => go('detail', { id: c.id })}>
        {cover
          ? <img src={cover} alt={titleOf(c, lang)} loading="lazy" />
          : <span className="noimg">🎨</span>}
        {c.featured && <span className="badge featured">⭐ {t.featured}</span>}
        {c.status !== 'published' && <span className="badge status">{t[c.status]}</span>}
        {c._score != null && <span className="badge score">{c._score} % {t.match}</span>}
      </button>
      <div className="cardbody">
        <button className="cardtitle" onClick={() => go('detail', { id: c.id })}>
          {titleOf(c, lang)}
        </button>
        <div className="cardmeta">
          <button className="creatorlink"
            onClick={() => go('creator', { username: c.creator?.username })}>
            <span className="dot" style={{ background: c.creator?.avatar_color || '#999' }} />
            {c.creator?.display_name || c.creator?.username}
          </button>
          <span className={c.access === 'early_access' ? 'price early' : 'price'}>
            {c.access === 'early_access'
              ? `${t.early} · ${price(c.price_cents, lang)}` : t.free}
          </span>
        </div>
        <div className="cardactions">
          <button className={likes.has(c.id) ? 'on' : ''} onClick={() => toggleLike(c)}>
            ♥ {c.likes_count || 0}
          </button>
          <button className={favorites.has(c.id) ? 'on' : ''}
            onClick={() => toggleFavorite(c)} title={t.favorites}>🔖</button>
          <span className="dl">⬇ {c.downloads_count || 0}</span>
        </div>
      </div>
    </article>
  );
}

function Home(p) {
  const { t, lang, list } = p;
  const cards = [];
  list.forEach((c, i) => {
    cards.push(<Card key={c.id} {...p} c={c} />);
    if (p.adsEnabled && (i + 1) % 8 === 0) {
      cards.push(
        <article key={'ad' + i} className="card adcard">
          <span className="badge ad">{t.ad}</span>
          <p>Simboard — CC Sims 4</p>
        </article>);
    }
  });
  return (
    <>
      <section className="hero">
        <h1>{t.heroTitle}</h1>
        <p>{t.heroSub}</p>
        <div className="herobtns">
          <button className="btn primary big" onClick={p.onVisualClick}>
            📷 {t.visual}
          </button>
          <button className="btn big" onClick={() => p.go('premium')}>
            {t.creatorsTitle}
          </button>
        </div>
        <small>{t.visualHint} {t.creatorsSub}</small>
        {p.palette.length > 0 && (
          <div className="palette">
            {p.palette.map((hex) => (
              <span key={hex} className="swatch" style={{ background: hex }} title={hex} />
            ))}
            <button onClick={p.clearPalette}>✕</button>
          </div>
        )}
      </section>

      <section className="filters">
        {['all', 'cc', 'mod', 'lot'].map((v) => (
          <button key={v} className={p.typeFilter === v ? 'chip on' : 'chip'}
            onClick={() => p.setTypeFilter(v)}>{t[v]}</button>
        ))}
        <select value={p.catFilter} onChange={(e) => p.setCatFilter(e.target.value)}>
          <option value="all">{lang === 'fr' ? 'Toutes catégories' : 'All categories'}</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={p.sort} onChange={(e) => p.setSort(e.target.value)}>
          <option value="recent">{t.sortRecent}</option>
          <option value="popular">{t.sortPopular}</option>
          <option value="liked">{t.sortLiked}</option>
        </select>
      </section>

      {list.length === 0
        ? <div className="empty"><p>🌱</p><p>{p.palette.length ? t.emptySearch : t.emptyFeed}</p></div>
        : <section className="masonry">{cards}</section>}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Fiche création                                                      */
/* ------------------------------------------------------------------ */
function Detail(p) {
  const { t, lang, c, profile } = p;
  const [imgIdx, setImgIdx] = useState(0);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [boardSel, setBoardSel] = useState('');
  const images = [...(c.creation_images || [])].sort((a, b) => a.sort - b.sort);
  const locked = p.isEarlyLocked(c);
  const similar = p.all.filter((x) => x.id !== c.id && x.status === 'published'
    && (x.category === c.category || x.type === c.type)).slice(0, 6);

  const loadComments = useCallback(async () => {
    if (!isConfigured) return;
    const { data } = await supabase.from('comments')
      .select('*, author:profiles!comments_author_id_fkey(display_name, username, avatar_color)')
      .eq('creation_id', c.id).order('created_at');
    setComments(data || []);
  }, [c.id]);
  useEffect(() => { loadComments(); }, [loadComments]);

  const addComment = async () => {
    if (!p.requireAccount() || !commentText.trim()) return;
    const { error } = await supabase.from('comments').insert(
      { creation_id: c.id, author_id: profile.id, body: commentText.trim() });
    if (error) p.fail(error);
    else { setCommentText(''); loadComments(); }
  };
  const report = async () => {
    if (!p.requireAccount()) return;
    const reason = window.prompt(lang === 'fr'
      ? 'Pourquoi signales-tu cette création ?' : 'Why are you reporting this creation?');
    if (!reason) return;
    const { error } = await supabase.from('reports').insert(
      { creation_id: c.id, reporter_id: profile.id, reason });
    if (error) p.fail(error);
    else p.flash(lang === 'fr' ? 'Signalement envoyé, merci.' : 'Report sent, thank you.');
  };
  const saveToBoard = async () => {
    if (!p.requireAccount() || !boardSel) return;
    const { error } = await supabase.from('board_items')
      .insert({ board_id: boardSel, creation_id: c.id });
    if (error) p.fail(error);
    else {
      p.setBoardItems([...p.boardItems, { board_id: boardSel, creation_id: c.id }]);
      p.flash(lang === 'fr' ? 'Enregistré dans ton tableau 📌' : 'Saved to your board 📌');
    }
  };

  return (
    <section className="detail">
      <button className="backbtn" onClick={() => p.go('home')}>← {t.back}</button>
      <div className="detailgrid">
        <div className="gallery">
          {images[imgIdx]
            ? <img src={images[imgIdx].image_url} alt={titleOf(c, lang)} />
            : <div className="noimg big">🎨</div>}
          {images.length > 1 && (
            <div className="thumbs">
              {images.map((im, i) => (
                <button key={i} className={i === imgIdx ? 'on' : ''}
                  onClick={() => setImgIdx(i)}>
                  <img src={im.image_url} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="detailinfo">
          <h1>{titleOf(c, lang)}</h1>
          <div className="creatorrow">
            <button className="creatorlink"
              onClick={() => p.go('creator', { username: c.creator?.username })}>
              <span className="dot big" style={{ background: c.creator?.avatar_color }} />
              {c.creator?.display_name} <small>@{c.creator?.username}</small>
            </button>
            {profile?.id !== c.creator_id && (
              <button className="btn small" onClick={() => p.toggleFollow(c.creator_id)}>
                {p.follows.has(c.creator_id) ? t.unfollow : t.follow}
              </button>
            )}
          </div>
          <p className="desc">{descOf(c, lang)}</p>
          <div className="tags">
            <span className="chip">{t[c.type]}</span>
            <span className="chip">{c.category}</span>
            {c.style && <span className="chip">{c.style}</span>}
            {(c.tags || []).map((tag) => <span key={tag} className="chip light">#{tag}</span>)}
            {(c.colors || []).map((hex) => (
              <span key={hex} className="swatch small" style={{ background: hex }} title={hex} />
            ))}
          </div>
          <p className="stats">⬇ {c.downloads_count || 0} {t.downloads} · ♥ {c.likes_count || 0}</p>

          {locked ? (
            <div className="paybox">
              <strong>{t.early} · {price(c.price_cents, lang)}</strong>
              {c.free_release_date && (
                <span>{t.freeOn} {new Date(c.free_release_date)
                  .toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB')}</span>
              )}
              {c.payment_url
                ? <a className="btn primary big" href={c.payment_url}
                    target="_blank" rel="noreferrer">{t.buyExternal}</a>
                : <span className="soon">{t.paymentsSoon}</span>}
            </div>
          ) : (
            <button className="btn primary big" onClick={() => p.download(c)}
              disabled={c.download_kind === 'none'}>
              ⬇ {c.download_kind === 'external' ? t.external
                : c.download_kind === 'file' ? t.download : t.noFile}
            </button>
          )}

          <div className="detailactions">
            <button className={p.likes.has(c.id) ? 'btn on' : 'btn'}
              onClick={() => p.toggleLike(c)}>♥ {t.like}</button>
            <button className={p.favorites.has(c.id) ? 'btn on' : 'btn'}
              onClick={() => p.toggleFavorite(c)}>🔖 {t.favorites}</button>
            <button className="btn" onClick={report}>🚩 {t.report}</button>
          </div>
          {profile && p.boards.length > 0 && (
            <div className="saveboard">
              <select value={boardSel} onChange={(e) => setBoardSel(e.target.value)}>
                <option value="">{lang === 'fr' ? 'Choisir un tableau…' : 'Choose a board…'}</option>
                {p.boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <button className="btn" onClick={saveToBoard}>📌 {t.save}</button>
            </div>
          )}
          {c.terms && <p className="terms">{c.terms}</p>}
          {(profile?.id === c.creator_id || profile?.role === 'admin') && (
            <button className="btn" onClick={() => p.go('edit', { id: c.id })}>
              ✏️ {t.edit}
            </button>
          )}

          <h2>{t.comments}</h2>
          <div className="comments">
            {comments.map((cm) => (
              <div key={cm.id} className="comment">
                <span className="dot" style={{ background: cm.author?.avatar_color }} />
                <div>
                  <strong>{cm.author?.display_name}</strong>
                  <p>{cm.body}</p>
                </div>
                {(profile?.id === cm.author_id || profile?.role === 'admin') && (
                  <button className="mini" onClick={async () => {
                    await supabase.from('comments').delete().eq('id', cm.id);
                    loadComments();
                  }}>✕</button>
                )}
              </div>
            ))}
            {comments.length === 0 && (
              <p className="muted">{lang === 'fr'
                ? 'Pas encore de commentaire.' : 'No comments yet.'}</p>
            )}
          </div>
          <div className="commentform">
            <input value={commentText} maxLength={1000}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={lang === 'fr' ? 'Ton commentaire…' : 'Your comment…'}
              onKeyDown={(e) => e.key === 'Enter' && addComment()} />
            <button className="btn primary" onClick={addComment}>{t.comment}</button>
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <>
          <h2 className="sectiontitle">{t.similar}</h2>
          <section className="masonry">
            {similar.map((s) => <Card key={s.id} {...p} c={s} />)}
          </section>
        </>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Inscription / connexion                                             */
/* ------------------------------------------------------------------ */
function Auth({ t, lang, go, flash, fail }) {
  const [mode, setMode] = useState('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('creator');
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!isConfigured) { flash(t.demo); return; }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { username: username.trim().toLowerCase(),
                             display_name: username.trim(), role } },
        });
        if (error) throw error;
        if (!data.session) {
          // Confirmation par e-mail requise : on reste sur cette page avec
          // des instructions claires, au lieu d'un message fugace.
          setSentTo(email);
          setBusy(false);
          return;
        }
        flash(lang === 'fr' ? 'Bienvenue sur Simboard 🎉' : 'Welcome to Simboard 🎉');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          if (/confirm/i.test(error.message || '')) {
            setSentTo(email);
            setBusy(false);
            return;
          }
          throw error;
        }
        flash(lang === 'fr' ? 'Bon retour 🎉' : 'Welcome back 🎉');
      }
      go('home');
    } catch (err) { fail(err); }
    setBusy(false);
  };

  if (sentTo) {
    return (
      <section className="formcard">
        <h1>{lang === 'fr' ? '📬 Vérifie ta boîte mail' : '📬 Check your inbox'}</h1>
        <p>{lang === 'fr'
          ? <>Ton compte est créé, mais il faut d'abord confirmer ton adresse e-mail. On vient d'envoyer un lien de confirmation à <strong>{sentTo}</strong>.</>
          : <>Your account is created, but you first need to confirm your email address. We just sent a confirmation link to <strong>{sentTo}</strong>.</>}</p>
        <p>{lang === 'fr'
          ? '1. Ouvre l’e-mail de confirmation (pense à regarder dans les spams). 2. Clique le lien dedans. 3. Reviens ici et connecte-toi avec ton e-mail et ton mot de passe.'
          : '1. Open the confirmation email (check your spam folder too). 2. Click the link inside. 3. Come back here and log in with your email and password.'}</p>
        <button className="btn primary big" onClick={() => { setSentTo(''); setMode('login'); }}>
          {lang === 'fr' ? 'J’ai confirmé, me connecter' : 'I confirmed, log in'}
        </button>
      </section>
    );
  }

  return (
    <section className="formcard">
      <h1>{mode === 'signup' ? t.signup : t.login}</h1>
      <form onSubmit={submit}>
        {mode === 'signup' && (
          <>
            <label>{lang === 'fr' ? 'Pseudo' : 'Username'}
              <input required pattern="[a-zA-Z0-9_.-]{3,30}" value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ex. simboard-studio" />
            </label>
            <fieldset>
              <legend>{lang === 'fr' ? 'Je suis…' : 'I am…'}</legend>
              <label>
                <input type="radio" name="role" value="creator"
                  checked={role === 'creator'}
                  onChange={() => setRole('creator')} />
                {' '}{lang === 'fr'
                  ? '🎨 Créatrice / créateur — je publie mes CC'
                  : '🎨 Creator — I publish my CC'}
              </label>
              <label>
                <input type="radio" name="role" value="player"
                  checked={role === 'player'}
                  onChange={() => setRole('player')} />
                {' '}{lang === 'fr'
                  ? '🛍️ Consommatrice / consommateur — je télécharge des CC'
                  : '🛍️ Player — I download CC'}
              </label>
            </fieldset>
          </>
        )}
        <label>E-mail
          <input required type="email" value={email}
            onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label>{lang === 'fr' ? 'Mot de passe' : 'Password'}
          <input required type="password" minLength={8} value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
        </label>
        <button className="btn primary big" disabled={busy}>
          {mode === 'signup' ? t.signup : t.login}
        </button>
      </form>
      <button className="linkbtn" onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')}>
        {mode === 'signup'
          ? (lang === 'fr' ? 'Déjà un compte ? Se connecter' : 'Already have an account? Log in')
          : (lang === 'fr' ? 'Pas encore de compte ? S’inscrire' : 'No account yet? Sign up')}
      </button>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Publier / modifier une création                                     */
/* ------------------------------------------------------------------ */
function PublishForm({ t, lang, profile, go, existing, flash, fail, reload }) {
  const fr = lang === 'fr';
  const [form, setForm] = useState(() => ({
    title: existing?.title || '', title_en: existing?.title_en || '',
    description: existing?.description || '',
    description_en: existing?.description_en || '',
    type: existing?.type || 'cc', category: existing?.category || 'mobilier',
    tags: (existing?.tags || []).join(', '),
    colors: existing?.colors?.length ? existing.colors : ['#ff5a76'],
    style: existing?.style || '', access: existing?.access || 'free',
    price: existing ? (existing.price_cents / 100) : 0,
    free_release_date: existing?.free_release_date || '',
    download_kind: existing?.download_kind || 'file',
    external_url: existing?.external_url || '',
    payment_url: existing?.payment_url || '',
    terms: existing?.terms || (fr
      ? 'Usage personnel dans Les Sims 4. Ne pas redistribuer ni revendre.'
      : 'Personal use in The Sims 4. Do not redistribute or resell.'),
  }));
  const [images, setImages] = useState([]);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm({ ...form, [k]: v });

  const upload = async (bucket, creationId, f) => {
    const safe = f.name.replace(/[^\w.-]+/g, '_');
    const path = `${profile.owner_id}/${creationId}/${Date.now()}-${safe}`;
    const { error } = await supabase.storage.from(bucket).upload(path, f);
    if (error) throw error;
    return path;
  };

  const submit = async (status) => {
    setBusy(true);
    try {
      const payload = {
        creator_id: profile.id,
        title: form.title.trim(), title_en: form.title_en.trim(),
        description: form.description, description_en: form.description_en,
        type: form.type, category: form.category,
        tags: form.tags.split(',').map((s) => s.trim()).filter(Boolean),
        colors: form.colors, style: form.style,
        access: form.access,
        price_cents: form.access === 'early_access'
          ? Math.round(Number(form.price || 0) * 100) : 0,
        free_release_date: form.access === 'early_access' && form.free_release_date
          ? form.free_release_date : null,
        download_kind: form.download_kind,
        external_url: form.download_kind === 'external' ? form.external_url : null,
        payment_url: form.payment_url || null,
        terms: form.terms, status,
      };
      let creationId = existing?.id;
      if (existing) {
        const { error } = await supabase.from('creations')
          .update(payload).eq('id', existing.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('creations')
          .insert(payload).select('id').single();
        if (error) throw error;
        creationId = data.id;
      }
      for (let i = 0; i < images.length; i++) {
        const path = await upload('creation-images', creationId, images[i]);
        const { data: pub } = supabase.storage.from('creation-images').getPublicUrl(path);
        const { error } = await supabase.from('creation_images').insert(
          { creation_id: creationId, image_url: pub.publicUrl, sort: 100 + i });
        if (error) throw error;
      }
      if (file && form.download_kind === 'file') {
        // Fichier CC -> Cloudflare R2 via la fonction serveur (droits
        // vérifiés par JWT Supabase). file_path stocke la clé R2.
        const { data: sess } = await supabase.auth.getSession();
        const fd = new FormData();
        fd.append('creation_id', creationId);
        fd.append('file', file);
        const res = await fetch('/api/files/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${sess.session.access_token}` },
          body: fd,
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || `Upload refusé (${res.status})`);
        const { error } = await supabase.from('creations')
          .update({ file_path: body.key }).eq('id', creationId);
        if (error) throw error;
        // Nettoyage de l'ancien fichier remplacé (sans bloquer si échec).
        if (existing?.file_path && existing.file_path !== body.key) {
          fetch('/api/files/delete', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${sess.session.access_token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ key: existing.file_path, creation_id: creationId }),
          }).catch(() => {});
        }
      }
      flash(status === 'draft'
        ? (fr ? 'Brouillon enregistré 💾' : 'Draft saved 💾')
        : profile.role === 'admin'
          ? (fr ? 'Publié 🎉' : 'Published 🎉')
          : (fr ? 'Envoyé en modération, merci !' : 'Sent for moderation, thank you!'));
      await reload();
      go('dashboard');
    } catch (e) { fail(e); }
    setBusy(false);
  };

  const remove = async () => {
    if (!window.confirm(fr ? 'Supprimer définitivement cette création ?'
      : 'Permanently delete this creation?')) return;
    const { error } = await supabase.from('creations').delete().eq('id', existing.id);
    if (error) fail(error);
    else { await reload(); go('dashboard'); }
  };

  return (
    <section className="formcard wide">
      <h1>{existing ? t.edit : t.publish}</h1>
      <form onSubmit={(e) => e.preventDefault()}>
        <label>{fr ? 'Titre (FR)' : 'Title (FR)'} *
          <input required value={form.title} onChange={(e) => set('title', e.target.value)} />
        </label>
        <label>{fr ? 'Titre (EN, optionnel)' : 'Title (EN, optional)'}
          <input value={form.title_en} onChange={(e) => set('title_en', e.target.value)} />
        </label>
        <div className="row">
          <label>{fr ? 'Type' : 'Type'}
            <select value={form.type} onChange={(e) => set('type', e.target.value)}>
              <option value="cc">CC</option><option value="mod">Mod</option>
              <option value="lot">{fr ? 'Terrain' : 'Lot'}</option>
            </select>
          </label>
          <label>{fr ? 'Catégorie' : 'Category'}
            <select value={form.category} onChange={(e) => set('category', e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label>Style
            <input value={form.style} onChange={(e) => set('style', e.target.value)}
              placeholder={fr ? 'ex. méditerranéen moderne' : 'e.g. modern Mediterranean'} />
          </label>
        </div>
        <label>Description (FR)
          <textarea rows={4} value={form.description}
            onChange={(e) => set('description', e.target.value)} />
        </label>
        <label>Description (EN)
          <textarea rows={3} value={form.description_en}
            onChange={(e) => set('description_en', e.target.value)} />
        </label>
        <label>Tags ({fr ? 'séparés par des virgules' : 'comma separated'})
          <input value={form.tags} onChange={(e) => set('tags', e.target.value)}
            placeholder="table basse, bois, méditerranéen" />
        </label>
        <label>{fr ? 'Couleurs principales (pour la recherche visuelle)'
          : 'Main colours (for visual search)'}
          <span className="colorrow">
            {form.colors.map((hex, i) => (
              <input key={i} type="color" value={hex} onChange={(e) => {
                const next = [...form.colors]; next[i] = e.target.value;
                set('colors', next);
              }} />
            ))}
            {form.colors.length < 6 && (
              <button type="button" className="btn small"
                onClick={() => set('colors', [...form.colors, '#00b8a9'])}>+</button>
            )}
          </span>
        </label>
        <label>{fr ? 'Images de présentation (plusieurs possibles)' : 'Preview images (several allowed)'}
          <input type="file" accept="image/*" multiple
            onChange={(e) => {
              setImages((prev) => [...prev, ...e.target.files]);
              e.target.value = '';
            }} />
          <small>{fr
            ? 'Clique pour ajouter des images, une par une ou plusieurs à la fois (Cmd + clic pour en sélectionner plusieurs). La première sert de couverture.'
            : 'Click to add images, one by one or several at once (Cmd + click to select several). The first one is the cover.'}</small>
        </label>
        {existing?.creation_images?.length > 0 && (
          <div className="row">
            {[...existing.creation_images].sort((a, b) => a.sort - b.sort).map((im) => (
              <img key={im.id} src={im.image_url} alt=""
                style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: 10 }} />
            ))}
          </div>
        )}
        {images.length > 0 && (
          <div className="row">
            {images.map((f, i) => (
              <span key={`${f.name}-${i}`} style={{ textAlign: 'center' }}>
                <img src={URL.createObjectURL(f)} alt={f.name}
                  style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: 10, display: 'block' }} />
                <button type="button" className="linkbtn"
                  onClick={() => setImages(images.filter((_, j) => j !== i))}>
                  {fr ? 'Retirer' : 'Remove'}
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="row">
          <label>{fr ? 'Accès' : 'Access'}
            <select value={form.access} onChange={(e) => set('access', e.target.value)}>
              <option value="free">{t.free}</option>
              <option value="early_access">{t.early}</option>
            </select>
          </label>
          {form.access === 'early_access' && (
            <>
              <label>{fr ? 'Prix (€)' : 'Price (€)'}
                <input type="number" min="0" step="0.5" value={form.price}
                  onChange={(e) => set('price', e.target.value)} />
              </label>
              <label>{fr ? 'Gratuit à partir du' : 'Free from'}
                <input type="date" value={form.free_release_date}
                  onChange={(e) => set('free_release_date', e.target.value)} />
              </label>
              <label>{fr ? 'Lien de paiement externe (Payhip, Gumroad…)'
                : 'External payment link (Payhip, Gumroad…)'}
                <input type="url" value={form.payment_url}
                  onChange={(e) => set('payment_url', e.target.value)}
                  placeholder="https://…" />
              </label>
            </>
          )}
        </div>
        <label>{fr ? 'Téléchargement' : 'Download'}
          <select value={form.download_kind}
            onChange={(e) => set('download_kind', e.target.value)}>
            <option value="file">{fr ? 'Fichier direct sur Simboard (.package, .zip)'
              : 'Direct file on Simboard (.package, .zip)'}</option>
            <option value="external">{fr ? 'Lien vers mon site'
              : 'Link to my website'}</option>
            <option value="none">{fr ? 'Pas encore de fichier'
              : 'No file yet'}</option>
          </select>
        </label>
        {form.download_kind === 'file' && (
          <label>{fr ? 'Fichier CC (.package ou .zip, 50 Mo max)'
            : 'CC file (.package or .zip, 50 MB max)'}
            <input type="file" accept=".package,.zip,.ts4script"
              onChange={(e) => setFile(e.target.files?.[0] || null)} />
            {existing?.file_path && (
              <small>{fr ? 'Un fichier est déjà déposé ; en choisir un nouveau le remplacera.'
                : 'A file is already uploaded; choosing a new one replaces it.'}</small>
            )}
          </label>
        )}
        {form.download_kind === 'external' && (
          <label>{fr ? 'URL de téléchargement' : 'Download URL'}
            <input type="url" value={form.external_url}
              onChange={(e) => set('external_url', e.target.value)}
              placeholder="https://…" />
          </label>
        )}
        <label>{fr ? 'Conditions d’utilisation' : 'Terms of use'}
          <textarea rows={2} value={form.terms}
            onChange={(e) => set('terms', e.target.value)} />
        </label>
        <div className="row">
          <button className="btn" disabled={busy || !form.title.trim()}
            onClick={() => submit('draft')}>
            💾 {fr ? 'Enregistrer en brouillon' : 'Save as draft'}
          </button>
          <button className="btn primary" disabled={busy || !form.title.trim()}
            onClick={() => submit(profile.role === 'admin' ? 'published' : 'pending')}>
            🚀 {t.publish}
          </button>
          {existing && (
            <button className="btn danger" disabled={busy} onClick={remove}>
              🗑 {t.del}
            </button>
          )}
        </div>
        {profile.role !== 'admin' && (
          <small>{fr
            ? 'Ta publication passe en modération avant d’apparaître dans le fil.'
            : 'Your publication goes through moderation before appearing in the feed.'}</small>
        )}
      </form>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Espace créateur + simulateur de commission                          */
/* ------------------------------------------------------------------ */
function Dashboard({ t, lang, profile, mine, go, flash }) {
  const fr = lang === 'fr';
  const [simPrice, setSimPrice] = useState(5);
  const [simSales, setSimSales] = useState(20);
  const [tier, setTier] = useState('first3');
  const rate = tier === 'first3' ? 0 : tier === 'pro' ? 0.05 : 0.08;
  const gross = simPrice * simSales;
  const net = gross * (1 - rate);
  const totalDl = mine.reduce((s, c) => s + (c.downloads_count || 0), 0);
  const totalLikes = mine.reduce((s, c) => s + (c.likes_count || 0), 0);

  return (
    <section className="page">
      <h1>{t.dashboard}</h1>
      <div className="statgrid">
        <div className="stat"><strong>{mine.length}</strong><span>{t.creations}</span></div>
        <div className="stat"><strong>{totalDl}</strong><span>{t.downloads}</span></div>
        <div className="stat"><strong>{totalLikes}</strong><span>♥</span></div>
        <div className="stat">
          <strong>{profile.is_pro ? 'Pro 5 %' : '8 %'}</strong>
          <span>{fr ? 'commission Simboard' : 'Simboard commission'}</span>
        </div>
      </div>
      <button className="btn primary big" onClick={() => go('publish')}>+ {t.publish}</button>

      <h2 className="sectiontitle">{fr ? 'Mes créations' : 'My creations'}</h2>
      {mine.length === 0
        ? <div className="empty"><p>🌱</p><p>{t.emptyFeed}</p></div>
        : (
          <div className="list">
            {mine.map((c) => (
              <div key={c.id} className="listrow">
                {coverOf(c) && <img src={coverOf(c)} alt="" />}
                <div className="grow">
                  <strong>{titleOf(c, lang)}</strong>
                  <span className={`badge status inline`}>{t[c.status]}</span>
                  <small>⬇ {c.downloads_count || 0} · ♥ {c.likes_count || 0}
                    {c.download_kind === 'none' && !c.file_path
                      ? ` · ⚠️ ${t.noFile}` : ''}</small>
                </div>
                <button className="btn small" onClick={() => go('detail', { id: c.id })}>
                  {fr ? 'Voir' : 'View'}
                </button>
                <button className="btn small" onClick={() => go('edit', { id: c.id })}>
                  ✏️ {t.edit}
                </button>
              </div>
            ))}
          </div>
        )}

      <h2 className="sectiontitle">
        {fr ? 'Simulateur de revenus' : 'Revenue simulator'}
      </h2>
      <div className="formcard">
        <p>{t.creatorsTitle}. {t.creatorsSub}</p>
        <div className="row">
          <label>{fr ? 'Prix (€)' : 'Price (€)'}
            <input type="number" min="0" step="0.5" value={simPrice}
              onChange={(e) => setSimPrice(Number(e.target.value))} />
          </label>
          <label>{fr ? 'Ventes' : 'Sales'}
            <input type="number" min="0" value={simSales}
              onChange={(e) => setSimSales(Number(e.target.value))} />
          </label>
          <label>{fr ? 'Palier' : 'Tier'}
            <select value={tier} onChange={(e) => setTier(e.target.value)}>
              <option value="first3">{fr ? '3 premières (0 %)' : 'First 3 (0%)'}</option>
              <option value="standard">Standard (8 %)</option>
              <option value="pro">{fr ? 'Créateur Pro (5 %)' : 'Creator Pro (5%)'}</option>
            </select>
          </label>
        </div>
        <p className="simresult">
          {fr ? 'Brut' : 'Gross'} : {price(gross * 100, lang)} ·{' '}
          {fr ? 'Commission Simboard' : 'Simboard commission'} :{' '}
          {price(gross * rate * 100, lang)} ·{' '}
          <strong>{fr ? 'Pour toi (avant frais de paiement)' : 'For you (before payment fees)'} :{' '}
            {price(net * 100, lang)}</strong>
        </p>
        <small>{fr
          ? 'Les paiements directs arrivent en phase 2 (Stripe). En attendant, renseigne un lien de paiement externe sur tes publications payantes.'
          : 'Direct payments arrive in phase 2 (Stripe). Meanwhile, add an external payment link to your paid publications.'}</small>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Tableaux + favoris                                                  */
/* ------------------------------------------------------------------ */
function Boards(p) {
  const { t, lang, profile } = p;
  const fr = lang === 'fr';
  const [name, setName] = useState('');
  const favCreations = p.creations.filter((c) => p.favorites.has(c.id));

  const create = async () => {
    if (!name.trim()) return;
    const { data, error } = await supabase.from('boards')
      .insert({ owner_id: profile.id, name: name.trim() }).select('*').single();
    if (error) p.fail(error);
    else { p.setBoards([...p.boards, data]); setName(''); }
  };
  const removeBoard = async (b) => {
    if (!window.confirm(fr ? `Supprimer le tableau « ${b.name} » ?`
      : `Delete board “${b.name}”?`)) return;
    const { error } = await supabase.from('boards').delete().eq('id', b.id);
    if (error) p.fail(error);
    else p.setBoards(p.boards.filter((x) => x.id !== b.id));
  };
  const removeItem = async (boardId, creationId) => {
    const { error } = await supabase.from('board_items').delete()
      .eq('board_id', boardId).eq('creation_id', creationId);
    if (error) p.fail(error);
    else p.setBoardItems(p.boardItems.filter(
      (i) => !(i.board_id === boardId && i.creation_id === creationId)));
  };

  return (
    <section className="page">
      <h1>{t.boards}</h1>
      <div className="row">
        <input value={name} onChange={(e) => setName(e.target.value)}
          placeholder={fr ? 'Nom du nouveau tableau…' : 'New board name…'}
          onKeyDown={(e) => e.key === 'Enter' && create()} />
        <button className="btn primary" onClick={create}>
          + {fr ? 'Créer' : 'Create'}
        </button>
      </div>
      {p.boards.length === 0 && (
        <div className="empty"><p>📌</p><p>{fr
          ? 'Aucun tableau pour l’instant. Crée-en un, puis enregistre des créations dedans.'
          : 'No boards yet. Create one, then save creations into it.'}</p></div>
      )}
      {p.boards.map((b) => {
        const items = p.boardItems.filter((i) => i.board_id === b.id)
          .map((i) => p.creations.find((c) => c.id === i.creation_id)).filter(Boolean);
        return (
          <div key={b.id} className="boardblock">
            <div className="boardhead">
              <h2>📌 {b.name} <small>({items.length})</small></h2>
              <button className="btn small danger" onClick={() => removeBoard(b)}>
                {t.del}
              </button>
            </div>
            {items.length === 0
              ? <p className="muted">{fr ? 'Tableau vide.' : 'Empty board.'}</p>
              : (
                <div className="list">
                  {items.map((c) => (
                    <div key={c.id} className="listrow">
                      {coverOf(c) && <img src={coverOf(c)} alt="" />}
                      <div className="grow"><strong>{titleOf(c, lang)}</strong></div>
                      <button className="btn small"
                        onClick={() => p.go('detail', { id: c.id })}>
                        {fr ? 'Voir' : 'View'}
                      </button>
                      <button className="btn small"
                        onClick={() => removeItem(b.id, c.id)}>✕</button>
                    </div>
                  ))}
                </div>
              )}
          </div>
        );
      })}

      <h2 className="sectiontitle">🔖 {t.favorites}</h2>
      {favCreations.length === 0
        ? <p className="muted">{fr ? 'Aucun favori pour l’instant.' : 'No favourites yet.'}</p>
        : (
          <section className="masonry">
            {favCreations.map((c) => (
              <Card key={c.id} t={t} lang={lang} c={c} go={p.go}
                likes={p.likes} toggleLike={p.toggleLike}
                favorites={p.favorites} toggleFavorite={p.toggleFavorite} />
            ))}
          </section>
        )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page créateur + profil                                              */
/* ------------------------------------------------------------------ */
function CreatorPage(p) {
  const { t, lang } = p;
  const creator = p.profiles.find((x) => x.username === p.username);
  const [followers, setFollowers] = useState(null);
  useEffect(() => {
    if (!isConfigured || !creator) return;
    supabase.from('follows').select('*', { count: 'exact', head: true })
      .eq('creator_id', creator.id)
      .then(({ count }) => setFollowers(count ?? 0));
  }, [creator]);
  if (!creator) return <div className="empty"><p>🔍</p><p>404</p></div>;
  const theirs = p.creations.filter(
    (c) => c.creator_id === creator.id && c.status === 'published');
  return (
    <section className="page">
      <div className="creatorhead">
        <span className="avatar huge" style={{ background: creator.avatar_color }}>
          {(creator.display_name || '?')[0].toUpperCase()}
        </span>
        <div>
          <h1>{creator.display_name} {creator.is_pro && <span className="badge pro">PRO</span>}</h1>
          <p className="muted">@{creator.username}
            {followers != null && ` · ${followers} ${t.followers}`}
            {` · ${theirs.length} ${t.creations}`}</p>
          <p>{creator.bio}</p>
          <div className="row">
            {p.profile?.id !== creator.id && (
              <button className="btn primary" onClick={() => p.toggleFollow(creator.id)}>
                {p.follows.has(creator.id) ? t.unfollow : t.follow}
              </button>
            )}
            {creator.tiktok_url && (
              <a className="btn" href={creator.tiktok_url}
                target="_blank" rel="noreferrer">TikTok</a>
            )}
            {creator.website_url && (
              <a className="btn" href={creator.website_url}
                target="_blank" rel="noreferrer">{lang === 'fr' ? 'Site' : 'Website'}</a>
            )}
          </div>
        </div>
      </div>
      {theirs.length === 0
        ? <div className="empty"><p>🌱</p><p>{t.emptyFeed}</p></div>
        : (
          <section className="masonry">
            {theirs.map((c) => (
              <Card key={c.id} t={t} lang={lang} c={c} go={p.go}
                likes={p.likes} toggleLike={p.toggleLike}
                favorites={p.favorites} toggleFavorite={p.toggleFavorite} />
            ))}
          </section>
        )}
    </section>
  );
}

function ProfileForm({ t, lang, profile, setProfile, flash, fail, reload }) {
  const fr = lang === 'fr';
  const [form, setForm] = useState({
    username: profile.username, display_name: profile.display_name,
    bio: profile.bio || '', avatar_color: profile.avatar_color,
    tiktok_url: profile.tiktok_url || '', website_url: profile.website_url || '',
  });
  const set = (k, v) => setForm({ ...form, [k]: v });
  const submit = async () => {
    const { data, error } = await supabase.from('profiles')
      .update({ ...form, username: form.username.trim().toLowerCase() })
      .eq('id', profile.id).select('*').single();
    if (error) fail(error);
    else { setProfile(data); flash(fr ? 'Profil enregistré ✅' : 'Profile saved ✅'); reload(); }
  };
  return (
    <section className="formcard">
      <h1>{t.profile}</h1>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <label>{fr ? 'Pseudo' : 'Username'}
          <input required pattern="[a-zA-Z0-9_.-]{3,30}" value={form.username}
            onChange={(e) => set('username', e.target.value)} />
        </label>
        <label>{fr ? 'Nom affiché' : 'Display name'}
          <input required value={form.display_name}
            onChange={(e) => set('display_name', e.target.value)} />
        </label>
        <label>Bio
          <textarea rows={3} value={form.bio}
            onChange={(e) => set('bio', e.target.value)} />
        </label>
        <label>{fr ? 'Couleur d’avatar' : 'Avatar colour'}
          <input type="color" value={form.avatar_color}
            onChange={(e) => set('avatar_color', e.target.value)} />
        </label>
        <label>TikTok (URL)
          <input type="url" value={form.tiktok_url}
            onChange={(e) => set('tiktok_url', e.target.value)}
            placeholder="https://www.tiktok.com/@…" />
        </label>
        <label>{fr ? 'Site web (URL)' : 'Website (URL)'}
          <input type="url" value={form.website_url}
            onChange={(e) => set('website_url', e.target.value)} placeholder="https://…" />
        </label>
        <button className="btn primary big">{t.saveBtn}</button>
      </form>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Modération admin                                                    */
/* ------------------------------------------------------------------ */
function Admin(p) {
  const { t, lang } = p;
  const fr = lang === 'fr';
  const [reports, setReports] = useState([]);
  const pending = p.creations.filter((c) => c.status === 'pending');
  const published = p.creations.filter((c) => c.status === 'published');

  const loadReports = useCallback(async () => {
    const { data } = await supabase.from('reports')
      .select('*, creation:creations(title), reporter:profiles!reports_reporter_id_fkey(display_name)')
      .eq('status', 'open').order('created_at', { ascending: false });
    setReports(data || []);
  }, []);
  useEffect(() => { loadReports(); }, [loadReports]);

  const setStatus = async (c, status) => {
    const { error } = await supabase.from('creations')
      .update({ status }).eq('id', c.id);
    if (error) p.fail(error); else { p.flash('OK ✅'); p.reload(); }
  };
  const toggleFeatured = async (c) => {
    const { error } = await supabase.from('creations')
      .update({ featured: !c.featured }).eq('id', c.id);
    if (error) p.fail(error); else p.reload();
  };
  const resolveReport = async (r, status) => {
    const { error } = await supabase.from('reports')
      .update({ status }).eq('id', r.id);
    if (error) p.fail(error); else loadReports();
  };
  const toggleAds = async () => {
    const next = !p.adsEnabled;
    const { error } = await supabase.from('site_settings')
      .upsert({ key: 'ads_enabled', value: next });
    if (error) p.fail(error); else p.setAdsEnabled(next);
  };
  const setRole = async (prof, role) => {
    const { error } = await supabase.from('profiles')
      .update({ role }).eq('id', prof.id);
    if (error) p.fail(error); else p.reload();
  };
  const togglePro = async (prof) => {
    const { error } = await supabase.from('profiles')
      .update({ is_pro: !prof.is_pro }).eq('id', prof.id);
    if (error) p.fail(error); else p.reload();
  };

  return (
    <section className="page">
      <h1>🛡️ {t.admin}</h1>
      <div className="row">
        <button className="btn" onClick={toggleAds}>
          {fr ? 'Publicités' : 'Ads'} : {p.adsEnabled ? 'ON' : 'OFF'}
        </button>
      </div>

      <h2 className="sectiontitle">
        {fr ? 'En attente de modération' : 'Awaiting moderation'} ({pending.length})
      </h2>
      {pending.length === 0 && <p className="muted">{fr ? 'Rien à modérer.' : 'Nothing to moderate.'}</p>}
      <div className="list">
        {pending.map((c) => (
          <div key={c.id} className="listrow">
            {coverOf(c) && <img src={coverOf(c)} alt="" />}
            <div className="grow">
              <strong>{titleOf(c, lang)}</strong>
              <small>{t.by} {c.creator?.display_name}</small>
            </div>
            <button className="btn small" onClick={() => p.go('detail', { id: c.id })}>
              {fr ? 'Voir' : 'View'}
            </button>
            <button className="btn small primary" onClick={() => setStatus(c, 'published')}>
              ✅ {fr ? 'Approuver' : 'Approve'}
            </button>
            <button className="btn small danger" onClick={() => setStatus(c, 'rejected')}>
              ✕ {fr ? 'Refuser' : 'Reject'}
            </button>
          </div>
        ))}
      </div>

      <h2 className="sectiontitle">{fr ? 'Signalements ouverts' : 'Open reports'} ({reports.length})</h2>
      <div className="list">
        {reports.map((r) => (
          <div key={r.id} className="listrow">
            <div className="grow">
              <strong>{r.creation?.title}</strong>
              <small>{r.reason} — {r.reporter?.display_name}</small>
            </div>
            <button className="btn small" onClick={() => resolveReport(r, 'resolved')}>
              {fr ? 'Traité' : 'Resolved'}
            </button>
            <button className="btn small" onClick={() => resolveReport(r, 'dismissed')}>
              {fr ? 'Ignorer' : 'Dismiss'}
            </button>
          </div>
        ))}
      </div>

      <h2 className="sectiontitle">{fr ? 'Publiées (mise en avant)' : 'Published (featuring)'}</h2>
      <div className="list">
        {published.map((c) => (
          <div key={c.id} className="listrow">
            {coverOf(c) && <img src={coverOf(c)} alt="" />}
            <div className="grow"><strong>{titleOf(c, lang)}</strong></div>
            <button className="btn small" onClick={() => toggleFeatured(c)}>
              {c.featured ? '⭐' : '☆'} {t.featured}
            </button>
            <button className="btn small danger" onClick={() => setStatus(c, 'rejected')}>
              {fr ? 'Retirer' : 'Remove'}
            </button>
          </div>
        ))}
      </div>

      <h2 className="sectiontitle">{fr ? 'Membres et rôles' : 'Members and roles'}</h2>
      <div className="list">
        {p.profiles.map((prof) => (
          <div key={prof.id} className="listrow">
            <span className="dot big" style={{ background: prof.avatar_color }} />
            <div className="grow">
              <strong>{prof.display_name}</strong>
              <small>@{prof.username} · {prof.role}{prof.is_pro ? ' · PRO' : ''}</small>
            </div>
            <select value={prof.role} onChange={(e) => setRole(prof, e.target.value)}>
              <option value="player">{fr ? 'Joueur' : 'Player'}</option>
              <option value="creator">{fr ? 'Créateur' : 'Creator'}</option>
              <option value="admin">Admin</option>
            </select>
            <button className="btn small" onClick={() => togglePro(prof)}>
              {prof.is_pro ? 'Pro OFF' : 'Pro ON'}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Premium + pages statiques                                           */
/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */
/* Demandes d'items personnalisés (photo ou texte)                     */
/* ------------------------------------------------------------------ */
function Requests({ t, lang, profile, go, requireAccount, flash, fail }) {
  const fr = lang === 'fr';
  const [list, setList] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const labels = {
    open: fr ? '🟢 Ouverte' : '🟢 Open',
    in_progress: fr ? '🟡 En cours' : '🟡 In progress',
    done: fr ? '✅ Réalisée' : '✅ Done',
    refused: fr ? '⛔ Refusée' : '⛔ Refused',
  };
  const load = useCallback(async () => {
    if (!isConfigured) return;
    const { data, error } = await supabase.from('item_requests')
      .select('*, requester:profiles!item_requests_requester_id_fkey(display_name, username)')
      .order('created_at', { ascending: false });
    if (error) { fail(error); return; }
    setList(data || []);
  }, [fail]);
  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!requireAccount()) return;
    setBusy(true);
    try {
      let imageUrl = null;
      if (photo) {
        const safe = photo.name.replace(/[^\w.-]+/g, '_');
        const path = `${profile.owner_id}/requests/${Date.now()}-${safe}`;
        const { error: upErr } = await supabase.storage
          .from('creation-images').upload(path, photo);
        if (upErr) throw upErr;
        imageUrl = supabase.storage.from('creation-images')
          .getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase.from('item_requests').insert({
        requester_id: profile.id, title: title.trim(),
        description: description.trim(), image_url: imageUrl,
      });
      if (error) throw error;
      setTitle(''); setDescription(''); setPhoto(null);
      flash(fr ? 'Demande envoyée 🎉 Les créateurs peuvent la voir.'
               : 'Request sent 🎉 Creators can see it now.');
      load();
    } catch (err) { fail(err); }
    setBusy(false);
  };

  const setStatus = async (r, status) => {
    const { error } = await supabase.from('item_requests')
      .update({ status }).eq('id', r.id);
    if (error) fail(error); else load();
  };
  const remove = async (r) => {
    const { error } = await supabase.from('item_requests')
      .delete().eq('id', r.id);
    if (error) fail(error); else load();
  };

  return (
    <section className="page">
      <h1>{fr ? '💡 Demander un item' : '💡 Request an item'}</h1>
      <p>{fr
        ? 'Tu cherches un meuble, un vêtement ou un objet précis pour tes Sims ? Décris-le, ajoute une photo d’inspiration si tu en as une, et les créateurs de Simboard pourront le réaliser.'
        : 'Looking for a specific piece of furniture, clothing or object for your Sims? Describe it, add an inspiration photo if you have one, and Simboard creators may make it.'}</p>
      {profile ? (
        <form className="formcard" onSubmit={submit}>
          <label>{fr ? 'Qu’est-ce que tu veux ?' : 'What do you want?'}
            <input required maxLength={120} value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={fr ? 'ex. Canapé velours vert, robe à fleurs…' : 'e.g. Green velvet sofa, floral dress…'} />
          </label>
          <label>{fr ? 'Détails (couleurs, style, pour qui…)' : 'Details (colors, style, for whom…)'}
            <textarea rows={4} maxLength={2000} value={description}
              onChange={(e) => setDescription(e.target.value)} />
          </label>
          <label>{fr ? 'Photo d’inspiration (optionnel)' : 'Inspiration photo (optional)'}
            <input type="file" accept="image/*"
              onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
          </label>
          {photo && <p>{photo.name}</p>}
          <button className="btn primary big" disabled={busy}>
            {fr ? 'Envoyer ma demande' : 'Send my request'}
          </button>
        </form>
      ) : (
        <div className="empty">
          <p>{fr ? 'Connecte-toi pour faire une demande.' : 'Log in to make a request.'}</p>
          <button className="btn primary" onClick={() => go('auth')}>{t.login}</button>
        </div>
      )}
      <h2>{fr ? 'Demandes de la communauté' : 'Community requests'}</h2>
      {list.length === 0
        ? <div className="empty"><p>💡</p><p>{fr
            ? 'Aucune demande pour le moment. Sois la première !'
            : 'No requests yet. Be the first!'}</p></div>
        : (
          <section className="masonry">
            {list.map((r) => (
              <article key={r.id} className="card">
                {r.image_url && <img src={r.image_url} alt={r.title} loading="lazy" />}
                <div className="cardbody">
                  <h3>{r.title}</h3>
                  <p>{labels[r.status] || r.status}</p>
                  {r.description && <p>{r.description}</p>}
                  <p>{fr ? 'Demandé par' : 'Requested by'} {r.requester?.display_name || r.requester?.username || '?'}</p>
                  {(profile?.role === 'admin' || profile?.id === r.requester_id) && (
                    <div>
                      {profile?.role === 'admin' && ['open', 'in_progress', 'done', 'refused'].map((s) => (
                        <button key={s} className="btn small"
                          onClick={() => setStatus(r, s)}>{labels[s]}</button>
                      ))}
                      <button className="btn small" onClick={() => remove(r)}>
                        {fr ? 'Supprimer' : 'Delete'}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Avis et recommandations                                             */
/* ------------------------------------------------------------------ */
function Feedback({ t, lang, profile, go, requireAccount, flash, fail }) {
  const fr = lang === 'fr';
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState([]);
  const load = useCallback(async () => {
    if (!isConfigured || profile?.role !== 'admin') return;
    const { data, error } = await supabase.from('site_feedback')
      .select('*, author:profiles!site_feedback_author_id_fkey(display_name, username)')
      .order('created_at', { ascending: false });
    if (!error) setList(data || []);
  }, [profile]);
  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!requireAccount()) return;
    setBusy(true);
    const { error } = await supabase.from('site_feedback').insert({
      author_id: profile.id, rating,
      message: message.trim(), suggestion: suggestion.trim(),
    });
    setBusy(false);
    if (error) { fail(error); return; }
    setMessage(''); setSuggestion('');
    flash(fr ? 'Merci pour ton avis 💚' : 'Thanks for your feedback 💚');
    load();
  };

  return (
    <section className="page">
      <h1>{fr ? '⭐ Ton avis compte' : '⭐ Your feedback matters'}</h1>
      <p>{fr
        ? 'Dis-nous ce que tu penses de Simboard et ce qu’on devrait améliorer. Tes recommandations nous aident à faire grandir le site.'
        : 'Tell us what you think of Simboard and what we should improve. Your suggestions help the site grow.'}</p>
      {profile ? (
        <form className="formcard" onSubmit={submit}>
          <label>{fr ? 'Ta note' : 'Your rating'}
            <span>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" className="linkbtn"
                  style={{ fontSize: '1.6rem', opacity: n <= rating ? 1 : 0.3 }}
                  onClick={() => setRating(n)}>⭐</button>
              ))}
            </span>
          </label>
          <label>{fr ? 'Ton avis sur le site' : 'Your opinion of the site'}
            <textarea rows={4} maxLength={2000} value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={fr ? 'Ce que tu aimes, ce qui te gêne…' : 'What you like, what bothers you…'} />
          </label>
          <label>{fr ? 'Tes recommandations pour améliorer Simboard' : 'Your suggestions to improve Simboard'}
            <textarea rows={4} maxLength={2000} value={suggestion}
              onChange={(e) => setSuggestion(e.target.value)}
              placeholder={fr ? 'Une fonction, une catégorie, un changement…' : 'A feature, a category, a change…'} />
          </label>
          <button className="btn primary big" disabled={busy}>
            {fr ? 'Envoyer mon avis' : 'Send my feedback'}
          </button>
        </form>
      ) : (
        <div className="empty">
          <p>{fr ? 'Connecte-toi pour donner ton avis.' : 'Log in to give feedback.'}</p>
          <button className="btn primary" onClick={() => go('auth')}>{t.login}</button>
        </div>
      )}
      {profile?.role === 'admin' && (
        <>
          <h2>{fr ? 'Avis reçus (admin)' : 'Received feedback (admin)'}</h2>
          {list.length === 0
            ? <p>{fr ? 'Aucun avis pour le moment.' : 'No feedback yet.'}</p>
            : list.map((f) => (
              <article key={f.id} className="card">
                <div className="cardbody">
                  <p>{'⭐'.repeat(f.rating || 0)} — {f.author?.display_name || f.author?.username || '?'}</p>
                  {f.message && <p>{f.message}</p>}
                  {f.suggestion && <p>💡 {f.suggestion}</p>}
                </div>
              </article>
            ))}
        </>
      )}
    </section>
  );
}

function Premium({ t, lang }) {
  const fr = lang === 'fr';
  return (
    <section className="page narrow">
      <h1>⭐ {t.premium}</h1>
      <p>{fr
        ? 'Le Premium Simboard arrive bientôt : navigation sans publicité, tableaux illimités et accès anticipé inclus chez les créateurs participants.'
        : 'Simboard Premium is coming soon: ad-free browsing, unlimited boards and early access included from participating creators.'}</p>
      <p><strong>{t.paymentsSoon}</strong> — {fr
        ? 'aucun paiement n’est encaissé sur Simboard pour le moment. Les créateurs peuvent déjà vendre leur accès anticipé via leur propre lien (Payhip, Gumroad…).'
        : 'no payment is taken on Simboard yet. Creators can already sell early access via their own link (Payhip, Gumroad…).'}</p>
      <h2 className="sectiontitle">{fr ? 'Pour les créateurs' : 'For creators'}</h2>
      <ul className="ticks">
        <li>{t.creatorsTitle}</li>
        <li>{t.creatorsSub}</li>
        <li>{fr ? 'Téléchargement direct ou lien vers ton site : tu choisis.'
          : 'Direct download or link to your site: your choice.'}</li>
        <li>{fr ? 'CC, mods et terrains acceptés, FR et EN.'
          : 'CC, mods and lots welcome, FR and EN.'}</li>
      </ul>
    </section>
  );
}

const PAGES = {
  install: {
    fr: ['Comment installer un CC', [
      '## Télécharger',
      'Depuis la fiche de la création, clique sur le bouton de téléchargement. Si le fichier est un .zip, décompresse-le d’abord.',
      '## Installer',
      'Place les fichiers .package (et .ts4script pour les mods) dans Documents > Electronic Arts > Les Sims 4 > Mods. Tu peux créer des sous-dossiers pour t’organiser, un seul niveau de profondeur maximum pour les mods de script.',
      '## Activer dans le jeu',
      'Dans Les Sims 4 : Options > Autre > coche « Activer le contenu personnalisé et les mods », et « Mods de script autorisés » si tu installes des mods. Redémarre ensuite le jeu.',
      '## Bon à savoir',
      'Les CC et mods ne fonctionnent que sur PC et Mac, pas sur console. Après une mise à jour du jeu, certains mods peuvent casser : vérifie les mises à jour chez le créateur. Si un CC n’apparaît pas, vérifie qu’il n’est pas dans un sous-dossier trop profond et que les packs requis sont bien installés.',
    ]],
    en: ['How to install CC', [
      '## Download',
      'From the creation page, click the download button. If the file is a .zip, unzip it first.',
      '## Install',
      'Put the .package files (and .ts4script for mods) in Documents > Electronic Arts > The Sims 4 > Mods. You can use subfolders to stay organised, one level deep at most for script mods.',
      '## Enable in game',
      'In The Sims 4: Options > Other > tick “Enable Custom Content and Mods”, and “Script Mods Allowed” if you install mods. Then restart the game.',
      '## Good to know',
      'CC and mods only work on PC and Mac, not on console. After a game update, some mods may break: check the creator for updates. If CC does not show up, make sure it is not buried in deep subfolders and that required packs are installed.',
    ]],
  },
  rules: {
    fr: ['Règles créateurs', [
      '## Tes créations, tes droits',
      'Publie uniquement tes propres créations. Le CC volé, reposté sans autorisation ou présenté comme le tien alors qu’il ne l’est pas est retiré, et le compte peut être suspendu.',
      '## Marques et contenu',
      'Pas de logos de marques déposées dans les créations vendues ou en accès anticipé payant. Pas de contenu haineux, sexuel explicite impliquant des mineurs, ou illégal. Les créations doivent rester compatibles avec l’univers des Sims 4.',
      '## Accès anticipé',
      'Conformément aux règles d’EA, l’accès anticipé payant doit rester temporaire : indique une date de sortie gratuite et respecte-la. À cette date, la création devient téléchargeable gratuitement sur Simboard.',
      '## Fiches complètes',
      'Indique les packs requis, les conflits connus, le nombre de versions et tes conditions d’utilisation (recolors, redistribution…). Une fiche claire évite les signalements.',
      '## Modération',
      'Les publications des créateurs passent en modération avant d’apparaître dans le fil. Simboard peut refuser ou retirer une publication qui ne respecte pas ces règles, avec ou sans avertissement selon la gravité.',
      '## Revenus',
      'Quand les paiements directs seront actifs sur Simboard : 0 % de commission sur tes 3 premières publications payantes, puis 8 % en standard et 5 % en Créateur Pro, hors frais de paiement. En attendant, tu peux vendre via ton propre lien externe (Payhip, Gumroad…).',
    ]],
    en: ['Creator rules', [
      '## Your creations, your rights',
      'Only publish your own creations. Stolen CC, unauthorised reposts, or passing off someone else’s work as yours will be removed, and the account may be suspended.',
      '## Trademarks and content',
      'No trademark logos in creations that are sold or in paid early access. No hateful content, no explicit sexual content involving minors, nothing unlawful. Creations must fit The Sims 4 universe.',
      '## Early access',
      'Under EA rules, paid early access must stay temporary: set a free release date and honour it. On that date, the creation becomes free to download on Simboard.',
      '## Complete listings',
      'State required packs, known conflicts, the number of swatches and your terms of use (recolors, redistribution…). A clear listing prevents reports.',
      '## Moderation',
      'Creator publications go through moderation before appearing in the feed. Simboard may refuse or remove a publication that breaks these rules, with or without warning depending on severity.',
      '## Earnings',
      'When direct payments launch on Simboard: 0% commission on your first 3 paid publications, then 8% standard and 5% Creator Pro, excluding payment fees. Until then, you can sell via your own external link (Payhip, Gumroad…).',
    ]],
  },
  about: {
    fr: ['À propos de Simboard', [
      'Simboard — CC Sims 4 est le Pinterest des CC, mods et terrains pour Les Sims 4 : découvre les créations par l’image, garde-les dans tes tableaux, suis tes créateurs préférés, demande l’item de tes rêves et télécharge en un clic.',
      '## Pour les joueuses et joueurs',
      'Un fil visuel façon Pinterest, une recherche par image et par couleurs, des favoris, des tableaux et des demandes d’items personnalisés avec photo d’inspiration.',
      '## Pour les créatrices et créateurs',
      'Publie tes CC, mods et terrains, en téléchargement direct ou via ton lien externe, gratuitement ou en accès anticipé. Commission de 0 % sur tes 3 premières publications payantes, puis 8 % en standard et 5 % en Créateur Pro.',
      '## Contact',
      'E-mail : simsboard4@gmail.com · TikTok : @simboard7.',
      'Simboard est un projet de fan indépendant, non affilié à Electronic Arts, Maxis ou Les Sims. Les créations appartiennent à leurs créateurs respectifs.',
    ]],
    en: ['About Simboard', [
      'Simboard — CC Sims 4 is the Pinterest for Sims 4 CC, mods and lots: discover creations by image, keep them in boards, follow your favourite creators, request the item of your dreams and download in one click.',
      '## For players',
      'A Pinterest-style visual feed, search by image and colours, favourites, boards and custom item requests with an inspiration photo.',
      '## For creators',
      'Publish your CC, mods and lots, as a direct download or via your external link, free or in early access. 0% commission on your first 3 paid publications, then 8% standard and 5% Creator Pro.',
      '## Contact',
      'Email: simsboard4@gmail.com · TikTok: @simboard7.',
      'Simboard is an independent fan project, not affiliated with Electronic Arts, Maxis or The Sims. Creations belong to their respective creators.',
    ]],
  },
  legal: {
    fr: ['Mentions légales', [
      '## Éditeur du site',
      'Simboard — CC Sims 4, projet de fan édité par sa fondatrice. Contact : simsboard4@gmail.com · TikTok : @simboard7.',
      '## Hébergement',
      'Le site est hébergé par Cloudflare, Inc. (101 Townsend Street, San Francisco, CA 94107, États-Unis — cloudflare.com). Les comptes, la base de données et les images sont hébergés par Supabase, Inc. (supabase.com), sur des serveurs situés en Europe. Les fichiers de créations sont stockés sur Cloudflare R2.',
      '## Propriété intellectuelle',
      'Les Sims, The Sims et le logo plumbob sont des marques d’Electronic Arts Inc. Simboard est un projet de fan non affilié à Electronic Arts, Maxis ou Les Sims, et n’est ni approuvé ni sponsorisé par eux.',
      'Chaque création publiée sur Simboard reste la propriété de son créateur. Les images, textes et éléments graphiques propres à Simboard ne peuvent pas être réutilisés sans autorisation.',
      '## Contenus publiés par les membres',
      'Les créations, commentaires, demandes et avis sont publiés par les membres sous leur responsabilité. Tout contenu illicite, volé ou contraire aux règles du site peut être signalé à simsboard4@gmail.com et sera retiré après vérification.',
      '## Responsabilité',
      'Simboard met tout en œuvre pour assurer la disponibilité du site, sans garantie d’absence d’interruption. Les fichiers téléchargés sont fournis par leurs créateurs ; Simboard ne garantit pas leur compatibilité avec toutes les versions du jeu.',
    ]],
    en: ['Legal notice', [
      '## Site publisher',
      'Simboard — CC Sims 4, a fan project published by its founder. Contact: simsboard4@gmail.com · TikTok: @simboard7.',
      '## Hosting',
      'The site is hosted by Cloudflare, Inc. (101 Townsend Street, San Francisco, CA 94107, USA — cloudflare.com). Accounts, the database and images are hosted by Supabase, Inc. (supabase.com), on servers located in Europe. Creation files are stored on Cloudflare R2.',
      '## Intellectual property',
      'The Sims and the plumbob logo are trademarks of Electronic Arts Inc. Simboard is a fan project not affiliated with Electronic Arts, Maxis or The Sims, and is neither endorsed nor sponsored by them.',
      'Each creation published on Simboard remains its creator’s property. Images, texts and graphic elements belonging to Simboard may not be reused without permission.',
      '## Member-published content',
      'Creations, comments, requests and feedback are published by members under their own responsibility. Any unlawful, stolen or rule-breaking content can be reported to simsboard4@gmail.com and will be removed after review.',
      '## Liability',
      'Simboard does its best to keep the site available, without guaranteeing uninterrupted access. Downloaded files are provided by their creators; Simboard does not guarantee compatibility with every version of the game.',
    ]],
  },
  terms: {
    fr: ['Conditions générales d’utilisation', [
      'Dernière mise à jour : 26 décembre 2026.',
      '## 1. Objet',
      'Les présentes conditions régissent l’utilisation de Simboard — CC Sims 4, plateforme de découverte, de publication et de téléchargement de contenus personnalisés (CC), mods et terrains pour le jeu Les Sims 4. En créant un compte ou en utilisant le site, tu acceptes ces conditions.',
      '## 2. Compte',
      'L’inscription est gratuite. Tu choisis un pseudo et un rôle, créatrice/créateur ou consommatrice/consommateur. Tu es responsable de la confidentialité de ton mot de passe et des activités réalisées depuis ton compte. Un compte par personne ; les pseudos trompeurs ou usurpant l’identité d’autrui sont interdits.',
      '## 3. Publications des créateurs',
      'En publiant une création, tu garantis en être l’auteur ou détenir les droits nécessaires, et tu accordes à Simboard le droit de l’afficher, de la promouvoir et de la distribuer aux membres dans le cadre du service. Tu restes propriétaire de ta création. Les publications passent en modération avant leur mise en avant dans le fil.',
      '## 4. Téléchargements et usage des créations',
      'Le téléchargement d’une création te donne un droit d’usage personnel dans Les Sims 4. Sauf autorisation expresse du créateur dans ses conditions d’utilisation, il est interdit de redistribuer, revendre, reposter ou présenter la création comme la tienne.',
      '## 5. Accès anticipé et paiements',
      'Certaines créations peuvent être proposées en accès anticipé payant, pour une durée limitée, avant de devenir gratuites à la date annoncée, conformément aux règles d’Electronic Arts. Aucun paiement n’est encaissé directement sur Simboard pour le moment : les achats effectués via les liens externes des créateurs (Payhip, Gumroad…) relèvent des conditions du vendeur et de sa plateforme, y compris pour les remboursements.',
      '## 6. Demandes d’items et avis',
      'Les demandes d’items et les avis publiés doivent rester respectueux et licites. Simboard et les créateurs ne sont pas tenus de réaliser une demande. Les photos d’inspiration déposées doivent t’appartenir ou être libres de droits.',
      '## 7. Contenus interdits',
      'Sont interdits : les contenus volés ou contrefaisants, les logos de marques dans les créations vendues, les propos haineux ou harcelants, les contenus sexuels explicites impliquant des mineurs, les logiciels malveillants et tout contenu illégal. Simboard peut retirer tout contenu et suspendre tout compte en cas de manquement, selon la gravité, avec ou sans avertissement préalable.',
      '## 8. Signalement',
      'Tout contenu problématique peut être signalé via le bouton de signalement ou à simsboard4@gmail.com. Les signalements sont examinés par la modération.',
      '## 9. Disponibilité et responsabilité',
      'Le site est fourni « en l’état », sans garantie de disponibilité permanente ni de compatibilité des fichiers avec toutes les versions du jeu. Simboard n’est pas responsable des dommages liés à l’installation de contenus tiers ; sauvegarde tes parties avant d’installer de nouveaux mods.',
      '## 10. Évolution des conditions',
      'Ces conditions peuvent évoluer, notamment lors de l’arrivée des paiements directs et de l’abonnement Premium. La version applicable est celle publiée sur cette page, avec sa date de mise à jour.',
      '## 11. Droit applicable',
      'Ces conditions sont soumises au droit français. En cas de litige, une solution amiable sera recherchée en priorité via simsboard4@gmail.com.',
    ]],
    en: ['Terms of use', [
      'Last updated: 26 December 2026.',
      '## 1. Purpose',
      'These terms govern the use of Simboard — CC Sims 4, a platform for discovering, publishing and downloading custom content (CC), mods and lots for The Sims 4. By creating an account or using the site, you accept these terms.',
      '## 2. Account',
      'Registration is free. You choose a username and a role, creator or player. You are responsible for keeping your password confidential and for activity on your account. One account per person; misleading usernames or impersonation are prohibited.',
      '## 3. Creator publications',
      'By publishing a creation, you guarantee you are its author or hold the necessary rights, and you grant Simboard the right to display, promote and distribute it to members as part of the service. You remain the owner of your creation. Publications go through moderation before being featured in the feed.',
      '## 4. Downloads and use of creations',
      'Downloading a creation grants you personal use in The Sims 4. Unless the creator expressly allows it in their terms of use, redistributing, reselling, reposting or presenting the creation as your own is prohibited.',
      '## 5. Early access and payments',
      'Some creations may be offered in paid early access for a limited time before becoming free on the announced date, in line with Electronic Arts rules. No payment is taken directly on Simboard yet: purchases made through creators’ external links (Payhip, Gumroad…) are governed by the seller’s and platform’s terms, including refunds.',
      '## 6. Item requests and feedback',
      'Item requests and feedback must remain respectful and lawful. Simboard and creators are not obliged to fulfil a request. Inspiration photos you upload must be yours or rights-free.',
      '## 7. Prohibited content',
      'Prohibited: stolen or infringing content, trademark logos in sold creations, hateful or harassing speech, explicit sexual content involving minors, malware and any unlawful content. Simboard may remove content and suspend accounts for breaches, depending on severity, with or without prior warning.',
      '## 8. Reporting',
      'Problematic content can be reported via the report button or at simsboard4@gmail.com. Reports are reviewed by moderation.',
      '## 9. Availability and liability',
      'The site is provided “as is”, with no guarantee of permanent availability or of file compatibility with every game version. Simboard is not liable for damage caused by installing third-party content; back up your saves before installing new mods.',
      '## 10. Changes to these terms',
      'These terms may change, notably when direct payments and Premium launch. The applicable version is the one published on this page, with its update date.',
      '## 11. Governing law',
      'These terms are governed by French law. In case of dispute, an amicable solution will be sought first via simsboard4@gmail.com.',
    ]],
  },
  privacy: {
    fr: ['Politique de confidentialité', [
      'Dernière mise à jour : 26 décembre 2026.',
      '## Qui est responsable de tes données',
      'Simboard — CC Sims 4. Pour toute question ou demande concernant tes données : simsboard4@gmail.com.',
      '## Données collectées',
      'À l’inscription : ton adresse e-mail, ton mot de passe (stocké de façon chiffrée par notre prestataire d’authentification, jamais visible par Simboard), ton pseudo et ton rôle (créatrice/créateur ou consommatrice/consommateur).',
      'Lors de l’utilisation : ta bio et tes liens publics si tu les renseignes, tes publications et leurs images, tes favoris, tableaux, abonnements, likes, commentaires, demandes d’items (texte et photo), avis, signalements et compteurs de téléchargement.',
      'Données techniques : le site utilise le stockage local de ton navigateur pour la langue choisie et ta session de connexion. Aucun cookie publicitaire ni traceur de mesure d’audience n’est déposé par Simboard.',
      '## Pourquoi ces données',
      'Uniquement pour faire fonctionner le service : créer et sécuriser ton compte, afficher tes publications, te permettre de télécharger, de suivre des créateurs, de faire des demandes et de donner ton avis, et assurer la modération. Tes données ne sont jamais vendues ni louées.',
      '## Qui héberge tes données',
      'Supabase (comptes, base de données et images, serveurs en Europe) et Cloudflare (hébergement du site et fichiers des créations). Ces prestataires agissent comme sous-traitants et n’utilisent pas tes données pour leur propre compte.',
      '## Durée de conservation',
      'Tes données sont conservées tant que ton compte existe. Si tu demandes la suppression de ton compte, tes données personnelles et tes publications sont supprimées, sous réserve des obligations légales de conservation.',
      '## Tes droits',
      'Conformément au RGPD, tu peux demander l’accès, la rectification, l’effacement, la limitation ou la portabilité de tes données, et t’opposer à leur traitement, en écrivant à simsboard4@gmail.com. Nous répondons dans un délai d’un mois. Tu peux aussi saisir la CNIL (cnil.fr) si tu estimes tes droits non respectés.',
      '## Sécurité',
      'Les mots de passe sont chiffrés, les accès à la base de données sont protégés par des règles de sécurité par utilisateur, et les fichiers en accès anticipé ne sont servis qu’aux personnes autorisées.',
      '## Mineurs',
      'Simboard s’adresse aux joueuses et joueurs de 13 ans et plus. Si tu as moins de 15 ans, l’accord d’un parent ou tuteur est requis pour créer un compte, conformément au droit français.',
    ]],
    en: ['Privacy policy', [
      'Last updated: 26 December 2026.',
      '## Who is responsible for your data',
      'Simboard — CC Sims 4. For any question or request about your data: simsboard4@gmail.com.',
      '## Data collected',
      'At registration: your email address, your password (stored encrypted by our authentication provider, never visible to Simboard), your username and your role (creator or player).',
      'While using the site: your bio and public links if you add them, your publications and their images, favourites, boards, follows, likes, comments, item requests (text and photo), feedback, reports and download counters.',
      'Technical data: the site uses your browser’s local storage for your chosen language and login session. Simboard sets no advertising cookies and no audience-measurement trackers.',
      '## Why this data',
      'Only to run the service: create and secure your account, display your publications, let you download, follow creators, make requests and give feedback, and handle moderation. Your data is never sold or rented.',
      '## Who hosts your data',
      'Supabase (accounts, database and images, servers in Europe) and Cloudflare (site hosting and creation files). These providers act as processors and do not use your data for their own purposes.',
      '## Retention',
      'Your data is kept as long as your account exists. If you ask to delete your account, your personal data and publications are deleted, subject to legal retention obligations.',
      '## Your rights',
      'Under the GDPR, you can request access, rectification, erasure, restriction or portability of your data, and object to its processing, by writing to simsboard4@gmail.com. We reply within one month. You can also contact the CNIL (cnil.fr) if you believe your rights are not respected.',
      '## Security',
      'Passwords are encrypted, database access is protected by per-user security rules, and early-access files are only served to authorised people.',
      '## Minors',
      'Simboard is intended for players aged 13 and over. If you are under 15, a parent or guardian’s consent is required to create an account, under French law.',
    ]],
  },
};

function StaticPage({ lang, page }) {
  const [title, lines] = (PAGES[page] || PAGES.about)[lang];
  return (
    <section className="page narrow">
      <h1>{title}</h1>
      {lines.map((line, i) => line.startsWith('## ')
        ? <h2 key={i} className="sectiontitle">{line.slice(3)}</h2>
        : <p key={i}>{line}</p>)}
    </section>
  );
}
