import fs from 'fs';
let code = fs.readFileSync('src/components/UserManagement.tsx', 'utf8');

code = code.replace(
  /allowedPages: formData\.allowedPages && formData\.allowedPages\.length > 0 \? formData\.allowedPages : \['main'\]\n\s*\};/,
  `allowedPages: formData.allowedPages && formData.allowedPages.length > 0 ? formData.allowedPages : ['main'],
        defaultPage: formData.defaultPage || 'main',
        canSeeUserManagement: !!formData.canSeeUserManagement,
        canSeeBrifing: !!formData.canSeeBrifing
      };`
);

fs.writeFileSync('src/components/UserManagement.tsx', code);
