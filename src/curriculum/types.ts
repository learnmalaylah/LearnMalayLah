export type CourseDirection = 'en-to-ms' | 'ms-to-en';

export type RegisterType = 'standard' | 'conversational' | 'both' | 'slang';

export type ReviewStatus = 'REVIEW_REQUIRED' | 'NATIVE_REVIEWED';

export interface RegisterFocus {
  standardForm: string;
  conversationalForm: string;
  contextNote: string;
  doNotOvergeneralize: string;
}

export interface VocabularyEntry {
  id: string;
  courseId: CourseDirection;
  lessonId: string;
  lemma: string;
  meaning: string;
  standardForm: string;
  conversationalForms: string[];
  register: RegisterType;
  exampleSentence: string;
  exampleTranslation: string;
  audioId: string;
  audioText: string;
  audioLang: 'ms-MY' | 'en-US';
  illustrationId?: string;
  usageTip?: string;
  tags: string[];
  reviewStatus: ReviewStatus;
}

interface ExerciseBase {
  id: string;
  prompt: string;
  subprompt?: string;
  register: RegisterType;
  standardAnswer: string;
  acceptedVariants: string[];
  explanation: string;
  usageTip?: string;
  audioId?: string;
  audioText?: string;
  audioLang?: 'ms-MY' | 'en-US';
  illustrationId?: string;
  sourceNotes: string;
  reviewStatus: ReviewStatus;
}

export interface MultipleChoiceExercise extends ExerciseBase {
  type: 'multiple-choice';
  options: {
    id: string;
    label: string;
    hint?: string;
  }[];
  correctOptionId: string;
}

export interface SentenceBuilderExercise extends ExerciseBase {
  type: 'sentence-builder';
  tokens: string[];
  distractors?: string[];
}

export interface TranslationExercise extends ExerciseBase {
  type: 'translation';
  placeholder: string;
  hintText?: string;
}

export interface WordMatchExercise extends ExerciseBase {
  type: 'word-match';
  pairs: {
    id: string;
    left: string;
    right: string;
  }[];
}

export interface FillBlankExercise extends ExerciseBase {
  type: 'fill-blank';
  sentenceBefore: string;
  sentenceAfter: string;
  choices: string[];
}

export interface ListeningExercise extends ExerciseBase {
  type: 'listening';
  transcript: string;
  transcriptTranslation: string;
  options: {
    id: string;
    label: string;
  }[];
  correctOptionId: string;
}

export interface PictureChoiceExercise extends ExerciseBase {
  type: 'picture-choice';
  options: {
    id: string;
    label: string;
    illustrationId: string;
  }[];
  correctOptionId: string;
}

export interface AudioToPictureExercise extends ExerciseBase {
  type: 'audio-to-picture';
  transcript: string;
  transcriptTranslation: string;
  options: {
    id: string;
    label: string;
    illustrationId: string;
  }[];
  correctOptionId: string;
}

export interface DialogueChoiceExercise extends ExerciseBase {
  type: 'dialogue-choice';
  speakerName: string;
  speakerLine: string;
  speakerTranslation: string;
  options: {
    id: string;
    label: string;
    hint?: string;
  }[];
  correctOptionId: string;
}

export interface VocabRecallExercise extends ExerciseBase {
  type: 'vocab-recall';
  cueText: string;
  placeholder: string;
  hintText?: string;
}

export type GuidedListeningMode =
  | 'read-along'
  | 'meaning'
  | 'missing-word'
  | 'passage'
  | 'independent'
  | 'dialogue';

export interface GuidedListeningDialogueLine {
  speaker: string;
  text: string;
}

export interface GuidedListeningTappableWord {
  word: string;
  audioId: string;
  audioText: string;
  audioLang: 'ms-MY' | 'en-US';
}

export interface GuidedListeningExercise extends ExerciseBase {
  type: 'guided-listening';
  mode: GuidedListeningMode;
  transcript: string;
  transcriptTranslation: string;
  /** Optional comprehension question displayed beneath the transcript */
  questionPrompt: string;
  /** For 'missing-word' mode: exact word masked as _____ in the transcript before submission */
  hiddenWord?: string;
  /** Default true for beginner modes; false for 'independent' mode (penalty-free toggle) */
  transcriptDefaultVisible?: boolean;
  /** Optional multi-speaker dialogue lines for 'dialogue' mode */
  dialogueLines?: GuidedListeningDialogueLine[];
  /** Optional tappable individual words backed by exact single-word MP3 recordings */
  tappableWords?: GuidedListeningTappableWord[];
  /** Post-submission vocabulary breakdown (never shown before checking answer) */
  vocabBreakdown?: { word: string; meaning: string }[];
  options: {
    id: string;
    label: string;
  }[];
  correctOptionId: string;
}

export interface SpeakingExercise extends ExerciseBase {
  type: 'speaking';
  speakingVariant: 'listen-repeat' | 'read-aloud' | 'speak-word' | 'complete-phrase';
  meaning: string;
  promptTemplate?: string;
}

export type Exercise =
  | MultipleChoiceExercise
  | SentenceBuilderExercise
  | TranslationExercise
  | WordMatchExercise
  | FillBlankExercise
  | ListeningExercise
  | GuidedListeningExercise
  | PictureChoiceExercise
  | AudioToPictureExercise
  | DialogueChoiceExercise
  | VocabRecallExercise
  | SpeakingExercise;

export type LessonKind = 'standard' | 'grammar' | 'listening' | 'reading' | 'mastery';

export interface ReadingPassage {
  title: string;
  genre: 'sign' | 'menu' | 'message' | 'notice' | 'story' | 'dialogue' | 'instructions' | 'invitation';
  text: string;
  translation: string;
  highlightedWords: Array<{ word: string; meaning: string }>;
  audioId?: string;
  audioText?: string;
  audioLang?: 'ms-MY' | 'en-US';
}

export interface GrammarScenarioCard {
  title: string;
  badge: string;
  participants: string;
  listenerIncluded?: boolean;
  example: string;
  translation: string;
}

export interface GrammarProgressiveStep {
  phrase: string;
  gloss: string;
  note?: string;
}

export interface GrammarWordBreakdown {
  word: string;
  role: string;
}

export interface GrammarExampleComparison {
  correct: string;
  incorrect?: string;
  translation: string;
  why: string;
}

export interface GrammarAudioWord {
  label: string;
  audioId: string;
  audioText: string;
  audioLang: 'ms-MY' | 'en-US';
}

export interface GrammarConcept {
  category: 'pronouns' | 'word-order' | 'verbs' | 'questions' | 'politeness';
  ruleTitle: string;
  memoryRule: string;
  explanation: string;
  progressiveSteps?: GrammarProgressiveStep[];
  scenarioCards?: GrammarScenarioCard[];
  wordBreakdown?: GrammarWordBreakdown[];
  examples: GrammarExampleComparison[];
  audioWords?: GrammarAudioWord[];
}

export interface Lesson {
  id: string;
  courseId: CourseDirection;
  unitId: string;
  order: number;
  lessonKind?: LessonKind;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  objective: string;
  status: 'playable' | 'planned';
  registerFocus: RegisterFocus;
  grammarConcept?: GrammarConcept;
  readingPassage?: ReadingPassage;
  culturalMicroNote: string;
  reviewTags: string[];
  reviewStatus: ReviewStatus;
  exercises: Exercise[];
  vocabulary: VocabularyEntry[];
}

export interface Unit {
  id: string;
  courseId: CourseDirection;
  chapterId?: 'chapter-1' | 'chapter-2' | 'chapter-3' | 'chapter-4' | 'chapter-5';
  order: number;
  stage: 'Starter' | 'Foundation' | 'Everyday' | 'Functional' | 'Applied';
  title: string;
  subtitle: string;
  objectives: string[];
  lessons: Lesson[];
}

export interface Course {
  id: CourseDirection;
  title: string;
  nativeTitle: string;
  subtitle: string;
  sourceLocale: 'en' | 'ms-MY';
  targetLocale: 'ms-MY' | 'en';
  level: string;
  description: string;
  units: Unit[];
}
