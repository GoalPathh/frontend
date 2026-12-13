import { apiRequest } from "./api";
import { Goal, GoalCategory, GoalFormData, Habit, normalizeTimeRange, StoredTimeRange } from "./types";

export type HabitSuggestionAnswers = {
  startingPoint: string;
  focusArea: string;
  minutesAvailable: "5-10" | "15-20" | "30+";
};

export type ApiHabit = {
  id: string;
  title: string;
  duration: number;
  difficulty: Habit["difficulty"];
  time_range: StoredTimeRange;
  reminder_time: string | null;
  active_days: string[] | null;
  priority: Habit["schedule"]["priority"];
  created_at: string;
};

export type ApiGoal = {
  id: string;
  title: string;
  category: Goal["category"];
  period: Goal["period"];
  progress: number | string;
  habits?: ApiHabit[];
  start_date: string;
  target_date: string;
  reminder_enabled: boolean;
  notification_preference: Goal["notificationPreference"];
  created_at: string;
  updated_at: string;
};

type ApiGoalDashboardGoal = ApiGoal & {
  totalMinutes?: number;
  status?: "On Track" | "Behind Schedule" | "At Risk";
  daysLeft?: number | null;
  milestoneCount?: number;
  completedMilestoneCount?: number;
};

type ApiGoalDashboardResponse = {
  summary: GoalDashboard["summary"];
  strongestGoal: ApiGoalDashboardGoal | null;
  goals: ApiGoalDashboardGoal[];
};

export type GoalDashboardGoal = Goal & {
  totalMinutes: number;
  status: "On Track" | "Behind Schedule" | "At Risk";
  daysLeft: number | null;
  milestoneCount: number;
  completedMilestoneCount: number;
};

export type GoalDashboard = {
  summary: {
    activeGoals: number;
    totalHabits: number;
    totalMinutes: number;
    averageProgress: number;
    atRiskGoals: number;
    completedMilestones: number;
  };
  strongestGoal: GoalDashboardGoal | null;
  goals: GoalDashboardGoal[];
};

const starterHabitSuggestions: Record<string, Habit[]> = {
  lose: [
    {
      id: "starter-habit-4",
      title: "Walk 20 minutes",
      duration: 20,
      difficulty: "easy",
      schedule: { timeRange: "morning", activeDays: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"], priority: "high" },
      createdAt: new Date().toISOString(),
    },
    {
      id: "starter-habit-5",
      title: "Drink 2L water",
      duration: 5,
      difficulty: "easy",
      schedule: { timeRange: "anytime", activeDays: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"], priority: "high" },
      createdAt: new Date().toISOString(),
    },
    {
      id: "starter-habit-6",
      title: "Track daily meals",
      duration: 10,
      difficulty: "medium",
      schedule: { timeRange: "noon", activeDays: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"], priority: "medium" },
      createdAt: new Date().toISOString(),
    },
  ],
  coding: [
    {
      id: "starter-habit-7",
      title: "Code for 30 minutes",
      duration: 30,
      difficulty: "hard",
      schedule: { timeRange: "afternoon", activeDays: ["mon", "tue", "wed", "thu", "fri"], priority: "high" },
      createdAt: new Date().toISOString(),
    },
    {
      id: "starter-habit-8",
      title: "Solve 1 coding problem",
      duration: 25,
      difficulty: "medium",
      schedule: { timeRange: "afternoon", activeDays: ["mon", "tue", "wed", "thu", "fri"], priority: "high" },
      createdAt: new Date().toISOString(),
    },
    {
      id: "starter-habit-9",
      title: "Review yesterday's notes",
      duration: 15,
      difficulty: "easy",
      schedule: { timeRange: "morning", activeDays: ["mon", "tue", "wed", "thu", "fri"], priority: "medium" },
      createdAt: new Date().toISOString(),
    },
  ],
};

function isIndonesianGoal(goalTitle: string): boolean {
  return /\b(bahasa|belajar|ingin|pengen|mau|bisa|latihan|hafal|kosakata|meningkatkan|menjadi|jago|lancar|berbicara|bicara|ngomong|membaca|menulis|olahraga|turun|menurunkan|menambah|kebugaran|buku|lari|menguasai|kuasai|bikin|buat|saya|aku)\b/i.test(goalTitle);
}

function getTargetLanguage(goalTitle: string, indonesian: boolean): string {
  const languages: Array<{ pattern: RegExp; en: string; id: string }> = [
    { pattern: /english|inggris/i, en: "English", id: "bahasa Inggris" },
    { pattern: /spanish|spanyol/i, en: "Spanish", id: "bahasa Spanyol" },
    { pattern: /japanese|jepang/i, en: "Japanese", id: "bahasa Jepang" },
    { pattern: /mandarin|chinese|tiongkok/i, en: "Mandarin", id: "bahasa Mandarin" },
    { pattern: /french|prancis/i, en: "French", id: "bahasa Prancis" },
    { pattern: /german|jerman/i, en: "German", id: "bahasa Jerman" },
    { pattern: /korean|korea/i, en: "Korean", id: "bahasa Korea" },
    { pattern: /italian|italia/i, en: "Italian", id: "bahasa Italia" },
    { pattern: /arabic|arab/i, en: "Arabic", id: "bahasa Arab" },
  ];
  const match = languages.find(({ pattern }) => pattern.test(goalTitle));
  return match ? (indonesian ? match.id : match.en) : (indonesian ? "bahasa asing" : "the target language");
}

function buildGenericHabitSuggestions(goalTitle: string): Habit[] {
  const normalizedTitle = goalTitle.trim() || "your goal";
  const now = new Date().toISOString();
  const indonesian = isIndonesianGoal(normalizedTitle);

  return [
    {
      id: "starter-generic-1",
      title: indonesian
        ? `Latih kemampuan utama untuk ${normalizedTitle} selama 15 menit`
        : `Practice the core skill for ${normalizedTitle} for 15 minutes`,
      duration: 15,
      difficulty: "easy",
      schedule: { timeRange: "anytime", activeDays: ["mon", "tue", "wed", "thu", "fri"], priority: "high" },
      createdAt: now,
    },
    {
      id: "starter-generic-2",
      title: indonesian
        ? `Selesaikan satu hasil kecil untuk ${normalizedTitle}`
        : `Complete one small deliverable for ${normalizedTitle}`,
      duration: 10,
      difficulty: "easy",
      schedule: { timeRange: "noon", activeDays: ["mon", "wed", "fri", "sun"], priority: "medium" },
      createdAt: now,
    },
    {
      id: "starter-generic-3",
      title: indonesian
        ? `Catat satu hal yang dipelajari saat mengejar ${normalizedTitle}`
        : `Write down one thing you learned while working on ${normalizedTitle}`,
      duration: 10,
      difficulty: "medium",
      schedule: { timeRange: "morning", activeDays: ["mon", "tue", "thu", "sat"], priority: "medium" },
      createdAt: now,
    },
  ];
}

function buildLanguageHabitSuggestions(goalTitle: string): Habit[] {
  const indonesian = isIndonesianGoal(goalTitle);
  const now = new Date().toISOString();
  const everyDay = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

  return [
    {
      id: "starter-language-vocabulary",
      title: indonesian
        ? "20 kosakata baru per hari: hafalkan dan pakai 3 dalam kalimat"
        : "Learn 20 new words a day; use three in example sentences",
      duration: 20,
      difficulty: "medium",
      schedule: { timeRange: "anytime", activeDays: everyDay, priority: "high" },
      createdAt: now,
    },
    {
      id: "starter-language-speaking",
      title: indonesian
        ? "Rekam diri berbicara selama 1 menit setiap hari"
        : "Record yourself speaking for one minute each day",
      duration: 5,
      difficulty: "easy",
      schedule: { timeRange: "anytime", activeDays: everyDay, priority: "high" },
      createdAt: now,
    },
    {
      id: "starter-language-listening",
      title: indonesian
        ? "Dengarkan audio 5 menit dan catat 3 frasa yang kamu dengar"
        : "Listen to a five-minute clip and note three phrases you hear",
      duration: 10,
      difficulty: "easy",
      schedule: { timeRange: "anytime", activeDays: ["mon", "tue", "wed", "thu", "fri"], priority: "medium" },
      createdAt: now,
    },
  ];
}

function buildPersonalizedLanguageSuggestions(goalTitle: string, answers: HabitSuggestionAnswers): Habit[] {
  const indonesian = isIndonesianGoal(goalTitle);
  const targetLanguage = getTargetLanguage(goalTitle, indonesian);
  const level = answers.startingPoint === "elementary"
    ? (indonesian ? "dasar" : "elementary")
    : answers.startingPoint === "intermediate"
      ? (indonesian ? "menengah" : "intermediate")
      : answers.startingPoint === "advanced"
        ? (indonesian ? "lanjutan" : "advanced")
        : (indonesian ? "pemula" : "beginner");
  const focusTasks: Record<string, { en: string[]; id: string[] }> = {
    speaking: { en: ["say five sentences about a familiar topic", "record a one-minute answer", "repeat three phrases aloud"], id: ["ucapkan lima kalimat tentang topik yang familiar", "rekam jawaban selama satu menit", "ulangi tiga frasa dengan suara lantang"] },
    listening: { en: ["listen to a short clip and note three phrases", "listen again and write the main idea", "repeat one phrase from the clip"], id: ["dengarkan audio pendek dan catat tiga frasa", "dengarkan ulang lalu tulis gagasan utamanya", "ulangi satu frasa dari audio"] },
    reading: { en: ["read a short text and mark five useful words", "summarize a passage in three sentences", "read a passage aloud and explain its main idea"], id: ["baca teks pendek dan tandai lima kata berguna", "rangkum bacaan dalam tiga kalimat", "baca teks dengan suara lantang lalu jelaskan intinya"] },
    writing: { en: ["write five sentences about a familiar topic", "rewrite a paragraph using three new words", "edit one grammar point in yesterday's writing"], id: ["tulis lima kalimat tentang topik yang familiar", "tulis ulang paragraf dengan tiga kata baru", "perbaiki satu tata bahasa dari tulisan kemarin"] },
  };
  const selectedTasks = focusTasks[answers.focusArea] ?? focusTasks.speaking!;
  const baseHabits = buildLanguageHabitSuggestions(goalTitle);
  const minutes = answers.minutesAvailable === "30+" ? [20, 15, 15] : answers.minutesAvailable === "15-20" ? [15, 10, 15] : [10, 5, 10];
  const difficulty: Habit["difficulty"] = answers.startingPoint === "beginner" || answers.startingPoint === "elementary"
    ? "easy"
    : answers.startingPoint === "advanced"
      ? "hard"
      : "medium";

  return baseHabits.map((habit, index) => ({
    ...habit,
    title: indonesian
      ? `Latihan ${targetLanguage} tingkat ${level}: ${selectedTasks.id[index]}`
      : `Practice ${level}-level ${targetLanguage}: ${selectedTasks.en[index]}`,
    duration: minutes[index]!,
    difficulty,
  }));
}

function buildPersonalizedFitnessSuggestions(goalTitle: string, answers: HabitSuggestionAnswers): Habit[] {
  const indonesian = isIndonesianGoal(goalTitle);
  const tasks: Record<string, { en: string[]; id: string[] }> = {
    strength: {
      en: ["Complete two sets of 8 bodyweight squats", "Do two sets of 8 incline push-ups", "Complete a short strength circuit and log your reps"],
      id: ["Lakukan 2 set squat tanpa beban, masing-masing 8 kali", "Lakukan 2 set incline push-up, masing-masing 8 kali", "Selesaikan latihan kekuatan singkat dan catat repetisinya"],
    },
    endurance: {
      en: ["Take a brisk walk and keep a comfortable pace", "Alternate 2 minutes of brisk walking with 1 minute easy", "Complete a steady walk or jog and record the distance"],
      id: ["Jalan cepat dengan tempo yang nyaman", "Selang-seling 2 menit jalan cepat dan 1 menit santai", "Jalan atau joging dengan tempo stabil lalu catat jaraknya"],
    },
    mobility: {
      en: ["Stretch your hips, calves, and shoulders", "Do a short mobility flow for hips and upper back", "Complete a full-body mobility routine and note tight areas"],
      id: ["Lakukan peregangan pinggul, betis, dan bahu", "Lakukan rangkaian mobilitas pinggul dan punggung atas", "Selesaikan rutinitas mobilitas seluruh tubuh dan catat bagian yang kaku"],
    },
    consistency: {
      en: ["Take a short walk and mark it complete", "Do your chosen workout at the same time today", "Finish a planned workout and record how it felt"],
      id: ["Jalan kaki sebentar lalu tandai selesai", "Lakukan latihan pilihanmu pada waktu yang sama hari ini", "Selesaikan latihan terencana dan catat rasanya"],
    },
  };
  const level = answers.startingPoint === "advanced" ? "advanced" : answers.startingPoint === "intermediate" ? "intermediate" : "beginner";
  const levelPrefix = {
    beginner: { en: "Keep the effort light: ", id: "Mulai dengan intensitas ringan: " },
    intermediate: { en: "Use a steady pace: ", id: "Jaga tempo tetap stabil: " },
    advanced: { en: "Increase the challenge safely: ", id: "Tambah tantangan dengan aman: " },
  }[level];
  const selectedTasks = tasks[answers.focusArea] ?? tasks.consistency!;
  const durations = answers.minutesAvailable === "5-10" ? [5, 8, 10] : answers.minutesAvailable === "15-20" ? [10, 15, 20] : [15, 20, 25];
  const difficulty: Habit["difficulty"] = level === "beginner" ? "easy" : level === "advanced" ? "hard" : "medium";
  const now = new Date().toISOString();

  return durations.map((duration, index) => ({
    id: `starter-fitness-${answers.focusArea}-${index + 1}`,
    title: indonesian ? `${levelPrefix.id}${selectedTasks.id[index]}` : `${levelPrefix.en}${selectedTasks.en[index]}`,
    duration,
    difficulty,
    schedule: { timeRange: "anytime", activeDays: ["mon", "tue", "wed", "thu", "fri"], priority: index === 0 ? "high" : "medium" },
    createdAt: now,
  }));
}

type SuggestedHabit = {
  title: string;
  duration_minutes: number;
  difficulty: Habit["difficulty"];
  active_days: string[];
};

function personalizeSuggestions(habits: Habit[], goalTitle: string, answers?: HabitSuggestionAnswers): Habit[] {
  if (!answers) return habits;
  const maxMinutes = { "5-10": 10, "15-20": 20, "30+": 30 }[answers.minutesAvailable];
  const difficulty: Habit["difficulty"] = answers.startingPoint === "beginner" || answers.startingPoint === "elementary"
    ? "easy"
    : answers.startingPoint === "advanced"
      ? "hard"
      : "medium";

  return habits.map((habit, index) => {
    const duration = Math.min(habit.duration, maxMinutes);
    let title = habit.title.replace(/\b\d+(?=\s*(?:minutes?|min|menit)\b)/gi, String(duration));
    if (index === 0 && answers.focusArea) {
      const focus = answers.focusArea.replaceAll("-", " ");
      title = isIndonesianGoal(goalTitle) ? `${title} dengan fokus ${focus}` : `${title}, focusing on ${focus}`;
    }
    return { ...habit, title, duration, difficulty };
  });
}

export function mapApiGoal(row: ApiGoal): Goal {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    period: row.period,
    progress: Number(row.progress) || 0,
    habits: (row.habits ?? []).map((habit) => ({
      id: habit.id,
      title: habit.title,
      duration: habit.duration,
      difficulty: habit.difficulty,
      schedule: {
        timeRange: normalizeTimeRange(habit.time_range),
        reminderTime: habit.reminder_time ?? undefined,
        activeDays: habit.active_days ?? [],
        priority: habit.priority,
      },
      createdAt: habit.created_at,
    })),
    startDate: row.start_date,
    targetDate: row.target_date,
    reminderEnabled: row.reminder_enabled,
    notificationPreference: row.notification_preference,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapDashboardGoal(row: ApiGoalDashboardGoal): GoalDashboardGoal {
  return {
    ...mapApiGoal(row),
    totalMinutes: Number(row.totalMinutes ?? 0),
    status: row.status ?? "On Track",
    daysLeft: typeof row.daysLeft === "number" ? row.daysLeft : null,
    milestoneCount: Number(row.milestoneCount ?? 0),
    completedMilestoneCount: Number(row.completedMilestoneCount ?? 0),
  };
}

export function mapApiDashboard(data: ApiGoalDashboardResponse): GoalDashboard {
  return {
    summary: data.summary,
    strongestGoal: data.strongestGoal ? mapDashboardGoal(data.strongestGoal) : null,
    goals: (data.goals ?? []).map(mapDashboardGoal),
  };
}

export const goalCategories: Array<{ label: string; value: GoalCategory }> = [
  { label: "Language", value: "language" },
  { label: "Fitness", value: "fitness" },
  { label: "Skills", value: "skills" },
  { label: "Creativity", value: "creativity" },
  { label: "Learning", value: "learning" },
  { label: "Other", value: "other" },
];

export const goalService = {
  async getGoalsFromApi(): Promise<Goal[]> {
    const rows = await apiRequest<ApiGoal[]>("/goals");
    return rows.map(mapApiGoal);
  },

  async getGoalFromApi(id: string): Promise<Goal> {
    const row = await apiRequest<ApiGoal>(`/goals/${id}`);
    return mapApiGoal(row);
  },

  async getDashboard(): Promise<GoalDashboard> {
    const data = await apiRequest<ApiGoalDashboardResponse>("/goals/dashboard");
    return mapApiDashboard(data);
  },

  async saveGoalToApi(formData: GoalFormData): Promise<Goal> {
    const row = await apiRequest<ApiGoal>("/goals", {
      method: "POST",
      body: JSON.stringify({ ...formData, progress: 0 }),
    });
    return mapApiGoal(row);
  },

  async updateGoalFromApi(
    id: string,
    update: Partial<Pick<Goal, "title" | "category" | "period" | "startDate" | "targetDate" | "reminderEnabled" | "notificationPreference">>,
  ): Promise<Goal> {
    const row = await apiRequest<ApiGoal>(`/goals/${id}`, {
      method: "PATCH",
      body: JSON.stringify(update),
    });
    return mapApiGoal(row);
  },

  async deleteGoalFromApi(id: string) {
    return apiRequest<void>(`/goals/${id}`, { method: "DELETE" });
  },

  getHabitSuggestions(goalTitle: string, category: GoalCategory = "other", answers?: HabitSuggestionAnswers): Habit[] {
    const lower = goalTitle.toLowerCase();
    if (category === "language" || /english|inggris|bahasa|language|vocabulary|vocab|speaking|speak|spanish|spanyol|japanese|jepang|mandarin|chinese|french|prancis|german|jerman|korean|korea|italian|italia|arabic|arab|fasih|fluent/i.test(lower)) {
      return answers ? buildPersonalizedLanguageSuggestions(goalTitle, answers) : buildLanguageHabitSuggestions(goalTitle);
    }
    if (category === "fitness" || /lose|weight|fitness|workout|exercise|olahraga|lari|kebugaran|berat badan|marathon|muscle|gym|running|\brun\b|\bfit\b/i.test(lower)) {
      if (answers) return buildPersonalizedFitnessSuggestions(goalTitle, answers);
      const titles = isIndonesianGoal(goalTitle)
        ? ["Jalan cepat selama 20 menit", "Minum 2 liter air", "Catat makanan yang dikonsumsi hari ini"]
        : starterHabitSuggestions.lose.map((habit) => habit.title);
      return personalizeSuggestions(starterHabitSuggestions.lose.map((habit, index) => ({ ...habit, title: titles[index]! })), goalTitle, answers);
    }
    if (/code|coding|developer|pemrograman|ngoding/i.test(lower)) {
      const titles = isIndonesianGoal(goalTitle)
        ? ["Latihan coding selama 30 menit", "Selesaikan 1 soal coding", "Ulangi catatan dari latihan kemarin"]
        : starterHabitSuggestions.coding.map((habit) => habit.title);
      return personalizeSuggestions(starterHabitSuggestions.coding.map((habit, index) => ({ ...habit, title: titles[index]! })), goalTitle, answers);
    }
    return personalizeSuggestions(buildGenericHabitSuggestions(goalTitle), goalTitle, answers);
  },

  async getRecommendedHabitSuggestions(goalTitle: string, category: GoalCategory, answers: HabitSuggestionAnswers): Promise<Habit[]> {
    try {
      const response = await apiRequest<{ habits: SuggestedHabit[] }>("/habits/suggest", {
        method: "POST",
        body: JSON.stringify({ goalTitle, category, answers }),
      });
      const createdAt = new Date().toISOString();
      return response.habits.map((habit, index) => ({
        id: `suggested-${Date.now()}-${index}`,
        title: habit.title,
        duration: habit.duration_minutes,
        difficulty: habit.difficulty,
        schedule: {
          timeRange: "anytime",
          activeDays: habit.active_days,
          priority: habit.difficulty === "hard" ? "high" : "medium",
        },
        createdAt,
      }));
    } catch (error) {
      console.warn("Habit suggestions unavailable; using local suggestions.", error);
      return goalService.getHabitSuggestions(goalTitle, category, answers);
    }
  },
};
