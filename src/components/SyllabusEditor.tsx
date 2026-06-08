import React, { useState, useEffect } from 'react';
import { SyllabusItem } from '../types';
import { X, Trash2, Check } from 'lucide-react';

interface SyllabusEditorProps {
  item: SyllabusItem | null;
  defaultGrade?: string;
  defaultSubject?: string;
  onSave: (item: Partial<SyllabusItem> & { id?: string }) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

export const SyllabusEditor: React.FC<SyllabusEditorProps> = ({
  item,
  defaultGrade = 'Y1',
  defaultSubject = 'English',
  onSave,
  onDelete,
  onClose,
}) => {
  const [grade, setGrade] = useState(defaultGrade);
  const [subject, setSubject] = useState(defaultSubject);
  const [topicCode, setTopicCode] = useState('');
  const [topicName, setTopicName] = useState('');

  const grades = ['Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'Y7', 'Y8', 'Y9', 'IGCSE'];
  const subjects = [
    'English',
    'Science',
    'Maths',
    'Biology',
    'Physics',
    'Chemistry',
    'Add Math',
    'Economics',
    'Business',
    'Accounting',
  ];

  useEffect(() => {
    if (item) {
      setGrade(item.grade);
      setSubject(item.subject);
      setTopicCode(item.topicCode);
      setTopicName(item.topicName);
    } else {
      setGrade(defaultGrade);
      setSubject(defaultSubject);
      setTopicCode('');
      setTopicName('');
    }
  }, [item, defaultGrade, defaultSubject]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicName.trim()) return;
    onSave({
      id: item?.id,
      grade,
      subject,
      topicCode: topicCode.trim() || '1.1',
      topicName: topicName.trim(),
    });
  };

  return (
    <div className="fixed inset-0 bg-gray-900/25 backdrop-blur-md flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.08)] border border-gray-100 max-w-md w-full overflow-hidden animate-[fadeIn_0.2s_ease-out]">
        <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-gray-50/50">
          <h3 className="font-semibold text-gray-800 text-sm">
            {item ? 'Modify Syllabus Topic' : 'Add Syllabus Topic'}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                Grade / Year
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-[#fafafa] focus:outline-none focus:ring-1 focus:ring-[#0071e3] focus:border-[#0071e3] focus:bg-white font-medium"
              >
                {grades.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-[#fafafa] focus:outline-none focus:ring-1 focus:ring-[#0071e3] focus:border-[#0071e3] focus:bg-white font-medium"
              >
                {subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
              Topic Prefix / Code (e.g. "1.15" or "Sec 3")
            </label>
            <input
              type="text"
              value={topicCode}
              onChange={(e) => setTopicCode(e.target.value)}
              placeholder="e.g. 1.7"
              className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-[#fafafa] focus:outline-none focus:ring-1 focus:ring-[#0071e3] focus:border-[#0071e3] focus:bg-white font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
              Topic / Lesson Name
            </label>
            <textarea
              value={topicName}
              onChange={(e) => setTopicName(e.target.value)}
              placeholder="Enter lesson description..."
              rows={3}
              className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-[#fafafa] focus:outline-none focus:ring-1 focus:ring-[#0071e3] focus:border-[#0071e3] focus:bg-white font-medium leading-relaxed"
              required
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-4 border-t border-gray-100">
            {item && onDelete ? (
              <button
                type="button"
                id="btn-delete-syl"
                onClick={() => {
                  if (window.confirm('Delete this syllabus topic from database?')) {
                    onDelete(item.id);
                  }
                }}
                className="px-3 py-2 bg-red-50 hover:bg-red-650 text-red-650 hover:text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1 border border-transparent"
              >
                <Trash2 size={13} />
                Delete
              </button>
            ) : (
              <div />
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 hover:bg-gray-100 text-gray-700 rounded-xl text-xs font-semibold border border-gray-200 cursor-pointer transition-colors"
               >
                Cancel
              </button>
              <button
                type="submit"
                id="btn-save-syl"
                className="px-4 py-2 bg-[#0071e3] hover:bg-[#0077ed] text-white rounded-xl text-xs font-semibold cursor-pointer shadow-sm flex items-center gap-1 transition-colors"
              >
                <Check size={13} />
                Save Topic
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
