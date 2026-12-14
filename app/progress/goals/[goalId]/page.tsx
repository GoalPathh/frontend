"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Flame,
  LoaderCircle,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppSidebar } from "@/components/app-sidebar";
import { BottomNavigation } from "@/components/bottom-navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { RecommendationCard } from "@/components/progress/recommendation-card";
import { AdaptationHistory } from "@/components/progress/adaptation-history";
import { GoalDetailTrigger } from "@/components/goals/goal-detail-trigger";
import {
  progressAdaptationService,
  type AdaptationDay,
  type AdaptationRecommendation,
  type ProgressAdaptation,
} from "@/lib/progressAdaptationService";
import { normalizeTimeRange, type DateRange } from "@/lib/types";

const RANGE_OPTIONS: Array<{ value: DateRange; label: string }> = [
  { value: "last-7-days", label: "Last 7 days" },
  { value: "last-30-days", label: "Last 30 days" },
  { value: "last-3-months", label: "Last 3 months" },
  { value: "last-6-months", label: "Last 6 months" },
  { value: "last-year", label: "Last year" },
  { value: "custom", label: "Custom (30 days)" },
];

const VALID_RANGES = RANGE_OPTIONS.map((option) => option.value);
const WEEKDAY_ORDER = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const WEEKDAY_LABELS: Record<string, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

type SummaryTone = "violet" | "green" | "coral" | "neutral";

export default function GoalReviewPage() {
  return (
    <Suspense fallback={<ReviewPageFallback />}>
      <GoalReviewContent />
    </Suspense>
  );
}

function GoalReviewContent() {
  const params = useParams<{ goalId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const goalId = params.goalId;
  const queryRange = searchParams.get("range");
  const range: DateRange = VALID_RANGES.includes(queryRange as DateRange) ? queryRange as DateRange : "last-7-days";
  const [data, setData] = useState<ProgressAdaptation | null>(() => progressAdaptationService.peek(range, goalId));
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const cached = progressAdaptationService.peek(range, goalId);
    if (cached) setData(cached);
    setError("");
    void progressAdaptationService.get(range, goalId, true).then((fresh) => {
      if (!active) return;
      setData(fresh);
    }).catch((cause) => {
      if (active) setError(cause instanceof Error ? cause.message : "Unable to load this goal review.");
    });
    return () => { active = false; };
  }, [goalId, range, reloadKey]);

  const review = data?.goalReview;
  const sourceLabel = data?.analysisSource === "ai" ? "AI analysis"
    : data?.analysisSource === "rules" ? "Activity patterns"
      : "Collecting activity";
  const reportDates = data ? formatReportDateRange(data.windowDays) : "";

  function changeRange(nextRange: DateRange) {
    router.push("/progress/goals/" + encodeURIComponent(goalId) + "?range=" + nextRange, { scroll: false });
  }

  return (
    <div className="min-h-screen bg-background pb-32 text-foreground lg:pl-[272px] lg:pb-10">
      <AppSidebar active="progress" className="fixed inset-y-0 left-0 z-50 hidden lg:flex" />
      <header className="fixed top-0 z-40 w-full border-b border-border bg-background/85 px-5 py-3 backdrop-blur-xl sm:px-8 lg:left-[272px] lg:w-[calc(100%-272px)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary">Progress / Weekly report</p>
            <h1 className="truncate text-lg font-bold tracking-tight text-foreground">AI Goal Review</h1>
          </div>
          <ThemeToggle className="size-10 shrink-0 bg-surface/80 dark:bg-surface/10" />
        </div>
      </header>

      <main id="main" className="mx-auto mt-[84px] max-w-7xl px-4 sm:px-7 lg:px-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href={"/progress?range=" + range}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-bold text-foreground/70 transition hover:bg-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Progress dashboard
          </Link>
          <GoalDetailTrigger goalId={goalId} className="rounded-xl border border-border px-4 py-2.5 text-sm font-bold text-foreground/70 transition hover:bg-surface hover:text-primary">
            <span className="inline-flex items-center gap-2">
              <Target aria-hidden="true" className="size-4" />
              Manage goal
            </span>
          </GoalDetailTrigger>
        </div>

        {error && !review ? (
          <section role="alert" className="rounded-3xl border border-rose-500/20 bg-rose-500/5 p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-700">
                <AlertCircle aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-foreground">Review could not load</h2>
                <p className="mt-1 text-sm leading-6 text-foreground/70">{error}</p>
                <p className="mt-2 text-sm text-foreground/70">Try again or return to the progress dashboard.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setReloadKey((value) => value + 1)}
                    className="inline-flex min-h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-white transition hover:bg-primary-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    Try again
                  </button>
                  <Link href={"/progress?range=" + range} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-bold text-foreground/70 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    Back to progress <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        ) : !data ? (
          <LoadingPanel />
        ) : !review ? (
          <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <BrainCircuit aria-hidden="true" className="size-5" />
            </span>
            <h2 className="mt-4 text-lg font-extrabold text-foreground">No review for this goal</h2>
            <p className="mt-1 max-w-xl text-sm leading-6 text-foreground/70">
              This goal has no review in the selected period. Check the goal or choose another period.
            </p>
            <Link href={"/progress?range=" + range} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
              Return to progress <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </section>
        ) : (
          <>
            {error && (
              <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/20 bg-amber-500/5 px-4 py-3">
                <p className="text-xs leading-5 text-foreground/70">
                  Review refresh failed. Showing the loaded report. {error}
                </p>
                <button
                  type="button"
                  onClick={() => setReloadKey((value) => value + 1)}
                  className="inline-flex min-h-9 items-center justify-center rounded-lg border border-amber-500/25 px-3 text-xs font-bold text-foreground hover:bg-amber-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Retry
                </button>
              </div>
            )}
            <section className="relative mb-6 overflow-hidden rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-7 lg:p-8" aria-labelledby="goal-review-title">
              <div className="relative grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)] lg:items-end">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-foreground/70">
                      <BrainCircuit aria-hidden="true" className="size-3.5" />
                      {sourceLabel}
                    </span>
                    <span className={"rounded-full border px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide " + goalStatusStyle(review.status)}>
                      {review.status}
                    </span>
                  </div>
                  <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-primary">AI Goal Review · Weekly behavior report</p>
                  <h2 id="goal-review-title" className="mt-2 max-w-3xl break-words text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
                    {review.title}
                  </h2>
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-foreground/70">
                    {review.narrative || review.insight || "Review your recent activity and suggested adjustments for this goal."}
                  </p>

                  <div className="mt-6 max-w-xl">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-bold">Goal progress</span>
                      <span className="font-extrabold">{review.progress}%</span>
                    </div>
                    <div
                      className="mt-2 h-2 overflow-hidden rounded-full bg-foreground/10"
                      role="progressbar"
                      aria-label="Goal progress"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.min(100, Math.max(0, review.progress))}
                    >
                      <div className="h-full rounded-full bg-[#249da0] transition-[width]" style={{ width: Math.min(100, Math.max(0, review.progress)) + "%" }} />
                    </div>
                     <p className="mt-2 text-xs leading-5 text-foreground/60">
                      {review.daysLeft < 0 ? Math.abs(review.daysLeft) + " days overdue" : review.daysLeft + " days left"}
                      {" · "}{review.progress}% complete, {review.expectedProgress}% expected by now.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-background p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <CalendarDays aria-hidden="true" className="size-4" />
                    <span className="text-xs font-bold">Report period</span>
                  </div>
                  <p className="mt-2 text-base font-extrabold tracking-tight">{reportDates}</p>
                   <p className="mt-1 text-xs text-foreground/60">{data.windowDays} days · {rangeLabel(range)}</p>
                   <label htmlFor="review-range" className="mt-4 block text-xs font-bold">Choose period</label>
                  <select
                    id="review-range"
                    value={range}
                    onChange={(event) => changeRange(event.target.value as DateRange)}
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm font-bold text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-primary [&>option]:bg-white [&>option]:text-slate-900"
                  >
                    {RANGE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <div className="mb-6 grid gap-5 xl:grid-cols-12">
              <div className="xl:col-span-4">
                <AuditSummary review={review} />
              </div>
              <section aria-labelledby="weekly-performance-title" className="rounded-3xl border border-border bg-surface p-4 shadow-sm sm:p-6 xl:col-span-5">
                <SectionHeading
                  icon={Activity}
                  eyebrow="Consistency trend"
                  title="Daily execution (Mon – Sun)"
                  description="Actual completion compared with the target line for this review period."
                  id="weekly-performance-title"
                />
                <WeeklyPerformanceChart days={orderWeekdays(review.weekdayStats)} />
              </section>
              <div className="xl:col-span-3">
                <SessionValiditySummary habits={review.habits} />
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-12">

              <section aria-labelledby="activity-evaluation-title" className="rounded-3xl border border-border bg-surface p-4 shadow-sm sm:p-6 xl:col-span-7">
                <SectionHeading
                  icon={CheckCircle2}
                  eyebrow="Audit execution & reality check"
                  title="Weekly activity log"
                  description="Verification of the activity recorded for this goal."
                  id="activity-evaluation-title"
                />
                {review.habits.length ? (
                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    {review.habits.map((habit) => {
                      const isBottleneck = review.bottleneckHabit?.title === habit.title;
                      const status = activityStatus(habit.scheduled, habit.completed, habit.pending, habit.missed);
                      return (
                        <article key={habit.id} className="rounded-2xl border border-border bg-background p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="break-words text-sm font-extrabold text-foreground">{habit.title}</h3>
                              <p className="mt-1 text-xs font-semibold capitalize text-foreground/70">{habit.difficulty} · target {habit.duration} min/session</p>
                            </div>
                            <span className={"shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold " + status.style}>{status.label}</span>
                          </div>

                          <div className="mt-4 flex items-end justify-between gap-3">
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-foreground/70">Realization</p>
                              <p className="mt-1 text-sm font-bold text-foreground">{habit.completed}/{habit.scheduled} sessions</p>
                            </div>
                            <p className="text-xl font-extrabold tracking-tight text-primary">{habit.completionRate}%</p>
                          </div>
                          <div
                            className="mt-2 h-1.5 overflow-hidden rounded-full bg-primary/10"
                            role="progressbar"
                            aria-label={habit.title + " completion"}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.min(100, Math.max(0, habit.completionRate))}
                          >
                            <div className="h-full rounded-full bg-primary" style={{ width: Math.min(100, Math.max(0, habit.completionRate)) + "%" }} />
                          </div>
                          <p className="mt-2 text-[11px] leading-5 text-foreground/70">
                            {habit.missed} missed{habit.pending ? " · " + habit.pending + " in progress today" : ""}
                          </p>
                          <div className={"mt-3 rounded-xl px-3 py-2.5 text-xs leading-5 " + (isBottleneck ? "bg-amber-500/10 text-amber-800 dark:text-amber-200" : "bg-primary/5 text-foreground/70")}>
                            <span className="font-extrabold">{isBottleneck ? "Review focus" : "Progress note"}:</span>{" "}
                            {isBottleneck
                              ? "This is the main improvement area identified for this goal."
                              : "Completed " + habit.completed + " of " + habit.scheduled + " scheduled sessions in this period."}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <EmptySection message="No activities are linked to this goal yet." action="Add an activity to start tracking this goal." />
                )}
              </section>

              <section aria-labelledby="behavior-analysis-title" className="rounded-3xl border border-border bg-surface p-4 shadow-sm sm:p-6 xl:col-span-5">
                <SectionHeading
                  icon={BrainCircuit}
                  eyebrow="Patterns from activity"
                  title="AI behavior analysis"
                  description="Signals available from this goal's activity history."
                  id="behavior-analysis-title"
                />
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
                  <BehaviorFact
                    label="Consistency pattern"
                    value={trendLabel(review.consistencyTrend)}
                    detail="Compared with the previous period"
                    icon={review.consistencyTrend === "down" ? TrendingDown : TrendingUp}
                  />
                  <BehaviorFact
                    label="Most productive day"
                    value={review.bestDays[0] ?? "Not enough data"}
                    detail={review.bestDays.length > 1 ? "Also " + review.bestDays.slice(1).join(", ") : "Highest completion rate"}
                    icon={CalendarDays}
                  />
                  <BehaviorFact
                    label="Most missed day"
                    value={review.missedDays[0] ?? "Not enough data"}
                    detail={review.missedDays.length > 1 ? "Also " + review.missedDays.slice(1).join(", ") : "Lowest completion rate"}
                    icon={Clock3}
                  />
                  <BehaviorFact
                    label="Strongest time window"
                    value={data.analysis.bestTimeSlot?.label ?? "Not enough data"}
                    detail={data.analysis.bestTimeSlot
                      ? data.analysis.bestTimeSlot.completed + "/" + data.analysis.bestTimeSlot.scheduled + " sessions completed"
                      : "No time pattern is available yet"}
                    icon={Flame}
                  />
                  <BehaviorFact
                    label="When targets are missed"
                    value="Time is not tracked"
                    detail="Activity history records completion by date, not time of day."
                    icon={Clock3}
                  />
                </div>
                <div className="mt-3 rounded-2xl border border-amber-500/15 bg-amber-500/5 p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300">Main improvement area</p>
                  <p className="mt-2 text-sm font-extrabold text-foreground">
                    {review.bottleneckHabit?.title ?? "No main bottleneck identified"}
                  </p>
                  {review.bottleneckHabit && (
                    <p className="mt-1 text-xs font-semibold text-foreground/70">
                      {review.bottleneckHabit.completionRate}% completed · {review.bottleneckHabit.completed}/{review.bottleneckHabit.scheduled} sessions
                    </p>
                  )}
                  <p className="mt-1 text-xs leading-5 text-foreground/70">
                    {review.insight || review.narrative || "More activity history will help identify the pattern behind missed targets."}
                  </p>
                </div>
              </section>

              <section aria-labelledby="ai-recommendations-title" className="rounded-3xl border border-border bg-surface p-4 shadow-sm sm:p-6 xl:col-span-5">
                <SectionHeading
                  icon={Sparkles}
                  eyebrow={sourceLabel}
                  title="AI recommendations"
                  description="Suggested strategies for your next review period."
                  id="ai-recommendations-title"
                />
                {data.analysis.insights.length ? (
                  <div className="mt-5 space-y-3">
                    {data.analysis.insights.map((insight, index) => (
                      <article key={insight.id || String(index)} className="rounded-2xl border border-primary/10 bg-background p-4">
                        <div className="flex items-start gap-3">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <Sparkles aria-hidden="true" className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-sm font-extrabold text-foreground">{insight.title || "Weekly insight"}</h3>
                            <p className="mt-1 text-xs leading-5 text-foreground/70">{insight.observation}</p>
                            <p className="mt-3 text-xs leading-5 text-foreground/70">{insight.reason}</p>
                            <p className="mt-3 rounded-xl bg-primary/5 px-3 py-2.5 text-xs font-semibold leading-5 text-primary">{insight.recommendation}</p>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptySection
                    message="No recommendations are available for this period."
                    action="Keep logging activity and check again after more sessions."
                  />
                )}
              </section>

              <section aria-labelledby="weekly-plan-title" className="rounded-3xl border border-border bg-surface p-4 shadow-sm sm:p-6 xl:col-span-7">
                <SectionHeading
                  icon={Target}
                  eyebrow="Next period"
                  title="Weekly action plan"
                  description="Review suggested changes before applying them. Existing schedules stay in place until you choose an action."
                  id="weekly-plan-title"
                />
                {review.recommendations.length ? (
                  <div className="mt-5 space-y-4">
                    {review.recommendations.map((recommendation) => (
                      <div key={recommendation.id}>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
                          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-primary">
                            {priorityLabel(recommendation.priority)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground/70">
                            <CalendarDays aria-hidden="true" className="size-3.5" />
                            {recommendationSchedule(recommendation)}
                          </span>
                        </div>
                        <RecommendationCard
                          recommendation={recommendation}
                          range={range}
                          onChanged={() => setReloadKey((value) => value + 1)}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-5 rounded-2xl border border-border bg-background p-4">
                    <p className="text-sm font-bold text-foreground">
                      {review.scheduled < 6 || review.completed < 2
                        ? "More scheduled activity is needed before this goal can receive a reliable plan change."
                        : "No goal-specific change is supported by the current activity."}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-foreground/70">
                      Keep the current plan and review it after more completions.
                    </p>
                  </div>
                )}
              </section>

              <section aria-labelledby="plan-history-title" className="xl:col-span-12">
                <div className="mb-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-primary">Past decisions</p>
                  <h2 id="plan-history-title" className="mt-1 text-lg font-extrabold tracking-tight text-foreground">Adaptation history</h2>
                </div>
                <AdaptationHistory items={data.history} />
              </section>
            </div>
          </>
        )}
      </main>
      <BottomNavigation active="progress" />
    </div>
  );
}

function ReviewPageFallback() {
  return (
    <div role="status" className="flex min-h-screen items-center justify-center bg-background px-5 text-sm font-semibold text-foreground/70">
      <LoaderCircle aria-hidden="true" className="mr-2 size-4 animate-spin text-primary" />
      Loading AI Goal Review
    </div>
  );
}

function LoadingPanel() {
  return (
    <section role="status" className="flex min-h-48 items-center justify-center rounded-3xl border border-border bg-surface p-6 text-sm font-semibold text-foreground/70">
      <LoaderCircle aria-hidden="true" className="mr-2 size-4 animate-spin text-primary" />
      Loading this goal's review
    </section>
  );
}

function SummaryCard({
  icon: Icon,
  tone,
  label,
  value,
  detail,
}: {
  icon: LucideIcon;
  tone: SummaryTone;
  label: string;
  value: string;
  detail: string;
}) {
  const iconTone = {
    violet: "bg-primary/10 text-primary",
    green: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    coral: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
    neutral: "bg-foreground/5 text-foreground/70",
  }[tone];

  return (
    <article className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-2.5">
        <span className={"flex size-9 items-center justify-center rounded-xl " + iconTone}>
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <h2 className="text-xs font-bold text-foreground/70">{label}</h2>
      </div>
      <p className="mt-4 break-words text-2xl font-extrabold leading-tight tracking-tight text-foreground">{value}</p>
      <p className="mt-1.5 min-h-9 text-xs leading-5 text-foreground/70">{detail}</p>
    </article>
  );
}

function AuditSummary({ review }: { review: NonNullable<ProgressAdaptation["goalReview"]> }) {
  const completion = Math.min(100, Math.max(0, review.completionRate));
  const pending = Math.max(0, review.scheduled - review.completed);

  return (
    <article className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-xl bg-[#249da0]/10 text-[#168488] dark:text-[#69d5d0]">
          <CheckCircle2 aria-hidden="true" className="size-4" />
        </span>
        <h2 className="text-xs font-bold text-foreground/70">Validity audit</h2>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <div
          aria-label={`${completion}% completion validity`}
          className="grid size-16 shrink-0 place-items-center rounded-full"
          style={{ background: `conic-gradient(#249da0 ${completion}%, #e6e8ed 0)` }}
        >
          <div className="grid size-12 place-items-center rounded-full bg-surface text-sm font-extrabold text-foreground">
            {completion}%
          </div>
        </div>
        <div className="min-w-0 text-xs leading-5 text-foreground/70">
          <p><strong className="text-[#168488] dark:text-[#69d5d0]">{review.completed}</strong> completed valid</p>
          <p><strong className="text-amber-600 dark:text-amber-300">{pending}</strong> pending or missed</p>
        </div>
      </div>
    </article>
  );
}

function SessionValiditySummary({ habits }: { habits: NonNullable<ProgressAdaptation["goalReview"]>["habits"] }) {
  return (
    <article className="h-full rounded-3xl border border-border bg-surface p-4 shadow-sm sm:p-6">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Target aria-hidden="true" className="size-4" />
        </span>
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-primary">Session validity</p>
          <h2 className="mt-1 text-base font-extrabold tracking-tight text-foreground">Activity score</h2>
        </div>
      </div>
      <div className="mt-5 space-y-4">
        {habits.slice(0, 5).map((habit) => (
          <div key={habit.id}>
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate font-bold text-foreground">{habit.title}</span>
              <span className="shrink-0 font-extrabold text-foreground/70">{habit.completionRate}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-foreground/10" role="progressbar" aria-label={`${habit.title} validity`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={habit.completionRate}>
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: Math.min(100, Math.max(0, habit.completionRate)) + "%" }} />
            </div>
            <p className="mt-1 text-[11px] text-foreground/60">{habit.completed}/{habit.scheduled} completed</p>
          </div>
        ))}
        {!habits.length && <EmptySection message="No session data yet." action="Complete an activity to start the audit." />}
      </div>
    </article>
  );
}

function ConsistencySummary({ days, trend }: { days: AdaptationDay[]; trend: string }) {
  const observedDays = days.filter((day) => day.scheduled > 0 && day.completionRate !== null);
  const metTargetDays = observedDays.filter((day) => (day.completionRate ?? 0) >= 100).length;
  const score = observedDays.length ? Math.round((metTargetDays / observedDays.length) * 100) : null;

  return (
    <SummaryCard
      icon={trend === "down" ? TrendingDown : TrendingUp}
      tone={score === null ? "neutral" : score === 100 ? "green" : "coral"}
      label="Consistency score"
      value={score === null ? "Not enough data" : score + "%"}
      detail={score === null
        ? "No scheduled weekdays to score"
        : metTargetDays + " of " + observedDays.length + " active weekdays fully on target · " + trendLabel(trend)}
    />
  );
}

function SectionHeading({
  icon: Icon,
  eyebrow,
  title,
  description,
  id,
}: {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  id: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-primary">{eyebrow}</p>
        <h2 id={id} className="mt-1 text-lg font-extrabold tracking-tight text-foreground">{title}</h2>
        <p className="mt-1 text-xs leading-5 text-foreground/70">{description}</p>
      </div>
    </div>
  );
}

function WeeklyPerformanceChart({ days }: { days: AdaptationDay[] }) {
  const left = 52;
  const right = 710;
  const top = 24;
  const bottom = 194;
  const points = days.map((day, index) => {
    const rate = day.completionRate;
    const x = days.length > 1 ? left + (index * (right - left)) / (days.length - 1) : (left + right) / 2;
    const safeRate = rate === null ? 0 : Math.min(100, Math.max(0, rate));
    const y = bottom - (safeRate / 100) * (bottom - top);
    return { day, x, y, rate, hasData: day.scheduled > 0 && rate !== null };
  });
  const segments: Array<Array<{ x: number; y: number }>> = [];
  let segment: Array<{ x: number; y: number }> = [];
  for (const point of points) {
    if (!point.hasData) {
      if (segment.length) segments.push(segment);
      segment = [];
    } else {
      segment.push({ x: point.x, y: point.y });
    }
  }
  if (segment.length) segments.push(segment);
  const hasData = points.some((point) => point.hasData);
  const yForRate = (rate: number) => bottom - (rate / 100) * (bottom - top);

  return (
    <div className="mt-5">
      {hasData ? (
        <>
          <div className="overflow-hidden">
            <svg
              viewBox="0 0 740 230"
              role="img"
              aria-labelledby="weekly-chart-title weekly-chart-description"
              className="block h-auto w-full"
            >
              <title id="weekly-chart-title">Weekly activity completion against daily target</title>
              <desc id="weekly-chart-description">
                Actual completion rate for each weekday. The dashed line marks the 100 percent target. Green points met target; coral points fell below it.
              </desc>
              {[100, 50, 0].map((tick) => (
                <g key={tick}>
                  <line
                    x1={left}
                    x2={right}
                    y1={yForRate(tick)}
                    y2={yForRate(tick)}
                    className={tick === 100 ? "stroke-primary/30" : "stroke-foreground/10"}
                    strokeDasharray={tick === 100 ? "6 6" : undefined}
                  />
                  <text x="42" y={yForRate(tick) + 4} textAnchor="end" className="fill-foreground/70 text-[11px] font-semibold">
                    {tick}%
                  </text>
                </g>
              ))}
              {segments.map((items, index) => (
                <polyline
                  key={index}
                  points={items.map((item) => item.x + "," + item.y).join(" ")}
                  fill="none"
                  className="stroke-primary"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
              {points.filter((point) => point.hasData).map((point) => {
                const metTarget = (point.rate ?? 0) >= 100;
                return (
                  <circle
                    key={point.day.key}
                    cx={point.x}
                    cy={point.y}
                    r="5.5"
                    className={metTarget ? "fill-emerald-500 stroke-background" : "fill-rose-500 stroke-background"}
                    strokeWidth="2.5"
                  />
                );
              })}
              {points.map((point) => (
                <text
                  key={point.day.key + "-label"}
                  x={point.x}
                  y="222"
                  textAnchor="middle"
                  className="fill-foreground/70 text-[11px] font-bold"
                >
                  {point.day.day.slice(0, 3)}
                </text>
              ))}
            </svg>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold text-foreground/70">
            <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full bg-primary" />Actual completion</span>
            <span className="inline-flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-primary/50" />Daily target (100%)</span>
            <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full bg-emerald-500" />Met target</span>
            <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full bg-rose-500" />Below target</span>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1 border-t border-border pt-3 sm:gap-2">
            {points.map((point) => (
              <div key={point.day.key + "-count"} className="min-w-0 text-center">
                <p className="truncate text-[9px] font-bold uppercase tracking-wide text-foreground/70 sm:text-[10px]">{point.day.day.slice(0, 3)}</p>
                <p className={"mt-1 truncate text-[10px] font-extrabold sm:text-xs " + (point.hasData ? ((point.rate ?? 0) >= 100 ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300") : "text-foreground/70")}>
                  {point.hasData ? point.day.completed + "/" + point.day.scheduled : "No target"}
                </p>
              </div>
            ))}
          </div>
          <ul className="sr-only">
            {points.map((point) => (
              <li key={point.day.key + "-screen-reader"}>
                {point.day.day}: {point.hasData
                  ? point.day.completed + " of " + point.day.scheduled + " sessions completed, " + point.rate + " percent"
                  : "No scheduled target"}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptySection message="No scheduled activity to chart in this period." action="Choose another period or keep logging activity." />
      )}
    </div>
  );
}

function BehaviorFact({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-border bg-background p-3.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/5 text-primary">
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-foreground/70">{label}</p>
        <p className="mt-1 break-words text-sm font-extrabold text-foreground">{value}</p>
        <p className="mt-0.5 text-[11px] leading-4 text-foreground/70">{detail}</p>
      </div>
    </div>
  );
}

function EmptySection({ message, action }: { message: string; action: string }) {
  return (
    <div className="mt-5 rounded-2xl border border-dashed border-border bg-background px-4 py-5">
      <p className="text-sm font-bold text-foreground/75">{message}</p>
      <p className="mt-1 text-xs leading-5 text-foreground/70">{action}</p>
    </div>
  );
}

function orderWeekdays(days: AdaptationDay[]) {
  return [...days].sort((a, b) => WEEKDAY_ORDER.indexOf(a.key) - WEEKDAY_ORDER.indexOf(b.key));
}

function rangeLabel(range: DateRange) {
  return RANGE_OPTIONS.find((option) => option.value === range)?.label ?? "Last 7 days";
}

function formatReportDateRange(windowDays: number) {
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - Math.max(1, Math.floor(windowDays)) + 1);
  const startLabel = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(start.getUTCFullYear() !== end.getUTCFullYear() ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(start);
  const endLabel = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(end);
  return startLabel + " to " + endLabel;
}

function trendLabel(trend: string) {
  if (trend === "up") return "Improving";
  if (trend === "down") return "Needs attention";
  if (trend === "steady") return "Steady";
  return "Not enough data";
}

function goalStatusStyle(status: string) {
  const normalized = status.toLowerCase();
  if (normalized.includes("complete")) return "border-emerald-200/20 bg-emerald-300/15 text-emerald-50";
  if (normalized.includes("track")) return "border-white/20 bg-white/15 text-white";
  if (normalized.includes("behind") || normalized.includes("risk") || normalized.includes("improvement")) {
    return "border-rose-200/25 bg-rose-300/15 text-rose-50";
  }
  return "border-white/20 bg-white/10 text-white";
}

function goalSummaryTone(status: string): SummaryTone {
  const normalized = status.toLowerCase();
  if (normalized.includes("complete") || normalized.includes("track")) return "green";
  if (normalized.includes("behind") || normalized.includes("risk") || normalized.includes("improvement")) return "coral";
  return "neutral";
}

function activityStatus(scheduled: number, completed: number, pending: number, missed: number) {
  if (scheduled === 0) return { label: "No sessions due", style: "bg-foreground/5 text-foreground/70" };
  if (missed === 0 && completed === scheduled) return { label: "On target", style: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" };
  if (pending > 0) return { label: "In progress", style: "bg-primary/10 text-primary" };
  return { label: "Needs attention", style: "bg-rose-500/10 text-rose-700 dark:text-rose-300" };
}

function formatWeekday(value: string) {
  const key = value.toLowerCase().slice(0, 3);
  return WEEKDAY_LABELS[key] ?? value;
}

function recommendationSchedule(recommendation: AdaptationRecommendation) {
  const days = recommendation.changes.activeDays ?? recommendation.before?.activeDays;
  const time = recommendation.changes.timeRange ?? recommendation.before?.timeRange;
  const dayLabel = days === undefined
    ? "Current schedule"
    : days.length
      ? days.map(formatWeekday).join(", ")
      : "Flexible days";
  const timeLabel = time ? normalizeTimeRange(time) : "";
  return timeLabel ? dayLabel + " · " + timeLabel : dayLabel;
}

function priorityLabel(priority?: number) {
  return Number.isInteger(priority) && (priority ?? -1) >= 0
    ? "Priority " + ((priority ?? 0) + 1)
    : "Priority not assigned";
}
