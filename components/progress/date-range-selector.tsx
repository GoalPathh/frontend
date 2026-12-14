import type { DateRange } from "@/lib/types";

interface DateRangeSelectorProps {
  selectedRange: DateRange;
  onChange: (value: DateRange) => void;
}

const OPTIONS: { label: string; shortLabel: string; value: DateRange }[] = [
  { label: "Last 7 Days", shortLabel: "7D", value: "last-7-days" },
  { label: "Last 30 Days", shortLabel: "30D", value: "last-30-days" },
  { label: "Last 3 Months", shortLabel: "3M", value: "last-3-months" },
  { label: "Last 6 Months", shortLabel: "6M", value: "last-6-months" },
  { label: "Last Year", shortLabel: "1Y", value: "last-year" },
];

export function DateRangeSelector({ selectedRange, onChange }: DateRangeSelectorProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
      <span id="progress-date-range-label" className="text-sm font-semibold text-foreground">
        Date range
      </span>
      <div
        role="group"
        aria-labelledby="progress-date-range-label"
        className="grid grid-cols-5 gap-1.5"
      >
        {OPTIONS.map((option) => {
          const isActive = selectedRange === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-label={option.label}
              title={option.label}
              aria-pressed={isActive}
              className={`min-h-11 min-w-11 cursor-pointer rounded-lg border px-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                isActive
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-surface text-foreground hover:border-primary hover:bg-primary/5 active:bg-muted"
              }`}
            >
              {option.shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
