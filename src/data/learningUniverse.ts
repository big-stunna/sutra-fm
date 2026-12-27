import type { SupportedLanguage } from './demoExperiences';

export type ContentType =
  | 'Research Paper'
  | 'Lecture Notes'
  | 'Book Chapter'
  | 'Article'
  | 'Academic PDF'
  | 'Report'
  | 'Study Notes'
  | 'Presentation';

export type KnowledgeCategory =
  | 'Science & Technology'
  | 'Psychology'
  | 'Business'
  | 'History'
  | 'Personal Growth'
  | 'Engineering'
  | 'Design'
  | 'General Knowledge';

export const KNOWLEDGE_CATEGORIES: KnowledgeCategory[] = [
  'Science & Technology',
  'Psychology',
  'Business',
  'History',
  'Personal Growth',
  'Engineering',
  'Design',
  'General Knowledge',
];

export interface TakeawayItem {
  id: string;
  experienceId: string;
  text: string;
  sourceTitle: string;
  category: KnowledgeCategory;
  savedDate: string;
}

export interface QuizQuestionItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type LessonJobStatus = 'queued' | 'reading' | 'generating' | 'synthesizing' | 'ready' | 'failed';

export interface UniverseExperience {
  id: string;
  title: string;
  sourceLabel: string;
  description: string;
  contentType: ContentType;
  category: KnowledgeCategory;
  language: SupportedLanguage;
  durationSeconds: number;
  durationLabel: string;
  lastAccessed: string;
  initialProgress: number;
  coverVariant: 'photo' | 'paper' | 'notebook' | 'editorial' | 'blueprint' | 'slides';
  coverImage?: string;
  coverAccent: string;
  featured?: boolean;
  trending?: boolean;
  isBookmarkedInitially?: boolean;
  takeaways: TakeawayItem[];
  transcripts: Record<SupportedLanguage, string>;
  quiz: QuizQuestionItem[];
  socialPosts: {
    linkedin: string;
    x: string;
  };
  jobStatus?: LessonJobStatus;
  jobError?: string;
  jobStyle?: string;
  sourceText?: string;
  sourceFilePath?: string;
  sourceUrl?: string;
  isReferenceOnly?: boolean;
  audioPaths?: Partial<Record<SupportedLanguage, string>>;
}

export interface AudioBookmark {
  id: string;
  seconds: number;
  label: string;
}

export interface QuestDefinition {
  id: 'quest-listen' | 'quest-quiz' | 'quest-revisit';
  title: string;
  description: string;
  xpReward: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  criteriaLabel: string;
  iconKey: 'headphones' | 'compass' | 'layers' | 'flame' | 'award' | 'globe' | 'share' | 'file' | 'target';
}

export interface LevelDefinition {
  level: number;
  name: string;
  minXp: number;
  maxXp: number;
}

export const LEVELS: LevelDefinition[] = [
  { level: 1, name: 'Curious Beginner', minXp: 0, maxXp: 199 },
  { level: 2, name: 'Idea Explorer', minXp: 200, maxXp: 499 },
  { level: 3, name: 'Knowledge Seeker', minXp: 500, maxXp: 899 },
  { level: 4, name: 'Deep Thinker', minXp: 900, maxXp: 1399 },
  { level: 5, name: 'Wisdom Builder', minXp: 1400, maxXp: 2500 },
];

export const DAILY_QUESTS: QuestDefinition[] = [
  {
    id: 'quest-listen',
    title: 'Listen to one learning episode',
    description: 'Press play on any session and reach the end (or mark it complete).',
    xpReward: 20,
  },
  {
    id: 'quest-quiz',
    title: 'Complete one knowledge quiz',
    description: 'Answer all three questions inside any experience player.',
    xpReward: 15,
  },
  {
    id: 'quest-revisit',
    title: 'Save three useful ideas',
    description: 'Bookmark key takeaways from sessions or tap to mark today’s reflection complete.',
    xpReward: 15,
  },
];

export const DAILY_QUEST_BONUS_XP = 25;

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-listen',
    title: 'First Learning Session',
    description: 'Completed your very first concise audio learning experience.',
    criteriaLabel: '1 session completed',
    iconKey: 'headphones',
  },
  {
    id: 'curious-mind',
    title: '5 Sessions Completed',
    description: 'Built momentum across five completed knowledge sessions.',
    criteriaLabel: '5 sessions completed',
    iconKey: 'compass',
  },
  {
    id: 'knowledge-seeker',
    title: '10 Sessions Completed',
    description: 'Transformed curiosity into a steady habit across ten sessions.',
    criteriaLabel: '10 sessions completed',
    iconKey: 'layers',
  },
  {
    id: 'seven-day-streak',
    title: '7-Day Learning Streak',
    description: 'Showed up to learn every single day for a full week.',
    criteriaLabel: '7-day learning streak',
    iconKey: 'flame',
  },
  {
    id: 'first-published',
    title: 'First Published Resource',
    description: 'Shared your first learning experience, notes, or milestone with the community.',
    criteriaLabel: '1 resource published',
    iconKey: 'share',
  },
  {
    id: 'first-research-paper',
    title: 'First Research Paper',
    description: 'Completed a full research paper briefing and locked in its core findings.',
    criteriaLabel: '1 research paper completed',
    iconKey: 'file',
  },
  {
    id: 'weekly-goal-achieved',
    title: 'Weekly Goal Achieved',
    description: 'Met your weekly learning minutes target with steady consistency.',
    criteriaLabel: '210+ min in a week',
    iconKey: 'target',
  },
  {
    id: 'quiz-champion',
    title: 'Quiz Champion',
    description: 'Scored 3 out of 3 on a knowledge check to lock concepts in.',
    criteriaLabel: 'Perfect 3/3 quiz score',
    iconKey: 'award',
  },
  {
    id: 'multilingual-explorer',
    title: 'Multilingual Explorer',
    description: 'Experienced ideas in three or more languages on Sutra.fm.',
    criteriaLabel: '3 languages explored',
    iconKey: 'globe',
  },
];

export const UNIVERSE_EXPERIENCES: UniverseExperience[] = [
  {
    id: 'crispr-primer',
    title: 'How Gene Editing Works Without Jargon',
    sourceLabel: 'Open Biology Review · PDF Paper',
    description:
      'A clear two-minute walkthrough of guide RNA, cellular repair pathways, and why precision editing matters in modern medicine.',
    contentType: 'Research Paper',
    category: 'Science & Technology',
    language: 'English',
    durationSeconds: 138,
    durationLabel: '2:18',
    lastAccessed: 'Sample lesson',
    initialProgress: 0,
    coverVariant: 'paper',
    coverAccent: '#3478F6',
    featured: true,
    trending: true,
    isBookmarkedInitially: true,
    takeaways: [
      {
        id: 'tk-crispr-1',
        experienceId: 'crispr-primer',
        text: 'Guide RNA acts like an address label, directing molecular scissors to one exact stretch of DNA.',
        sourceTitle: 'How Gene Editing Works Without Jargon',
        category: 'Science & Technology',
        savedDate: 'Today',
      },
      {
        id: 'tk-crispr-2',
        experienceId: 'crispr-primer',
        text: 'Most edits rely on the cell’s own repair crew to stitch or update the targeted sequence.',
        sourceTitle: 'How Gene Editing Works Without Jargon',
        category: 'Science & Technology',
        savedDate: 'Today',
      },
      {
        id: 'tk-crispr-3',
        experienceId: 'crispr-primer',
        text: 'Safety reviews focus heavily on avoiding unintended off-target edits elsewhere in the genome.',
        sourceTitle: 'How Gene Editing Works Without Jargon',
        category: 'Science & Technology',
        savedDate: 'Today',
      },
    ],
    transcripts: {
      English:
        'Imagine finding a single misspelled word in a thousand-page library. Gene editing pairs a short molecular address slip with a precision cutter so researchers can inspect and repair exact lines of biological code.',
      Hindi:
        'कल्पना कीजिए कि एक हज़ार पन्नों की लाइब्रेरी में किसी एक गलत शब्द को ढूँढना हो। जीन एडिटिंग एक छोटे आणविक पते को सटीक कैंची के साथ जोड़ती है, ताकि वैज्ञानिक सही स्थान की मरम्मत कर सकें।',
      Gujarati:
        'એક હજાર પાનાંની લાયબ્રેરીમાંથી એક ખોટો શબ્દ શોધવાની કલ્પના કરો. જીન એડિટિંગ એક ચોક્કસ સરનામા સાથે સૂક્ષ્મ કાતરને જોડીને યોગ્ય સ્થળે સુધારો કરવાની રીત આપે છે.',
      Tamil:
        'ஆயிரம் பக்கங்கள் கொண்ட நூலகத்தில் ஒரு எழுத்துப் பிழையைக் கண்டுபிடிப்பதைப் போலக் கற்பனை செய்யுங்கள். மரபணு திருத்தம் ஒரு துல்லியமான வழிகாட்டியுடன் குறிப்பிட்ட இடத்தைச் சரிசெய்ய உதவுகிறது.',
      Hinglish:
        'Imagine karo 1,000 pages ki library mein ek single typo dhoondna. Gene editing ek molecular address label aur precision cutter ko pair karke exact sequence ko repair karta hai.',
    },
    quiz: [
      {
        id: 'cr-1',
        question: 'What role does guide RNA play during targeted editing?',
        options: [
          'It identifies the exact DNA location to target.',
          'It replaces the entire cell nucleus automatically.',
          'It permanently speeds up cell division.',
        ],
        correctIndex: 0,
        explanation:
          'Guide RNA matches a specific sequence so the editing enzyme arrives at the intended spot.',
      },
      {
        id: 'cr-2',
        question: 'What usually completes the change after a targeted cut?',
        options: [
          'An external electric signal.',
          'The cell’s natural DNA repair pathways.',
          'Deleting surrounding chromosomes.',
        ],
        correctIndex: 1,
        explanation:
          'Cells constantly monitor broken strands and repair them using endogenous enzymes.',
      },
      {
        id: 'cr-3',
        question: 'Why do researchers carefully check off-target activity?',
        options: [
          'To ensure similar sequences elsewhere remain untouched.',
          'To make the paper title shorter.',
          'To avoid needing laboratory controls.',
        ],
        correctIndex: 0,
        explanation:
          'Precision matters because unintended edits at look-alike sites could cause unwanted biological effects.',
      },
    ],
    socialPosts: {
      linkedin:
        'Turned a dense biology review PDF into a 2-minute audio walkthrough today.\n\nThe analogy that clicked: guide RNA works like a precise address label, while the cell’s own repair crew does the quiet stitching.\n\n#ScienceCommunication #Learning #Biotech',
      x: 'Learned in 2 mins from a research PDF: gene editing works by pairing a molecular address slip (guide RNA) with the cell’s own repair toolkit.',
    },
  },
  {
    id: 'distributed-systems-101',
    title: 'Consensus in Distributed Systems',
    sourceLabel: 'CS 402 · Lecture Notes',
    description:
      'Original lecture recap breaking down leader election, heartbeats, and why servers still agree even when messages arrive late.',
    contentType: 'Lecture Notes',
    category: 'Engineering',
    language: 'Hinglish',
    durationSeconds: 145,
    durationLabel: '2:25',
    lastAccessed: 'Sample lesson',
    initialProgress: 0,
    coverVariant: 'blueprint',
    coverAccent: '#17345F',
    trending: true,
    isBookmarkedInitially: true,
    takeaways: [
      {
        id: 'tk-dist-1',
        experienceId: 'distributed-systems-101',
        text: 'Quorums guarantee overlap: any two majorities share at least one node that remembers the latest decision.',
        sourceTitle: 'Consensus in Distributed Systems',
        category: 'Engineering',
        savedDate: 'Today',
      },
      {
        id: 'tk-dist-2',
        experienceId: 'distributed-systems-101',
        text: 'Heartbeats detect silent failures gently without halting healthy replicas.',
        sourceTitle: 'Consensus in Distributed Systems',
        category: 'Engineering',
        savedDate: 'Yesterday',
      },
    ],
    transcripts: {
      English:
        'When five independent servers must agree on one sequence of events over an unreliable network, majorities save the day. Any two majorities always overlap on at least one member.',
      Hindi:
        'जब पाँच अलग-अलग सर्वरों को एक अनिश्चित नेटवर्क पर एक ही क्रम पर सहमत होना हो, तो बहुमत काम आता है। दो बहुमत समूहों में कम से कम एक सदस्य हमेशा साझा रहता है।',
      Gujarati:
        'જ્યારે પાંચ અલગ સર્વરોને એક જ નિર્ણય પર સંમત થવાનું હોય ત્યારે બહુમતી ઉપયોગી બને છે, કારણ કે બે બહુમતી જૂથોમાં ઓછામાં ઓછો એક સભ્ય સમાન હોય છે.',
      Tamil:
        'ஐந்து தனித்தனி சேவையகங்கள் ஒரு முடிவில் ஒத்துப்போக வேண்டியிருக்கும்போது பெரும்பான்மை உதவுகிறது; இரண்டு பெரும்பான்மை குழுக்களிலும் குறைந்தது ஒரு உறுப்பினர் பொதுவாக இருப்பார்.',
      Hinglish:
        'Jab 5 servers ko ek unreliable network par same timeline agree karni ho, majority quorum magic kaam karta hai — do majorities mein hamesha kam se kam ek node overlap karta hai.',
    },
    quiz: [
      {
        id: 'ds-1',
        question: 'Why do quorum-based protocols rely on a majority of nodes?',
        options: [
          'Any two majorities always share at least one overlapping node.',
          'Majorities eliminate all network latency.',
          'Only one server needs to stay powered on forever.',
        ],
        correctIndex: 0,
        explanation:
          'Overlap ensures the latest committed decision cannot be silently forgotten during elections.',
      },
      {
        id: 'ds-2',
        question: 'What is the purpose of periodic leader heartbeats?',
        options: [
          'To encrypt database passwords.',
          'To reassure followers the leader is active and avoid unnecessary elections.',
          'To compress log files to zero bytes.',
        ],
        correctIndex: 1,
        explanation:
          'Heartbeats keep the cluster calm and only trigger re-election if the leader stops responding.',
      },
      {
        id: 'ds-3',
        question: 'If a cluster has 5 nodes, how many form a majority quorum?',
        options: ['2 nodes', '3 nodes', '5 nodes'],
        correctIndex: 1,
        explanation:
          'More than half of five is three nodes, allowing the system to survive two node failures.',
      },
    ],
    socialPosts: {
      linkedin:
        'Revision note from my CS lecture audio recap:\n\nWhy do distributed databases love odd numbers like 3 or 5 nodes? Because any two majorities always overlap by at least one server — keeping state consistent even when a node drops out.\n\n#SoftwareEngineering #DistributedSystems #CSNotes',
      x: 'Lecture takeaway in 2 mins: majority quorums work because any two majorities share at least one overlapping node carrying the latest state.',
    },
  },
  {
    id: 'deep-work',
    title: 'The Art of Deep Work',
    sourceLabel: 'Reading Notes · Book Chapter',
    description:
      'Original chapter reflections exploring attention residue, structured calm windows, and shutting down open mental loops.',
    contentType: 'Book Chapter',
    category: 'Personal Growth',
    language: 'English',
    durationSeconds: 134,
    durationLabel: '2:14',
    lastAccessed: 'Sample lesson',
    initialProgress: 0,
    coverVariant: 'photo',
    coverImage: '/src/assets/images/cover_deep_work_1798376422686.jpg',
    coverAccent: '#3478F6',
    isBookmarkedInitially: true,
    takeaways: [
      {
        id: 'tk-dw-1',
        experienceId: 'deep-work',
        text: 'Attention residue lingers after even a brief glance at an inbox; one calm block outperforms ten fragmented slices.',
        sourceTitle: 'The Art of Deep Work',
        category: 'Personal Growth',
        savedDate: 'Yesterday',
      },
      {
        id: 'tk-dw-2',
        experienceId: 'deep-work',
        text: 'End every study block with a two-line note defining where tomorrow begins.',
        sourceTitle: 'The Art of Deep Work',
        category: 'Personal Growth',
        savedDate: '2 days ago',
      },
    ],
    transcripts: {
      English:
        'Every time you switch from a complex page to a quick message, a trace of your attention lingers behind. Real progress begins when you treat a single quiet hour as an appointment worth keeping.',
      Hindi:
        'हर बार जब आप किसी गहरे विषय से उठकर एक छोटे संदेश को देखते हैं, तो ध्यान का एक हिस्सा वहीं अटका रह जाता है। असली स्पष्टता शांत समय को सुरक्षित रखने से शुरू होती है।',
      Gujarati:
        'દરેક વખતે ઊંડા વાંચનમાંથી નાના સંદેશ તરફ જતી વખતે ધ્યાનનો એક ભાગ પાછળ રહી જાય છે. સાચી સ્પષ્ટતા શાંત સમયને સાચવવાથી મળે છે.',
      Tamil:
        'ஆழமான வாசிப்பிலிருந்து சிறிய செய்திக்கு மாறும் ஒவ்வொரு முறையும் கவனத்தின் ஒரு பகுதி தங்கிவிடுகிறது. அமைதியான நேரத்தைப் பாதுகாக்கும்போது தெளிவு பிறக்கிறது.',
      Hinglish:
        'Har baar quick notification check karne par attention residue peeche reh jaata hai. Ek calm 90-minute window sabse bada upgrade hai.',
    },
    quiz: [
      {
        id: 'dw-1',
        question: 'Why does rapid task switching lower thinking quality?',
        options: [
          'It leaves attention residue tied to the previous task.',
          'It removes the need for breaks.',
          'It makes reading impossible on screens.',
        ],
        correctIndex: 0,
        explanation:
          'A portion of working memory remains attached to the interrupted topic, softening clarity.',
      },
      {
        id: 'dw-2',
        question: 'What makes focus windows easier to repeat?',
        options: [
          'Waiting for an empty inbox first.',
          'A predictable daily cue and quiet starting ritual.',
          'Keeping extra chat apps open.',
        ],
        correctIndex: 1,
        explanation:
          'Predictable routines lower decision fatigue so deep thinking starts smoothly.',
      },
      {
        id: 'dw-3',
        question: 'Which shutdown habit keeps your mind calm afterward?',
        options: [
          'Jotting down a two-line starting cue for the next day.',
          'Starting another demanding chapter late at night.',
          'Deleting today’s notes.',
        ],
        correctIndex: 0,
        explanation:
          'Naming your next step frees your mind to rest until tomorrow.',
      },
    ],
    socialPosts: {
      linkedin:
        'One habit from my focus notes worth keeping: protect a single quiet window before opening messages, and write tomorrow’s starting line before closing your desk.',
      x: 'Quiet insight: attention does not snap back immediately after a brief check. Protect one calm block each morning.',
    },
  },
  {
    id: 'atomic-habits',
    title: 'Systems Over Sudden Resolutions',
    sourceLabel: 'Habit Study · Book Chapter',
    description:
      'Why designing low-friction cues and two-minute entry steps quietly outperforms bursts of motivation.',
    contentType: 'Book Chapter',
    category: 'Personal Growth',
    language: 'Hindi',
    durationSeconds: 126,
    durationLabel: '2:06',
    lastAccessed: 'Sample lesson',
    initialProgress: 0,
    coverVariant: 'photo',
    coverImage: '/src/assets/images/cover_atomic_habits_1798376421558.jpg',
    coverAccent: '#69B8E8',
    takeaways: [
      {
        id: 'tk-ah-1',
        experienceId: 'atomic-habits',
        text: 'Make the right next step visually obvious and shrink its starting time to two minutes.',
        sourceTitle: 'Systems Over Sudden Resolutions',
        category: 'Personal Growth',
        savedDate: '2 days ago',
      },
    ],
    transcripts: {
      English:
        'Big goals point in a direction, while quiet daily systems carry you there. When friction drops around a small habit, showing up becomes natural.',
      Hindi:
        'बड़े लक्ष्य केवल दिशा दिखाते हैं, लेकिन रोज़ की छोटी प्रणालियाँ हमें वहाँ तक ले जाती हैं। जब शुरुआत आसान होती है तो निरंतरता अपने आप बनती है।',
      Gujarati:
        'મોટા લક્ષ્યો દિશા બતાવે છે, પરંતુ રોજની નાની વ્યવસ્થાઓ ત્યાં સુધી પહોંચાડે છે.',
      Tamil:
        'பெரிய இலக்குகள் திசையைக் காட்டுகின்றன; தினசரி சிறிய அமைப்புகள் நம்மை அங்கே கொண்டு சேர்க்கின்றன.',
      Hinglish:
        'Bade goals sirf direction dete hain, par daily low-friction systems humein consistently aage badhate hain.',
    },
    quiz: [
      {
        id: 'ah-1',
        question: 'How does a system differ from a goal?',
        options: [
          'It centers on the repeatable daily process.',
          'It avoids tracking any progress.',
          'It relies purely on occasional willpower.',
        ],
        correctIndex: 0,
        explanation:
          'Processes shape what you actually do on ordinary days.',
      },
      {
        id: 'ah-2',
        question: 'Why start a reading habit at just two minutes?',
        options: [
          'It makes showing up effortless enough to stick.',
          'Long sessions never help learning.',
          'It replaces curiosity altogether.',
        ],
        correctIndex: 0,
        explanation:
          'Consistency forms first; duration expands naturally once the cue is dependable.',
      },
      {
        id: 'ah-3',
        question: 'Which environment shift supports learning?',
        options: [
          'Placing study cues where you naturally sit.',
          'Hiding notebooks inside deep drawers.',
          'Relying only on midnight alarms.',
        ],
        correctIndex: 0,
        explanation:
          'Visible cues gently steer everyday attention.',
      },
    ],
    socialPosts: {
      linkedin:
        'Listened to a 2-minute Hindi recap on systems vs. goals: shrinking the first step to two minutes builds stronger habits than waiting for an ideal free evening.',
      x: 'Systems beat willpower on busy Tuesdays. Lower the friction to begin.',
    },
  },
  {
    id: 'psychology-of-money',
    title: 'Temperament & Long-Term Perspective',
    sourceLabel: 'Behavioral Economics · Study Notes',
    description:
      'Original briefing exploring margin of safety, patience under uncertainty, and defining personal sufficiency.',
    contentType: 'Study Notes',
    category: 'Business',
    language: 'Gujarati',
    durationSeconds: 142,
    durationLabel: '2:22',
    lastAccessed: 'Sample lesson',
    initialProgress: 0,
    coverVariant: 'photo',
    coverImage: '/src/assets/images/cover_psychology_money_1798376421696.jpg',
    coverAccent: '#3478F6',
    takeaways: [
      {
        id: 'tk-pm-1',
        experienceId: 'psychology-of-money',
        text: 'Leaving room for unexpected shifts keeps long-term plans steady without reactive decisions.',
        sourceTitle: 'Temperament & Long-Term Perspective',
        category: 'Business',
        savedDate: '3 days ago',
      },
    ],
    transcripts: {
      English:
        'Sound long-term judgment relies on patience, humility, and leaving room for surprises when plans evolve.',
      Hindi:
        'समझदारी केवल कठिन गणनाओं में नहीं, बल्कि धैर्य और बदलते हालात में शांत रहने के व्यवहार में है।',
      Gujarati:
        'નાણાકીય સમજણ માત્ર જટિલ ગણતરીઓમાં નથી; ધીરજ, સંતુલન અને અનિશ્ચિત સમયમાં શાંત રહેવાની ટેવમાં છે.',
      Tamil:
        'பொறுமையும் சமநிலையும் நீண்டகால முடிவுகளை நிலைத்திருக்கச் செய்கின்றன.',
      Hinglish:
        'Spreadsheets help model options, par patience aur margin of safety decide karte hain ki plans endure karenge ya nahi.',
    },
    quiz: [
      {
        id: 'pm-1',
        question: 'What protects long-term plans against surprises?',
        options: ['Leaving a thoughtful margin for error.', 'Assuming zero volatility.', 'Copying short-term trends.'],
        correctIndex: 0,
        explanation: 'A buffer prevents temporary shifts from forcing hurried choices.',
      },
      {
        id: 'pm-2',
        question: 'Why define what feels sufficient?',
        options: ['So comparison stops moving the finish line.', 'To avoid setting any goals.', 'To ignore planning.'],
        correctIndex: 0,
        explanation: 'Clarity on sufficiency keeps decisions aligned with your own priorities.',
      },
      {
        id: 'pm-3',
        question: 'What often matters more than clever forecasts?',
        options: ['Calm, repeatable temperament.', 'Perfect timing guesses.', 'Frequent strategy changes.'],
        correctIndex: 0,
        explanation: 'Behavior during uncertainty drives long-horizon durability.',
      },
    ],
    socialPosts: {
      linkedin:
        'Gujarati audio note takeaway: margin of safety is quiet humility built into a plan — leaving space for the surprises no spreadsheet predicts.',
      x: 'Calm temperament and margin for error endure longer than clever forecasts.',
    },
  },
  {
    id: 'thinking-fast-slow',
    title: 'Fast Intuition vs. Slow Reflection',
    sourceLabel: 'Cognitive Science · Academic PDF',
    description:
      'Understanding automatic pattern recognition, cognitive shortcuts, and when a calm five-second pause pays off.',
    contentType: 'Academic PDF',
    category: 'Psychology',
    language: 'Tamil',
    durationSeconds: 138,
    durationLabel: '2:18',
    lastAccessed: 'Sample lesson',
    initialProgress: 0,
    coverVariant: 'photo',
    coverImage: '/src/assets/images/cover_thinking_fast_1798376425544.jpg',
    coverAccent: '#17345F',
    takeaways: [
      {
        id: 'tk-tfs-1',
        experienceId: 'thinking-fast-slow',
        text: 'Intuition excels at fluent everyday cues; deliberate pausing excels when framing assumptions hide risk.',
        sourceTitle: 'Fast Intuition vs. Slow Reflection',
        category: 'Psychology',
        savedDate: '4 days ago',
      },
    ],
    transcripts: {
      English:
        'Two quiet partners share our decisions: quick pattern recognition that acts in a heartbeat, and slower reflection that checks whether the story holds up.',
      Hindi:
        'हर निर्णय के पीछे दो सोच काम करती हैं: तुरंत प्रतिक्रिया देने वाली सहज समझ और रुककर जाँचने वाली विवेकपूर्ण सोच।',
      Gujarati:
        'દરેક નિર્ણય પાછળ સહજ સમજ અને શાંત તર્કશક્તિ એમ બે વિચારધારાઓ કામ કરે છે.',
      Tamil:
        'நமது முடிவுகளுக்குப் பின்னால் உடனடி உள்ளுணர்வும் நிதானமான பகுத்தறிவும் இணைந்து செயல்படுகின்றன.',
      Hinglish:
        'Fast intuition daily flow sambhalta hai, par slow reflection important decisions mein blind spots pakadta hai.',
    },
    quiz: [
      {
        id: 'tfs-1',
        question: 'When is fast intuition most reliable?',
        options: ['In familiar, low-stakes everyday moments.', 'When checking subtle probability trade-offs.', 'When signing unfamiliar contracts.'],
        correctIndex: 0,
        explanation: 'Pattern recognition shines where feedback has been frequent and clear.',
      },
      {
        id: 'tfs-2',
        question: 'What invites deliberate reasoning?',
        options: ['Rephrasing the problem from an outside perspective.', 'Answering instantly.', 'Ignoring contrary details.'],
        correctIndex: 0,
        explanation: 'Reframing slows down automatic stories and surfaces hidden assumptions.',
      },
      {
        id: 'tfs-3',
        question: 'Why can smooth narratives mislead us?',
        options: ['Tidy stories feel persuasive even with incomplete evidence.', 'Clear writing is always inaccurate.', 'Facts cannot be summarized.'],
        correctIndex: 0,
        explanation: 'Our minds prefer coherence, so checking missing data is a wise pause.',
      },
    ],
    socialPosts: {
      linkedin:
        'Tamil study briefing insight: intuition keeps our days fluid, while a five-second pause catches framing assumptions before big choices.',
      x: 'Intuition for fluency, pause for accuracy.',
    },
  },
  {
    id: 'swiss-typography',
    title: 'Visual Hierarchy & Swiss Grid Design',
    sourceLabel: 'Design Seminar · Presentation',
    description:
      'How proportion, quiet whitespace, and deliberate contrast guide a reader’s eye effortlessly across any page or screen.',
    contentType: 'Presentation',
    category: 'Design',
    language: 'English',
    durationSeconds: 118,
    durationLabel: '1:58',
    lastAccessed: 'Sample lesson',
    initialProgress: 0,
    coverVariant: 'slides',
    coverAccent: '#69B8E8',
    featured: true,
    takeaways: [
      {
        id: 'tk-des-1',
        experienceId: 'swiss-typography',
        text: 'Hierarchy works best when spacing and scale carry the structure instead of decorative borders.',
        sourceTitle: 'Visual Hierarchy & Swiss Grid Design',
        category: 'Design',
        savedDate: '5 days ago',
      },
    ],
    transcripts: {
      English:
        'Great typography disappears into comprehension. When alignment, whitespace, and clear scale work together, readers scan naturally without feeling pushed.',
      Hindi:
        'बेहतरीन टाइपोग्राफी आँखों पर जोर नहीं डालती। संतुलित जगह और स्पष्ट अनुपात पाठक को सहज दिशा देते हैं।',
      Gujarati:
        'શ્રેષ્ઠ ટાઇપોગ્રાફી વાંચનને સરળ બનાવે છે. યોગ્ય જગ્યા અને માપ વાચકને સ્વાભાવિક માર્ગ બતાવે છે.',
      Tamil:
        'சிறந்த வடிவமைப்பு வாசிப்பை எளிதாக்குகிறது; தெளிவான இடைவெளியும் அளவும் கண்களை இயல்பாக வழிநடத்துகின்றன.',
      Hinglish:
        'Strong hierarchy ke liye heavy boxes ki zaroorat nahi hoti — clean whitespace aur clear type scale saara kaam kar dete hain.',
    },
    quiz: [
      {
        id: 'des-1',
        question: 'What creates clarity without visual clutter?',
        options: ['Thoughtful whitespace and scale contrast.', 'Adding thick borders around every element.', 'Using six competing colors.'],
        correctIndex: 0,
        explanation: 'Whitespace groups related ideas naturally while reducing cognitive noise.',
      },
      {
        id: 'des-2',
        question: 'Why limit active display and body font families?',
        options: ['It preserves cohesion and quick scannability.', 'Browsers only render one letter size.', 'Readers dislike serif fonts.'],
        correctIndex: 0,
        explanation: 'Restraint creates an unmistakable voice across a product.',
      },
      {
        id: 'des-3',
        question: 'What should readers notice first on a slide?',
        options: ['One clear focal anchor.', 'Every footnote simultaneously.', 'The page footer.'],
        correctIndex: 0,
        explanation: 'A single focal point guides attention sequentially through the message.',
      },
    ],
    socialPosts: {
      linkedin:
        'Reviewed my design seminar deck as a 2-minute audio clip: let spacing and typographic scale do the organizing before reaching for another box or border.',
      x: 'Design reminder: whitespace is active structure, not leftover room.',
    },
  },
  {
    id: 'indus-urban-planning',
    title: 'Drainage & Geometry of Harappan Cities',
    sourceLabel: 'History Essay · Article',
    description:
      'Exploring standardized brick ratios, covered civic drains, and water planning across ancient Indus Valley settlements.',
    contentType: 'Article',
    category: 'History',
    language: 'Hindi',
    durationSeconds: 152,
    durationLabel: '2:32',
    lastAccessed: 'Sample lesson',
    initialProgress: 0,
    coverVariant: 'editorial',
    coverAccent: '#17345F',
    trending: true,
    takeaways: [],
    transcripts: {
      English:
        'Long before modern zoning manuals, Indus Valley builders laid brick ratios of 1:2:4 across cities hundreds of kilometers apart, aligning streets for airflow and drainage.',
      Hindi:
        'आधुनिक नगर नियोजन से बहुत पहले सिंधु घाटी के शहरों में 1:2:4 अनुपात की मानक ईंटों और ढकी हुई जल निकासी व्यवस्था का उपयोग किया जाता था।',
      Gujarati:
        'આધુનિક શહેરી આયોજન પહેલાં સિંધુ ખીણનાં શહેરોમાં 1:2:4 માપની ઈંટો અને સુવ્યવસ્થિત ગટર વ્યવસ્થા હતી.',
      Tamil:
        'நவீன நகரத் திட்டமிடலுக்கு முன்பே சிந்து சமவெளி நகரங்களில் 1:2:4 விகித செங்கற்களும் வடிகால் அமைப்புகளும் இருந்தன.',
      Hinglish:
        'Modern city planning se hazaron saal pehle Indus Valley cities mein standardized 1:2:4 bricks aur covered drainage grids ban chuke the.',
    },
    quiz: [
      {
        id: 'his-1',
        question: 'What brick ratio is widely associated with Harappan architecture?',
        options: ['1:2:4', '1:5:9', '2:2:3'],
        correctIndex: 0,
        explanation: 'The 1:2:4 proportion enabled strong interlocking masonry across distant settlements.',
      },
      {
        id: 'his-2',
        question: 'Why are covered street drains notable in these ancient cities?',
        options: ['They reflect systematic civic attention to sanitation and maintenance.', 'They were only decorative sculptures.', 'They replaced roads completely.'],
        correctIndex: 0,
        explanation: 'Removable stone slabs allowed routine cleaning and reliable wastewater flow.',
      },
      {
        id: 'his-3',
        question: 'What does widespread standardization suggest?',
        options: ['Shared technical knowledge and coordinated trade standards.', 'Zero regional contact.', 'Only temporary encampments.'],
        correctIndex: 0,
        explanation: 'Consistent measurements across vast distances point to shared civic practices.',
      },
    ],
    socialPosts: {
      linkedin:
        'Fascinating 2-minute history article on Harappan civic engineering: standardized 1:2:4 bricks and covered drainage systems designed for maintenance thousands of years ago.',
      x: 'Ancient engineering still impresses: Indus Valley cities built covered drains with removable inspection slabs.',
    },
  },
  {
    id: 'climate-grid-storage',
    title: 'Grid-Scale Batteries & Renewable Peaks',
    sourceLabel: 'Annual Energy Brief · Report',
    description:
      'Key findings on storing midday solar surges, balancing evening demand, and emerging iron-air storage concepts.',
    contentType: 'Report',
    category: 'Science & Technology',
    language: 'English',
    durationSeconds: 130,
    durationLabel: '2:10',
    lastAccessed: 'Sample lesson',
    initialProgress: 0,
    coverVariant: 'paper',
    coverAccent: '#3A9D78',
    takeaways: [],
    transcripts: {
      English:
        'Generating clean electricity at noon is only half the puzzle; shifting that energy gracefully into evening hours is where modern storage unlocks reliability.',
      Hindi:
        'दोपहर में स्वच्छ बिजली बनाना आधी चुनौती है; उसे शाम के समय तक सुरक्षित सहेजना असली समाधान है।',
      Gujarati:
        'બપોરે સ્વચ્છ વીજળી બનાવવી એ અડધું કામ છે; સાંજ માટે તેનો સંગ્રહ કરવો એ મુખ્ય ચાવી છે.',
      Tamil:
        'பகலில் புதுப்பிக்கத்தக்க மின்சாரம் தயாரிப்பது முதல் படி; மாலை நேரப் பயன்பாட்டிற்கு அதைச் சேமிப்பதே முக்கிய சவால்.',
      Hinglish:
        'Noon solar peaks ko generate karna easy hai; real engineering game evening demand ke liye clean energy store karna hai.',
    },
    quiz: [
      {
        id: 'en-1',
        question: 'Why does grid storage matter for solar energy?',
        options: ['It shifts abundant midday generation into evening demand hours.', 'It prevents sunlight from hitting panels.', 'It removes transmission lines everywhere.'],
        correctIndex: 0,
        explanation: 'Storage bridges the timing gap between peak sunshine and evening household usage.',
      },
      {
        id: 'en-2',
        question: 'What advantage do long-duration concepts like iron-air aim for?',
        options: ['Lower material cost for multi-day backup.', 'Fitting inside a wristwatch.', 'Running only during winter.'],
        correctIndex: 0,
        explanation: 'Abundant materials like iron target economical multi-day grid resilience.',
      },
      {
        id: 'en-3',
        question: 'What pair of metrics best summarizes storage needs?',
        options: ['Power capacity and duration.', 'Color and weight only.', 'Brand slogan and font.'],
        correctIndex: 0,
        explanation: 'Grids care both about how fast power flows and for how many hours it lasts.',
      },
    ],
    socialPosts: {
      linkedin:
        'Read through an annual energy brief in 2 minutes: renewable generation is surging — now grid storage turns midday peaks into steady evening reliability.',
      x: 'Clean energy summary in one line: generation starts the transition, storage steadies it.',
    },
  },
  {
    id: 'everyday-curiosity',
    title: 'How Good Questions Reshape Conversations',
    sourceLabel: 'Editorial Essay · Article',
    description:
      'Why open curiosity, reflective pauses, and follow-up listening turn routine meetings into memorable exchanges.',
    contentType: 'Article',
    category: 'General Knowledge',
    language: 'Gujarati',
    durationSeconds: 112,
    durationLabel: '1:52',
    lastAccessed: 'Sample lesson',
    initialProgress: 0,
    coverVariant: 'notebook',
    coverAccent: '#3478F6',
    takeaways: [],
    transcripts: {
      English:
        'A thoughtful follow-up question signals genuine attention and often reveals the perspective neither person expected to find.',
      Hindi:
        'एक अच्छा अनुवर्ती सवाल सच्चे ध्यान का संकेत देता है और अक्सर नई समझ के दरवाजे खोलता है।',
      Gujarati:
        'એક વિચારશીલ અનુગામી પ્રશ્ન સાચા ધ્યાનનો સંકેત આપે છે અને નવો દ્રષ્ટિકોણ ખોલે છે.',
      Tamil:
        'ஒரு சிந்தனையுள்ள தொடர் கேள்வி உண்மையான கவனத்தைக் காட்டி புதிய பார்வைகளைத் திறக்கிறது.',
      Hinglish:
        'Ek simple follow-up question conversations ko transactional se memorable bana deta hai.',
    },
    quiz: [
      {
        id: 'eq-1',
        question: 'What do open-ended questions encourage?',
        options: ['Richer perspective and reflection.', 'Only yes or no replies.', 'Shorter listening.'],
        correctIndex: 0,
        explanation: 'Open prompts invite stories, reasoning, and nuance.',
      },
      {
        id: 'eq-2',
        question: 'What does a good follow-up question signal?',
        options: ['That you were genuinely listening.', 'Impatience to change topics.', 'Memorized scripts.'],
        correctIndex: 0,
        explanation: 'Building directly on what someone shared creates trust.',
      },
      {
        id: 'eq-3',
        question: 'Why pause briefly after someone finishes speaking?',
        options: ['To absorb their point and invite any deeper thought.', 'To check notifications.', 'To interrupt faster.'],
        correctIndex: 0,
        explanation: 'Brief quiet moments often bring out the clearest insight.',
      },
    ],
    socialPosts: {
      linkedin:
        'Quick 2-minute reflection: curiosity shines brightest in the second question — the follow-up that shows you truly heard the first answer.',
      x: 'Better conversations start with a calm pause and a thoughtful follow-up.',
    },
  },
];

export const WEEKLY_ACTIVITY_TEMPLATE = [
  { day: 'Mon', minutes: 28 },
  { day: 'Tue', minutes: 34 },
  { day: 'Wed', minutes: 22 },
  { day: 'Thu', minutes: 41 },
  { day: 'Fri', minutes: 36 },
  { day: 'Sat', minutes: 46 },
  { day: 'Sun', minutes: 18 },
];

export const FEATURED_COLLECTIONS = [
  {
    id: 'col-science',
    title: 'Clear Science in 10 Minutes',
    description: 'Four jargon-free primers spanning biology, clean energy, and systems engineering.',
    countLabel: '4 sessions · 9 min total',
    category: 'Science & Technology' as KnowledgeCategory,
  },
  {
    id: 'col-students',
    title: 'Calm Exam & Lecture Prep',
    description: 'Structured notes and quick 3-question checks built for busy college weeks.',
    countLabel: '3 sessions · 7 min total',
    category: 'Engineering' as KnowledgeCategory,
  },
  {
    id: 'col-thinking',
    title: 'Models for Everyday Decisions',
    description: 'Behavioral economics, habit systems, and deliberate reasoning without fluff.',
    countLabel: '3 sessions · 7 min total',
    category: 'Psychology' as KnowledgeCategory,
  },
];
