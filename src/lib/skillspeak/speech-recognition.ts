import type { AppLanguage } from "./types";

interface RecognitionAlternativeLike {
  transcript: string;
}

interface RecognitionResultLike extends ArrayLike<RecognitionAlternativeLike> {
  isFinal: boolean;
}

interface RecognitionResultEventLike {
  results: ArrayLike<RecognitionResultLike>;
  resultIndex: number;
}

interface RecognitionErrorEventLike {
  error: string;
}

export interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: RecognitionResultEventLike) => void) | null;
  onerror: ((event: RecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type RecognitionConstructor = new () => BrowserSpeechRecognition;

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

export function createSpeechRecognition(): BrowserSpeechRecognition | null {
  if (typeof window === "undefined") return null;
  const speechWindow = window as SpeechWindow;
  const Recognition =
    speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  return Recognition ? new Recognition() : null;
}

export function speechLanguageCode(language: AppLanguage): string {
  return language === "hi" ? "hi-IN" : "en-IN";
}

export function recognitionErrorMessage(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access was blocked. Allow microphone access in your browser settings, then try again.";
    case "no-speech":
      return "We did not hear speech. Try again in a quieter place or use a sample transcript.";
    case "audio-capture":
      return "No microphone was found. Connect a microphone or use a sample transcript.";
    case "network":
      return "Speech recognition could not connect. Check your connection or use a sample transcript.";
    case "aborted":
      return "Recording was interrupted. You can try again when you are ready.";
    default:
      return "Speech recognition stopped unexpectedly. Please try again or use a sample transcript.";
  }
}
