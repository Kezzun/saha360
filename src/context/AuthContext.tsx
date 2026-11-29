import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { collection, onSnapshot, doc, setDoc, deleteDoc, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';

export type Role = 'master' | 'admin' | 'viewer';

export interface User {
  id: string;
  name: string;
  phone: string;
  password?: string;
  role: Role;
  allowedPages: string[];
  defaultPage?: string;
  canSeeUserManagement?: boolean;
  canSeeBrifing?: boolean;
}

export const ALL_PAGES = [
  'main',
  'brifingMain',
  'duplicates',
  'hakedis',
  'pozSummary',
  'gorevlendirme',
  'bilgiler',
  'subeIlerleme',
  'genelIlerleme',
  'genelIlerlemeTable',
  'olurSayfasi',
  'users'
];

interface AuthContextType {
  user: User | null;
  users: User[];
  login: (phone: string, password?: string) => boolean;
  logout: () => void;
  addUser: (user: User) => void;
  updateUser: (id: string, updates: Partial<User>) => void;
  deleteUser: (id: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const MASTER_USER: User = {
  id: 'master-1',
  name: 'Ömer Furuncu',
  phone: '05415024028',
  password: 'Opossum',
  role: 'master',
  allowedPages: ALL_PAGES,
  defaultPage: 'subeIlerleme',
  canSeeUserManagement: true,
  canSeeBrifing: true
};

const LOCAL_USERS_KEY = 'is_emri_users_v2';

const getStoredUsers = (): User[] => {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Failed to read stored users:', e);
  }
  return [MASTER_USER];
};

const saveStoredUsers = (usersList: User[]) => {
  try {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(usersList));
  } catch (e) {
    console.warn('Failed to save stored users:', e);
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>(() => getStoredUsers());

  const masterInitRef = useRef(false);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'users'), (snapshot) => {
      const firestoreUsers: User[] = [];
      snapshot.forEach(doc => {
        const data = doc.data() as User;
        if (data && data.id && data.name && data.phone) {
          firestoreUsers.push({
            id: String(data.id),
            name: String(data.name),
            phone: String(data.phone),
            password: data.password ? String(data.password) : '',
            role: (data.role || 'viewer') as Role,
            allowedPages: Array.isArray(data.allowedPages) ? data.allowedPages : ['main'],
            defaultPage: data.defaultPage || 'main',
            canSeeUserManagement: !!data.canSeeUserManagement,
            canSeeBrifing: !!data.canSeeBrifing
          });
        }
      });

      const userMap = new Map<string, User>();
      userMap.set(MASTER_USER.id, MASTER_USER);

      firestoreUsers.forEach(u => {
        if (u.id === MASTER_USER.id) {
          userMap.set(MASTER_USER.id, {
            ...MASTER_USER,
            ...u,
            password: MASTER_USER.password,
            role: 'master' as Role,
            allowedPages: ALL_PAGES,
            defaultPage: MASTER_USER.defaultPage,
            canSeeUserManagement: MASTER_USER.canSeeUserManagement,
            canSeeBrifing: MASTER_USER.canSeeBrifing
          });
        } else {
          userMap.set(u.id, u);
        }
      });

      if (!masterInitRef.current && !firestoreUsers.some(u => u.id === MASTER_USER.id)) {
        masterInitRef.current = true;
        setDoc(doc(db, 'users', MASTER_USER.id), MASTER_USER).catch((err) => {
          console.warn('Could not initialize master user in cloud:', err);
        });
      }

      const mergedList = Array.from(userMap.values());
      saveStoredUsers(mergedList);
      setUsers(mergedList);

      // Update current logged in user reference if logged in
      const loggedInId = localStorage.getItem('is_emri_logged_in');
      if (loggedInId) {
        const foundUser = mergedList.find(u => u.id === loggedInId || u.phone === loggedInId);
        if (foundUser) setUser(foundUser);
      }
    }, (error) => {
      console.warn('Firestore snapshot error, falling back to local users:', error);
    });

    return () => unsub();
  }, []);

  const login = (phone: string, password?: string) => {
    const foundUser = users.find(u => u.phone === phone);
    if (foundUser) {
      if (foundUser.password && foundUser.password === password) {
        setUser(foundUser);
        localStorage.setItem('is_emri_logged_in', foundUser.id);
        return true;
      }
      if (!foundUser.password && !password) {
        setUser(foundUser);
        localStorage.setItem('is_emri_logged_in', foundUser.id);
        return true;
      }
    }
    return false;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('is_emri_logged_in');
  };

  const sanitizeUser = (u: User): User => ({
    id: String(u.id),
    name: String(u.name || ''),
    phone: String(u.phone || ''),
    password: u.password ? String(u.password) : '',
    role: (u.role || 'viewer') as Role,
    allowedPages: Array.isArray(u.allowedPages) ? u.allowedPages : ['main'],
    defaultPage: u.defaultPage || 'main',
    canSeeUserManagement: !!u.canSeeUserManagement,
    canSeeBrifing: !!u.canSeeBrifing
  });

  const addUser = async (newUser: User) => {
    const sanitized = sanitizeUser(newUser);
    
    // Optimistic update locally
    setUsers(prev => {
      const filtered = prev.filter(u => u.id !== sanitized.id && u.phone !== sanitized.phone);
      const updated = [...filtered, sanitized];
      saveStoredUsers(updated);
      return updated;
    });

    // Save to Firestore
    try {
      await setDoc(doc(db, 'users', sanitized.id), sanitized);
    } catch (err) {
      console.warn('Error saving user to Firestore:', err);
    }
  };

  const updateUser = async (id: string, updates: Partial<User>) => {
    let updatedUser: User | null = null;

    setUsers(prev => {
      const updated = prev.map(u => {
        if (u.id === id) {
          const merged = sanitizeUser({ ...u, ...updates });
          updatedUser = merged;
          return merged;
        }
        return u;
      });
      saveStoredUsers(updated);
      return updated;
    });

    if (updatedUser) {
      try {
        await setDoc(doc(db, 'users', id), updatedUser);
      } catch (err) {
        console.warn('Error updating user in Firestore:', err);
      }
    }
  };

  const deleteUser = async (id: string) => {
    if (id === MASTER_USER.id) return;

    setUsers(prev => {
      const updated = prev.filter(u => u.id !== id);
      saveStoredUsers(updated);
      return updated;
    });

    try {
      await deleteDoc(doc(db, 'users', id));
    } catch (err) {
      console.warn('Error deleting user from Firestore:', err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, users, login, logout, addUser, updateUser, deleteUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
