import fs from 'fs';
let code = fs.readFileSync('src/components/UserManagement.tsx', 'utf8');

code = code.replace(
  /allowedPages: formData\.allowedPages && formData\.allowedPages\.length > 0 \? formData\.allowedPages : \['main'\],\n\s*defaultPage: formData\.defaultPage \|\| 'main',\n\s*canSeeUserManagement: !!formData\.canSeeUserManagement,\n\s*canSeeBrifing: !!formData\.canSeeBrifing/,
  `allowedPages: formData.allowedPages && formData.allowedPages.length > 0 ? formData.allowedPages : ['main'],
        defaultPage: formData.defaultPage || 'main'`
);

code = code.replace(
  /allowedPages: \['main'\],\n\s*defaultPage: 'main',\n\s*canSeeUserManagement: false,\n\s*canSeeBrifing: false/,
  `allowedPages: ['main'],
      defaultPage: 'main'`
);

fs.writeFileSync('src/components/UserManagement.tsx', code);
