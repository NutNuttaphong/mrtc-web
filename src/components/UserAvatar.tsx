import React, { useEffect, useState } from 'react';
import { User } from 'lucide-react';

interface UserAvatarProps {
  avatarUrl?: string | null;
  fullName?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', { box: string; icon: string }> = {
  sm: { box: 'h-9 w-9', icon: 'w-4 h-4' },
  md: { box: 'h-11 w-11', icon: 'w-5 h-5' },
  lg: { box: 'h-20 w-20', icon: 'w-9 h-9' },
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  avatarUrl,
  fullName = 'ผู้ใช้งาน',
  size = 'sm',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const { box, icon } = SIZE_CLASSES[size];

  return (
    <span
      className={`inline-flex ${box} shrink-0 items-center justify-center rounded-full overflow-hidden bg-gradient-to-br from-[#214B9E] to-[#131D42] text-white ring-2 ring-[#214B9E]/25 dark:ring-[#66A3F0]/35 shadow-sm select-none ${className}`}
    >
      {avatarUrl && !imgFailed ? (
        <img
          src={avatarUrl}
          alt={fullName}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <User className={icon} aria-hidden="true" />
      )}
    </span>
  );
};
