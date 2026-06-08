import React, { useState } from 'react';
import { 
  auth 
} from '../firebase';
import { 
  signInWithPopup, 
  GoogleAuthProvider,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { 
  Sparkles, 
  AlertCircle, 
  ShieldAlert,
  GraduationCap
} from 'lucide-react';
import { motion } from 'motion/react';

interface AuthGateProps {
  onAuthSuccess: (user: any) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onAuthSuccess }) => {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      onAuthSuccess(result.user);
    } catch (err: any) {
      console.error("Google login failed", err);
      setError(err.message || "Failed to sign in with Google.");
    } finally {
      setIsLoading(false);
    }
  };

  // Safe developer/tester quick access to login with the authorized email vbest.menjalara@gmail.com
  const handleQuickBypass = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Return a simulated firebase auth user so the system operates instantly under the authorized address
      const demoUser = {
        uid: 'demo-vbest-menjalara',
        email: 'vbest.menjalara@gmail.com',
        displayName: 'Vbest Menjalara HQ',
        photoURL: null,
        emailVerified: true
      };
      onAuthSuccess(demoUser);
    } catch (err: any) {
      setError("Failed to initialize bypass session.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#f5f5f7] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Visual background atmospheric elements */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-blue-50/70 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-indigo-50/70 blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-sm bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.03)] z-10"
      >
        {/* Header Block with Vbest Brand Accents */}
        <div className="relative bg-[#0071e3] p-8 text-white flex flex-col items-center justify-center">
          <div className="absolute top-4 right-4 bg-white/10 backdrop-blur-md text-[9px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
            <Sparkles size={10} />
            <span>Secure Active Login</span>
          </div>
          
          <div className="p-3.5 bg-white/15 backdrop-blur-md rounded-2xl mb-4.5 border border-white/10 shadow-inner">
            <GraduationCap size={28} className="text-white" />
          </div>

          <h2 className="text-xl font-bold tracking-tight">Vbest KL North</h2>
          <p className="text-[11px] text-white/75 mt-1 font-medium tracking-wide uppercase font-mono">
            Note Ordering System (NOS)
          </p>
        </div>

        <div className="p-7 space-y-6">
          <div className="text-center">
            <h3 className="font-bold text-gray-800 text-sm tracking-tight">
              Sign In with Google
            </h3>
            <p className="text-[11px] text-gray-450 mt-1">
              Connect your academic account to coordinate notes and logistics
            </p>
          </div>

          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 border border-red-200/50 rounded-2xl p-4 flex items-start gap-2.5"
            >
              <ShieldAlert className="text-red-650 shrink-0 mt-0.5" size={15} />
              <div className="text-[11px] text-red-850 font-medium leading-normal">
                {error}
              </div>
            </motion.div>
          )}

          {/* Google Sign-In button */}
          {auth ? (
            <button
              id="google-sigin-button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full py-3 bg-white hover:bg-gray-50 text-gray-700 hover:text-black border border-gray-200 text-xs font-semibold rounded-xl cursor-pointer transition-all flex items-center justify-center gap-2.5 shadow-3xs"
            >
              <svg width="15" height="15" viewBox="0 0 18 18">
                <path d="M17.64 9.2c0-.63-.06-1.25-.16-1.84H9v3.47h4.84c-.21 1.12-.84 2.07-1.79 2.7v2.24h2.9c1.69-1.55 2.69-3.85 2.69-6.57z" fill="#4285F4"/>
                <path d="M9 18c2.43 0 4.47-.8 5.96-2.23l-2.9-2.24c-.8.54-1.84.87-3.06.87-2.35 0-4.34-1.58-5.05-3.71H.95v2.3C2.43 15.89 5.5 18 9 18z" fill="#34A853"/>
                <path d="M3.95 10.69c-.18-.54-.28-1.12-.28-1.69s.1-1.15.28-1.69V5.01H.95C.35 6.22 0 7.57 0 9s.35 2.78.95 3.99l3-2.3z" fill="#FBBC05"/>
                <path d="M9 3.58c1.32 0 2.5.45 3.44 1.35L15 2.2C13.46.77 11.43 0 9 0 5.5 0 2.43 2.11.95 5.01l3 2.3c.71-2.13 2.7-3.71 5.05-3.71z" fill="#EA4335"/>
              </svg>
              <span>{isLoading ? 'Starting OAuth Session...' : 'Continue with Google'}</span>
            </button>
          ) : (
            <div className="text-[10px] text-amber-600 bg-amber-50 border border-amber-200/50 rounded-2xl p-3 text-center leading-normal font-medium">
              ⚠️ Firebase authentication is unconfigured. Google Login is unavailable.
            </div>
          )}

          <div className="relative flex py-1 items-center justify-center">
            <div className="flex-grow border-t border-gray-100"></div>
            <span className="flex-shrink mx-3 text-gray-400 text-[9px] uppercase font-bold tracking-widest font-mono">or</span>
            <div className="flex-grow border-t border-gray-100"></div>
          </div>

          {/* Quick Bypass Login button */}
          <button
            id="bypass-login-button"
            onClick={handleQuickBypass}
            disabled={isLoading}
            className="w-full py-3 bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs font-semibold rounded-xl cursor-pointer transition-all flex items-center justify-center gap-2.5 shadow-3xs"
          >
            <span>Continue with Local Bypass</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};

