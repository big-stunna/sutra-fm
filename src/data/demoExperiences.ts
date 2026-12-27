export type SupportedLanguage = 'English' | 'Hindi' | 'Gujarati' | 'Tamil' | 'Hinglish';

export interface LanguageOption {
  id: SupportedLanguage;
  shortCode: string;
  label: string;
  nativeLabel: string;
  sampleLine: string;
  scriptNote: string;
  speakerLabel: string;
  previewSummary: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LearningExperience {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  language: SupportedLanguage;
  durationSeconds: number;
  durationLabel: string;
  lastAccessed: string;
  progress: number;
  coverImage: string;
  coverFallbackHue: string;
  chapterLabel: string;
  takeaways: string[];
  transcriptPreview: Record<SupportedLanguage, string>;
  quiz: QuizQuestion[];
  socialPosts: {
    linkedin: string;
    x: string;
  };
  isCompleted: boolean;
}

export const DEMO_AVATAR_URL = '/src/assets/images/avatar_demo_learner_1798376425431.jpg';

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    id: 'English',
    shortCode: 'EN',
    label: 'English',
    nativeLabel: 'English',
    sampleLine: 'Uninterrupted focus is built through deliberate daily rituals, not bursts of willpower.',
    scriptNote: 'Clear editorial narration',
    speakerLabel: 'Warm studio voice · Preview script',
    previewSummary: 'How deliberate quiet blocks protect your best thinking from constant context switching.',
  },
  {
    id: 'Hindi',
    shortCode: 'HI',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    sampleLine: 'गहरा ध्यान इच्छाशक्ति से नहीं, बल्कि रोज़ की शांत और स्पष्ट आदतों से बनता है।',
    scriptNote: 'देवनागरी · स्वाभाविक प्रवाह',
    speakerLabel: 'स्वाभाविक कथावाचन · पूर्वावलोकन',
    previewSummary: 'लगातार ध्यान भटकने के बीच हर दिन शांत कार्य-समय कैसे तय करें।',
  },
  {
    id: 'Gujarati',
    shortCode: 'GU',
    label: 'Gujarati',
    nativeLabel: 'ગુજરાતી',
    sampleLine: 'ઊંડું ધ્યાન માત્ર પ્રયત્નથી નહીં, પરંતુ રોજની સરળ અને નિયમિત ટેવોથી વિકસે છે.',
    scriptNote: 'ગુજરાતી લિપિ · સરળ ભાષા',
    speakerLabel: 'સ્વાભાવિક અવાજ · પૂર્વાવલોકન',
    previewSummary: 'નાના વિક્ષેપોને ઘટાડીને દરરોજ મહત્વના વિચાર માટે સમય કેવી રીતે કાઢવો.',
  },
  {
    id: 'Tamil',
    shortCode: 'TA',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    sampleLine: 'ஆழமான கவனம் என்பது தினசரி அமைதியான பழக்கங்களால் உருவாகும் ஒரு கலை.',
    scriptNote: 'தமிழ் எழுத்து · இயல்பான உச்சரிப்பு',
    speakerLabel: 'இயல்பான குரல் · முன்னோட்டம்',
    previewSummary: 'தினசரி இடையூறுகளைத் தவிர்த்து தெளிவான சிந்தனை நேரத்தை எவ்வாறு அமைப்பது.',
  },
  {
    id: 'Hinglish',
    shortCode: 'HG',
    label: 'Hinglish',
    nativeLabel: 'Hinglish',
    sampleLine: 'Deep focus willpower se nahi, balki roz ke simple quiet routines se develop hota hai.',
    scriptNote: 'Conversational · Bilingual blend',
    speakerLabel: 'Conversational preview · Demo script',
    previewSummary: 'Roz ke distractions ko kam karke apne best ideas ke liye uninterrupted time kaise banayein.',
  },
];

export const DEMO_EXPERIENCES: LearningExperience[] = [
  {
    id: 'deep-work',
    title: 'The Art of Deep Work',
    subtitle: 'Sustaining clear thought in an age of noise',
    description:
      'An original two-minute exploration of how uninterrupted blocks, quiet environments, and intentional transitions sharpen creative output.',
    category: 'Focus',
    language: 'English',
    durationSeconds: 134,
    durationLabel: '2:14',
    lastAccessed: 'Today · 8:40 AM',
    progress: 62,
    coverImage: '/src/assets/images/cover_deep_work_1798376422686.jpg',
    coverFallbackHue: 'from-[#EAF2FF] to-[#D8E7FF]',
    chapterLabel: 'Chapter notes · 2 min listen',
    takeaways: [
      'Protect a single 90-minute window before checking messages.',
      'Close open loops at the end of a session with a two-line next step.',
      'Attention residue fades fastest when breaks avoid quick feeds.',
    ],
    transcriptPreview: {
      English:
        'Every time you switch from a complex page to a quick message, a trace of your attention lingers behind. Real progress begins when you treat a single quiet hour as an appointment worth keeping.',
      Hindi:
        'हर बार जब आप किसी गहरे विषय से उठकर एक छोटे संदेश को देखते हैं, तो आपके ध्यान का एक हिस्सा वहीं अटका रह जाता है। असली स्पष्टता तब शुरू होती है जब आप शांत समय को एक ज़रूरी बैठक की तरह सुरक्षित रखते हैं।',
      Gujarati:
        'દરેક વખતે જ્યારે તમે ઊંડા વાંચનમાંથી કોઈ નાના સંદેશ તરફ જાઓ છો, ત્યારે તમારા ધ્યાનનો એક ભાગ પાછળ રહી જાય છે. સાચી સ્પષ્ટતા ત્યારે જ મળે છે જ્યારે તમે શાંત સમયને એક મહત્વની મુલાકાતની જેમ સાચવો છો.',
      Tamil:
        'ஒரு ஆழமான வாசிப்பிலிருந்து சிறிய செய்திக்கு நீங்கள் மாறும் ஒவ்வொரு முறையும், உங்கள் கவனத்தின் ஒரு பகுதி அங்கேயே தங்கிவிடுகிறது. அமைதியான நேரத்தை ஒரு முக்கியமான சந்திப்பாகப் பாதுகாக்கும்போது தெளிவு பிறக்கிறது.',
      Hinglish:
        'Har baar jab aap kisi complex topic se uth kar ek quick notification dekhte ho, aapka dhyan thoda wahin atka reh jaata hai. Asli clarity tab milti hai jab aap ek quiet hour ko non-negotiable meeting ki tarah protect karte ho.',
    },
    quiz: [
      {
        id: 'dw-1',
        question: 'Why does rapid task switching quietly lower thinking quality?',
        options: [
          'It creates attention residue that lags behind on the previous task.',
          'It eliminates the need to review notes afterward.',
          'It doubles reading speed without affecting comprehension.',
        ],
        correctIndex: 0,
        explanation:
          'Even after glancing at a brief message, part of your working attention stays tied to it, reducing clarity on the next task.',
      },
      {
        id: 'dw-2',
        question: 'What makes a focus block easier to repeat every day?',
        options: [
          'Waiting until every message is cleared first.',
          'Scheduling it as a calm, predictable window with a clear starting cue.',
          'Keeping three unrelated tabs open for inspiration.',
        ],
        correctIndex: 1,
        explanation:
          'Consistent cues lower friction so your mind settles into focused reading and writing without relying on willpower.',
      },
      {
        id: 'dw-3',
        question: 'Which shutdown habit helps preserve calm after a session?',
        options: [
          'Immediately starting a brand-new complex chapter.',
          'Leaving all open tasks undefined for the next morning.',
          'Writing a two-line note defining where you will resume next time.',
        ],
        correctIndex: 2,
        explanation:
          'Capturing your next step lets your mind rest between sessions and speeds up re-entry tomorrow.',
      },
    ],
    socialPosts: {
      linkedin:
        'Key takeaway from my 2-minute audio study session on deep focus:\n\nAttention does not snap back instantly after a quick interruption. Even a brief check leaves residue behind.\n\nThe simplest change I am trying this week: protecting one calm 90-minute reading window before opening messages, and ending with a two-line cue for tomorrow.\n\n#Learning #Focus #ReadingHabits',
      x: 'Quick reflection from a 2-min listen on deep focus: switching tasks costs more than the seconds on the clock. Protect one quiet window before checking feeds, and jot down tomorrow’s starting line before closing your notebook.',
    },
    isCompleted: false,
  },
  {
    id: 'atomic-habits',
    title: 'Atomic Habits — Building Better Systems',
    subtitle: 'Why small repeatable cues outlast big resolutions',
    description:
      'A concise original recap examining how environment design, tiny starting steps, and steady feedback turn reading goals into daily routines.',
    category: 'Systems',
    language: 'Hindi',
    durationSeconds: 126,
    durationLabel: '2:06',
    lastAccessed: 'Yesterday · 6:15 PM',
    progress: 100,
    coverImage: '/src/assets/images/cover_atomic_habits_1798376421558.jpg',
    coverFallbackHue: 'from-[#F7FAFF] to-[#EAF2FF]',
    chapterLabel: 'Systems notes · 2 min listen',
    takeaways: [
      'Shape the space around you so the helpful choice requires fewer steps.',
      'Shrink a new reading habit to two minutes until the routine sticks.',
      'Track consistency lightly instead of chasing perfection.',
    ],
    transcriptPreview: {
      English:
        'Big goals point in a direction, while quiet daily systems carry you there. When the friction drops around a small habit, showing up becomes natural.',
      Hindi:
        'बड़े लक्ष्य केवल दिशा दिखाते हैं, लेकिन रोज़ की छोटी प्रणालियाँ हमें वहाँ तक ले जाती हैं। जब किसी अच्छी आदत की शुरुआत आसान हो जाती है, तो निरंतरता अपने आप बनती है।',
      Gujarati:
        'મોટા લક્ષ્યો ફક્ત દિશા બતાવે છે, પરંતુ રોજની નાની વ્યવસ્થાઓ આપણને ત્યાં સુધી પહોંચાડે છે. જ્યારે સારી ટેવ શરૂ કરવી સરળ હોય છે, ત્યારે નિયમિતતા આપોઆપ બને છે.',
      Tamil:
        'பெரிய இலக்குகள் திசையை மட்டுமே காட்டுகின்றன; ஆனால் தினசரி சிறிய அமைப்புகள் நம்மை அங்கே கொண்டு சேர்க்கின்றன. ஒரு பழக்கத்தைத் தொடங்குவது எளிதாகும்போது தொடர்ச்சி இயல்பாகிறது.',
      Hinglish:
        'Bade goals sirf direction dete hain, par daily systems humein wahan tak le jaate hain. Jab kisi acchi habit ko start karne ki friction kam ho jaati hai, consistency naturally build hoti hai.',
    },
    quiz: [
      {
        id: 'ah-1',
        question: 'What differentiates a system from a goal?',
        options: [
          'A system focuses on the repeatable process rather than only the end result.',
          'A system requires more dramatic weekly changes.',
          'A goal removes the need for daily environment cues.',
        ],
        correctIndex: 0,
        explanation:
          'Goals define a destination, whereas systems shape the small actions that steadily move you forward.',
      },
      {
        id: 'ah-2',
        question: 'Why start a new reading ritual at just two minutes?',
        options: [
          'Because longer sessions never improve understanding.',
          'It makes showing up effortless enough to build identity and consistency.',
          'It prevents you from using bookmarks.',
        ],
        correctIndex: 1,
        explanation:
          'Establishing the habit of starting lowers resistance; depth grows naturally once the cue is dependable.',
      },
      {
        id: 'ah-3',
        question: 'How does environment design support learning?',
        options: [
          'By placing helpful cues in plain sight and moving distractions further away.',
          'By relying entirely on late-night motivation.',
          'By memorizing checklists without changing your desk.',
        ],
        correctIndex: 0,
        explanation:
          'Small adjustments to what is visible and convenient quietly shape repeated choices.',
      },
    ],
    socialPosts: {
      linkedin:
        'Just finished a concise 2-minute Hindi recap on building better systems.\n\nThe idea that stood out most: goals give direction, but low-friction environments decide what actually happens on a busy Tuesday.\n\nPutting a single chapter in view beats waiting for an ideal two-hour slot.\n\n#Habits #ContinuousLearning #Growth',
      x: 'Note from today’s 2-min listen: reduce friction on the habits you want, add a tiny bit of friction to the ones you do not. Small daily systems quietly compound.',
    },
    isCompleted: true,
  },
  {
    id: 'psychology-of-money',
    title: 'The Psychology of Money',
    subtitle: 'Patience, perspective, and long-term thinking',
    description:
      'Original reflections on why temperament, margin of safety, and personal definitions of "enough" shape calm decisions over time.',
    category: 'Perspective',
    language: 'Gujarati',
    durationSeconds: 142,
    durationLabel: '2:22',
    lastAccessed: '2 days ago',
    progress: 38,
    coverImage: '/src/assets/images/cover_psychology_money_1798376421696.jpg',
    coverFallbackHue: 'from-[#EAF2FF] to-[#D8E7FF]',
    chapterLabel: 'Core concepts · 2 min listen',
    takeaways: [
      'Good decisions often come from steadiness rather than clever forecasts.',
      'Leaving room for uncertainty protects long-term plans.',
      'Define what feels sufficient before comparing against others.',
    ],
    transcriptPreview: {
      English:
        'Financial wisdom is rarely about complex formulas alone. Much of it rests on patience, humility, and knowing how to stay composed when plans shift unexpectedly.',
      Hindi:
        'धन से जुड़ी समझदारी केवल कठिन गणनाओं में नहीं होती। यह धैर्य, संतुलन और बदलते हालात में शांत बने रहने के व्यवहार से जुड़ी होती है।',
      Gujarati:
        'નાણાકીય સમજણ માત્ર જટિલ ગણતરીઓ પર આધારિત નથી હોતી. તેનો મોટો ભાગ ધીરજ, સંતુલન અને અનિશ્ચિત સમયમાં શાંત રહેવાની ટેવ પર રહેલો છે.',
      Tamil:
        'பணம் பற்றிய தெளிவு என்பது சிக்கலான கணக்குகளில் மட்டுமே இல்லை. பொறுமை, சமநிலை மற்றும் எதிர்பாராத மாற்றங்களின்போது அமைதியாக இருக்கும் மனநிலையில்தான் அது உள்ளது.',
      Hinglish:
        'Smart long-term decisions sirf spreadsheets se nahi bante. Patience, margin of safety, aur apne liye "enough" define karna zyada fark laata hai.',
    },
    quiz: [
      {
        id: 'pm-1',
        question: 'Why does behavior often outweigh pure technical knowledge?',
        options: [
          'Because calm judgment governs decisions during unexpected moments.',
          'Because arithmetic no longer matters in planning.',
          'Because short-term trends are always predictable.',
        ],
        correctIndex: 0,
        explanation:
          'How someone responds under uncertainty shapes long-term outcomes more than knowing optimal formulas in calm periods.',
      },
      {
        id: 'pm-2',
        question: 'What is the practical role of leaving margin for error?',
        options: [
          'It slows down all curiosity permanently.',
          'It helps plans survive surprises without forcing reactive choices.',
          'It guarantees zero change over a decade.',
        ],
        correctIndex: 1,
        explanation:
          'Room for error gives your plans resilience so unexpected shifts do not undo years of patience.',
      },
      {
        id: 'pm-3',
        question: 'Why is defining personal sufficiency valuable?',
        options: [
          'It keeps comparison from constantly moving the finish line.',
          'It prevents setting thoughtful future goals.',
          'It removes the value of learning from others.',
        ],
        correctIndex: 0,
        explanation:
          'A clear sense of enough protects contentment and keeps decisions grounded in your own priorities.',
      },
    ],
    socialPosts: {
      linkedin:
        'Listened to a 2-minute reflection in Gujarati on temperament and long-term perspective.\n\nThree quiet ideas worth revisiting:\n1. Patience outlasts clever timing.\n2. Leaving room for surprises keeps plans steady.\n3. Knowing what is enough protects focus.\n\n#DecisionMaking #Perspective #Learning',
      x: 'Two minutes well spent: spreadsheets help model possibilities, but patience and room for surprise decide which plans actually endure.',
    },
    isCompleted: false,
  },
  {
    id: 'thinking-fast-slow',
    title: 'Thinking, Fast and Slow',
    subtitle: 'Noticing intuition alongside deliberate reasoning',
    description:
      'An original brief introduction to fast instinctive impressions, slower analytical checks, and how pauses sharpen everyday judgment.',
    category: 'Reasoning',
    language: 'Tamil',
    durationSeconds: 138,
    durationLabel: '2:18',
    lastAccessed: '4 days ago',
    progress: 100,
    coverImage: '/src/assets/images/cover_thinking_fast_1798376425544.jpg',
    coverFallbackHue: 'from-[#F7FAFF] to-[#D8E7FF]',
    chapterLabel: 'Mental models · 2 min listen',
    takeaways: [
      'Fast intuition keeps daily life fluid, yet can jump to tidy stories.',
      'A brief pause invites deliberate reasoning when the stakes matter.',
      'Reframing a question often surfaces assumptions we missed.',
    ],
    transcriptPreview: {
      English:
        'Two quiet partners share our decisions: quick pattern recognition that acts in a heartbeat, and slower reflection that checks whether the story holds up.',
      Hindi:
        'हमारे हर निर्णय के पीछे दो तरह की सोच काम करती है: एक तुरंत प्रतिक्रिया देने वाली सहज समझ, और दूसरी रुककर जाँचने वाली विवेकपूर्ण सोच।',
      Gujarati:
        'આપણા દરેક નિર્ણય પાછળ બે પ્રકારની વિચારસરણી કામ કરે છે: એક ઝડપથી પ્રતિક્રિયા આપતી સહજ સમજ, અને બીજી થોભીને તપાસ કરતી શાંત તર્કશક્તિ.',
      Tamil:
        'நமது முடிவுகளுக்குப் பின்னால் இரண்டு சிந்தனை முறைகள் உள்ளன: உடனடியாகச் செயல்படும் உள்ளுணர்வு, மற்றும் நிதானமாக ஆராய்ந்து பார்க்கும் பகுத்தறிவு.',
      Hinglish:
        'Humare decisions ke peeche do modes kaam karte hain: fast intuition jo turant pattern pakadta hai, aur slow reflection jo ruk kar check karta hai.',
    },
    quiz: [
      {
        id: 'tfs-1',
        question: 'When is fast instinctive thinking most helpful?',
        options: [
          'During familiar, low-stakes everyday moments where quick recognition works.',
          'Whenever checking subtle statistical trade-offs.',
          'When evaluating an unfamiliar long-term commitment.',
        ],
        correctIndex: 0,
        explanation:
          'Fast intuition saves energy on familiar cues; deliberate checking shines when assumptions could be costly.',
      },
      {
        id: 'tfs-2',
        question: 'What is a simple trigger to invite slower reflection?',
        options: [
          'Answering immediately before finishing the question.',
          'Pausing to rephrase the problem from an outside viewpoint.',
          'Ignoring contradicting details to keep momentum.',
        ],
        correctIndex: 1,
        explanation:
          'Restating a question creates distance and exposes framing assumptions that automatic responses may overlook.',
      },
      {
        id: 'tfs-3',
        question: 'Why do coherent stories sometimes mislead judgment?',
        options: [
          'Smooth narratives can feel convincing even when evidence is incomplete.',
          'Stories always contain accurate measurements.',
          'Deliberate reasoning dislikes clear writing.',
        ],
        correctIndex: 0,
        explanation:
          'Our minds love neat explanations, so noticing what might be missing is a useful habit.',
      },
    ],
    socialPosts: {
      linkedin:
        'Revisited an idea from a 2-minute Tamil audio briefing on fast vs. slow thinking.\n\nQuick intuition handles most of the day gracefully. The real upgrade is recognizing the handful of moments worth a calm five-second pause before deciding.\n\n#CriticalThinking #BehavioralScience #Learning',
      x: 'Thought from a 2-min listen: intuition is great for fluency, pause is great for accuracy. Knowing when to switch between the two is half of good judgment.',
    },
    isCompleted: true,
  },
];

export const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Your document',
    tool: 'PDF, notes, chapters',
    description: 'Start with a single page or saved reading list.',
  },
  {
    step: '02',
    title: 'AI understanding',
    tool: 'Sarvam Vision',
    description: 'Read structure, headings, and key concepts from documents.',
  },
  {
    step: '03',
    title: 'Content transformation',
    tool: 'Sarvam 105B',
    description: 'Shape core ideas into a crisp two-minute narrative arc.',
  },
  {
    step: '04',
    title: 'Language adaptation',
    tool: 'Mayura',
    description: 'Adapt phrasing naturally across Indian languages.',
  },
  {
    step: '05',
    title: 'Natural voice',
    tool: 'Bulbul',
    description: 'Prepare calm, expressive speech for easy listening.',
  },
];

export const DEMO_METRICS = [
  { label: 'Minutes learned', value: '48', unit: 'min', note: 'Sample week total' },
  { label: 'Experiences completed', value: '12', unit: 'saved', note: 'Across 4 languages' },
  { label: 'Quiz accuracy', value: '89', unit: '%', note: '3-question checks' },
  { label: 'Learning streak', value: '6', unit: 'days', note: 'Demo rhythm' },
];
