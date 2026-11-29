import fs from 'fs';
let code = fs.readFileSync('src/components/Header.tsx', 'utf8');

// The first patch broke around line 151
// The original around 151 was:
//            <button 
//              onClick={() => setPublishSuccessMsg(null)}
//              className="text-emerald-700 hover:text-emerald-950 text-xs underline font-bold"
//            >
//              Kapat
//            </button>
//          </div>
//        )}

code = code.replace(
  /Kapat\n\s*<\/button>\n\s*\)\}\n\s*<\/div>/,
  `Kapat
            </button>
          </div>
        )}`
);

// The second part, the button area
// We want to make sure the publish button is wrapped correctly

code = code.replace(
  /\{user\?\.role !== 'viewer' && \(\n\s*<button\n\s*onClick=\{handlePublish\}/,
  `{user?.role !== 'viewer' && (
                <button
                  onClick={handlePublish}`
);

// We need to ensure the end of the block is correctly closed.
code = code.replace(
  /Taslak Var\n\s*<\/span>\n\s*\)\}\n\s*<\/button>\n\s*\}\n\s*<\/div>\n\s*\)\}/,
  `Taslak Var
                    </span>
                  )}
                </button>
                )}
              </div>
            )}`
);

fs.writeFileSync('src/components/Header.tsx', code);
