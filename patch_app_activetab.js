import fs from 'fs';
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  /const \[activeTab, setActiveTab\] = useState<ActiveTab>\('subeIlerleme'\);/,
  `const [activeTab, setActiveTab] = useState<ActiveTab>('subeIlerleme');

  useEffect(() => {
    if (user && user.defaultPage) {
      setActiveTab(user.defaultPage as ActiveTab);
    }
  }, [user?.id, user?.defaultPage]);`
);

fs.writeFileSync('src/App.tsx', code);
