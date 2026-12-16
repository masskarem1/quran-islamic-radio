import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Mic, MicOff, Play, Send, Sparkles, X } from 'lucide-react';
import type { Language, Station } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import {
  askSmartConcierge,
  type ConciergeAction,
  type ConciergeContext,
  type ConciergeReply,
} from '../utils/aiConcierge';
import { StationLogo } from './StationLogo';

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  stations?: Station[];
  usedCloudLlm?: boolean;
}

interface AiConciergeModalProps {
  t: TranslationDictionary;
  language: Language;
  isOpen: boolean;
  context: ConciergeContext;
  onExecuteAction: (action: ConciergeAction) => void;
  onPlayStation: (station: Station) => void;
  onClose: () => void;
}

export function AiConciergeModal({
  t,
  language,
  isOpen,
  context,
  onExecuteAction,
  onPlayStation,
  onClose,
}: AiConciergeModalProps) {
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: t.smart.aiWelcome,
    },
  ]);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const speechSupported = getSpeechRecognitionCtor() !== null;

  useEffect(() => {
    if (!isOpen && recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore cleanup failures
      }
      recognitionRef.current = null;
      setIsListening(false);
    }
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount cleanup failures
        }
        recognitionRef.current = null;
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const submitPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isThinking) return;

    const history = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-4)
      .map((m) => ({ role: m.role, text: m.text }));

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    try {
      const reply: ConciergeReply = await askSmartConcierge(
        trimmed,
        context,
        history
      );
      if (reply.action) {
        onExecuteAction(reply.action);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply.text,
          stations: reply.stations,
          usedCloudLlm: reply.usedCloudLlm,
        },
      ]);
      window.setTimeout(() => {
        listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } finally {
      setIsThinking(false);
    }
  };

  const handleToggleVoice = () => {
    if (isListening) {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || isThinking) return;

    try {
      const recognition = new Ctor();
      recognition.lang = language === 'ar' ? 'ar-EG' : 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
        setIsListening(false);
        recognitionRef.current = null;
        if (transcript) {
          setInput(transcript);
          void submitPrompt(transcript);
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };
      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };
      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      recognitionRef.current = null;
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitPrompt(input);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-concierge-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl h-[80vh] max-h-[620px] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl p-5 flex flex-col gap-3"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="ai-concierge-title"
                className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]"
              >
                {t.smart.aiTitle}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {t.smart.aiSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Prompts */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 studio-scroll shrink-0">
          {t.smart.aiQuickPrompts.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => void submitPrompt(chip)}
              className="shrink-0 px-3 py-1 rounded-full bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto studio-scroll flex flex-col gap-3 pe-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col gap-2 max-w-[92%] ${
                msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'
              }`}
            >
              <div
                className={`rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[var(--accent-gold)] text-[#0b101b] font-bold'
                    : 'bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                }`}
              >
                {msg.text}
                {msg.usedCloudLlm && (
                  <span className="ms-2 text-[10px] font-mono-tech px-1.5 py-0.5 rounded bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                    {t.smart.aiCloudBadge}
                  </span>
                )}
              </div>

              {msg.stations && msg.stations.length > 0 && (
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {msg.stations.map((st) => {
                    const stName = language === 'ar' ? st.nameAr : st.nameEn;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onPlayStation(st)}
                        className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[var(--bg-app)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-start transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <StationLogo
                            station={st}
                            language={language}
                            sizeClass="w-8 h-8"
                          />
                          <span className="text-xs font-bold text-[var(--text-primary)] leading-snug break-words">
                            {stName}
                          </span>
                        </div>
                        <span className="w-7 h-7 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center shrink-0">
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}

          {isThinking && (
            <div className="self-start rounded-2xl px-3.5 py-2 bg-[var(--bg-surface-elevated)] text-xs text-[var(--accent-gold)] font-semibold">
              {t.smart.aiThinking}
            </div>
          )}
          <div ref={listEndRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]"
        >
          <label htmlFor="ai-concierge-input" className="sr-only">
            {t.smart.aiPlaceholder}
          </label>
          <input
            id="ai-concierge-input"
            name="aiPrompt"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isListening ? t.companion.voiceListening : t.smart.aiPlaceholder
            }
            className="flex-1 rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:outline-none px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
          />
          {speechSupported && (
            <button
              type="button"
              onClick={handleToggleVoice}
              disabled={isThinking}
              aria-label={
                isListening ? t.companion.voiceStop : t.companion.voiceStart
              }
              title={
                isListening ? t.companion.voiceStop : t.companion.voiceStart
              }
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                isListening
                  ? 'bg-rose-500/20 border-rose-500/40 text-rose-400 animate-pulse'
                  : 'bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]'
              }`}
            >
              {isListening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
          )}
          <button
            type="submit"
            disabled={!input.trim() || isThinking}
            aria-label={t.smart.aiSend}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] disabled:opacity-50 text-[#0b101b] text-sm font-extrabold cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{t.smart.aiSend}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
