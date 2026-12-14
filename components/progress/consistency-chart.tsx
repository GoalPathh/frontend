import type { KeyboardEvent } from "react";
import { useRef, useState } from "react";
import type { ConsistencyPoint } from "@/lib/types";

interface ConsistencyChartProps {
  series: ConsistencyPoint[];
}

const chart = {
  width: 360,
  height: 160,
  left: 6,
  right: 6,
  top: 8,
  bottom: 8,
};

const innerHeight = chart.height - chart.top - chart.bottom;
const rates = [100, 75, 50, 25, 0];

interface ChartPoint {
  x: number;
  y: number | null;
  date: string;
  value: number;
  completed: number;
  scheduled: number;
}

function formatDateLabel(value: string, includeWeekday = false) {
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat(
    "en-US",
    includeWeekday
      ? { weekday: "short", month: "short", day: "numeric" }
      : { month: "short", day: "numeric" },
  ).format(parsed);
}

function normalizePoints(series: ConsistencyPoint[]): ChartPoint[] {
  return series.map((point, index) => {
    const scheduled = Number.isFinite(point.habitsScheduled)
      ? Math.max(0, Math.round(point.habitsScheduled))
      : 0;
    const completed = Number.isFinite(point.habitsCompleted)
      ? Math.max(0, Math.round(point.habitsCompleted))
      : 0;
    const value = Number.isFinite(point.completionRate)
      ? Math.min(100, Math.max(0, point.completionRate))
      : 0;

    return {
      x:
        chart.left +
        (index / Math.max(series.length - 1, 1)) *
          (chart.width - chart.left - chart.right),
      y:
        scheduled > 0
          ? chart.top + (1 - value / 100) * innerHeight
          : null,
      date: point.date,
      value,
      completed,
      scheduled,
    };
  });
}

function splitIntoSegments(points: ChartPoint[]) {
  const segments: ChartPoint[][] = [];
  let currentSegment: ChartPoint[] = [];

  for (const point of points) {
    if (point.y === null) {
      if (currentSegment.length > 0) segments.push(currentSegment);
      currentSegment = [];
      continue;
    }

    currentSegment.push(point);
  }

  if (currentSegment.length > 0) segments.push(currentSegment);
  return segments;
}

function getLinePath(segment: ChartPoint[]) {
  return segment
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
}

export function ConsistencyChart({ series }: ConsistencyChartProps) {
  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);
  const [focusedPointIndex, setFocusedPointIndex] = useState<number | null>(null);
  const pointRefs = useRef<Array<SVGGElement | null>>([]);
  const points = normalizePoints(series);
  const segments = splitIntoSegments(points);
  const selectablePointIndexes = points.flatMap((point, index) =>
    point.y === null ? [] : [index],
  );
  const firstSelectableIndex = selectablePointIndexes[0] ?? null;
  const activePoint = activePointIndex === null ? null : points[activePointIndex];
  const totalCompleted = points.reduce((sum, point) => sum + point.completed, 0);
  const totalScheduled = points.reduce((sum, point) => sum + point.scheduled, 0);
  const rangeRate =
    totalScheduled > 0
      ? Math.round((totalCompleted / totalScheduled) * 100)
      : null;
  const axisPoints = points.length <= 1
    ? points
    : [points[0], points[Math.floor(points.length / 2)], points[points.length - 1]];

  function handlePointKeyDown(event: KeyboardEvent<SVGGElement>, pointIndex: number) {
    const currentPosition = selectablePointIndexes.indexOf(pointIndex);
    let targetPosition: number | null = null;

    if (event.key === "ArrowRight") targetPosition = Math.min(currentPosition + 1, selectablePointIndexes.length - 1);
    if (event.key === "ArrowLeft") targetPosition = Math.max(currentPosition - 1, 0);
    if (event.key === "Home") targetPosition = 0;
    if (event.key === "End") targetPosition = selectablePointIndexes.length - 1;

    if (targetPosition !== null) {
      event.preventDefault();
      pointRefs.current[selectablePointIndexes[targetPosition]]?.focus();
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setActivePointIndex(pointIndex);
    }
  }

  return (
    <div className="min-w-0 rounded-[20px] border border-border bg-surface p-5 shadow-card sm:p-6">
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-primary">
            Consistency
          </p>
          <h3 className="mt-2 text-xl font-extrabold text-foreground">Daily completion</h3>
          <p className="mt-1 max-w-xl text-sm leading-6 text-foreground/70">
            Percent of scheduled habits completed each day.
          </p>
        </div>

        <div className="shrink-0 rounded-xl border border-border bg-background px-4 py-3 sm:min-w-44 sm:text-right">
          <p className="text-xs font-semibold text-foreground/65">Completion across range</p>
          <p className="mt-1 text-2xl font-extrabold leading-none text-foreground">
            {rangeRate === null ? "No data" : `${rangeRate}%`}
          </p>
          <p className="mt-1 text-xs text-foreground/65">
            {totalScheduled === 0
              ? "No habits scheduled"
              : `${totalCompleted.toLocaleString("en-US")} of ${totalScheduled.toLocaleString("en-US")} scheduled check-ins`}
          </p>
        </div>
      </div>

      {firstSelectableIndex === null ? (
        <div
          role="status"
          className="flex min-h-52 items-center justify-center rounded-[18px] border border-border bg-background px-5 text-center text-sm leading-6 text-foreground/70"
        >
          No habits were scheduled in this date range, so there is no completion rate to plot.
        </div>
      ) : (
        <>
          <div className="rounded-[18px] border border-border bg-background p-3 sm:p-4">
            <div className="flex gap-3">
              <div
                aria-hidden="true"
                className="flex h-44 shrink-0 flex-col justify-between py-2 text-[11px] font-semibold tabular-nums text-foreground/55 sm:h-48"
              >
                {rates.map((rate) => <span key={rate}>{rate}%</span>)}
              </div>

              <div className="min-w-0 flex-1">
                <div
                  className="relative h-44 sm:h-48"
                  onMouseLeave={() => {
                    if (focusedPointIndex === null) setActivePointIndex(null);
                  }}
                >
                  <svg
                    viewBox={`0 0 ${chart.width} ${chart.height}`}
                    className="absolute inset-0 block h-full w-full overflow-visible"
                    role="group"
                    aria-labelledby="consistency-chart-title consistency-chart-description"
                    preserveAspectRatio="none"
                  >
                    <title id="consistency-chart-title">Daily habit completion rate</title>
                    <desc id="consistency-chart-description">
                      Each point shows completed habits divided by scheduled habits. Blank dates have no habits scheduled.
                      Use the arrow keys to move between dates.
                    </desc>

                    {rates.map((rate) => {
                      const y = chart.top + (1 - rate / 100) * innerHeight;

                      return (
                        <line
                          key={rate}
                          x1="0"
                          y1={y}
                          x2={chart.width}
                          y2={y}
                          stroke="rgb(var(--border))"
                          strokeDasharray={rate === 0 ? undefined : "3 6"}
                          strokeWidth="1"
                          vectorEffect="non-scaling-stroke"
                        />
                      );
                    })}

                    {segments.map((segment, index) => {
                      const linePath = getLinePath(segment);
                      const firstPoint = segment[0];
                      const lastPoint = segment[segment.length - 1];
                      const areaPath = `${linePath} L ${lastPoint.x} ${chart.height - chart.bottom} L ${firstPoint.x} ${chart.height - chart.bottom} Z`;

                      return (
                        <g key={`segment-${index}`}>
                          <path d={areaPath} fill="rgb(var(--primary))" fillOpacity="0.08" />
                          <path
                            d={linePath}
                            fill="none"
                            stroke="rgb(var(--primary))"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            vectorEffect="non-scaling-stroke"
                          />
                        </g>
                      );
                    })}

                    {activePoint?.y !== null && activePoint && (
                      <line
                        x1={activePoint.x}
                        y1={chart.top}
                        x2={activePoint.x}
                        y2={chart.height - chart.bottom}
                        stroke="rgb(var(--primary))"
                        strokeDasharray="3 5"
                        strokeWidth="1"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}

                    {points.map((point, index) => {
                      if (point.y === null) return null;

                      const isActive = activePointIndex === index;

                      return (
                        <g
                          key={`${point.date}-${index}`}
                          ref={(element) => { pointRefs.current[index] = element; }}
                          role="button"
                          tabIndex={focusedPointIndex === index || (focusedPointIndex === null && firstSelectableIndex === index) ? 0 : -1}
                          aria-label={`${formatDateLabel(point.date, true)}: ${point.completed} of ${point.scheduled} scheduled habits completed, ${point.value}%`}
                          onClick={() => setActivePointIndex(index)}
                          onKeyDown={(event) => handlePointKeyDown(event, index)}
                          onMouseEnter={() => setActivePointIndex(index)}
                          onFocus={() => {
                            setFocusedPointIndex(index);
                            setActivePointIndex(index);
                          }}
                          onBlur={() => {
                            setFocusedPointIndex(null);
                            setActivePointIndex(null);
                          }}
                          className="cursor-pointer outline-none"
                        >
                          {isActive && (
                            <circle
                              cx={point.x}
                              cy={point.y}
                              r="9"
                              fill="rgb(var(--primary))"
                              fillOpacity="0.12"
                              stroke="rgb(var(--primary))"
                              strokeWidth="1"
                              vectorEffect="non-scaling-stroke"
                            />
                          )}
                          <circle
                            cx={point.x}
                            cy={point.y}
                            r={isActive ? "5" : "2.5"}
                            fill={isActive ? "rgb(var(--primary))" : "rgb(var(--background))"}
                            stroke="rgb(var(--primary))"
                            strokeWidth={isActive ? "2" : "1.5"}
                            vectorEffect="non-scaling-stroke"
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {activePoint?.y !== null && activePoint && (
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute z-10 w-36 -translate-x-1/2 rounded-lg bg-foreground px-3 py-2 text-background shadow-card ${activePoint.y <= chart.top + 48 ? "translate-y-2" : "-translate-y-full"}`}
                      style={{
                        left: `clamp(72px, ${(activePoint.x / chart.width) * 100}%, calc(100% - 72px))`,
                        top: `${(activePoint.y / chart.height) * 100}%`,
                      }}
                    >
                      <p className="text-[11px] font-semibold opacity-80">
                        {formatDateLabel(activePoint.date, true)}
                      </p>
                      <p className="mt-0.5 text-xs font-extrabold">
                        {activePoint.completed} of {activePoint.scheduled} · {activePoint.value}%
                      </p>
                    </div>
                  )}
                </div>

                <div aria-hidden="true" className="mt-2 flex justify-between gap-2 text-[11px] font-semibold text-foreground/55">
                  {axisPoints.map((point, index) => (
                    <span
                      key={`${point.date}-${index}`}
                      className={index === 1 ? "text-center" : index === 2 ? "text-right" : "text-left"}
                    >
                      {formatDateLabel(point.date)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <p className="mt-3 text-xs leading-5 text-foreground/65">
            Each point compares completed habits with scheduled habits. Blank dates mean no habits were scheduled.
          </p>
        </>
      )}
    </div>
  );
}
