import React, { useState } from 'react';
import { Sparkles, Globe, Send, Stethoscope, ExternalLink, Bot, AlertTriangle, RefreshCw, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface Source {
  title: string;
  uri: string;
}

interface Props {
  initialQuery?: string;
  onClose?: () => void;
  onSelectSpecialty?: (specialty: string) => void;
}

export const AiSearchGroundingAssistant: React.FC<Props> = ({ initialQuery = '', onClose, onSelectSpecialty }) => {
  const { language, currentUser } = useApp();
  const [query, setQuery] = useState(initialQuery);
  const [response, setResponse] = useState<string | null>(null);
  const [sources, setSources] = useState<Source[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAskGemini = async (searchPrompt?: string) => {
    const promptToSend = searchPrompt || query;
    if (!promptToSend.trim()) return;

    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/health-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: promptToSend,
          language,
          userContext: {
            userName: currentUser?.name,
            role: currentUser?.role,
            location: 'Purulia, West Bengal',
          },
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }

      const data = await res.json();
      setResponse(data.text);
      setSources(data.sources || []);
    } catch (err: any) {
      console.error('Error with AI search assistant:', err);
      setError(err?.message || 'Failed to query medical assistant');
    } finally {
      setIsLoading(false);
    }
  };

  const sampleQuestions = [
    { label: 'Fever & viral symptom guide', q: 'What doctor should I consult for persistent high fever and body ache?' },
    { label: 'Chest pain warning signs', q: 'When is chest pain an emergency requiring immediate cardiology OPD?' },
    { label: 'Child cold & breathing advice', q: 'Pediatric guide for cough and wheezing in children' },
    { label: 'Orthopedic joint pain', q: 'Difference between arthritis and ligament sprain in knee' }
  ];

  return (
    <div className="bg-white rounded-3xl border border-blue-200 shadow-xl overflow-hidden" id="ai-search-assistant-card">
      {/* Header */}
      <div className="px-6 py-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-500/20 border border-blue-400/40 flex items-center justify-center text-blue-300">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black tracking-tight">Gemini Medical AI & Live Google Search</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <Globe className="w-3 h-3" /> Grounded Search
              </span>
            </div>
            <p className="text-xs text-blue-200/80 mt-0.5">
              Live web grounded medical queries, symptom analysis & verified doctor specialty recommendations
            </p>
          </div>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            id="btn-close-ai-assistant"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="p-6 space-y-5">
        {/* Quick query chips */}
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
            Ask Verified Medical Questions:
          </span>
          <div className="flex flex-wrap gap-2">
            {sampleQuestions.map((s, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setQuery(s.q);
                  handleAskGemini(s.q);
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-50/80 hover:bg-blue-100 text-blue-800 text-xs font-bold transition-all border border-blue-200/60 cursor-pointer text-left"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Query Input Box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAskGemini();
          }}
          className="relative flex items-center"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask medical question or symptoms (e.g., 'Severe headache and nausea which specialist to visit?')..."
            className="w-full pl-4 pr-28 py-3.5 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium focus:bg-white focus:border-blue-600 focus:outline-none shadow-inner"
            id="input-ai-search-query"
          />
          <button
            type="submit"
            disabled={isLoading || !query.trim()}
            className="absolute right-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            id="btn-submit-ai-search"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Searching...</span>
              </>
            ) : (
              <>
                <span>Ask AI</span>
                <Send className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </form>

        {/* Error message if any */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* AI Answer & Search Grounding Section */}
        {response && (
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 animate-in fade-in">
            <div className="flex items-center gap-2 text-slate-800">
              <Bot className="w-4 h-4 text-blue-600" />
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Grounded Clinical Knowledge & Recommendations
              </h4>
            </div>

            <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line font-normal space-y-2">
              {response}
            </div>

            {/* Google Search Live Web Grounding Sources */}
            {sources.length > 0 && (
              <div className="pt-3 border-t border-slate-200">
                <div className="flex items-center gap-1.5 text-slate-500 mb-2">
                  <Globe className="w-3.5 h-3.5 text-blue-600" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Google Search Verified Sources:
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sources.map((src, i) => (
                    <a
                      key={i}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-100 text-blue-700 text-[11px] font-bold rounded-lg border border-slate-200 shadow-2xs transition-colors"
                    >
                      <span className="truncate max-w-[200px]">{src.title}</span>
                      <ExternalLink className="w-3 h-3 text-slate-400" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
