import fs from 'fs';
let code = fs.readFileSync('src/components/BrifingModal.tsx', 'utf8');

const oldHooks = `  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [bilgilerPozList] = useFirestoreSync<any[]>('app_state/bilgiler_poz_list', []);
    const districtFilter = 'gaziosmanpasa';`;

const newHooks = `  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [bilgilerPozList] = useFirestoreSync<any[]>('app_state/bilgiler_poz_list', []);
  const [hakedisDates] = useFirestoreSync<Record<number, string>>('app_state/hakedis_dates', {});
  const [pozList] = useFirestoreSync<any[]>('app_state/poz_icmal_data', []);
  const districtFilter = 'gaziosmanpasa';`;

code = code.replace(oldHooks, newHooks);
fs.writeFileSync('src/components/BrifingModal.tsx', code);
