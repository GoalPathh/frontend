"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  Trophy,
  TrendingUp,
} from "lucide-react";
import { DateRangeSelector } from "@/components/progress/date-range-selector";
import { StatCard } from "@/components/progress/stat-card";
import { GoalProgressCard } from "@/components/progress/goal-progress-card";
import { ConsistencyChart } from "@/components/progress/consistency-chart";
import { HabitRankingCard } from "@/components/progress/habit-ranking-card";
import { ActivityHeatmap } from "@/components/progress/activity-heatmap";
import { AchievementCard } from "@/components/progress/achievement-card";
import { AIInsightCard } from "@/components/progress/ai-insight-card";
import { AIAdaptationSection } from "@/components/progress/ai-adaptation-section";
import { BottomNavigation } from "@/components/bottom-navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { IntentLink } from "@/components/intent-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { progressService, type ProgressOverview } from "@/lib/progressService";
import { personaService } from "@/lib/personaService";
import { PersonaCard } from "@/components/progress/persona-card";
import { USER_PROFILE_EVENT } from "@/lib/userService";
import { PROGRESS_REFRESH_EVENT } from "@/lib/progressAdaptationService";
import type { DateRange, PersonaResponse } from "@/lib/types";

const DEFAULT_RANGE: DateRange = "last-7-days";
const VALID_RANGES: DateRange[] = ["last-7-days", "last-30-days", "last-3-months", "last-6-months", "last-year"];
const progressCache = new Map<DateRange, ProgressOverview>();
let cachedPersona: PersonaResponse | null = null;

export default function ProgressPage() {
  const [range, setRange] = useState<DateRange>(DEFAULT_RANGE);
  const [overview, setOverview] = useState<ProgressOverview | null>(() => progressCache.get(DEFAULT_RANGE) ?? null);
  const [persona, setPersona] = useState<PersonaResponse | null>(cachedPersona);
  const [personaLoading, setPersonaLoading] = useState(cachedPersona === null);
  const [personaWindowDays, setPersonaWindowDays] = useState<number>(14);
  const [loading, setLoading] = useState(true);
  const [fetchStatus, setFetchStatus] = useState<"idle" | "ok" | "error">("idle");
  const [reloadKey, setReloadKey] = useState(0);
  const [hasOpenedDetails, setHasOpenedDetails] = useState(false);

  useEffect(() => {
    const requestedRange = new URLSearchParams(window.location.search).get("range");
    if (requestedRange && VALID_RANGES.includes(requestedRange as DateRange)) setRange(requestedRange as DateRange);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setFetchStatus("idle");
      setPersonaLoading(cachedPersona === null);

      try {
        const [progressData, personaData] = await Promise.all([
          progressService.getOverview(range),
          personaService.get(personaWindowDays),
        ]);

        if (cancelled) return;

        setOverview(progressData);
        progressCache.set(range, progressData);
        setPersona(personaData);
        cachedPersona = personaData;
        setFetchStatus("ok");
      } catch (error) {
        console.error("[progress-page] fetch failed:", error);
        if (!cancelled) setFetchStatus("error");
      } finally {
        if (!cancelled) {
          setLoading(false);
          setPersonaLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [range, reloadKey, personaWindowDays]);

  useEffect(() => {
    const clearAccountData = (event: Event) => {
      if ((event as CustomEvent<unknown>).detail !== null) return;
      progressCache.clear();
      cachedPersona = null;
      setOverview(null);
      setPersona(null);
      setLoading(true);
    };
    window.addEventListener(USER_PROFILE_EVENT, clearAccountData);
    return () => window.removeEventListener(USER_PROFILE_EVENT, clearAccountData);
  }, []);

  useEffect(() => {
    const refreshProgress = () => {
      progressCache.clear();
      setReloadKey((key) => key + 1);
    };
    window.addEventListener(PROGRESS_REFRESH_EVENT, refreshProgress);
    return () => window.removeEventListener(PROGRESS_REFRESH_EVENT, refreshProgress);
  }, []);

  useEffect(() => {
    function onFocus() {
      setReloadKey((key) => key + 1);
    }

    if (typeof window !== "undefined") {
      window.addEventListener("focus", onFocus);
      return () => window.removeEventListener("focus", onFocus);
    }
  }, []);

  const handleRefreshPersona = async () => {
    setPersonaLoading(true);
    const fresh = await personaService.refresh(personaWindowDays);
    setPersona(fresh);
    setPersonaLoading(false);
  };

  const handleWindowDaysChange = (nextWindowDays: number) => {
    setPersonaWindowDays(nextWindowDays);
  };

  const summary = overview?.summary;
  const stats = overview?.stats;
  const goals = overview?.goals ?? [];
  const series = overview?.series ?? [];
  const habits = overview?.habits ?? [];
  const heatmap = overview?.heatmap ?? [];
  const achievements = overview?.achievements ?? [];
  const insights = overview?.insights ?? [];
  const emptyState = !loading && overview !== null && summary?.activeGoals === 0 && goals.length === 0;

  return (
    <div className="min-h-screen bg-background pb-32 text-foreground lg:pl-[272px] lg:pb-10">
      <AppSidebar active="progress" className="fixed inset-y-0 left-0 z-50 hidden lg:flex" />

      <header className="fixed top-0 z-40 w-full border-b border-border bg-background/80 px-6 py-3 backdrop-blur-xl md:px-10 lg:left-[272px] lg:w-[calc(100%-272px)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <h1 className="text-xl font-bold tracking-tight text-primary">Progress</h1>
          <ThemeToggle className="size-10 bg-surface/80 dark:bg-surface/10" />
        </div>
      </header>

      <main className="mx-auto mt-[92px] max-w-7xl px-5 md:px-10">

        {fetchStatus === "error" && !overview && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-coral/30 bg-coral/5 px-4 py-3 text-sm text-coral">
            <span>Backend tidak terjangkau. Progress belum bisa dimuat.</span>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-coral px-4 text-xs font-bold text-white transition-colors hover:bg-coral/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Coba lagi
            </button>
          </div>
        )}

        <section aria-label="Progress controls" className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <DateRangeSelector selectedRange={range} onChange={setRange} />
          <IntentLink
            href="/goals"
            prefetch
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-bold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Manage goals
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </IntentLink>
        </section>

        {summary && summary.atRiskGoals > 0 && (
          <div role="status" className="mb-5 flex items-start gap-2 rounded-xl border border-coral/30 bg-coral/5 px-4 py-3 text-sm font-semibold text-coral">
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{summary.atRiskGoals} goal{summary.atRiskGoals > 1 ? "s are" : " is"} behind pace in the current view.</span>
          </div>
        )}

        {loading && !overview && (
          <p role="status" aria-live="polite" className="mb-5 rounded-xl border border-border bg-surface px-4 py-4 text-sm font-medium text-foreground/75">
            Loading progress...
          </p>
        )}

        {overview && !emptyState && (
          <>
            <section aria-label="Progress summary" className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
              <StatCard
                title="Current Streak"
                value={stats?.currentStreak ?? "0 Days"}
                icon={<Flame className="h-5 w-5 text-primary" />}
                accentClass="bg-primary/10 text-primary"
              />
              <StatCard
                title="Total XP"
                value={stats?.totalXp ?? "0 XP"}
                icon={<Trophy className="h-5 w-5 text-primary" />}
                accentClass="bg-primary/10 text-primary"
              />
              <StatCard
                title="Completion Rate"
                value={stats?.completionRate ?? "0%"}
                icon={<TrendingUp className="h-5 w-5 text-primary" />}
                accentClass="bg-primary/10 text-primary"
              />
              <StatCard
                title="Habits Completed"
                value={stats?.habitsCompleted ?? "0"}
                icon={<CheckCircle2 className="h-5 w-5 text-primary" />}
                accentClass="bg-primary/10 text-primary"
              />
            </section>

            <section aria-labelledby="progress-goals-title" className="mb-5 rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 id="progress-goals-title" className="text-lg font-bold text-foreground">
                  Your goals
                </h2>
                <p className="text-sm font-semibold text-foreground/75">
                  {summary?.completedGoals ?? 0} completed <span aria-hidden="true">·</span> {summary?.atRiskGoals ?? 0} at risk
                </p>
              </div>

              <div className="grid gap-3 lg:grid-cols-3">
                {goals.map((goal) => (
                  <Link
                    key={goal.id}
                    href={`/progress/goals/${goal.id}?range=${range}`}
                    aria-label={`Open AI goal review for ${goal.title}`}
                    className="block rounded-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <GoalProgressCard goal={goal} />
                  </Link>
                ))}
              </div>
            </section>

            {series.length > 0 ? (
              <section className="mb-5 min-w-0">
                <ConsistencyChart series={series} />
              </section>
            ) : (
              <p role="status" className="mb-5 rounded-xl border border-dashed border-border bg-surface px-4 py-5 text-sm text-foreground/75">
                No completion history for this date range yet.
              </p>
            )}
          </>
        )}

        {emptyState && (
          <section className="mb-5 rounded-2xl border border-border bg-surface p-6 text-center sm:p-8">
            <div className="mx-auto mb-4 inline-flex size-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Activity aria-hidden="true" className="size-7" />
            </div>
            <h2 className="mb-2 text-xl font-bold text-foreground">No progress data yet.</h2>
            <p className="mb-5 text-sm leading-6 text-foreground/75">
              Start your first goal to unlock progress analytics, streak tracking, and habit rankings.
            </p>
            <Link
              href="/goals/add"
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Start your first goal
            </Link>
          </section>
        )}

        <details
          className="mb-6 overflow-hidden rounded-xl border border-border bg-surface"
          onToggle={(event) => {
            if (event.currentTarget.open) setHasOpenedDetails(true);
          }}
        >
          <summary className="min-h-14 cursor-pointer px-4 py-3 text-foreground marker:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset">
            <span className="block text-sm font-bold">More details</span>
            <span className="mt-1 block text-xs font-medium text-foreground/70">
              Persona, patterns, habits, and achievements
            </span>
          </summary>

          {hasOpenedDetails && (
            <div className="border-t border-border p-4 sm:p-5">
              <section className="mb-5" data-testid="persona-card">
                {personaLoading && !persona ? (
                  <p role="status" className="rounded-xl border border-border bg-surface px-4 py-4 text-sm text-foreground/75">
                    Loading persona insights...
                  </p>
                ) : (
                  <PersonaCard
                    persona={persona}
                    loading={personaLoading}
                    onRefresh={handleRefreshPersona}
                    windowDays={personaWindowDays}
                    onWindowDaysChange={handleWindowDaysChange}
                  />
                )}
              </section>

              <AIAdaptationSection range={range} />

              {overview && !emptyState && (
                <>
                  <div className="mt-5 grid gap-4 xl:grid-cols-2">
                    <section aria-labelledby="progress-achievements-title" className="rounded-xl border border-border bg-background p-4">
                      <h3 id="progress-achievements-title" className="mb-4 text-base font-bold text-foreground">
                        Achievements
                      </h3>
                      {achievements.length === 0 ? (
                        <p role="status" className="rounded-lg border border-dashed border-border px-4 py-5 text-sm text-foreground/75">
                          No badges unlocked yet.
                        </p>
                      ) : (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {achievements.map((achievement) => (
                            <AchievementCard key={achievement.id} achievement={achievement} />
                          ))}
                        </div>
                      )}
                    </section>

                    <section aria-labelledby="progress-insights-title" className="rounded-xl border border-border bg-background p-4">
                      <h3 id="progress-insights-title" className="mb-4 text-base font-bold text-foreground">
                        Activity insights
                      </h3>
                      {insights.length === 0 ? (
                        <p role="status" className="rounded-lg border border-dashed border-border px-4 py-5 text-sm text-foreground/75">
                          No activity insights for this date range yet.
                        </p>
                      ) : (
                        <div className="grid gap-3">
                          {insights.map((insight) => <AIInsightCard key={insight.id} insight={insight} />)}
                        </div>
                      )}
                    </section>
                  </div>

                  <div className="mt-4 grid gap-4 xl:grid-cols-2">
                    <section aria-labelledby="progress-habits-title" className="rounded-xl border border-border bg-background p-4">
                      <h3 id="progress-habits-title" className="mb-4 text-base font-bold text-foreground">
                        Your best habits
                      </h3>
                      <div className="space-y-3">
                        {habits.length === 0 ? (
                          <p role="status" className="rounded-lg border border-dashed border-border px-4 py-5 text-sm text-foreground/75">
                            No completed habit pattern yet in this range.
                          </p>
                        ) : (
                          habits.map((habit, index) => (
                            <HabitRankingCard key={habit.id} rank={index + 1} habit={habit} />
                          ))
                        )}
                      </div>
                    </section>

                    {heatmap.length > 0 ? (
                      <ActivityHeatmap days={heatmap} />
                    ) : (
                      <section aria-labelledby="progress-activity-title" className="rounded-xl border border-border bg-background p-4">
                        <h3 id="progress-activity-title" className="mb-3 text-base font-bold text-foreground">
                          Habit activity
                        </h3>
                        <p role="status" className="rounded-lg border border-dashed border-border px-4 py-5 text-sm text-foreground/75">
                          No habit activity recorded in this date range yet.
                        </p>
                      </section>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </details>
      </main>

      <BottomNavigation active="progress" />
    </div>
  );
}
