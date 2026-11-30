
import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  getReactNativePersistence
} from "firebase/auth";
import AsyncStorage from
  "@react-native-async-storage/async-storage";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCTo8Vqh1ma29uTl8KPwUKCrZIqpvS7f0k",
  authDomain: "visioncell-b4025.firebaseapp.com",
  projectId: "visioncell-b4025",
  storageBucket: "visioncell-b4025.firebasestorage.app",
  messagingSenderId: "684790600528",
  appId: "1:684790600528:web:29572a6fb78a1349265255"
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

export const db = getFirestore(app);
