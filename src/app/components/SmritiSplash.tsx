export function SmritiSplash({ label }: { label: string }) {
  return (
    <div className="min-h-screen bg-[#F7FAF8] dark:bg-[#0B1114] flex flex-col items-center justify-center px-4">
      <div className="flex flex-col items-center gap-4 animate-fade-up">
        <div className="w-14 h-14 rounded-[18px] bg-gradient-to-br from-[#0F766E] to-[#047857] shadow-lg shadow-[#0F766E]/20 flex items-center justify-center">
          <svg
            viewBox="0 0 32 32"
            className="w-8 h-8 text-white"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M9 10.5C9 8.567 10.567 7 12.5 7h7C21.433 7 23 8.567 23 10.5c0 1.6-.98 2.95-2.55 3.45l-6.9 2.15C11.98 16.6 11 17.95 11 19.5 11 21.433 12.567 23 14.5 23h5c1.933 0 3.5-1.567 3.5-3.5"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <circle cx="22.5" cy="8.5" r="2" fill="#CCFBF1" />
          </svg>
        </div>
        <div className="text-center">
          <p className="font-display text-2xl font-bold tracking-tight bg-gradient-to-r from-[#005C55] to-[#047857] dark:from-[#5EEAD4] dark:to-[#6EE7B7] bg-clip-text text-transparent">
            SmritiX
          </p>
          <div className="flex items-center justify-center gap-1.5 mt-2.5" aria-hidden="true">
            <span className="w-2 h-2 rounded-full bg-[#0F766E] dark:bg-[#5EEAD4] animate-splash-dot" />
            <span
              className="w-2 h-2 rounded-full bg-[#047857] dark:bg-[#6EE7B7] animate-splash-dot"
              style={{ animationDelay: "150ms" }}
            />
            <span
              className="w-2 h-2 rounded-full bg-[#005C55] dark:bg-[#5EEAD4] animate-splash-dot"
              style={{ animationDelay: "300ms" }}
            />
          </div>
          <p className="text-sm font-medium text-[#334155] dark:text-[#CBD5E1] mt-2">
            {label}
          </p>
        </div>
      </div>
    </div>
  );
}
