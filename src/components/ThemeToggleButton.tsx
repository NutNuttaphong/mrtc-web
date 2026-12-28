import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const ThemeToggleButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
      title={theme === 'dark' ? 'โหมดสว่าง (Light Mode)' : 'โหมดมืด (Dark Mode)'}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D4D9E0] dark:border-[#2E3D70] bg-white/90 dark:bg-[#162049]/90 backdrop-blur text-[#131D42] dark:text-[#FBBF24] hover:border-[#0083FF] transition shadow-sm ${className}`}
    >
      {theme === 'dark' ? (
        <Sun className="w-[18px] h-[18px]" />
      ) : (
        <Moon className="w-[18px] h-[18px]" />
      )}
    </button>
  );
};
