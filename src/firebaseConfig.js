import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyAIAYNKYLYyhWM00tc0GdR8kcLy20n3qms",
  authDomain: "notevault-2d72c.firebaseapp.com",
  projectId: "notevault-2d72c",
  storageBucket: "notevault-2d72c.firebasestorage.app",
  messagingSenderId: "483356837586",
  appId: "1:483356837586:web:9131b74f10d21f43ff0f0b"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);