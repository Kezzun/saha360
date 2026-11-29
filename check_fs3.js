import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc } from "firebase/firestore";

const firebaseConfig = {
  projectId: "crested-vine-wt3g1",
  appId: "1:933894824080:web:f852c97d9279053f4cb815",
  apiKey: "AIzaSyCuu6wqc63Ywo9EurcOwOtoPnbBcTb80Xg",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "ai-studio-iemrihakeditakip-6e2306d7-6351-4708-9de5-9a21da1e4ec7");

async function check() {
  const d = await getDoc(doc(db, "app_state/poz_icmal_data"));
  const data = d.data().data;
  console.log(JSON.stringify(data[0], null, 2));
  process.exit(0);
}
check().catch((e) => { console.error(e); process.exit(1); });
