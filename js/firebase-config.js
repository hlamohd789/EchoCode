// 🔥 هذا الملف تحتاج تغير فيه فقط إعدادات Firebase

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
  getAuth, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { 
  getFirestore,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️
// 🔧 هنا حط إعدادات Firebase الخاصة بك
// اذهب لـ console.firebase.google.com → مشروعك → Project settings
// انسخ إعدادات web app
// ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️ ⚠️

const firebaseConfig = {
  apiKey: "AIzaSyAQH7BbEk5kGnPPReuvedw5ADxS9NjPcX0",
  authDomain: "echocode-cc989.firebaseapp.com",
  projectId: "echocode-cc989",
  storageBucket: "echocode-cc989.firebasestorage.app",
  messagingSenderId: "183402292378",
  appId: "1:183402292378:web:47c6ed8e95272e6993eb23",
  measurementId: "G-75KDY5GQER"
};

// تهيئة Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// تصدير لكل الملفات
export { 
  auth, 
  db, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where 
};