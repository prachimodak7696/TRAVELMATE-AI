import React from "react";
import { Sparkles, HelpCircle } from "lucide-react";

interface Props {
  reason: string;
  category?: string;
  className?: string;
}

export const ExplainableCard: React.FC<Props> = ({ reason, category, className = "" }) => {
  if (!reason) return null;

  return (
    <div className={`p-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/70 border border-teal-200/80 dark:border-teal-700/60 text-xs flex items-start gap-2 ${className}`}>
      <div className="w-5 h-5 rounded-md bg-teal-600 dark:bg-teal-500 text-white flex items-center justify-center shrink-0 mt-0.5">
        <Sparkles className="w-3 h-3" />
      </div>
      <div>
        <div className="font-bold text-teal-900 dark:text-teal-300 text-[11px] uppercase tracking-wide flex items-center gap-1">
          <span>Why AI Selected This</span>
          {category && <span className="text-teal-600 dark:text-teal-400 font-normal">({category})</span>}
        </div>
        <p className="text-teal-950/80 dark:text-teal-200/90 text-[11px] leading-relaxed mt-0.5 font-medium">
          {reason}
        </p>
      </div>
    </div>
  );
};
