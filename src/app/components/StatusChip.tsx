import { CheckCircle2, CircleAlert, TrendingUp } from "lucide-react";
import { UI_TEXT, type Lang } from "../i18n";

export function StatusChip({
  status,
  lang,
}: {
  status: "open" | "improving" | "mastered";
  lang: Lang;
}) {
  const label = UI_TEXT[lang].status[status];
  if (status === "mastered") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-xs font-bold text-emerald-800 dark:text-emerald-200 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "improving") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/60 text-xs font-bold text-sky-800 dark:text-sky-200 whitespace-nowrap">
        <TrendingUp className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 text-xs font-bold text-rose-800 dark:text-rose-200 whitespace-nowrap">
      <CircleAlert className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
      <span>{label}</span>
    </span>
  );
}

export function getSubjectAccent(topicOrKey?: string) {
  if (topicOrKey === "physics" || topicOrKey === "Motion") {
    return {
      ring: "text-indigo-600 dark:text-indigo-400",
      borderHover: "hover:border-indigo-500 dark:hover:border-indigo-400",
      badge: "bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800",
      bar: "from-indigo-600 to-blue-500",
      dot: "bg-indigo-600 dark:bg-indigo-400",
    };
  }
  if (topicOrKey === "chemistry" || topicOrKey === "Acids & Reactions") {
    return {
      ring: "text-violet-600 dark:text-violet-400",
      borderHover: "hover:border-violet-500 dark:hover:border-violet-400",
      badge: "bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-800",
      bar: "from-violet-600 to-purple-500",
      dot: "bg-violet-600 dark:bg-violet-400",
    };
  }
  return {
    ring: "text-teal-600 dark:text-teal-400",
    borderHover: "hover:border-teal-600 dark:hover:border-teal-400",
    badge: "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800",
    bar: "from-teal-600 to-emerald-500",
    dot: "bg-teal-600 dark:bg-teal-400",
  };
}
