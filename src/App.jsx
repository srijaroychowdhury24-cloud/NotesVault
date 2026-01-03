import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from './firebaseConfig';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';

import LandingPage from './Landingpage';
import LoginPage from './LoginPage';
import TeacherDashboard from './TeacherDashboard';
import StudentDashboard from './StudentDashboard';

export default function App() {
  const [user, setUser] = useState(null);
  const [userType, setUserType] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      try {
        if (currentUser) {
          console.log('User logged in:', currentUser.uid);
          setUser(currentUser);
          
          // Try to fetch user type with error handling
          try {
            const userDocRef = doc(db, 'users', currentUser.uid);
            const userDoc = await getDoc(userDocRef);
            
            if (userDoc.exists()) {
              console.log('User document found:', userDoc.data());
              if (isMounted) {
                setUserType(userDoc.data().userType);
              }
            } else {
              console.log('User document not found, trying alternative fetch...');
              // Alternative: Try querying by uid field
              const usersQuery = query(
                collection(db, 'users'),
                where('uid', '==', currentUser.uid)
              );
              const querySnapshot = await getDocs(usersQuery);
              
              if (!querySnapshot.empty) {
                console.log('User found via query');
                if (isMounted) {
                  setUserType(querySnapshot.docs[0].data().userType);
                }
              } else {
                console.warn('User document not found in Firestore');
                if (isMounted) {
                  setUserType(null);
                }
              }
            }
          } catch (firestoreErr) {
            console.error('Error fetching user data from Firestore:', firestoreErr);
            if (isMounted) {
              setUserType(null);
            }
          }
        } else {
          console.log('No user logged in');
          if (isMounted) {
            setUser(null);
            setUserType(null);
          }
        }
      } catch (err) {
        console.error('Auth state change error:', err);
        if (isMounted) {
          setUser(null);
          setUserType(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-900 to-slate-800">
        <div className="text-center">
          <p className="text-white text-xl font-semibold mb-2">Loading...</p>
          <p className="text-amber-200 text-sm">🎓 Preparing your vault...</p>
          <p className="text-amber-200/50 text-xs mt-4">If this takes too long, check the browser console (F12)</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route 
          path="/login" 
          element={
            user ? (
              userType === 'teacher' ? (
                <Navigate to="/teacher-dashboard" replace />
              ) : userType === 'student' ? (
                <Navigate to="/student-dashboard" replace />
              ) : (
                <LoginPage />
              )
            ) : (
              <LoginPage />
            )
          } 
        />

        {/* Protected Routes - Teacher */}
        <Route 
          path="/teacher-dashboard" 
          element={
            user && userType === 'teacher' ? (
              <TeacherDashboard user={user} />
            ) : (
              <Navigate to="/login" replace />
            )
          } 
        />

        {/* Protected Routes - Student */}
        <Route 
          path="/student-dashboard" 
          element={
            user && userType === 'student' ? (
              <StudentDashboard user={user} />
            ) : (
              <Navigate to="/login" replace />
            )
          } 
        />

        {/* Catch all - redirect to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}