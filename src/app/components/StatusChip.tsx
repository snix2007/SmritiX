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
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#A7F3D0] dark:border-[#065F46] bg-[#ECFDF5] dark:bg-[#063729] text-xs font-semibold text-[#047857] dark:text-[#6EE7B7] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#047857] dark:text-[#6EE7B7] shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === "improving") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#BAE6FD] dark:border-[#075985] bg-[#F0F9FF] dark:bg-[#0C2D48] text-xs font-semibold text-[#0369A1] dark:text-[#7DD3FC] whitespace-nowrap">
        <TrendingUp className="w-3.5 h-3.5 text-[#0369A1] dark:text-[#7DD3FC] shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#FECDD3] dark:border-[#881337] bg-[#FFF1F2] dark:bg-[#3B121D] text-xs font-semibold text-[#BE123C] dark:text-[#FDA4AF] whitespace-nowrap">
      <CircleAlert className="w-3.5 h-3.5 text-[#BE123C] dark:text-[#FDA4AF] shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function getSubjectAccent(topicOrKey?: string) {
  if (topicOrKey === "physics" || topicOrKey === "Motion") {
    return {
      ring: "text-[#4338CA] dark:text-[#A5B4FC]",
      borderHover: "hover:border-[#4338CA] dark:hover:border-[#A5B4FC]",
      badge:
        "bg-[#E0E7FF] text-[#3730A3] border-[#C7D2FE] dark:bg-[#312E81] dark:text-[#E0E7FF] dark:border-[#4338CA]",
      bar: "from-[#4338CA] to-[#6366F1]",
      progressFill: "bg-[#4338CA] dark:bg-[#A5B4FC]",
      dot: "bg-[#4338CA] dark:bg-[#A5B4FC]",
    };
  }
  if (topicOrKey === "chemistry" || topicOrKey === "Acids & Reactions") {
    return {
      ring: "text-[#BE123C] dark:text-[#FDA4AF]",
      borderHover: "hover:border-[#BE123C] dark:hover:border-[#FDA4AF]",
      badge:
        "bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3] dark:bg-[#3B121D] dark:text-[#FDA4AF] dark:border-[#881337]",
      bar: "from-[#BE123C] to-[#E11D48]",
      progressFill: "bg-[#BE123C] dark:bg-[#FDA4AF]",
      dot: "bg-[#BE123C] dark:bg-[#FDA4AF]",
    };
  }
  return {
    ring: "text-[#005C55] dark:text-[#5EEAD4]",
    borderHover: "hover:border-[#005C55] dark:hover:border-[#5EEAD4]",
    badge:
      "bg-[#CCFBF1] text-[#0F766E] border-[#99F6E4] dark:bg-[#115E59] dark:text-[#CCFBF1] dark:border-[#0F766E]",
    bar: "from-[#0F766E] to-[#047857]",
    progressFill: "bg-[#005C55] dark:bg-[#5EEAD4]",
    dot: "bg-[#005C55] dark:bg-[#5EEAD4]",
  };
}
