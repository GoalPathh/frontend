import type { ReactNode } from "react";

interface StatCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  accentClass: string;
}

export function StatCard({ title, value, icon, accentClass }: StatCardProps) {
  return (
    <div className="min-h-[104px] rounded-xl border border-border bg-surface p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold leading-4 text-foreground/80 sm:text-xs">{title}</p>
        <span
          aria-hidden="true"
          className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg ${accentClass}`}
        >
          {icon}
        </span>
      </div>
      <p className="break-words text-2xl font-bold leading-tight text-foreground sm:text-3xl">{value}</p>
    </div>
  );
}
