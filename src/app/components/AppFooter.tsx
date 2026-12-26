import { UI_TEXT, type Lang } from "../i18n";

interface AppFooterProps {
  lang: Lang;
  withDockOffset?: boolean;
}

export function AppFooter({ lang, withDockOffset = false }: AppFooterProps) {
  const t = UI_TEXT[lang];
  return (
    <footer
      className={`w-full border-t border-[#CBD5E1]/70 dark:border-[#2D3D47]/80 bg-[#FFFFFF]/60 dark:bg-[#11191E]/60 px-4 sm:px-6 py-4 ${
        withDockOffset ? "pb-24 md:pb-5" : "pb-6"
      }`}
    >
      <p className="max-w-6xl mx-auto text-center text-sm font-medium text-[#334155] dark:text-[#CBD5E1]">
        {t.footer.attribution}
      </p>
    </footer>
  );
}
