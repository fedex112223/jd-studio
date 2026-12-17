import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Eye,
  Film,
  Heart,
  LayoutGrid,
  Lock,
  LogOut,
  Palette,
  Pencil,
  Plus,
  Share2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { CommunityPost, formatCompactCount } from '../utils/communityFeedApi';
import { PublicProfile } from '../utils/userProfileApi';
import { CreatorAvatar } from './CreatorAvatar';

type ProfileTab = 'posts' | 'saved' | 'likes';
type TypeFilter = 'all' | 'animation' | 'drawing';

export interface ProfileFallbackAuthor {
  uid: string;
  displayName: string;
  username: string;
  avatarUrl: string;
}

interface UserProfileViewProps {
  profile: PublicProfile | null;
  fallbackAuthor?: ProfileFallbackAuthor | null;
  loadingProfile: boolean;
  isOwnProfile: boolean;
  canGoBack: boolean;
  onBack: () => void;
  posts: CommunityPost[];
  savedPosts: CommunityPost[];
  likedPosts: CommunityPost[];
  isFollowing: boolean;
  followBusy: boolean;
  onToggleFollow: () => void;
  onEditProfile: () => void;
  onShareProfile: () => void;
  onPublish: () => void;
  onSignOut?: () => void;
  onOpenFollows: (tab: 'followers' | 'following') => void;
  onOpenPostInFeed: (list: CommunityPost[], index: number, label: string) => void;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  profile,
  fallbackAuthor,
  loadingProfile,
  isOwnProfile,
  canGoBack,
  onBack,
  posts,
  savedPosts,
  likedPosts,
  isFollowing,
  followBusy,
  onToggleFollow,
  onEditProfile,
  onShareProfile,
  onPublish,
  onSignOut,
  onOpenFollows,
  onOpenPostInFeed,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTab>('posts');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const resolvedTab: ProfileTab = isOwnProfile ? activeTab : 'posts';

  const displayName = profile?.displayName || fallbackAuthor?.displayName || 'Creador JD';
  const username = profile?.username || fallbackAuthor?.username || '';
  const handleText = username ? `@${username}` : '@creador';
  const avatarUrl = profile?.avatarUrl || fallbackAuthor?.avatarUrl || '';
  const bio = profile?.bio || '';
  const followersCount = profile?.followersCount ?? 0;
  const followingCount = profile?.followingCount ?? 0;

  const totalLikes = useMemo(
    () => posts.reduce((acc, p) => acc + Math.max(0, p.likesCount || 0), 0),
    [posts]
  );

  const sourceList = useMemo(() => {
    if (resolvedTab === 'saved') return savedPosts;
    if (resolvedTab === 'likes') return likedPosts;
    return posts;
  }, [resolvedTab, posts, savedPosts, likedPosts]);

  const filteredList = useMemo(() => {
    if (typeFilter === 'all') return sourceList;
    return sourceList.filter((p) => p.type === typeFilter);
  }, [sourceList, typeFilter]);

  const tabs: Array<{ id: ProfileTab; label: string; icon: React.ReactNode; count: number; isPrivate?: boolean }> =
    isOwnProfile
      ? [
          { id: 'posts', label: 'Publicaciones', icon: <LayoutGrid className="w-4 h-4" />, count: posts.length },
          {
            id: 'saved',
            label: 'Guardados',
            icon: <Bookmark className="w-4 h-4" />,
            count: savedPosts.length,
            isPrivate: true,
          },
          {
            id: 'likes',
            label: 'Me gusta',
            icon: <Heart className="w-4 h-4" />,
            count: likedPosts.length,
            isPrivate: true,
          },
        ]
      : [{ id: 'posts', label: 'Publicaciones', icon: <LayoutGrid className="w-4 h-4" />, count: posts.length }];

  const tabLabelForFeed =
    resolvedTab === 'saved'
      ? 'Guardados'
      : resolvedTab === 'likes'
        ? 'Me gusta'
        : isOwnProfile
          ? 'Tu perfil'
          : displayName;

  return (
    <div className="w-full h-full overflow-y-auto bg-[#09090c] pt-14 pb-24 lg:pt-8 lg:pb-12 px-3 sm:px-6 lg:px-10">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Back button when navigating from another feed tab or user */}
        {canGoBack && (
          <div className="flex items-center">
            <button
              type="button"
              onClick={onBack}
              className="h-9 px-3 rounded-xl bg-[#14141a] hover:bg-[#1e1e26] border border-white/10 hover:border-[#93c5fd]/40 tiktok-keep-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 jd-keep-sky" />
              Volver
            </button>
          </div>
        )}

        {/* Editorial JD Studio profile header card */}
        <section className="bg-[#101015] border border-white/10 rounded-2xl overflow-hidden">
          <div className="h-[2px] w-full bg-gradient-to-r from-[#93c5fd] via-[#c92a7e] to-[#93c5fd]/40" />

          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5">
              {/* Avatar + identity */}
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left min-w-0">
                <div className="relative shrink-0">
                  <CreatorAvatar
                    name={displayName}
                    photo={avatarUrl}
                    sizeClass="w-20 h-20 sm:w-24 sm:h-24"
                    textClass="text-2xl sm:text-3xl"
                    ringClass="border-2 border-[#93c5fd]/80"
                  />
                  {loadingProfile && !profile && (
                    <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#101015] border border-white/15 flex items-center justify-center">
                      <span className="w-3.5 h-3.5 rounded-full border-2 border-[#93c5fd]/30 border-t-[#f0489e] animate-spin" />
                    </span>
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight tiktok-keep-white truncate">
                    {displayName}
                  </h1>
                  <p className="text-sm font-medium jd-keep-sky truncate">{handleText}</p>
                  {bio ? (
                    <p className="text-sm tiktok-keep-muted leading-relaxed whitespace-pre-line break-words max-w-lg pt-1">
                      {bio}
                    </p>
                  ) : isOwnProfile ? (
                    <button
                      type="button"
                      onClick={onEditProfile}
                      className="text-xs tiktok-keep-muted hover:text-white underline underline-offset-4 pt-1 transition-colors"
                    >
                      Agrega una biografía corta
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start md:justify-end gap-2 shrink-0">
                {isOwnProfile ? (
                  <>
                    <button
                      type="button"
                      onClick={onEditProfile}
                      className="h-10 px-4 rounded-xl bg-[#93c5fd] hover:bg-[#bfdbfe] jd-keep-ink text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Editar perfil
                    </button>
                    <button
                      type="button"
                      onClick={onPublish}
                      className="h-10 px-3.5 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/55 tiktok-keep-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4 jd-keep-sky stroke-[2.5]" />
                      Publicar
                    </button>
                    <button
                      type="button"
                      onClick={onShareProfile}
                      aria-label="Compartir perfil"
                      title="Compartir perfil"
                      className="w-10 h-10 rounded-xl bg-[#1a1a22] hover:bg-[#24242f] border border-white/10 hover:border-[#93c5fd]/40 tiktok-keep-white flex items-center justify-center transition-colors"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    {onSignOut && (
                      <button
                        type="button"
                        onClick={onSignOut}
                        aria-label="Cerrar sesión"
                        title="Cerrar sesión"
                        className="w-10 h-10 rounded-xl bg-[#1a1a22] hover:bg-[#24242f] border border-white/10 hover:border-red-400/40 tiktok-keep-muted hover:text-white flex items-center justify-center transition-colors lg:hidden"
                      >
                        <LogOut className="w-4 h-4" />
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={followBusy}
                      onClick={onToggleFollow}
                      className={`group h-10 px-5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition whitespace-nowrap disabled:opacity-55 ${
                        isFollowing
                          ? 'bg-[#1a1a22] hover:bg-[#251822] border border-[#93c5fd]/50 hover:border-[#f0489e]/60 tiktok-keep-white'
                          : 'bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/60 tiktok-keep-white'
                      }`}
                    >
                      {followBusy ? (
                        <span className="w-4 h-4 rounded-full border-2 border-[#93c5fd]/40 border-t-white animate-spin" />
                      ) : isFollowing ? (
                        <>
                          <UserCheck className="w-4 h-4 jd-keep-sky group-hover:hidden" />
                          <span className="group-hover:hidden">Siguiendo</span>
                          <span className="hidden group-hover:inline jd-keep-magenta">Dejar de seguir</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4 jd-keep-sky" />
                          Seguir
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={onShareProfile}
                      aria-label="Compartir perfil"
                      title="Compartir perfil"
                      className="w-10 h-10 rounded-xl bg-[#1a1a22] hover:bg-[#24242f] border border-white/10 hover:border-[#93c5fd]/40 tiktok-keep-white flex items-center justify-center transition-colors"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Unboxed hairline stats row */}
            <div className="pt-4 border-t border-white/8 grid grid-cols-4 sm:flex sm:flex-wrap sm:items-center sm:gap-8 gap-2 text-center sm:text-left">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
                <span className="text-base sm:text-lg font-bold tiktok-keep-white tabular-nums">
                  {formatCompactCount(posts.length)}
                </span>
                <span className="text-[11px] sm:text-xs tiktok-keep-muted">Publicaciones</span>
              </div>

              <button
                type="button"
                onClick={() => onOpenFollows('following')}
                className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5 rounded-lg hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd]"
              >
                <span className="text-base sm:text-lg font-bold tiktok-keep-white tabular-nums">
                  {formatCompactCount(followingCount)}
                </span>
                <span className="text-[11px] sm:text-xs tiktok-keep-muted">Siguiendo</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenFollows('followers')}
                className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5 rounded-lg hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd]"
              >
                <span className="text-base sm:text-lg font-bold tiktok-keep-white tabular-nums">
                  {formatCompactCount(followersCount)}
                </span>
                <span className="text-[11px] sm:text-xs tiktok-keep-muted">Seguidores</span>
              </button>

              <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
                <span className="text-base sm:text-lg font-bold tiktok-keep-white tabular-nums">
                  {formatCompactCount(totalLikes)}
                </span>
                <span className="text-[11px] sm:text-xs tiktok-keep-muted">Me gusta</span>
              </div>
            </div>
          </div>
        </section>

        {/* Tabs + segmented type filter */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10">
          <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto tiktok-snap-scroller">
            {tabs.map((t) => {
              const active = resolvedTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`relative h-11 px-3 sm:px-4 inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                    active ? 'tiktok-keep-white' : 'tiktok-keep-muted hover:text-white'
                  }`}
                >
                  <span className={active ? 'jd-keep-sky' : ''}>{t.icon}</span>
                  <span>{t.label}</span>
                  {t.isPrivate && <Lock className="w-3 h-3 opacity-60" aria-label="Privado" />}
                  <span className="text-[11px] tabular-nums opacity-65">{formatCompactCount(t.count)}</span>
                  {active && (
                    <span className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#93c5fd] to-[#f0489e]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center self-start sm:self-auto mb-2 sm:mb-1.5 p-0.5 rounded-xl bg-[#121218] border border-white/10">
            {(
              [
                { id: 'all', label: 'Todo' },
                { id: 'animation', label: 'Animaciones' },
                { id: 'drawing', label: 'Dibujos' },
              ] as const
            ).map((f) => {
              const active = typeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTypeFilter(f.id)}
                  className={`h-7 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    active ? 'bg-[#93c5fd] jd-keep-ink' : 'tiktok-keep-muted hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Wall Grid */}
        {loadingProfile && sourceList.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2.5">
            <span className="w-7 h-7 rounded-full border-2 border-[#93c5fd]/25 border-t-[#f0489e] animate-spin" />
            <p className="text-xs tiktok-keep-muted">Cargando obras...</p>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-[#93c5fd]/10 border border-[#93c5fd]/25 flex items-center justify-center mx-auto jd-keep-sky">
              {resolvedTab === 'saved' ? (
                <Bookmark className="w-6 h-6" />
              ) : resolvedTab === 'likes' ? (
                <Heart className="w-6 h-6" />
              ) : typeFilter === 'drawing' ? (
                <Palette className="w-6 h-6" />
              ) : (
                <Film className="w-6 h-6" />
              )}
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold tiktok-keep-white">
                {typeFilter !== 'all'
                  ? `No hay ${typeFilter === 'drawing' ? 'dibujos' : 'animaciones'} aquí`
                  : resolvedTab === 'saved'
                    ? 'Aún no guardas publicaciones'
                    : resolvedTab === 'likes'
                      ? 'Aún no has dado me gusta'
                      : isOwnProfile
                        ? 'Tu muro está vacío'
                        : 'Sin publicaciones todavía'}
              </h2>
              <p className="text-xs sm:text-sm tiktok-keep-muted max-w-xs mx-auto">
                {typeFilter !== 'all'
                  ? 'Prueba cambiando el filtro a Todo para ver el resto del contenido.'
                  : resolvedTab === 'saved'
                    ? 'Solo tú puedes ver los videos y dibujos que guardas.'
                    : resolvedTab === 'likes'
                      ? 'Solo tú puedes ver las publicaciones a las que reaccionaste con corazón.'
                      : isOwnProfile
                        ? 'Publica tu primera animación o dibujo para mostrarlo en tu perfil.'
                        : 'Cuando este creador comparta una obra aparecerá aquí.'}
              </p>
            </div>
            {isOwnProfile && resolvedTab === 'posts' && typeFilter === 'all' && (
              <button
                type="button"
                onClick={onPublish}
                className="mt-1 px-4 h-10 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/55 tiktok-keep-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4 jd-keep-sky stroke-[2.5]" />
                Publicar obra
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 sm:gap-2.5">
            {filteredList.map((post, idx) => (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenPostInFeed(filteredList, idx, tabLabelForFeed)}
                className="group relative aspect-[3/4] rounded-lg sm:rounded-xl overflow-hidden bg-[#121218] border border-white/8 hover:border-[#93c5fd]/55 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd]"
              >
                {post.thumbnailUrl ? (
                  <img
                    src={post.thumbnailUrl}
                    alt={post.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center tiktok-keep-muted">
                    {post.type === 'drawing' ? (
                      <Palette className="w-6 h-6" />
                    ) : (
                      <Film className="w-6 h-6" />
                    )}
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />

                {/* Subtle media type indicator (top-right, distinct from TikTok's play triangle) */}
                <span className="absolute top-2 right-2 w-6 h-6 rounded-lg bg-black/45 backdrop-blur-sm border border-white/10 flex items-center justify-center tiktok-keep-white">
                  {post.type === 'drawing' ? (
                    <Palette className="w-3.5 h-3.5 jd-keep-sky" />
                  ) : (
                    <Film className="w-3.5 h-3.5 jd-keep-sky" />
                  )}
                </span>

                {/* Bottom info: title on hover + always-visible views counter */}
                <div className="absolute inset-x-2 bottom-2 space-y-1">
                  <p className="hidden sm:block text-[11px] font-medium tiktok-keep-white truncate opacity-0 group-hover:opacity-100 transition-opacity drop-shadow">
                    {post.title}
                  </p>
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-semibold tiktok-keep-white tabular-nums drop-shadow"
                      aria-label={`${post.viewsCount} vistas`}
                    >
                      <Eye className="w-3.5 h-3.5 jd-keep-sky" />
                      {formatCompactCount(post.viewsCount)}
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold tiktok-keep-white tabular-nums opacity-0 group-hover:opacity-100 transition-opacity drop-shadow">
                      <Heart className="w-3 h-3 jd-keep-magenta fill-[#f0489e]" />
                      {formatCompactCount(post.likesCount)}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
