const fs = require('fs');
let code = fs.readFileSync('src/context/AuthContext.tsx', 'utf8');

code = code.replace(
  /import React, \{ createContext, useContext, useState, useEffect \} from 'react';/,
  `import React, { createContext, useContext, useState, useEffect } from 'react';\nimport { collection, onSnapshot, doc, setDoc, deleteDoc } from 'firebase/firestore';\nimport { db } from '../lib/firebase';`
);

fs.writeFileSync('src/context/AuthContext.tsx', code);
