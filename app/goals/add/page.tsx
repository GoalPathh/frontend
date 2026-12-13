"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Sparkles } from "lucide-react";
import { Goal, GoalCategory, Habit, GoalFormData, GoalPeriod } from "@/lib/types";
import { goalCategories, goalService, type HabitSuggestionAnswers } from "@/lib/goalService";
import { StepIndicator } from "@/components/goals/step-indicator";
import { GoalSuggestionChip } from "@/components/goals/goal-suggestion-chip";
import { HabitSuggestionCard } from "@/components/goals/habit-suggestion-card";
import { HabitSettingsCard } from "@/components/goals/habit-settings-card";
import { ReviewGoalCard } from "@/components/goals/review-goal-card";
import { SuccessModal } from "@/components/goals/success-modal";
import { AppSidebar } from "@/components/app-sidebar";

const GOAL_SUGGESTIONS = [
  "Speak English Fluently",
  "Lose 5kg",
  "Win a Competition",
  "Improve Coding Skills",
  "Become a Content Creator",
  "Read More Books",
];

const PERIODS: { label: string; value: GoalPeriod }[] = [
  { label: "1 Month", value: "1month" },
  { label: "3 Months", value: "3months" },
  { label: "6 Months", value: "6months" },
  { label: "1 Year", value: "1year" },
];

type QuestionChoice = { value: string; label: string };
type PersonalizationQuestion = {
  key: "startingPoint" | "focusArea";
  label: string;
  options: QuestionChoice[];
};
type PersonalizationFormAnswers = Omit<HabitSuggestionAnswers, "minutesAvailable"> & {
  minutesAvailable: HabitSuggestionAnswers["minutesAvailable"] | "";
};

const EMPTY_PERSONALIZATION_ANSWERS: PersonalizationFormAnswers = {
  startingPoint: "",
  focusArea: "",
  minutesAvailable: "",
};

const MINUTES_AVAILABLE_OPTIONS: QuestionChoice[] = [
  { value: "5-10", label: "5–10 minutes" },
  { value: "15-20", label: "15–20 minutes" },
  { value: "30+", label: "30 minutes or more" },
];

function getPersonalizationQuestions(goalTitle: string, category: GoalCategory): PersonalizationQuestion[] {
  const title = goalTitle.toLowerCase();
  const isLanguageGoal = category === "language" || /english|inggris|bahasa|language|vocabulary|speaking|speak|fluent|fasih|spanish|spanyol|japanese|jepang|mandarin|chinese|french|prancis|german|jerman|korean|korea|italian|italia|arabic|arab/i.test(title);
  const isFitnessGoal = category === "fitness" || (category === "other" && /weight|fitness|workout|exercise|olahraga|lari|kebugaran|berat badan|marathon|muscle|gym|running|\brun\b|\bfit\b/i.test(title));
  const isCreativeGoal = category === "creativity" || (category === "other" && /draw|paint|music|design|creative|content creator|menulis|melukis|menggambar|musik|guitar|piano|photography/i.test(title));
  const isSkillGoal = category === "skills" || category === "learning" || (category === "other" && /code|coding|developer|programming|pemrograman|ngoding|learn|study|belajar|skill/i.test(title));
  if (isLanguageGoal) {
    const languageName = /english|inggris/i.test(title) ? "English"
      : /spanish|spanyol/i.test(title) ? "Spanish"
        : /japanese|jepang/i.test(title) ? "Japanese"
          : /mandarin|chinese|tiongkok/i.test(title) ? "Mandarin"
            : /french|prancis/i.test(title) ? "French"
              : /german|jerman/i.test(title) ? "German"
                : /korean|korea/i.test(title) ? "Korean"
                  : /italian|italia/i.test(title) ? "Italian"
                    : /arabic|arab/i.test(title) ? "Arabic"
                : "the language you are learning";
    return [
      {
        key: "startingPoint",
        label: languageName === "the language you are learning"
          ? "What is your current level in the language you are learning?"
          : `What is your current ${languageName} level?`,
        options: [
          { value: "beginner", label: "Beginner (A1)" },
          { value: "elementary", label: "Elementary (A2)" },
          { value: "intermediate", label: "Intermediate (B1–B2)" },
          { value: "advanced", label: "Advanced (C1+)" },
        ],
      },
      {
        key: "focusArea",
        label: "Which skill do you want to focus on?",
        options: [
          { value: "speaking", label: "Speaking" },
          { value: "listening", label: "Listening" },
          { value: "reading", label: "Reading" },
          { value: "writing", label: "Writing" },
        ],
      },
    ];
  }

  if (isFitnessGoal) {
    return [
      {
        key: "startingPoint",
        label: "How active are you right now?",
        options: [
          { value: "beginner", label: "I am just getting started" },
          { value: "intermediate", label: "I exercise sometimes" },
          { value: "advanced", label: "I exercise regularly" },
        ],
      },
      {
        key: "focusArea",
        label: "What would you like to focus on?",
        options: [
          { value: "strength", label: "Strength" },
          { value: "endurance", label: "Endurance" },
          { value: "mobility", label: "Mobility" },
          { value: "consistency", label: "Building consistency" },
        ],
      },
    ];
  }

  return [
    {
      key: "startingPoint",
      label: "How much experience do you have with this goal?",
      options: [
        { value: "beginner", label: "I am just getting started" },
        { value: "intermediate", label: "I have some experience" },
        { value: "advanced", label: "I am experienced" },
      ],
    },
    {
      key: "focusArea",
      label: isCreativeGoal ? "What would you like to work on?" : "What would help you move forward?",
      options: isCreativeGoal
        ? [
            { value: "fundamentals", label: "Learn the fundamentals" },
            { value: "develop-style", label: "Develop my style" },
            { value: "complete-projects", label: "Finish creative projects" },
            { value: "consistency", label: "Build a consistent practice" },
          ]
        : isSkillGoal
          ? [
              { value: "fundamentals", label: "Learn the fundamentals" },
              { value: "practice", label: "Practice the core skill" },
              { value: "small-project", label: "Apply it in a small project" },
              { value: "consistency", label: "Build a consistent practice" },
            ]
          : [
              { value: "fundamentals", label: "Learn the basics" },
              { value: "practice", label: "Practice the main action" },
              { value: "small-project", label: "Complete a small milestone" },
              { value: "consistency", label: "Build a consistent routine" },
            ],
    },
  ];
}

export default function AddGoalPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [showSuccess, setShowSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [suggestingHabits, setSuggestingHabits] = useState(false);

  // Step 1 state
  const [customGoal, setCustomGoal] = useState("");
  const [selectedGoal, setSelectedGoal] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<GoalCategory>("other");
  const [selectedPeriod, setSelectedPeriod] = useState<GoalPeriod | null>(null);

  // Step 2 state
  const [availableHabits, setAvailableHabits] = useState<Habit[]>([]);
  const [selectedHabits, setSelectedHabits] = useState<Habit[]>([]);
  const [suggestionsContext, setSuggestionsContext] = useState("");
  const [personalizationContext, setPersonalizationContext] = useState("");
  const [personalizationAnswers, setPersonalizationAnswers] = useState<PersonalizationFormAnswers>(EMPTY_PERSONALIZATION_ANSWERS);

  // Step 3 state
  const [habitSettings, setHabitSettings] = useState<Record<string, Habit>>({});
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [targetDate, setTargetDate] = useState("");
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [notificationPreference, setNotificationPreference] = useState<
    "all" | "important" | "none"
  >("all");

  // Step 5 state
  const [reviewData, setReviewData] = useState<Goal | null>(null);

  // Calculate target date when period is selected
  useEffect(() => {
    if (selectedPeriod && startDate) {
      const start = new Date(startDate);
      const periodDays: Record<GoalPeriod, number> = {
        "1month": 30,
        "3months": 90,
        "6months": 180,
        "1year": 365,
      };
      const target = new Date(start.getTime() + periodDays[selectedPeriod] * 24 * 60 * 60 * 1000);
      setTargetDate(target.toISOString().split("T")[0]);
    }
  }, [selectedPeriod, startDate]);

  const handleStep1Continue = () => {
    const goalTitle = selectedGoal || customGoal;
    if (!goalTitle || !selectedPeriod) return;

    const context = `${selectedCategory}:${goalTitle.trim()}`;
    if (personalizationContext !== context) {
      setPersonalizationAnswers(EMPTY_PERSONALIZATION_ANSWERS);
      setPersonalizationContext(context);
      setSuggestionsContext("");
      setAvailableHabits([]);
      setSelectedHabits([]);
      setHabitSettings({});
    }
    setCurrentStep(2);
  };

  const handleStep2Continue = async () => {
    const goalTitle = selectedGoal || customGoal;
    const { startingPoint, focusArea, minutesAvailable } = personalizationAnswers;
    if (!goalTitle || !startingPoint || !focusArea || !minutesAvailable || suggestingHabits) return;

    const answers: HabitSuggestionAnswers = { startingPoint, focusArea, minutesAvailable };
    const context = `${selectedCategory}:${goalTitle.trim()}:${JSON.stringify(answers)}`;
    if (suggestionsContext === context) {
      setCurrentStep(3);
      return;
    }

    setSuggestingHabits(true);
    try {
      const suggestions = await goalService.getRecommendedHabitSuggestions(goalTitle, selectedCategory, answers);
      setAvailableHabits(suggestions);
      setSelectedHabits([]);
      setSuggestionsContext(context);
      setCurrentStep(3);
    } finally {
      setSuggestingHabits(false);
    }
  };

  const handleStep3Continue = () => {
    if (selectedHabits.length > 0) {
      const settings: Record<string, Habit> = {};
      selectedHabits.forEach((habit) => {
        settings[habit.id] = habit;
      });
      setHabitSettings(settings);
      setCurrentStep(4);
    }
  };

  const handleStep4Continue = () => {
    const goalTitle = selectedGoal || customGoal;
    const review: Goal = {
      id: Date.now().toString(),
      title: goalTitle,
      category: selectedCategory,
      period: selectedPeriod!,
      progress: 0,
      habits: Object.values(habitSettings),
      startDate: new Date(startDate).toISOString(),
      targetDate: new Date(targetDate).toISOString(),
      reminderEnabled,
      notificationPreference,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setReviewData(review);
    setCurrentStep(5);
  };

  const handleSaveGoal = async () => {
    if (reviewData) {
      setSaving(true);
      setSaveError("");
      const formData: GoalFormData = {
        title: reviewData.title,
        category: reviewData.category,
        period: reviewData.period,
        selectedHabits: reviewData.habits,
        startDate: reviewData.startDate,
        targetDate: reviewData.targetDate,
        reminderEnabled: reviewData.reminderEnabled,
        notificationPreference: reviewData.notificationPreference,
      };
      try {
        await goalService.saveGoalToApi(formData);
        setShowSuccess(true);
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : "Unable to save goal.");
      } finally {
        setSaving(false);
      }
    }
  };

  const handleGoToToday = () => {
    router.push("/today");
  };

  const handleViewGoals = () => {
    router.push("/goals");
  };

  const steps = ["Goal", "Personalize", "Habits", "Schedule", "Review"];
  const goalTitle = selectedGoal || customGoal;
  const personalizationQuestions = getPersonalizationQuestions(goalTitle, selectedCategory);
  const personalizationComplete = Boolean(
    personalizationAnswers.startingPoint && personalizationAnswers.focusArea && personalizationAnswers.minutesAvailable,
  );

  return (
    <div className="min-h-screen bg-background pb-20 lg:pl-[272px]">
      <AppSidebar active="goals" prefetchTodayGoals={false} className="fixed inset-y-0 left-0 z-50 hidden lg:flex" />
      {/* Header */}
      <header className="fixed top-0 z-40 w-full border-b border-border bg-background/90 px-6 py-4 backdrop-blur-xl md:px-10 lg:left-[272px] lg:w-[calc(100%-272px)]">
        <div className="max-w-3xl mx-auto flex items-center gap-4">
          <button
            disabled={suggestingHabits}
            onClick={() => {
              if (currentStep > 1) {
                setCurrentStep(currentStep - 1);
              } else {
                router.back();
              }
            }}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-foreground" />
          </button>
          <h1 className="text-2xl font-bold text-foreground">Add Goal</h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="mt-24 px-6 md:px-10 max-w-3xl mx-auto">
        <StepIndicator currentStep={currentStep} totalSteps={4} steps={steps} />

        {/* Step 1: Choose Goal */}
        {currentStep === 1 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold text-foreground mb-2">
                What do you want to achieve?
              </h2>
              <p className="text-foreground/60">
                Choose a suggestion or write your own goal.
              </p>
            </div>

            {/* Custom Goal Input */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Your Goal
              </label>
              <input
                type="text"
                value={customGoal}
                onChange={(e) => {
                  setCustomGoal(e.target.value);
                  setSelectedGoal(null);
                }}
                placeholder="e.g., Learn Guitar"
                className="w-full px-4 py-3 border border-border rounded-xl focus:outline-none focus:border-primary bg-surface text-foreground"
              />
            </div>

            {/* Suggestions */}
            <div>
              <p className="text-sm font-semibold text-foreground/60 mb-3">
                Or choose from suggestions:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {GOAL_SUGGESTIONS.map((suggestion) => (
                  <GoalSuggestionChip
                    key={suggestion}
                    label={suggestion}
                    isSelected={selectedGoal === suggestion}
                    onClick={() => {
                      setSelectedGoal(suggestion);
                      setCustomGoal("");
                    }}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="mb-3 text-sm font-semibold text-foreground/60">
                Goal category
              </p>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {goalCategories.map((category) => (
                  <button
                    key={category.value}
                    type="button"
                    onClick={() => setSelectedCategory(category.value)}
                    className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-all ${
                      selectedCategory === category.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-surface text-foreground hover:border-primary/40"
                    }`}
                  >
                    {category.label}
                  </button>
                ))}
              </div>
            </div>

            {/* AI Coach Option */}
            <div className="rounded-[20px] border-2 border-primary/20 bg-primary/5 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-white shadow-md">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">Talk to AI Coach</h3>
                  <p className="text-xs text-foreground/60 leading-relaxed">Don&apos;t know what goals or habits fit you? Discuss with our AI Coach.</p>
                </div>
              </div>
              <button
                onClick={() => router.push("/coach?intent=create_goal")}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-primary/20 px-4 py-3 text-sm font-bold text-primary shadow-sm transition hover:bg-primary/5 active:scale-[0.98]"
              >
                Discuss with AI Coach
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Period Selector */}
            <div>
              <p className="text-sm font-semibold text-foreground/60 mb-3">
                How long do you want to achieve this goal?
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {PERIODS.map((period) => (
                  <button
                    key={period.value}
                    onClick={() => setSelectedPeriod(period.value)}
                    className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                      selectedPeriod === period.value
                        ? "bg-primary text-white"
                        : "bg-surface border-2 border-border text-foreground hover:border-primary"
                    }`}
                  >
                    {period.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Continue Button */}
            <div className="flex gap-3">
              <button
                onClick={() => router.back()}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-border text-foreground font-bold hover:bg-muted transition-all"
              >
                Back
              </button>
              <button
                onClick={handleStep1Continue}
                disabled={
                  (!selectedGoal && !customGoal) || !selectedPeriod
                }
                className={`flex-1 px-4 py-3 rounded-xl font-bold transition-all ${
                  selectedGoal && selectedPeriod || customGoal && selectedPeriod
                    ? "bg-primary text-white hover:bg-primary/90"
                    : "bg-muted text-foreground/60 cursor-not-allowed"
                }`}
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Personalize suggestions */}
        {currentStep === 2 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold text-foreground mb-2">
                Personalize Your Goal
              </h2>
              <p className="text-foreground/60">
                A few quick answers help us suggest habits that fit your starting point.
              </p>
              <div className="mt-4 p-4 bg-surface border border-border rounded-lg">
                <p className="font-semibold text-foreground">
                  {goalTitle}
                </p>
                <p className="mt-1 text-xs font-medium uppercase tracking-[0.16em] text-primary/80">
                  {selectedCategory}
                </p>
              </div>
            </div>

            <div className="space-y-5">
              {personalizationQuestions.map((question) => (
                <div key={question.key}>
                  <label htmlFor={`goal-answer-${question.key}`} className="mb-2 block text-sm font-semibold text-foreground">
                    {question.label}
                  </label>
                  <select
                    id={`goal-answer-${question.key}`}
                    value={personalizationAnswers[question.key]}
                    onChange={(event) => setPersonalizationAnswers((current) => ({
                      ...current,
                      [question.key]: event.target.value,
                    }))}
                    className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-foreground focus:border-primary focus:outline-none"
                  >
                    <option value="" disabled>Choose an answer</option>
                    {question.options.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              ))}

              <div>
                <label htmlFor="goal-answer-minutes" className="mb-2 block text-sm font-semibold text-foreground">
                  How much time can you spend on each habit per day?
                </label>
                <select
                  id="goal-answer-minutes"
                  value={personalizationAnswers.minutesAvailable}
                  onChange={(event) => setPersonalizationAnswers((current) => ({
                    ...current,
                    minutesAvailable: event.target.value as PersonalizationFormAnswers["minutesAvailable"],
                  }))}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-foreground focus:border-primary focus:outline-none"
                >
                  <option value="" disabled>Choose an answer</option>
                  {MINUTES_AVAILABLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Continue Button */}
            <div className="flex gap-3">
              <button
                onClick={() => setCurrentStep(1)}
                disabled={suggestingHabits}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-border text-foreground font-bold hover:bg-muted transition-all"
              >
                Back
              </button>
              <button
                onClick={handleStep2Continue}
                disabled={!personalizationComplete || suggestingHabits}
                className={`flex-1 px-4 py-3 rounded-xl font-bold transition-all ${
                  personalizationComplete
                    ? "bg-primary text-white hover:bg-primary/90"
                    : "bg-muted text-foreground/60 cursor-not-allowed"
                }`}
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Habit Breakdown */}
        {currentStep === 3 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold text-foreground mb-2">AI Habit Breakdown</h2>
              <p className="text-foreground/60">GoalPath recommends small habits based on your goal and answers.</p>
              <div className="mt-4 rounded-lg border border-border bg-surface p-4">
                <p className="font-semibold text-foreground">{goalTitle}</p>
                <p className="mt-1 text-xs font-medium uppercase tracking-[0.16em] text-primary/80">{selectedCategory}</p>
              </div>
            </div>

            <div>
              <p className="mb-3 text-sm font-semibold text-foreground/60">Select 1 or more habits:</p>
              <div className="space-y-3">
                {availableHabits.map((habit) => (
                  <HabitSuggestionCard
                    key={habit.id}
                    habit={habit}
                    isSelected={selectedHabits.some((selected) => selected.id === habit.id)}
                    onToggle={() => {
                      const isSelected = selectedHabits.some((selected) => selected.id === habit.id);
                      setSelectedHabits((current) => isSelected
                        ? current.filter((selected) => selected.id !== habit.id)
                        : [...current, habit]);
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setCurrentStep(2)}
                className="flex-1 rounded-xl border-2 border-border px-4 py-3 font-bold text-foreground transition-all hover:bg-muted"
              >
                Back
              </button>
              <button
                onClick={handleStep3Continue}
                disabled={selectedHabits.length === 0}
                className={`flex-1 rounded-xl px-4 py-3 font-bold transition-all ${selectedHabits.length > 0 ? "bg-primary text-white hover:bg-primary/90" : "cursor-not-allowed bg-muted text-foreground/60"}`}
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Habit Settings */}
        {currentStep === 4 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold text-foreground mb-2">
                Set Your Habit Schedule
              </h2>
              <p className="text-foreground/60">
                Configure when and how often you want to do each habit.
              </p>
            </div>

            {/* Habit Settings */}
            <div className="space-y-4">
              {selectedHabits.map((habit) => (
                <HabitSettingsCard
                  key={habit.id}
                  habit={habitSettings[habit.id] || habit}
                  onUpdate={(updated) => {
                    setHabitSettings({
                      ...habitSettings,
                      [habit.id]: updated,
                    });
                  }}
                />
              ))}
            </div>

            {/* Goal Settings */}
            <div className="space-y-4 bg-surface border border-border rounded-[16px] p-6">
              <h3 className="font-bold text-foreground">Goal Settings</h3>

              {/* Start Date */}
              <div>
                <label className="text-sm font-semibold text-foreground block mb-2">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:border-primary"
                />
              </div>

              {/* Target Date */}
              <div>
                <label className="text-sm font-semibold text-foreground block mb-2">
                  Target Date
                </label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:border-primary"
                />
              </div>

              {/* Reminder Toggle */}
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-foreground">
                  Reminders
                </label>
                <button
                  onClick={() => setReminderEnabled(!reminderEnabled)}
                  className={`relative inline-flex h-6 w-11 rounded-full transition-colors ${
                    reminderEnabled ? "bg-primary" : "bg-muted"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-surface transition-transform ${
                      reminderEnabled ? "translate-x-5" : "translate-x-0.5"
                    } mt-0.5`}
                  />
                </button>
              </div>

              {/* Notification Preference */}
              <div>
                <label className="text-sm font-semibold text-foreground block mb-2">
                  Notification Preference
                </label>
                <select
                  value={notificationPreference}
                  onChange={(e) =>
                    setNotificationPreference(
                      e.target.value as "all" | "important" | "none"
                    )
                  }
                  className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:border-primary"
                >
                  <option value="all">All Notifications</option>
                  <option value="important">Important Only</option>
                  <option value="none">No Notifications</option>
                </select>
              </div>
            </div>

            {/* Continue Button */}
            <div className="flex gap-3">
              <button
                onClick={() => setCurrentStep(3)}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-border text-foreground font-bold hover:bg-muted transition-all"
              >
                Back
              </button>
              <button
                onClick={handleStep4Continue}
                className="flex-1 px-4 py-3 rounded-xl bg-primary text-white font-bold hover:bg-primary/90 transition-all"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Review */}
        {currentStep === 5 && reviewData && (
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold text-foreground mb-2">
                Review Your GoalPath
              </h2>
              <p className="text-foreground/60">
                Make sure everything looks good before saving.
              </p>
            </div>

            <ReviewGoalCard goal={reviewData} />

            {/* Continue Button */}
            <div className="flex gap-3">
              <button
                onClick={() => setCurrentStep(4)}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-border text-foreground font-bold hover:bg-muted transition-all"
              >
                Back
              </button>
              {saveError && <p className="rounded-xl bg-coral/10 px-4 py-3 text-sm font-semibold text-coral">{saveError}</p>}
              <button
                onClick={handleSaveGoal}
                disabled={saving}
                className="flex-1 px-4 py-3 rounded-xl bg-primary text-white font-bold hover:bg-primary/90 transition-all disabled:cursor-not-allowed disabled:opacity-60"
              >
                Save Goal
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Success Modal */}
      <SuccessModal
        isOpen={showSuccess}
        onGoToToday={handleGoToToday}
        onViewGoals={handleViewGoals}
      />
    </div>
  );
}
