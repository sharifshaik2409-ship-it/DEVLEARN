import { useCallback, useEffect, useRef, useState } from 'react';
import type { InterviewLanguage } from '../types/interviewStudio';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const LANG_TO_BCP47: Record<InterviewLanguage, string> = {
  English: 'en-IN',
  Telugu: 'te-IN',
  Hindi: 'hi-IN',
};

export function useVoiceInterview(language: InterviewLanguage) {
  const [micSupported, setMicSupported] = useState(true);
  const [ttsSupported, setTtsSupported] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const listeningIntendedRef = useRef(false);

  useEffect(() => {
    const win = window as unknown as Record<string, unknown>;
    setMicSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    setTtsSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
    return () => {
      stopAllAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const stopListening = useCallback(() => {
    listeningIntendedRef.current = false;
    setIsListening(false);
    setInterimText('');
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    stopMeter();
  }, [stopMeter]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setIsSpeaking(false);
  }, []);

  const stopAllAudio = useCallback(() => {
    stopListening();
    stopSpeaking();
  }, [stopListening, stopSpeaking]);

  const startMeter = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const src = ctx.createMediaStreamSource(stream);
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length / 255;
        setAudioLevel(Math.min(1, avg * 2.4));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Microphone permission denied.';
      setVoiceError(`Microphone access unavailable (${msg}). Use text answer fallback anytime.`);
    }
  }, []);

  const startListening = useCallback(async () => {
    setVoiceError(null);
    stopSpeaking();
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setMicSupported(false);
      setVoiceError('Speech recognition is not supported in this browser. Please switch to text answer mode.');
      return;
    }
    await startMeter();
    try {
      const rec = new Rec();
      rec.lang = LANG_TO_BCP47[language] || 'en-IN';
      rec.continuous = true;
      rec.interimResults = true;
      recognitionRef.current = rec;
      listeningIntendedRef.current = true;
      setIsListening(true);

      rec.onresult = (event) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalChunk += `${piece} `;
          else interimChunk += piece;
        }
        if (finalChunk) setTranscript((prev) => `${prev} ${finalChunk}`.replace(/\s+/g, ' ').trim());
        setInterimText(interimChunk);
      };
      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError('Microphone permission was denied. Allow mic in browser settings or switch to text answer.');
          stopListening();
        } else if (event.error === 'no-speech') {
          setVoiceError('No speech detected yet — speak closer to your mic or use text answer.');
        } else if (event.error !== 'aborted') {
          setVoiceError(`Voice capture issue: ${event.error}. Text answer remains available.`);
        }
      };
      rec.onend = () => {
        if (listeningIntendedRef.current) {
          setIsListening(false);
          stopMeter();
        }
      };
      rec.start();
    } catch {
      setVoiceError('Could not start speech recognition. Switch to text answer mode.');
      stopListening();
    }
  }, [language, startMeter, stopListening, stopSpeaking, stopMeter]);

  const preferredVoiceRef = useRef<SpeechSynthesisVoice | null>(null);

  const pickSoftFemaleVoice = useCallback((langCode: string): SpeechSynthesisVoice | null => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    const femaleHints = [
      'neerja',
      'aria',
      'jenny',
      'samantha',
      'google uk english female',
      'victoria',
      'karen',
      'moira',
      'tessa',
      'ava',
      'allison',
      'susan',
      'zira',
      'veena',
      'lekha',
      'swara',
      'shruti',
      'heera',
      'priya',
      'female',
      'woman',
      'natural',
    ];
    const maleExclude = ['david', 'mark', 'george', 'daniel', 'rishi', 'alex', 'fred', 'thomas', 'prabhat', 'madhur', 'mohan', 'male'];

    const isFemale = (v: SpeechSynthesisVoice) => {
      const n = v.name.toLowerCase();
      if (maleExclude.some((m) => n.includes(m))) return false;
      return femaleHints.some((h) => n.includes(h));
    };

    const langPrefix = langCode.split('-')[0].toLowerCase();
    // 1. Exact locale + female
    const exactFemale = voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase() && isFemale(v));
    if (exactFemale) return exactFemale;
    // 2. Same language family + female
    const famFemale = voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix) && isFemale(v));
    if (famFemale) return famFemale;
    // 3. Any high-quality English female voice
    const enFemale = voices.find((v) => v.lang.toLowerCase().startsWith('en') && isFemale(v));
    if (enFemale) return enFemale;
    // 4. Any female voice
    return voices.find((v) => isFemale(v)) || null;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoice = () => {
      preferredVoiceRef.current = pickSoftFemaleVoice(LANG_TO_BCP47[language] || 'en-IN');
    };
    syncVoice();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoice);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoice);
  }, [language, pickSoftFemaleVoice]);

  const speak = useCallback(
    (text: string) => {
      if (isMuted || !text.trim() || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        const targetLang = LANG_TO_BCP47[language] || 'en-IN';
        const chosen = preferredVoiceRef.current || pickSoftFemaleVoice(targetLang);
        if (chosen) {
          utter.voice = chosen;
          utter.lang = chosen.lang;
        } else {
          utter.lang = targetLang;
        }
        // Soft, smooth, calm conversational female delivery
        utter.rate = 0.92;
        utter.pitch = 1.08;
        utter.volume = 0.95;
        utter.onstart = () => setIsSpeaking(true);
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeaking(false);
      }
    },
    [isMuted, language, pickSoftFemaleVoice]
  );

  return {
    micSupported,
    ttsSupported,
    isListening,
    isSpeaking,
    isMuted,
    setIsMuted: (val: boolean) => {
      setIsMuted(val);
      if (val) stopSpeaking();
    },
    transcript,
    setTranscript,
    interimText,
    audioLevel,
    voiceError,
    clearError: () => setVoiceError(null),
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    stopAllAudio,
  };
}
