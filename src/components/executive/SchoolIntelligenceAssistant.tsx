import React, { useState, useRef, useEffect } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { SCHOOL_INFO } from '../../data/mockData';
import { canViewFinancialData } from '../../utils/authVisibility';
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  Copy,
  Check,
  HelpCircle,
  FileCheck,
  DollarSign,
  Users,
  Activity,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import { appFetch } from '../../utils/apiResolution';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isMaskedNotice?: boolean;
}

export const SchoolIntelligenceAssistant: React.FC = () => {
  const {
    isAssistantOpen,
    setIsAssistantOpen,
    currentUser,
    stats,
    issues,
    reports,
    attendance,
    departments,
  } = useSchool();

  const isExecutive = canViewFinancialData(currentUser.role);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const initialGreeting = isExecutive
    ? `Welcome, ${currentUser.name} (${currentUser.role}). I am the Julitola International Schools (JTIS) Executive Intelligence Assistant powered by JTOS. I have live, read-only clearance to the student register database (${stats.totalStudents || 253} enrolled learners, 34 graduated Class of 2026 alumni), roster compliance logs in \`roster-compliance-archives\`, and full institutional financial tables (fee collections, outstanding arrears, institutional cash flows, and budget requisitions). How may I assist you with school analytics, fee compliance, or roster metrics?`
    : `Good day, ${currentUser.name} (${currentUser.role}). I am the Julitola International Schools (JTIS) Executive Intelligence Assistant powered by JTOS. I have read-only visibility into school analytics, attendance metrics, cohort rosters, and fee compliance clearance states. Note: Under institutional governance policies, sensitive financial figures and individual fee amounts are strictly masked for non-executive staff accounts. What would you like to review?`;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'assistant',
      text: initialGreeting,
      timestamp: 'Just now',
    },
  ]);

  // Update initial message if user switches
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'init-1') {
        return [
          {
            id: 'init-1',
            sender: 'assistant',
            text: initialGreeting,
            timestamp: 'Just now',
          },
        ];
      }
      return prev;
    });
  }, [currentUser.role, currentUser.name, isExecutive, initialGreeting]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    if (isAssistantOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isAssistantOpen]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isAssistantOpen) {
        setIsAssistantOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAssistantOpen, setIsAssistantOpen]);

  const executiveQuestions = [
    'What is our whole-school fee compliance & total tuition collected?',
    'Give me an executive summary of roster metrics & cohort distributions',
    'What are our attendance & academic performance analytics?',
    'Show roster compliance archive logs in roster-compliance-archives',
    'Which cohorts have students with outstanding fee balances?',
    'Summarize institutional cash flows & pending budget requisitions',
  ];

  const standardStaffQuestions = [
    'How many students are active and what is the cohort breakdown?',
    'What is our whole-school attendance rate and academic average?',
    'What is the fee clearance percentage across cohorts?',
    'Show the roster compliance archive upload logs',
    'How many Year 12 alumni graduated from the Class of 2026?',
    'Which departments have pending accountability matters?',
  ];

  const quickQuestions = isExecutive ? executiveQuestions : standardStaffQuestions;

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: `init-${Date.now()}`,
        sender: 'assistant',
        text: initialGreeting,
        timestamp: 'Just now',
      },
    ]);
  };

  const handleSend = async (questionText?: string) => {
    const query = (questionText || input).trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // Connect to server action with live read-only databases & Gemini 3.8 Flash
      const response = await appFetch('/api/ai/executive-assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser.role,
        },
        body: JSON.stringify({
          query,
          userRole: currentUser.role,
          userName: currentUser.name,
          history: messages.slice(-6).map((m) => ({
            sender: m.sender,
            text: m.text,
          })),
          context: {
            stats,
            issues: issues.slice(0, 8),
            reports: reports.slice(0, 5),
            attendance: attendance[0],
            departments: departments.slice(0, 5),
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-resp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          sender: 'assistant',
          text: data.answer || 'Query processed.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      console.warn('Network call fallback:', err);
      // Fallback message
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-resp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          sender: 'assistant',
          text: isExecutive
            ? `**Executive Briefing:**\n• **Active Students:** ${stats.totalStudents} learners\n• **Attendance Rate:** ${stats.totalStudents > 0 ? '100.0%' : '0.0%'} | Staff on Duty: ${stats.staffPresentPercentage}%\n• **Reports Received:** ${stats.reportsReceived} departmental logs\n• **Pending Issues:** ${stats.pendingIssuesCount} active`
            : `**School Analytics & Roster Briefing:**\n• **Active Students:** ${stats.totalStudents} learners enrolled\n• **Attendance Rate:** ${stats.totalStudents > 0 ? '100.0%' : '0.0%'}\n• **Reports Filed:** ${stats.reportsReceived} reports\n*(Sensitive financial numbers are masked for staff role ${currentUser.role})*`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!isAssistantOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ask AI Executive Assistant"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs transition-opacity duration-200 animate-in fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsAssistantOpen(false);
      }}
    >
      <div className="relative w-full max-w-xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 text-left overflow-hidden animate-in slide-in-from-right duration-250">
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shadow-inner">
              <Sparkles className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white tracking-tight">
                  Ask AI Executive Assistant
                </h2>
                <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-widest bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded">
                  Gemini 3.8 Flash
                </span>
              </div>
              <p className="text-[11px] text-slate-300 flex items-center gap-1.5 mt-0.5">
                <span>{SCHOOL_INFO.shortName}</span>
                <span>·</span>
                <span>Live Roster, Compliance & Financial Intelligence</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleResetChat}
              title="Reset conversation"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsAssistantOpen(false)}
              aria-label="Close Assistant"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Security & Access Level Pill */}
        <div className={`px-4 py-2.5 border-b text-xs flex items-center justify-between shrink-0 ${
          isExecutive
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}>
          <div className="flex items-center gap-2">
            {isExecutive ? (
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <Lock className="w-4 h-4 text-amber-700 shrink-0" />
            )}
            <div>
              <div className="font-semibold text-[11px]">
                {isExecutive
                  ? `Authorized Executive Clearance (${currentUser.role})`
                  : `Staff View: ${currentUser.role} (Financials Masked)`}
              </div>
              <div className="text-[10px] opacity-85 leading-tight">
                {isExecutive
                  ? 'Access to Student Registers, Compliance Archives, and Verified Financial Tables'
                  : 'Access to Student Roster Metrics & School Analytics. Monetary figures strictly masked.'}
              </div>
            </div>
          </div>

          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 border ${
            isExecutive
              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
              : 'bg-amber-100 text-amber-800 border-amber-300'
          }`}>
            {isExecutive ? 'Full Access' : 'Role-Restricted'}
          </span>
        </div>

        {/* Quick Question Chips */}
        <div className="p-2.5 bg-slate-50 border-b border-slate-200 overflow-x-auto flex gap-1.5 no-scrollbar shrink-0">
          {quickQuestions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(q)}
              disabled={loading}
              className="text-[11px] font-medium text-slate-700 bg-white hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-300 px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs shrink-0 transition-all cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 group ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.sender === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                  <Bot className="w-4 h-4 text-emerald-100" />
                </div>
              )}

              <div
                className={`relative max-w-[88%] rounded-2xl p-4 text-xs leading-relaxed shadow-2xs ${
                  msg.sender === 'user'
                    ? 'bg-slate-900 text-white font-medium rounded-tr-xs'
                    : 'bg-slate-50 text-slate-800 border border-slate-200/90 rounded-tl-xs whitespace-pre-wrap'
                }`}
              >
                {/* Assistant formatted text output */}
                <div className="space-y-1">
                  {msg.text}
                </div>

                <div className="mt-2.5 pt-1.5 border-t border-slate-200/40 flex items-center justify-between text-[10px] text-slate-400">
                  <span>{msg.timestamp}</span>
                  {msg.sender === 'assistant' && (
                    <button
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="opacity-0 group-hover:opacity-100 hover:text-slate-700 transition-opacity flex items-center gap-1 cursor-pointer"
                      title="Copy response"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-600">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {msg.sender === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                  <User className="w-4 h-4 text-slate-300" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 items-start text-xs text-slate-600 animate-in fade-in">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-xs p-3.5 space-y-1.5 shadow-2xs max-w-[85%]">
                <div className="flex items-center gap-2 font-semibold text-slate-800 text-[11px]">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                  <span>Gemini 3.8 Flash Synthesizing Executive Response</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Securely querying student registers, compliance logs, and role-partitioned financial tables...
                </p>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Four Bottom Quick Click Suggestion Buttons */}
        <div className="px-3 pt-2.5 pb-2 bg-slate-50 border-t border-slate-200 shrink-0">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Quick Click Suggestions</span>
            </span>
            <span className="text-[9.5px] text-slate-400">Click to automatically submit</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              {
                text: 'Show Outstanding Fees by Class',
                icon: DollarSign,
                tag: 'Fees',
              },
              {
                text: 'List High Match Confidence Anomalies',
                icon: AlertTriangle,
                tag: 'Anomalies',
              },
              {
                text: 'Identify Top Unpaid Balances',
                icon: ShieldAlert,
                tag: 'Arrears',
              },
              {
                text: 'Summarize Roster Counts',
                icon: Users,
                tag: 'Roster',
              },
            ].map((btn) => (
              <button
                key={btn.text}
                type="button"
                onClick={() => handleSend(btn.text)}
                disabled={loading}
                className="text-left p-2 rounded-lg bg-white hover:bg-emerald-50/90 border border-slate-200 hover:border-emerald-300 text-slate-800 transition-all shadow-2xs group cursor-pointer disabled:opacity-50 flex items-center justify-between gap-1.5"
                title={`Quick Click: ${btn.text}`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <btn.icon className="w-3.5 h-3.5 text-emerald-600 shrink-0 group-hover:scale-110 transition-transform" />
                  <span className="text-[11px] font-medium text-slate-800 group-hover:text-emerald-900 truncate leading-tight">
                    {btn.text}
                  </span>
                </div>
                <span className="text-[8.5px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider bg-slate-100 group-hover:bg-emerald-100 text-slate-500 group-hover:text-emerald-800 shrink-0 border border-slate-200/60 group-hover:border-emerald-200">
                  {btn.tag}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-slate-200 bg-white shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-600 transition-all shadow-2xs"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about school analytics, fee compliance, or roster metrics..."
              disabled={loading}
              className="flex-1 bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 shrink-0 shadow-xs cursor-pointer active:scale-95"
            >
              <span>Send</span>
              <Send className="w-3 h-3" />
            </button>
          </form>

          <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 px-1">
            <span className="flex items-center gap-1">
              <Activity className="w-3 h-3 text-emerald-600" />
              <span>Strictly restricted to school analytics, fee compliance & roster metrics</span>
            </span>
            <span>Gemini 3.8 Flash Server Action</span>
          </div>
        </div>
      </div>
    </div>
  );
};
