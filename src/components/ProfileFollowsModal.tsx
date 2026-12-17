import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Users, X } from 'lucide-react';
import { formatCompactCount, formatCommunityFeedError } from '../utils/communityFeedApi';
import { PublicProfile, fetchFollowProfiles } from '../utils/userProfileApi';
import { CreatorAvatar } from './CreatorAvatar';

interface ProfileFollowsModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetUid: string;
  targetLabel: string;
  initialTab: 'followers' | 'following';
  followersCount: number;
  followingCount: number;
  currentUid: string | null;
  followingIds: Set<string>;
  followBusyUid: string | null;
  onToggleFollow: (uid: string) => void;
  onSelectProfile: (uid: string) => void;
}

export const ProfileFollowsModal: React.FC<ProfileFollowsModalProps> = ({
  isOpen,
  onClose,
  targetUid,
  targetLabel,
  initialTab,
  followersCount,
  followingCount,
  currentUid,
  followingIds,
  followBusyUid,
  onToggleFollow,
  onSelectProfile,
}) => {
  const [tab, setTab] = useState<'followers' | 'following'>(initialTab);
  const [items, setItems] = useState<PublicProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
    }
  }, [isOpen, initialTab, targetUid]);

  const loadList = useCallback(async () => {
    if (!targetUid) {
      setItems([]);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const list = await fetchFollowProfiles(targetUid, tab);
      setItems(list);
    } catch (err) {
      setErrorMsg(formatCommunityFeedError(err).message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [targetUid, tab]);

  useEffect(() => {
    if (!isOpen) return;
    void loadList();
  }, [isOpen, loadList]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm sm:p-4 tiktok-feed-surface"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="follows-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-[#111115] border-t sm:border border-white/12 rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col max-h-[82dvh] tiktok-sheet-up"
      >
        <div className="h-[2px] w-full bg-gradient-to-r from-[#93c5fd] via-[#c92a7e] to-[#93c5fd]/40 shrink-0" />

        <div className="sm:hidden flex justify-center pt-2 pb-0.5">
          <span className="w-10 h-1 rounded-full bg-white/25" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
          <h2 id="follows-modal-title" className="text-sm font-bold tiktok-keep-white truncate pr-3">
            {targetLabel}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-xl hover:bg-white/10 flex items-center justify-center tiktok-keep-muted hover:text-white transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Switchable tabs */}
        <div className="grid grid-cols-2 border-b border-white/10 bg-[#0d0d11]">
          {(
            [
              { id: 'followers', label: 'Seguidores', count: followersCount },
              { id: 'following', label: 'Siguiendo', count: followingCount },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative h-11 text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                  active ? 'tiktok-keep-white' : 'tiktok-keep-muted hover:text-white'
                }`}
              >
                <span>{t.label}</span>
                <span className="tabular-nums opacity-75">{formatCompactCount(t.count)}</span>
                {active && (
                  <span className="absolute inset-x-8 bottom-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#93c5fd] to-[#f0489e]" />
                )}
              </button>
            );
          })}
        </div>

        {/* List body */}
        <div className="flex-1 overflow-y-auto p-3 min-h-[260px]">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2.5">
              <span className="w-6 h-6 rounded-full border-2 border-[#93c5fd]/25 border-t-[#f0489e] animate-spin" />
              <p className="text-xs tiktok-keep-muted">Cargando...</p>
            </div>
          ) : errorMsg ? (
            <div className="py-12 px-4 text-center space-y-3">
              <p className="text-xs tiktok-keep-muted leading-relaxed">{errorMsg}</p>
              <button
                type="button"
                onClick={() => void loadList()}
                className="h-9 px-3.5 rounded-xl bg-[#93c5fd] hover:bg-[#bfdbfe] jd-keep-ink text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reintentar
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-14 px-4 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-[#93c5fd]/10 border border-[#93c5fd]/25 flex items-center justify-center mx-auto jd-keep-sky">
                <Users className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold tiktok-keep-white">
                {tab === 'followers' ? 'Sin seguidores todavía' : 'No sigue a nadie todavía'}
              </p>
              <p className="text-xs tiktok-keep-muted max-w-[240px] mx-auto">
                {tab === 'followers'
                  ? 'Cuando otros creadores sigan esta cuenta aparecerán aquí.'
                  : 'Las cuentas que siga este perfil aparecerán en esta lista.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-1">
              {items.map((person) => {
                const isSelf = currentUid === person.uid;
                const isFollowing = followingIds.has(person.uid);
                const busy = followBusyUid === person.uid;

                return (
                  <li
                    key={person.uid}
                    className="flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-white/5 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectProfile(person.uid);
                      }}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left"
                    >
                      <CreatorAvatar
                        name={person.displayName}
                        photo={person.avatarUrl}
                        sizeClass="w-11 h-11"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold tiktok-keep-white truncate">
                          {person.displayName}
                        </p>
                        <p className="text-xs tiktok-keep-muted truncate">@{person.username}</p>
                      </div>
                    </button>

                    {!isSelf && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onToggleFollow(person.uid)}
                        className={`group h-9 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition shrink-0 disabled:opacity-50 ${
                          isFollowing
                            ? 'bg-[#1a1a22] hover:bg-[#251822] border border-[#93c5fd]/45 hover:border-[#f0489e]/55 tiktok-keep-white'
                            : 'bg-[#c92a7e] hover:bg-[#dc398f] border border-[#93c5fd]/55 tiktok-keep-white'
                        }`}
                      >
                        {busy ? (
                          <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-[#93c5fd]/40 border-t-white animate-spin align-middle" />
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
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
