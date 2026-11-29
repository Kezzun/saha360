import fs from 'fs';
let code = fs.readFileSync('src/main.tsx', 'utf8');

const interceptor = `
// Intercept console.error to prevent annoying bottom-right UI overlays for non-critical or internal errors
const originalError = console.error;
console.error = (...args) => {
  const msg = args.join(' ');
  // Suppress Firebase internal connection/permission noise and meter parse errors
  if (
    msg.includes('@firebase/firestore') || 
    msg.includes('FirebaseError') || 
    msg.includes('PERMISSION_DENIED') || 
    msg.includes('Meter parse error') ||
    msg.includes('resource-exhausted')
  ) {
    console.warn('Suppressed Error:', ...args);
    return;
  }
  originalError(...args);
};

`;

code = code.replace("import './index.css';", "import './index.css';\n" + interceptor);

fs.writeFileSync('src/main.tsx', code);
