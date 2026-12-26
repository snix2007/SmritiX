export function SmritiSplash({ label }: { label: string }) {
  return (
    <div className="min-h-screen bg-[#F7FAF8] dark:bg-[#0B1114] flex flex-col items-center justify-center px-4">
      <div className="flex flex-col items-center gap-4 animate-fade-up">
        <img
          src="/logo.png"
          alt="SmritiX"
          className="w-16 h-16 rounded-[18px] object-contain drop-shadow-lg"
        />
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
