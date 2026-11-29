import { useState, useEffect, useRef, useCallback } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export const ALL_DOC_PATHS = [
  'app_state/workOrders',
  'app_state/checked_groups',
  'app_state/bilgiler_data',
  'app_state/bilgiler_poz_list',
  'app_state/poz_icmal_data',
  'app_state/gorevlendirme_data',
  'app_state/brifingWorkOrders',
  'app_state/hakedis_dates'
];

// Timeout wrapper to ensure setDoc promises never hang indefinitely (e.g. during quota issues or offline mode)
function withTimeout<T>(promise: Promise<T>, ms: number = 7000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Bulut veritabanı yanıt vermedi (Zaman aşımı). Bağlantınızı kontrol ediniz veya Firestore kotanızı gözden geçiriniz.'));
    }, ms);
    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

// Active publish callbacks registry
const activeSyncInstances = new Map<string, () => Promise<void>>();

// Global background listeners to ensure all 7 paths stay updated in localStorage even when unmounted
let globalListenersStarted = false;

// Sanitizer to enforce data consistency (e.g. 6. Hakediş = Ağustos, 7. Hakediş = Eylül)
export function sanitizeSyncData<T>(docPath: string, val: T): T {
  if (docPath === 'app_state/hakedis_dates' && val && typeof val === 'object') {
    const raw = { ...(val as any) };
    const d6 = raw[6] || raw['6'];
    const d7 = raw[7] || raw['7'];
    if (d6?.startsWith('Eylül') || d7?.startsWith('Ağustos') || !d6 || !d7) {
      raw[6] = 'Ağustos 2026';
      raw[7] = 'Eylül 2026';
      raw['6'] = 'Ağustos 2026';
      raw['7'] = 'Eylül 2026';
    }
    return raw as T;
  }
  return val;
}

function startGlobalFirestoreListeners() {
  if (globalListenersStarted) return;
  globalListenersStarted = true;

  ALL_DOC_PATHS.forEach((docPath) => {
    let globalUnsub = () => {};
    globalUnsub = onSnapshot(
      doc(db, docPath),
      (snapshot) => {
        if (snapshot.exists()) {
          const rawRemote = snapshot.data()?.data;
          if (rawRemote !== undefined && rawRemote !== null) {
            const remoteData = sanitizeSyncData(docPath, rawRemote);
            // When snapshot comes from Firestore server (not local pending write)
            if (!snapshot.metadata.hasPendingWrites) {
              const isDraft = localStorage.getItem(`fs_sync_has_draft_${docPath}`) === 'true';
              if (!isDraft) {
                try {
                  const currentSaved = localStorage.getItem(`fs_sync_${docPath}`);
                  const nextSaved = JSON.stringify(remoteData);
                  if (currentSaved !== nextSaved) {
                    localStorage.setItem(`fs_sync_${docPath}`, nextSaved);
                    localStorage.setItem(`fs_sync_has_draft_${docPath}`, 'false');
                    window.dispatchEvent(new Event('app_draft_changed'));
                  }
                } catch (e) {
                  console.warn('Error in global listener setting localStorage for', docPath, e);
                }
              }
            }
          }
        }
      },
      (error) => {
        if (error.code === 'resource-exhausted') {
          console.warn(`Firestore quota limit exceeded for ${docPath}. Stopping listener.`);
          globalUnsub();
        } else {
          console.warn('Global Firestore listener error for', docPath, error);
        }
      }
    );
  });
}

// Start listeners immediately on load
if (typeof window !== 'undefined') {
  startGlobalFirestoreListeners();
}

export function checkHasUnpublishedChanges(): boolean {
  for (const docPath of ALL_DOC_PATHS) {
    if (localStorage.getItem(`fs_sync_has_draft_${docPath}`) === 'true') {
      return true;
    }
  }
  return false;
}

export async function publishAllToFirestore(): Promise<{ success: boolean; count: number; error?: string }> {
  try {
    const promises = ALL_DOC_PATHS.map(async (docPath) => {
      const activePublish = activeSyncInstances.get(docPath);
      if (activePublish) {
        await activePublish();
        return docPath;
      } else {
        let local = localStorage.getItem(`fs_sync_${docPath}`);
        if (!local) {
          local = localStorage.getItem(docPath);
        }
        if (local) {
          const cleanData = JSON.parse(local);
          await withTimeout(setDoc(doc(db, docPath), { data: cleanData, updatedAt: new Date().toISOString() }), 7000);
          localStorage.setItem(`fs_sync_has_draft_${docPath}`, 'false');
          return docPath;
        }
      }
      return null;
    });

    const results = await Promise.allSettled(promises);
    let successCount = 0;
    let quotaOrErrorMsg = '';

    results.forEach((res) => {
      if (res.status === 'fulfilled') {
        if (res.value) successCount++;
      } else {
        console.warn('Publish item failed:', res.reason);
        const errObj = res.reason;
        if (errObj?.code === 'resource-exhausted' || errObj?.message?.includes('resource-exhausted')) {
          quotaOrErrorMsg = 'Firestore günlük ücretsiz yazma kotanız doldu. Yayınlama tamamlanamadı ancak verileriniz yerel bilgisayarınızda güvendedir.';
        } else if (!quotaOrErrorMsg) {
          quotaOrErrorMsg = errObj?.message || 'Bulut veritabanına ulaşılamadı.';
        }
      }
    });

    window.dispatchEvent(new Event('app_draft_changed'));

    if (quotaOrErrorMsg) {
      return { success: false, count: successCount, error: quotaOrErrorMsg };
    }

    return { success: true, count: successCount };
  } catch (err: any) {
    console.warn('Error in publishAllToFirestore:', err);
    return { success: false, count: 0, error: err?.message || 'Yayınlama hatası' };
  }
}

export async function discardAllDraftsAndReload(): Promise<void> {
  for (const docPath of ALL_DOC_PATHS) {
    localStorage.removeItem(`fs_sync_has_draft_${docPath}`);
    localStorage.removeItem(`fs_sync_${docPath}`);
  }
  window.dispatchEvent(new Event('app_draft_changed'));
  window.location.reload();
}

export function useFirestoreSync<T>(docPath: string, initialValue: T) {
  const [data, setData] = useState<T>(() => {
    try {
      const local = localStorage.getItem(`fs_sync_${docPath}`) || localStorage.getItem(docPath);
      if (local !== null) {
        const parsed = JSON.parse(local);
        if (parsed !== null && parsed !== undefined) {
          if (Array.isArray(parsed) && parsed.length === 0 && Array.isArray(initialValue) && initialValue.length > 0) {
            return initialValue;
          }
          return sanitizeSyncData(docPath, parsed);
        }
      }
    } catch (e) {
      console.warn('Error reading localStorage for', docPath, e);
    }
    return sanitizeSyncData(docPath, initialValue);
  });

  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState<boolean>(() => {
    return localStorage.getItem(`fs_sync_has_draft_${docPath}`) === 'true';
  });

  const localDataRef = useRef<T>(data);
  localDataRef.current = data;

  const hasDraftRef = useRef<boolean>(hasUnpublishedChanges);
  hasDraftRef.current = hasUnpublishedChanges;

  useEffect(() => {
    const handleDraftEvent = () => {
      const draftState = localStorage.getItem(`fs_sync_has_draft_${docPath}`) === 'true';
      setHasUnpublishedChanges(draftState);
      hasDraftRef.current = draftState;

      // When draftState is false (e.g. published or background sync updated), sync React state from localStorage
      if (!draftState) {
        try {
          const local = localStorage.getItem(`fs_sync_${docPath}`);
          if (local !== null) {
            const parsed = JSON.parse(local);
            if (parsed !== null && parsed !== undefined) {
              const clean = sanitizeSyncData(docPath, parsed);
              const prevJson = JSON.stringify(localDataRef.current);
              const nextJson = JSON.stringify(clean);
              if (prevJson !== nextJson) {
                setData(clean);
                localDataRef.current = clean;
              }
            }
          }
        } catch (e) {
          console.warn('Error syncing state from localStorage event:', e);
        }
      }
    };

    window.addEventListener('app_draft_changed', handleDraftEvent);
    return () => window.removeEventListener('app_draft_changed', handleDraftEvent);
  }, [docPath]);

  useEffect(() => {
    let unsub = () => {};
    unsub = onSnapshot(
      doc(db, docPath),
      (snapshot) => {
        if (snapshot.exists()) {
          const rawRemote = snapshot.data()?.data;
          if (rawRemote !== undefined && rawRemote !== null) {
            const remoteData = sanitizeSyncData(docPath, rawRemote);

            // Only overwrite local state from Firestore snapshot if user has NO local draft changes
            const hasLocalDraft = localStorage.getItem(`fs_sync_has_draft_${docPath}`) === 'true';
            if (!hasDraftRef.current && !hasLocalDraft) {
              const prevJson = JSON.stringify(localDataRef.current);
              const nextJson = JSON.stringify(remoteData);
              if (prevJson !== nextJson) {
                setData(remoteData);
                localDataRef.current = remoteData;
              }
              setHasUnpublishedChanges(false);
              hasDraftRef.current = false;
              try {
                const currentSaved = localStorage.getItem(`fs_sync_${docPath}`);
                if (currentSaved !== nextJson) {
                  localStorage.setItem(`fs_sync_${docPath}`, nextJson);
                  localStorage.setItem(`fs_sync_has_draft_${docPath}`, 'false');
                  window.dispatchEvent(new Event('app_draft_changed'));
                }
              } catch (e) {
                console.warn('Error saving to localStorage from Firestore:', e);
              }
            }
          }
        }
      },
      (error) => {
        if (error.code === 'resource-exhausted') {
          console.warn(`Firestore quota limit exceeded for ${docPath}. Stopping listener.`);
          unsub();
        } else {
          console.warn('Firestore snapshot error for', docPath, error);
        }
      }
    );
    return () => unsub();
  }, [docPath]);

  // Pure local state update — NO automatic write to Firestore on cell change
  const updateData = useCallback(
    (newData: T | ((prev: T) => T)) => {
      const rawResolved = typeof newData === 'function' ? (newData as any)(localDataRef.current) : newData;
      const resolved = sanitizeSyncData(docPath, rawResolved);
      localDataRef.current = resolved;
      setData(resolved);
      setHasUnpublishedChanges(true);
      hasDraftRef.current = true;

      try {
        localStorage.setItem(`fs_sync_${docPath}`, JSON.stringify(resolved));
        localStorage.setItem(`fs_sync_has_draft_${docPath}`, 'true');
        window.dispatchEvent(new Event('app_draft_changed'));
      } catch (e) {
        console.warn('Error saving to localStorage on updateData:', e);
      }
    },
    [docPath]
  );

  // Manual Publish function
  const publishData = useCallback(async () => {
    const cleanData = JSON.parse(JSON.stringify(localDataRef.current));
    try {
      localStorage.setItem(`fs_sync_${docPath}`, JSON.stringify(cleanData));
    } catch (e) {
      console.warn('Error storing cleanData in localStorage before setDoc:', e);
    }
    await withTimeout(setDoc(doc(db, docPath), { data: cleanData, updatedAt: new Date().toISOString() }), 7000);
    setHasUnpublishedChanges(false);
    hasDraftRef.current = false;
    localStorage.setItem(`fs_sync_has_draft_${docPath}`, 'false');
    window.dispatchEvent(new Event('app_draft_changed'));
    console.log(`[Publish] Document ${docPath} successfully published to Firestore.`);
  }, [docPath]);

  useEffect(() => {
    activeSyncInstances.set(docPath, publishData);
    return () => {
      activeSyncInstances.delete(docPath);
    };
  }, [docPath, publishData]);

  return [data, updateData, publishData, hasUnpublishedChanges] as const;
}



