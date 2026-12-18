import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  ChevronUp,
  CopyPlus,
  Eye,
  Film,
  Heart,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Palette,
  Play,
  Plus,
  RefreshCw,
  Rows3,
  Trash2,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Project } from '../types/animation';
import {
  CommunityPost,
  deleteCommunityPost,
  fetchCommunityPostsByIds,
  fetchPublishedCommunityPosts,
  fetchUserCommunityPosts,
  fetchUserReactions,
  formatCompactCount,
  formatCommunityFeedError,
  formatRelativeTimeEs,
  loadCommunityPostProject,
  recordCommunityPostView,
  toggleLikeCommunityPost,
  toggleSaveCommunityPost,
} from '../utils/communityFeedApi';
import {
  formatFirebaseAuthError,
  signInWithGoogle,
  signOutFirebase,
  useFirebaseAuthState,
} from '../utils/firebaseClient';
import {
  PublicProfile,
  ensureUserPublicProfile,
  fetchFollowingIds,
  fetchProfileByUsername,
  fetchPublicProfile,
  fetchPublicProfilesBatch,
  resolveAuthorPresentation,
  subscribeProfileCache,
  toggleFollowUser,
} from '../utils/userProfileApi';
import { isCreatorUser } from '../utils/themeTokens';
import { CreatorAvatar } from './CreatorAvatar';
import { EditProfileModal } from './EditProfileModal';
import { FeedArtworkStage } from './FeedArtworkStage';
import { ProfileFollowsModal } from './ProfileFollowsModal';
import { PublishToTikTokModal } from './PublishToTikTokModal';
import { UnauthorizedDomainNotice } from './UnauthorizedDomainNotice';
import { ProfileFallbackAuthor, UserProfileView } from './UserProfileView';

type FeedTab = 'for-you' | 'following' | 'animations' | 'drawings' | 'saved' | 'profile';

interface TikTokFeedModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProject: Project | null;
  savedProjects: Project[];
  onImportProject?: (project: Project) => void;
}

function getDesktopStageClass(post: CommunityPost): string {
  const ratio = post.width / Math.max(1, post.height);
  if (ratio >= 1.25) {
    return 'lg:w-full lg:max-w-[760px] lg:h-[min(78dvh,560px)] lg:rounded-2xl lg:border lg:border-white/10';
  }
  if (ratio >= 0.85) {
    return 'lg:w-[min(62vw,620px)] lg:h-[min(86dvh,640px)] lg:rounded-2xl lg:border lg:border-white/10';
  }
  return 'lg:w-[min(52dvh,470px)] lg:h-[calc(100dvh-2.25rem)] lg:rounded-2xl lg:border lg:border-white/10';
}

export const TikTokFeedModal: React.FC<TikTokFeedModalProps> = ({
  isOpen,
  onClose,
  currentProject,
  savedProjects,
  onImportProject,
}) => {
  const { user: firebaseUser, authReady } = useFirebaseAuthState();
  const isVerified = Boolean(firebaseUser && firebaseUser.emailVerified);
  const uid = isVerified && firebaseUser ? firebaseUser.uid : null;

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [myPosts, setMyPosts] = useState<CommunityPost[]>([]);
  const [savedPosts, setSavedPosts] = useState<CommunityPost[]>([]);
  const [likedPosts, setLikedPosts] = useState<CommunityPost[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const [profilesByUid, setProfilesByUid] = useState<Record<string, PublicProfile>>({});
  const [myProfile, setMyProfile] = useState<PublicProfile | null>(null);
  const [followingIds, setFollowingIds] = useState<Set<string>>(() => new Set());
  const [followBusyUid, setFollowBusyUid] = useState<string | null>(null);
  const [viewedProfileUid, setViewedProfileUid] = useState<string | null>(null);
  const [viewedProfilePosts, setViewedProfilePosts] = useState<CommunityPost[]>([]);
  const [loadingViewedProfile, setLoadingViewedProfile] = useState<boolean>(false);
  const [profileFallbackAuthor, setProfileFallbackAuthor] = useState<ProfileFallbackAuthor | null>(null);
  const [customFeedList, setCustomFeedList] = useState<{ posts: CommunityPost[]; label: string } | null>(null);
  const [editProfileOpen, setEditProfileOpen] = useState<boolean>(false);
  const [followsModal, setFollowsModal] = useState<{
    uid: string;
    label: string;
    tab: 'followers' | 'following';
    followersCount: number;
    followingCount: number;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<FeedTab>('for-you');
  const [viewMode, setViewMode] = useState<'feed' | 'grid'>('feed');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [audioByPostId, setAudioByPostId] = useState<Record<string, boolean>>({});
  const [expandedDescId, setExpandedDescId] = useState<string | null>(null);
  const [poppedKey, setPoppedKey] = useState<string | null>(null);

  const [loadingFeed, setLoadingFeed] = useState<boolean>(false);
  const [feedError, setFeedError] = useState<{ message: string; url?: string } | null>(null);
  const [publishOpen, setPublishOpen] = useState<boolean>(false);
  const [authPromptOpen, setAuthPromptOpen] = useState<boolean>(false);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);
  const [confirmDeletePost, setConfirmDeletePost] = useState<CommunityPost | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string>('');

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const toastTimerRef = useRef<number | null>(null);
  const pendingScrollIndexRef = useRef<number | null>(null);
  const previousTabRef = useRef<FeedTab>('for-you');
  const profileRequestIdRef = useRef<number>(0);
  const didCheckDeepLinkRef = useRef<boolean>(false);

  const mergeProfiles = useCallback((incoming: Record<string, PublicProfile>) => {
    const keys = Object.keys(incoming);
    if (keys.length === 0) return;
    setProfilesByUid((prev) => ({ ...prev, ...incoming }));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastMsg('');
    }, 2800);
  }, []);

  const triggerPop = (key: string) => {
    setPoppedKey(key);
    window.setTimeout(() => {
      setPoppedKey((prev) => (prev === key ? null : prev));
    }, 300);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Lock background page scrolling while feed is open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const loadFeedData = useCallback(async () => {
    setLoadingFeed(true);
    setFeedError(null);
    try {
      const published = await fetchPublishedCommunityPosts();
      setPosts(published);

      const uidSet = new Set<string>();
      for (const p of published) {
        if (p.creatorUid) uidSet.add(p.creatorUid);
      }

      if (uid && firebaseUser) {
        uidSet.add(uid);
        const [reactions, own, ensuredProfile, fetchedFollowing] = await Promise.all([
          fetchUserReactions(uid),
          fetchUserCommunityPosts(uid),
          ensureUserPublicProfile({
            uid,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
            emailVerified: firebaseUser.emailVerified,
          }).catch(() => null),
          fetchFollowingIds(uid).catch(() => new Set<string>()),
        ]);

        setLikedIds(reactions.likedIds);
        setSavedIds(reactions.savedIds);
        setMyPosts(own);
        setFollowingIds(fetchedFollowing);
        if (ensuredProfile) {
          setMyProfile(ensuredProfile);
          mergeProfiles({ [ensuredProfile.uid]: ensuredProfile });
        }

        const knownMap = new Map<string, CommunityPost>();
        for (const p of published) knownMap.set(p.id, p);
        for (const p of own) knownMap.set(p.id, p);

        const [resolvedSaved, resolvedLiked] = await Promise.all([
          fetchCommunityPostsByIds(reactions.savedIds, knownMap),
          fetchCommunityPostsByIds(Array.from(reactions.likedIds), knownMap),
        ]);
        setSavedPosts(resolvedSaved);
        setLikedPosts(resolvedLiked);

        for (const p of resolvedSaved) {
          if (p.creatorUid) uidSet.add(p.creatorUid);
        }
        for (const p of resolvedLiked) {
          if (p.creatorUid) uidSet.add(p.creatorUid);
        }
      } else {
        setLikedIds(new Set());
        setSavedIds([]);
        setMyPosts([]);
        setSavedPosts([]);
        setLikedPosts([]);
        setMyProfile(null);
        setFollowingIds(new Set());
      }

      if (uidSet.size > 0) {
        const fetchedProfiles = await fetchPublicProfilesBatch(Array.from(uidSet));
        mergeProfiles(fetchedProfiles);
      }
    } catch (err) {
      const formatted = formatCommunityFeedError(err);
      setFeedError({
        message: formatted.message,
        url: formatted.rulesConsoleUrl ?? formatted.upgradeUrl,
      });
    } finally {
      setLoadingFeed(false);
    }
  }, [uid, firebaseUser, mergeProfiles]);

  useEffect(() => {
    if (!uid) return;
    return subscribeProfileCache(uid, (updated) => {
      if (updated) {
        setMyProfile(updated);
        mergeProfiles({ [updated.uid]: updated });
      }
    });
  }, [uid, mergeProfiles]);

  useEffect(() => {
    if (!isOpen || !authReady) return;
    void loadFeedData();
  }, [isOpen, authReady, loadFeedData]);

  // Keep synced post lookup across all sources
  const allPostsById = useMemo(() => {
    const map = new Map<string, CommunityPost>();
    for (const p of likedPosts) map.set(p.id, p);
    for (const p of savedPosts) map.set(p.id, p);
    for (const p of viewedProfilePosts) map.set(p.id, p);
    for (const p of myPosts) map.set(p.id, p);
    for (const p of posts) map.set(p.id, p);
    return map;
  }, [posts, myPosts, savedPosts, likedPosts, viewedProfilePosts]);

  const resolvedSavedPosts = useMemo(() => {
    if (!uid) return [];
    const list: CommunityPost[] = [];
    for (const id of savedIds) {
      const found = allPostsById.get(id);
      if (found) list.push(found);
    }
    return list;
  }, [uid, savedIds, allPostsById]);

  const resolvedLikedPosts = useMemo(() => {
    if (!uid) return [];
    const list: CommunityPost[] = [];
    likedIds.forEach((id) => {
      const found = allPostsById.get(id);
      if (found) list.push(found);
    });
    list.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return list;
  }, [uid, likedIds, allPostsById]);

  const resolvedProfileUid = viewedProfileUid || uid || null;
  const isViewingOwnProfile = Boolean(uid && resolvedProfileUid === uid);

  const visiblePosts = useMemo(() => {
    if (customFeedList && viewMode === 'feed') {
      return customFeedList.posts.map((p) => allPostsById.get(p.id) ?? p);
    }
    if (activeTab === 'following') return uid ? posts.filter((p) => followingIds.has(p.creatorUid)) : [];
    if (activeTab === 'animations') return posts.filter((p) => p.type === 'animation');
    if (activeTab === 'drawings') return posts.filter((p) => p.type === 'drawing');
    if (activeTab === 'saved') return resolvedSavedPosts;
    if (activeTab === 'profile') {
      return isViewingOwnProfile ? myPosts : viewedProfilePosts;
    }
    return posts;
  }, [
    customFeedList,
    viewMode,
    allPostsById,
    activeTab,
    uid,
    posts,
    followingIds,
    resolvedSavedPosts,
    isViewingOwnProfile,
    myPosts,
    viewedProfilePosts,
  ]);

  const savedIdSet = useMemo(() => new Set(savedIds), [savedIds]);
  const safeActiveIndex = Math.max(0, Math.min(activeIndex, Math.max(0, visiblePosts.length - 1)));
  const currentPost = visiblePosts[safeActiveIndex] ?? null;

  const isPrivateTabLocked =
    ((activeTab === 'saved' || activeTab === 'following') && !isVerified) ||
    (activeTab === 'profile' && !resolvedProfileUid && !isVerified);

  // Reset pause when switching posts
  useEffect(() => {
    setIsPaused(false);
    setExpandedDescId(null);
  }, [currentPost?.id]);

  // Observe visible slide inside vertical snap container
  useEffect(() => {
    if (!isOpen || viewMode !== 'feed') return;
    const root = scrollerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
            const idx = Number((entry.target as HTMLElement).dataset.slideIndex);
            if (Number.isFinite(idx)) {
              bestRatio = entry.intersectionRatio;
              bestIdx = idx;
            }
          }
        }
        if (bestIdx >= 0 && bestRatio >= 0.55) {
          setActiveIndex(bestIdx);
        }
      },
      { root, threshold: [0.55, 0.75] }
    );

    slideRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isOpen, viewMode, visiblePosts.length, activeTab, customFeedList]);

  const scrollToIndex = useCallback((index: number, behavior: ScrollBehavior = 'smooth') => {
    const el = slideRefs.current.get(index);
    if (el) {
      el.scrollIntoView({ behavior, block: 'start' });
    } else if (scrollerRef.current) {
      scrollerRef.current.scrollTo({ top: index * scrollerRef.current.clientHeight, behavior });
    }
    setActiveIndex(index);
  }, []);

  // Execute pending scroll after switching from grid to feed
  useEffect(() => {
    if (viewMode === 'feed' && pendingScrollIndexRef.current !== null) {
      const target = pendingScrollIndexRef.current;
      pendingScrollIndexRef.current = null;
      requestAnimationFrame(() => scrollToIndex(target, 'auto'));
    }
  }, [viewMode, scrollToIndex]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        if (followsModal) {
          setFollowsModal(null);
        } else if (editProfileOpen) {
          setEditProfileOpen(false);
        } else if (confirmDeletePost) {
          setConfirmDeletePost(null);
        } else if (authPromptOpen) {
          setAuthPromptOpen(false);
        } else if (customFeedList && viewMode === 'feed') {
          setCustomFeedList(null);
          setViewMode('grid');
        } else if (!publishOpen) {
          onClose();
        }
        return;
      }

      if (
        publishOpen ||
        confirmDeletePost ||
        authPromptOpen ||
        editProfileOpen ||
        followsModal ||
        viewMode !== 'feed'
      ) {
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        if (safeActiveIndex < visiblePosts.length - 1) {
          scrollToIndex(safeActiveIndex + 1);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        if (safeActiveIndex > 0) {
          scrollToIndex(safeActiveIndex - 1);
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isOpen,
    publishOpen,
    confirmDeletePost,
    authPromptOpen,
    editProfileOpen,
    followsModal,
    customFeedList,
    viewMode,
    safeActiveIndex,
    visiblePosts.length,
    scrollToIndex,
    onClose,
  ]);

  const updatePostCountLocally = useCallback(
    (postId: string, field: 'likesCount' | 'savesCount' | 'viewsCount', next: number) => {
      const safe = Math.max(0, next);
      const patch = (list: CommunityPost[]) =>
        list.map((p) => (p.id === postId ? { ...p, [field]: safe } : p));
      setPosts(patch);
      setMyPosts(patch);
      setSavedPosts(patch);
      setLikedPosts(patch);
      setViewedProfilePosts(patch);
      setCustomFeedList((prev) => (prev ? { ...prev, posts: patch(prev.posts) } : null));
    },
    []
  );

  // Record a unique view once a post remains active for >= 1.2s
  useEffect(() => {
    if (!isOpen || viewMode !== 'feed' || isPrivateTabLocked || !currentPost || !uid || !currentPost.published) {
      return;
    }
    const postId = currentPost.id;
    const baseViews = currentPost.viewsCount;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      recordCommunityPostView(postId, uid).then((next) => {
        if (!cancelled && typeof next === 'number' && next > baseViews) {
          updatePostCountLocally(postId, 'viewsCount', next);
        }
      });
    }, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, viewMode, isPrivateTabLocked, currentPost, uid, updatePostCountLocally]);

  const openProfile = useCallback(
    (targetUid: string | null, fallback?: ProfileFallbackAuthor | null) => {
      setCustomFeedList(null);
      if (activeTab !== 'profile') {
        previousTabRef.current = activeTab;
      }
      const nextUid = targetUid || uid || null;
      setViewedProfileUid(nextUid);
      setProfileFallbackAuthor(fallback ?? null);
      setActiveTab('profile');
      setViewMode('grid');

      if (!nextUid) return;

      const reqId = ++profileRequestIdRef.current;
      if (nextUid === uid) {
        setLoadingViewedProfile(true);
        Promise.all([fetchPublicProfile(nextUid, true), fetchUserCommunityPosts(nextUid).catch(() => null)])
          .then(([prof, own]) => {
            if (reqId !== profileRequestIdRef.current) return;
            if (prof) {
              setMyProfile(prof);
              mergeProfiles({ [prof.uid]: prof });
            }
            if (own) setMyPosts(own);
          })
          .finally(() => {
            if (reqId === profileRequestIdRef.current) setLoadingViewedProfile(false);
          });
        return;
      }

      setViewedProfilePosts(posts.filter((p) => p.creatorUid === nextUid));
      setLoadingViewedProfile(true);
      Promise.all([fetchPublicProfile(nextUid, true), fetchUserCommunityPosts(nextUid).catch(() => [])])
        .then(([prof, userPosts]) => {
          if (reqId !== profileRequestIdRef.current) return;
          if (prof) {
            mergeProfiles({ [prof.uid]: prof });
          }
          setViewedProfilePosts(userPosts);
        })
        .finally(() => {
          if (reqId === profileRequestIdRef.current) setLoadingViewedProfile(false);
        });
    },
    [activeTab, uid, posts, mergeProfiles]
  );

  // Support shared profile links (?perfil=@username)
  useEffect(() => {
    if (!isOpen || !authReady || didCheckDeepLinkRef.current) return;
    didCheckDeepLinkRef.current = true;
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get('perfil');
      if (!raw) return;
      fetchProfileByUsername(raw).then((prof) => {
        if (prof) {
          mergeProfiles({ [prof.uid]: prof });
          openProfile(prof.uid);
        }
      });
    } catch {
      // Ignore malformed URL params
    }
  }, [isOpen, authReady, mergeProfiles, openProfile]);

  const handleSelectTab = (tab: FeedTab) => {
    setCustomFeedList(null);
    if (tab === 'profile') {
      openProfile(uid);
      return;
    }
    setActiveTab(tab);
    setActiveIndex(0);
    setViewMode(tab === 'saved' ? 'grid' : 'feed');
    if (scrollerRef.current) {
      scrollerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleBackFromProfile = () => {
    setCustomFeedList(null);
    const prev = previousTabRef.current === 'profile' ? 'for-you' : previousTabRef.current;
    setActiveTab(prev);
    setViewMode(prev === 'saved' ? 'grid' : 'feed');
  };

  const handleHasAudioChange = useCallback((postId: string, hasAudio: boolean) => {
    setAudioByPostId((prev) => (prev[postId] === hasAudio ? prev : { ...prev, [postId]: hasAudio }));
  }, []);

  const removePostLocally = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setMyPosts((prev) => prev.filter((p) => p.id !== postId));
    setSavedPosts((prev) => prev.filter((p) => p.id !== postId));
    setLikedPosts((prev) => prev.filter((p) => p.id !== postId));
    setViewedProfilePosts((prev) => prev.filter((p) => p.id !== postId));
    setCustomFeedList((prev) => {
      if (!prev) return null;
      const next = prev.posts.filter((p) => p.id !== postId);
      if (next.length === 0) {
        setViewMode('grid');
        return null;
      }
      return { ...prev, posts: next };
    });
    setSavedIds((prev) => prev.filter((id) => id !== postId));
    setLikedIds((prev) => {
      if (!prev.has(postId)) return prev;
      const next = new Set(prev);
      next.delete(postId);
      return next;
    });
  };

  const requireVerifiedUser = (): boolean => {
    if (isVerified && uid) return true;
    setAuthError('');
    setUnauthorizedDomain(null);
    setAuthPromptOpen(true);
    return false;
  };

  const handleToggleFollow = async (targetUid: string) => {
    if (!requireVerifiedUser() || !uid || !firebaseUser) return;
    if (!targetUid || targetUid === uid || followBusyUid) return;

    setFollowBusyUid(targetUid);
    try {
      const result = await toggleFollowUser(
        {
          uid,
          displayName: myProfile?.displayName || firebaseUser.displayName,
          photoURL: myProfile?.avatarUrl || firebaseUser.photoURL,
          emailVerified: firebaseUser.emailVerified,
        },
        targetUid
      );
      if (result.targetProfileMissing) {
        showToast('Este creador aún no activó su perfil público.');
        return;
      }

      setFollowingIds((prev) => {
        const next = new Set(prev);
        if (result.following) next.add(targetUid);
        else next.delete(targetUid);
        return next;
      });
      setProfilesByUid((prev) => {
        const next = { ...prev };
        if (next[targetUid]) {
          next[targetUid] = { ...next[targetUid], followersCount: result.targetFollowersCount };
        }
        if (next[uid]) {
          next[uid] = { ...next[uid], followingCount: result.myFollowingCount };
        }
        return next;
      });
      setMyProfile((prev) => (prev ? { ...prev, followingCount: result.myFollowingCount } : prev));
      setFollowsModal((prev) => {
        if (!prev) return null;
        if (prev.uid === targetUid) return { ...prev, followersCount: result.targetFollowersCount };
        if (prev.uid === uid) return { ...prev, followingCount: result.myFollowingCount };
        return prev;
      });

      const targetProfile = profilesByUid[targetUid];
      const handle = targetProfile?.username ? `@${targetProfile.username}` : targetProfile?.displayName || 'este creador';
      showToast(result.following ? `Siguiendo a ${handle}` : `Dejaste de seguir a ${handle}`);
    } catch (err) {
      showToast(formatCommunityFeedError(err).message);
    } finally {
      setFollowBusyUid(null);
    }
  };

  const handleShareProfile = async (username: string) => {
    const shareText = username
      ? `${window.location.origin}${window.location.pathname}?perfil=@${username}`
      : window.location.origin;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareText);
        showToast('Enlace de perfil copiado');
      } else {
        showToast(username ? `Usuario: @${username}` : 'Enlace listo');
      }
    } catch {
      showToast(username ? `Usuario: @${username}` : 'No se pudo copiar el enlace');
    }
  };

  const handleProfileSaved = (saved: PublicProfile) => {
    setMyProfile(saved);
    mergeProfiles({ [saved.uid]: saved });
    showToast('Perfil actualizado');
  };

  const handleToggleLike = async (post: CommunityPost, forceLike = false) => {
    if (!requireVerifiedUser() || !uid) return;
    const wasLiked = likedIds.has(post.id);
    const nextLiked = forceLike ? true : !wasLiked;
    if (nextLiked) triggerPop(`like:${post.id}`);
    if (nextLiked === wasLiked) return;

    const prevCount = post.likesCount;
    const optimisticCount = Math.max(0, prevCount + (nextLiked ? 1 : -1));

    setLikedIds((prev) => {
      const next = new Set(prev);
      if (nextLiked) next.add(post.id);
      else next.delete(post.id);
      return next;
    });
    if (nextLiked) {
      setLikedPosts((prev) =>
        prev.some((p) => p.id === post.id)
          ? prev.map((p) => (p.id === post.id ? { ...p, likesCount: optimisticCount } : p))
          : [{ ...post, likesCount: optimisticCount }, ...prev]
      );
    }
    updatePostCountLocally(post.id, 'likesCount', optimisticCount);

    try {
      const result = await toggleLikeCommunityPost(post.id, uid, nextLiked);
      if (result.deleted) {
        removePostLocally(post.id);
        showToast('Esta publicación ya no existe.');
        return;
      }
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (result.active) next.add(post.id);
        else next.delete(post.id);
        return next;
      });
      updatePostCountLocally(post.id, 'likesCount', result.count);
    } catch (err) {
      // Roll back optimistic state
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.add(post.id);
        else next.delete(post.id);
        return next;
      });
      updatePostCountLocally(post.id, 'likesCount', prevCount);
      showToast(formatCommunityFeedError(err).message);
    }
  };

  const handleToggleSave = async (post: CommunityPost) => {
    if (!requireVerifiedUser() || !uid) return;
    const wasSaved = savedIdSet.has(post.id);
    const nextSaved = !wasSaved;
    if (nextSaved) triggerPop(`save:${post.id}`);

    const prevCount = post.savesCount;
    const optimisticCount = Math.max(0, prevCount + (nextSaved ? 1 : -1));

    setSavedIds((prev) =>
      nextSaved ? [post.id, ...prev.filter((id) => id !== post.id)] : prev.filter((id) => id !== post.id)
    );
    if (nextSaved) {
      setSavedPosts((prev) =>
        prev.some((p) => p.id === post.id)
          ? prev.map((p) => (p.id === post.id ? { ...p, savesCount: optimisticCount } : p))
          : [{ ...post, savesCount: optimisticCount }, ...prev]
      );
    }
    updatePostCountLocally(post.id, 'savesCount', optimisticCount);

    try {
      const result = await toggleSaveCommunityPost(post.id, uid, nextSaved);
      if (result.deleted) {
        removePostLocally(post.id);
        showToast('Esta publicación fue eliminada.');
        return;
      }
      setSavedIds((prev) =>
        result.active
          ? [post.id, ...prev.filter((id) => id !== post.id)]
          : prev.filter((id) => id !== post.id)
      );
      updatePostCountLocally(post.id, 'savesCount', result.count);
      showToast(result.active ? 'Guardado en tus favoritos' : 'Quitado de guardados');
    } catch (err) {
      setSavedIds((prev) =>
        wasSaved ? [post.id, ...prev.filter((id) => id !== post.id)] : prev.filter((id) => id !== post.id)
      );
      updatePostCountLocally(post.id, 'savesCount', prevCount);
      showToast(formatCommunityFeedError(err).message);
    }
  };

  const handleImportCopy = async (post: CommunityPost) => {
    if (!onImportProject || importingId) return;
    try {
      setImportingId(post.id);
      const loaded = await loadCommunityPostProject(post);
      const cloned: Project = {
        ...JSON.parse(JSON.stringify(loaded)),
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: `${post.title} (Feed)`.slice(0, 80),
        updatedAt: Date.now(),
      };
      onImportProject(cloned);
      showToast('Copia guardada en tus proyectos');
    } catch (err) {
      showToast(formatCommunityFeedError(err).message);
    } finally {
      setImportingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeletePost || deletingId) return;
    const target = confirmDeletePost;
    try {
      setDeletingId(target.id);
      await deleteCommunityPost(target);
      removePostLocally(target.id);
      setConfirmDeletePost(null);
      showToast('Publicación eliminada');
    } catch (err) {
      showToast(formatCommunityFeedError(err).message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setAuthBusy(true);
      setAuthError('');
      setUnauthorizedDomain(null);
      await signInWithGoogle();
      setAuthPromptOpen(false);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      if (formatted.unauthorizedDomain) {
        setUnauthorizedDomain(formatted.unauthorizedDomain);
      } else if (!formatted.cancelled) {
        setAuthError(formatted.message);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePublishSuccess = (created: CommunityPost) => {
    setPosts((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
    setMyPosts((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
    setCustomFeedList(null);
    setActiveTab('for-you');
    setViewMode('feed');
    setActiveIndex(0);
    requestAnimationFrame(() => scrollToIndex(0, 'auto'));
    showToast('Publicado en el feed');
  };

  if (!isOpen) return null;

  const isProfileWallVisible = activeTab === 'profile' && viewMode === 'grid' && !isPrivateTabLocked;
  const showRightPanel = !isProfileWallVisible;
  const showGridToggle = activeTab === 'saved' && isVerified && visiblePosts.length > 0 && !customFeedList;

  const activeProfileData: PublicProfile | null = resolvedProfileUid
    ? (isViewingOwnProfile ? myProfile ?? profilesByUid[resolvedProfileUid] : profilesByUid[resolvedProfileUid]) ?? null
    : null;

  const activeProfileFallback: ProfileFallbackAuthor | null = isViewingOwnProfile && firebaseUser
    ? {
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || 'Creador JD',
        username: '',
        avatarUrl: firebaseUser.photoURL || '',
      }
    : profileFallbackAuthor;

  const navItems: Array<{ id: FeedTab; label: string; icon: React.ReactNode }> = [
    { id: 'for-you', label: 'Para ti', icon: <Home className="w-5 h-5" /> },
    { id: 'following', label: 'Siguiendo', icon: <Users className="w-5 h-5" /> },
    { id: 'animations', label: 'Animaciones', icon: <Film className="w-5 h-5" /> },
    { id: 'drawings', label: 'Dibujos', icon: <Palette className="w-5 h-5" /> },
    { id: 'saved', label: 'Guardados', icon: <Bookmark className="w-5 h-5" /> },
    { id: 'profile', label: 'Perfil', icon: <User className="w-5 h-5" /> },
  ];

  const openPostAuthorProfile = (post: CommunityPost) => {
    if (!post.creatorUid) return;
    const author = resolveAuthorPresentation(post, profilesByUid);
    openProfile(post.creatorUid, {
      uid: post.creatorUid,
      displayName: author.displayName,
      username: author.username,
      avatarUrl: author.avatarUrl,
    });
  };

  const renderActionRail = (post: CommunityPost, mode: 'overlay' | 'beside') => {
    const author = resolveAuthorPresentation(post, profilesByUid);
    const isLiked = likedIds.has(post.id);
    const isSaved = savedIdSet.has(post.id);
    const hasAudio = Boolean(audioByPostId[post.id]);
    const showQuickFollow = Boolean(
      post.creatorUid && post.creatorUid !== uid && !followingIds.has(post.creatorUid)
    );
    const canDelete = Boolean(
      isVerified && firebaseUser && (post.creatorUid === firebaseUser.uid || isCreatorUser(firebaseUser))
    );

    const btnTileBase =
      mode === 'overlay'
        ? 'w-12 h-12 rounded-2xl bg-black/50 border border-white/15 backdrop-blur-md active:scale-90'
        : 'w-12 h-12 rounded-2xl bg-[#18181e] hover:bg-[#23232c] border border-white/10 hover:border-[#93c5fd]/40 active:scale-90';

    const likeTileClass = isLiked
      ? 'w-12 h-12 rounded-2xl bg-[#c92a7e]/25 border border-[#f0489e]/65 backdrop-blur-md active:scale-90'
      : btnTileBase;

    const saveTileClass = isSaved
      ? 'w-12 h-12 rounded-2xl bg-[#93c5fd]/20 border border-[#93c5fd]/65 backdrop-blur-md active:scale-90'
      : btnTileBase;

    return (
      <div
        className={
          mode === 'overlay'
            ? 'lg:hidden absolute right-3 bottom-[76px] z-20 flex flex-col items-center gap-4'
            : 'hidden lg:flex flex-col items-center justify-end gap-4 pb-2 shrink-0'
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`relative ${showQuickFollow ? 'mb-1.5' : ''}`}>
          <button
            type="button"
            onClick={() => openPostAuthorProfile(post)}
            aria-label={`Ver perfil de ${author.displayName}`}
            className="block rounded-full active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd]"
          >
            <CreatorAvatar name={author.displayName} photo={author.avatarUrl} sizeClass="w-12 h-12" />
          </button>
          {showQuickFollow && (
            <button
              type="button"
              disabled={followBusyUid === post.creatorUid}
              onClick={() => void handleToggleFollow(post.creatorUid)}
              aria-label={`Seguir a ${author.displayName}`}
              title={`Seguir a ${author.displayName}`}
              className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-lg bg-[#c92a7e] hover:bg-[#dc398f] border-2 border-[#93c5fd] flex items-center justify-center tiktok-keep-white active:scale-90 transition disabled:opacity-60"
            >
              <Plus className="w-3 h-3 stroke-[3]" />
            </button>
          )}
        </div>

        {/* Heart */}
        <button
          type="button"
          onClick={() => void handleToggleLike(post)}
          aria-label={isLiked ? 'Quitar me gusta' : 'Dar me gusta'}
          aria-pressed={isLiked}
          className="flex flex-col items-center gap-1 min-w-[44px]"
        >
          <span className={`${likeTileClass} flex items-center justify-center transition`}>
            <Heart
              className={`w-6 h-6 transition-colors ${
                isLiked ? 'jd-keep-magenta fill-[#f0489e]' : 'tiktok-keep-white'
              } ${poppedKey === `like:${post.id}` ? 'tiktok-reaction-pop' : ''}`}
            />
          </span>
          <span className="text-xs font-semibold tiktok-keep-white tabular-nums drop-shadow">
            {formatCompactCount(post.likesCount)}
          </span>
        </button>

        {/* Save / Bookmark */}
        <button
          type="button"
          onClick={() => void handleToggleSave(post)}
          aria-label={isSaved ? 'Quitar de guardados' : 'Guardar obra'}
          aria-pressed={isSaved}
          className="flex flex-col items-center gap-1 min-w-[44px]"
        >
          <span className={`${saveTileClass} flex items-center justify-center transition`}>
            <Bookmark
              className={`w-6 h-6 transition-colors ${
                isSaved ? 'jd-keep-sky fill-[#93c5fd]' : 'tiktok-keep-white'
              } ${poppedKey === `save:${post.id}` ? 'tiktok-reaction-pop' : ''}`}
            />
          </span>
          <span className="text-xs font-semibold tiktok-keep-white tabular-nums drop-shadow">
            {formatCompactCount(post.savesCount)}
          </span>
        </button>

        {/* Copy to local Studio */}
        {onImportProject && (
          <button
            type="button"
            disabled={importingId === post.id}
            onClick={() => void handleImportCopy(post)}
            aria-label="Guardar copia en tus proyectos"
            title="Guardar copia en tus proyectos"
            className="flex flex-col items-center gap-1 min-w-[44px] disabled:opacity-60"
          >
            <span className={`${btnTileBase} flex items-center justify-center transition`}>
              {importingId === post.id ? (
                <span className="w-4 h-4 rounded-full border-2 border-[#93c5fd]/30 border-t-[#f0489e] animate-spin" />
              ) : (
                <CopyPlus className="w-5 h-5 jd-keep-sky" />
              )}
            </span>
            <span className="text-[11px] font-medium tiktok-keep-white drop-shadow">Usar</span>
          </button>
        )}

        {/* Audio toggle (only when post actually has embedded audio) */}
        {hasAudio && (
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
            className="flex flex-col items-center gap-1 min-w-[44px]"
          >
            <span className={`${btnTileBase} flex items-center justify-center transition`}>
              {isMuted ? (
                <VolumeX className="w-5 h-5 tiktok-keep-muted" />
              ) : (
                <Volume2 className="w-5 h-5 jd-keep-sky" />
              )}
            </span>
          </button>
        )}

        {/* Delete (owner / creator only) */}
        {canDelete && (
          <button
            type="button"
            onClick={() => setConfirmDeletePost(post)}
            aria-label="Eliminar publicación"
            title="Eliminar publicación"
            className="flex flex-col items-center gap-1 min-w-[44px]"
          >
            <span className={`${btnTileBase} flex items-center justify-center transition hover:border-red-400/50`}>
              <Trash2 className="w-5 h-5 text-red-400" />
            </span>
          </button>
        )}
      </div>
    );
  };

  const renderMetadataLine = (post: CommunityPost, detailed = false) => (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs tiktok-keep-muted tabular-nums">
      <span>{post.type === 'drawing' ? 'Dibujo' : 'Animación'}</span>
      {post.type === 'animation' && (
        <>
          <span aria-hidden="true">·</span>
          <span>{post.fps} fps</span>
          <span aria-hidden="true">·</span>
          <span>{post.frameCount} cuadros</span>
        </>
      )}
      {(post.type === 'drawing' || detailed) && (
        <>
          <span aria-hidden="true">·</span>
          <span>
            {post.width}×{post.height}
          </span>
        </>
      )}
      {detailed && (
        <>
          <span aria-hidden="true">·</span>
          <span>{post.layerCount} capas</span>
        </>
      )}
      <span aria-hidden="true">·</span>
      <span>{formatRelativeTimeEs(post.createdAtMs)}</span>
    </div>
  );

  const content = (
    <div
      className="fixed inset-0 z-[80] bg-black flex flex-col lg:flex-row overflow-hidden tiktok-feed-surface"
      role="dialog"
      aria-modal="true"
      aria-label="Feed de la comunidad"
    >
      {/* DESKTOP LEFT SIDEBAR */}
      <aside className="hidden lg:flex w-[228px] shrink-0 flex-col justify-between bg-[#08080b] border-r border-white/10 p-4">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Volver"
              className="w-9 h-9 rounded-xl bg-white/6 hover:bg-white/12 flex items-center justify-center tiktok-keep-white transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="text-base font-bold tracking-tight tiktok-keep-white whitespace-nowrap">
              JD <span className="jd-keep-sky">Feed</span>
            </span>
          </div>

          <nav aria-label="Secciones del feed" className="space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full h-11 px-3 rounded-xl border flex items-center gap-3 text-sm font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#93c5fd]/12 border-[#93c5fd]/30 jd-keep-sky'
                      : 'border-transparent tiktok-keep-white hover:bg-white/6'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setPublishOpen(true)}
            className="w-full h-11 px-3.5 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/55 active:scale-[0.99] tiktok-keep-white text-sm font-semibold flex items-center justify-center gap-2.5 whitespace-nowrap transition"
          >
            <span className="w-6 h-6 rounded-lg bg-[#93c5fd] jd-keep-ink flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4 stroke-[2.6]" />
            </span>
            Publicar obra
          </button>
        </div>

        {/* Account footer */}
        <div className="pt-4 border-t border-white/10 space-y-2.5">
          {isVerified && firebaseUser ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openProfile(firebaseUser.uid)}
                className="flex items-center gap-2.5 flex-1 min-w-0 p-1 -m-1 rounded-xl hover:bg-white/6 transition-colors text-left"
              >
                <CreatorAvatar
                  name={myProfile?.displayName || firebaseUser.displayName || 'U'}
                  photo={myProfile?.avatarUrl || firebaseUser.photoURL || ''}
                  sizeClass="w-9 h-9"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold tiktok-keep-white truncate">
                    {myProfile?.displayName || firebaseUser.displayName || 'Usuario'}
                  </p>
                  <p className="text-[11px] tiktok-keep-muted truncate">
                    {myProfile?.username ? `@${myProfile.username}` : 'Cuenta verificada'}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => void signOutFirebase()}
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center tiktok-keep-muted hover:text-white transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignIn()}
              className="w-full h-10 px-3 rounded-xl bg-[#93c5fd]/14 hover:bg-[#93c5fd]/22 border border-[#93c5fd]/35 tiktok-keep-white text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap transition-colors disabled:opacity-60"
            >
              <LogIn className="w-4 h-4 jd-keep-sky" />
              {authBusy ? 'Conectando...' : 'Iniciar sesión'}
            </button>
          )}
        </div>
      </aside>

      {/* MOBILE FLOATING TOP BAR (48px) */}
      <header
        className={`lg:hidden fixed top-0 inset-x-0 z-30 h-12 px-2 flex items-center justify-between ${
          isProfileWallVisible
            ? 'bg-[#09090c]/90 backdrop-blur-md border-b border-white/8 pointer-events-auto'
            : 'pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            if (customFeedList && viewMode === 'feed') {
              setCustomFeedList(null);
              setViewMode('grid');
            } else if (isProfileWallVisible && !isViewingOwnProfile) {
              handleBackFromProfile();
            } else {
              onClose();
            }
          }}
          aria-label="Volver"
          className="pointer-events-auto w-10 h-10 rounded-full flex items-center justify-center tiktok-keep-white active:scale-90 transition-transform shrink-0"
        >
          <ArrowLeft className="w-5 h-5 drop-shadow" />
        </button>

        {isProfileWallVisible ? (
          <span className="text-sm font-bold tiktok-keep-white truncate px-2">
            {activeProfileData?.username
              ? `@${activeProfileData.username}`
              : activeProfileData?.displayName || 'Perfil'}
          </span>
        ) : customFeedList && viewMode === 'feed' ? (
          <button
            type="button"
            onClick={() => {
              setCustomFeedList(null);
              setViewMode('grid');
            }}
            className="pointer-events-auto px-3 h-8 rounded-xl bg-black/55 border border-white/15 backdrop-blur-md text-xs font-semibold tiktok-keep-white truncate max-w-[60vw]"
          >
            Volver a {customFeedList.label}
          </button>
        ) : (
          <div className="pointer-events-auto flex items-center gap-3 overflow-x-auto tiktok-snap-scroller px-1 max-w-[calc(100%-88px)]">
            {(
              [
                { id: 'for-you', label: 'Para ti' },
                { id: 'following', label: 'Siguiendo' },
                { id: 'animations', label: 'Animaciones' },
                { id: 'drawings', label: 'Dibujos' },
              ] as const
            ).map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTab(t.id)}
                  className={`relative py-1 text-[13px] font-semibold whitespace-nowrap drop-shadow transition-opacity shrink-0 ${
                    active ? 'tiktok-keep-white opacity-100' : 'tiktok-keep-white opacity-65'
                  }`}
                >
                  {t.label}
                  {active && (
                    <span className="absolute left-1/2 -translate-x-1/2 -bottom-0.5 w-6 h-[2.5px] rounded-full bg-gradient-to-r from-[#93c5fd] to-[#f0489e]" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          disabled={loadingFeed}
          onClick={() => void loadFeedData()}
          aria-label="Actualizar feed"
          className="pointer-events-auto w-10 h-10 rounded-full flex items-center justify-center tiktok-keep-white active:scale-90 transition-transform disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 drop-shadow ${loadingFeed ? 'animate-spin' : ''}`} />
        </button>
      </header>

      {/* CENTER STAGE */}
      <main className="relative flex-1 min-w-0 h-full bg-black overflow-hidden">
        {/* Desktop back-to-profile button when viewing a post opened from a profile wall */}
        {customFeedList && viewMode === 'feed' && (
          <div className="hidden lg:flex absolute top-4 left-5 z-20">
            <button
              type="button"
              onClick={() => {
                setCustomFeedList(null);
                setViewMode('grid');
              }}
              className="h-9 px-3.5 rounded-xl bg-[#14141a]/90 hover:bg-[#1e1e26] border border-white/12 hover:border-[#93c5fd]/45 backdrop-blur-md tiktok-keep-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 jd-keep-sky" />
              Volver a {customFeedList.label}
            </button>
          </div>
        )}

        {/* Desktop subtle top-right controls */}
        <div className="hidden lg:flex absolute top-4 right-5 z-20 items-center gap-2">
          {showGridToggle && (
            <div className="flex items-center p-0.5 rounded-xl bg-[#14141a] border border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`h-8 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  viewMode === 'grid' ? 'bg-[#93c5fd] jd-keep-ink' : 'tiktok-keep-muted hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Cuadrícula
              </button>
              <button
                type="button"
                onClick={() => setViewMode('feed')}
                className={`h-8 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  viewMode === 'feed' ? 'bg-[#93c5fd] jd-keep-ink' : 'tiktok-keep-muted hover:text-white'
                }`}
              >
                <Rows3 className="w-3.5 h-3.5" />
                Feed
              </button>
            </div>
          )}
          <button
            type="button"
            disabled={loadingFeed}
            onClick={() => void loadFeedData()}
            aria-label="Actualizar feed"
            title="Actualizar feed"
            className="w-9 h-9 rounded-xl bg-[#14141a] hover:bg-[#1e1e26] border border-white/10 hover:border-[#93c5fd]/40 flex items-center justify-center tiktok-keep-white transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loadingFeed ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Desktop Up/Down navigation chevrons (far right, clear of action rail) */}
        {viewMode === 'feed' && visiblePosts.length > 1 && !isPrivateTabLocked && (
          <div className="hidden lg:flex absolute right-5 top-1/2 -translate-y-1/2 z-20 flex-col gap-2.5">
            <button
              type="button"
              disabled={safeActiveIndex <= 0}
              onClick={() => scrollToIndex(safeActiveIndex - 1)}
              aria-label="Publicación anterior"
              className="w-11 h-11 rounded-2xl bg-[#18181f] hover:bg-[#24242e] border border-white/10 hover:border-[#93c5fd]/45 flex items-center justify-center jd-keep-sky transition-colors disabled:opacity-30"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <button
              type="button"
              disabled={safeActiveIndex >= visiblePosts.length - 1}
              onClick={() => scrollToIndex(safeActiveIndex + 1)}
              aria-label="Siguiente publicación"
              className="w-11 h-11 rounded-2xl bg-[#18181f] hover:bg-[#24242e] border border-white/10 hover:border-[#93c5fd]/45 flex items-center justify-center jd-keep-sky transition-colors disabled:opacity-30"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Loading state */}
        {loadingFeed && posts.length === 0 && !isPrivateTabLocked ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 px-6">
            <span className="w-8 h-8 rounded-full border-2 border-[#93c5fd]/25 border-t-[#f0489e] animate-spin" />
            <p className="text-sm tiktok-keep-muted">Cargando feed...</p>
          </div>
        ) : isProfileWallVisible ? (
          <UserProfileView
            key={resolvedProfileUid || 'self'}
            profile={activeProfileData}
            fallbackAuthor={activeProfileFallback}
            loadingProfile={loadingViewedProfile || (loadingFeed && !activeProfileData)}
            isOwnProfile={isViewingOwnProfile}
            canGoBack={!isViewingOwnProfile}
            onBack={handleBackFromProfile}
            posts={isViewingOwnProfile ? myPosts : viewedProfilePosts}
            savedPosts={resolvedSavedPosts}
            likedPosts={resolvedLikedPosts}
            isFollowing={Boolean(resolvedProfileUid && followingIds.has(resolvedProfileUid))}
            followBusy={Boolean(resolvedProfileUid && followBusyUid === resolvedProfileUid)}
            onToggleFollow={() => {
              if (resolvedProfileUid) void handleToggleFollow(resolvedProfileUid);
            }}
            onEditProfile={() => setEditProfileOpen(true)}
            onShareProfile={() => void handleShareProfile(activeProfileData?.username || activeProfileFallback?.username || '')}
            onPublish={() => setPublishOpen(true)}
            onSignOut={isViewingOwnProfile ? () => void signOutFirebase() : undefined}
            onOpenFollows={(tab) => {
              if (!resolvedProfileUid) return;
              const label = activeProfileData?.username
                ? `@${activeProfileData.username}`
                : activeProfileData?.displayName || activeProfileFallback?.displayName || 'Perfil';
              setFollowsModal({
                uid: resolvedProfileUid,
                label,
                tab,
                followersCount: activeProfileData?.followersCount ?? 0,
                followingCount: activeProfileData?.followingCount ?? 0,
              });
            }}
            onOpenPostInFeed={(list, index, label) => {
              slideRefs.current.clear();
              setCustomFeedList({ posts: list, label });
              pendingScrollIndexRef.current = index;
              setActiveIndex(index);
              setViewMode('feed');
            }}
          />
        ) : isPrivateTabLocked ? (
          <div className="w-full h-full flex items-center justify-center px-6">
            <div className="max-w-sm w-full text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#93c5fd]/10 border border-[#93c5fd]/25 flex items-center justify-center mx-auto jd-keep-sky">
                {activeTab === 'saved' ? (
                  <Bookmark className="w-6 h-6" />
                ) : activeTab === 'following' ? (
                  <Users className="w-6 h-6" />
                ) : (
                  <User className="w-6 h-6" />
                )}
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-bold tiktok-keep-white">
                  {activeTab === 'saved'
                    ? 'Tus obras guardadas'
                    : activeTab === 'following'
                      ? 'Creadores que sigues'
                      : 'Tu perfil en JD Feed'}
                </h2>
                <p className="text-sm tiktok-keep-muted leading-relaxed">
                  {activeTab === 'saved'
                    ? 'Inicia sesión con Google para guardar animaciones y dibujos y verlos desde cualquier dispositivo.'
                    : activeTab === 'following'
                      ? 'Inicia sesión con Google para seguir a otros artistas y ver sus nuevas publicaciones aquí.'
                      : 'Inicia sesión con Google para personalizar tu foto, elegir tu @usuario y mostrar tus obras.'}
                </p>
              </div>
              {unauthorizedDomain && (
                <div className="text-left">
                  <UnauthorizedDomainNotice
                    domain={unauthorizedDomain}
                    onDismiss={() => setUnauthorizedDomain(null)}
                  />
                </div>
              )}
              {authError && <p className="text-xs text-red-400">{authError}</p>}
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleGoogleSignIn()}
                className="inline-flex items-center justify-center gap-2 px-6 h-11 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/55 tiktok-keep-white text-sm font-semibold transition disabled:opacity-60"
              >
                <LogIn className="w-4 h-4 jd-keep-sky" />
                {authBusy ? 'Conectando...' : 'Continuar con Google'}
              </button>
            </div>
          </div>
        ) : feedError && visiblePosts.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center px-6">
            <div className="max-w-md w-full bg-[#111116] border border-white/12 rounded-2xl p-6 text-center space-y-4">
              <p className="text-sm tiktok-keep-white leading-relaxed">{feedError.message}</p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void loadFeedData()}
                  className="px-4 h-10 rounded-xl bg-[#93c5fd] hover:bg-[#bfdbfe] jd-keep-ink text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reintentar
                </button>
                {feedError.url && (
                  <a
                    href={feedError.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 h-10 rounded-xl bg-[#c92a7e]/20 hover:bg-[#c92a7e]/30 border border-[#f0489e]/45 tiktok-keep-white text-xs font-semibold inline-flex items-center transition-colors"
                  >
                    Abrir Firebase Console
                  </a>
                )}
              </div>
            </div>
          </div>
        ) : visiblePosts.length === 0 ? (
          <div className="w-full h-full flex items-center justify-center px-6">
            <div className="max-w-sm text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#93c5fd]/10 border border-[#93c5fd]/25 flex items-center justify-center mx-auto jd-keep-sky">
                {activeTab === 'drawings' ? (
                  <Palette className="w-6 h-6" />
                ) : activeTab === 'saved' ? (
                  <Bookmark className="w-6 h-6" />
                ) : activeTab === 'following' ? (
                  <Users className="w-6 h-6" />
                ) : (
                  <Film className="w-6 h-6" />
                )}
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-bold tiktok-keep-white">
                  {activeTab === 'saved'
                    ? 'Aún no guardas ninguna obra'
                    : activeTab === 'following'
                      ? followingIds.size === 0
                        ? 'Aún no sigues a ningún creador'
                        : 'Sin publicaciones recientes'
                      : 'Todavía no hay publicaciones'}
                </h2>
                <p className="text-sm tiktok-keep-muted leading-relaxed">
                  {activeTab === 'saved'
                    ? 'Toca el ícono de marcador en cualquier animación o dibujo para guardarlo aquí.'
                    : activeTab === 'following'
                      ? followingIds.size === 0
                        ? 'Explora Para ti y toca el botón + en la foto de un creador para seguirlo.'
                        : 'Cuando las cuentas que sigues suban una animación o dibujo aparecerá aquí.'
                      : 'Sé la primera persona en compartir una animación o un dibujo con la comunidad.'}
                </p>
              </div>
              {activeTab === 'saved' || activeTab === 'following' ? (
                <button
                  type="button"
                  onClick={() => handleSelectTab('for-you')}
                  className="px-5 h-11 rounded-xl bg-[#93c5fd] hover:bg-[#bfdbfe] jd-keep-ink text-sm font-semibold transition-colors"
                >
                  Explorar Para ti
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPublishOpen(true)}
                  className="px-4 h-11 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/55 tiktok-keep-white text-sm font-semibold transition-colors inline-flex items-center gap-2.5"
                >
                  <span className="w-6 h-6 rounded-lg bg-[#93c5fd] jd-keep-ink flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4 stroke-[2.6]" />
                  </span>
                  Publicar obra
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'grid' && activeTab === 'saved' ? (
          /* SAVED 3-COLUMN GRID */
          <div className="w-full h-full overflow-y-auto pt-16 pb-20 lg:pt-6 lg:pb-8 px-3 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold tiktok-keep-white tracking-tight">Guardados</h1>
                  <p className="text-xs tiktok-keep-muted tabular-nums mt-0.5">
                    {visiblePosts.length}{' '}
                    {visiblePosts.length === 1 ? 'publicación' : 'publicaciones'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    pendingScrollIndexRef.current = 0;
                    setViewMode('feed');
                  }}
                  className="lg:hidden px-3 h-9 rounded-xl bg-[#93c5fd]/15 border border-[#93c5fd]/35 jd-keep-sky text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Rows3 className="w-3.5 h-3.5" />
                  Ver en feed
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 sm:gap-2.5">
                {visiblePosts.map((post, idx) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => {
                      pendingScrollIndexRef.current = idx;
                      setActiveIndex(idx);
                      setViewMode('feed');
                    }}
                    className="group relative aspect-[3/4] rounded-lg sm:rounded-xl overflow-hidden bg-[#121218] border border-white/8 hover:border-[#93c5fd]/50 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd]"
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
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/15" />
                    <span className="absolute top-2 right-2 w-6 h-6 rounded-lg bg-black/45 backdrop-blur-sm border border-white/10 flex items-center justify-center">
                      {post.type === 'drawing' ? (
                        <Palette className="w-3.5 h-3.5 jd-keep-sky" />
                      ) : (
                        <Film className="w-3.5 h-3.5 jd-keep-sky" />
                      )}
                    </span>
                    <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold tiktok-keep-white tabular-nums drop-shadow">
                        <Eye className="w-3.5 h-3.5 jd-keep-sky" />
                        {formatCompactCount(post.viewsCount)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* VERTICAL SNAP-SCROLL TIKTOK FEED */
          <div
            ref={scrollerRef}
            className="w-full h-full overflow-y-scroll snap-y snap-mandatory tiktok-snap-scroller"
          >
            {visiblePosts.map((post, idx) => {
              const isActive = idx === safeActiveIndex;
              const shouldPreload = Math.abs(idx - safeActiveIndex) <= 1;
              const isDescExpanded = expandedDescId === post.id;

              return (
                <section
                  key={post.id}
                  data-slide-index={idx}
                  ref={(el) => {
                    if (el) slideRefs.current.set(idx, el as HTMLDivElement);
                    else slideRefs.current.delete(idx);
                  }}
                  className="relative w-full h-[100dvh] snap-start snap-always flex items-center justify-center lg:px-16 lg:py-4"
                >
                  <div className="relative w-full h-full lg:w-auto lg:h-auto flex items-end justify-center lg:gap-4">
                    {/* Artwork Frame */}
                    <div className={`relative w-full h-full overflow-hidden ${getDesktopStageClass(post)}`}>
                      <FeedArtworkStage
                        post={post}
                        isActive={isActive}
                        shouldPreload={shouldPreload}
                        isPaused={isActive ? isPaused : true}
                        isMuted={isMuted}
                        onTogglePause={() => setIsPaused((p) => !p)}
                        onDoubleTapLike={() => void handleToggleLike(post, true)}
                        onHasAudioChange={handleHasAudioChange}
                      />

                      {/* Mobile right-side overlay action rail */}
                      {renderActionRail(post, 'overlay')}

                      {/* Bottom-left caption overlay (full info on mobile/md, concise on xl) */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute left-4 right-20 lg:right-5 bottom-[72px] lg:bottom-5 z-10 space-y-1 pointer-events-auto"
                      >
                        {(() => {
                          const author = resolveAuthorPresentation(post, profilesByUid);
                          return (
                            <button
                              type="button"
                              onClick={() => openPostAuthorProfile(post)}
                              className="inline-flex items-center gap-1.5 max-w-full text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] rounded"
                            >
                              <span className="text-sm font-bold tiktok-keep-white drop-shadow truncate">
                                {author.displayName}
                              </span>
                              <span className="text-xs font-medium jd-keep-sky drop-shadow truncate opacity-90">
                                {author.handleLabel}
                              </span>
                            </button>
                          );
                        })()}
                        <h2 className="text-base font-semibold tiktok-keep-white drop-shadow leading-snug line-clamp-1">
                          {post.title}
                        </h2>
                        {post.description && (
                          <p
                            onClick={() =>
                              setExpandedDescId((prev) => (prev === post.id ? null : post.id))
                            }
                            className={`text-xs text-neutral-100 drop-shadow leading-relaxed cursor-pointer ${
                              isDescExpanded ? '' : 'line-clamp-2'
                            }`}
                          >
                            {post.description}
                          </p>
                        )}
                        <div className="pt-0.5 xl:hidden">{renderMetadataLine(post)}</div>
                      </div>
                    </div>

                    {/* Desktop beside-stage action rail */}
                    {renderActionRail(post, 'beside')}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      {/* DESKTOP RIGHT CONTEXTUAL PANEL (xl+) */}
      {showRightPanel && (
        <aside className="hidden xl:flex w-[320px] shrink-0 flex-col bg-[#08080b] border-l border-white/10 overflow-hidden">
          {currentPost && !isPrivateTabLocked ? (
            <>
              <div className="p-5 border-b border-white/10 space-y-3">
                {(() => {
                  const author = resolveAuthorPresentation(currentPost, profilesByUid);
                  const canFollow = Boolean(currentPost.creatorUid && currentPost.creatorUid !== uid);
                  const isFollowing = Boolean(
                    currentPost.creatorUid && followingIds.has(currentPost.creatorUid)
                  );
                  const busy = Boolean(
                    currentPost.creatorUid && followBusyUid === currentPost.creatorUid
                  );
                  return (
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => openPostAuthorProfile(currentPost)}
                        className="flex items-center gap-3 flex-1 min-w-0 text-left hover:opacity-90 transition-opacity"
                      >
                        <CreatorAvatar
                          name={author.displayName}
                          photo={author.avatarUrl}
                          sizeClass="w-10 h-10"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold tiktok-keep-white truncate">
                            {author.displayName}
                          </p>
                          <p className="text-xs jd-keep-sky truncate">{author.handleLabel}</p>
                        </div>
                      </button>
                      {canFollow && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleToggleFollow(currentPost.creatorUid)}
                          className={`group h-8 px-3 rounded-xl text-xs font-semibold whitespace-nowrap transition shrink-0 disabled:opacity-55 ${
                            isFollowing
                              ? 'bg-[#1a1a22] hover:bg-[#251822] border border-[#93c5fd]/45 hover:border-[#f0489e]/55 tiktok-keep-white'
                              : 'bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/55 tiktok-keep-white'
                          }`}
                        >
                          {busy ? (
                            <span className="inline-block w-3 h-3 rounded-full border-2 border-[#93c5fd]/40 border-t-white animate-spin align-middle" />
                          ) : isFollowing ? (
                            <>
                              <span className="group-hover:hidden">Siguiendo</span>
                              <span className="hidden group-hover:inline jd-keep-magenta">
                                Dejar de seguir
                              </span>
                            </>
                          ) : (
                            'Seguir'
                          )}
                        </button>
                      )}
                    </div>
                  );
                })()}
                <div className="space-y-1">
                  <h2 className="text-base font-semibold tiktok-keep-white leading-snug">
                    {currentPost.title}
                  </h2>
                  {currentPost.description && (
                    <p className="text-xs text-neutral-300 leading-relaxed whitespace-pre-line break-words">
                      {currentPost.description}
                    </p>
                  )}
                </div>
                {renderMetadataLine(currentPost, true)}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs tiktok-keep-muted tabular-nums">
                  <span>
                    <strong className="tiktok-keep-white font-semibold">
                      {formatCompactCount(currentPost.viewsCount)}
                    </strong>{' '}
                    vistas
                  </span>
                  <span>
                    <strong className="tiktok-keep-white font-semibold">
                      {formatCompactCount(currentPost.likesCount)}
                    </strong>{' '}
                    me gusta
                  </span>
                  <span>
                    <strong className="tiktok-keep-white font-semibold">
                      {formatCompactCount(currentPost.savesCount)}
                    </strong>{' '}
                    guardados
                  </span>
                </div>
              </div>

              {/* Up-next queue */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                <h3 className="text-xs font-semibold tiktok-keep-muted px-1 pb-1">
                  En esta lista ({visiblePosts.length})
                </h3>
                {visiblePosts.map((item, idx) => {
                  const selected = idx === safeActiveIndex && viewMode === 'feed';
                  const itemAuthor = resolveAuthorPresentation(item, profilesByUid);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (viewMode !== 'feed') {
                          pendingScrollIndexRef.current = idx;
                          setViewMode('feed');
                        } else {
                          scrollToIndex(idx);
                        }
                      }}
                      className={`w-full flex items-center gap-3 p-2 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'bg-[#93c5fd]/10 border-[#93c5fd]/30'
                          : 'border-transparent hover:bg-white/5'
                      }`}
                    >
                      <div className="w-12 h-16 rounded-lg overflow-hidden bg-[#14141a] shrink-0 flex items-center justify-center relative">
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : item.type === 'drawing' ? (
                          <Palette className="w-4 h-4 tiktok-keep-muted" />
                        ) : (
                          <Film className="w-4 h-4 tiktok-keep-muted" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-xs font-semibold tiktok-keep-white truncate">{item.title}</p>
                        <p className="text-[11px] tiktok-keep-muted truncate">{itemAuthor.handleLabel}</p>
                        <p className="text-[11px] tiktok-keep-muted tabular-nums inline-flex items-center gap-1">
                          <Eye className="w-3 h-3 jd-keep-sky" />
                          {formatCompactCount(item.viewsCount)} ·{' '}
                          {item.type === 'drawing' ? 'Dibujo' : 'Animación'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6 text-center">
              <p className="text-xs tiktok-keep-muted leading-relaxed">
                Explora animaciones y dibujos creados por la comunidad de JD Studio.
              </p>
            </div>
          )}
        </aside>
      )}

      {/* MOBILE BOTTOM DOCK (56px) */}
      <nav
        aria-label="Navegación principal del feed"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-black/95 border-t border-white/10 grid grid-cols-5 items-center pb-safe"
      >
        <button
          type="button"
          onClick={onClose}
          className="h-full flex flex-col items-center justify-center gap-0.5 tiktok-keep-muted active:scale-95"
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-medium">Inicio</span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectTab('for-you')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-colors ${
            activeTab === 'for-you' ||
            activeTab === 'following' ||
            activeTab === 'animations' ||
            activeTab === 'drawings'
              ? 'jd-keep-sky'
              : 'tiktok-keep-muted'
          }`}
        >
          <Play
            className={`w-5 h-5 ${
              activeTab === 'for-you' ||
              activeTab === 'following' ||
              activeTab === 'animations' ||
              activeTab === 'drawings'
                ? 'fill-[#93c5fd]'
                : ''
            }`}
          />
          <span className="text-[10px] font-medium">Feed</span>
        </button>

        <button
          type="button"
          onClick={() => setPublishOpen(true)}
          aria-label="Publicar obra"
          className="h-full flex items-center justify-center active:scale-95"
        >
          <span className="w-11 h-9 rounded-2xl tiktok-keep-white flex items-center justify-center jd-create-mark">
            <Plus className="w-5 h-5 stroke-[2.6]" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectTab('saved')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-colors ${
            activeTab === 'saved' ? 'jd-keep-sky' : 'tiktok-keep-muted'
          }`}
        >
          <Bookmark className={`w-5 h-5 ${activeTab === 'saved' ? 'fill-[#93c5fd]' : ''}`} />
          <span className="text-[10px] font-medium">Guardados</span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectTab('profile')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-colors ${
            activeTab === 'profile' ? 'jd-keep-sky' : 'tiktok-keep-muted'
          }`}
        >
          {isVerified && (myProfile?.avatarUrl || firebaseUser?.photoURL) ? (
            <CreatorAvatar
              name={myProfile?.displayName || firebaseUser?.displayName || 'U'}
              photo={myProfile?.avatarUrl || firebaseUser?.photoURL || ''}
              sizeClass="w-5 h-5"
              textClass="text-[9px]"
              ringClass={activeTab === 'profile' ? 'border-[#93c5fd]' : 'border-white/30'}
            />
          ) : (
            <User className="w-5 h-5" />
          )}
          <span className="text-[10px] font-medium">Perfil</span>
        </button>
      </nav>

      {/* TOAST */}
      {toastMsg && (
        <div
          role="status"
          className="fixed top-14 lg:top-6 left-1/2 z-[100] px-4 py-2 rounded-xl bg-[#18181f]/95 border border-white/15 tiktok-keep-white text-xs font-medium shadow-xl backdrop-blur-md tiktok-toast-in whitespace-nowrap"
        >
          {toastMsg}
        </div>
      )}

      {/* INLINE SIGN-IN PROMPT (triggered only on user action) */}
      {authPromptOpen && (
        <div
          onClick={() => setAuthPromptOpen(false)}
          className="fixed inset-0 z-[92] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-[#121217] border-t sm:border border-white/12 rounded-t-3xl sm:rounded-2xl p-6 space-y-4 tiktok-sheet-up"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-base font-bold tiktok-keep-white">Inicia sesión con Google</h3>
                <p className="text-xs tiktok-keep-muted leading-relaxed">
                  Necesitas una cuenta registrada para dar me gusta, guardar obras, seguir creadores o publicar en JD Feed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthPromptOpen(false)}
                aria-label="Cerrar"
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center tiktok-keep-muted shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {unauthorizedDomain && (
              <UnauthorizedDomainNotice
                domain={unauthorizedDomain}
                onDismiss={() => setUnauthorizedDomain(null)}
              />
            )}
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignIn()}
              className="w-full h-11 rounded-xl bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/55 tiktok-keep-white text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              <LogIn className="w-4 h-4 jd-keep-sky" />
              {authBusy ? 'Conectando...' : 'Continuar con Google'}
            </button>
          </div>
        </div>
      )}

      {/* INLINE DELETE CONFIRMATION */}
      {confirmDeletePost && (
        <div
          onClick={() => {
            if (!deletingId) setConfirmDeletePost(null);
          }}
          className="fixed inset-0 z-[92] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#121217] border border-white/12 rounded-2xl p-5 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="text-base font-bold tiktok-keep-white">¿Eliminar publicación?</h3>
              <p className="text-xs tiktok-keep-muted leading-relaxed">
                «{confirmDeletePost.title}» se quitará del feed de la comunidad. Tu copia local en el estudio no se verá afectada.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => setConfirmDeletePost(null)}
                className="flex-1 h-10 rounded-xl bg-white/8 hover:bg-white/12 tiktok-keep-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => void handleConfirmDelete()}
                className="flex-1 h-10 rounded-xl bg-red-600 hover:bg-red-500 tiktok-keep-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {deletingId ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PUBLISH MODAL */}
      <PublishToTikTokModal
        isOpen={publishOpen}
        onClose={() => setPublishOpen(false)}
        currentProject={currentProject}
        savedProjects={savedProjects}
        userProfile={myProfile}
        onSuccess={handlePublishSuccess}
      />

      {/* EDIT PROFILE MODAL */}
      {isVerified && firebaseUser && (
        <EditProfileModal
          isOpen={editProfileOpen}
          onClose={() => setEditProfileOpen(false)}
          user={{
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
            emailVerified: firebaseUser.emailVerified,
          }}
          profile={myProfile}
          onSaved={handleProfileSaved}
        />
      )}

      {/* FOLLOWERS / FOLLOWING MODAL */}
      {followsModal && (
        <ProfileFollowsModal
          isOpen={Boolean(followsModal)}
          onClose={() => setFollowsModal(null)}
          targetUid={followsModal.uid}
          targetLabel={followsModal.label}
          initialTab={followsModal.tab}
          followersCount={followsModal.followersCount}
          followingCount={followsModal.followingCount}
          currentUid={uid}
          followingIds={followingIds}
          followBusyUid={followBusyUid}
          onToggleFollow={(target) => void handleToggleFollow(target)}
          onSelectProfile={(target) => openProfile(target)}
        />
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
