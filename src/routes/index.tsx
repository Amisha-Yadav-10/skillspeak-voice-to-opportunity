import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  AudioLines,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  CircleAlert,
  GraduationCap,
  Languages,
  LoaderCircle,
  MapPin,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SAMPLE_JOBS } from "@/lib/skillspeak/jobs";
import { matchJobs } from "@/lib/skillspeak/matching";
import { generateProfile } from "@/lib/skillspeak/profile";
import {
  createSpeechRecognition,
  recognitionErrorMessage,
  speechLanguageCode,
  type BrowserSpeechRecognition,
} from "@/lib/skillspeak/speech-recognition";
import type {
  AppLanguage,
  CandidateProfile,
  JobMatch,
} from "@/lib/skillspeak/types";

const PROFILE_STORAGE_KEY = "skillspeak.confirmed-profile.v1";
const NOT_PROVIDED = "Not provided";

const DEMO_TRANSCRIPTS: Record<AppLanguage, string> = {
  en: "I have completed my MBA and have experience in recruitment and talent sourcing. I am looking for an HR opportunity in Mumbai with a hybrid work mode.",
  hi: "Maine MBA complete kiya hai. Mujhe recruitment aur talent sourcing ka experience hai. Main HR ya Talent Acquisition ki job dhundh rahi hoon. Mujhe Mumbai mein hybrid role prefer hai.",
};

type JourneyStep = "speak" | "profile" | "matches";
type SpeechState = "idle" | "speaking" | "paused";

function isCandidateProfile(value: unknown): value is CandidateProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Record<string, unknown>;
  return (
    typeof profile["name"] === "string" &&
    typeof profile["education"] === "string" &&
    Array.isArray(profile["skills"]) &&
    profile["skills"].every((skill) => typeof skill === "string") &&
    typeof profile["experience"] === "string" &&
    typeof profile["projectsAchievements"] === "string" &&
    typeof profile["preferredRole"] === "string" &&
    typeof profile["preferredLocation"] === "string" &&
    typeof profile["preferredWorkMode"] === "string" &&
    typeof profile["experienceLevel"] === "string"
  );
}

function profileSummary(
  profile: CandidateProfile,
  language: AppLanguage,
): string {
  const skills =
    profile.skills.length > 0 ? profile.skills.join(", ") : NOT_PROVIDED;
  if (language === "hi") {
    return `यह आपकी SkillSpeak प्रोफ़ाइल है। शिक्षा: ${profile.education}। कौशल: ${skills}। अनुभव: ${profile.experience}। पसंदीदा भूमिका: ${profile.preferredRole}। पसंदीदा स्थान: ${profile.preferredLocation}। काम का तरीका: ${profile.preferredWorkMode}।`;
  }
  return `Your SkillSpeak profile. Education: ${profile.education}. Skills: ${skills}. Experience: ${profile.experience}. Preferred role: ${profile.preferredRole}. Preferred location: ${profile.preferredLocation}. Work preference: ${profile.preferredWorkMode}.`;
}

function recommendationText(
  profile: CandidateProfile,
  matches: JobMatch[],
  language: AppLanguage,
): string {
  const summary = profileSummary(profile, language);
  const opportunities = matches.map((match, index) => {
    const reason = match.whyRelevant.join(" ");
    if (language === "hi") {
      return `${index + 1}. ${match.job.title} at ${match.job.company}. ${match.score} प्रतिशत मेल। ${reason}`;
    }
    return `${index + 1}. ${match.job.title} at ${match.job.company}. ${match.score} percent match. ${reason}`;
  });
  const heading =
    language === "hi"
      ? "आपके लिए नमूना अवसर हैं।"
      : "Here are your sample opportunities.";
  return [summary, heading, ...opportunities].join("\n\n");
}

function JourneyProgress({ activeStep }: { activeStep: JourneyStep }) {
  const steps: Array<{
    id: JourneyStep;
    number: string;
    label: string;
    note: string;
  }> = [
    { id: "speak", number: "01", label: "Speak", note: "Share your story" },
    {
      id: "profile",
      number: "02",
      label: "Build profile",
      note: "Review your details",
    },
    {
      id: "matches",
      number: "03",
      label: "Discover jobs",
      note: "Hear your matches",
    },
  ];
  const activeIndex = steps.findIndex((step) => step.id === activeStep);

  return (
    <ol
      className="journey-progress mb-8 grid gap-3 sm:grid-cols-3"
      aria-label="Your opportunity journey"
    >
      {steps.map((step, index) => {
        const complete = index < activeIndex;
        const active = step.id === activeStep;
        return (
          <li
            key={step.id}
            aria-current={active ? "step" : undefined}
            className={`journey-step flex min-w-0 items-center gap-3 rounded-lg border px-4 py-3 ${active ? "border-primary bg-card surface-shadow" : "border-border bg-card/70"}`}
          >
            <span
              className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${active || complete ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
            >
              {complete ? (
                <Check aria-hidden="true" className="size-4" />
              ) : (
                step.number
              )}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                {step.label}
              </span>
              <span className="block text-xs text-muted-foreground">
                {step.note}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function AudioControls({
  canSpeak,
  state,
  onPlay,
  onPause,
  onStop,
}: {
  canSpeak: boolean;
  state: SpeechState;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
}) {
  return (
    <div
      className="flex items-center gap-2"
      aria-label="Spoken recommendation controls"
    >
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label={state === "paused" ? "Resume speaking" : "Play spoken text"}
        title={state === "paused" ? "Resume" : "Play"}
        disabled={!canSpeak}
        onClick={onPlay}
      >
        {state === "paused" ? (
          <Play aria-hidden="true" />
        ) : (
          <Volume2 aria-hidden="true" />
        )}
      </Button>
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label="Pause speaking"
        title="Pause"
        disabled={state !== "speaking"}
        onClick={onPause}
      >
        <Pause aria-hidden="true" />
      </Button>
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label="Stop speaking"
        title="Stop"
        disabled={state === "idle"}
        onClick={onStop}
      >
        <Square aria-hidden="true" />
      </Button>
      <span className="ml-1 text-xs text-muted-foreground" aria-live="polite">
        {state === "speaking"
          ? "Speaking"
          : state === "paused"
            ? "Paused"
            : "Play aloud"}
      </span>
    </div>
  );
}

function Index() {
  const [language, setLanguage] = useState<AppLanguage>("en");
  const [step, setStep] = useState<JourneyStep>("speak");
  const [transcript, setTranscript] = useState("");
  const [draftProfile, setDraftProfile] = useState<CandidateProfile | null>(
    null,
  );
  const [confirmedProfile, setConfirmedProfile] =
    useState<CandidateProfile | null>(null);
  const [matches, setMatches] = useState<JobMatch[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recognitionAvailable, setRecognitionAvailable] = useState(false);
  const [speechAvailable, setSpeechAvailable] = useState(false);
  const [speechState, setSpeechState] = useState<SpeechState>("idle");
  const [spokenText, setSpokenText] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [storageMessage, setStorageMessage] = useState("");
  const [demoMode, setDemoMode] = useState(false);
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const processingTimerRef = useRef<number | null>(null);

  const stepIndex = useMemo(
    () => ({ speak: 0, profile: 1, matches: 2 })[step],
    [step],
  );

  useEffect(() => {
    setRecognitionAvailable(createSpeechRecognition() !== null);
    setSpeechAvailable(
      typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        typeof SpeechSynthesisUtterance !== "undefined",
    );

    try {
      const saved = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!saved) return;
      const parsed: unknown = JSON.parse(saved);
      if (!isCandidateProfile(parsed)) return;
      const restoredMatches = matchJobs(parsed);
      setConfirmedProfile(parsed);
      setDraftProfile(parsed);
      setMatches(restoredMatches);
      setStep("matches");
      setFallbackUsed(true);
      setSpokenText(recommendationText(parsed, restoredMatches, "en"));
      setStorageMessage(
        "Your confirmed profile was restored from this browser.",
      );
    } catch {
      setStorageMessage(
        "Your saved profile could not be opened. You can create a new one below.",
      );
    }
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (processingTimerRef.current !== null)
        window.clearTimeout(processingTimerRef.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window)
        window.speechSynthesis.cancel();
    };
  }, []);

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window)
      window.speechSynthesis.cancel();
    setSpeechState("idle");
  }, []);

  const startFreshProfile = useCallback(() => {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    if (processingTimerRef.current !== null)
      window.clearTimeout(processingTimerRef.current);
    stopSpeech();
    setStep("speak");
    setTranscript("");
    setDraftProfile(null);
    setConfirmedProfile(null);
    setMatches([]);
    setIsListening(false);
    setIsProcessing(false);
    setErrorMessage("");
    setStorageMessage("");
    setDemoMode(false);
    setFallbackUsed(false);
    setSpokenText("");
    try {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      setStorageMessage("This browser could not clear the saved profile.");
    }
  }, [stopSpeech]);

  const buildDraft = useCallback(
    (
      sourceText: string,
      selectedLanguage: AppLanguage,
      markAsDemo: boolean,
    ) => {
      const cleanedTranscript = sourceText.trim();
      if (!cleanedTranscript) {
        setErrorMessage(
          "Add a few words about your skills or experience before building a profile.",
        );
        return;
      }

      setErrorMessage("");
      setIsProcessing(true);
      setFallbackUsed(true);
      setDemoMode(markAsDemo);
      setStep("speak");
      if (processingTimerRef.current !== null)
        window.clearTimeout(processingTimerRef.current);
      processingTimerRef.current = window.setTimeout(() => {
        const nextProfile = generateProfile(cleanedTranscript);
        setDraftProfile(nextProfile);
        setSpokenText(profileSummary(nextProfile, selectedLanguage));
        setStep("profile");
        setIsProcessing(false);
        processingTimerRef.current = null;
      }, 320);
    },
    [],
  );

  const runSampleDemo = useCallback(
    (selectedLanguage: AppLanguage) => {
      startFreshProfile();
      setLanguage(selectedLanguage);
      const sample = DEMO_TRANSCRIPTS[selectedLanguage];
      setTranscript(sample);
      setDemoMode(true);
      buildDraft(sample, selectedLanguage, true);
    },
    [buildDraft, startFreshProfile],
  );

  const loadSampleTranscript = useCallback(() => {
    startFreshProfile();
    const sample = DEMO_TRANSCRIPTS[language];
    setTranscript(sample);
    setDemoMode(true);
  }, [language, startFreshProfile]);

  const startRecording = useCallback(() => {
    setErrorMessage("");
    const recognition = createSpeechRecognition();
    if (!recognition) {
      setRecognitionAvailable(false);
      setErrorMessage(
        "Voice input is not supported in this browser. You can type a transcript or try a sample demo.",
      );
      return;
    }

    recognition.lang = speechLanguageCode(language);
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    let heardSpeech = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      const parts: string[] = [];
      for (
        let index = event.resultIndex;
        index < event.results.length;
        index += 1
      ) {
        const result = event.results[index];
        const firstAlternative = result?.[0];
        if (firstAlternative?.transcript)
          parts.push(firstAlternative.transcript);
      }
      const resultText = parts.join(" ").trim();
      if (resultText) {
        heardSpeech = true;
        setTranscript(resultText);
        setErrorMessage("");
      }
    };
    recognition.onerror = (event) => {
      setErrorMessage(recognitionErrorMessage(event.error));
      setIsListening(false);
      recognitionRef.current = null;
    };
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      if (!heardSpeech)
        setErrorMessage(
          (current) =>
            current ||
            "We did not catch any words. Please try again or load a sample transcript.",
        );
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setErrorMessage(
        "The microphone could not start. Check browser permission and try again.",
      );
    }
  }, [language]);

  const stopRecording = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const playText = useCallback(
    (text: string) => {
      if (!speechAvailable || !text.trim()) {
        setErrorMessage(
          "Spoken audio is not available in this browser. Your recommendation text is still shown below.",
        );
        return;
      }
      if (speechState === "paused") {
        window.speechSynthesis.resume();
        setSpeechState("speaking");
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const langCode = speechLanguageCode(language);
      utterance.lang = langCode;
      const voices = window.speechSynthesis.getVoices();
      const voice =
        voices.find(
          (candidate) =>
            candidate.lang.toLowerCase() === langCode.toLowerCase(),
        ) ??
        voices.find((candidate) =>
          candidate.lang.toLowerCase().startsWith(language),
        );
      if (voice) utterance.voice = voice;
      utterance.onstart = () => setSpeechState("speaking");
      utterance.onend = () => setSpeechState("idle");
      utterance.onerror = () => {
        setSpeechState("idle");
        setErrorMessage(
          "Your browser could not play the spoken response. The full text remains available.",
        );
      };
      window.speechSynthesis.speak(utterance);
    },
    [language, speechAvailable, speechState],
  );

  const pauseSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window)
      window.speechSynthesis.pause();
    setSpeechState("paused");
  }, []);

  const confirmProfile = useCallback(() => {
    if (!draftProfile) return;
    setErrorMessage("");
    setIsProcessing(true);
    if (processingTimerRef.current !== null)
      window.clearTimeout(processingTimerRef.current);
    processingTimerRef.current = window.setTimeout(() => {
      const nextMatches = matchJobs(draftProfile);
      setConfirmedProfile(draftProfile);
      setMatches(nextMatches);
      setFallbackUsed(true);
      setStep("matches");
      setSpokenText(recommendationText(draftProfile, nextMatches, language));
      setIsProcessing(false);
      processingTimerRef.current = null;
      try {
        window.localStorage.setItem(
          PROFILE_STORAGE_KEY,
          JSON.stringify(draftProfile),
        );
        setStorageMessage("Profile confirmed and saved on this browser.");
      } catch {
        setStorageMessage(
          "Your profile is ready, but this browser could not save it for your next visit.",
        );
      }
    }, 240);
  }, [draftProfile, language]);

  const updateProfile = useCallback(
    <K extends keyof CandidateProfile>(key: K, value: CandidateProfile[K]) => {
      setDraftProfile((current) =>
        current ? { ...current, [key]: value } : current,
      );
    },
    [],
  );

  const editProfile = useCallback(() => {
    if (confirmedProfile) setDraftProfile(confirmedProfile);
    setStep("profile");
    setErrorMessage("");
    stopSpeech();
  }, [confirmedProfile, stopSpeech]);

  const speakOneMatch = useCallback(
    (match: JobMatch, index: number) => {
      const reason = match.whyRelevant.join(" ");
      const text =
        language === "hi"
          ? `नमूना अवसर ${index + 1}: ${match.job.title}, ${match.job.company}. ${match.score} प्रतिशत मेल। ${reason}`
          : `Sample opportunity ${index + 1}: ${match.job.title}, ${match.job.company}. ${match.score} percent match. ${reason}`;
      setSpokenText(text);
      playText(text);
    },
    [language, playText],
  );

  const captureTitle =
    step === "speak"
      ? "Your next opportunity starts with your voice."
      : step === "profile"
        ? "Your story, shaped into a profile."
        : "A clearer path to your next role.";

  return (
    <div className="app-canvas min-h-screen text-foreground">
      <header className="border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <a
            href="#main"
            className="flex min-w-0 items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <AudioLines aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg font-extrabold leading-tight">
                SkillSpeak
              </span>
              <span className="hidden text-xs text-muted-foreground sm:block">
                Your Talent. Your Voice. Your World.
              </span>
            </span>
          </a>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div
              className="flex items-center rounded-lg border border-border bg-card p-1"
              role="group"
              aria-label="Speech language"
            >
              <Button
                type="button"
                size="sm"
                variant={language === "en" ? "default" : "ghost"}
                aria-pressed={language === "en"}
                onClick={() => setLanguage("en")}
              >
                English
              </Button>
              <Button
                type="button"
                size="sm"
                variant={language === "hi" ? "default" : "ghost"}
                aria-pressed={language === "hi"}
                onClick={() => setLanguage("hi")}
              >
                हिन्दी
              </Button>
            </div>
            {step !== "speak" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="hidden sm:inline-flex"
                onClick={startFreshProfile}
              >
                <RotateCcw aria-hidden="true" /> Start over
              </Button>
            )}
          </div>
        </div>
      </header>

      <main
        id="main"
        className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:px-8"
      >
        <section
          className="mb-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end"
          aria-labelledby="page-title"
        >
          <div className="max-w-3xl">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="border-primary/20 bg-accent text-primary"
              >
                VOICE-FIRST OPPORTUNITY DISCOVERY
              </Badge>
              {demoMode && (
                <Badge variant="secondary" className="gap-1">
                  <Sparkles aria-hidden="true" className="size-3" /> Demo
                  transcript
                </Badge>
              )}
            </div>
            <h1
              id="page-title"
              className="max-w-3xl font-display text-4xl font-extrabold leading-tight text-foreground sm:text-5xl"
            >
              {captureTitle}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              Speak in Hindi or English. SkillSpeak turns what you know into a
              profile and sample job matches you can listen to.
            </p>
          </div>
          <div className="hidden items-center gap-3 rounded-lg border border-border/80 bg-card/75 px-4 py-3 lg:flex">
            <span className="flex size-10 items-center justify-center rounded-full bg-brand-blue-wash text-primary">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </span>
            <span className="max-w-48 text-sm leading-5 text-muted-foreground">
              No account needed. Your voice recording is never saved.
            </span>
          </div>
        </section>

        <JourneyProgress activeStep={step} />

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-lg border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-foreground"
          >
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-destructive"
            />
            <span>{errorMessage}</span>
          </div>
        )}
        {storageMessage && (
          <p role="status" className="mb-5 text-sm text-muted-foreground">
            {storageMessage}
          </p>
        )}

        {step === "speak" && (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.75fr)]">
            <section
              className="rounded-lg border border-border bg-card p-5 surface-shadow sm:p-7"
              aria-labelledby="capture-heading"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary">
                    <Languages aria-hidden="true" className="size-4" /> Start
                    with your story
                  </div>
                  <h2
                    id="capture-heading"
                    className="font-display text-xl font-bold"
                  >
                    What have you learned or done?
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
                    Share your education, work experience, skills, and the kind
                    of role you want next.
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className="border-border bg-background text-muted-foreground"
                >
                  {language === "hi" ? "भाषा: हिन्दी" : "Language: English"}
                </Badge>
              </div>

              <div className="my-7 flex flex-col items-center justify-center rounded-lg bg-brand-blue-wash/55 px-5 py-7 text-center">
                <div className="relative mb-4 flex size-28 items-center justify-center">
                  {isListening && (
                    <span
                      aria-hidden="true"
                      className="voice-pulse absolute inset-1 rounded-full border-2 border-primary/35"
                    />
                  )}
                  {isListening && (
                    <span
                      aria-hidden="true"
                      className="voice-pulse-delay absolute inset-1 rounded-full border-2 border-primary/25"
                    />
                  )}
                  <Button
                    type="button"
                    size="icon"
                    aria-label={
                      isListening ? "Stop recording" : "Start voice recording"
                    }
                    title={isListening ? "Stop recording" : "Start speaking"}
                    className="relative z-10 size-20 rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90 focus-visible:ring-4"
                    onClick={isListening ? stopRecording : startRecording}
                  >
                    {isListening ? (
                      <Square
                        aria-hidden="true"
                        className="size-7 fill-current"
                      />
                    ) : (
                      <Mic aria-hidden="true" className="size-8" />
                    )}
                  </Button>
                </div>
                <p
                  className="font-display text-lg font-bold"
                  aria-live="polite"
                >
                  {isListening ? "Listening…" : "Tap to speak"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isListening
                    ? "Speak naturally. You can stop whenever you are ready."
                    : "Your browser will ask to use your microphone."}
                </p>
                {isListening && (
                  <div
                    className="mt-4 flex h-7 items-center justify-center gap-1"
                    aria-hidden="true"
                  >
                    <span className="wave-bar h-3 w-1 rounded-full bg-primary" />
                    <span className="wave-bar h-5 w-1 rounded-full bg-brand-teal" />
                    <span className="wave-bar h-7 w-1 rounded-full bg-primary" />
                    <span className="wave-bar h-5 w-1 rounded-full bg-brand-teal" />
                    <span className="wave-bar h-3 w-1 rounded-full bg-primary" />
                  </div>
                )}
                {!recognitionAvailable && (
                  <p className="mt-4 max-w-md text-xs leading-5 text-muted-foreground">
                    Voice input is not available in this browser. You can type
                    below or use either demo.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="candidate-transcript"
                    className="text-sm font-semibold"
                  >
                    Your transcript
                  </label>
                  <span className="text-xs text-muted-foreground">
                    Editable before profile generation
                  </span>
                </div>
                <Textarea
                  id="candidate-transcript"
                  value={transcript}
                  maxLength={4000}
                  onChange={(event) => setTranscript(event.currentTarget.value)}
                  placeholder={
                    language === "hi"
                      ? "उदाहरण: मैंने MBA किया है और भर्ती में काम किया है…"
                      : "For example: I completed my MBA and have experience in recruitment…"
                  }
                  className="min-h-32 resize-y rounded-lg bg-background leading-6"
                  aria-describedby="transcript-help"
                />
                <p
                  id="transcript-help"
                  className="text-xs text-muted-foreground"
                >
                  Only your confirmed profile is saved on this browser. Voice
                  recordings are not stored.
                </p>
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  size="lg"
                  className="w-full sm:w-auto"
                  disabled={!transcript.trim() || isProcessing || isListening}
                  onClick={() => buildDraft(transcript, language, demoMode)}
                >
                  {isProcessing ? (
                    <>
                      <LoaderCircle
                        aria-hidden="true"
                        className="animate-spin"
                      />{" "}
                      Building profile…
                    </>
                  ) : (
                    <>
                      Build my profile <ArrowRight aria-hidden="true" />
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto"
                  disabled={isProcessing || isListening}
                  onClick={() => runSampleDemo(language)}
                >
                  <Sparkles aria-hidden="true" /> Try Sample Demo
                </Button>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                <span className="mr-1 text-xs font-semibold text-muted-foreground">
                  QUICK DEMOS
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={isProcessing || isListening}
                  onClick={() => runSampleDemo("hi")}
                >
                  Try Hindi demo
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={isProcessing || isListening}
                  onClick={() => runSampleDemo("en")}
                >
                  Try English demo
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={isProcessing || isListening}
                  onClick={loadSampleTranscript}
                >
                  Load sample transcript
                </Button>
                {errorMessage && recognitionAvailable && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    onClick={startRecording}
                  >
                    <RotateCcw aria-hidden="true" /> Retry recording
                  </Button>
                )}
              </div>
            </section>

            <aside className="space-y-6">
              <section
                className="rounded-lg border border-border bg-card p-5 sm:p-6"
                aria-labelledby="steps-heading"
              >
                <p className="text-xs font-bold text-primary">
                  YOUR TALENT. YOUR VOICE. YOUR WORLD.
                </p>
                <h2
                  id="steps-heading"
                  className="mt-3 font-display text-xl font-bold"
                >
                  A simpler way to get started
                </h2>
                <ol className="mt-5 space-y-5">
                  <li className="flex gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                      <Mic aria-hidden="true" className="size-4" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">Speak</span>
                      <span className="mt-1 block text-sm leading-5 text-muted-foreground">
                        Tell us what you know, in your own words.
                      </span>
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
                      <GraduationCap aria-hidden="true" className="size-4" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">
                        Build your profile
                      </span>
                      <span className="mt-1 block text-sm leading-5 text-muted-foreground">
                        Review and edit every detail before saving.
                      </span>
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-teal/15 text-foreground">
                      <BriefcaseBusiness
                        aria-hidden="true"
                        className="size-4"
                      />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">
                        Discover jobs
                      </span>
                      <span className="mt-1 block text-sm leading-5 text-muted-foreground">
                        Explore sample roles and listen to why they fit.
                      </span>
                    </span>
                  </li>
                </ol>
              </section>

              <section
                className="rounded-lg border border-border bg-card p-5 sm:p-6"
                aria-labelledby="sample-jobs-heading"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-muted-foreground">
                      SAMPLE OPPORTUNITIES
                    </p>
                    <h2
                      id="sample-jobs-heading"
                      className="mt-2 font-display text-xl font-bold"
                    >
                      {SAMPLE_JOBS.length} roles to explore
                    </h2>
                  </div>
                  <span className="flex size-10 items-center justify-center rounded-lg bg-brand-sun/25 text-foreground">
                    <BriefcaseBusiness aria-hidden="true" className="size-5" />
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  Across people teams, sales, operations, customer support, and
                  software. These are sample listings, not live vacancies.
                </p>
              </section>
            </aside>
          </div>
        )}

        {step === "profile" && draftProfile && (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)]">
            <section
              className="rounded-lg border border-border bg-card p-5 surface-shadow sm:p-7"
              aria-labelledby="profile-heading"
            >
              <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-primary">
                    <Sparkles aria-hidden="true" className="size-4" /> Your
                    details, ready to review
                  </div>
                  <h2
                    id="profile-heading"
                    className="font-display text-2xl font-bold"
                  >
                    Candidate profile
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
                    Nothing is confirmed yet. Check each field and change
                    anything you want.
                  </p>
                </div>
                {fallbackUsed && (
                  <Badge variant="secondary" className="gap-1">
                    <Sparkles aria-hidden="true" className="size-3" /> Demo Mode
                    · local profile
                  </Badge>
                )}
              </div>

              <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="profile-name" className="text-sm font-medium">
                    Name
                  </label>
                  <Input
                    id="profile-name"
                    value={draftProfile.name}
                    onChange={(event) =>
                      updateProfile("name", event.currentTarget.value)
                    }
                    placeholder={NOT_PROVIDED}
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="profile-education"
                    className="text-sm font-medium"
                  >
                    Education
                  </label>
                  <Input
                    id="profile-education"
                    value={draftProfile.education}
                    onChange={(event) =>
                      updateProfile("education", event.currentTarget.value)
                    }
                    placeholder={NOT_PROVIDED}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label
                    htmlFor="profile-skills"
                    className="text-sm font-medium"
                  >
                    Skills
                  </label>
                  <Textarea
                    id="profile-skills"
                    value={draftProfile.skills.join(", ")}
                    onChange={(event) =>
                      updateProfile(
                        "skills",
                        event.currentTarget.value
                          .split(",")
                          .map((skill) => skill.trim())
                          .filter(Boolean),
                      )
                    }
                    placeholder="Separate skills with commas"
                    className="min-h-20 bg-background"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label
                    htmlFor="profile-experience"
                    className="text-sm font-medium"
                  >
                    Work experience
                  </label>
                  <Textarea
                    id="profile-experience"
                    value={draftProfile.experience}
                    onChange={(event) =>
                      updateProfile("experience", event.currentTarget.value)
                    }
                    placeholder={NOT_PROVIDED}
                    className="min-h-20 bg-background"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label
                    htmlFor="profile-projects"
                    className="text-sm font-medium"
                  >
                    Projects or achievements
                  </label>
                  <Textarea
                    id="profile-projects"
                    value={draftProfile.projectsAchievements}
                    onChange={(event) =>
                      updateProfile(
                        "projectsAchievements",
                        event.currentTarget.value,
                      )
                    }
                    placeholder={NOT_PROVIDED}
                    className="min-h-20 bg-background"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="profile-role" className="text-sm font-medium">
                    Preferred role
                  </label>
                  <Input
                    id="profile-role"
                    value={draftProfile.preferredRole}
                    onChange={(event) =>
                      updateProfile("preferredRole", event.currentTarget.value)
                    }
                    placeholder={NOT_PROVIDED}
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="profile-location"
                    className="text-sm font-medium"
                  >
                    Preferred location
                  </label>
                  <Input
                    id="profile-location"
                    value={draftProfile.preferredLocation}
                    onChange={(event) =>
                      updateProfile(
                        "preferredLocation",
                        event.currentTarget.value,
                      )
                    }
                    placeholder={NOT_PROVIDED}
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="profile-mode" className="text-sm font-medium">
                    Preferred work mode
                  </label>
                  <Input
                    id="profile-mode"
                    value={draftProfile.preferredWorkMode}
                    onChange={(event) =>
                      updateProfile(
                        "preferredWorkMode",
                        event.currentTarget.value,
                      )
                    }
                    placeholder="Remote, Hybrid, or On-site"
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="profile-level"
                    className="text-sm font-medium"
                  >
                    Experience level
                  </label>
                  <Input
                    id="profile-level"
                    value={draftProfile.experienceLevel}
                    onChange={(event) =>
                      updateProfile(
                        "experienceLevel",
                        event.currentTarget.value,
                      )
                    }
                    placeholder={NOT_PROVIDED}
                  />
                </div>
              </div>

              <div className="mt-6 flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setStep("speak");
                    stopSpeech();
                  }}
                >
                  <RotateCcw aria-hidden="true" /> Edit transcript
                </Button>
                <Button
                  type="button"
                  size="lg"
                  disabled={isProcessing}
                  onClick={confirmProfile}
                >
                  {isProcessing ? (
                    <>
                      <LoaderCircle
                        aria-hidden="true"
                        className="animate-spin"
                      />{" "}
                      Finding matches…
                    </>
                  ) : (
                    <>
                      Confirm my profile <CheckCircle2 aria-hidden="true" />
                    </>
                  )}
                </Button>
              </div>
            </section>

            <aside className="space-y-5">
              <section
                className="rounded-lg border border-border bg-card p-5 sm:p-6"
                aria-labelledby="listen-profile-heading"
              >
                <div className="flex items-center gap-2 text-primary">
                  <Volume2 aria-hidden="true" className="size-4" />
                  <span className="text-sm font-semibold">
                    Listen before confirming
                  </span>
                </div>
                <h2
                  id="listen-profile-heading"
                  className="mt-3 font-display text-lg font-bold"
                >
                  Your profile summary
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                  {profileSummary(draftProfile, language)}
                </p>
                <div className="mt-5">
                  <AudioControls
                    canSpeak={speechAvailable && Boolean(spokenText)}
                    state={speechState}
                    onPlay={() => playText(spokenText)}
                    onPause={pauseSpeech}
                    onStop={stopSpeech}
                  />
                </div>
                {!speechAvailable && (
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">
                    Spoken audio is unavailable in this browser; the profile
                    text remains editable.
                  </p>
                )}
              </section>
              <section
                className="rounded-lg border border-primary/15 bg-accent/70 p-5"
                aria-label="Profile data notice"
              >
                <div className="flex gap-3">
                  <ShieldCheck
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0 text-primary"
                  />
                  <p className="text-sm leading-6 text-foreground">
                    Your voice recording is not stored. Only the profile you
                    confirm is saved in this browser.
                  </p>
                </div>
              </section>
            </aside>
          </div>
        )}

        {step === "matches" && confirmedProfile && (
          <section aria-labelledby="matches-heading">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="gap-1">
                    <Sparkles aria-hidden="true" className="size-3" /> Demo Mode
                    · local matching
                  </Badge>
                  <Badge
                    variant="outline"
                    className="border-brand-teal/40 bg-brand-teal/10 text-foreground"
                  >
                    <CheckCircle2 aria-hidden="true" className="mr-1 size-3" />{" "}
                    Profile confirmed
                  </Badge>
                </div>
                <h2
                  id="matches-heading"
                  className="font-display text-3xl font-extrabold"
                >
                  Your sample opportunities
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                  Sorted from your profile and preferences. Sample opportunities
                  – demo data; these are not live vacancies.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={editProfile}>
                  <RotateCcw aria-hidden="true" /> Edit profile
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={startFreshProfile}
                >
                  Start over
                </Button>
              </div>
            </div>

            <div className="mb-6 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,0.85fr)]">
              <section
                className="rounded-lg border border-border bg-card p-5 sm:p-6"
                aria-labelledby="matches-audio-heading"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-primary">
                      <Volume2 aria-hidden="true" className="size-4" />
                      <span className="text-sm font-semibold">
                        Your spoken recommendations
                      </span>
                    </div>
                    <h3
                      id="matches-audio-heading"
                      className="mt-2 font-display text-lg font-bold"
                    >
                      Listen to your matches
                    </h3>
                  </div>
                  <AudioControls
                    canSpeak={speechAvailable && Boolean(spokenText)}
                    state={speechState}
                    onPlay={() => playText(spokenText)}
                    onPause={pauseSpeech}
                    onStop={stopSpeech}
                  />
                </div>
                <p className="mt-4 whitespace-pre-line rounded-lg bg-secondary/60 p-4 text-sm leading-6 text-foreground">
                  {spokenText ||
                    recommendationText(confirmedProfile, matches, language)}
                </p>
                {!speechAvailable && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Spoken audio is unavailable in this browser. The full
                    recommendation is shown above.
                  </p>
                )}
              </section>

              <section
                className="rounded-lg border border-border bg-card p-5 sm:p-6"
                aria-labelledby="profile-snapshot-heading"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-muted-foreground">
                      CANDIDATE PROFILE
                    </p>
                    <h3
                      id="profile-snapshot-heading"
                      className="mt-2 font-display text-lg font-bold"
                    >
                      {confirmedProfile.name === NOT_PROVIDED
                        ? "Your profile"
                        : confirmedProfile.name}
                    </h3>
                  </div>
                  <span className="flex size-10 items-center justify-center rounded-full bg-brand-blue-wash text-primary">
                    <GraduationCap aria-hidden="true" className="size-5" />
                  </span>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  {confirmedProfile.preferredRole}{" "}
                  <span aria-hidden="true">·</span> {confirmedProfile.education}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge variant="outline" className="gap-1">
                    <MapPin aria-hidden="true" className="size-3" />{" "}
                    {confirmedProfile.preferredLocation}
                  </Badge>
                  <Badge variant="outline">
                    {confirmedProfile.preferredWorkMode}
                  </Badge>
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {confirmedProfile.skills.length > 0 ? (
                    confirmedProfile.skills.slice(0, 5).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground"
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      Skills: {NOT_PROVIDED}
                    </span>
                  )}
                </div>
              </section>
            </div>

            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-display text-xl font-bold">
                Top {matches.length} matches
              </h3>
              <span className="text-xs text-muted-foreground">
                {SAMPLE_JOBS.length} sample roles considered
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {matches.map((match, index) => (
                <article
                  key={match.job.id}
                  className="rounded-lg border border-border bg-card p-5 transition-shadow hover:surface-shadow sm:p-6"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="mb-2 text-xs font-semibold text-muted-foreground">
                        SAMPLE OPPORTUNITY · DEMO DATA
                      </p>
                      <h4 className="font-display text-lg font-bold leading-snug">
                        {match.job.title}
                      </h4>
                      <p className="mt-1 text-sm font-medium text-primary">
                        {match.job.company}
                      </p>
                    </div>
                    <Badge className="shrink-0 rounded-md px-2.5 py-1">
                      {match.score}% match
                    </Badge>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin aria-hidden="true" className="size-3.5" />
                      {match.job.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BriefcaseBusiness
                        aria-hidden="true"
                        className="size-3.5"
                      />
                      {match.job.workMode}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap aria-hidden="true" className="size-3.5" />
                      {match.job.experienceRequirement}
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-6 text-muted-foreground">
                    {match.job.description}
                  </p>

                  <div className="mt-4">
                    <p className="text-xs font-bold text-foreground">
                      Why this may fit
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {match.whyRelevant.map((reason) => (
                        <li
                          key={reason}
                          className="flex gap-2 text-sm leading-5 text-muted-foreground"
                        >
                          <Check
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-brand-teal"
                          />
                          {reason}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {match.matchedSkills.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {match.matchedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-5 border-t border-border pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => speakOneMatch(match, index)}
                    >
                      <Volume2 aria-hidden="true" /> Hear this match
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <footer className="mt-12 flex flex-col gap-2 border-t border-border/80 pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span className="font-semibold text-foreground">
            SkillSpeak{" "}
            <span className="font-normal text-muted-foreground">
              · Your Talent. Your Voice. Your World.
            </span>
          </span>
          <span>
            Sample opportunities only. No account or API key required.
          </span>
        </footer>
      </main>
    </div>
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SkillSpeak — Voice to Opportunity" },
      {
        name: "description",
        content:
          "Speak in Hindi or English, shape your candidate profile, and discover sample Indian job matches with SkillSpeak.",
      },
      { property: "og:title", content: "SkillSpeak — Voice to Opportunity" },
      {
        property: "og:description",
        content:
          "Your talent, your voice, your world. Build a profile and hear sample job matches.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
