export type OrderStatus = 'pending_approval' | 'approved' | 'sent' | 'received' | 'rejected';

export interface SyllabusItem {
  id: string;
  grade: string; // Y1, Y2, Y3, Y4, Y5, Y6, Y7, Y8, Y9, or 'IGCSE'
  subject: string; // English, Science, Maths, Biology, Physics, Chemistry, Add Math, Economics, Business, Accounting
  topicCode: string; // e.g. "1.15", "6.1"
  topicName: string; // e.g. "Present Simple Tense (1)"
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  active?: boolean;
}

export interface NoteOrder {
  id: string;
  w: string; // e.g. MJ, MW
  teacher: string;
  year: string; // Y1 - Y10, IGCSE
  subject: string;
  note: string; // Topic details / content
  dateOfOrder: string;
  dateOfClass: string;
  teacherEmail: string;
  status: OrderStatus;
  hqSent: boolean;
  teacherReceived: boolean;
  printed: boolean;
  sets: number;
  remark: string;
  createdAt: string;
  sendSoftcopy?: boolean;
}

export interface SimulatedEmail {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  timestamp: string;
  read: boolean;
}
