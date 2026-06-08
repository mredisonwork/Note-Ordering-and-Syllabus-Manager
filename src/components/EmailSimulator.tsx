import React, { useState, useEffect } from 'react';
import { SimulatedEmail } from '../types';
import { 
  Mail, Trash2, Clock, Inbox, ChevronRight, CheckCircle2, 
  AlertCircle, Settings, Key, HelpCircle, ArrowRight, ShieldCheck
} from 'lucide-react';

interface EmailSimulatorProps {
  emails: SimulatedEmail[];
  onClearEmails: () => Promise<void>;
  isLoading: boolean;
}

export const EmailSimulator: React.FC<EmailSimulatorProps> = ({ emails, onClearEmails, isLoading }) => {
  const [selectedMailId, setSelectedMailId] = useState<string | null>(null);
  const [mailerConfig, setMailerConfig] = useState<{
    configured: boolean;
    smtpUser: string | null;
    smtpHost: string;
    smtpPort: number;
  } | null>(null);
  const [showSetupGuide, setShowSetupGuide] = useState(true);

  useEffect(() => {
    fetch('/api/mailer-status')
      .then(res => res.json())
      .then(data => setMailerConfig(data))
      .catch(err => console.error("Could not fetch mailer status:", err));
  }, [emails]); // refresh when emails update (e.g. actions occur)

  const selectedMail = emails.find((e) => e.id === selectedMailId) || emails[0];

  return (
    <div className="space-y-6">
      {/* Informational summary with Apple style card */}
      <div className="bg-white border border-gray-150 p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.01)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h4 className="font-semibold text-gray-900 text-sm tracking-tight flex items-center gap-2">
            <Mail className="text-[#0071e3]" size={16} />
            Inbox & Live Materials Notification Matrix
          </h4>
          <p className="text-gray-500 text-xs leading-relaxed">
            Review automated email notifications and syllabus delivery statuses. Ensuring that verified digital materials align perfectly with authorized school note guidelines.
          </p>
        </div>

        {/* Mail Router Status Indicator */}
        {mailerConfig ? (
          mailerConfig.configured ? (
            <div className="shrink-0 bg-emerald-50 border border-emerald-150 rounded-xl px-3.5 py-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <div className="text-[11px]">
                <p className="font-bold text-emerald-800">SMTP Active (Real Emails)</p>
                <p className="text-gray-500 font-mono text-[9px] truncate max-w-[180px]">{mailerConfig.smtpUser}</p>
              </div>
            </div>
          ) : (
            <div className="shrink-0 bg-amber-50 border border-amber-150 rounded-xl px-3.5 py-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <div className="text-[11px]">
                <p className="font-bold text-amber-800">Simulation Mode Active</p>
                <p className="text-gray-500 text-[10px] font-medium">Real emails requires credentials</p>
              </div>
            </div>
          )
        ) : (
          <div className="shrink-0 h-10 w-28 bg-gray-50 animate-pulse rounded-xl" />
        )}
      </div>

      {/* Real SMTP Delivery Setup Authorization Panel */}
      {mailerConfig && !mailerConfig.configured && (
        <div className="bg-gradient-to-r from-amber-50/70 to-orange-50/30 border border-amber-200/60 rounded-2xl p-5 shadow-3xs space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex gap-2.5 items-start">
              <div className="p-2 bg-amber-100 text-amber-800 rounded-xl">
                <Settings size={18} className="animate-spin-slow" />
              </div>
              <div>
                <h5 className="font-bold text-gray-900 text-xs tracking-tight">How to Authorize Live Email Delivery</h5>
                <p className="text-gray-500 text-[11px] mt-0.5 max-w-2xl leading-relaxed">
                  For secure email sending, Google does not permit standard Gmail password sign-ins. To authorize this system to email on your behalf, you need to configure a <strong>Gmail App Password</strong>.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowSetupGuide(!showSetupGuide)}
              className="text-xs text-[#0071e3] hover:underline font-bold cursor-pointer"
            >
              {showSetupGuide ? "Hide Steps" : "Show Setup Steps"}
            </button>
          </div>

          {showSetupGuide && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[11px] text-gray-650 pt-1">
              <div className="bg-white/80 border border-amber-100 rounded-xl p-3 space-y-1 hover:shadow-2xs transition-all">
                <span className="font-mono text-xs font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100">Step 1</span>
                <p className="font-bold text-gray-800 mt-1">Generate App Password</p>
                <p className="text-gray-500 leading-relaxed text-[10.5px]">
                  Go to <a href="https://myaccount.google.com/" target="_blank" rel="noopener noreferrer" className="text-[#0071e3] hover:underline font-semibold">myaccount.google.com</a>, choose **Security**, turn on <strong>2-Step Verification</strong>, then search for **App Passwords**. Name it e.g. "SchoolNotes" and copy the 16-character code.
                </p>
              </div>
              <div className="bg-white/80 border border-amber-100 rounded-xl p-3 space-y-1 hover:shadow-2xs transition-all">
                <span className="font-mono text-xs font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100">Step 2</span>
                <p className="font-bold text-gray-800 mt-1">Set Platform Secrets</p>
                <p className="text-gray-500 leading-relaxed text-[10.5px]">
                  Click the **Settings (cog icon)** at the top right of this AI Studio window, look for the **Environment Variables / Secrets** settings pane, and add these variables:
                </p>
                <div className="mt-1.5 font-mono text-[9.5px] bg-slate-50 p-1.5 rounded space-y-1 border border-gray-150">
                  <p className="text-slate-700"><span className="text-pink-600 font-bold">SMTP_USER</span> = register-your@gmail.com</p>
                  <p className="text-slate-700"><span className="text-pink-600 font-bold">SMTP_PASS</span> = abcdefghijklmnop</p>
                </div>
              </div>
              <div className="bg-white/80 border border-amber-100 rounded-xl p-3 space-y-1 hover:shadow-2xs transition-all flex flex-col justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100">Step 3</span>
                  <p className="font-bold text-gray-800 mt-1">Verify Output Router</p>
                  <p className="text-gray-500 leading-relaxed text-[10.5px]">
                    Once variables are configured, the dev server boots automatically with real SMTP enabled. When you click **"Send Note"** at the HQ Panel, a genuine email arrives inside the teacher's actual inbox!
                  </p>
                </div>
                <div className="flex items-center gap-1.5 font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 p-1.5 rounded-lg mt-2 text-[10px]">
                  <HelpCircle size={12} />
                  <span>No login password shared. 100% Secure.</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SMTP Connection Confirmation Header if configured */}
      {mailerConfig && mailerConfig.configured && (
        <div className="bg-emerald-50/50 border border-emerald-200/50 rounded-2xl p-4 flex items-center justify-between text-xs text-emerald-950">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="text-emerald-600" size={18} />
            <div>
              <span className="font-bold">Real Email Outbox Connected:</span> Real notifications are configured to routely send on behalf of <strong>{mailerConfig.smtpUser}</strong> via Google secure SMTP.
            </div>
          </div>
          <span className="text-[10px] font-mono text-emerald-600 bg-white border border-emerald-200 px-2.5 py-1 rounded-lg">
            Host: {mailerConfig.smtpHost}:{mailerConfig.smtpPort}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-0 bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm h-[520px]">
        {/* Email Inbox Sidebar List (1/3 Width) */}
        <div className="md:col-span-1 border-r border-gray-100 flex flex-col justify-between h-full bg-[#fcfcfd]">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
            <span className="font-semibold text-gray-800 text-xs flex items-center gap-2">
              <Inbox size={14} className="text-gray-400" />
              Inbound Messages ({emails.length})
            </span>
            <button
              id="clear-inbox"
              onClick={onClearEmails}
              disabled={isLoading || emails.length === 0}
              className="p-1.5 hover:bg-gray-100 text-gray-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
              title="Clear all email records"
            >
              <Trash2 size={13} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
            {emails.length > 0 ? (
              emails.map((mail) => {
                const isSelected = selectedMail?.id === mail.id;
                return (
                  <div
                    key={mail.id}
                    id={`mail-item-${mail.id}`}
                    onClick={() => setSelectedMailId(mail.id)}
                    className={`p-4 text-left cursor-pointer transition-all duration-150 relative select-none ${
                      isSelected 
                        ? 'bg-[#0071e3]/[0.04] border-l-4 border-[#0071e3]' 
                        : 'hover:bg-gray-50/70 border-l-4 border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-gray-400 mb-1 font-mono">
                      <span className="truncate max-w-[125px] font-medium text-gray-500">
                        To: {mail.to.split('@')[0]}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={8} />
                        {new Date(mail.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div className="flex justify-between items-start gap-1">
                      <p className="font-semibold text-gray-800 text-xs truncate leading-snug">{mail.subject}</p>
                      <ChevronRight size={12} className="text-gray-300 mt-0.5" />
                    </div>
                    <p className="text-[11px] text-gray-400 truncate mt-1 leading-normal font-medium">{mail.body}</p>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-20 text-gray-400 text-xs px-4">
                No simulated emails recorded. Actions taken on note requests automatically trigger email updates.
              </div>
            )}
          </div>
        </div>

        {/* Email Preview Pane (2/3 Width) */}
        <div className="md:col-span-2 flex flex-col h-full bg-white">
          {selectedMail ? (
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="p-6 border-b border-gray-100 space-y-3 bg-gray-50/30">
                <div className="flex justify-between items-start gap-3">
                  <h3 className="font-semibold text-gray-900 text-sm tracking-tight leading-snug">{selectedMail.subject}</h3>
                  <span className="text-[9px] bg-gray-100 text-gray-500 font-semibold px-2.5 py-0.5 rounded-full border border-gray-200">
                    Received
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-y-1.5 text-xs text-gray-500 border-t border-gray-100/70 pt-3">
                  <div>
                    <span className="font-semibold text-gray-400 text-[10px] mr-1.5 font-mono">FROM:</span>
                    <span className="text-gray-700 font-medium">{selectedMail.from}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-gray-400 text-[10px] mr-1.5 font-mono">DATE:</span>
                    <span className="text-gray-600 font-medium">
                      {new Date(selectedMail.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-gray-400 text-[10px] mr-1.5 font-mono">TO:</span>
                    <span className="text-gray-700 font-medium">{selectedMail.to}</span>
                  </div>
                </div>
              </div>

              {/* Body */}
              <div className="flex-1 p-6 overflow-y-auto text-xs text-gray-700 leading-relaxed font-sans whitespace-pre-line bg-[#fbfbfb]/30">
                {selectedMail.body}
              </div>

              {/* Footer status - clean & minimal */}
              <div className="p-3 border-t border-gray-100 flex justify-end items-center text-[10px] text-gray-400 bg-gray-50/50">
                <span className="font-medium tracking-tight">
                  Status: Delivery Confirmed
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 text-gray-400 text-xs">
              <Mail className="mb-2 text-gray-300" size={36} />
              <span className="font-medium">No conversation selected</span>
              <span className="text-[11px] text-gray-400 mt-0.5">Please choose an email from the left sidebar</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

