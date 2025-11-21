import { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../firebase';

export type AdminRole = 'superAdmin' | 'support';

interface AuthState {
  user: User | null;
  admin: boolean;
  role: AdminRole | null;
  loading: boolean;
}

export const useAdminAuth = (): AuthState => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    admin: false,
    role: null,
    loading: true,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const idTokenResult = await user.getIdTokenResult();
          const claimRole = idTokenResult.claims.role;
          
          let role: AdminRole | null = null;
          if (claimRole === 'superAdmin' || claimRole === 'support') {
              role = claimRole;
          }

          const isAdmin = !!role;
          setAuthState({ user, admin: isAdmin, role, loading: false });
        } catch (error) {
          console.error("Error getting user token:", error);
          setAuthState({ user, admin: false, role: null, loading: false });
        }
      } else {
        setAuthState({ user: null, admin: false, role: null, loading: false });
      }
    });

    return () => unsubscribe();
  }, []);

  return authState;
};
