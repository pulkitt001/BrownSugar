// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAiXV2Nr1NDmGgdyy8VwcMHistF3uRoFDs",
  authDomain: "brownsugar-d3f67.firebaseapp.com",
  projectId: "brownsugar-d3f67",
  storageBucket: "brownsugar-d3f67.firebasestorage.app",
  messagingSenderId: "769742348031",
  appId: "1:769742348031:web:f58cfa354122f57d6af6ca",
  measurementId: "G-E0YHL68J4L"
};

// Initialize Firebase
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// 🛑 THE CRITICAL PART: This must have the 'export' keyword
export const auth = getAuth(app);

