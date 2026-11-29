import { initializeApp } from "firebase/app";
import { getFirestore, setLogLevel as setFirestoreLogLevel } from "firebase/firestore";
import { setLogLevel } from "firebase/app";

setLogLevel("silent");
setFirestoreLogLevel("silent");

const firebaseConfig = {
  projectId: "crested-vine-wt3g1",
  appId: "1:933894824080:web:f852c97d9279053f4cb815",
  apiKey: "AIzaSyCuu6wqc63Ywo9EurcOwOtoPnbBcTb80Xg",
  authDomain: "crested-vine-wt3g1.firebaseapp.com",
  storageBucket: "crested-vine-wt3g1.firebasestorage.app",
  messagingSenderId: "933894824080",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, "ai-studio-iemrihakeditakip-6e2306d7-6351-4708-9de5-9a21da1e4ec7");
