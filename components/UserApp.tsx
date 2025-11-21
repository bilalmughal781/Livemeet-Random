
import React, { useState, useCallback, useEffect } from 'react';
import { View, UserProfile, Gender } from '../types';
import { auth, db } from '../firebase'; 
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, setDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { GENDER_FILTER_COST } from '../constants';

// Lazy load components for better performance
const LoginComponent = React.lazy(() => import('./Login'));
const ProfileSetupComponent = React.lazy(() => import('./ProfileSetup'));
const MainComponent = React.lazy(() => import('./Main'));
const VideoChatComponent = React.lazy(() => import('./VideoChat'));

// Constants for defaults
const DEFAULT_COINS = 50;

// Mock partner for chat simulation
const MOCK_PARTNER: UserProfile = {
    id: 'user-2',
    name: 'Bob',
    gender: Gender.Male,
    age: 28,
    country: 'Canada',
    profilePhotoUrl: 'https://picsum.photos/seed/bob/200',
    coins: 50,
    isVip: true,
    isBlocked: false,
    createdAt: Date.now(),
    lastLogin: Date.now(),
    rating: 4.2,
    ratingCount: 15,
}

interface UserAppProps {
    onBack?: () => void;
}

const UserAppComponent: React.FC<UserAppProps> = ({ onBack }) => {
  const [view, setView] = useState<View>('login');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [genderFilter, setGenderFilter] = useState<Gender>(Gender.Any);
  const [countryFilter, setCountryFilter] = useState<string>('All');
  const [currentPartner, setCurrentPartner] = useState<UserProfile | null>(null);

  // Listen for Auth Changes and User Profile Updates
  useEffect(() => {
    let profileUnsubscribe: (() => void) | null = null;

    const authUnsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        if (currentUser) {
            setLoadingUser(true);
            const userRef = doc(db, 'users', currentUser.uid);
            
            // Real-time listener for user data
            profileUnsubscribe = onSnapshot(userRef, async (docSnap) => {
                if (docSnap.exists()) {
                    // User exists in DB
                    const userData = docSnap.data() as UserProfile;
                    
                    // Check VIP Expiry
                    if (userData.isVip && userData.vipExpiry && userData.vipExpiry < Date.now()) {
                         userData.isVip = false;
                    }

                    setUser(userData);
                    // Redirect to main if currently in login/setup
                    setView(currentView => (currentView === 'login' || currentView === 'profileSetup') ? 'main' : currentView);
                } else {
                    // New user, needs profile setup
                    const newProfile: UserProfile = {
                        id: currentUser.uid,
                        name: currentUser.displayName || '',
                        gender: Gender.Any, // Temporary
                        age: 18, // Default
                        country: 'United States', // Default
                        profilePhotoUrl: currentUser.photoURL || '',
                        coins: DEFAULT_COINS,
                        isVip: false,
                        isBlocked: false,
                        createdAt: Date.now(),
                        lastLogin: Date.now(),
                        rating: 5.0,
                        ratingCount: 0
                    };
                    setUser(newProfile);
                    setView('profileSetup');
                }
                setLoadingUser(false);
            }, (error) => {
                console.error("Error listening to user profile:", error instanceof Error ? error.message : String(error));
                setLoadingUser(false);
            });
        } else {
            if (profileUnsubscribe) {
                profileUnsubscribe();
                profileUnsubscribe = null;
            }
            setUser(null);
            setView('login');
            setLoadingUser(false);
        }
    });

    return () => {
        authUnsubscribe();
        if (profileUnsubscribe) profileUnsubscribe();
    };
  }, []);

  const handleLoginSuccess = useCallback(() => {
      // Auth listener will handle the transition
  }, []);

  const handleProfileSave = useCallback(async (profile: UserProfile) => {
    if (!auth.currentUser) return;
    try {
        // Save to Firestore
        await setDoc(doc(db, 'users', auth.currentUser.uid), profile);
        // setUser(profile); // Snapshot listener will handle this
        // setView('main'); // Snapshot listener will handle this
    } catch (error) {
        console.error("Error saving profile:", error instanceof Error ? error.message : String(error));
        alert("Failed to save profile.");
    }
  }, []);

  const handleStartChat = useCallback((filter: Gender) => {
    if (!user) return;

    // Check coin balance before starting
    // Ensure we treat null/undefined as 0 to strictly block access
    const currentCoins = Number(user.coins || 0);
    if (currentCoins <= 0) {
        alert('You do not have enough coins to make a call. Please purchase coins.');
        return;
    }

    // Gender filter cost check
    if (filter !== Gender.Any && currentCoins < GENDER_FILTER_COST) {
        alert(`You need at least ${GENDER_FILTER_COST} coins to use the gender filter.`);
        return;
    }
    
    setGenderFilter(filter);
    setCurrentPartner(null);
    setView('searching');
    // Simulate finding a match
    setTimeout(() => {
        const partner = { ...MOCK_PARTNER };
        if (countryFilter !== 'All') {
            partner.country = countryFilter;
        }
        setCurrentPartner(partner);
        setView('videochat');
    }, 2500);
  }, [countryFilter, user]);
  
  const handleReconnect = useCallback((partner: UserProfile) => {
      if (!user) return;
      
      // Check coin balance before reconnecting
      // Ensure we treat null/undefined as 0 to strictly block access
      const currentCoins = Number(user.coins || 0);
      if (currentCoins <= 0) {
          alert('You do not have enough coins to make a call. Please purchase coins.');
          return;
      }

      setCurrentPartner(partner);
      setView('videochat');
  }, [user]);

  const handleEndChat = useCallback(() => {
    setView('main');
    setCurrentPartner(null);
  }, []);

  const handleLogout = useCallback(async () => {
    try {
        await signOut(auth);
        // State cleanup handled by auth listener
        if (onBack) onBack();
    } catch (error) {
        console.error("Error signing out: ", error instanceof Error ? error.message : String(error));
    }
  }, [onBack]);

  if (loadingUser && view !== 'login') {
      return (
          <div className="flex items-center justify-center h-screen w-screen bg-transparent">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
      );
  }

  const renderView = () => {
    switch (view) {
      case 'login':
        return <LoginComponent onLoginSuccess={handleLoginSuccess} onBack={onBack} />;
      case 'profileSetup':
        return <ProfileSetupComponent user={user!} onSave={handleProfileSave} />;
      case 'main':
      case 'history':
      case 'settings':
      case 'coins':
        return <MainComponent 
            user={user!} 
            setUser={setUser} 
            onStartChat={handleStartChat} 
            onReconnect={handleReconnect}
            onLogout={handleLogout} 
            initialView={view} 
            setView={setView}
            countryFilter={countryFilter}
            setCountryFilter={setCountryFilter}
        />;
       case 'searching':
        return (
            <div className="flex flex-col items-center justify-center h-screen text-center p-4">
                <div className="relative">
                    <div className="w-24 h-24 border-4 border-dashed rounded-full animate-spin border-purple-500"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-2xl">🌍</span>
                    </div>
                </div>
                <h2 className="mt-8 text-2xl font-bold text-white tracking-wide">Finding a Match</h2>
                <p className="mt-2 text-gray-400 animate-pulse">Searching for people nearby...</p>
                
                <div className="mt-6 flex flex-col space-y-2 text-sm text-gray-500">
                    <p>Gender: <span className="text-purple-400">{genderFilter}</span></p>
                    <p>Region: <span className="text-purple-400">{countryFilter}</span></p>
                </div>
                
                <button onClick={() => setView('main')} className="mt-10 px-8 py-2 bg-gray-800/80 hover:bg-gray-700 rounded-full text-white transition-colors border border-gray-700 backdrop-blur-sm">
                    Cancel
                </button>
            </div>
        );
      case 'videochat':
        return <VideoChatComponent currentUser={user!} setUser={setUser} partner={currentPartner || MOCK_PARTNER} onEndChat={handleEndChat} />;
      default:
        return <LoginComponent onLoginSuccess={handleLoginSuccess} onBack={onBack} />;
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden">
        {renderView()}
    </div>
  );
};

export default UserAppComponent;
