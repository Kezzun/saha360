import fs from 'fs';
let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex = /\/\/ Delete all work orders belonging to a specific Hakedis No[\s\S]*?  \};\n\n  if \(\!user\) \{/m;

const replacement = `// Delete all work orders belonging to a specific Hakedis No
  const handleDeleteHakedis = (hakedisNo: string) => {
    if (user?.role === 'viewer') return;
    const targetStr = String(hakedisNo ?? '').trim();
    if (!targetStr) return;

    const targetNum = Number(targetStr);
    const targetDigits = targetStr.replace(/\\D+/g, '');

    setWorkOrders((prev) => {
      return prev.filter((wo) => {
        if (wo.hakedisNo === undefined || wo.hakedisNo === null) return true;
        const itemStr = String(wo.hakedisNo).trim();
        if (itemStr === targetStr) return false;

        const itemNum = Number(itemStr);
        if (!isNaN(targetNum) && !isNaN(itemNum) && targetNum === itemNum) return false;

        const itemDigits = itemStr.replace(/\\D+/g, '');
        if (targetDigits && itemDigits && targetDigits === itemDigits) return false;

        return true;
      });
    });

    // Auto-publish to Firestore so change persists to all users
    setTimeout(() => {
      publishAllToFirestore().catch((err) =>
        console.error('Auto publish error after deleting hakedis:', err)
      );
    }, 100);
  };

  const handleDeleteHakedisBrifing = (hakedisNo: string) => {
    if (user?.role === 'viewer') return;
    const targetStr = String(hakedisNo ?? '').trim();
    if (!targetStr) return;

    const targetNum = Number(targetStr);
    const targetDigits = targetStr.replace(/\\D+/g, '');

    setBrifingWorkOrders((prev) => {
      return prev.filter((wo) => {
        if (wo.hakedisNo === undefined || wo.hakedisNo === null) return true;
        const itemStr = String(wo.hakedisNo).trim();
        if (itemStr === targetStr) return false;

        const itemNum = Number(itemStr);
        if (!isNaN(targetNum) && !isNaN(itemNum) && targetNum === itemNum) return false;

        const itemDigits = itemStr.replace(/\\D+/g, '');
        if (targetDigits && itemDigits && targetDigits === itemDigits) return false;

        return true;
      });
    });

    // Auto-publish to Firestore so change persists to all users
    setTimeout(() => {
      publishAllToFirestore().catch((err) =>
        console.error('Auto publish error after deleting hakedis:', err)
      );
    }, 100);
  };

  if (!user) {`;

code = code.replace(regex, replacement);
fs.writeFileSync('src/App.tsx', code);
