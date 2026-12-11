import type { Language } from '../shared/types';

export interface Dictionary {
  appName: string;
  appTagline: string;
  nav: {
    dashboard: string;
    education: string;
    skills: string;
    finance: string;
    health: string;
    worship: string;
    routine: string;
    goals: string;
    memories: string;
    ai: string;
    search: string;
    reports: string;
    notifications: string;
    testing: string;
    settings: string;
    more: string;
  };
  auth: {
    welcomeTitle: string;
    welcomeSubtitle: string;
    signInGoogle: string;
    signOut: string;
    privateNotice: string;
    offlineCacheNotice: string;
    signingIn: string;
  };
  sync: {
    onlineSynced: string;
    syncing: string;
    pending: string;
    offline: string;
    error: string;
    syncNow: string;
    pendingItems: string;
    lastSynced: string;
    never: string;
    offlineBanner: string;
  };
  common: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    create: string;
    close: string;
    search: string;
    filter: string;
    all: string;
    completed: string;
    pending: string;
    loading: string;
    noData: string;
    confirmDeleteTitle: string;
    confirmDeleteDesc: string;
    priority: string;
    low: string;
    medium: string;
    high: string;
    date: string;
    notes: string;
    category: string;
    title: string;
    description: string;
    status: string;
    actions: string;
    exportCsv: string;
    exportJson: string;
    printReport: string;
    uploadFile: string;
    openReader: string;
    savedSuccess: string;
    deletedSuccess: string;
    errorOccurred: string;
    requiredField: string;
    installApp: string;
    installIos: string;
    updateAvailable: string;
    refreshApp: string;
  };
  dashboard: {
    greetingMorning: string;
    greetingAfternoon: string;
    greetingEvening: string;
    dailyProgress: string;
    todaySchedule: string;
    importantTasks: string;
    upcomingReminders: string;
    educationProgress: string;
    skillsProgress: string;
    financeOverview: string;
    healthOverview: string;
    worshipProgress: string;
    activeGoals: string;
    aiInsights: string;
    quickActions: string;
    newTask: string;
    newExpense: string;
    logWorship: string;
    askAssistant: string;
    tasksDone: string;
    habitsDone: string;
    netBalance: string;
    prayersLogged: string;
  };
  education: {
    title: string;
    subtitle: string;
    subjects: string;
    lessons: string;
    materials: string;
    schedule: string;
    addSubject: string;
    addLesson: string;
    addMaterial: string;
    addStudySession: string;
    chapter: string;
    durationMin: string;
    targetHours: string;
    tags: string;
    page: string;
    zoomIn: string;
    zoomOut: string;
    bookmarkPage: string;
    readingNotes: string;
    addHighlight: string;
    askEducationAI: string;
    summarizeDoc: string;
    generateQuiz: string;
    studyGapReport: string;
  };
  skills: {
    title: string;
    subtitle: string;
    addSkill: string;
    addResource: string;
    currentLevel: string;
    targetLevel: string;
    targetDate: string;
    hoursLogged: string;
    projectsCompleted: string;
    resourceType: string;
    moduleName: string;
    url: string;
    askSkillsAI: string;
  };
  finance: {
    title: string;
    subtitle: string;
    overview: string;
    transactions: string;
    budgets: string;
    savings: string;
    debts: string;
    totalIncome: string;
    totalExpenses: string;
    netBalance: string;
    totalSavings: string;
    owedByMe: string;
    owedToMe: string;
    addTransaction: string;
    addBudget: string;
    addSavings: string;
    addDebt: string;
    income: string;
    expense: string;
    recurring: string;
    sourceOrMethod: string;
    limitAmount: string;
    period: string;
    weekly: string;
    monthly: string;
    targetAmount: string;
    currentAmount: string;
    counterparty: string;
    remainingAmount: string;
    dueDate: string;
    askFinanceAI: string;
    exchangeRateNote: string;
  };
  health: {
    title: string;
    subtitle: string;
    records: string;
    measurements: string;
    addRecord: string;
    addMeasurement: string;
    facility: string;
    docType: string;
    metricType: string;
    valuePrimary: string;
    valueSecondary: string;
    unit: string;
    allowOfflineCache: string;
    privacyWarning: string;
    medicalDisclaimer: string;
    askHealthAI: string;
    doctorQuestions: string;
  };
  worship: {
    title: string;
    subtitle: string;
    prayers: string;
    quran: string;
    adhkar: string;
    courses: string;
    fajr: string;
    dhuhr: string;
    asr: string;
    maghrib: string;
    isha: string;
    onTime: string;
    late: string;
    missed: string;
    surah: string;
    ayahFrom: string;
    ayahTo: string;
    mode: string;
    reading: string;
    memorization: string;
    revision: string;
    completedAyahs: string;
    reflection: string;
    morningAdhkar: string;
    eveningAdhkar: string;
    dhikrGoal: string;
    islamicCourse: string;
    askWorshipAI: string;
    scholarDisclaimer: string;
  };
  routine: {
    title: string;
    subtitle: string;
    planner: string;
    habits: string;
    calendar: string;
    addTask: string;
    addHabit: string;
    startTime: string;
    endTime: string;
    frequency: string;
    daily: string;
    weekly: string;
    custom: string;
    streak: string;
    bestStreak: string;
    completionRate: string;
    askRoutineAI: string;
  };
  goals: {
    title: string;
    subtitle: string;
    goalsTab: string;
    journalTab: string;
    addGoal: string;
    addMilestone: string;
    addJournal: string;
    horizon: string;
    shortTerm: string;
    mediumTerm: string;
    longTerm: string;
    milestones: string;
    entryType: string;
    askGoalsAI: string;
  };
  memories: {
    title: string;
    subtitle: string;
    timeline: string;
    family: string;
    biography: string;
    addMemory: string;
    addPerson: string;
    relationship: string;
    birthDate: string;
    deathDate: string;
    deceased: string;
    approximateDate: string;
    location: string;
    askMemoriesAI: string;
  };
  ai: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    dailyPlanBtn: string;
    weeklyReviewBtn: string;
    monthlyReviewBtn: string;
    approvalsTitle: string;
    approve: string;
    reject: string;
    offlineNotice: string;
    disabledNotice: string;
    noApprovals: string;
  };
  settings: {
    title: string;
    subtitle: string;
    profile: string;
    preferences: string;
    privacyAI: string;
    syncBackup: string;
    displayName: string;
    language: string;
    theme: string;
    light: string;
    dark: string;
    system: string;
    currency: string;
    exchangeRate: string;
    timezone: string;
    enableAI: string;
    enableNotifications: string;
    quietHours: string;
    clearSensitiveCache: string;
    exportAllData: string;
    deleteAccountData: string;
  };
}

export const translations: Record<Language, Dictionary> = {
  en: {
    appName: 'MY LIFE OS',
    appTagline: 'Your Entire Life, Organized in One Intelligent System',
    nav: {
      dashboard: 'Dashboard',
      education: 'Education',
      skills: 'Skills',
      finance: 'Finance',
      health: 'Health',
      worship: 'Worship',
      routine: 'Routine & Habits',
      goals: 'Goals & Growth',
      memories: 'Life Memories',
      ai: 'AI Assistant',
      search: 'Global Search',
      reports: 'Reports',
      notifications: 'Reminders',
      testing: 'Testing Lab',
      settings: 'Settings',
      more: 'Modules',
    },
    auth: {
      welcomeTitle: 'MY LIFE OS',
      welcomeSubtitle: 'A private, offline-first personal operating system connecting your education, skills, finances, health, worship, routine, goals, and life memories.',
      signInGoogle: 'Sign in with Google',
      signOut: 'Sign Out',
      privateNotice: 'Private Phase 1 Mode · Strict owner-isolated records · Local IndexedDB offline persistence.',
      offlineCacheNotice: 'Offline changes saved to browser storage are synced automatically when reconnected.',
      signingIn: 'Verifying session...',
    },
    sync: {
      onlineSynced: 'Online · Synced',
      syncing: 'Syncing changes...',
      pending: 'Pending sync',
      offline: 'Offline Mode',
      error: 'Sync attention needed',
      syncNow: 'Sync Now',
      pendingItems: 'pending changes',
      lastSynced: 'Last synced',
      never: 'Not synced yet',
      offlineBanner: 'Offline Mode — Changes are saved locally in IndexedDB and will sync automatically when online.',
    },
    common: {
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      add: 'Add',
      create: 'Create',
      close: 'Close',
      search: 'Search',
      filter: 'Filter',
      all: 'All',
      completed: 'Completed',
      pending: 'Pending',
      loading: 'Loading...',
      noData: 'No records yet',
      confirmDeleteTitle: 'Confirm Deletion',
      confirmDeleteDesc: 'This action removes the record from your local store and cloud database. This cannot be undone.',
      priority: 'Priority',
      low: 'Low',
      medium: 'Medium',
      high: 'High',
      date: 'Date',
      notes: 'Notes',
      category: 'Category',
      title: 'Title',
      description: 'Description',
      status: 'Status',
      actions: 'Actions',
      exportCsv: 'Export CSV',
      exportJson: 'Export JSON',
      printReport: 'Print / PDF',
      uploadFile: 'Upload File',
      openReader: 'Open Reader',
      savedSuccess: 'Saved successfully',
      deletedSuccess: 'Deleted successfully',
      errorOccurred: 'An error occurred',
      requiredField: 'This field is required',
      installApp: 'Install App',
      installIos: 'Install on iOS',
      updateAvailable: 'Update ready',
      refreshApp: 'Refresh',
    },
    dashboard: {
      greetingMorning: 'Good morning',
      greetingAfternoon: 'Good afternoon',
      greetingEvening: 'Good evening',
      dailyProgress: 'Daily Overview',
      todaySchedule: "Today's Schedule",
      importantTasks: 'Priority Tasks',
      upcomingReminders: 'Upcoming Reminders',
      educationProgress: 'Education',
      skillsProgress: 'Skills Development',
      financeOverview: 'Personal Finance',
      healthOverview: 'Health Vitals',
      worshipProgress: 'Worship Today',
      activeGoals: 'Active Goals',
      aiInsights: 'Daily Intelligence',
      quickActions: 'Quick Actions',
      newTask: 'New Task',
      newExpense: 'Log Expense',
      logWorship: 'Track Prayer',
      askAssistant: 'Ask Assistant',
      tasksDone: 'Tasks completed',
      habitsDone: 'Habits today',
      netBalance: 'Net balance',
      prayersLogged: 'Prayers logged',
    },
    education: {
      title: 'Education Management',
      subtitle: 'Organize formal subjects, chapters, lessons, study schedules, and in-app PDF reading.',
      subjects: 'Subjects',
      lessons: 'Lessons',
      materials: 'Learning Materials',
      schedule: 'Study Planner',
      addSubject: 'Add Subject',
      addLesson: 'Add Lesson',
      addMaterial: 'Add Material',
      addStudySession: 'Schedule Study',
      chapter: 'Chapter',
      durationMin: 'Duration (min)',
      targetHours: 'Target Hours',
      tags: 'Tags (comma-separated)',
      page: 'Page',
      zoomIn: 'Zoom In',
      zoomOut: 'Zoom Out',
      bookmarkPage: 'Bookmark Page',
      readingNotes: 'Reading Notes',
      addHighlight: 'Save Highlight',
      askEducationAI: 'Education AI',
      summarizeDoc: 'Summarize Material',
      generateQuiz: 'Practice Questions',
      studyGapReport: 'Analyze Learning Gaps',
    },
    skills: {
      title: 'Skills Development',
      subtitle: 'Track practical capabilities, courses, exercises, projects, and deliberate practice hours.',
      addSkill: 'Add Skill',
      addResource: 'Add Resource / Exercise',
      currentLevel: 'Current Level',
      targetLevel: 'Target Level',
      targetDate: 'Target Date',
      hoursLogged: 'Hours Logged',
      projectsCompleted: 'Projects Completed',
      resourceType: 'Resource Type',
      moduleName: 'Module / Course Name',
      url: 'Resource URL',
      askSkillsAI: 'Skills AI Coach',
    },
    finance: {
      title: 'Personal Finance',
      subtitle: 'Track income, expenses, budgets, savings goals, and debts with deterministic accuracy.',
      overview: 'Overview',
      transactions: 'Ledger',
      budgets: 'Budgets',
      savings: 'Savings Goals',
      debts: 'Debts',
      totalIncome: 'Total Income',
      totalExpenses: 'Total Expenses',
      netBalance: 'Net Balance',
      totalSavings: 'Total Saved',
      owedByMe: 'Owed by Me',
      owedToMe: 'Owed to Me',
      addTransaction: 'Add Transaction',
      addBudget: 'Add Budget',
      addSavings: 'Add Savings Goal',
      addDebt: 'Add Debt Record',
      income: 'Income',
      expense: 'Expense',
      recurring: 'Recurring',
      sourceOrMethod: 'Source / Payment Method',
      limitAmount: 'Spending Limit',
      period: 'Period',
      weekly: 'Weekly',
      monthly: 'Monthly',
      targetAmount: 'Target Amount',
      currentAmount: 'Current Saved',
      counterparty: 'Person / Institution',
      remainingAmount: 'Remaining Balance',
      dueDate: 'Due Date',
      askFinanceAI: 'Finance AI Insights',
      exchangeRateNote: 'Configured exchange rate',
    },
    health: {
      title: 'Health Management',
      subtitle: 'Private health record vault, vital sign tracking, and safe medical explanations.',
      records: 'Medical Records',
      measurements: 'Vitals & Measurements',
      addRecord: 'Add Health Record',
      addMeasurement: 'Log Measurement',
      facility: 'Clinic / Hospital',
      docType: 'Document Type',
      metricType: 'Measurement Type',
      valuePrimary: 'Primary Value',
      valueSecondary: 'Secondary (e.g. Diastolic)',
      unit: 'Unit',
      allowOfflineCache: 'Allow offline file cache on this device',
      privacyWarning: 'Sensitive medical data. Avoid caching files offline on shared devices.',
      medicalDisclaimer: 'Informational support only — never a definitive diagnosis or substitute for a licensed physician.',
      askHealthAI: 'Analyze with Health AI',
      doctorQuestions: 'Generate Doctor Questions',
    },
    worship: {
      title: 'Worship Management',
      subtitle: "Daily prayers, Qur'an reading & memorization, adhkar, and Islamic study.",
      prayers: 'Daily Prayers',
      quran: "Qur'an Tracker",
      adhkar: 'Adhkar & Dhikr',
      courses: 'Islamic Learning',
      fajr: 'Fajr',
      dhuhr: 'Dhuhr',
      asr: 'Asr',
      maghrib: 'Maghrib',
      isha: 'Isha',
      onTime: 'On Time',
      late: 'Made Up',
      missed: 'Missed',
      surah: 'Surah',
      ayahFrom: 'From Ayah',
      ayahTo: 'To Ayah',
      mode: 'Activity Type',
      reading: 'Reading',
      memorization: 'Memorization',
      revision: 'Revision',
      completedAyahs: 'Ayahs Completed',
      reflection: 'Personal Reflection',
      morningAdhkar: 'Morning Adhkar',
      eveningAdhkar: 'Evening Adhkar',
      dhikrGoal: 'Dhikr Goal',
      islamicCourse: 'Islamic Course / Lecture',
      askWorshipAI: 'Worship Assistant',
      scholarDisclaimer: 'For authoritative religious rulings (fiqh), always consult a qualified Islamic scholar.',
    },
    routine: {
      title: 'Daily Routine & Habits',
      subtitle: 'Structure your day with scheduled tasks, recurring routines, habits, and calendar views.',
      planner: 'Daily Planner',
      habits: 'Habit Tracker',
      calendar: 'Calendar',
      addTask: 'Add Task',
      addHabit: 'Add Habit',
      startTime: 'Start Time',
      endTime: 'End Time',
      frequency: 'Frequency',
      daily: 'Daily',
      weekly: 'Weekly',
      custom: 'Custom',
      streak: 'Current Streak',
      bestStreak: 'Best Streak',
      completionRate: 'Completion Rate',
      askRoutineAI: 'Optimize Routine with AI',
    },
    goals: {
      title: 'Goals & Personal Growth',
      subtitle: 'Turn long-term vision into measurable milestones and reflective growth journaling.',
      goalsTab: 'Goals & Milestones',
      journalTab: 'Growth Journal',
      addGoal: 'Add Goal',
      addMilestone: 'Add Milestone',
      addJournal: 'New Journal Entry',
      horizon: 'Time Horizon',
      shortTerm: 'Short-term',
      mediumTerm: 'Medium-term',
      longTerm: 'Long-term',
      milestones: 'Milestones',
      entryType: 'Entry Type',
      askGoalsAI: 'Goals AI Strategist',
    },
    memories: {
      title: 'Life Memories',
      subtitle: 'A private digital biography preserving family records, milestones, and cherished memories.',
      timeline: 'Life Timeline',
      family: 'Family & People',
      biography: 'Digital Biography',
      addMemory: 'Add Memory Event',
      addPerson: 'Add Person Record',
      relationship: 'Relationship',
      birthDate: 'Birth Date',
      deathDate: 'Date of Passing',
      deceased: 'Deceased',
      approximateDate: 'Approximate / Uncertain Date',
      location: 'Location',
      askMemoriesAI: 'Draft Biography with AI',
    },
    ai: {
      title: 'AI Personal Assistant',
      subtitle: 'One connected intelligence across your entire personal operating system with explicit change approval.',
      placeholder: 'Ask anything in English or Somali (e.g., "Maxaan maanta qabanayaa?" or "Summarize my weekly progress")...',
      send: 'Send',
      dailyPlanBtn: 'Daily Plan',
      weeklyReviewBtn: 'Weekly Review',
      monthlyReviewBtn: 'Monthly Review',
      approvalsTitle: 'Proposed Actions & Approval Log',
      approve: 'Approve & Apply',
      reject: 'Reject',
      offlineNotice: 'Offline Mode: Cloud Gemini AI is unavailable without internet. Local deterministic summaries remain active below.',
      disabledNotice: 'AI Assistant is paused in Privacy Settings. Re-enable it in Settings to send cloud queries.',
      noApprovals: 'No proposed AI actions pending.',
    },
    settings: {
      title: 'Settings & Controls',
      subtitle: 'Configure language, theme, currency, privacy, offline sync, and data ownership.',
      profile: 'Personal Profile',
      preferences: 'Regional & Display',
      privacyAI: 'Privacy & AI Controls',
      syncBackup: 'Offline Sync & Data Backup',
      displayName: 'Full Name',
      language: 'Application Language',
      theme: 'Appearance Theme',
      light: 'Light Mode',
      dark: 'Dark Mode',
      system: 'System Default',
      currency: 'Primary Currency',
      exchangeRate: 'Exchange Rate (SOS per 1 USD)',
      timezone: 'Time Zone',
      enableAI: 'Enable Gemini AI Personal Assistant',
      enableNotifications: 'Enable Reminders & Notifications',
      quietHours: 'Quiet Hours',
      clearSensitiveCache: 'Clear Sensitive Offline Health Cache',
      exportAllData: 'Export Full Personal Backup (JSON)',
      deleteAccountData: 'Reset / Clear Local Device Cache',
    },
  },
  so: {
    appName: 'MY LIFE OS',
    appTagline: 'Noloshaada Oo Dhan Oo Ku Habaysan Hal Nidaam Oo Caqli Leh',
    nav: {
      dashboard: 'Bogga Hore',
      education: 'Waxbarashada',
      skills: 'Xirfadaha',
      finance: 'Maaliyadda',
      health: 'Caafimaadka',
      worship: 'Cibaadada',
      routine: 'Jadwalka & Caadooyinka',
      goals: 'Yoolalka & Koboca',
      memories: 'Xusuus-qorka Nolosha',
      ai: 'Kaaliyaha AI',
      search: 'Raadin Guud',
      reports: 'Warbixinada',
      notifications: 'Xusuusinta',
      testing: 'Shaybaarka Tijaabada',
      settings: 'Dejinta',
      more: 'Qaybaha',
    },
    auth: {
      welcomeTitle: 'MY LIFE OS',
      welcomeSubtitle: 'Nidaam gaar ah oo shaqeeya internet la’aan iyo internet leh, isku xiraya waxbarashada, xirfadaha, maaliyadda, caafimaadka, cibaadada, jadwalka, yoolalka, iyo xusuus-qorka noloshaada.',
      signInGoogle: 'Ku gal Google',
      signOut: 'Ka bax',
      privateNotice: 'Marxaladda 1aad ee Gaarka ah · Xogtaadu adiga ayay kuu gaar tahay · Kaydinta Offline ee IndexedDB.',
      offlineCacheNotice: 'Isbeddellada la sameeyo marka internetku maqan yahay waxay si toos ah ula midaysmaan server-ka marka internetku soo noqdo.',
      signingIn: 'Waa la xaqiijinayaa...',
    },
    sync: {
      onlineSynced: 'Online · Waa Midaysan yahay',
      syncing: 'Waa la midaysanayaa...',
      pending: 'Sugaya midaysiin',
      offline: 'Qaabka Offline',
      error: 'Midaysiintu cilad bay leedahay',
      syncNow: 'Midayso Hadda',
      pendingItems: 'isbeddel oo sugaya',
      lastSynced: 'Markii u dambaysay ee la midaysay',
      never: 'Weli lama midaysan',
      offlineBanner: 'Qaabka Offline — Isbeddellada waxaa lagu kaydiyay qalabka (IndexedDB) waxayna si toos ah u dirmi doonaan marka internetku soo laabto.',
    },
    common: {
      save: 'Kaydi',
      cancel: 'Jooji',
      delete: 'Tirtir',
      edit: 'Wax ka beddel',
      add: 'Ku dar',
      create: 'Abuur',
      close: 'Xir',
      search: 'Raadi',
      filter: 'Sifee',
      all: 'Dhammaan',
      completed: 'La dhammeeyay',
      pending: 'Sugaya',
      loading: 'Waa la soo rarayaa...',
      noData: 'Weli xog lama gelin',
      confirmDeleteTitle: 'Xaqiiji Tirtirista',
      confirmDeleteDesc: 'Tani waxay xogta ka saaraysaa qalabka iyo kaydka daruurta. Dib looma soo celin karo.',
      priority: 'Muhiimadda',
      low: 'Hoose',
      medium: 'Dhexdhexaad',
      high: 'Sare',
      date: 'Taariikhda',
      notes: 'Qoraallo',
      category: 'Qaybta',
      title: 'Cinwaanka',
      description: 'Faahfaahin',
      status: 'Xaaladda',
      actions: 'Tallaabooyinka',
      exportCsv: 'Soo deji CSV',
      exportJson: 'Soo deji JSON',
      printReport: 'Daabac / PDF',
      uploadFile: 'Soo geli Fayl',
      openReader: 'Fur Akhris-qaadaha',
      savedSuccess: 'Si guul leh ayaa loo kaydiyay',
      deletedSuccess: 'Si guul leh ayaa loo tirtiray',
      errorOccurred: 'Khalad ayaa dhacay',
      requiredField: 'Goobtan waa lama huraan',
      installApp: 'Ku rakib Qalabka',
      installIos: 'Ku rakib iOS',
      updateAvailable: 'Cusboonaysiin ayaa diyaar ah',
      refreshApp: 'Cusboonaysii',
    },
    dashboard: {
      greetingMorning: 'Subax wanaagsan',
      greetingAfternoon: 'Galab wanaagsan',
      greetingEvening: 'Fiid wanaagsan',
      dailyProgress: 'Guudmarka Maanta',
      todaySchedule: 'Jadwalka Maanta',
      importantTasks: 'Hawlaha Muhiimka ah',
      upcomingReminders: 'Xusuusinta Soo Socota',
      educationProgress: 'Waxbarashada',
      skillsProgress: 'Kobcinta Xirfadaha',
      financeOverview: 'Maaliyadda Gaarka ah',
      healthOverview: 'Xaaladda Caafimaadka',
      worshipProgress: 'Cibaadada Maanta',
      activeGoals: 'Yoolalka Firfircoon',
      aiInsights: 'Talooyinka Maanta',
      quickActions: 'Tallaabooyin Degdeg ah',
      newTask: 'Hawl Cusub',
      newExpense: 'Diiwaangeli Kharash',
      logWorship: 'Diiwaangeli Salaad',
      askAssistant: 'Waydii Kaaliyaha',
      tasksDone: 'Hawlaha la qabtay',
      habitsDone: 'Caadooyinka maanta',
      netBalance: 'Haraaga saafiga ah',
      prayersLogged: 'Salaadaha la tukaday',
    },
    education: {
      title: 'Maamulka Waxbarashada',
      subtitle: 'Maamul maaddooyinka, cutubyada, casharrada, jadwalka waxbarashada, iyo akhriska PDF gudaha app-ka.',
      subjects: 'Maaddooyinka',
      lessons: 'Casharrada',
      materials: 'Agabka Waxbarashada',
      schedule: 'Jadwalka Waxbarashada',
      addSubject: 'Ku dar Maaddo',
      addLesson: 'Ku dar Cashar',
      addMaterial: 'Ku dar Agab',
      addStudySession: 'Qorshee Waxbarasho',
      chapter: 'Cutubka',
      durationMin: 'Muddada (daqiiqo)',
      targetHours: 'Saacadaha La Rabo',
      tags: 'Summadaha (koomo ku kala saar)',
      page: 'Bogga',
      zoomIn: 'Weynee',
      zoomOut: 'Yaree',
      bookmarkPage: 'Calaamadee Bogga',
      readingNotes: 'Qoraallada Akhriska',
      addHighlight: 'Kaydi Nuqulka Muhiimka ah',
      askEducationAI: 'AI-ga Waxbarashada',
      summarizeDoc: 'Soo koob Agabka',
      generateQuiz: 'Su’aalo Tababar',
      studyGapReport: 'Falanqee Meelaha Dib u Dhacay',
    },
    skills: {
      title: 'Kobcinta Xirfadaha',
      subtitle: 'La soco xirfadaha shaqo, koorsooyinka, layliyada, mashaariicda, iyo saacadaha tababarka.',
      addSkill: 'Ku dar Xirfad',
      addResource: 'Ku dar Il / Layli',
      currentLevel: 'Heerka Hadda',
      targetLevel: 'Heerka La Higsanayo',
      targetDate: 'Taariikhda Hadafka',
      hoursLogged: 'Saacadaha La Shaqeeyay',
      projectsCompleted: 'Mashaariicda La Dhammeeyay',
      resourceType: 'Nooca Isha',
      moduleName: 'Magaca Qaybta / Koorsada',
      url: 'Xiriirka (URL)',
      askSkillsAI: 'Tababaraha Xirfadaha AI',
    },
    finance: {
      title: 'Maamulka Maaliyadda',
      subtitle: 'La soco dakhliga, kharashka, miisaaniyadaha, kaydka, iyo deymaha si sax ah.',
      overview: 'Guudmar',
      transactions: 'Diiwaanka Lacagta',
      budgets: 'Miisaaniyadda',
      savings: 'Hadafyada Kaydka',
      debts: 'Deymaha',
      totalIncome: 'Wadarta Dakhliga',
      totalExpenses: 'Wadarta Kharashka',
      netBalance: 'Haraaga Saafiga ah',
      totalSavings: 'Wadarta Kaydka',
      owedByMe: 'Deynta Laygu Leeyahay',
      owedToMe: 'Deynta Aan Leeyahay',
      addTransaction: 'Ku dar Dhaqdhaqaaq',
      addBudget: 'Ku dar Miisaaniyad',
      addSavings: 'Ku dar Hadaf Kayd',
      addDebt: 'Ku dar Deyn',
      income: 'Dakhli',
      expense: 'Kharash',
      recurring: 'Soo noqnoqda',
      sourceOrMethod: 'Isha / Habka Lacag-bixinta',
      limitAmount: 'Xadka Kharashka',
      period: 'Muddada',
      weekly: 'Toddobaadle',
      monthly: 'Bille',
      targetAmount: 'Qaddarka La Rabo',
      currentAmount: 'Qaddarka Hadda Kaydsan',
      counterparty: 'Qofka / Hay’adda',
      remainingAmount: 'Haraaga Hadhay',
      dueDate: 'Taariikhda Bixinta',
      askFinanceAI: 'Falanqaynta Maaliyadda AI',
      exchangeRateNote: 'Qiimaha sarrifka la dejiyay',
    },
    health: {
      title: 'Maamulka Caafimaadka',
      subtitle: 'Kaydka gaarka ah ee warqadaha caafimaadka, cabbirrada muhiimka ah, iyo sharraxaad caafimaad oo badbaado leh.',
      records: 'Diiwaanada Caafimaadka',
      measurements: 'Cabbirrada Jidhka',
      addRecord: 'Ku dar Diiwaan Caafimaad',
      addMeasurement: 'Diiwaangeli Cabbir',
      facility: 'Cisbitaalka / Rugta Caafimaadka',
      docType: 'Nooca Warqadda',
      metricType: 'Nooca Cabbirka',
      valuePrimary: 'Qiimaha Koowaad',
      valueSecondary: 'Qiimaha Labaad (tusaale Diastolic)',
      unit: 'Halbeegga',
      allowOfflineCache: 'U ogolow kaydinta offline qalabkan',
      privacyWarning: 'Xog caafimaad oo xasaasi ah. Ha ku kaydin qalab la wadaago.',
      medicalDisclaimer: 'Tani waa macluumaad guud oo keliya — marna ma aha ogaansho caafimaad oo rasmi ah ama beddelka dhakhtar.',
      askHealthAI: 'Ku falanqee Health AI',
      doctorQuestions: 'Diyaari Su’aalaha Dhakhtarka',
    },
    worship: {
      title: 'Maamulka Cibaadada',
      subtitle: 'Salaadaha maalinlaha ah, akhrinta iyo xifdinta Qur’aanka, adkaarta, iyo barashada diinta.',
      prayers: 'Salaadaha Maanta',
      quran: 'La socodka Qur’aanka',
      adhkar: 'Adkaarta & Dikriga',
      courses: 'Barashada Diinta',
      fajr: 'Subax',
      dhuhr: 'Duhur',
      asr: 'Casar',
      maghrib: 'Maqrib',
      isha: 'Cishe',
      onTime: 'Waqtigeeda',
      late: 'La qallayay',
      missed: 'Laga tegay',
      surah: 'Suuradda',
      ayahFrom: 'Aayadda Laga Bilaabo',
      ayahTo: 'Aayadda Ku Dhammaata',
      mode: 'Nooca Hawsha',
      reading: 'Akhris',
      memorization: 'Xifdin',
      revision: 'Muraajaco',
      completedAyahs: 'Aayadaha La Dhammeeyay',
      reflection: 'Feker & Qoraal Gaar ah',
      morningAdhkar: 'Adkaarta Subaxda',
      eveningAdhkar: 'Adkaarta Galabta',
      dhikrGoal: 'Hadafka Dikriga',
      islamicCourse: 'Koorso / Muxaadaro Diini ah',
      askWorshipAI: 'Kaaliyaha Cibaadada',
      scholarDisclaimer: 'Arrimaha axkaamta diinta (fiqh), mar walba la tasho culimo aqoon u leh.',
    },
    routine: {
      title: 'Jadwalka & Caadooyinka',
      subtitle: 'Ku habeey maalintaada hawlo jadwalaysan, caadooyin joogto ah, iyo aragtiyo kalandar.',
      planner: 'Qorshaha Maalinta',
      habits: 'La socodka Caadooyinka',
      calendar: 'Kalandarka',
      addTask: 'Ku dar Hawl',
      addHabit: 'Ku dar Caado',
      startTime: 'Waqtiga Bilowga',
      endTime: 'Waqtiga Dhammaadka',
      frequency: 'Inta Jeer',
      daily: 'Maalinle',
      weekly: 'Toddobaadle',
      custom: 'Gaar ah',
      streak: 'Taxanaha Hadda',
      bestStreak: 'Taxanihii Ugu Fiicnaa',
      completionRate: 'Heerka Dhammaystirka',
      askRoutineAI: 'Ku hagaaji Jadwalka AI',
    },
    goals: {
      title: 'Yoolalka & Koboca Gaarka ah',
      subtitle: 'U beddel aragtida fog tallaabooyin la cabbiri karo iyo xusuus-qorka koboca.',
      goalsTab: 'Yoolalka & Tallaabooyinka',
      journalTab: 'Xusuus-qorka Koboca',
      addGoal: 'Ku dar Yool',
      addMilestone: 'Ku dar Tallaabo',
      addJournal: 'Qor Xusuus Cusub',
      horizon: 'Muddada Yoolka',
      shortTerm: 'Muddo Gaaban',
      mediumTerm: 'Muddo Dhexdhexaad',
      longTerm: 'Muddo Dheer',
      milestones: 'Tallaabooyinka',
      entryType: 'Nooca Qoraalka',
      askGoalsAI: 'La-taliyaha Yoolalka AI',
    },
    memories: {
      title: 'Xusuus-qorka Nolosha',
      subtitle: 'Taariikh-nololeed dijital ah oo gaar ah, kaydinaysa qoyska, dhacdooyinka, iyo xusuusaha qiimaha leh.',
      timeline: 'Jadwalka Nolosha',
      family: 'Qoyska & Dadka Muhiimka ah',
      biography: 'Taariikh-Nololeedka',
      addMemory: 'Ku dar Xusuus',
      addPerson: 'Ku dar Qof',
      relationship: 'Xiriirka',
      birthDate: 'Taariikhda Dhalashada',
      deathDate: 'Taariikhda Geerida',
      deceased: 'Geeriyooday',
      approximateDate: 'Taariikh Qiyaas ah',
      location: 'Goobta',
      askMemoriesAI: 'Qor Taariikh-nololeed AI',
    },
    ai: {
      title: 'Kaaliyaha Gaarka ah ee AI',
      subtitle: 'Hal maskax oo isku xiraysa dhammaan qaybaha noloshaada iyadoo oggolaansho cad kaa qaadaysa ka hor isbeddel kasta.',
      placeholder: 'Wax ku weydii Soomaali ama Ingiriis (tusaale: "Maxaan maanta qabanayaa?" ama "Kharashkayga bishan intee ayuu gaaray?")...',
      send: 'Dir',
      dailyPlanBtn: 'Qorshaha Maanta',
      weeklyReviewBtn: 'Dib-u-eegista Toddobaadka',
      monthlyReviewBtn: 'Dib-u-eegista Bisha',
      approvalsTitle: 'Tallaabooyinka La Soo Jeediyay & Oggolaanshaha',
      approve: 'Oggolow & Dhaqan-geli',
      reject: 'Diid',
      offlineNotice: 'Qaabka Offline: Adeegga Gemini AI ma shaqeynayo internet la’aan. Falanqaynta gudaha ee xogtaada waa diyaar hoos.',
      disabledNotice: 'Kaaliyaha AI waa la hakiyay qaybta Dejinta. Ka fur Dejinta si aad u isticmaasho.',
      noApprovals: 'Ma jiraan tallaabooyin AI oo sugaya oggolaansho.',
    },
    settings: {
      title: 'Dejinta & Maamulka',
      subtitle: 'Habee luqadda, muuqaalka, lacagta, sirta, midaysiinta offline, iyo kaydka xogtaada.',
      profile: 'Xogta Gaarka ah',
      preferences: 'Luqadda & Muuqaalka',
      privacyAI: 'Sirta & Xakamaynta AI',
      syncBackup: 'Midaysiinta Offline & Kaydka',
      displayName: 'Magaca Buuxa',
      language: 'Luqadda Nidaamka',
      theme: 'Muuqaalka',
      light: 'Iftiin (Light)',
      dark: 'Madow (Dark)',
      system: 'Nidaamka Qalabka',
      currency: 'Lacagta Aasaasiga ah',
      exchangeRate: 'Qiimaha Sarrifka (SOS halkii 1 USD)',
      timezone: 'Aagga Saacadda',
      enableAI: 'Fur Kaaliyaha AI ee Gemini',
      enableNotifications: 'Fur Xusuusinta & Ogeysiisyada',
      quietHours: 'Saacadaha Aamusnaanta',
      clearSensitiveCache: 'Nadiifi Kaydka Offline ee Caafimaadka',
      exportAllData: 'Soo deji Dhammaan Xogtaada (JSON)',
      deleteAccountData: 'Nadiifi Kaydka Offline ee Qalabkan',
    },
  },
};

export function getDict(lang: Language): Dictionary {
  return translations[lang] || translations.en;
}
