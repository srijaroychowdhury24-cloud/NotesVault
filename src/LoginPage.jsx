import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Mail, Lock, User } from 'lucide-react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from './firebaseConfig';
import { setDoc, doc, getDoc } from 'firebase/firestore';

export default function LoginPage() {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [userType, setUserType] = useState('student');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    setError('');
    
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    
    if (isSignUp && !name.trim()) {
      setError('Please enter your name');
      return;
    }

    setLoading(true);

    try {
      if (isSignUp) {
        // Sign up: Create new user
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        
        // Save user info to Firestore with the selected role
        await setDoc(doc(db, 'users', userCredential.user.uid), {
          name: name,
          email: email,
          userType: userType, // Use the selected userType
          createdAt: new Date(),
          uid: userCredential.user.uid
        });
        
        alert('✅ Account created successfully!');
        
        // Navigate based on selected role
        if (userType === 'teacher') {
          navigate('/teacher-dashboard');
        } else {
          navigate('/student-dashboard');
        }
        
      } else {
        // Sign in: Check existing user
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        
        // Fetch user type from Firestore
        const userDocRef = doc(db, 'users', userCredential.user.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          const fetchedUserType = userDoc.data().userType;
          
          // Navigate based on fetched role
          if (fetchedUserType === 'teacher') {
            navigate('/teacher-dashboard');
          } else if (fetchedUserType === 'student') {
            navigate('/student-dashboard');
          } else {
            setError('Invalid user type. Please contact support.');
          }
        } else {
          setError('User data not found. Please sign up again.');
        }
      }
    } catch (err) {
      setError(err.message);
      console.error('Auth error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full overflow-hidden">
      <div
        className="fixed inset-0 z-0"
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(60, 20, 40, 0.95) 0%, rgba(25, 60, 40, 0.92) 100%)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      <div className="fixed inset-0 bg-black/30 z-0" />

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6">
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <BookOpen className="w-8 h-8 text-amber-500" />
            <h1 className="text-2xl font-bold text-amber-100" style={{ fontFamily: 'Georgia, serif' }}>
              NoteVault
            </h1>
          </div>
          <p className="text-amber-200 text-sm" style={{ fontFamily: 'Crimson Text, serif' }}>
            MCKV Institute Of Engineering
          </p>
        </div>

        <div className="w-full max-w-md">
          <div
            className="bg-gradient-to-b from-emerald-900/20 to-red-900/20 border-2 border-amber-600/40 rounded-3xl p-8 backdrop-blur-md"
            style={{
              boxShadow: 'inset 0 2px 8px rgba(217, 119, 6, 0.1), 0 20px 40px rgba(0, 0, 0, 0.4)',
            }}
          >
            <h2 className="text-3xl font-bold text-amber-100 mb-2 text-center" style={{ fontFamily: 'Garamond, serif' }}>
              {isSignUp ? 'Welcome, Scholar' : 'Welcome Back'}
            </h2>
            <p className="text-amber-200/60 text-center mb-6 text-sm">
              {isSignUp
                ? "Create your account to access the vault of knowledge 📚"
                : "Sign in to access your notes and continue learning 📖"}
            </p>

            {error && (
              <div className="bg-red-900/40 border border-red-600/50 rounded-lg p-3 mb-4 text-red-200 text-sm">
                {error}
              </div>
            )}

            <div className="space-y-4">
              {isSignUp && (
                <div>
                  <label className="block text-amber-100 text-sm font-semibold mb-2">
                    Your Name 📝
                  </label>
                  <div className="relative">
                    <User className="absolute left-4 top-3.5 w-5 h-5 text-amber-600/50" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full bg-slate-900/50 border border-amber-600/30 rounded-lg pl-12 pr-4 py-3 text-amber-100 placeholder-amber-700/50 focus:outline-none focus:border-amber-500 transition"
                    />
                  </div>
                </div>
              )}

              {isSignUp && (
                <div>
                  <label className="block text-amber-100 text-sm font-semibold mb-2">
                    I am a... 🎓
                  </label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setUserType('student')}
                      className={`flex-1 border-2 rounded-lg p-3 text-center cursor-pointer transition font-semibold ${
                        userType === 'student'
                          ? 'border-amber-500 bg-amber-600/20 text-amber-100'
                          : 'border-amber-600/30 bg-slate-900/50 text-amber-400'
                      }`}
                    >
                      Student 📚
                    </button>
                    <button
                      type="button"
                      onClick={() => setUserType('teacher')}
                      className={`flex-1 border-2 rounded-lg p-3 text-center cursor-pointer transition font-semibold ${
                        userType === 'teacher'
                          ? 'border-amber-500 bg-amber-600/20 text-amber-100'
                          : 'border-amber-600/30 bg-slate-900/50 text-amber-400'
                      }`}
                    >
                      Teacher 👨‍🏫
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-amber-100 text-sm font-semibold mb-2">
                  Email Address 📧
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-3.5 w-5 h-5 text-amber-600/50" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your.email@mckv.ac.in"
                    className="w-full bg-slate-900/50 border border-amber-600/30 rounded-lg pl-12 pr-4 py-3 text-amber-100 placeholder-amber-700/50 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-amber-100 text-sm font-semibold mb-2">
                  Password 🔐
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-3.5 w-5 h-5 text-amber-600/50" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter a strong password"
                    className="w-full bg-slate-900/50 border border-amber-600/30 rounded-lg pl-12 pr-4 py-3 text-amber-100 placeholder-amber-700/50 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
              </div>

              {!isSignUp && (
                <div className="flex justify-between items-center text-sm">
                  <label className="flex items-center gap-2 text-amber-200/70 cursor-pointer hover:text-amber-200">
                    <input type="checkbox" className="w-4 h-4" />
                    Remember me
                  </label>
                  <button className="text-amber-500 hover:text-amber-400 transition">
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                onClick={handleAuth}
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-amber-700 to-amber-600 text-white font-bold rounded-lg hover:shadow-xl hover:shadow-amber-600/40 transition disabled:opacity-50 disabled:cursor-not-allowed mt-6"
              >
                {loading ? 'Loading...' : isSignUp ? 'Create Account' : 'Sign In'}
              </button>
            </div>

            <p className="text-center text-amber-200/70 text-sm mt-6">
              {isSignUp ? "Already have an account?" : "Don't have an account?"}{' '}
              <button
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError('');
                  setEmail('');
                  setPassword('');
                  setName('');
                  setUserType('student');
                }}
                className="text-amber-500 hover:text-amber-400 font-semibold transition"
              >
                {isSignUp ? 'Sign In' : 'Sign Up'}
              </button>
            </p>
          </div>

          <p className="text-center text-amber-200/40 text-xs mt-8">
            May your notes be organized and your grades be high 🦉✨
          </p>
        </div>
      </div>

      <div className="fixed top-20 left-10 text-4xl z-20 opacity-30 pointer-events-none">📚</div>
      <div className="fixed bottom-32 right-12 text-5xl z-20 opacity-25 pointer-events-none">🦉</div>
      <div className="fixed top-1/3 right-8 text-3xl z-20 opacity-35 pointer-events-none">🕯️</div>
    </div>
  );
}