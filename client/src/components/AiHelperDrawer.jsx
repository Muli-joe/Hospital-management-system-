import { useCallback, useEffect, useRef, useState } from 'react';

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
  'How do I verify a prescription?',
  'What should I prepare before my consultation?',
];

const INITIAL_MESSAGES = [
  {
    role: 'assistant',
    content:
      "Hi! I'm the Online Hospital assistant. I can help you find the right department, organise your symptom notes for the doctor, or answer questions about how the platform works. I cannot diagnose conditions or prescribe medication — only a licensed doctor can do that.",
  },
];

export default function AiHelperDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  // Open/close via global event (Navbar + HomePage chips)
  useEffect(() => {
    const handleToggle = (event) => {
      setIsOpen(true);
      const prefilled = event?.detail?.prompt;
      if (prefilled) {
        setInput(prefilled);
        // Auto-send the prefilled prompt after a short delay so the drawer is visible
        setTimeout(() => {
          handleSend(prefilled);
        }, 300);
      } else {
        // Focus input when opened
        setTimeout(() => inputRef.current?.focus(), 100);
      }
    };

    window.addEventListener('ai-helper:toggle', handleToggle);
    return () => window.removeEventListener('ai-helper:toggle', handleToggle);
  }, []);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isTyping]);

  // Escape key closes drawer
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) setIsOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  const generateResponse = useCallback((userMessage) => {
    const lower = userMessage.toLowerCase();

    // Red-flag detection — always prioritize safety
    const hasRedFlag = RED_FLAGS.some((flag) => lower.includes(flag.toLowerCase().split(' ')[0]));
    if (hasRedFlag) {
      return {
        content:
          '⚠️ Based on what you described, please seek immediate medical attention. Call your local emergency number (999 / 112) or go to the nearest hospital emergency department. Do not wait for an online reply.',
        isUrgent: true,
      };
    }

    // Department routing hints
    if (lower.includes('rash') || lower.includes('skin') || lower.includes('acne') || lower.includes('eczema')) {
      return {
        content:
          'For skin-related concerns like rashes, acne, or eczema, the **Dermatology** department is the right choice. You can find it on the home page. When you start the consultation, please describe: when the rash started, where it appears, whether it itches or hurts, and any new products you have used recently.',
      };
    }
    if (lower.includes('fever') || lower.includes('cough') || lower.includes('cold') || lower.includes('flu')) {
      return {
        content:
          'For fever, cough, or cold-like symptoms, start with **General Outpatient**. When you chat with the doctor, include: how many days you have had symptoms, your highest temperature, any medications you have already taken, and whether you have underlying conditions.',
      };
    }
    if (lower.includes('child') || lower.includes('baby') || lower.includes('kid') || lower.includes('vaccin')) {
      return {
        content:
          'For children and adolescents, the **Pediatrics** department handles growth checks, vaccinations, and childhood illnesses. Please have your child\'s age, weight, and vaccination card ready when you start the consultation.',
      };
    }
    if (lower.includes('chest') || lower.includes('heart') || lower.includes('blood pressure') || lower.includes('palpit')) {
      return {
        content:
          'For chest discomfort, heart concerns, or blood pressure issues, the **Cardiology** department is appropriate. If you are experiencing severe chest pain right now, please call emergency services immediately — do not wait for an online consultation.',
      };
    }
    if (lower.includes('pregnan') || lower.includes('antenatal') || lower.includes('maternal')) {
      return {
        content:
          'For pregnancy-related care, the **Maternal & Antenatal** department handles antenatal visits, postnatal follow-up, and maternal wellbeing. Please have your gestational age and any recent scan reports ready.',
      };
    }
    if (lower.includes('stress') || lower.includes('anxiety') || lower.includes('depression') || lower.includes('mental')) {
      return {
        content:
          'For stress, anxiety, low mood, or counselling, the **Mental Health** department offers confidential support. Everything you share is private. If you are in immediate distress or having thoughts of self-harm, please contact a crisis helpline or emergency services right away.',
      };
    }

    // Platform questions
    if (lower.includes('verify') || lower.includes('prescription')) {
      return {
        content:
          'You can verify any prescription using the verification code printed on the statement (format: HOSP-XXXXXX). Go to the **Verify Prescription** page from the top navigation, or ask the patient to share the code. Verification is public — no login required.',
      };
    }
    if (lower.includes('pay') || lower.includes('payment') || lower.includes('fee')) {
      return {
        content:
          'Each consultation has a service fee shown on the department card. Payment is required before the doctor begins reviewing your case. If a payment fails, you can retry from your dashboard. The doctor cannot see your messages until payment is confirmed.',
      };
    }
    if (lower.includes('physical') || lower.includes('visit') || lower.includes('hospital')) {
      return {
        content:
          'If your doctor determines your case needs hands-on examination (e.g. ECG, physical tests), they will mark the consultation as **Physical visit recommended**. You will see an amber alert in your dashboard with the consultation reference — bring this to the hospital reception.',
      };
    }
    if (lower.includes('symptom') || lower.includes('organise') || lower.includes('prepare')) {
      return {
        content:
          'To prepare your symptom notes for the doctor, try to cover:\n\n• **When** did it start?\n• **Where** is it located?\n• **How severe** is it (1-10)?\n• **What makes it better or worse**?\n• **Any other symptoms** (fever, fatigue, etc.)?\n• **Medications** you are currently taking\n\nYou can paste this into the chat when the consultation starts.',
      };
    }

    // Default fallback
    return {
      content:
        "I'm not sure I have a specific answer for that, but here are some things I can help with:\n\n• Suggest the right department for your symptoms\n• Help you organise your symptom notes\n• Explain how consultations, payments, and prescriptions work\n• Guide you on verifying prescriptions\n\nTry one of the suggested prompts below, or describe your symptoms and I'll point you to the right department.",
    };
  }, []);

  const handleSend = useCallback(
    (text) => {
      const content = (text ?? input).trim();
      if (!content) return;

      const userMessage = { role: 'user', content };
      setMessages((prev) => [...prev, userMessage]);
      setInput('');
      setIsTyping(true);

      // Simulate assistant "thinking"
      setTimeout(() => {
        const response = generateResponse(content);
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: response.content, isUrgent: response.isUrgent },
        ]);
        setIsTyping(false);
      }, 700);
    },
    [input, generateResponse]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSend();
  };

  const handleClear = () => {
    setMessages(INITIAL_MESSAGES);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="flex-1 bg-black/40 backdrop-blur-sm"
        onClick={() => setIsOpen(false)}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div className="flex w-full max-w-md flex-col bg-white shadow-2xl sm:max-w-lg">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-gray-200 bg-gradient-to-r from-purple-600 to-purple-700 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/20 backdrop-blur">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-semibold">Hospital assistant</h2>
              <p className="text-xs text-purple-100">Service navigation · Not medical advice</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="rounded-md p-1.5 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Close assistant"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Disclaimer */}
        <div className="border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs text-amber-800">
          <strong>Important:</strong> This assistant does not diagnose conditions or prescribe medication.
          For emergencies, call 999 / 112 immediately.
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
                  message.isUrgent
                    ? 'border-2 border-red-300 bg-red-50 text-red-900'
                    : message.role === 'user'
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-900'
                }`}
              >
                {message.content}
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex justify-start">
              <div className="rounded-lg bg-gray-100 px-3.5 py-2.5">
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
            <p className="mb-2 text-xs font-medium text-gray-500">Try asking:</p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs font-medium text-purple-700 transition-colors hover:bg-purple-100"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Composer */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-gray-200 px-4 py-3">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about departments, symptoms, or the platform…"
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
            disabled={isTyping}
          />
          <button
            type="button"
            onClick={handleClear}
            className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
            aria-label="Clear conversation"
            title="Clear conversation"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="rounded-md bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-purple-700 disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}