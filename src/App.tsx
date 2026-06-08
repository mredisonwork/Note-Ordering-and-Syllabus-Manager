import React, { useState, useEffect } from 'react';
import { NoteOrder, SyllabusItem, SimulatedEmail, Teacher } from './types';
import { SyllabusExplorer } from './components/SyllabusExplorer';
import { SyllabusEditor } from './components/SyllabusEditor';
import { TeacherPanel } from './components/TeacherPanel';
import { ManagementPanel } from './components/ManagementPanel';
import { EmailSimulator } from './components/EmailSimulator';
import { AuthGate } from './components/AuthGate';
import { auth } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  AlertCircle,
  User,
  Users,
  Landmark,
  Mail,
  RefreshCw,
  Terminal,
  Activity,
  FileSpreadsheet,
  CheckCircle,
  BookOpen,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [authUser, setAuthUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentRole, setCurrentRole] = useState<'teacher' | 'management'>('teacher');
  const [syllabus, setSyllabus] = useState<SyllabusItem[]>([]);
  const [orders, setOrders] = useState<NoteOrder[]>([]);
  const [emails, setEmails] = useState<SimulatedEmail[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);

  // Passcode verification states (Teacher console remains open-access; admins/HQ are password-protected)
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  // Editing and form states
  const [selectedSyllabusItem, setSelectedSyllabusItem] = useState<SyllabusItem | null>(null);
  const [editingSyllabusItem, setEditingSyllabusItem] = useState<SyllabusItem | null>(null);
  const [showSyllabusEditor, setShowSyllabusEditor] = useState(false);
  const [defaultGrade, setDefaultGrade] = useState('Y1');
  const [defaultSubject, setDefaultSubject] = useState('English');

  // Loading indicator states
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [databaseMode, setDatabaseMode] = useState<'firebase' | 'local-server'>('local-server');

  // Auth observer subscription
  useEffect(() => {
    if (!auth) {
      // Auto-authenticate as local session user when Firebase Auth is not configured/active
      setAuthUser({
        uid: 'demo-vbest-menjalara',
        email: 'vbest.menjalara@gmail.com',
        displayName: 'Vbest Menjalara HQ',
        photoURL: null,
        emailVerified: true
      });
      setAuthLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Poll intervals to make sure the app feels very real and synchronized
  useEffect(() => {
    if (!authUser) return;
    fetchData();
    const interval = setInterval(fetchDataSilent, 4000);
    return () => clearInterval(interval);
  }, [authUser]);

  const fetchData = async () => {
    setIsLoading(true);
    setConnectionError(null);
    try {
      const [sylRes, ordRes, mailRes, teachRes, healthRes] = await Promise.all([
        fetch('/api/syllabus'),
        fetch('/api/orders'),
        fetch('/api/emails'),
        fetch('/api/teachers'),
        fetch('/api/health').catch(() => null)
      ]);

      if (!sylRes.ok || !ordRes.ok || !mailRes.ok || !teachRes.ok) {
        throw new Error('API server returned error code during initialization');
      }

      const sylData = await sylRes.json();
      const ordData = await ordRes.json();
      const mailData = await mailRes.json();
      let teachData = await teachRes.json();

      if (healthRes && healthRes.ok) {
        const healthData = await healthRes.json();
        if (healthData.databaseMode) {
          setDatabaseMode(healthData.databaseMode);
        }
      }

      // Auto-register logged-in Google teacher profile if missing from roster
      if (authUser && authUser.email) {
        const emailMatches = teachData.some((t: Teacher) => t.email.toLowerCase() === authUser.email.toLowerCase());
        if (!emailMatches) {
          try {
            const rawName = authUser.displayName || authUser.email.split('@')[0];
            const cleanName = rawName.replace(/^(Ms|Mr|Mrs|Dr)\.?\s+/i, '');
            const formattedName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
            
            const registerRes = await fetch('/api/teachers', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: formattedName || 'Authorized User',
                email: authUser.email,
                active: true
              })
            });
            if (registerRes.ok) {
              const updatedTeachersRes = await fetch('/api/teachers');
              if (updatedTeachersRes.ok) {
                teachData = await updatedTeachersRes.json();
              }
            }
          } catch (autoErr) {
            console.error('Failed to auto-register current user as teacher profile:', autoErr);
          }
        }
      }

      setSyllabus(sylData);
      setOrders(ordData);
      setEmails(mailData);
      setTeachers(teachData);
    } catch (err: any) {
      console.error('Error fetching system data:', err);
      setConnectionError('Unable to connect to the backend API services. Please verify status.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDataSilent = async () => {
    try {
      const [sylRes, ordRes, mailRes, teachRes, healthRes] = await Promise.all([
        fetch('/api/syllabus'),
        fetch('/api/orders'),
        fetch('/api/emails'),
        fetch('/api/teachers'),
        fetch('/api/health').catch(() => null)
      ]);
      if (sylRes.ok && ordRes.ok && mailRes.ok && teachRes.ok) {
        setSyllabus(await sylRes.json());
        setOrders(await ordRes.json());
        setEmails(await mailRes.json());
        setTeachers(await teachRes.json());
      }
      if (healthRes && healthRes.ok) {
        const healthData = await healthRes.json();
        if (healthData.databaseMode) {
          setDatabaseMode(healthData.databaseMode);
        }
      }
    } catch (e) {
      // Fail silently during background polls
    }
  };

  const handleSignOut = async () => {
    if (auth) {
      try {
        await signOut(auth);
      } catch (err) {
        console.error('Sign out failed', err);
      }
    } else {
      setAuthUser(null);
    }
  };

  const handleCreateOrderRequest = async (orderData: any) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-user-email': authUser?.email || ''
        },
        body: JSON.stringify(orderData),
      });
      if (res.ok) {
        await fetchData();
        // Shift focus to let them log the progression of orders
        setCurrentRole('teacher');
      } else {
        alert('Failed to submit note order request. Please review credentials.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApproveOrder = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/orders/${id}/approve`, { 
        method: 'POST',
        headers: {
          'x-user-email': authUser?.email || ''
        }
      });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRejectOrder = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/orders/${id}/reject`, { 
        method: 'POST',
        headers: {
          'x-user-email': authUser?.email || ''
        }
      });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDispatchOrder = async (
    id: string,
    updates: { hqSent: boolean; printed: boolean; sets: number; remark: string }
  ) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/orders/${id}/hq-dispatch`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-user-email': authUser?.email || ''
        },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcknowledgeReceipt = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/orders/${id}/teacher-receive`, { method: 'POST' });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSyllabusItem = async (item: Partial<SyllabusItem> & { id?: string }) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/syllabus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
      if (res.ok) {
        await fetchData();
        setShowSyllabusEditor(false);
        setEditingSyllabusItem(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteSyllabusItem = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/syllabus/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchData();
        setShowSyllabusEditor(false);
        setEditingSyllabusItem(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveTeacher = async (teacher: Partial<Teacher> & { id?: string }) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(teacher),
      });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTeacher = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/teachers/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearEmails = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/emails/clear', { method: 'POST' });
      if (res.ok) {
        await fetchData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  // Syllabus click triggers note ordering request prepop
  const handleSyllabusRequestTrigger = (item: SyllabusItem) => {
    setSelectedSyllabusItem(item);
    setCurrentRole('teacher');
    // Scroll to form inside the scroll container
    const viewContainer = document.getElementById('workspace-view-container');
    if (viewContainer) {
      viewContainer.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Syllabus Edit trigger inside admin dashboard
  const handleTriggerEditSyllabus = (item: SyllabusItem) => {
    setEditingSyllabusItem(item);
    setShowSyllabusEditor(true);
  };

  // Syllabus Add trigger inside admin dashboard
  const handleTriggerAddSyllabus = (grade: string, subject: string) => {
    setDefaultGrade(grade);
    setDefaultSubject(subject);
    setEditingSyllabusItem(null);
    setShowSyllabusEditor(true);
  };

  // State metrics for high-density footer telemetry
  const pendingApprovalsCount = orders.filter((o) => o.status === 'pending_approval').length;
  const hqFulfillmentCount = orders.filter((o) => o.status === 'approved' || (o.status === 'sent' && !o.teacherReceived)).length;
  const unreadEmailCount = emails.filter((e) => !e.read).length;

  // Active view labels
  const roleLabels = {
    teacher: 'Vbest KL North Note Ordering System (NOS)',
    management: 'Management Workspace Portal'
  };

  if (authLoading) {
    return (
      <div className="min-h-screen w-full bg-[#fbfbfd] flex flex-col items-center justify-center p-6 font-sans">
        <RefreshCw size={24} className="animate-spin text-[#0071e3]" />
        <p className="text-xs text-gray-400 font-bold tracking-widest uppercase mt-4">Initializing NOS Secure Core...</p>
      </div>
    );
  }

  if (!authUser) {
    return <AuthGate onAuthSuccess={(user) => setAuthUser(user)} />;
  }

  return (
    <div className="flex h-screen w-full bg-[#fbfbfd] font-sans text-[#1d1d1f] overflow-hidden">
      {/* Left Navigation Rail (Elegant Light Apple Sidebar) */}
      <aside className="w-16 md:w-22 bg-white flex flex-col items-center py-6 gap-6 border-r border-gray-200/70 shrink-0 z-25 shadow-[1px_0_10px_rgba(0,0,0,0.015)]">
        {/* Brand Shield Logo */}
        <div className="w-10 h-10 bg-[#0071e3] rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-[0_4px_12px_rgba(0,113,227,0.2)] hover:scale-105 transition-transform cursor-pointer select-none">
          E
        </div>

        {/* Roles Navigation List */}
        <nav className="flex flex-col gap-4 mt-6 w-full px-2">
          {/* Teacher Console */}
          <button
            onClick={() => setCurrentRole('teacher')}
            title="Teacher Console (Open Access)"
            className={`w-full py-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
              currentRole === 'teacher'
                ? 'bg-gray-100 text-[#0071e3] font-semibold shadow-3xs'
                : 'text-gray-400 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <User size={18} />
            <span className="text-[10px] font-bold hidden md:block">Teacher</span>
          </button>

          {/* Unified Management Console */}
          <button
            onClick={() => setCurrentRole('management')}
            title="Management Console (Password Locked)"
            className={`w-full py-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all relative ${
              currentRole === 'management'
                ? 'bg-gray-100 text-[#0071e3] font-semibold shadow-3xs'
                : 'text-gray-400 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <Landmark size={18} className={!isAdminAuthenticated ? "text-amber-500" : "text-[#0071e3]"} />
            <span className="text-[10px] font-bold hidden md:block flex items-center gap-0.5">
              Manage {!isAdminAuthenticated && "🔒"}
            </span>
            {(pendingApprovalsCount > 0 || hqFulfillmentCount > 0 || unreadEmailCount > 0) && (
              <span className="absolute top-1 right-2 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
            )}
          </button>
        </nav>

        {/* Bottom User Avatar Indicator & System Actions */}
        <div className="mt-auto flex flex-col items-center gap-4">
          <button
            onClick={handleSignOut}
            title="Sign Out Session"
            className="p-2.5 bg-gray-50 hover:bg-neutral-100 text-gray-450 hover:text-red-650 rounded-xl transition-all cursor-pointer border border-gray-100 flex items-center justify-center"
          >
            <LogOut size={13} />
          </button>
          <div className="w-8 h-8 rounded-full bg-[#0071e3] text-white flex items-center justify-center text-[11px] font-bold select-none uppercase shadow-3xs" title={authUser?.email}>
            {authUser?.displayName?.[0] || authUser?.email?.[0] || 'U'}
          </div>
        </div>
      </aside>

      {/* Main Workspace Frame */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Header Node (Minimalist, Apple-like header) */}
        <header className="h-16 bg-white border-b border-gray-200/70 px-6 flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-xs font-semibold text-gray-400 uppercase tracking-widest flex items-center gap-2">
              <span>{roleLabels[currentRole]}</span>
            </h1>
            <p className="text-[11px] text-gray-400 font-medium mt-0.5">
              {currentRole === 'teacher' ? 'Teacher Curriculum Request Workspace' : 'Note Dispatch and Manufacturing Administration Gate'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {currentRole === 'management' && isAdminAuthenticated && (
              <button
                id="btn-lock-admin"
                onClick={() => setIsAdminAuthenticated(false)}
                className="text-xs bg-red-50 hover:bg-red-100 text-red-700 border border-red-200/60 px-3 py-1.5 rounded-xl inline-flex items-center gap-1 cursor-pointer font-semibold transition-all"
              >
                🔒 Lock Session
              </button>
            )}
            {isLoading && !isResetting && (
              <span className="text-[11px] text-[#0071e3] bg-blue-50/50 border border-blue-100 px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5">
                <RefreshCw size={11} className="animate-spin" />
                Syncing...
              </span>
            )}
             <span className="text-[10px] text-gray-400 bg-gray-50 border border-gray-150 px-2.5 py-1 rounded-lg select-none font-mono font-semibold">
              {databaseMode === 'firebase' ? 'Firebase Cloud DB' : 'Domain Local DB'}
            </span>
          </div>
        </header>

        {/* Body View Area */}
        <div
          id="workspace-view-container"
          className="flex-1 overflow-y-auto p-6 bg-[#f5f5f7]/60"
        >
          {connectionError && (
            <div className="mb-5 bg-red-550 bg-red-50 border border-red-200 text-red-800 p-4 rounded-2xl flex items-center gap-2.5 text-xs font-medium">
              <AlertCircle size={16} />
              <span>{connectionError}</span>
              <button
                onClick={fetchData}
                className="ml-auto underline hover:text-red-900 text-[11px]"
              >
                Retry Connection
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={currentRole}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
            >
              {currentRole === 'teacher' && (
                <div className="space-y-8">
                  <TeacherPanel
                    authUser={authUser}
                    orders={orders}
                    syllabus={syllabus}
                    teachers={teachers}
                    onSubmitRequest={handleCreateOrderRequest}
                    onAcknowledgeReceipt={handleAcknowledgeReceipt}
                    selectedSyllabusItem={selectedSyllabusItem}
                    onClearSelectedSyllabus={() => setSelectedSyllabusItem(null)}
                    isLoading={isLoading}
                  />

                  {/* Syllabus matrix displayed cleanly directly under */}
                  <div className="border-t border-gray-200/75 pt-7">
                    <div className="mb-4">
                      <h3
                        id="curriculum-guide"
                        className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1"
                      >
                        Note Library DB Quick Request Explorer
                      </h3>
                      <p className="text-gray-500 text-xs">
                        Browse registered notes below. Select standard syllabus units. Clicking <strong>"Click & Request"</strong> automatically prepopulates curriculum parameters into your active workspace request!
                      </p>
                    </div>
                    <SyllabusExplorer
                      syllabus={syllabus}
                      onRequestNote={handleSyllabusRequestTrigger}
                    />
                  </div>
                </div>
              )}

              {currentRole === 'management' && (
                !isAdminAuthenticated ? (
                  <RolePasscodeGate
                    roleName="Management"
                    icon={<Landmark size={20} />}
                    onVerify={(pass) => {
                      if (pass === '1788') {
                        setIsAdminAuthenticated(true);
                        return true;
                      }
                      return false;
                    }}
                    onCancel={() => setCurrentRole('teacher')}
                  />
                ) : (
                  <ManagementPanel
                    orders={orders}
                    syllabus={syllabus}
                    teachers={teachers}
                    emails={emails}
                    onClearEmails={handleClearEmails}
                    onApproveOrder={handleApproveOrder}
                    onRejectOrder={handleRejectOrder}
                    onSendOrder={handleDispatchOrder}
                    onSaveSyllabus={handleSaveSyllabusItem}
                    onDeleteSyllabus={handleDeleteSyllabusItem}
                    onTriggerEditSyllabus={handleTriggerEditSyllabus}
                    onTriggerAddSyllabus={handleTriggerAddSyllabus}
                    onSaveTeacher={handleSaveTeacher}
                    onDeleteTeacher={handleDeleteTeacher}
                    isLoading={isLoading}
                  />
                )
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Clean, Apple-styled subtle status bar, complying with margin rules */}
        <footer className="h-8 bg-white border-t border-gray-200/70 text-gray-450 flex items-center justify-between px-6 shrink-0 z-20 text-[10px] font-medium font-mono select-none">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>HQ Production Link Enabled</span>
          </div>
          <div>
            <span>Syllabus DB Records: {syllabus.length}</span>
          </div>
        </footer>
      </main>

      {/* Editor Modal for Syllabus configured in Management Console */}
      <AnimatePresence>
        {showSyllabusEditor && (
          <SyllabusEditor
            item={editingSyllabusItem}
            defaultGrade={defaultGrade}
            defaultSubject={defaultSubject}
            onSave={handleSaveSyllabusItem}
            onDelete={handleDeleteSyllabusItem}
            onClose={() => setShowSyllabusEditor(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

interface RolePasscodeGateProps {
  roleName: string;
  icon: React.ReactNode;
  onVerify: (password: string) => boolean;
  onCancel: () => void;
}

function RolePasscodeGate({ roleName, icon, onVerify, onCancel }: RolePasscodeGateProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onVerify(password);
    if (!ok) {
      setError(true);
      setPassword('');
    }
  };

  return (
    <div className="max-w-sm mx-auto my-12 bg-white rounded-2xl border border-gray-200 shadow-[0_8px_30px_rgba(0,0,0,0.04)] overflow-hidden font-sans">
      <div className="px-6 py-5 flex flex-col items-center justify-center text-center border-b border-gray-100 bg-[#fbfbfd]">
        <div className="p-3 bg-blue-50/50 border border-blue-100 text-[#0071e3] rounded-2xl shrink-0 mb-3.5">
          {icon}
        </div>
        <div>
          <h3 className="font-semibold text-sm text-gray-900 tracking-tight">{roleName} Credentials Verification</h3>
          <p className="text-[11px] text-gray-450 mt-0.5">Administrative Section Lockout</p>
        </div>
      </div>
      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <p className="text-[11px] text-gray-500 leading-relaxed text-center">
          In keeping with internal logistics security protocols, access is password-restricted to authorized operators of the division.
        </p>
        
        <div className="space-y-2">
          <label className="block text-[10px] font-bold text-gray-450 uppercase tracking-widest font-mono text-center">
            Logistics Passcode
          </label>
          <input
            type="password"
            autoFocus
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(false);
            }}
            placeholder="••••"
            className="w-full text-center text-lg tracking-widest p-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-[#0071e3] bg-[#fafafa] focus:bg-white font-mono"
          />
          {error && (
            <p className="text-[10px] text-red-650 font-semibold text-center mt-1">
              ✕ Verification credentials failed. Please try again.
            </p>
          )}
        </div>

        <div className="flex gap-2 text-xs">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2 border border-gray-200 text-gray-600 hover:bg-gray-100 font-semibold rounded-xl cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 py-1.5 bg-[#0071e3] hover:bg-[#0077ed] text-white font-bold rounded-xl cursor-pointer transition-colors shadow-xs"
          >
            Unlock
          </button>
        </div>
      </form>
    </div>
  );
}

