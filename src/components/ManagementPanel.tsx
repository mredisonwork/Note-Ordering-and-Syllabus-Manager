import React, { useState } from 'react';
import { NoteOrder, SyllabusItem, Teacher, SimulatedEmail } from '../types';
import { 
  CheckCircle, AlertCircle, Clock, BookOpen, Layers, 
  ClipboardCheck, Search, Plus, Edit, Trash2, 
  Printer, Truck, MailCheck, UserPlus, Sparkles, Filter, Users
} from 'lucide-react';
import { EmailSimulator } from './EmailSimulator';

interface ManagementPanelProps {
  orders: NoteOrder[];
  syllabus: SyllabusItem[];
  teachers: Teacher[];
  emails: SimulatedEmail[];
  onClearEmails: () => Promise<void>;
  onApproveOrder: (id: string) => Promise<void>;
  onRejectOrder: (id: string) => Promise<void>;
  onSendOrder: (id: string, updates: { hqSent: boolean; printed: boolean; sets: number; remark: string }) => Promise<void>;
  onSaveSyllabus: (item: Partial<SyllabusItem> & { id?: string }) => Promise<void>;
  onDeleteSyllabus: (id: string) => Promise<void>;
  onTriggerEditSyllabus: (item: SyllabusItem) => void;
  onTriggerAddSyllabus: (grade: string, subject: string) => void;
  onSaveTeacher: (teacher: Partial<Teacher> & { id?: string }) => Promise<void>;
  onDeleteTeacher: (id: string) => Promise<void>;
  isLoading: boolean;
}

export const ManagementPanel: React.FC<ManagementPanelProps> = ({
  orders,
  syllabus = [],
  teachers = [],
  emails = [],
  onClearEmails,
  onApproveOrder,
  onRejectOrder,
  onSendOrder,
  onSaveSyllabus,
  onDeleteSyllabus,
  onTriggerEditSyllabus,
  onTriggerAddSyllabus,
  onSaveTeacher,
  onDeleteTeacher,
  isLoading,
}) => {
  // Six main tabs: 'approvals' | 'hq-ledgers' | 'syllabus-admin' | 'teachers-roster' | 'all-orders' | 'email-inbox'
  const [activeTab, setActiveTab] = useState<'approvals' | 'hq-ledgers' | 'syllabus-admin' | 'teachers-roster' | 'all-orders' | 'email-inbox'>('approvals');

  // Sorting state for fulfillment logs
  const [sortByCourse, setSortByCourse] = useState(false);

  // Syllabus tab searches & filtering properties
  const [sylSearchText, setSylSearchText] = useState('');
  const [sylFilterGrade, setSylFilterGrade] = useState('all');
  const [sylFilterSubject, setSylFilterSubject] = useState('all');

  // Inline forms fields for Teacher Roster adding/editing
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [teacherFormName, setTeacherFormName] = useState('');
  const [teacherFormEmail, setTeacherFormEmail] = useState('');
  const [teacherFormActive, setTeacherFormActive] = useState(true);

  // Local state for inline HQ ledger tracking (similar to original HQPanel)
  const [editedFields, setEditedFields] = useState<Record<string, {
    printed: boolean;
    sets: number;
    remark: string;
  }>>({});

  const gradesOptions = ['Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'Y7', 'Y8', 'Y9', 'IGCSE'];
  const subjectsOptions = [
    'English', 'Science', 'Maths', 'Biology', 'Physics', 'Chemistry', 'Add Math', 'Economics', 'Business', 'Accounting'
  ];

  const GRADE_RANK: { [key: string]: number } = {
    'Y1': 1, 'Y2': 2, 'Y3': 3, 'Y4': 4, 'Y5': 5,
    'Y6': 6, 'Y7': 7, 'Y8': 8, 'Y9': 9, 'IGCSE': 10
  };

  // Lists filtration
  const pendingRequests = orders.filter((o) => o.status === 'pending_approval');
  
  // HQ printing queue: approved or already dispatched but not received by teacher
  const pendingHQ = orders.filter((o) => o.status === 'approved' || (o.status === 'sent' && !o.teacherReceived));

  // Closed historical archive: sent, received, or rejected
  const historyOrders = orders.filter((o) => o.status !== 'pending_approval' && o.status !== 'approved');

  const getSortedHistoryOrders = () => {
    if (!sortByCourse) {
      return historyOrders;
    }
    return [...historyOrders].sort((a, b) => {
      const rA = GRADE_RANK[a.year] || 99;
      const rB = GRADE_RANK[b.year] || 99;
      if (rA !== rB) return rA - rB;
      const subjComp = a.subject.localeCompare(b.subject);
      if (subjComp !== 0) return subjComp;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  };

  // Filter syllabus objects
  const filteredSyllabus = syllabus.filter((item) => {
    const matchesSearch = item.topicName.toLowerCase().includes(sylSearchText.toLowerCase()) || 
                          item.topicCode.toLowerCase().includes(sylSearchText.toLowerCase());
    const matchesGrade = sylFilterGrade === 'all' || item.grade === sylFilterGrade;
    const matchesSubject = sylFilterSubject === 'all' || item.subject === sylFilterSubject;
    return matchesSearch && matchesGrade && matchesSubject;
  });

  // HQ helper to track changes inline
  const getFields = (orderId: string, initialOrder: NoteOrder) => {
    if (!editedFields[orderId]) {
      return {
        printed: initialOrder.printed,
        sets: initialOrder.sets,
        remark: initialOrder.remark,
      };
    }
    return editedFields[orderId];
  };

  const handleFieldChange = (orderId: string, field: string, value: any, initialOrder: NoteOrder) => {
    const currentFields = getFields(orderId, initialOrder);
    setEditedFields({
      ...editedFields,
      [orderId]: {
        ...currentFields,
        [field]: value,
      },
    });
  };

  const handleSend = async (orderId: string, initialOrder: NoteOrder) => {
    const val = getFields(orderId, initialOrder);
    await onSendOrder(orderId, {
      ...val,
      hqSent: true, // triggers delivery
    });
  };

  // Teachers Roster CRUD events
  const handleTriggerEditTeacher = (t: Teacher) => {
    setEditingTeacherId(t.id);
    setTeacherFormName(t.name);
    setTeacherFormEmail(t.email);
    setTeacherFormActive(t.active !== false);
  };

  const handleCancelTeacherForm = () => {
    setEditingTeacherId(null);
    setTeacherFormName('');
    setTeacherFormEmail('');
    setTeacherFormActive(true);
  };

  const handleSaveTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherFormName.trim() || !teacherFormEmail.trim()) {
      alert('Please fill out the full name and email of the teacher.');
      return;
    }
    await onSaveTeacher({
      id: editingTeacherId || undefined,
      name: teacherFormName,
      email: teacherFormEmail,
      active: teacherFormActive,
    });
    handleCancelTeacherForm();
  };

  const handleDeleteTeacherClick = async (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete profile for teacher "${name}"?`)) {
      await onDeleteTeacher(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Upper Navigation Tabs in high-end Apple Layout */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between border-b border-gray-150 pb-4 gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gray-100 rounded-xl text-gray-700">
            <ClipboardCheck size={16} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#1d1d1f] tracking-tight leading-snug">
              Management Workspace
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">Admin Security Authenticated • Full Clearance Active</p>
          </div>
        </div>

        {/* Tab Selection Row */}
        <div className="flex bg-[#efeff4] p-1 rounded-2xl text-xs overflow-x-auto max-w-full">
          {/* 1. Approvals Tab */}
          <button
            onClick={() => setActiveTab('approvals')}
            className={`px-3.5 py-1.5 cursor-pointer font-semibold transition-all flex items-center gap-2 rounded-xl shrink-0 ${
              activeTab === 'approvals' 
                ? 'bg-white text-[#0071e3] shadow-xs' 
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <span>Active Orders</span>
            {pendingRequests.length > 0 && (
              <span className="bg-red-550 bg-red-500 text-white font-bold px-2 py-0.5 rounded-full text-[9px]">
                {pendingRequests.length}
              </span>
            )}
          </button>
          
          {/* 2. HQ Printing/Manufacturing Tab */}
          <button
            onClick={() => setActiveTab('hq-ledgers')}
            className={`px-3.5 py-1.5 cursor-pointer font-semibold transition-all flex items-center gap-2 rounded-xl shrink-0 ${
              activeTab === 'hq-ledgers' 
                ? 'bg-white text-[#0071e3] shadow-xs' 
                : 'text-gray-550 hover:text-gray-850'
            }`}
          >
            <Printer size={12} />
            <span>HQ Send Notes</span>
            {pendingHQ.filter(o => o.status === 'approved').length > 0 && (
              <span className="bg-teal-500 text-white font-bold px-2 py-0.5 rounded-full text-[9px]">
                {pendingHQ.filter(o => o.status === 'approved').length}
              </span>
            )}
          </button>

          {/* 3. Syllabus DB manager */}
          <button
            onClick={() => setActiveTab('syllabus-admin')}
            className={`px-3.5 py-1.5 cursor-pointer font-semibold transition-all flex items-center gap-1.5 rounded-xl shrink-0 ${
              activeTab === 'syllabus-admin' 
                ? 'bg-white text-[#0071e3] shadow-xs' 
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <BookOpen size={12} />
            <span>Syllabus Notes DB</span>
          </button>

          {/* 4. Teachers Roster Tab */}
          <button
            onClick={() => setActiveTab('teachers-roster')}
            className={`px-3.5 py-1.5 cursor-pointer font-semibold transition-all flex items-center gap-1.5 rounded-xl shrink-0 ${
              activeTab === 'teachers-roster' 
                ? 'bg-white text-[#0071e3] shadow-xs' 
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Users size={12} />
            <span>Teachers Roster</span>
          </button>

          {/* 5. Processed Logs */}
          <button
            onClick={() => setActiveTab('all-orders')}
            className={`px-3.5 py-1.5 cursor-pointer font-semibold transition-all flex items-center gap-1.5 rounded-xl shrink-0 ${
              activeTab === 'all-orders' 
                ? 'bg-white text-[#0071e3] shadow-xs' 
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Layers size={12} />
            <span>Historical Logs</span>
          </button>

          {/* 6. Email Log */}
          <button
            onClick={() => setActiveTab('email-inbox')}
            className={`px-3.5 py-1.5 cursor-pointer font-semibold transition-all flex items-center gap-1.5 rounded-xl shrink-0 relative ${
              activeTab === 'email-inbox' 
                ? 'bg-white text-[#0071e3] shadow-xs' 
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <MailCheck size={12} />
            <span>Inbox & Materials Verification</span>
            {emails.filter((e) => !e.read).length > 0 && (
              <span className="bg-red-500 text-white font-extrabold px-1.5 py-0.5 rounded-full text-[8px] leading-none shrink-0 scale-90 ml-1">
                {emails.filter((e) => !e.read).length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* RENDER TAB 1: PENDING REQUESTS APPROVALS */}
      {activeTab === 'approvals' && (
        <div className="space-y-5">
          <div className="bg-white border border-gray-150 p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.01)]">
            <h4 className="font-semibold text-gray-900 text-sm tracking-tight flex items-center gap-2">
              <ClipboardCheck className="text-[#0071e3]" size={16} />
              Active Note Orders
            </h4>
            <p className="text-gray-550 text-xs mt-1 leading-relaxed">
              Verify teacher-initiated branch note orders. Approving requests registers them in the system and triggers notifications automatically.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.02)] overflow-hidden">
            <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-[#fafafa]">
              <span className="font-semibold text-gray-800 text-xs">Awaiting Workspace Authorization</span>
              <span className="bg-gray-100 text-gray-600 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-gray-200">
                {pendingRequests.length} requests
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-25 border-b border-gray-105 text-gray-400 font-medium tracking-tight text-[11px]">
                    <th className="p-3.5 w-14 text-center border-r border-gray-100">Branch</th>
                    <th className="p-3.5 border-r border-gray-100">Teacher</th>
                    <th className="p-3.5 border-r border-gray-100 text-center w-16">Grade</th>
                    <th className="p-3.5 border-r border-gray-100">Subject</th>
                    <th className="p-3.5 border-r border-gray-100 max-w-sm">Requested Topic</th>
                    <th className="p-3.5 border-r border-gray-100">Deliver Date</th>
                    <th className="p-3.5 border-r border-gray-100">Order Date</th>
                    <th className="p-3.5 text-right">Approval Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-750 font-medium">
                  {pendingRequests.length > 0 ? (
                    pendingRequests.map((order) => (
                      <tr key={order.id} className="hover:bg-gray-50/20 transition-colors">
                        <td className="p-3.5 font-semibold text-center text-gray-400 border-r border-gray-100 text-[10px] bg-gray-50/10">{order.w}</td>
                        <td className="p-3.5 border-r border-gray-100">
                          <span className="font-semibold text-gray-900">{order.teacher}</span>
                          <p className="text-[10px] text-gray-400 font-mono mt-0.5">{order.teacherEmail}</p>
                        </td>
                        <td className="p-3.5 border-r border-gray-100 font-bold text-center">{order.year}</td>
                        <td className="p-3.5 border-r border-gray-100 text-gray-600">{order.subject}</td>
                        <td className="p-3.5 border-r border-gray-100 max-w-sm leading-snug">
                          <div className="flex items-center flex-wrap gap-1.5">
                            <span className="font-semibold text-gray-800">{order.note}</span>
                          </div>
                          {order.remark && (
                            <p className="text-[10px] text-gray-450 mt-1 italic font-normal">Note: "{order.remark}"</p>
                          )}
                        </td>
                        <td className="p-3.5 border-r border-gray-100 font-mono text-[#0071e3]">{order.dateOfClass}</td>
                        <td className="p-3.5 border-r border-gray-100 font-mono text-gray-400">{order.dateOfOrder}</td>
                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              id={`reject-btn-${order.id}`}
                              onClick={() => {
                                if (window.confirm("Reject and cancel this note request?")) {
                                  onRejectOrder(order.id);
                                }
                              }}
                              className="px-3 py-1.5 bg-red-50 hover:bg-red-600 text-red-750 hover:text-white rounded-lg text-[11px] font-semibold cursor-pointer transition-colors border border-transparent"
                            >
                              Reject
                            </button>
                            <button
                              id={`approve-btn-${order.id}`}
                              onClick={() => onApproveOrder(order.id)}
                              className="px-3 py-1.5 bg-[#0071e3] hover:bg-[#0077ed] text-white rounded-lg text-[11px] font-semibold cursor-pointer transition-colors shadow-3xs"
                            >
                              Approve
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="p-12 text-center text-gray-400">
                        <CheckCircle className="mx-auto mb-2 text-gray-200" size={24} />
                        <span className="text-xs font-semibold">Clearance requests is completely empty</span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* RENDER TAB 2: HQ LOGISTICS MANUFACTURING LEDGERS */}
      {activeTab === 'hq-ledgers' && (
        <div className="space-y-5">
          <div className="bg-white border border-gray-150 p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.01)]">
            <h4 className="font-semibold text-gray-900 text-sm tracking-tight flex items-center gap-2">
              <Printer className="text-[#0071e3]" size={16} />
              HQ Send Notes Command
            </h4>
            <p className="text-gray-550 text-xs mt-1 leading-relaxed">
              Send digital syllabus packages and materials to teachers. Clicking <strong>Send Notes</strong> instantly triggers the simulated email notification with interactive links.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.02)] overflow-hidden">
            <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-[#fafafa]">
              <span className="font-semibold text-gray-800 text-xs">HQ Active Notes Delivery Queue</span>
              <span className="bg-blue-50 text-[#0071e3] text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-blue-100">
                {pendingHQ.length} orders pending
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-25 text-gray-400 font-medium tracking-tight text-[11px] border-b border-gray-100">
                    <th className="p-3 border-r border-gray-100 text-center w-14 col-span-1">Branch</th>
                    <th className="p-3 border-r border-gray-100">Teacher</th>
                    <th className="p-3 border-r border-gray-100 w-16 text-center">Grade</th>
                    <th className="p-3 border-r border-gray-100">Subject</th>
                    <th className="p-3 border-r border-gray-100 max-w-sm">Note Specifications</th>
                    <th className="p-3 border-r border-gray-100">Order Date</th>
                    <th className="p-3 border-r border-gray-100">Class Date</th>
                    <th className="p-3 text-center">Fulfillment Send</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium text-gray-750">
                  {pendingHQ.length > 0 ? (
                    pendingHQ.map((order) => {
                      const isSent = order.status === 'sent';

                      return (
                        <tr
                          key={order.id}
                          className={`hover:bg-slate-50/20 transition-colors ${
                            isSent ? 'bg-[#0071e3]/[0.02]' : 'bg-white'
                          }`}
                        >
                          <td className="p-3 border-r border-gray-100 font-semibold text-center text-gray-400 bg-gray-50/10 text-[10px]">
                            {order.w}
                          </td>
                          <td className="p-3 border-r border-gray-100 font-semibold">
                            <span className="text-gray-900">{order.teacher}</span>
                            <p className="text-[10px] text-gray-400 font-mono italic mt-0.5">{order.teacherEmail}</p>
                          </td>
                          <td className="p-3 border-r border-gray-100 font-bold text-center">{order.year}</td>
                          <td className="p-3 border-r border-gray-100 text-gray-600">{order.subject}</td>
                          <td className="p-3 border-r border-gray-100 max-w-xs">
                            <div className="flex items-center flex-wrap gap-1.5">
                              <span className="font-semibold text-gray-800 leading-snug">{order.note}</span>
                            </div>
                          </td>
                          <td className="p-3 border-r border-gray-100 font-mono text-gray-400 whitespace-nowrap">{order.dateOfOrder}</td>
                          <td className="p-3 border-r border-gray-100 font-mono font-bold text-gray-800 whitespace-nowrap">{order.dateOfClass}</td>

                          {/* Trigger */}
                          <td className="p-3 text-center">
                            {isSent ? (
                              <div className="flex items-center justify-center gap-1.5 text-emerald-600 font-semibold text-[10px] bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg max-w-[120px] mx-auto">
                                <MailCheck size={11} /> Sent
                              </div>
                            ) : (
                              <button
                                onClick={() => onSendOrder(order.id, { hqSent: true, printed: true, sets: 1, remark: '' })}
                                disabled={isLoading}
                                className="px-3.5 py-1.5 bg-[#0071e3] hover:bg-[#0077ed] text-white font-semibold text-xs rounded-lg shadow-sm flex items-center justify-center gap-1 cursor-pointer mx-auto"
                              >
                                <MailCheck size={12} /> Send Note
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} className="p-12 text-center text-gray-400">
                        <AlertCircle className="mx-auto mb-2 text-gray-200" size={24} />
                        <span className="text-xs font-semibold">Active delivery queue is completely empty</span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* RENDER TAB 3: CURRICULUM SYLLABUS NOTES DB LIST */}
      {activeTab === 'syllabus-admin' && (
        <div className="space-y-5">
          <div className="bg-white border border-gray-150 p-5 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.01)] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h4 className="font-semibold text-gray-900 text-sm tracking-tight flex items-center gap-2">
                <BookOpen className="text-gray-500" size={16} />
                <span>Course Syllabus Database Library</span>
                <span className="text-[10px] bg-gray-100 text-gray-500 font-bold px-2.5 py-0.5 rounded-full border border-gray-200">
                  {syllabus.length} DB records
                </span>
              </h4>
              <p className="text-gray-500 text-xs leading-relaxed">
                Configure syllabus topics that populate dynamically on client request panels.
              </p>
            </div>

            <button
              id="mgt-add-syllabus-btn"
              onClick={() => onTriggerAddSyllabus(sylFilterGrade === 'all' ? 'Y1' : sylFilterGrade, sylFilterSubject === 'all' ? 'English' : sylFilterSubject)}
              className="px-4 py-2 bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer shadow-sm align-middle self-start"
            >
              <Plus size={14} /> Add Topic
            </button>
          </div>

          {/* Filtration bar */}
          <div className="bg-white border border-gray-200 rounded-2xl p-4 flex flex-wrap gap-3 items-center shadow-3xs">
            <div className="flex-1 min-w-[220px] relative">
              <Search className="absolute left-3 top-3 text-gray-450" size={14} />
              <input
                type="text"
                value={sylSearchText}
                onChange={(e) => setSylSearchText(e.target.value)}
                placeholder="Search topic description or code details..."
                className="w-full text-xs p-2.5 pl-9 rounded-xl border border-gray-200 bg-[#fafafa] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0071e3]"
              />
            </div>

            <div className="flex items-center gap-1 text-xs text-gray-400 font-semibold select-none">
              <Filter size={12} /> Filter:
            </div>

            {/* Filter by Grade */}
            <select
              value={sylFilterGrade}
              onChange={(e) => setSylFilterGrade(e.target.value)}
              className="text-xs p-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#0071e3] font-semibold text-gray-700 cursor-pointer"
            >
              <option value="all">All Grades</option>
              {gradesOptions.map((g) => (
                <option key={g} value={g}>Year {g}</option>
              ))}
            </select>

            {/* Filter by Subject */}
            <select
              value={sylFilterSubject}
              onChange={(e) => setSylFilterSubject(e.target.value)}
              className="text-xs p-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-1 focus:ring-[#0071e3] font-semibold text-gray-700 cursor-pointer"
            >
              <option value="all">All Subjects</option>
              {subjectsOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Syllabus table */}
          <div className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#fafafa] border-b border-gray-100 text-gray-400 font-medium text-[11px] tracking-tight">
                    <th className="p-3.5 w-24 text-center">Topic Code</th>
                    <th className="p-3.5">Level / Year</th>
                    <th className="p-3.5">Subject Category</th>
                    <th className="p-3.5">Syllabus Topic Title</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium text-gray-750">
                  {filteredSyllabus.length > 0 ? (
                    filteredSyllabus.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50/20 transition-colors">
                        <td className="p-3.5 text-center bg-gray-50/20">
                          <span className="inline-block bg-gray-100 text-gray-600 text-[10px] font-semibold font-mono px-2 py-0.5 rounded-lg border border-gray-200">
                            {item.topicCode}
                          </span>
                        </td>
                        <td className="p-3.5 font-bold text-gray-800">Year {item.grade}</td>
                        <td className="p-3.5 text-gray-500">{item.subject}</td>
                        <td className="p-3.5 font-semibold text-gray-800 text-xs">{item.topicName}</td>
                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              id={`edit-syl-${item.id}`}
                              onClick={() => onTriggerEditSyllabus(item)}
                              className="p-1.5 text-gray-400 hover:text-[#0071e3] transition-colors rounded-lg hover:bg-gray-50 cursor-pointer"
                              title="Edit specification"
                            >
                              <Edit size={13} />
                            </button>
                            <button
                              id={`delete-syl-${item.id}`}
                              onClick={() => {
                                if (window.confirm(`Are you sure you want to delete syllabus specification topic "${item.topicCode} ${item.topicName}"?`)) {
                                  onDeleteSyllabus(item.id);
                                }
                              }}
                              className="p-1.5 text-gray-400 hover:text-red-650 transition-colors rounded-lg hover:bg-gray-50 cursor-pointer"
                              title="Delete from DB library"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-12 text-center text-gray-400">
                        <AlertCircle className="mx-auto mb-2 text-gray-200" size={24} />
                        <span className="text-xs font-semibold">No syllabus records match your filters</span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* RENDER TAB 4: TEACHERS ROSTER REGISTER MANAGER */}
      {activeTab === 'teachers-roster' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left form adding/editing profile */}
            <div className="lg:col-span-1 bg-white border border-gray-200 rounded-2xl p-5 shadow-3xs space-y-4">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
                <UserPlus size={16} className="text-[#0071e3]" />
                <h3 className="font-semibold text-gray-800 text-xs uppercase tracking-wider">
                  {editingTeacherId ? 'Modify Teacher Profile' : 'Register New Teacher'}
                </h3>
              </div>

              <form onSubmit={handleSaveTeacherSubmit} className="space-y-4">
                {/* Name */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-gray-450 uppercase tracking-widest font-mono">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={teacherFormName}
                    onChange={(e) => setTeacherFormName(e.target.value)}
                    placeholder="e.g. Ms Alia Amanda"
                    className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-[#fafafa] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0071e3] font-semibold text-gray-800"
                  />
                </div>

                {/* Email (necessary for receiving softcopies) */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-gray-455 uppercase tracking-widest font-mono">
                    Official Email
                  </label>
                  <input
                    type="email"
                    required
                    value={teacherFormEmail}
                    onChange={(e) => setTeacherFormEmail(e.target.value)}
                    placeholder="e.g. ms.alia@school.edu.sg"
                    className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-[#fafafa] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0071e3] font-mono text-gray-800"
                  />
                </div>

                 {/* Active status on roster */}
                <div className="space-y-1.5 pt-0.5">
                  <label className="block text-[10px] font-bold text-gray-455 uppercase tracking-widest font-mono">
                    Roster Status
                  </label>
                  <label className="flex items-center gap-2.5 py-2.5 px-3.5 bg-white border border-gray-200 rounded-xl cursor-pointer select-none shadow-3xs hover:bg-gray-50/50 transition-colors">
                    <input
                      type="checkbox"
                      checked={teacherFormActive}
                      onChange={(e) => setTeacherFormActive(e.target.checked)}
                      className="w-4 h-4 text-[#0071e3] border-gray-300 rounded cursor-pointer"
                    />
                    <span className="text-[11px] font-semibold text-gray-700">
                      Teacher Profile Active
                    </span>
                  </label>
                </div>

                <div className="p-4 bg-[#f5f5f7] rounded-xl text-[11px] leading-relaxed text-gray-500 flex gap-2.5 border border-gray-100">
                  <Sparkles size={14} className="shrink-0 mt-0.5 text-gray-600" />
                  <span>
                    Active status allows teachers to make syllabus material orders. Deactivating hides their name from active panels.
                  </span>
                </div>

                {/* Form Buttons */}
                <div className="flex gap-2 text-xs pt-1">
                  {editingTeacherId && (
                    <button
                      type="button"
                      onClick={handleCancelTeacherForm}
                      className="flex-1 py-2 border border-gray-200 text-gray-600 hover:bg-gray-100 font-semibold rounded-xl cursor-pointer transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 py-2 bg-[#0071e3] hover:bg-[#0077ed] text-white font-bold rounded-xl shadow-xs cursor-pointer text-center transition-colors"
                  >
                    {editingTeacherId ? 'Save Profile' : 'Register Profile'}
                  </button>
                </div>
              </form>
            </div>

            {/* Right roster table list */}
            <div className="lg:col-span-2 bg-white border border-gray-200/80 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
              <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-[#fafafa]">
                <span className="font-semibold text-gray-850 text-xs">Acknowledge Active Profiles Roster</span>
                <span className="bg-gray-100 text-gray-600 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-gray-200">
                  {teachers.length} profiles
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#fafafa] border-b border-gray-100 text-gray-400 font-medium text-[11px] tracking-tight">
                      <th className="p-3.5 w-14 text-center border-r border-gray-100">Index</th>
                      <th className="p-3.5 border-r border-gray-100">Full Teacher Name</th>
                      <th className="p-3.5 border-r border-gray-100">Registered Notification Email</th>
                      <th className="p-3.5 border-r border-gray-100 text-center w-28">Roster Status</th>
                      <th className="p-3.5 text-right">Action Operations</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-750 font-medium">
                    {teachers.length > 0 ? (
                      teachers.map((t, idx) => (
                        <tr key={t.id} className="hover:bg-gray-50/20 transition-colors">
                          <td className="p-3.5 text-center font-semibold text-gray-450 border-r border-gray-100 text-[10px] bg-gray-50/10 font-mono">
                            {idx + 1}
                          </td>
                          <td className="p-3.5 border-r border-gray-100 font-semibold text-gray-900 flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${t.active !== false ? 'bg-[#0071e3]' : 'bg-gray-300'}`}></span>
                            {t.name}
                          </td>
                          <td className="p-3.5 border-r border-gray-100 font-mono text-gray-600 font-medium">{t.email}</td>
                           <td className="p-3.5 border-r border-[#ececee] text-center">
                            <div className="flex items-center justify-center gap-2 select-none">
                              <button
                                type="button"
                                onClick={() => onSaveTeacher({ id: t.id, name: t.name, email: t.email, active: t.active === false ? true : false })}
                                className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none"
                                style={{ backgroundColor: t.active !== false ? '#10b981' : '#d1d5db' }}
                                title={t.active !== false ? 'Click to deactivate teacher' : 'Click to activate teacher'}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                    t.active !== false ? 'translate-x-4' : 'translate-x-0'
                                  }`}
                                />
                              </button>
                              <span className={`text-[10px] uppercase tracking-wider font-bold w-12 text-left font-mono ${
                                t.active !== false ? 'text-emerald-600' : 'text-gray-400'
                              }`}>
                                {t.active !== false ? 'Active' : 'Muted'}
                              </span>
                            </div>
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleTriggerEditTeacher(t)}
                                className="p-1.5 hover:text-[#0071e3] hover:bg-gray-50 rounded-lg text-gray-400 cursor-pointer transition-all"
                                title="Edit profile"
                              >
                                <Edit size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTeacherClick(t.id, t.name)}
                                className="p-1.5 hover:text-red-650 hover:bg-gray-50 rounded-lg text-gray-400 cursor-pointer transition-all"
                                title="Delete profile"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-gray-455">
                          Roster completely empty. Register teachers above.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RENDER TAB 5: COMPLETED SENT HISTORICAL QUEUE */}
      {activeTab === 'all-orders' && (
        <div className="space-y-5">
          <div className="bg-white border border-gray-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-3xs">
            <div>
              <h3 className="font-semibold text-gray-900 text-sm tracking-tight flex items-center gap-2">
                <span>📚 Logistics Process Audit Archives</span>
                <span className="text-[10px] bg-gray-105 bg-gray-100 text-gray-600 border border-gray-200 font-bold px-2.5 py-0.5 rounded-full">
                  {getSortedHistoryOrders().length} audit records
                </span>
              </h3>
              <p className="text-gray-450 text-xs mt-1">
                Historical documentation index of actions, completions, sent deliveries, and print details.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setSortByCourse(!sortByCourse)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all flex items-center gap-1.5 border ${
                  sortByCourse 
                    ? 'bg-gray-800 text-white border-transparent' 
                    : 'bg-white hover:bg-gray-50 text-gray-650 border-gray-200 shadow-3xs'
                }`}
              >
                Order: Level & Subject
              </button>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#fafafa] border-b border-gray-100 text-gray-400 font-medium tracking-tight text-[11px]">
                    <th className="p-3.5 w-14 text-center border-r border-gray-100">Class</th>
                    <th className="p-3.5 border-r border-gray-100">Teacher</th>
                    <th className="p-3.5 border-r border-gray-100 w-16 text-center">Grade</th>
                    <th className="p-3.5 border-r border-gray-100">Subject Specialty</th>
                    <th className="p-3.5 border-r border-gray-100 max-w-sm">Lesson Note Packet Information</th>
                    <th className="p-3.5 border-r border-gray-100 text-center">Printed</th>
                    <th className="p-3.5 border-r border-gray-100 text-center w-16">Sets</th>
                    <th className="p-3.5 border-r border-gray-100 max-w-xs">Fulfillment Remarks</th>
                    <th className="p-3.5 text-right">Logs Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium text-gray-750">
                  {getSortedHistoryOrders().length > 0 ? (
                    getSortedHistoryOrders().map((order) => {
                      let statusBadge = (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100 inline-block">
                          Sent
                        </span>
                      );
                      if (order.status === 'rejected') {
                        statusBadge = (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-700 border border-red-100 inline-block">
                            Cancelled
                          </span>
                        );
                      }

                      return (
                        <tr key={order.id} className="hover:bg-slate-50/20 transition-colors">
                          <td className="p-3.5 text-center font-semibold text-gray-400 bg-[#fbfbfd]/25 border-r border-gray-100 text-[10px]">{order.w}</td>
                          <td className="p-3.5 border-r border-gray-100 font-semibold">
                            <span className="text-gray-900">{order.teacher}</span>
                            <p className="text-[10px] text-gray-400 font-mono mt-0.5">{order.teacherEmail}</p>
                          </td>
                          <td className="p-3.5 border-r border-gray-100 text-center font-bold">{order.year}</td>
                          <td className="p-3.5 border-r border-gray-100 text-gray-500">{order.subject}</td>
                          <td className="p-3.5 border-r border-gray-100 max-w-sm">
                            <span className="block text-gray-900 font-semibold">{order.note}</span>
                            <span className="text-[10px] text-gray-400 font-mono">
                              Required Class Date: {order.dateOfClass} • Ordered: {order.dateOfOrder}
                            </span>
                          </td>
                          <td className="p-3.5 border-r border-gray-100 text-center bg-gray-50/10">
                            {order.printed ? (
                              <span className="text-emerald-600 font-semibold">Yes</span>
                            ) : (
                              <span className="text-gray-400 font-mono">-</span>
                            )}
                          </td>
                          <td className="p-3.5 border-r border-gray-100 text-center font-mono font-bold text-gray-800">{order.sets}</td>
                          <td className="p-3.5 border-r border-gray-100 max-w-xs text-gray-550 text-[11px] italic font-normal">
                            {order.remark || <span className="text-gray-300 font-mono not-italic">-</span>}
                          </td>
                          <td className="p-3.5 text-right">{statusBadge}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={9} className="p-12 text-center text-gray-400">
                        <AlertCircle className="mx-auto mb-2 text-gray-200" size={24} />
                        <span className="text-xs font-semibold">History log files empty</span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* RENDER TAB 6: EMAIL SIMULATOR */}
      {activeTab === 'email-inbox' && (
        <EmailSimulator
          emails={emails}
          onClearEmails={onClearEmails}
          isLoading={isLoading}
        />
      )}
    </div>
  );
};
