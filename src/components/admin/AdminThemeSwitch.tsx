import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useAdminTheme } from '../../context/AdminThemeContext';

/**
 * Clean two-state Light / Dark toggle (no "System" option).
 */
export const AdminThemeSwitch: React.FC = () => {
  const { theme, toggleTheme } = useAdminTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="h-9 px-3 rounded-full border border-[#F3D5E8] dark:border-slate-700 bg-[#FFF5FA] dark:bg-slate-800 hover:bg-[#FEEDF7] dark:hover:bg-slate-700 text-[#160E4B] dark:text-slate-100 transition-colors inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
    >
      {isDark ? (
        <>
          <Sun className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">Light</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-[#3C187B]" />
          <span className="hidden sm:inline">Dark</span>
        </>
      )}
    </button>
  );
};
