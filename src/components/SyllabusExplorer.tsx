import React from 'react';
import { SyllabusItem } from '../types';
import { BookOpen, FileText, Plus, Edit } from 'lucide-react';

interface SyllabusExplorerProps {
  syllabus: SyllabusItem[];
  onRequestNote: (item: SyllabusItem) => void;
  isAdmin?: boolean;
  onEditSyllabus?: (item: SyllabusItem) => void;
  onAddSyllabus?: (grade: string, subject: string) => void;
}

export const SyllabusExplorer: React.FC<SyllabusExplorerProps> = ({
  syllabus,
  onRequestNote,
  isAdmin = false,
  onEditSyllabus,
  onAddSyllabus,
}) => {
  const grades = ['Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6', 'Y7', 'Y8', 'Y9'];
  const subjectsPrimary = ['English', 'Science', 'Maths'];

  const igcseSubjects = [
    'Biology',
    'Physics',
    'Chemistry',
    'Add Math',
    'Math',
    'Economics',
    'Business',
    'Accounting',
  ];

  // Group syllabus items for fast lookups
  const getSyllabusItem = (grade: string, subject: string): SyllabusItem[] => {
    return syllabus.filter(
      (item) =>
        item.grade.toUpperCase() === grade.toUpperCase() &&
        item.subject.toLowerCase() === subject.toLowerCase()
    );
  };

  return (
    <div className="space-y-8">
      {/* Primary Section */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.02)] overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-[#fafafa]">
          <div className="flex items-center gap-2.5">
            <BookOpen className="text-gray-500" size={16} />
            <h2 className="text-[#1d1d1f] font-semibold text-sm tracking-tight">Primary Levels (Y1 - Y9) Course Matrix</h2>
          </div>
          <span className="text-[10px] bg-gray-100 text-gray-600 font-medium px-2.5 py-0.5 rounded-full border border-gray-200">
            Official Curriculum
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#fafafa]/50 border-b border-gray-100 text-gray-400 font-medium tracking-tight text-[11px]">
                <th className="p-4 w-24 text-center border-r border-gray-100">
                  Grade Year
                </th>
                {subjectsPrimary.map((subject) => (
                  <th
                    key={subject}
                    className="p-4 border-r border-gray-100 last:border-r-0 min-w-[220px] font-medium text-gray-500"
                  >
                    {subject}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {grades.map((grade) => (
                <tr key={grade} className="hover:bg-gray-50/40 transition-colors">
                  <td className="p-4 font-semibold text-gray-800 text-center border-r border-gray-100 bg-gray-50/20">
                    {grade}
                  </td>
                  {subjectsPrimary.map((subject) => {
                    const items = getSyllabusItem(grade, subject);
                    return (
                      <td key={subject} className="p-3.5 align-top group relative border-r border-gray-100 last:border-r-0">
                        {items.length > 0 ? (
                          <div className="space-y-2">
                            {items.map((item) => (
                              <div
                                key={item.id}
                                className="bg-white border border-gray-200/70 hover:border-[#0071e3] p-3 rounded-xl transition-all duration-200 relative group-hover:shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
                              >
                                <div className="flex items-start gap-1.5 mb-2">
                                  <span className="font-semibold text-gray-500 font-mono inline-block bg-gray-50 px-1.5 py-0.5 rounded text-[9px] border border-gray-100 shrink-0">
                                    {item.topicCode}
                                  </span>
                                  <p className="text-[11px] font-medium text-gray-800 leading-snug">{item.topicName}</p>
                                </div>

                                <div className="flex items-center justify-between gap-2 border-t border-gray-100/70 pt-2 shrink-0">
                                  <button
                                    id={`req-syl-${item.id}`}
                                    onClick={() => onRequestNote(item)}
                                    className="px-2.5 py-1 bg-[#efeff4] hover:bg-[#0071e3] text-gray-800 hover:text-white rounded-lg text-[10px] font-semibold cursor-pointer transition-all duration-200 flex items-center gap-1 border border-transparent"
                                  >
                                    <FileText size={10} />
                                    Choose note
                                  </button>
                                  {isAdmin && onEditSyllabus && (
                                    <button
                                      id={`edit-syl-${item.id}`}
                                      onClick={() => onEditSyllabus(item)}
                                      className="p-1 text-gray-400 hover:text-[#0071e3] hover:bg-gray-50 rounded-lg transition-all cursor-pointer"
                                      title="Edit syllabus topic"
                                    >
                                      <Edit size={11} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center py-4 rounded-xl border border-dashed border-gray-200 bg-gray-50/20">
                            <span className="text-[10px] text-gray-400 font-medium">No topics</span>
                            {isAdmin && onAddSyllabus && (
                              <button
                                id={`add-syl-${grade}-${subject}`}
                                onClick={() => onAddSyllabus(grade, subject)}
                                className="mt-1 px-2.5 py-1 bg-white border border-gray-200 hover:border-[#0071e3] hover:text-[#0071e3] text-gray-500 rounded-lg text-[10px] font-semibold cursor-pointer transition-all flex items-center gap-0.5 shadow-3xs"
                              >
                                <Plus size={10} /> Add
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* IGCSE Section */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.02)] overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-[#fafafa]">
          <div className="flex items-center gap-1.5">
            <BookOpen className="text-gray-500" size={16} />
            <h2 className="text-[#1d1d1f] font-semibold text-sm tracking-tight">IGCSE High School Divisions</h2>
          </div>
          <span className="text-[10px] bg-amber-50 text-amber-700 font-medium px-2.5 py-0.5 rounded-full border border-amber-100">
            Advanced Topics
          </span>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {igcseSubjects.map((subject) => {
              const items = getSyllabusItem('IGCSE', subject);
              return (
                <div
                  key={subject}
                  className="bg-gray-50/30 rounded-2xl border border-gray-200/60 p-4 hover:border-gray-350 transition-all duration-200"
                >
                  <div className="flex items-center justify-between font-semibold text-gray-800 text-[11px] uppercase tracking-tight border-b border-gray-200/50 pb-2 mb-3">
                    <span>{subject}</span>
                    {items.length === 0 && isAdmin && onAddSyllabus && (
                      <button
                        id={`add-igcse-${subject}`}
                        onClick={() => onAddSyllabus('IGCSE', subject)}
                        className="p-1 bg-white hover:bg-gray-100 hover:text-[#0071e3] border border-gray-200 rounded-lg transition-colors cursor-pointer"
                        title="Add Topic"
                      >
                        <Plus size={10} />
                      </button>
                    )}
                  </div>

                  {items.length > 0 ? (
                    <div className="space-y-3">
                      {items.map((item) => (
                        <div key={item.id} className="bg-white p-3 rounded-xl border border-gray-100 text-xs shadow-3xs">
                          <div className="text-gray-700 leading-snug font-medium mb-3">
                            <span className="font-semibold text-gray-500 font-mono bg-gray-50 px-1.5 py-0.5 rounded text-[9px] mr-1 inline-block border border-gray-100">
                              {item.topicCode}
                            </span>
                            <span className="text-gray-800 font-medium text-[11px]">{item.topicName}</span>
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-1.5 pt-2 border-t border-gray-100">
                            <button
                              id={`req-syl-${item.id}`}
                              onClick={() => onRequestNote(item)}
                              className="px-2.5 py-1 bg-[#efeff4] hover:bg-[#0071e3] text-gray-800 hover:text-white rounded-lg text-[10px] font-semibold cursor-pointer transition-all flex items-center gap-1 border border-transparent"
                            >
                              <FileText size={10} /> Send
                            </button>
                            {isAdmin && onEditSyllabus && (
                              <button
                                id={`edit-syl-${item.id}`}
                                onClick={() => onEditSyllabus(item)}
                                className="p-1 text-gray-400 hover:text-[#0071e3] hover:bg-gray-150 rounded-lg transition-all cursor-pointer"
                              >
                                <Edit size={10} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-5 text-gray-400 text-[10px] border border-dashed border-gray-200 rounded-xl bg-white">
                      No Topics Configured
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
