export type RimauAnimationState =
  | 'idle'
  | 'blinking'
  | 'waving'
  | 'thinking'
  | 'curious'
  | 'encouraging'
  | 'listening'
  | 'speaking'
  | 'explaining'
  | 'comforting'
  | 'correct'
  | 'incorrect'
  | 'thumbs-up'
  | 'jumping'
  | 'cheering'
  | 'combo'
  | 'perfect'
  | 'streak'
  | 'achievement'
  | 'welcome-back'
  | 'loading';

export const RIMAU_ANIMATION_STATES: {
  id: RimauAnimationState;
  label: string;
  sampleCaption: string;
}[] = [
  { id: 'idle', label: 'Idle Breathing', sampleCaption: 'Ready to learn Malay!' },
  { id: 'blinking', label: 'Blinking', sampleCaption: 'Listening closely with you.' },
  { id: 'waving', label: 'Waving Hello', sampleCaption: 'Selamat datang! Hello there!' },
  { id: 'thinking', label: 'Thinking', sampleCaption: 'Hmm... take your time!' },
  { id: 'curious', label: 'Curious', sampleCaption: 'Ooh, let us explore this Malaysian phrase!' },
  { id: 'encouraging', label: 'Encouraging', sampleCaption: 'Bagus! Steady practice makes it click.' },
  { id: 'listening', label: 'Listening', sampleCaption: 'Listen closely — try Slow speed anytime.' },
  { id: 'speaking', label: 'Speaking', sampleCaption: 'Speak naturally at your own pace!' },
  { id: 'explaining', label: 'Explaining', sampleCaption: 'Here is a quick tip to remember this!' },
  { id: 'comforting', label: 'Comforting', sampleCaption: 'Tak apa! Every mistake helps you learn.' },
  { id: 'correct', label: 'Correct Answer', sampleCaption: 'Bagus! Spot on!' },
  { id: 'incorrect', label: 'Incorrect Support', sampleCaption: 'Tak apa! Cuba lagi.' },
  { id: 'thumbs-up', label: 'Thumbs-Up', sampleCaption: 'Pandai! Nice work!' },
  { id: 'jumping', label: 'Jumping', sampleCaption: 'Hebat! Rimau jumps for joy!' },
  { id: 'cheering', label: 'Clapping / Cheering', sampleCaption: 'Terbaik! Keep that energy!' },
  { id: 'combo', label: 'Combo Celebration', sampleCaption: 'Kombo mantap! Unstoppable!' },
  { id: 'perfect', label: 'Perfect Lesson', sampleCaption: 'Syabas! 100% Perfect Lesson!' },
  { id: 'streak', label: 'Daily Streak', sampleCaption: 'Daily streak burning bright!' },
  { id: 'achievement', label: 'Achievement', sampleCaption: 'New badge unlocked!' },
  { id: 'welcome-back', label: 'Welcome Back', sampleCaption: 'Selamat kembali! Ready for a quick round?' },
  { id: 'loading', label: 'Loading', sampleCaption: 'Preparing your next Malaysian phrase...' },
];
