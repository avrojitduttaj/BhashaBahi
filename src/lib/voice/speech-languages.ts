export const SPEECH_LANGUAGES = [
  { tag: "hi-IN", label: "हिन्दी / Hinglish · Hindi + English" },
  { tag: "en-IN", label: "English (India)" },
  { tag: "bn-IN", label: "বাংলা · Bengali" },
  { tag: "gu-IN", label: "ગુજરાતી · Gujarati" },
  { tag: "kn-IN", label: "ಕನ್ನಡ · Kannada" },
  { tag: "ml-IN", label: "മലയാളം · Malayalam" },
  { tag: "mr-IN", label: "मराठी · Marathi" },
  { tag: "pa-IN", label: "ਪੰਜਾਬੀ · Punjabi" },
  { tag: "ta-IN", label: "தமிழ் · Tamil" },
  { tag: "te-IN", label: "తెలుగు · Telugu" },
  { tag: "ur-IN", label: "اردو · Urdu" },
] as const;

export type SpeechLanguageTag = (typeof SPEECH_LANGUAGES)[number]["tag"];
