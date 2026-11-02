import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Replace these with the keys from the Firebase tab you left open in Step 3
const firebaseConfig = {
  apiKey: "AIzaSyAn74w9tymPXo63VBV1sRWF0aJMTak86Ss",
  authDomain: "valleyflow-8623e.firebaseapp.com",
  projectId: "valleyflow-8623e",
  storageBucket: "valleyflow-8623e.appspot.com",
  messagingSenderId: "243157023084",
  appId: "1:243157023084:web:7fea3e8290c8b88e2f5b49"
};

// Initialize Firebase only once to prevent Next.js hot-reload errors
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

export { db };