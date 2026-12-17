import React, { useEffect, useState } from 'react';

interface CreatorAvatarProps {
  name: string;
  photo: string;
  sizeClass?: string;
  textClass?: string;
  ringClass?: string;
  className?: string;
}

export const CreatorAvatar: React.FC<CreatorAvatarProps> = ({
  name,
  photo,
  sizeClass = 'w-11 h-11',
  textClass = 'text-sm',
  ringClass = 'border-[#93c5fd]/70',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photo]);

  const initial = (name.trim()[0] || 'J').toUpperCase();

  return (
    <div
      className={`${sizeClass} rounded-full overflow-hidden border ${ringClass} bg-[#1e1e26] shrink-0 flex items-center justify-center select-none ${className}`}
    >
      {photo && !failed ? (
        <img
          src={photo}
          alt={name || 'Foto de perfil'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className={`${textClass} font-bold tiktok-keep-white`}>{initial}</span>
      )}
    </div>
  );
};
