import React, { useState, useEffect } from 'react';
import { NoteOrder, SyllabusItem, Teacher } from '../types';
import { 
  FilePlus2, CheckCircle2, AlertCircle, Clock, Send, 
  Layers, ArrowLeft, ArrowRight, UserCheck, 
  Award, BookOpen, Settings2, Sparkles, ChevronRight, Edit
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TeacherPanelProps {
  authUser?: any;
  orders: NoteOrder[];
  syllabus: SyllabusItem[];
  teachers: Teacher[];
  onSubmitRequest: (orderData: any) => Promise<void>;
  onAcknowledgeReceipt: (id: string) => Promise<void>;
  selectedSyllabusItem: SyllabusItem | null;
  onClearSelectedSyllabus: () => void;
  isLoading: boolean;
}

export const TeacherPanel: React.FC<TeacherPanelProps> = ({
  authUser,
  orders,
  syllabus = [],
  teachers = [],
  onSubmitRequest,
  onAcknowledgeReceipt,
  selectedSyllabusItem,
  onClearSelectedSyllabus,
  isLoading,
}) => {
  // Wizard state: Steps 1 to 5
  // Step 1: Choose teacher identity
  // Step 2: Click Year / Grade Level
  // Step 3: Click Course Subject
  // Step 4: Choose Note from note library / specs
  // Step 5: Scheduling + sets + submit
  const [activeStep, setActiveStep] = useState<number>(1);

  // Form selections state
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [w, setW] = useState('MJ');
  const [year, setYear] = useState('Y1');
  const [subject, setSubject] = useState('English');
  const [note, setNote] = useState('');
  const [dateOfClass, setDateOfClass] = useState('');
  const [sets, setSets] = useState(1);
  const [remark, setRemark] = useState('');
  const [sendSoftcopy, setSendSoftcopy] = useState(true);

  // Is using custom (non-syllabus spec) note text entry
  const [isCustomNote, setIsCustomNote] = useState(false);

  // Active editing order reference
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);

  // Selected topic mapping from the syllabus list
  const [selectedTopicId, setSelectedTopicId] = useState<string>('custom');

  // Sorting and filtering state
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'sent'>('all');
  const [sortByCourse, setSortByCourse] = useState(false);

  // Available lists
  const AVAILABLE_GRADES = ['Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'Y7', 'Y8', 'Y9', 'IGCSE'];
  const AVAILABLE_SUBJECTS = [
    'English', 'Science', 'Maths', 'Biology', 'Physics', 'Chemistry', 'Add Math', 'Economics', 'Business', 'Accounting'
  ];

  // Dynamically filter syllabus list matches for the currently chose Year & Subject
  const matchedSyllabusTopics = syllabus.filter(
    (item) =>
      item.grade.toUpperCase() === year.toUpperCase() &&
      item.subject.toLowerCase() === subject.toLowerCase()
  );

  const activeTeachers = teachers.filter((t) => t.active !== false);

  // Default teacher selection once database loaded, with auth awareness!
  useEffect(() => {
    if (activeTeachers.length > 0) {
      const parentUserEmail = authUser?.email || '';
      const matchedTeach = activeTeachers.find(
        (t) => t.email.toLowerCase() === parentUserEmail.toLowerCase()
      );
      if (matchedTeach) {
        setSelectedTeacherId(matchedTeach.id);
        // If they are on Step 1, auto-advance them directly to Step 2 so they skip Step 1!
        if (activeStep === 1) {
          setActiveStep(2);
        }
      } else if (!selectedTeacherId) {
        setSelectedTeacherId(activeTeachers[0].id);
      }
    }
  }, [teachers, authUser]);

  // Sync selectedSyllabusItem clicked from the bottom Course Syllabus Specification Table
  useEffect(() => {
    if (selectedSyllabusItem) {
      setYear(selectedSyllabusItem.grade);
      setSubject(selectedSyllabusItem.subject);
      setNote(`${selectedSyllabusItem.topicCode} ${selectedSyllabusItem.topicName}`);
      setSelectedTopicId(selectedSyllabusItem.id);
      setIsCustomNote(false);
      
      const future = new Date();
      future.setDate(future.getDate() + 3);
      setDateOfClass(future.toISOString().split('T')[0]);
      
      // Jump directly to scheduling step to complete class date/details!
      setActiveStep(5);
    }
  }, [selectedSyllabusItem]);

  // Handle manual steps jump backward/forward directly
  const jumpToStep = (step: number) => {
    if (step < activeStep) {
      setActiveStep(step);
    }
  };

  const handleSelectTeacher = (id: string) => {
    setSelectedTeacherId(id);
    setActiveStep(2);
  };

  const handleSelectYear = (lvl: string) => {
    setYear(lvl);
    setActiveStep(3);
  };

  const handleSelectSubject = (subj: string) => {
    setSubject(subj);
    setActiveStep(4);
  };

  const handleSelectSyllabusNote = (t: SyllabusItem) => {
    setSelectedTopicId(t.id);
    setNote(`${t.topicCode} ${t.topicName}`);
    setIsCustomNote(false);
    
    if (!dateOfClass) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 3);
      setDateOfClass(tomorrow.toISOString().split('T')[0]);
    }
    setActiveStep(5);
  };

  const handleStartEditOrder = (order: NoteOrder) => {
    setEditingOrderId(order.id);
    
    // Auto find teacher in teachers list
    const teach = teachers.find(t => t.name === order.teacher);
    if (teach) {
      setSelectedTeacherId(teach.id);
    }
    
    setW(order.w || 'MJ');
    setYear(order.year);
    setSubject(order.subject);
    setNote(order.note);
    setDateOfClass(order.dateOfClass);
    setSets(order.sets || 1);
    setRemark(order.remark || '');
    setSendSoftcopy(order.sendSoftcopy !== false);
    
    // Map note back to syllabus item if match exists
    const matched = syllabus.find(item => `${item.topicCode} ${item.topicName}` === order.note);
    if (matched) {
      setSelectedTopicId(matched.id);
      setIsCustomNote(false);
    } else {
      setSelectedTopicId('custom');
      setIsCustomNote(true);
    }
    
    // Instantly navigate to setup and review parameters
    setActiveStep(5);
    
    // Scroll view smoothly up
    const viewContainer = document.getElementById('workspace-view-container');
    if (viewContainer) {
      viewContainer.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCancelEdit = () => {
    setEditingOrderId(null);
    setNote('');
    setRemark('');
    onClearSelectedSyllabus();
    setActiveStep(1);
    setIsCustomNote(false);
  };

  const handleSelectCustomNoteMode = () => {
    setIsCustomNote(true);
    setSelectedTopicId('custom');
    setNote('');
  };

  const handleConfirmCustomNote = () => {
    if (!note.trim()) {
      alert('Please enter your custom note description details.');
      return;
    }
    if (!dateOfClass) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 3);
      setDateOfClass(tomorrow.toISOString().split('T')[0]);
    }
    setActiveStep(5);
  };

  const fetchSelectedTeacherObj = () => {
    return teachers.find(t => t.id === selectedTeacherId) || teachers[0] || { name: 'Unknown Teacher', email: '' };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currTeacherObj = fetchSelectedTeacherObj();
    
    if (!note.trim()) {
      alert("Please ensure note library specification or manual text details are selected.");
      return;
    }

    if (!dateOfClass) {
      alert("Please choose the Date of Class.");
      return;
    }

    await onSubmitRequest({
      id: editingOrderId || undefined,
      w,
      teacher: currTeacherObj.name,
      teacherEmail: currTeacherObj.email,
      year,
      subject,
      note,
      dateOfOrder: new Date().toISOString().split('T')[0],
      dateOfClass,
      sets,
      remark,
      sendSoftcopy,
    });

    // Reset notes and instructions form
    setNote('');
    setRemark('');
    setEditingOrderId(null);
    onClearSelectedSyllabus();
    
    // Reset to identity step for security, ready for next loop!
    setActiveStep(1);
    setIsCustomNote(false);
  };

  // Status logs metrics
  const filteredOrders = orders.filter((order) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'pending') return order.status === 'pending_approval';
    if (statusFilter === 'approved') return order.status === 'approved';
    if (statusFilter === 'sent') return order.status === 'sent' || order.status === 'received';
    return true;
  });

  const GRADE_RANK: { [key: string]: number } = {
    'Y1': 1, 'Y2': 2, 'Y3': 3, 'Y4': 4, 'Y5': 5,
    'Y6': 6, 'Y7': 7, 'Y8': 8, 'Y9': 9, 'IGCSE': 10
  };

  const sortedOrders = [...filteredOrders].sort((a, b) => {
    if (sortByCourse) {
      const rA = GRADE_RANK[a.year] || 99;
      const rB = GRADE_RANK[b.year] || 99;
      if (rA !== rB) return rA - rB;
      const subjComp = a.subject.localeCompare(b.subject);
      if (subjComp !== 0) return subjComp;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    }
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });

  const currentSelectionTeacher = fetchSelectedTeacherObj();

  return (
    <div className="space-y-8">
      {/* Quick Tips for Teachers Roadmap */}
      <div className="bg-gradient-to-r from-blue-50/75 to-indigo-50/20 border border-blue-100 rounded-3xl p-6 shadow-[0_2px_12px_rgba(0,113,227,0.015)]">
        <h3 className="font-semibold text-[#0071e3] text-xs uppercase tracking-widest mb-4 flex items-center gap-2 font-mono">
          <Sparkles size={14} className="text-[#0071e3]" />
          Quick Tips for Teachers
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <div className="bg-white/95 backdrop-blur-xs p-4 rounded-2xl border border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-5 h-5 rounded-full bg-[#0071e3] text-white flex items-center justify-center text-[10px] font-bold">1</span>
              <h4 className="text-xs font-bold text-[#1d1d1f]">Order Notes</h4>
            </div>
            <p className="text-[11px] text-gray-500 leading-normal">
              Order notes <strong className="text-gray-700">(2 weeks class)</strong> to plan and clear delivery queues nicely.
            </p>
          </div>
          <div className="bg-white/95 backdrop-blur-xs p-4 rounded-2xl border border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-5 h-5 rounded-full bg-[#0071e3] text-white flex items-center justify-center text-[10px] font-bold">2</span>
              <h4 className="text-xs font-bold text-[#1d1d1f]">Receive Notes</h4>
            </div>
            <p className="text-[11px] text-gray-500 leading-normal">
              Simulated email serves as notification for teachers to verify and download note resources.
            </p>
          </div>
          <div className="bg-white/95 backdrop-blur-xs p-4 rounded-2xl border border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-5 h-5 rounded-full bg-[#0071e3] text-white flex items-center justify-center text-[10px] font-bold">3</span>
              <h4 className="text-xs font-bold text-[#1d1d1f]">Upload into Portal</h4>
            </div>
            <p className="text-[11px] text-gray-500 leading-normal">
              Directly upload your acquired note files or softcopies into the main Vbest portal.
            </p>
          </div>
          <div className="bg-white/95 backdrop-blur-xs p-4 rounded-2xl border border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-5 h-5 rounded-full bg-[#0071e3] text-white flex items-center justify-center text-[10px] font-bold">4</span>
              <h4 className="text-xs font-bold text-[#1d1d1f]">Share Resource Link</h4>
            </div>
            <p className="text-[11px] text-gray-500 leading-normal">
              Share the generated resource link directly with your active group for easy lamination/printing.
            </p>
          </div>
        </div>
      </div>

      {/* Refined Apple-themed Wizard Form */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.02)] overflow-hidden">
        
        {/* Apple-style Progress stepper header */}
        <div className="px-6 py-5 border-b border-gray-100 bg-[#fbfbfd] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-100 rounded-xl text-gray-700">
              <FilePlus2 size={16} />
            </div>
            <div>
              <h2 className="font-semibold text-[#1d1d1f] text-sm tracking-tight">Request Note Manufacturing</h2>
              <p className="text-[11px] text-gray-405 mt-0.5">Interactive Multi-Step Logistics Tracker</p>
            </div>
          </div>

          {/* Stepper badge indicator */}
          <div className="flex items-center gap-2 overflow-x-auto py-1">
            {[
              { num: 1, label: 'Teacher' },
              { num: 2, label: 'Year' },
              { num: 3, label: 'Subject' },
              { num: 4, label: 'Select Note' },
              { num: 5, label: 'Scheduling' },
            ].map((st) => {
              const active = st.num === activeStep;
              const completed = st.num < activeStep;
              return (
                <button
                  key={st.num}
                  type="button"
                  onClick={() => jumpToStep(st.num)}
                  disabled={st.num > activeStep}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold tracking-tight transition-all border ${
                    active
                      ? 'bg-[#0071e3] text-white border-transparent cursor-pointer'
                      : completed
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-pointer hover:bg-emerald-100/50'
                      : 'bg-transparent border-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold ${
                    active ? 'bg-white text-[#0071e3]' : (completed ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-500')
                  }`}>
                    {completed ? '✓' : st.num}
                  </span>
                  <span className="hidden sm:inline">{st.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Apple-style Breadcrumb Summary if step > 1 */}
        {activeStep > 1 && (
          <div className="bg-[#f5f5f7] border-b border-gray-150 px-6 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
            <span className="text-gray-400 font-medium mr-1 uppercase text-[9px] tracking-wider">Current Selections:</span>
            
            <button 
              type="button" 
              onClick={() => setActiveStep(1)} 
              className="hover:text-[#0071e3] font-semibold flex items-center gap-1 text-gray-800"
            >
              👤 {currentSelectionTeacher?.name || 'Unchosen'}
            </button>
            
            {activeStep > 2 && (
              <>
                <ChevronRight size={12} className="text-gray-300" />
                <button 
                  type="button" 
                  onClick={() => setActiveStep(2)} 
                  className="hover:text-[#0071e3] font-semibold flex items-center gap-1 text-gray-800"
                >
                  🎓 Year {year}
                </button>
              </>
            )}

            {activeStep > 3 && (
              <>
                <ChevronRight size={12} className="text-gray-300" />
                <button 
                  type="button" 
                  onClick={() => setActiveStep(3)} 
                  className="hover:text-[#0071e3] font-semibold flex items-center gap-1 text-gray-800"
                >
                  📕 {subject}
                </button>
              </>
            )}

            {activeStep > 4 && (
              <>
                <ChevronRight size={12} className="text-gray-300" />
                <button 
                  type="button" 
                  onClick={() => setActiveStep(4)} 
                  className="hover:text-[#0071e3] font-semibold flex items-center gap-1 text-gray-800 max-w-xs truncate"
                >
                  📄 {isCustomNote ? `Custom` : `Note: ${note}`}
                </button>
              </>
            )}
          </div>
        )}

        {/* Body Form Wizard Area with motion transition */}
        <div className="p-6">
          <AnimatePresence mode="wait">
            {activeStep === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.12 }}
                className="space-y-5"
              >
                <div>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 flex items-center gap-2">
                    <UserCheck size={14} className="text-gray-600" />
                    Teacher Identity
                  </h3>
                  <p className="text-gray-500 text-xs">
                    Please select your registered teacher identity below to link your manufacturing order.
                  </p>
                </div>

                {activeTeachers.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
                    {activeTeachers.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSelectTeacher(t.id)}
                        className={`p-4 rounded-2xl text-left border cursor-pointer transition-all ${
                          selectedTeacherId === t.id
                            ? 'bg-gray-905 border-transparent text-[#0071e3] ring-2 ring-[#0071e3] bg-blue-50/50 font-semibold'
                            : 'bg-white border-gray-200 text-gray-750 hover:border-gray-400 hover:bg-gray-50/50'
                        }`}
                      >
                        <h4 className="text-xs font-bold text-gray-900">{t.name}</h4>
                        <p className={`text-[10px] truncate mt-1 ${
                          selectedTeacherId === t.id ? 'text-[#0071e3]' : 'text-gray-400 font-mono'
                        }`}>
                          {t.email}
                        </p>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center text-gray-400 border border-dashed border-gray-200 rounded-2xl bg-gray-50/30">
                    No registered teacher profiles found. Please add teachers in Management Workspace.
                  </div>
                )}
              </motion.div>
            )}

            {activeStep === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.12 }}
                className="space-y-5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 flex items-center gap-2">
                      <Award size={14} className="text-gray-600" />
                      Grade Level
                    </h3>
                    <p className="text-gray-500 text-xs">
                      Which level corresponds to the class materials you expect to make?
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStep(1)}
                    className="text-xs text-gray-550 hover:text-gray-900 font-semibold px-3 py-1.5 hover:bg-gray-100 rounded-xl inline-flex items-center gap-1 border border-gray-200 cursor-pointer"
                  >
                    <ArrowLeft size={12} /> Back
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
                  {AVAILABLE_GRADES.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => handleSelectYear(g)}
                      className={`py-4 rounded-2xl text-center border font-bold text-xs cursor-pointer transition-all ${
                        year === g
                          ? 'bg-[#0071e3] text-white border-transparent shadow-sm'
                          : 'bg-white border-gray-200 text-gray-700 hover:border-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      Year {g}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {activeStep === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.12 }}
                className="space-y-5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 flex items-center gap-2">
                      <BookOpen size={14} className="text-gray-600" />
                      Course Subject
                    </h3>
                    <p className="text-gray-500 text-xs">
                      Pick the matching subject category for Year {year}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStep(2)}
                    className="text-xs text-gray-550 hover:text-gray-900 font-semibold px-3 py-1.5 hover:bg-gray-100 rounded-xl inline-flex items-center gap-1 border border-gray-200 cursor-pointer"
                  >
                    <ArrowLeft size={12} /> Back
                  </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
                  {AVAILABLE_SUBJECTS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleSelectSubject(s)}
                      className={`py-3.5 rounded-2xl text-center border font-bold text-xs cursor-pointer transition-all ${
                        subject === s
                          ? 'bg-[#0071e3] text-white border-transparent shadow-sm'
                          : 'bg-white border-gray-200 text-gray-700 hover:border-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {activeStep === 4 && (
              <motion.div
                key="step-4"
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.12 }}
                className="space-y-5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 flex items-center gap-2">
                      <Layers size={14} className="text-gray-600" />
                      Note Materials Selection
                    </h3>
                    <p className="text-gray-500 text-xs">
                      Choose an existing topic from the syllabus library below or submit a custom manual entry.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveStep(3)}
                    className="text-xs text-gray-550 hover:text-gray-900 font-semibold px-3 py-1.5 hover:bg-gray-100 rounded-xl inline-flex items-center gap-1 border border-gray-200 cursor-pointer"
                  >
                    <ArrowLeft size={12} /> Back
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Notes Library DB Matches */}
                  <div className="lg:col-span-2 bg-[#fafafa] border border-gray-200 rounded-2xl p-5 space-y-4">
                    <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest font-mono border-b border-gray-150 pb-2">
                      Syllabus database matches ({matchedSyllabusTopics.length})
                    </h4>

                    {matchedSyllabusTopics.length > 0 ? (
                      <div className="divide-y divide-gray-200/65 max-h-64 overflow-y-auto pr-1">
                        {matchedSyllabusTopics.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between py-3 px-1.5 hover:bg-gray-100/50 rounded-xl transition-all"
                          >
                            <div className="text-gray-800 pr-4">
                              <span className="inline-block bg-gray-200/70 text-gray-600 text-[10px] font-semibold px-2 py-0.5 rounded-lg border border-gray-100 font-mono mr-2.5">
                                {item.topicCode}
                              </span>
                              <span className="text-xs font-semibold text-gray-800">{item.topicName}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSelectSyllabusNote(item)}
                              className="px-3 py-1.5 bg-white hover:bg-[#0071e3] hover:text-white text-[#0071e3] border border-gray-205 text-xs rounded-xl font-semibold cursor-pointer transition-all shadow-3xs hover:border-transparent"
                            >
                              Select note
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-12 text-center text-gray-400 text-xs">
                        No pre-registered course notes found in this matrix. Please enter custom notes details manually.
                      </div>
                    )}
                  </div>

                  {/* Manual Material input */}
                  <div className="bg-white border border-gray-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-3xs">
                    <div className="space-y-3">
                      <div className="inline-block bg-amber-50 text-amber-800 font-bold text-[9px] px-2 py-0.5 rounded-full uppercase border border-amber-100 font-mono">
                        Write-In Material
                      </div>
                      <h4 className="text-gray-800 font-semibold text-xs tracking-tight">Need a custom bundle?</h4>
                      <p className="text-[11px] text-gray-500 leading-relaxed">
                        Declare custom, non-syllabus modules, study sheets, or custom handouts.
                      </p>
                      <textarea
                        value={isCustomNote ? note : ''}
                        onChange={(e) => {
                          setIsCustomNote(true);
                          setNote(e.target.value);
                        }}
                        placeholder="e.g. 2.4 Mechanics Enrichment and Formulas Review Package"
                        rows={3.5}
                        className="w-full text-xs p-3 rounded-xl border border-gray-200 focus:outline-[#0071e3] bg-[#fafafa] focus:bg-white placeholder-gray-400 font-medium"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmCustomNote}
                      disabled={!isCustomNote || !note.trim()}
                      className="w-full py-2 bg-[#0071e3] hover:bg-[#0077ed] disabled:bg-gray-100 disabled:text-gray-400 text-white font-semibold text-xs rounded-xl cursor-pointer transition-colors flex items-center justify-center gap-1.5 shadow-sm uppercase tracking-wider"
                    >
                      Use Custom Note <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {activeStep === 5 && (
              <motion.div
                key="step-5"
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.12 }}
              >
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                    <div>
                      <h3 className="text-xs font-semibold text-[#1d1d1f] uppercase tracking-wider mb-1 flex items-center gap-2">
                        <Settings2 size={14} className="text-[#0071e3] animate-pulse" />
                        Logistics and Parameters Setup
                      </h3>
                      <p className="text-gray-500 text-xs">
                        Configure target branch schedules, delivery dates, and note request details.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveStep(4)}
                      className="text-xs text-gray-550 hover:text-gray-900 font-semibold px-3 py-1.5 hover:bg-gray-100 rounded-xl inline-flex items-center gap-1 border border-gray-200 cursor-pointer"
                    >
                      <ArrowLeft size={12} /> Back
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Choose Branch */}
                    <div>
                      <label className="block text-[10px] font-bold text-[#1d1d1f] uppercase tracking-widest font-sans mb-2">
                        Branch
                      </label>
                      <div className="grid grid-cols-4 gap-1.5 bg-gray-100/60 p-1 rounded-xl border border-gray-200/60">
                        {['MJ', 'MW', 'RW', 'DPC'].map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setW(code)}
                            className={`py-2 text-xs text-center rounded-lg font-bold cursor-pointer transition-all ${
                              w === code
                                ? 'bg-white text-[#0071e3] shadow-3xs border border-gray-200/20'
                                : 'text-gray-455 hover:text-gray-800 hover:bg-gray-50'
                            }`}
                          >
                            {code}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Class date of schedule */}
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest font-mono mb-2">
                        Date of Class
                      </label>
                      <input
                        type="date"
                        required
                        value={dateOfClass}
                        onChange={(e) => setDateOfClass(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-xl border border-gray-200 focus:outline-[#0071e3] text-gray-850 bg-[#fafafa] focus:bg-white font-mono font-medium"
                      />
                    </div>
                  </div>

                  {/* Remarks input */}
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest font-mono mb-2">
                      Special Delivery & Verification Remarks
                    </label>
                    <input
                      type="text"
                      value={remark}
                      onChange={(e) => setRemark(e.target.value)}
                      placeholder="e.g. Please expedite for class reference, tutor copy verification tag..."
                      className="w-full text-xs p-3 rounded-xl border border-gray-200 bg-[#fafafa] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0071e3] font-medium placeholder-gray-400"
                    />
                  </div>

                  <div className="p-4 bg-blue-50/50 rounded-2xl text-[11px] leading-relaxed border border-blue-100 flex items-start gap-3 text-blue-900">
                    <Sparkles className="mt-0.5 shrink-0 text-[#0071e3]" size={14} />
                    <span>
                      Completing details sends this request instantly for approval. Once approved, the master syllabus files are sent straight to your email inbox (<strong>{currentSelectionTeacher?.email}</strong>) for instant verification and upload.
                    </span>
                  </div>

                  {editingOrderId && (
                    <div className="p-3 bg-amber-50 rounded-2xl text-[11px] leading-relaxed border border-amber-200 flex items-center justify-between text-amber-900">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="shrink-0 text-[#0071e3]" size={14} />
                        <span><strong>Note Request Modification Active:</strong> Change any steps above to refine your request details.</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="px-2.5 py-1 bg-white hover:bg-amber-100 text-amber-800 text-[10px] font-bold rounded-lg border border-amber-200 cursor-pointer transition-colors"
                      >
                        Cancel Edit
                      </button>
                    </div>
                  )}

                  {/* Submission triggers */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 bg-[#0071e3] hover:bg-[#0077ed] disabled:bg-gray-200 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm leading-none"
                  >
                    <Send size={11} />
                    {editingOrderId ? "Save Modified Request" : "Launch Note Request"}
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Under Area: Note order track panel */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <div>
            <h3 className="font-semibold text-gray-800 text-sm tracking-tight flex items-center gap-2">
              📋 Track Personal Note Requests
              <span className="text-[10px] bg-gray-100 text-gray-500 font-bold px-2 py-0.5 rounded-full border border-gray-200">
                {filteredOrders.length} records
              </span>
            </h3>
            <p className="text-gray-450 text-[11px] mt-0.5">Check real-time production and delivery milestones for active bundles</p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <button
              id="sort-by-course"
              type="button"
              onClick={() => setSortByCourse(!sortByCourse)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all flex items-center gap-1.5 border ${
                sortByCourse
                  ? 'bg-gray-800 text-white border-transparent'
                  : 'bg-white hover:bg-gray-50 text-gray-600 border-gray-200 shadow-3xs'
              }`}
            >
              Order: Year & Subject
            </button>

            <div className="flex flex-wrap gap-1 bg-[#efeff4] p-1 rounded-xl text-xs">
              {[
                { value: 'all', label: 'All' },
                { value: 'pending', label: 'Pending approval' },
                { value: 'approved', label: 'In process' },
                { value: 'sent', label: 'Sent' },
              ].map((filter) => (
                <button
                  key={filter.value}
                  id={`filter-${filter.value}`}
                  onClick={() => setStatusFilter(filter.value as any)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${
                    statusFilter === filter.value
                      ? 'bg-white text-[#0071e3] shadow-xs font-bold'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Orders Table styled beautifully in Apple fashion */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#fafafa] border-b border-gray-100 text-gray-400 font-medium text-[11px] tracking-tight">
                <th className="p-3 w-14 text-center border-r border-gray-100">Branch</th>
                <th className="p-3 border-r border-gray-100">Teacher</th>
                <th className="p-3 border-r border-gray-100 w-16 text-center">Grade</th>
                <th className="p-3 border-r border-gray-100">Subject</th>
                <th className="p-3 border-r border-gray-100 max-w-sm">Note Specifications</th>
                <th className="p-3 border-r border-gray-100">Class Date</th>
                <th className="p-3 text-center border-r border-gray-100 font-semibold text-gray-500">Order Status</th>
                <th className="p-3 text-right">Actions & Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/80 text-gray-650 font-medium">
              {sortedOrders.length > 0 ? (
                sortedOrders.map((order) => {
                  let statusBadge = (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-100 inline-flex items-center gap-1">
                      <Clock size={10} /> Pending Approval
                    </span>
                  );
                  if (order.status === 'approved') {
                    statusBadge = (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-50 text-sky-700 border border-sky-100 inline-flex items-center gap-1">
                        <Clock size={10} /> In Process
                      </span>
                    );
                  } else if (order.status === 'sent' || order.status === 'received') {
                    statusBadge = (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100 inline-flex items-center gap-1">
                        ✓ Sent
                      </span>
                    );
                  } else if (order.status === 'rejected') {
                    statusBadge = (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 text-red-700 border border-red-100 inline-flex items-center gap-1">
                        ✕ Cancelled
                      </span>
                    );
                  }

                  return (
                    <tr key={order.id} className="hover:bg-gray-50/20 transition-colors">
                      <td className="p-3 border-r border-gray-100 font-semibold text-gray-450 text-center text-[10px]">
                        {order.w}
                      </td>
                      <td className="p-3 border-r border-gray-100 font-semibold text-gray-800">{order.teacher}</td>
                      <td className="p-3 border-r border-gray-100 text-center font-bold">{order.year}</td>
                      <td className="p-3 border-r border-gray-100 text-gray-550">{order.subject}</td>
                      <td className="p-3 border-r border-gray-100 max-w-sm text-gray-750">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <span className="font-semibold text-gray-800">{order.note}</span>
                        </div>
                        {order.remark && (
                          <p className="text-[10px] text-gray-400 mt-1 italic font-normal">Instruction: {order.remark}</p>
                        )}
                      </td>
                      <td className="p-3 border-r border-gray-100 font-mono text-gray-700">{order.dateOfClass}</td>
                      <td className="p-3 border-r border-gray-100 text-center">{statusBadge}</td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {order.status === 'pending_approval' && (
                            <button
                              id={`edit-btn-${order.id}`}
                              onClick={() => handleStartEditOrder(order)}
                              title="Modify pending order request details"
                              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 hover:text-amber-800 text-[10px] font-bold rounded-lg border border-amber-200 flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Edit size={10} />
                              Modify
                            </button>
                          )}
                          {order.status === 'sent' && !order.teacherReceived ? (
                            <button
                              id={`ack-btn-${order.id}`}
                              onClick={() => onAcknowledgeReceipt(order.id)}
                              className="px-3 py-1.5 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[10px] font-semibold rounded-lg shadow-sm cursor-pointer transition-colors"
                            >
                              Acknowledge Receipt
                            </button>
                          ) : order.teacherReceived ? (
                            <span className="text-[10px] text-emerald-600 font-semibold flex items-center justify-end gap-1">
                              <CheckCircle2 size={11} /> Received
                            </span>
                          ) : (
                            order.status !== 'pending_approval' && <span className="text-gray-350 font-mono">-</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-gray-400">
                    <AlertCircle className="mx-auto mb-2 text-gray-300" size={24} />
                    <span className="text-xs font-semibold">No records matches this status category</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
