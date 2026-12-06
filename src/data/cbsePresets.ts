import {
  BoardMateState,
  Exam,
  ImportantDate,
  RevisionNote,
  StudentProfile,
  StudySessionLog,
  Subject,
  SubjectColorKey,
} from '../types/boardmate';

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

export function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export interface CbsePresetBundle {
  id: string;
  label: string;
  grade: '10' | '12';
  stream: StudentProfile['stream'];
  description: string;
  subjects: Array<{
    name: string;
    code: string;
    color: SubjectColorKey;
    examOffsetDays: number;
    chapters: string[];
  }>;
}

/**
 * Computes upcoming board exam cycle anchor date so presets always land in the
 * next realistic CBSE board window (Feb–Mar) or at least 35+ days ahead.
 */
function getBoardAnchorDate(now: Date): Date {
  const year = now.getFullYear();
  // CBSE main theory exams typically start mid-February
  let febAnchor = new Date(year, 1, 18); // Feb 18
  const diffDays = Math.ceil((febAnchor.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 20) {
    febAnchor = new Date(year + 1, 1, 18);
  }
  return febAnchor;
}

export const CBSE_PRESETS: CbsePresetBundle[] = [
  {
    id: 'cbse_10_standard',
    label: 'CBSE Class 10 (Core)',
    grade: '10',
    stream: 'General (Class 10)',
    description: 'English, Mathematics Standard, Science, Social Science, and Hindi Course A with NCERT chapters.',
    subjects: [
      {
        name: 'English Language & Lit.',
        code: '184',
        color: 'indigo',
        examOffsetDays: 0,
        chapters: [
          'First Flight: Prose (Ch 1–5)',
          'First Flight: Prose (Ch 6–9)',
          'First Flight: Poetry Collection',
          'Footprints Without Feet',
          'Grammar & Analytical Writing',
        ],
      },
      {
        name: 'Science',
        code: '086',
        color: 'emerald',
        examOffsetDays: 4,
        chapters: [
          'Chemical Reactions & Equations',
          'Acids, Bases and Salts',
          'Metals and Non-metals',
          'Carbon and its Compounds',
          'Life Processes',
          'Control and Coordination',
          'Light – Reflection & Refraction',
          'Electricity & Magnetic Effects',
        ],
      },
      {
        name: 'Social Science',
        code: '087',
        color: 'amber',
        examOffsetDays: 9,
        chapters: [
          'Rise of Nationalism in Europe',
          'Nationalism in India',
          'Resources and Development',
          'Power Sharing & Federalism',
          'Sectors of the Indian Economy',
          'Money and Credit',
        ],
      },
      {
        name: 'Mathematics Standard',
        code: '041',
        color: 'blue',
        examOffsetDays: 14,
        chapters: [
          'Real Numbers & Polynomials',
          'Linear Equations & Quadratics',
          'Arithmetic Progressions',
          'Triangles & Coordinate Geometry',
          'Introduction to Trigonometry',
          'Surface Areas & Volumes',
          'Statistics & Probability',
        ],
      },
      {
        name: 'Hindi Course A',
        code: '002',
        color: 'rose',
        examOffsetDays: 18,
        chapters: [
          'Kshitij – Kavya Khand',
          'Kshitij – Gadya Khand',
          'Kritika Bhag 2',
          'Vyakaran & Rachnatmak Lekhan',
        ],
      },
    ],
  },
  {
    id: 'cbse_12_pcm',
    label: 'CBSE Class 12 (Science PCM)',
    grade: '12',
    stream: 'Science (PCM)',
    description: 'English Core, Physics, Chemistry, Mathematics, and Computer Science with Class 12 NCERT units.',
    subjects: [
      {
        name: 'English Core',
        code: '301',
        color: 'indigo',
        examOffsetDays: 0,
        chapters: [
          'Flamingo: Prose (The Last Lesson – Going Places)',
          'Flamingo: Poetry Complete',
          'Vistas Supplementary Reader',
          'Unseen Comprehension & Formal Writing',
        ],
      },
      {
        name: 'Chemistry',
        code: '043',
        color: 'emerald',
        examOffsetDays: 4,
        chapters: [
          'Solutions & Electrochemistry',
          'Chemical Kinetics',
          'd and f Block Elements',
          'Coordination Compounds',
          'Haloalkanes & Haloarenes',
          'Aldehydes, Ketones & Carboxylic Acids',
          'Biomolecules',
        ],
      },
      {
        name: 'Physics',
        code: '042',
        color: 'blue',
        examOffsetDays: 6,
        chapters: [
          'Electrostatics & Capacitance',
          'Current Electricity',
          'Moving Charges & Magnetism',
          'Electromagnetic Induction & AC',
          'Ray & Wave Optics',
          'Dual Nature, Atoms & Nuclei',
          'Semiconductor Electronics',
        ],
      },
      {
        name: 'Mathematics',
        code: '041',
        color: 'amber',
        examOffsetDays: 11,
        chapters: [
          'Relations, Functions & Inverse Trig',
          'Matrices and Determinants',
          'Continuity & Differentiability',
          'Integrals & Differential Equations',
          'Vectors & 3D Geometry',
          'Linear Programming & Probability',
        ],
      },
      {
        name: 'Computer Science',
        code: '083',
        color: 'teal',
        examOffsetDays: 16,
        chapters: [
          'Python Functions & File Handling',
          'Data Structures: Stacks',
          'Computer Networks & Protocols',
          'SQL & Python-SQL Connectivity',
        ],
      },
    ],
  },
  {
    id: 'cbse_12_pcb',
    label: 'CBSE Class 12 (Science PCB)',
    grade: '12',
    stream: 'Science (PCB)',
    description: 'English Core, Physics, Chemistry, Biology, and Physical Education with NCERT chapters.',
    subjects: [
      {
        name: 'English Core',
        code: '301',
        color: 'indigo',
        examOffsetDays: 0,
        chapters: [
          'Flamingo: Prose & Poetry',
          'Vistas Supplementary Reader',
          'Reading & Creative Writing',
        ],
      },
      {
        name: 'Chemistry',
        code: '043',
        color: 'emerald',
        examOffsetDays: 4,
        chapters: [
          'Solutions & Electrochemistry',
          'Chemical Kinetics',
          'Coordination Compounds',
          'Organic Conversions & Mechanisms',
          'Biomolecules',
        ],
      },
      {
        name: 'Physics',
        code: '042',
        color: 'blue',
        examOffsetDays: 7,
        chapters: [
          'Electrostatics & Current Electricity',
          'Magnetism & EMI',
          'Ray & Wave Optics',
          'Modern Physics & Semiconductors',
        ],
      },
      {
        name: 'Biology',
        code: '044',
        color: 'teal',
        examOffsetDays: 12,
        chapters: [
          'Sexual Reproduction in Flowering Plants',
          'Human Reproduction & Health',
          'Principles of Inheritance & Molecular Basis',
          'Biotechnology: Principles & Applications',
          'Organisms, Ecosystems & Biodiversity',
        ],
      },
      {
        name: 'Physical Education',
        code: '048',
        color: 'rose',
        examOffsetDays: 17,
        chapters: [
          'Management of Sporting Events',
          'Yoga & Lifestyle Diseases',
          'Biomechanics & Sports Training',
        ],
      },
    ],
  },
  {
    id: 'cbse_12_commerce',
    label: 'CBSE Class 12 (Commerce)',
    grade: '12',
    stream: 'Commerce',
    description: 'English Core, Business Studies, Accountancy, Economics, and Mathematics.',
    subjects: [
      {
        name: 'English Core',
        code: '301',
        color: 'indigo',
        examOffsetDays: 0,
        chapters: [
          'Flamingo Prose & Poetry',
          'Vistas Reader',
          'Notice, Letter & Article Writing',
        ],
      },
      {
        name: 'Business Studies',
        code: '054',
        color: 'amber',
        examOffsetDays: 5,
        chapters: [
          'Nature & Principles of Management',
          'Planning, Organising & Staffing',
          'Directing & Controlling',
          'Financial Management & Markets',
          'Marketing & Consumer Protection',
        ],
      },
      {
        name: 'Economics',
        code: '030',
        color: 'emerald',
        examOffsetDays: 9,
        chapters: [
          'National Income & Related Aggregates',
          'Money, Banking & Govt Budget',
          'Determination of Income & Employment',
          'Indian Economy 1950–1990 & Reforms',
          'Current Challenges & Development',
        ],
      },
      {
        name: 'Accountancy',
        code: '055',
        color: 'blue',
        examOffsetDays: 14,
        chapters: [
          'Accounting for Partnership Firms',
          'Admission, Retirement & Dissolution',
          'Accounting for Share Capital & Debentures',
          'Financial Statements & Ratio Analysis',
          'Cash Flow Statement',
        ],
      },
      {
        name: 'Mathematics',
        code: '041',
        color: 'teal',
        examOffsetDays: 18,
        chapters: [
          'Matrices & Determinants',
          'Calculus & Applications',
          'Linear Programming & Probability',
        ],
      },
    ],
  },
];

export function buildPresetData(preset: CbsePresetBundle, now = new Date()): {
  exams: Exam[];
  subjects: Subject[];
  importantDates: ImportantDate[];
} {
  const anchor = getBoardAnchorDate(now);

  const exams: Exam[] = preset.subjects.map((sub) => ({
    id: uid('exam'),
    subject: sub.name,
    code: sub.code,
    date: formatLocalDate(addDays(anchor, sub.examOffsetDays)),
    time: '10:30',
    durationMinutes: 180,
    venue: 'CBSE Board Examination Centre',
    notes: `Subject Code ${sub.code} · Carry admit card & school ID`,
    reminderEnabled: true,
  }));

  const subjects: Subject[] = preset.subjects.map((sub) => {
    const total = sub.chapters.length;
    return {
      id: uid('sub'),
      name: sub.name,
      color: sub.color,
      chapters: sub.chapters.map((chTitle, idx) => {
        // Space target dates leading up to 10 days before the exam
        const daysToExam = Math.max(
          10,
          Math.ceil((addDays(anchor, sub.examOffsetDays).getTime() - now.getTime()) / 86400000) - 10
        );
        const step = Math.max(2, Math.floor((daysToExam * (idx + 1)) / (total + 1)));
        const target = formatLocalDate(addDays(now, step));
        return {
          id: uid('chap'),
          title: chTitle,
          targetDate: target,
          completed: false,
          priority: idx < 2 ? 'high' : idx < total - 1 ? 'medium' : 'low',
        };
      }),
    };
  });

  const importantDates: ImportantDate[] = [
    {
      id: uid('date'),
      title: `CBSE Class ${preset.grade} Pre-Board I Examinations`,
      category: 'preboard',
      date: formatLocalDate(addDays(now, 10)),
      time: '09:00',
      notes: 'Full syllabus internal assessment test.',
      completed: false,
      reminderEnabled: true,
    },
    {
      id: uid('date'),
      title: 'Practical Exams & Project Viva Window',
      category: 'practical',
      date: formatLocalDate(addDays(now, 24)),
      time: '09:30',
      notes: 'Keep practical files signed and lab records complete.',
      completed: false,
      reminderEnabled: true,
    },
    {
      id: uid('date'),
      title: 'Board Admit Card Release',
      category: 'admit_card',
      date: formatLocalDate(addDays(anchor, -12)),
      time: '11:00',
      notes: 'Collect signed admit card from school office and verify roll number.',
      completed: false,
      reminderEnabled: true,
    },
    {
      id: uid('date'),
      title: 'Expected Board Exam Result Window',
      category: 'result',
      date: formatLocalDate(addDays(anchor, 85)),
      time: '12:00',
      notes: 'Check official CBSE results portal with roll number & school code.',
      completed: false,
      reminderEnabled: true,
    },
  ];

  return { exams, subjects, importantDates };
}

export function createStarterState(now = new Date()): BoardMateState {
  const defaultPreset = CBSE_PRESETS[1]; // Class 12 PCM starter
  const { exams, subjects, importantDates } = buildPresetData(defaultPreset, now);

  // Mark a realistic set of early chapters completed and one chapter approaching/overdue
  // so progress bars, readiness score, and smart alerts come alive immediately.
  if (subjects[0]?.chapters[0]) {
    subjects[0].chapters[0].completed = true;
    subjects[0].chapters[0].completedAt = formatLocalDate(addDays(now, -3));
  }
  if (subjects[1]?.chapters[0]) {
    subjects[1].chapters[0].completed = true;
    subjects[1].chapters[0].completedAt = formatLocalDate(addDays(now, -2));
  }
  if (subjects[2]?.chapters[0]) {
    subjects[2].chapters[0].completed = true;
    subjects[2].chapters[0].completedAt = formatLocalDate(addDays(now, -1));
  }
  if (subjects[2]?.chapters[1]) {
    // Make one target date yesterday to showcase Smart Alert overdue detection
    subjects[2].chapters[1].targetDate = formatLocalDate(addDays(now, -1));
  }
  if (subjects[3]?.chapters[0]) {
    subjects[3].chapters[0].targetDate = formatLocalDate(addDays(now, 2));
  }

  // Also tune one important date to be 3 days away so alerts & active reminders show immediately
  if (importantDates[0]) {
    importantDates[0].date = formatLocalDate(addDays(now, 3));
  }

  const notes: RevisionNote[] = [
    {
      id: uid('note'),
      subjectName: 'Physics',
      title: 'Gauss Law & Electric Flux Formula Sheet',
      content:
        'Total flux Φ = q_enclosed / ε₀. Remember spherical shell field inside is 0; outside behaves as point charge at centre. Practice 3-mark derivation with Gaussian cylinder.',
      isImportantTopic: true,
      updatedAt: formatLocalDate(addDays(now, -1)),
    },
    {
      id: uid('note'),
      subjectName: 'Chemistry',
      title: 'Nernst Equation & Electrochemistry Key Constants',
      content:
        'At 298 K: E_cell = E°_cell - (0.0591 / n) log Q. At equilibrium E_cell = 0, ΔG° = -nFE°_cell. Watch sign conventions for anode vs cathode.',
      isImportantTopic: true,
      updatedAt: formatLocalDate(addDays(now, -2)),
    },
    {
      id: uid('note'),
      subjectName: 'Mathematics',
      title: 'Definite Integrals Standard Properties (P0–P7)',
      content:
        'King property ∫[a,b] f(x)dx = ∫[a,b] f(a+b-x)dx resolves almost all trigonometric ratio integrals. Always check even/odd symmetry for [-a, a].',
      isImportantTopic: false,
      updatedAt: formatLocalDate(addDays(now, -3)),
    },
  ];

  // Seed 6 days of realistic study history so weekly study analytics & streak work on first launch
  const studyLogs: StudySessionLog[] = [
    { id: uid('log'), date: formatLocalDate(addDays(now, -5)), subjectName: 'Physics', minutes: 95, type: 'pomodoro', timestamp: addDays(now, -5).toISOString() },
    { id: uid('log'), date: formatLocalDate(addDays(now, -4)), subjectName: 'Chemistry', minutes: 120, type: 'task', timestamp: addDays(now, -4).toISOString() },
    { id: uid('log'), date: formatLocalDate(addDays(now, -3)), subjectName: 'Mathematics', minutes: 150, type: 'pomodoro', timestamp: addDays(now, -3).toISOString() },
    { id: uid('log'), date: formatLocalDate(addDays(now, -2)), subjectName: 'Physics', minutes: 110, type: 'pomodoro', timestamp: addDays(now, -2).toISOString() },
    { id: uid('log'), date: formatLocalDate(addDays(now, -1)), subjectName: 'English Core', minutes: 75, type: 'task', timestamp: addDays(now, -1).toISOString() },
    { id: uid('log'), date: formatLocalDate(now), subjectName: 'Chemistry', minutes: 50, type: 'pomodoro', timestamp: now.toISOString() },
  ];

  return {
    version: 1,
    profile: {
      name: 'Aarav Sharma',
      grade: '12',
      board: 'CBSE',
      stream: 'Science (PCM)',
      targetPercentage: 95,
      dailyStudyHoursGoal: 4.5,
      theme: 'light',
    },
    exams,
    importantDates,
    subjects,
    studyTasks: [],
    notes,
    studyLogs,
    pomodoro: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsBeforeLongBreak: 4,
      soundEnabled: true,
    },
    notifications: {
      browserNotificationsEnabled: false,
      examReminders: true,
      examLeadDays: 3,
      importantDateReminders: true,
      importantDateLeadDays: 3,
      dailyStudyReminder: true,
      dailyStudyReminderTime: '18:00',
      dismissedAlertIds: [],
    },
  };
}

export function createEmptyState(profile?: Partial<StudentProfile>): BoardMateState {
  return {
    version: 1,
    profile: {
      name: profile?.name ?? 'Student',
      grade: profile?.grade ?? '12',
      board: profile?.board ?? 'CBSE',
      stream: profile?.stream ?? 'Science (PCM)',
      targetPercentage: profile?.targetPercentage ?? 90,
      dailyStudyHoursGoal: profile?.dailyStudyHoursGoal ?? 4,
      theme: profile?.theme ?? 'light',
    },
    exams: [],
    importantDates: [],
    subjects: [],
    studyTasks: [],
    notes: [],
    studyLogs: [],
    pomodoro: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsBeforeLongBreak: 4,
      soundEnabled: true,
    },
    notifications: {
      browserNotificationsEnabled: false,
      examReminders: true,
      examLeadDays: 3,
      importantDateReminders: true,
      importantDateLeadDays: 3,
      dailyStudyReminder: true,
      dailyStudyReminderTime: '18:00',
      dismissedAlertIds: [],
    },
  };
}
