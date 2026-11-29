import fs from 'fs';
let code = fs.readFileSync('src/components/Header.tsx', 'utf8');

code = code.replace(
  /\{user\?\.role === 'master' && \(\n\s*<button\n\s*onClick=\{\(\) => setActiveTab\('users'\)\}/,
  `{(user?.role === 'master' || user?.canSeeUserManagement) && (
              <button
                onClick={() => setActiveTab('users')}`
);

// Second button (Brifing Button - the modal one with Sparkles)
// We'll just replace the comment and the button definition.
code = code.replace(
  /\{\/\* Brifing Button \*\/\}\n\s*<button\n\s*onClick=\{\(\) => \{\n\s*if \(onOpenBrifingModal\)/,
  `{/* Brifing Button */}
            {(user?.role === 'master' || user?.canSeeBrifing) && (
              <button
                onClick={() => {
                  if (onOpenBrifingModal)`
);

// We must also close that block. Let's find the closing of Brifing Button
code = code.replace(
  /<span>Brifing Verileri<\/span>\n\s*<\/button>\n\s*\{\/\* Publish Data Button & Draft Controls \*\/\}/,
  `<span>Brifing Verileri</span>
              </button>
            )}
            {/* Publish Data Button & Draft Controls */}`
);

fs.writeFileSync('src/components/Header.tsx', code);
