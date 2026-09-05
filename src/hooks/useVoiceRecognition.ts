import { useState, useEffect, useCallback, useRef } from 'react';
import type { LanguageCode } from '../utils/i18n';

// Type definitions for Web Speech API
interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface IWindow extends Window {
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
}

export function useVoiceRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const finalCallbackRef = useRef<((text: string) => void) | undefined>(undefined);

  const isSupported = typeof window !== 'undefined' && Boolean(
    (window as IWindow).SpeechRecognition || (window as IWindow).webkitSpeechRecognition
  );

  const getLocaleForLang = (lang: LanguageCode): string => {
    switch (lang) {
      case 'bn':
        return 'bn-IN';
      case 'hi':
        return 'hi-IN';
      case 'en':
      default:
        return 'en-IN';
    }
  };

  const startListening = useCallback((lang: LanguageCode = 'en', onFinalResult?: (text: string) => void) => {
    finalCallbackRef.current = onFinalResult;

    if (!isSupported) {
      setError('Speech recognition not supported in this browser. You can type in the search bar.');
      return;
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }

      const SpeechRecognitionConstructor =
        (window as IWindow).SpeechRecognition || (window as IWindow).webkitSpeechRecognition;

      const recognition = new SpeechRecognitionConstructor();
      recognitionRef.current = recognition;

      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = getLocaleForLang(lang);
      recognition.maxAlternatives = 1;

      setTranscript('');
      setError(null);
      setIsListening(true);

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
      };

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let currentTranscript = '';
        let isFinalDetected = false;

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          currentTranscript += item[0].transcript;
          if (item.isFinal) {
            isFinalDetected = true;
          }
        }

        const cleaned = currentTranscript.trim();
        if (cleaned) {
          setTranscript(cleaned);
        }

        if (isFinalDetected && cleaned) {
          if (finalCallbackRef.current) {
            finalCallbackRef.current(cleaned);
          }
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.warn('Speech recognition error event:', event.error);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setError('Microphone permission was denied. Please allow microphone access in your browser settings.');
        } else if (event.error === 'no-speech') {
          setError('No speech detected. Please tap mic and speak again.');
        } else if (event.error === 'network') {
          setError('Network issue connecting to voice service. Please type to search.');
        } else if (event.error !== 'aborted') {
          setError(`Voice input note: ${event.error}`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err: any) {
      console.error('Failed to start speech recognition:', err);
      setError('Unable to activate microphone. Please verify browser permissions.');
      setIsListening(false);
    }
  }, [isSupported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    setIsListening(false);
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setError(null);
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    error,
    startListening,
    stopListening,
    resetTranscript,
  };
}
