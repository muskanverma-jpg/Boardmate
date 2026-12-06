export type SubjectColorKey = 'blue' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'teal';

export type ImportantDateCategory =
  | 'practical'
  | 'preboard'
  | 'admit_card'
  | 'result'
  | 'other';

export interface StudentProfile {
  name: string;
  grade: '10' | '11' | '12';
  board: 'CBSE' | 'ICSE' | 'ISC' | 'State Board';
  stream: 'General (Class 10)' | 'Science (PCM)' | 'Science (PCB)' | 'Commerce' | 'Humanities';
  targetPercentage: number;
  dailyStudyHoursGoal: number;
  theme: 'light' | 'dark';
}

export interface Exam {
  id: string;
  subject: string;
  code?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  durationMinutes: number;
  venue?: string;
  notes?: string;
  reminderEnabled: boolean;
}

export interface ImportantDate {
  id: string;
  title: string;
  category: ImportantDateCategory;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  notes?: string;
  completed: boolean;
  reminderEnabled: boolean;
}

export interface Chapter {
  id: string;
  title: string;
  targetDate: string; // YYYY-MM-DD
  completed: boolean;
  completedAt?: string;
  priority: 'high' | 'medium' | 'low';
}

export interface Subject {
  id: string;
  name: string;
  color: SubjectColorKey;
  chapters: Chapter[];
}

export interface StudyTask {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  subjectName: string;
  chapterId?: string;
  durationMinutes: number;
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  source: 'auto' | 'custom';
  completedAt?: string;
}

export interface RevisionNote {
  id: string;
  subjectName: string;
  title: string;
  content: string;
  isImportantTopic: boolean;
  updatedAt: string;
}

export interface StudySessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  subjectName: string;
  minutes: number;
  type: 'pomodoro' | 'task' | 'manual';
  timestamp: string;
}

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
  soundEnabled: boolean;
}

export interface NotificationSettings {
  browserNotificationsEnabled: boolean;
  examReminders: boolean;
  examLeadDays: number;
  importantDateReminders: boolean;
  importantDateLeadDays: number;
  dailyStudyReminder: boolean;
  dailyStudyReminderTime: string;
  dismissedAlertIds: string[];
}

export interface BoardMateState {
  version: number;
  profile: StudentProfile;
  exams: Exam[];
  importantDates: ImportantDate[];
  subjects: Subject[];
  studyTasks: StudyTask[];
  notes: RevisionNote[];
  studyLogs: StudySessionLog[];
  pomodoro: PomodoroSettings;
  notifications: NotificationSettings;
}

export type MainTab = 'dashboard' | 'exams' | 'study' | 'calendar' | 'profile';

export type ExamSubTab = 'exams' | 'dates' | 'syllabus' | 'notes';
export type StudySubTab = 'plan' | 'pomodoro' | 'analytics';
export type ProfileSubTab = 'overview' | 'notifications' | 'data';

export interface SmartAlert {
  id: string;
  severity: 'urgent' | 'warning' | 'info';
  type: 'close_exams' | 'overdue_chapter' | 'approaching_deadline' | 'exam_soon' | 'important_date';
  title: string;
  description: string;
  actionTab?: MainTab;
  actionSubTab?: ExamSubTab | StudySubTab;
  date?: string;
}
