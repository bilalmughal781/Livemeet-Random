
// @ts-ignore
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDfbVBUgjYNOQeyjSnwz0GHhWhGGFuCNYw",
  authDomain: "video-calling-f7c57.firebaseapp.com",
  databaseURL: "https://video-calling-f7c57-default-rtdb.firebaseio.com",
  projectId: "video-calling-f7c57",
  storageBucket: "video-calling-f7c57.firebasestorage.app",
  messagingSenderId: "1085179562512",
  appId: "1:1085179562512:web:af568189198599ba7ed895"
};

// Initialize Firebase
// Check if an app is already initialized to prevent errors in hot-reload environments
// @ts-ignore
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize and export Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
