
import React, { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../firebase';
import { APP_NAME } from '../constants';
import { VideoCameraIcon } from './Icons';

interface LoginProps {
  onLoginSuccess: () => void;
  onBack?: () => void;
}

const LoginComponent: React.FC<LoginProps> = ({ onLoginSuccess, onBack }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (email === 'earnmoneyhub432@gmail.com') {
        setError("This account is restricted to the Admin Panel.");
        setLoading(false);
        return;
    }

    try {
        if (isSignUp) {
            await createUserWithEmailAndPassword(auth, email, password);
        } else {
            await signInWithEmailAndPassword(auth, email, password);
        }
        onLoginSuccess();
    } catch (err: any) {
        const errorCode = err.code;
        // Handle expected auth errors gracefully without logging to console
        if (errorCode === 'auth/wrong-password' || errorCode === 'auth/user-not-found' || errorCode === 'auth/invalid-credential') {
            setError('Invalid email or password.');
        } else if (errorCode === 'auth/email-already-in-use') {
            setError('Email already in use. Please log in instead.');
        } else if (errorCode === 'auth/weak-password') {
            setError('Password should be at least 6 characters.');
        } else if (errorCode === 'auth/too-many-requests') {
            setError('Too many failed attempts. Please try again later.');
        } else {
            // Only log unexpected errors, avoiding circular structure issues
            console.error("Auth error:", err.code, err.message);
            setError(err.message || 'Authentication failed.');
        }
    } finally {
        setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
      setLoading(true);
      try {
          const provider = new GoogleAuthProvider();
          await signInWithPopup(auth, provider);
          onLoginSuccess();
      } catch (err: any) {
          // Sanitize error
          console.error("Google Login Error:", err.code, err.message);
          if (err.code !== 'auth/popup-closed-by-user') {
             setError("Google sign-in failed.");
          }
      } finally {
          setLoading(false);
      }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center relative">
      {onBack && (
          <button onClick={onBack} className="absolute top-4 left-4 text-gray-400 hover:text-white flex items-center z-20 bg-black/20 px-3 py-1 rounded-full backdrop-blur-sm transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
              Back
          </button>
      )}

      <div className="w-full max-w-md p-8 bg-black/40 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/10 z-10">
          <div className="flex items-center justify-center space-x-3 mb-6">
            <div className="p-3 bg-purple-600/80 rounded-full shadow-[0_0_15px_rgba(147,51,234,0.3)]">
              <VideoCameraIcon className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold tracking-tighter text-white">{APP_NAME}</h1>
          </div>
          
          <h2 className="text-xl font-semibold text-gray-200 mb-6">
              {isSignUp ? 'Create Account' : 'Welcome Back'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4 text-left">
              <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Email Address</label>
                  <input 
                    type="email" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    required 
                    className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-white placeholder-gray-500 transition-colors"
                    placeholder="Enter your email"
                  />
              </div>
              <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Password</label>
                  <input 
                    type="password" 
                    value={password} 
                    onChange={e => setPassword(e.target.value)} 
                    required 
                    className="w-full px-4 py-3 bg-black/20 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 text-white placeholder-gray-500 transition-colors"
                    placeholder="Enter your password"
                  />
              </div>

              {error && <p className="text-red-400 text-sm text-center bg-red-500/10 py-2 rounded border border-red-500/20">{error}</p>}

              <button 
                type="submit" 
                disabled={loading}
                className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg hover:shadow-purple-500/25 disabled:opacity-50"
              >
                  {loading ? (isSignUp ? 'Creating Account...' : 'Signing In...') : (isSignUp ? 'Sign Up' : 'Log In')}
              </button>
          </form>

          <div className="mt-6">
              <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-700/50"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                      <span className="px-2 text-gray-400 bg-transparent backdrop-blur-sm rounded">Or continue with</span>
                  </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3">
                  <button onClick={handleGoogleLogin} className="w-full inline-flex justify-center py-3 px-4 border border-white/10 rounded-xl shadow-sm bg-white/10 hover:bg-white/20 text-sm font-medium text-white transition-colors">
                      <img className="h-5 w-5 mr-2" src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" />
                      Google
                  </button>
              </div>
          </div>

          <div className="mt-6 text-center">
              <p className="text-sm text-gray-400">
                  {isSignUp ? "Already have an account? " : "Don't have an account? "}
                  <button onClick={() => setIsSignUp(!isSignUp)} className="font-medium text-purple-400 hover:text-purple-300 transition-colors">
                      {isSignUp ? 'Log In' : 'Sign Up'}
                  </button>
              </p>
          </div>
      </div>
      
      <p className="mt-8 text-xs text-gray-400/70 max-w-xs text-center relative z-10">
        By continuing, you agree to our Terms of Service and Privacy Policy.
      </p>
    </div>
  );
};

export default LoginComponent;
