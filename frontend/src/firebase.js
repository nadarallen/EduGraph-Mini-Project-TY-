// frontend/src/firebase.js
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyB_qq-HnkN0ZIATjmIwdCbtxVFvHaKCwHs",
  authDomain: "graphedu-a1e70.firebaseapp.com",
  projectId: "graphedu-a1e70",
  storageBucket: "graphedu-a1e70.firebasestorage.app",
  messagingSenderId: "208721507400",
  appId: "1:208721507400:web:7285a06da342d37bb1947d",
  measurementId: "G-RKB55E7FQL",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
};
