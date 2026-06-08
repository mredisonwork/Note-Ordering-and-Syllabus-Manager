import React, { useState } from 'react';
import { NoteOrder } from '../types';
import { Truck, Printer, Info, Save, MailCheck, FileSpreadsheet } from 'lucide-react';
import { motion } from 'motion/react';

interface HQPanelProps {
  orders: NoteOrder[];
  onSendOrder: (id: string, updates: { hqSent: boolean; printed: boolean; sets: number; remark: string }) => Promise<void>;
  isLoading: boolean;
}

export const HQPanel: React.FC<HQPanelProps> = ({ orders, onSendOrder, isLoading }) => {
  // Local state for tracking inline inputs for each active order
  const [editedFields, setEditedFields] = useState<Record<string, {
    printed: boolean;
    hqSent: boolean;
    sets: number;
    remark: string;
  }>>({});

  // Approved orders awaiting printing or dispatch
  const pendingHQ = orders.filter((o) => o.status === 'approved' || (o.status === 'sent' && !o.teacherReceived));

  const getFields = (orderId: string, initialOrder: NoteOrder) => {
    if (!editedFields[orderId]) {
      return {
        printed: initialOrder.printed,
        hqSent: initialOrder.hqSent,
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
    // Explicitly guarantee hqSent is true when 'send' is clicked
    await onSendOrder(orderId, {
      ...val,
      hqSent: true, // Sent always flags HQ Sent as true
    });
  };

  return (
    <div className="space-y-5">
      {/* Informational header */}
      <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-md flex items-start gap-2.5">
        <Printer className="text-indigo-600 mt-0.5 shrink-0" size={15} />
        <div className="text-[11px]">
          <h4 className="font-bold text-slate-900 uppercase tracking-wider">HQ Print-shop & Fulfillment Matrix</h4>
          <p className="text-slate-600 leading-relaxed mt-0.5">
            Logistics staff review approved note orders here. Update the checklist parameters (check <strong>Printed</strong>, choose total <strong>Sets</strong> manufactured, and log any shipping/send <strong>Remarks</strong>), then click <strong>"Send Note"</strong>. This triggers an instant email notification with interactive links deployed straight to the teacher!
          </p>
        </div>
      </div>

      {/* HQ Sheet Grid (designed to resemble the PDF) */}
      <div className="bg-white rounded border border-slate-200 overflow-hidden shadow-xs">
        <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="text-teal-400 font-bold" size={14} />
            <h3 className="font-bold text-xs uppercase tracking-wider">Manufacturing Ledger Sheet</h3>
          </div>
          <span className="text-[10px] bg-slate-850 text-slate-350 font-mono px-2.5 py-0.5 rounded border border-slate-800 font-bold">
            {pendingHQ.length} Active Items
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse divide-y divide-slate-150">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider select-none text-[9px] border-b border-slate-250">
                <th className="p-2 border-r border-slate-200 text-center w-10">w</th>
                <th className="p-2 border-r border-slate-200">Teacher</th>
                <th className="p-2 border-r border-slate-200">Year</th>
                <th className="p-2 border-r border-slate-200">Subject</th>
                <th className="p-2 border-r border-slate-200 max-w-xs">Note of lesson content</th>
                <th className="p-2 border-r border-slate-200 whitespace-nowrap">Order Date</th>
                <th className="p-2 border-r border-slate-200 whitespace-nowrap">Class Date</th>
                <th className="p-2 border-r border-slate-200 text-center">Printed</th>
                <th className="p-2 border-r border-slate-200 text-center w-16">Sets</th>
                <th className="p-2 border-r border-slate-200">Remark of Note</th>
                <th className="p-2 text-center">Fulfillment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150 font-medium">
              {pendingHQ.length > 0 ? (
                pendingHQ.map((order) => {
                  const state = getFields(order.id, order);
                  const isSent = order.status === 'sent';

                  return (
                    <tr
                      key={order.id}
                      className={`hover:bg-slate-50/50 transition-colors ${
                        isSent ? 'bg-emerald-50/10' : 'bg-white'
                      }`}
                    >
                      {/* w code */}
                      <td className="p-2 border-r border-slate-200 font-mono font-bold text-center text-slate-500 bg-slate-50/30">
                        {order.w}
                      </td>

                      {/* Teacher name & Email */}
                      <td className="p-2 border-r border-slate-200 font-bold text-slate-800">
                        {order.teacher}
                        <p className="text-[9px] text-slate-400 font-normal font-mono">{order.teacherEmail}</p>
                      </td>

                      {/* Year */}
                      <td className="p-2 border-r border-slate-200 font-bold text-center text-slate-700 bg-slate-50/10">
                        {order.year}
                      </td>

                      {/* Subject */}
                      <td className="p-2 border-r border-slate-200 font-semibold text-slate-600">
                        {order.subject}
                      </td>

                      {/* Note Content details */}
                      <td className="p-2 border-r border-slate-200 font-semibold align-middle max-w-xs leading-normal">
                        <div className="flex items-center flex-wrap gap-1">
                          <span className="text-slate-700">{order.note}</span>
                          {order.sendSoftcopy && (
                            <span className="inline-block bg-indigo-50 text-indigo-705 border border-indigo-200 text-[8.5px] px-1 rounded-sm font-bold font-mono">
                              📧 Softcopy
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Order date */}
                      <td className="p-2 border-r border-slate-200 font-mono text-slate-500 whitespace-nowrap">
                        {order.dateOfOrder}
                      </td>

                      {/* Class date */}
                      <td className="p-2 border-r border-slate-200 font-mono text-slate-800 font-bold whitespace-nowrap">
                        {order.dateOfClass}
                      </td>

                      {/* Printed column checkbox */}
                      <td className="p-2 border-r border-slate-200 text-center bg-slate-50/10">
                        <input
                          id={`print-checkbox-${order.id}`}
                          type="checkbox"
                          checked={state.printed}
                          disabled={isSent || isLoading}
                          onChange={(e) =>
                            handleFieldChange(order.id, 'printed', e.target.checked, order)
                          }
                          className="w-3.5 h-3.5 text-indigo-600 border-slate-350 rounded focus:ring-indigo-500 cursor-pointer disabled:cursor-not-allowed"
                        />
                      </td>

                      {/* Sets count number input */}
                      <td className="p-2 border-r border-slate-200 text-center font-bold">
                        <input
                          id={`sets-input-${order.id}`}
                          type="number"
                          value={state.sets}
                          disabled={isSent || isLoading}
                          min="1"
                          onChange={(e) =>
                            handleFieldChange(order.id, 'sets', Math.max(1, Number(e.target.value)), order)
                          }
                          className="w-11 text-center p-0.5 rounded border border-slate-300 focus:outline-indigo-500 font-mono font-bold"
                        />
                      </td>

                      {/* Remark inputs */}
                      <td className="p-2 border-r border-slate-200">
                        <input
                          id={`remark-input-${order.id}`}
                          type="text"
                          value={state.remark}
                          disabled={isSent || isLoading}
                          placeholder="Log remark details..."
                          onChange={(e) =>
                            handleFieldChange(order.id, 'remark', e.target.value, order)
                          }
                          className="w-full p-1 border border-slate-250 rounded text-[11px] focus:outline-indigo-500 font-medium"
                        />
                      </td>

                      {/* Send Action */}
                      <td className="p-2 text-center">
                        {isSent ? (
                          <div className="flex items-center justify-center gap-1 text-emerald-600 font-bold text-[9px] bg-emerald-50 border border-emerald-150 px-2 py-0.5 rounded">
                            <MailCheck size={10} />
                            Emailed & Sent
                          </div>
                        ) : (
                          <button
                            id={`dispatch-btn-${order.id}`}
                            onClick={() => handleSend(order.id, order)}
                            disabled={isLoading}
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-bold text-[10px] rounded border border-indigo-750 shadow-2xs hover:shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1 mx-auto"
                          >
                            <MailCheck size={10} />
                            Send Notes
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={11} className="p-10 text-center text-slate-400 font-medium">
                    <Info className="mx-auto mb-1 text-slate-300" size={20} />
                    There are no approved orders awaiting print-shop action in the queue.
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

