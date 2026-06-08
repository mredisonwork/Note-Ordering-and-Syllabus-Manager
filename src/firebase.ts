import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';

// Check if Firebase configuration is valid and present
const hasFirebase = !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey !== "");

const app = hasFirebase ? initializeApp(firebaseConfig) : null;

export const auth = hasFirebase ? getAuth(app!) : null;
export const db = null; // Firestore DB has been migrated to the local server database

