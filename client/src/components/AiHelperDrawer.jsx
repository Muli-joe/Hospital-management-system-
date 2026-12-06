import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { hasRedFlag } from '../utils/redFlags';

const RED_FLAGS = [
  'Severe chest pain or pressure',
  'Difficulty breathing or shortness of breath',
  'Sudden weakness, numbness, or slurred speech',
  'Uncontrolled bleeding',
  'Confusion, fainting, or loss of consciousness',
  'Thoughts of self-harm or suicide',
];

const SUGGESTED_PROMPTS = [
  'Which department handles a persistent rash?',
  'Help me organise my symptoms before the chat',
  'What should I prepare before my consultation?',
];

const INITIAL_MESSAGES = [
  {
    role: 'assistant',
    content:
      "Hi! I'm the MedConnect assistant. I can help you find the right department, organise your symptom notes for the doctor, or answer questions about how the platform works. I cannot diagnose conditions or prescribe medication — only a licensed doctor can do that.",
  },
];

const URGENT_REPLY =
  'Based on what you described, please seek immediate medical attention. Call your local emergency number (999 / 112) or go to the nearest hospital emergency department. Do not wait for an online reply.';

const ERROR_REPLY =
  'The assistant is not available right now. You can still browse the departments and start a consultation, and a doctor will review your symptoms. If this is an emergency, call 999 / 112.';

const LOGIN_REPLY = 'Please log in or register to chat with the assistant. It is free to use once you have an account.';

export default function AiHelperDrawer() {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const sendRef = useRef(null);

  const addMessage = (message) => setMessages((prev) => [...prev, message]);

  const handleSend = useCallback(
    async (text) => {
      const content = (text ?? input).trim();
      if (!content || isTyping) return;

      addMessage({ role: 'user', content });
      setInput('');

      // Instant safety check on this device. It also works for visitors who are not logged in.
      if (hasRedFlag(content)) {
        addMessage({ role: 'assistant', content: URGENT_REPLY, isUrgent: true });
        return;
      }

      if (!isAuthenticated) {
        addMessage({ role: 'assistant', content: LOGIN_REPLY, needsLogin: true });
        return;
      }

      setIsTyping(true);
      try {
        const { data } = await axiosClient.post('/ai-assistant/guide', { message: content });
        addMessage({
          role: 'assistant',
          content: data.reply,
          isUrgent: Boolean(data.emergency),
          notes: Array.isArray(data.notes) ? data.notes : [],
          suggestedDepartment: data.suggestedDepartment || null,
        });
      } catch (err) {
        addMessage({ role: 'assistant', content: ERROR_REPLY });
      } finally {
        setIsTyping(false);
      }
    },
    [input, isTyping, isAuthenticated],
  );
  sendRef.current = handleSend;

  // Open via global event (Navbar + HomePage buttons). A prompt in the event is sent automatically.
  useEffect(() => {
    const handleToggle = (event) => {
      setIsOpen(true);
      const prefilled = event?.detail?.prompt;
      if (prefilled) {
        setTimeout(() => sendRef.current?.(prefilled), 300);
      } else {
        setTimeout(() => inputRef.current?.focus(), 100);
      }
    };
    window.addEventListener('ai-helper:toggle', handleToggle);
    return () => window.removeEventListener('ai-helper:toggle', handleToggle);
  }, []);

  // Lock body scroll while open.
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Scroll to the newest message.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isTyping]);

  // Escape closes the drawer.
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) setIsOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSend();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex print:hidden">
      {/* Backdrop */}
      <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={() => setIsOpen(false)} aria-hidden="true" />

      {/* Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Hospital assistant"
        className="flex w-full max-w-md flex-col bg-white shadow-2xl sm:max-w-lg"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-200 bg-gradient-to-r from-purple-600 to-purple-700 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/20 backdrop-blur">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-semibold">Hospital assistant</h2>
              <p className="text-xs text-purple-100">Service navigation - Not a diagnosis</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="rounded-md p-1.5 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white"
            aria-label="Close assistant"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Disclaimer */}
        <div className="border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs text-amber-900">
          <strong>Not a diagnosis.</strong> This assistant does not diagnose conditions or prescribe medication. For
          emergencies, call 999 / 112 immediately.
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-5 py-4" aria-live="polite">
          {messages.map((message, index) => (
            <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3.5 py-2.5 text-sm ${
                  message.isUrgent
                    ? 'border-2 border-red-400 bg-red-50 text-red-900'
                    : message.role === 'user'
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                }`}
                role={message.isUrgent ? 'alert' : undefined}
              >
                {message.isUrgent && (
                  <p className="mb-1 text-xs font-bold uppercase tracking-wide text-red-700">Possible emergency</p>
                )}
                {message.content}

                {message.suggestedDepartment && (
                  <p className="mt-2 text-xs font-semibold text-purple-800">
                    Suggested department: {message.suggestedDepartment}
                  </p>
                )}

                {message.notes?.length > 0 && (
                  <div className="mt-2 border-t border-gray-300 pt-2">
                    <p className="text-xs font-semibold text-gray-700">Notes for your doctor</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-gray-700">
                      {message.notes.map((note, i) => (
                        <li key={i}>{note}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {message.needsLogin && (
                  <div className="mt-3 flex gap-2">
                    <Link
                      to="/login"
                      onClick={() => setIsOpen(false)}
                      className="rounded-md bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700"
                    >
                      Log in
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setIsOpen(false)}
                      className="rounded-md border border-purple-300 bg-white px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-50"
                    >
                      Register
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex justify-start">
              <div className="rounded-lg bg-gray-100 px-3.5 py-2.5" role="status" aria-label="Assistant is typing">
                <div className="flex gap-1">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: '0ms' }} />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: '150ms' }} />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          {/* Red-flag quick reference (always visible) */}
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
            <p className="text-xs font-semibold text-red-900">Seek emergency care for:</p>
            <ul className="mt-1 space-y-0.5 text-xs text-red-800">
              {RED_FLAGS.map((flag) => (
                <li key={flag} className="flex items-start gap-1.5">
                  <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-red-600" />
                  {flag}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Suggested prompts */}
        {messages.length <= 1 && (
          <div className="border-t border-gray-100 px-5 py-3">
            <p className="mb-2 text-xs font-medium text-gray-600">Try asking:</p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-medium text-purple-800 transition-colors hover:bg-purple-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Composer */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-gray-200 px-4 py-3">
          <label htmlFor="ai-helper-input" className="sr-only">
            Describe your symptoms or ask about a department
          </label>
          <input
            id="ai-helper-input"
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={2000}
            placeholder="Describe your symptoms or ask about a department..."
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
            disabled={isTyping}
          />
          <button
            type="button"
            onClick={() => setMessages(INITIAL_MESSAGES)}
            className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
            aria-label="Clear conversation"
            title="Clear conversation"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="rounded-md bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
