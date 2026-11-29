const fs = require('fs');
let code = fs.readFileSync('src/components/WorkOrdersTable.tsx', 'utf8');

const startIdx = code.indexOf('{/* Onaylayan */}');
const endIdx = code.indexOf('          </table>');

const goodCode = `                      {/* Onaylayan */}
                      <td className="p-2.5 text-[11px] whitespace-nowrap">
                        {item.onaylayan && item.onaylayan.trim() ? (
                          <span className="text-slate-800 font-semibold">{item.onaylayan}</span>
                        ) : (
                          <span className="px-2 py-0.5 bg-rose-100 text-rose-800 border border-rose-300 rounded font-bold text-[10px] inline-flex items-center gap-1 shadow-2xs" title="Onaylayan Yetkili Girilmemiş">
                            <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                            <span>ONAYLAYAN BOŞ</span>
                          </span>
                        )}
                      </td>

                      {/* Durum & Eylemler / Metre */}
                      {isBrifingMode ? (
                        <td className="p-2.5 text-center font-bold text-teal-700 whitespace-nowrap last:rounded-r-xl">
                          {extractMetersFromText(\`\${item.cagriTuru || ''} \${item.faaliyetAciklamasi || ''}\`) > 0 
                            ? \`\${extractMetersFromText(\`\${item.cagriTuru || ''} \${item.faaliyetAciklamasi || ''}\`)} m\` 
                            : '-'}
                        </td>
                      ) : (
                        <td className="p-2.5 text-center whitespace-nowrap last:rounded-r-xl">
                          <div className="flex items-center justify-center gap-2">
                            
                            {/* Clean Status Badge */}
                            {item.isIptal ? (
                              <span className="px-2.5 py-1 bg-rose-600 text-white rounded-lg font-bold text-xs shadow-2xs">
                                İPTAL
                              </span>
                            ) : item.isMukerrer ? (
                              <span className="px-2.5 py-1 bg-amber-400 text-slate-950 rounded-lg font-extrabold text-xs shadow-2xs">
                                MÜKERRER
                              </span>
                            ) : isConflictUnresolved ? (
                              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-900 border border-emerald-300 rounded-lg font-bold text-xs inline-flex items-center gap-1.5" title="Çakışma tespiti mevcut ancak tiklenmediği için GEÇERLİ kabul edilmektedir">
                                <span>GEÇERLİ</span>
                                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 animate-pulse" title="Çakışma Adayı" />
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg font-semibold text-xs">
                                GEÇERLİ
                              </span>
                            )}

                            {/* Action Toggle for İptal (Kırmızı) only - Mükerrer yap is removed from here */}
                            {!isViewer && (
                              <div className="flex items-center gap-1">
                                {/* İptal Toggle Button */}
                                <button
                                  onClick={() => onToggleIptal(item.id)}
                                  className={\`px-2 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 \${
                                    item.isIptal
                                      ? 'bg-rose-200 text-rose-900 border border-rose-400 shadow-2xs'
                                      : 'bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-800 border border-slate-200 hover:border-rose-300'
                                  }\`}
                                  title={item.isIptal ? 'İptal Durumunu Kaldır' : 'İptal Olarak İşaretle (Kırmızı)'}
                                >
                                  <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                  <span>{item.isIptal ? 'İptal' : 'İptal Et'}</span>
                                </button>
                              </div>
                            )}

                            {/* Edit & Delete Action Buttons (Hidden for viewers) */}
                            {!isViewer && (
                              <div className="flex items-center gap-1 ml-1 pl-2 border-l border-slate-200">
                                <button
                                  onClick={() => onEditRecord(item)}
                                  className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                  title="Düzenle"
                                  aria-label="Düzenle"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>

                                <button
                                  onClick={() => onDeleteRecord(item.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                  title="Sil"
                                  aria-label="Sil"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
`;

code = code.substring(0, startIdx) + goodCode + code.substring(endIdx);
fs.writeFileSync('src/components/WorkOrdersTable.tsx', code);
