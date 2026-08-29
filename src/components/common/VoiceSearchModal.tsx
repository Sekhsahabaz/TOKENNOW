import React, { useEffect } from 'react';
import { Mic, MicOff, X, ArrowRight, Volume2, Sparkles, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useVoiceRecognition } from '../../hooks/useVoiceRecognition';
import { translations } from '../../utils/i18n';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSearchResult: (query: string) => void;
}

export const VoiceSearchModal: React.FC<Props> = ({ isOpen, onClose, onSearchResult }) => {
  const { language, setLanguage, showToast } = useApp();
  const {
    isSupported,
    isListening,
    transcript,
    error,
    startListening,
    stopListening,
    resetTranscript,
  } = useVoiceRecognition();

  const t = (key: string) => translations[language]?.[key] || translations.en[key] || key;

  useEffect(() => {
    if (isOpen) {
      resetTranscript();
      if (isSupported) {
        startListening(language, (finalText) => {
          setTimeout(() => {
            onSearchResult(finalText);
            onClose();
          }, 600);
        });
      }
    } else {
      stopListening();
    }
  }, [isOpen, language, isSupported]);

  if (!isOpen) return null;

  const handleToggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening(language, (finalText) => {
        setTimeout(() => {
          onSearchResult(finalText);
          onClose();
        }, 600);
      });
    }
  };

  const handleManualSubmit = () => {
    if (transcript.trim()) {
      onSearchResult(transcript.trim());
      onClose();
    }
  };

  const samplePhrases = {
    en: ['Fever & Cold doctor', 'Bone doctor (Haddi)', 'Stomach pain specialist', 'Eye specialist Purulia'],
    bn: ['জ্বরের ডাক্তার', 'হাড়ের ডাক্তার পুরুলিয়া', 'পেট ব্যথার ডাক্তার', 'শিশুর ডাক্তার'],
    hi: ['बुखार का डॉक्टर', 'हड्डी का डॉक्टर', 'पेट दर्द का डॉक्टर', 'बच्चों का डॉक्टर']
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-6 overflow-hidden">
        {/* Decorative Top Gradient Glow */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500" />

        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">{t('voice.title')}</h3>
              <p className="text-xs text-slate-500 font-medium">
                {language === 'bn' ? 'বাংলা (Bengali)' : language === 'hi' ? 'हिन्दी (Hindi)' : 'English / Hinglish'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Language switch pills inside voice modal */}
        <div className="flex items-center justify-center gap-2 pt-1">
          <span className="text-xs font-semibold text-slate-400">Language:</span>
          {(['bn', 'hi', 'en'] as const).map((langKey) => (
            <button
              key={langKey}
              onClick={() => {
                setLanguage(langKey);
                startListening(langKey);
              }}
              className={`px-3 py-1 text-xs font-bold rounded-full transition-all cursor-pointer ${
                language === langKey
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {langKey === 'bn' ? 'বাংলা' : langKey === 'hi' ? 'हिन्दी' : 'English'}
            </button>
          ))}
        </div>

        {/* Animated Mic Visualizer */}
        <div className="py-6 flex flex-col items-center justify-center text-center space-y-4">
          <div className="relative">
            {/* Animated Ripples when listening */}
            {isListening && (
              <>
                <div className="absolute inset-0 rounded-full bg-blue-500/20 animate-ping" />
                <div className="absolute -inset-3 rounded-full bg-blue-500/15 animate-pulse duration-1000" />
                <div className="absolute -inset-6 rounded-full bg-indigo-500/10 animate-pulse duration-700" />
              </>
            )}

            <button
              onClick={handleToggleListening}
              className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center text-white shadow-xl transition-all cursor-pointer ${
                isListening
                  ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 scale-105 shadow-blue-500/40 ring-4 ring-blue-200'
                  : 'bg-slate-700 hover:bg-slate-800'
              }`}
            >
              {isListening ? (
                <Mic className="w-10 h-10 animate-bounce" />
              ) : (
                <MicOff className="w-10 h-10" />
              )}
            </button>
          </div>

          <div>
            <p className="text-sm font-bold text-slate-800">
              {isListening ? t('voice.listening') : 'Microphone is paused. Tap mic to speak.'}
            </p>
            {error && (
              <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center justify-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{error}</span>
              </p>
            )}
          </div>
        </div>

        {/* Real-time Spoken Transcript Box */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 min-h-[70px] flex items-center justify-center text-center">
          {transcript ? (
            <p className="text-base font-bold text-slate-900 tracking-wide">
              "{transcript}"
            </p>
          ) : (
            <p className="text-xs text-slate-400 italic">
              {isListening ? 'Speak your symptom like "bukhar ka doctor", "haddi ka doctor", "jorer daktar"...' : 'Tap mic and speak'}
            </p>
          )}
        </div>

        {/* Sample Phrases Chips */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            {t('voice.trySaying')}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {samplePhrases[language].map((phrase) => (
              <button
                key={phrase}
                onClick={() => {
                  onSearchResult(phrase);
                  onClose();
                }}
                className="px-2.5 py-1 text-xs font-semibold bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-300 rounded-lg transition-colors cursor-pointer"
              >
                "{phrase}"
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={onClose}
            className="w-1/2 py-2.5 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {t('voice.cancel')}
          </button>

          <button
            onClick={handleManualSubmit}
            disabled={!transcript.trim()}
            className="w-1/2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:pointer-events-none text-white text-xs font-bold transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>{t('voice.stop')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
