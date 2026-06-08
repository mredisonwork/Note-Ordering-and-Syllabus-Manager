import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import fs from "fs";
import nodemailer from "nodemailer";
import { createServer as createViteServer } from "vite";
import { initialSyllabus, initialOrders, initialTeachers } from "./src/initialData";
import { SyllabusItem, NoteOrder, SimulatedEmail, Teacher } from "./src/types";
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, deleteDoc, getDocs, collection } from "firebase/firestore";

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Robust path resolution for data files (resilient to process working directory and folder bundle layout)
  let DATA_FILE = process.env.DATABASE_PATH || path.join(process.cwd(), "data.json");
  if (!process.env.DATABASE_PATH && !fs.existsSync(DATA_FILE)) {
    const parentPath = path.join(__dirname, "..", "data.json");
    const currentPath = path.join(__dirname, "data.json");
    if (fs.existsSync(parentPath)) {
      DATA_FILE = parentPath;
    } else if (fs.existsSync(currentPath)) {
      DATA_FILE = currentPath;
    }
  }

  app.use(express.json());

  // Firebase initialization with safety checks - Only connect if USE_FIREBASE_DB is true
  let db: any = null;
  const useFirebaseDb = process.env.USE_FIREBASE_DB === "true";

  if (useFirebaseDb) {
    let firebaseConfigPath = path.join(process.cwd(), "firebase-applet-config.json");
    if (!fs.existsSync(firebaseConfigPath)) {
      const parentPath = path.join(__dirname, "..", "firebase-applet-config.json");
      const currentPath = path.join(__dirname, "firebase-applet-config.json");
      if (fs.existsSync(parentPath)) {
        firebaseConfigPath = parentPath;
      } else if (fs.existsSync(currentPath)) {
        firebaseConfigPath = currentPath;
      }
    }

    if (fs.existsSync(firebaseConfigPath)) {
      try {
        const config = JSON.parse(fs.readFileSync(firebaseConfigPath, "utf-8"));
        const fbApp = initializeApp(config);
        db = getFirestore(fbApp, config.firestoreDatabaseId);
        console.log(`[Firebase] Connected to Firestore database ID: ${config.firestoreDatabaseId}`);
      } catch (fbErr) {
        console.error("[Firebase] Initialization failed:", fbErr);
      }
    } else {
      console.log("[Firebase] Configuration file firebase-applet-config.json not found.");
    }
  } else {
    console.log(`[Database] Running in Domain-Local Mode. Database file: ${DATA_FILE}`);
  }

  // Database initialization
  let syllabus: SyllabusItem[] = [];
  let orders: NoteOrder[] = [];
  let emails: SimulatedEmail[] = [];
  let teachers: Teacher[] = [];

  function saveData() {
    try {
      const tempFile = DATA_FILE + ".tmp";
      fs.writeFileSync(tempFile, JSON.stringify({ syllabus, orders, emails, teachers }, null, 2), "utf-8");
      fs.renameSync(tempFile, DATA_FILE);
    } catch (err) {
      console.error("Error saving data:", err);
    }
  }

  async function loadData() {
    try {
      // 1. Initial fallbacks / local data fetch
      if (fs.existsSync(DATA_FILE)) {
        const fileContent = fs.readFileSync(DATA_FILE, "utf-8");
        const data = JSON.parse(fileContent);
        syllabus = data.syllabus || [];
        orders = data.orders || [];
        emails = data.emails || [];
        teachers = data.teachers || [...initialTeachers];
        console.log(`Loaded backup data from ${DATA_FILE}`);
      } else {
        syllabus = [...initialSyllabus];
        orders = [...initialOrders];
        teachers = [...initialTeachers];
        emails = [
          {
            id: 'mail-init',
            from: 'system@schoolnotes.org',
            to: 'hq-staff@schoolnotes.org',
            subject: 'System Initialized',
            body: 'Welcome to the Note Ordering and Syllabus Manager. Automated email simulator is active.',
            timestamp: new Date().toISOString(),
            read: false
          }
        ];
        saveData();
        console.log("Initialized data with default records");
      }

      // 2. Try fetching from Firestore with granular per-collection safeguards
      if (db) {
        console.log("[Firestore Sync] Starting startup database synchronization...");

        // A. Sync syllabus items
        try {
          const sylSnap = await getDocs(collection(db, "syllabus"));
          if (!sylSnap.empty) {
            const fbSyllabus: SyllabusItem[] = [];
            sylSnap.forEach(docSnap => {
              fbSyllabus.push(docSnap.data() as SyllabusItem);
            });
            syllabus = fbSyllabus;
            console.log(`[Firestore Sync] Successfully loaded ${syllabus.length} syllabus items from DB`);
          } else {
            console.log("[Firestore Sync] Seeding empty database with default syllabus entries...");
            for (const s of syllabus) {
              try {
                await setDoc(doc(db, "syllabus", s.id), s);
              } catch (seedErr: any) {
                console.warn(`[Firestore Sync] Failed to seed syllabus item ${s.id} (this is normal if database write permissions exclude signed-out server startup writes):`, seedErr?.message || seedErr);
              }
            }
          }
        } catch (sylErr: any) {
          console.error("[Firestore Sync] Error parsing/fetching /syllabus collection from DB:", sylErr?.message || sylErr);
        }

        // B. Sync teachers
        try {
          const teachSnap = await getDocs(collection(db, "teachers"));
          if (!teachSnap.empty) {
            const fbTeachers: Teacher[] = [];
            teachSnap.forEach(docSnap => {
              fbTeachers.push(docSnap.data() as Teacher);
            });
            teachers = fbTeachers;
            console.log(`[Firestore Sync] Successfully loaded ${teachers.length} teachers from DB`);
          } else {
            console.log("[Firestore Sync] Seeding empty database with default teachers entries...");
            for (const t of teachers) {
              try {
                await setDoc(doc(db, "teachers", t.id), t);
              } catch (seedErr: any) {
                console.warn(`[Firestore Sync] Failed to seed teacher ${t.id} (write access constraint):`, seedErr?.message || seedErr);
              }
            }
          }
        } catch (teachErr: any) {
          console.error("[Firestore Sync] Error parsing/fetching /teachers collection from DB:", teachErr?.message || teachErr);
        }

        // C. Sync orders
        try {
          const orderSnap = await getDocs(collection(db, "orders"));
          if (!orderSnap.empty) {
            const fbOrders: NoteOrder[] = [];
            orderSnap.forEach(docSnap => {
              fbOrders.push(docSnap.data() as NoteOrder);
            });
            orders = fbOrders.sort((a, b) => new Date(b.createdAt || b.dateOfOrder).getTime() - new Date(a.createdAt || a.dateOfOrder).getTime());
            console.log(`[Firestore Sync] Successfully loaded ${orders.length} orders from DB`);
          } else {
            console.log("[Firestore Sync] No historical order entries in DB.");
            for (const o of orders) {
              try {
                await setDoc(doc(db, "orders", o.id), o);
              } catch (seedErr: any) {
                console.warn(`[Firestore Sync] Failed to seed default order ${o.id}:`, seedErr?.message || seedErr);
              }
            }
          }
        } catch (orderErr: any) {
          console.error("[Firestore Sync] Error parsing/fetching /orders collection from DB:", orderErr?.message || orderErr);
        }

        // D. Sync emails
        try {
          const emailSnap = await getDocs(collection(db, "emails"));
          if (!emailSnap.empty) {
            const fbEmails: SimulatedEmail[] = [];
            emailSnap.forEach(docSnap => {
              fbEmails.push(docSnap.data() as SimulatedEmail);
            });
            emails = fbEmails.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
            console.log(`[Firestore Sync] Successfully loaded ${emails.length} emails from DB`);
          } else {
            console.log("[Firestore Sync] No email notification logs in DB.");
            for (const e of emails) {
              try {
                await setDoc(doc(db, "emails", e.id), e);
              } catch (seedErr: any) {
                console.warn(`[Firestore Sync] Failed to seed default email ${e.id}:`, seedErr?.message || seedErr);
              }
            }
          }
        } catch (emailErr: any) {
          console.error("[Firestore Sync] Error parsing/fetching /emails collection from DB:", emailErr?.message || emailErr);
        }

        // Refresh backup local file with resolved synced dataset
        saveData();
      }
    } catch (err) {
      console.error("Error loading data, resetting to defaults:", err);
      syllabus = [...initialSyllabus];
      orders = [...initialOrders];
      teachers = [...initialTeachers];
      emails = [];
    }
  }

  await loadData();

  // Setup Nodemailer SMTP Transporter
  let transporter: any = null;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  if (smtpUser && smtpPass) {
    try {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT) || 587,
        secure: (Number(process.env.SMTP_PORT) === 465),
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      console.log(`[SMTP Mailer] Initialized transporter successfully for ${smtpUser}`);
    } catch (err) {
      console.error("[SMTP Mailer] Failed to initialize nodemailer transporter:", err);
    }
  } else {
    console.log("[SMTP Mailer] No SMTP credentials found (SMTP_USER and SMTP_PASS). Operating in simulation mode.");
  }

  // Helper to send simulated emails
  function triggerSimulatedEmail(from: string, to: string, subject: string, body: string) {
    const newMail: SimulatedEmail = {
      id: `mail-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      from,
      to,
      subject,
      body,
      timestamp: new Date().toISOString(),
      read: false
    };
    emails.unshift(newMail);
    saveData();

    if (db) {
      setDoc(doc(db, "emails", newMail.id), newMail).catch(err => console.error("[Firestore] Sync error (emails):", err));
    }

    console.log(`[Simulated Email Triggered] From: ${from} | To: ${to} | Subject: ${subject}`);

    // If actual email credentials are provided, send in background
    if (transporter) {
      let displayName = "Vbest NOS Hub";
      if (from && from.includes("@")) {
        displayName = `${from.split("@")[0]} via Vbest NOS`;
      }
      transporter.sendMail({
        from: `"${displayName}" <${smtpUser}>`,
        replyTo: from,
        to: to,
        subject: subject,
        text: body,
      }).then(() => {
        console.log(`[SMTP Mailer] Real email successfully sent to ${to}`);
      }).catch((err: any) => {
        console.error(`[SMTP Mailer] Failed to send real email to ${to}:`, err);
      });
    }

    return newMail;
  }

  // --- API ROUTE ENDPOINTS ---

  // Get current system configuration & counts
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", port: PORT, databaseMode: db ? "firebase" : "local-server" });
  });

  // Check SMTP Mailer configuration status
  app.get("/api/mailer-status", (req, res) => {
    res.json({
      configured: !!transporter,
      smtpUser: smtpUser || null,
      smtpHost: process.env.SMTP_HOST || "smtp.gmail.com",
      smtpPort: Number(process.env.SMTP_PORT) || 587
    });
  });

  // Syllabus endpoints
  app.get("/api/syllabus", (req, res) => {
    res.json(syllabus);
  });

  app.post("/api/syllabus", (req, res) => {
    const item: SyllabusItem = req.body;
    if (!item.grade || !item.subject || !item.topicName) {
      res.status(400).json({ error: "Missing required fields: grade, subject, topicName" });
      return;
    }
    const id = item.id || `syl-${Date.now()}`;
    const idx = syllabus.findIndex(s => s.id === id);
    const newItem: SyllabusItem = { ...item, id };
    if (idx > -1) {
      syllabus[idx] = newItem;
    } else {
      syllabus.push(newItem);
    }
    saveData();
    if (db) {
      setDoc(doc(db, "syllabus", id), newItem).catch(err => console.error("[Firestore] Sync error (syllabus save):", err));
    }
    res.json(newItem);
  });

  app.delete("/api/syllabus/:id", (req, res) => {
    const { id } = req.params;
    syllabus = syllabus.filter(s => s.id !== id);
    saveData();
    if (db) {
      deleteDoc(doc(db, "syllabus", id)).catch(err => console.error("[Firestore] Sync error (syllabus delete):", err));
    }
    res.json({ success: true, id });
  });

  // Orders endpoints
  app.get("/api/orders", (req, res) => {
    res.json(orders);
  });

  app.post("/api/orders", (req, res) => {
    const rawOrder = req.body;
    if (!rawOrder.teacher || !rawOrder.year || !rawOrder.subject || !rawOrder.note || !rawOrder.teacherEmail) {
      res.status(400).json({ error: "Missing required fields to submit order" });
      return;
    }

    // Support Modifying Order if order ID is provided
    if (rawOrder.id) {
      const orderIdx = orders.findIndex(o => o.id === rawOrder.id);
      if (orderIdx > -1) {
        const order = orders[orderIdx];
        if (order.status !== 'pending_approval') {
          res.status(400).json({ error: "Only pending requests can be modified." });
          return;
        }

        order.w = rawOrder.w || order.w;
        order.year = rawOrder.year || order.year;
        order.subject = rawOrder.subject || order.subject;
        order.note = rawOrder.note || order.note;
        order.dateOfClass = rawOrder.dateOfClass || order.dateOfClass;
        order.sets = Number(rawOrder.sets) || order.sets;
        order.remark = rawOrder.remark !== undefined ? rawOrder.remark : order.remark;
        order.sendSoftcopy = rawOrder.sendSoftcopy !== undefined ? !!rawOrder.sendSoftcopy : order.sendSoftcopy;

        saveData();
        if (db) {
          setDoc(doc(db, "orders", order.id), order).catch(err => console.error("[Firestore] Sync error (orders update):", err));
        }

        const userEmail = (req.headers['x-user-email'] as string) || "vbest.menjalara@gmail.com";
        triggerSimulatedEmail(
          userEmail,
          order.teacherEmail,
          `📝 [Vbest NOS] Note Order Modified: ${order.year} ${order.subject}`,
          `Dear ${order.teacher},\n\nYou have successfully modified your lesson notes request on our Note Ordering System (NOS).\n\nUpdated Outlines:\n- Target Level: ${order.year}\n- Course Level: ${order.subject}\n- Note Material: "${order.note}"\n- Scheduled Class Date: ${order.dateOfClass}\n- Branch: ${order.w}\n- Sets Required: ${order.sets}\n\n[STATUS: PENDING APPROVAL]\nOur branch administration is verifying this updated request.\n\nWarm regards,\nVbest KL North Administration\nNote Ordering System (NOS) Hub`
        );

        res.json(order);
        return;
      }
    }

    const newOrder: NoteOrder = {
      id: `ord-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      w: rawOrder.w || "MJ",
      teacher: rawOrder.teacher,
      year: rawOrder.year,
      subject: rawOrder.subject,
      note: rawOrder.note,
      dateOfOrder: rawOrder.dateOfOrder || new Date().toISOString().split("T")[0],
      dateOfClass: rawOrder.dateOfClass || new Date().toISOString().split("T")[0],
      teacherEmail: rawOrder.teacherEmail,
      status: "pending_approval",
      hqSent: false,
      teacherReceived: false,
      printed: false,
      sets: Number(rawOrder.sets) || 1,
      remark: rawOrder.remark || "",
      sendSoftcopy: rawOrder.sendSoftcopy !== undefined ? !!rawOrder.sendSoftcopy : true,
      createdAt: new Date().toISOString()
    };

    orders.unshift(newOrder);
    saveData();
    if (db) {
      setDoc(doc(db, "orders", newOrder.id), newOrder).catch(err => console.error("[Firestore] Sync error (orders create):", err));
    }

    // Send on behalf of logged-in user or specified agent
    const userEmail = (req.headers['x-user-email'] as string) || "vbest.menjalara@gmail.com";

    // Trigger instant copy confirmation email
    if (newOrder.sendSoftcopy) {
      triggerSimulatedEmail(
        userEmail,
        newOrder.teacherEmail,
        `📨 [Vbest NOS] Note Order Enqueued: ${newOrder.year} ${newOrder.subject}`,
        `Dear ${newOrder.teacher},\n\nYou have successfully enqueued a lesson notes request on our Note Ordering System (NOS).\n\nRequested Lesson Outlines:\n- Target Level: ${newOrder.year}\n- Course Level: ${newOrder.subject}\n- Note Material: "${newOrder.note}"\n- Scheduled Class Date: ${newOrder.dateOfClass}\n- Branch: ${newOrder.w}\n\n[STATUS: PENDING APPROVAL]\nOur branch administration is verifying this request. Back-office HQ staff handles notes delivery once authorized.\n\nWarm regards,\nVbest KL North Administration\nNote Ordering System (NOS) Hub`
      );
    }

    res.json(newOrder);
  });

  // Approve Order (Management Team)
  app.post("/api/orders/:id/approve", (req, res) => {
    const { id } = req.params;
    const orderIdx = orders.findIndex(o => o.id === id);
    if (orderIdx === -1) {
      res.status(444).json({ error: "Order not found" });
      return;
    }

    const order = orders[orderIdx];
    order.status = "approved";
    saveData();
    if (db) {
      setDoc(doc(db, "orders", order.id), order).catch(err => console.error("[Firestore] Sync error (orders approve):", err));
    }

    const userEmail = (req.headers['x-user-email'] as string) || "vbest.menjalara@gmail.com";

    // Trigger Prompt Email to HQ Staff
    const hqEmailBody = `Hello HQ Operations Team,\n\nA note request has been APPROVED by Management!\n\nORDER DETAILS:\n- Teacher: ${order.teacher}\n- Subject/Class: ${order.year} ${order.subject}\n- Lesson Content: "${order.note}"\n- Target Class Date: ${order.dateOfClass}\n- Sets Required: ${order.sets}\n- Remark/Special instructions: ${order.remark || "None"}\n\nPlease proceed to print or manually email these notes to the teacher's respective email (${order.teacherEmail}) as scheduled. Once sent manually, update the dispatch status inside the internal portal.\n\nBest regards,\nVbest KL North Administration\nNote Ordering System (NOS) Hub`;
    
    triggerSimulatedEmail(
      userEmail,
      "hq-staff@schoolnotes.org",
      `🔔 ASSIGNMENT FOR DISPATCH: Approved note request for ${order.year} ${order.subject} (${order.teacher})`,
      hqEmailBody
    );

    // Prompt softcopy delivery notification if requested
    if (order.sendSoftcopy) {
      triggerSimulatedEmail(
        userEmail,
        order.teacherEmail,
        `✨ [Vbest NOS] Note Request Approved: ${order.year} ${order.subject}`,
        `Dear ${order.teacher},\n\nYour note order request for "${order.note}" in ${order.year} ${order.subject} has been authorized by Management!\n\nHQ is now fulfilling your order. Back-office HQ staff will manually send the digital files directly to your email, or arrange for physical print dropoff at your branch.\n\nDetails:\n- Verified Lesson: "${order.note}"\n- Subject Level: ${order.year} ${order.subject}\n\nWarm regards,\nVbest KL North Administration\nNote Ordering System (NOS) Hub`
      );
    }

    res.json(order);
  });

  // Reject Order (Management Team)
  app.post("/api/orders/:id/reject", (req, res) => {
    const { id } = req.params;
    const orderIdx = orders.findIndex(o => o.id === id);
    if (orderIdx === -1) {
      res.status(444).json({ error: "Order not found" });
      return;
    }

    const order = orders[orderIdx];
    order.status = "rejected";
    saveData();
    if (db) {
      setDoc(doc(db, "orders", order.id), order).catch(err => console.error("[Firestore] Sync error (orders reject):", err));
    }

    const userEmail = (req.headers['x-user-email'] as string) || "vbest.menjalara@gmail.com";

    // Trigger update email to teacher
    const teacherEmailBody = `Dear ${order.teacher},\n\nWe would like to inform you that your note order request for ${order.year} ${order.subject} ("${order.note}") was not approved by Management at this time.\n\nIf this was unexpected, or if you require an updated material layout, please submit a refined request with adjusted class specifications or get in touch with the Branch head.\n\nWarm regards,\nVbest KL North Administration\nNote Ordering System (NOS)`;

    triggerSimulatedEmail(
      userEmail,
      order.teacherEmail,
      `⚠️ [Vbest NOS] Attention: Note Order Revision Required - ${order.year} ${order.subject}`,
      teacherEmailBody
    );

    res.json(order);
  });

  // Dispatch / HQ Send (HQ staff marks columns and sends)
  app.post("/api/orders/:id/hq-dispatch", (req, res) => {
    const { id } = req.params;
    const hqUpdates = req.body; // hqSent: boolean, printed: boolean, sets: number, remark: string
    const orderIdx = orders.findIndex(o => o.id === id);
    if (orderIdx === -1) {
      res.status(444).json({ error: "Order not found" });
      return;
    }

    const order = orders[orderIdx];
    order.hqSent = hqUpdates.hqSent !== undefined ? hqUpdates.hqSent : true;
    order.printed = hqUpdates.printed !== undefined ? hqUpdates.printed : true;
    order.sets = hqUpdates.sets !== undefined ? Number(hqUpdates.sets) : order.sets;
    order.remark = hqUpdates.remark !== undefined ? hqUpdates.remark : order.remark;
    order.status = "sent";
    
    saveData();
    if (db) {
      setDoc(doc(db, "orders", order.id), order).catch(err => console.error("[Firestore] Sync error (orders dispatch):", err));
    }

    const userEmail = (req.headers['x-user-email'] as string) || "vbest.menjalara@gmail.com";

    // Trigger update email to the teacher confirming manual dispatch
    const teacherEmailBodyText = `Dear ${order.teacher},\n\nWe are pleased to inform you that your note order request has been authorized and successfully sent by HQ.\n\nOrder Status Details:\n- Lesson Specification: "${order.note}"\n- Course Level: ${order.year} ${order.subject}\n- Targeted Branch: ${order.w}\n- Delivery Date: ${order.dateOfOrder}\n\nThank you for ensuring lesson materials are fully coordinated for educational excellence.\n\nWarm regards,\nVbest KL North Administration\nNote Ordering System (NOS) Hub`;

    triggerSimulatedEmail(
      userEmail,
      order.teacherEmail,
      `📚 [Vbest NOS] Note Request Sent: ${order.year} ${order.subject} is completed`,
      teacherEmailBodyText
    );

    res.json(order);
  });

  // Teacher Receive (mark teacherReceived)
  app.post("/api/orders/:id/teacher-receive", (req, res) => {
    const { id } = req.params;
    const orderIdx = orders.findIndex(o => o.id === id);
    if (orderIdx === -1) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    const order = orders[orderIdx];
    order.teacherReceived = true;
    order.status = "received";
    saveData();
    if (db) {
      setDoc(doc(db, "orders", order.id), order).catch(err => console.error("[Firestore] Sync error (orders receive):", err));
    }

    res.json(order);
  });

  // Emails list
  app.get("/api/emails", (req, res) => {
    res.json(emails);
  });

  app.post("/api/emails/clear", (req, res) => {
    emails = [];
    saveData();
    if (db) {
      getDocs(collection(db, "emails")).then(snap => {
        snap.forEach(d => deleteDoc(doc(db, "emails", d.id)));
      }).catch(err => console.error("[Firestore] Sync error (emails clear):", err));
    }
    res.json({ success: true });
  });

  // Teachers API
  app.get("/api/teachers", (req, res) => {
    res.json(teachers);
  });

  app.post("/api/teachers", (req, res) => {
    const rawTeacher = req.body;
    if (!rawTeacher.name || !rawTeacher.email) {
      res.status(400).json({ error: "Missing required fields: name, email" });
      return;
    }
    const id = rawTeacher.id || `t-${Date.now()}`;
    const idx = teachers.findIndex(t => t.id === id);
    const newTeacher: Teacher = { 
      id, 
      name: rawTeacher.name, 
      email: rawTeacher.email, 
      active: rawTeacher.active !== undefined ? !!rawTeacher.active : true 
    };
    if (idx > -1) {
      teachers[idx] = newTeacher;
    } else {
      teachers.push(newTeacher);
    }
    saveData();
    if (db) {
      setDoc(doc(db, "teachers", newTeacher.id), newTeacher).catch(err => console.error("[Firestore] Sync error (teachers save):", err));
    }
    res.json(newTeacher);
  });

  app.delete("/api/teachers/:id", (req, res) => {
    const { id } = req.params;
    teachers = teachers.filter(t => t.id !== id);
    saveData();
    if (db) {
      deleteDoc(doc(db, "teachers", id)).catch(err => console.error("[Firestore] Sync error (teachers delete):", err));
    }
    res.json({ success: true, id });
  });

  // Reset database completely
  app.post("/api/reset", async (req, res) => {
    syllabus = [...initialSyllabus];
    teachers = [...initialTeachers];
    orders = [];
    emails = [
      {
        id: 'mail-reset',
        from: 'system@schoolnotes.org',
        to: 'hq-staff@schoolnotes.org',
        subject: 'System Reset Successful',
        body: 'The database has been reset to empty logs and a fresh starting state based on the syllabus matrix.',
        timestamp: new Date().toISOString(),
        read: false
      }
    ];
    saveData();
    if (db) {
      try {
        const sylS = await getDocs(collection(db, "syllabus"));
        sylS.forEach(d => deleteDoc(doc(db, "syllabus", d.id)));
        for (const s of syllabus) await setDoc(doc(db, "syllabus", s.id), s);

        const teachS = await getDocs(collection(db, "teachers"));
        teachS.forEach(d => deleteDoc(doc(db, "teachers", d.id)));
        for (const t of teachers) await setDoc(doc(db, "teachers", t.id), t);

        const ordS = await getDocs(collection(db, "orders"));
        ordS.forEach(d => deleteDoc(doc(db, "orders", d.id)));

        const emS = await getDocs(collection(db, "emails"));
        emS.forEach(d => deleteDoc(doc(db, "emails", d.id)));
        for (const e of emails) await setDoc(doc(db, "emails", e.id), e);
      } catch (err) {
        console.error("Firestore reset error:", err);
      }
    }
    res.json({ success: true, syllabus, orders, emails, teachers });
  });

  // Vite or Production File Serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
