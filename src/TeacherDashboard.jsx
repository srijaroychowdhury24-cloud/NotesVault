import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Upload, Home, Trash2, FileText } from 'lucide-react';
import { deleteUser, signOut } from 'firebase/auth';
import { auth, db, storage } from './firebaseConfig';
import { collection, addDoc, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export default function TeacherDashboard({ user }) {
  const navigate = useNavigate();
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, text: "Hey! 🤖 I'm here to help you manage your notes. Ask me anything!", sender: 'bot' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const [semester, setSemester] = useState('');
  const [subject, setSubject] = useState('');
  const [file, setFile] = useState(null);
  const [uploadMessage, setUploadMessage] = useState('');
  const [uploadedNotes, setUploadedNotes] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [userName, setUserName] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const semesters = ['Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6', 'Semester 7', 'Semester 8'];

  // Load user name and notes on mount
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const userDocs = await getDocs(query(collection(db, 'users'), where('uid', '==', user.uid)));
        if (!userDocs.empty) {
          setUserName(userDocs.docs[0].data().name);
        }
      } catch (err) {
        console.error('Error fetching user:', err);
      }
    };
    fetchUserData();
    loadAllNotes();
  }, [user]);

  // Load notes whenever semester changes
  useEffect(() => {
    if (semester) {
      loadNotes();
    }
  }, [semester]);

  const loadAllNotes = async () => {
    try {
      const q = query(collection(db, 'notes'), where('uploadedBy', '==', user.uid));
      const snapshot = await getDocs(q);
      setUploadedNotes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error('Error loading notes:', err);
    }
  };

  const loadNotes = async () => {
    try {
      const q = query(
        collection(db, 'notes'),
        where('uploadedBy', '==', user.uid),
        where('semester', '==', semester)
      );
      const snapshot = await getDocs(q);
      setUploadedNotes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error('Error loading notes:', err);
    }
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    setUploadMessage('');
    
    if (!semester || !subject || !file) {
      setUploadMessage('❌ Please fill all fields and select a file');
      return;
    }

    if (!file.type.includes('pdf')) {
      setUploadMessage('❌ Please upload a PDF file only');
      return;
    }

    setUploading(true);

    try {
      console.log('Starting upload for:', file.name);
      
      const fileName = `${Date.now()}_${file.name}`;
      const storagePath = `notes/${user.uid}/${semester}/${fileName}`;
      const storageRef = ref(storage, storagePath);
      
      console.log('Uploading to:', storagePath);
      
      // Upload file
      await uploadBytes(storageRef, file);
      console.log('File uploaded successfully');
      
      // Get download URL
      const fileUrl = await getDownloadURL(storageRef);
      console.log('Download URL generated:', fileUrl);
      
      // Save to Firestore with the download URL
      await addDoc(collection(db, 'notes'), {
        semester: semester,
        subject: subject,
        fileName: file.name,
        fileUrl: fileUrl,
        uploadedBy: user.uid,
        uploadedByName: userName || user.email,
        uploadedAt: new Date(),
        college: 'MCKV Institute Of Engineering'
      });

      console.log('Note saved to Firestore');
      setUploadMessage('✅ PDF uploaded successfully! 📚');
      setSemester('');
      setSubject('');
      setFile(null);
      loadAllNotes();
      setTimeout(() => setUploadMessage(''), 3000);
    } catch (err) {
      console.error('Upload error:', err);
      setUploadMessage('❌ Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (noteId) => {
    try {
      await deleteDoc(doc(db, 'notes', noteId));
      loadAllNotes();
      alert('✅ Note deleted successfully!');
    } catch (err) {
      alert('❌ Error deleting note: ' + err.message);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      // IMPORTANT: DO NOT delete notes here
      // Notes will remain in Firestore and accessible to students
      // Only delete user document and account
      
      console.log('Deleting user account (but keeping notes)...');

      // Step 1: Delete user document from Firestore only
      try {
        await deleteDoc(doc(db, 'users', user.uid));
        console.log('User document deleted from Firestore');
      } catch (err) {
        console.error('Error deleting user doc:', err);
      }

      // Step 2: Delete user account from Firebase Auth
      try {
        await deleteUser(auth.currentUser);
        console.log('User account deleted from Firebase Auth');
      } catch (err) {
        console.error('Delete user error:', err);
        
        if (err.code === 'auth/requires-recent-login') {
          alert('⚠️ For security reasons, please sign out and sign back in, then try deleting your account again.');
          
          try {
            await signOut(auth);
            navigate('/login');
          } catch (signOutErr) {
            console.error('Sign out error:', signOutErr);
          }
          
          setShowDeleteConfirm(false);
          setDeletingAccount(false);
          return;
        } else {
          throw err;
        }
      }

      alert('✅ Account deleted successfully!\n\nNote: Your uploaded notes will remain accessible to students.');
      navigate('/');
    } catch (err) {
      console.error('Delete account error:', err);
      alert('❌ Error deleting account: ' + err.message);
      setShowDeleteConfirm(false);
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleHome = () => {
    navigate('/');
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = { id: Date.now(), text: input, sender: 'user' };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': 'YOUR_GEMINI_API_KEY'
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: input }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 256 }
        })
      });

      const data = await response.json();
      const botReply = data.candidates?.[0]?.content?.parts?.[0]?.text || "I couldn't understand that. Try again! 📚";
      setMessages(prev => [...prev, { id: Date.now() + 1, text: botReply, sender: 'bot' }]);
    } catch (error) {
      setMessages(prev => [...prev, { id: Date.now() + 1, text: "Oops! Something went wrong. 🔑", sender: 'bot' }]);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen w-full overflow-hidden">
      <div
        className="fixed inset-0 z-0"
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(80, 20, 60, 0.95) 0%, rgba(25, 50, 80, 0.92) 100%)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      <div className="fixed inset-0 bg-black/20 z-0" />

      <div className="fixed inset-0 z-0 opacity-10 pointer-events-none overflow-hidden">
        <p className="absolute top-20 left-10 text-sm text-blue-300 italic">Teaching is the one profession that creates all others 📚</p>
        <p className="absolute top-1/3 right-20 text-sm text-blue-300 italic">Knowledge is power, share it wisely ✨</p>
        <p className="absolute bottom-32 left-20 text-sm text-blue-300 italic">Every student deserves organized notes 🦉</p>
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <nav className="backdrop-blur-md bg-slate-900/40 border-b border-yellow-600/30 px-6 md:px-12 py-4">
          <div className="max-w-6xl mx-auto flex justify-between items-center">
            <div className="flex items-center gap-3">
              <BookOpen className="w-8 h-8 text-yellow-500" />
              <h1 className="text-2xl font-bold text-yellow-100" style={{ fontFamily: 'Georgia, serif' }}>
                NoteVault Teacher
              </h1>
            </div>
            
            <div className="flex-1"></div>
            
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setChatOpen(!chatOpen)}
                className="text-3xl hover:scale-110 transition"
              >
                🤖
              </button>
              <button
                onClick={handleHome}
                className="flex items-center gap-2 px-4 py-2 bg-slate-600/50 hover:bg-slate-600/70 text-slate-900 font-semibold rounded-lg transition"
              >
                <Home className="w-4 h-4" />
                Home
              </button>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-red-600/50 hover:bg-red-600/70 text-slate-900 font-semibold rounded-lg transition"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>
        </nav>

        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-slate-800 border-2 border-red-600/40 rounded-3xl p-8 max-w-md backdrop-blur-md">
              <h3 className="text-2xl font-bold text-red-400 mb-4" style={{ fontFamily: 'Garamond, serif' }}>
                Delete Account?
              </h3>
              <p className="text-yellow-200/80 mb-6">
                This will permanently delete your account. Your uploaded notes will remain accessible to students. Are you sure?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deletingAccount}
                  className="flex-1 py-2 bg-slate-600 hover:bg-slate-500 text-slate-900 font-semibold rounded-lg transition disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAccount}
                  disabled={deletingAccount}
                  className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-slate-900 font-semibold rounded-lg transition disabled:opacity-50"
                >
                  {deletingAccount ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 px-6 md:px-12 py-8">
          <div className="max-w-6xl mx-auto">
            <div className="mb-8">
              <h2 className="text-4xl font-bold text-blue-100 mb-2" style={{ fontFamily: 'Garamond, serif' }}>
                Welcome back, {userName}! 👨‍🏫
              </h2>
              <p className="text-yellow-200/70">Upload and manage your semester notes with ease</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <div className="bg-gradient-to-b from-blue-900/30 to-red-900/20 border-2 border-yellow-600/40 rounded-3xl p-8 backdrop-blur-md">
                  <h3 className="text-2xl font-bold text-yellow-100 mb-6" style={{ fontFamily: 'Garamond, serif' }}>
                    📤 Upload Notes
                  </h3>

                  {uploadMessage && (
                    <div className={`p-4 rounded-lg mb-6 ${uploadMessage.includes('✅') ? 'bg-green-900/40 border border-green-600/50 text-green-200' : 'bg-red-900/40 border border-red-600/50 text-red-200'}`}>
                      {uploadMessage}
                    </div>
                  )}

                  <div className="space-y-4">
                    <div>
                      <label className="block text-blue-100 text-sm font-semibold mb-2">
                        Select Semester 📚
                      </label>
                      <select
                        value={semester}
                        onChange={(e) => setSemester(e.target.value)}
                        className="w-full bg-slate-900/50 border border-yellow-600/30 rounded-lg px-4 py-3 text-yellow-100 focus:outline-none focus:border-yellow-500 transition"
                      >
                        <option value="">Choose a semester...</option>
                        {semesters.map((sem) => (
                          <option key={sem} value={sem}>{sem}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-blue-100 text-sm font-semibold mb-2">
                        Subject Name 📖
                      </label>
                      <input
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="e.g., Data Structures, Web Development..."
                        className="w-full bg-slate-900/50 border border-yellow-600/30 rounded-lg px-4 py-3 text-yellow-100 placeholder-yellow-700/50 focus:outline-none focus:border-yellow-500 transition"
                      />
                    </div>

                    <div>
                      <label className="block text-blue-100 text-sm font-semibold mb-2">
                        Upload PDF 📄
                      </label>
                      <label className="w-full border-2 border-dashed border-yellow-600/40 rounded-lg p-6 cursor-pointer hover:bg-yellow-600/10 transition text-center">
                        <Upload className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                        <p className="text-yellow-100 font-semibold">Click to upload or drag and drop</p>
                        <p className="text-yellow-200/60 text-sm">PDF files only</p>
                        <input
                          type="file"
                          accept=".pdf"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>
                      {file && (
                        <p className="mt-2 text-yellow-200">✅ Selected: {file.name}</p>
                      )}
                    </div>

                    <button
                      onClick={handleUpload}
                      disabled={uploading}
                      className="w-full py-3 bg-slate-600 hover:bg-slate-500 disabled:bg-slate-700 text-slate-900 font-bold rounded-lg transition"
                    >
                      {uploading ? 'Uploading...' : 'Upload Note 🚀'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-gradient-to-b from-blue-900/30 to-red-900/20 border-2 border-yellow-600/40 rounded-2xl p-6 backdrop-blur-md">
                  <h4 className="text-yellow-100 font-bold mb-4">📊 Quick Stats</h4>
                  <div className="space-y-3">
                    <div>
                      <p className="text-yellow-200/60 text-sm">Total Notes</p>
                      <p className="text-3xl font-bold text-blue-200">{uploadedNotes.length}</p>
                    </div>
                    <div className="border-t border-yellow-600/20 pt-3">
                      <p className="text-yellow-200/60 text-sm">Current Semester</p>
                      <p className="text-yellow-100 font-semibold">{semester || 'Not selected'}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-b from-blue-900/30 to-red-900/20 border-2 border-yellow-600/40 rounded-2xl p-6 backdrop-blur-md">
                  <p className="text-yellow-200 text-sm italic">
                    "Teaching is planting seeds in minds that will grow forever." 📚✨
                  </p>
                </div>
              </div>
            </div>

            {semester && (
              <div className="mt-8 bg-gradient-to-b from-blue-900/30 to-red-900/20 border-2 border-yellow-600/40 rounded-3xl p-8 backdrop-blur-md">
                <h3 className="text-2xl font-bold text-yellow-100 mb-6" style={{ fontFamily: 'Garamond, serif' }}>
                  📚 Notes for {semester}
                </h3>

                {uploadedNotes.length === 0 ? (
                  <p className="text-yellow-200/60 text-center py-8">
                    No notes uploaded yet for this semester. Start by uploading one! 🎓
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {uploadedNotes.map((note) => (
                      <div key={note.id} className="bg-slate-900/50 border border-yellow-600/30 rounded-lg p-4 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <FileText className="w-6 h-6 text-yellow-500" />
                          <div>
                            <p className="text-yellow-100 font-semibold">{note.subject}</p>
                            <p className="text-yellow-200/60 text-sm">{note.fileName}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDelete(note.id)}
                          className="p-2 hover:bg-red-600/30 rounded-lg transition text-red-300"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Gemini Chatbot */}
      {chatOpen && (
        <div className="fixed bottom-8 right-8 z-50 w-96 max-w-[calc(100vw-32px)]">
          <div className="bg-gradient-to-b from-slate-900 to-black border-2 border-amber-700/60 rounded-2xl shadow-2xl overflow-hidden flex flex-col" style={{
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.8), inset 0 1px 1px rgba(217, 119, 6, 0.2)'
          }}>
            {/* Chat Header */}
            <div className="bg-gradient-to-r from-red-950 via-red-900 to-red-950 border-b border-amber-600/30 px-4 py-3 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🤖</span>
                <h3 className="text-amber-400 font-bold tracking-wide">Study Buddy</h3>
              </div>
              <button
                onClick={() => setChatOpen(false)}
                /* DARKER CLOSE BUTTON */
                className="text-[#451a03] hover:text-black text-2xl font-black transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Chat Messages - Burgundy, Gold, and Silver Tints */}
            <div className="h-80 overflow-y-auto p-4 space-y-3 bg-[#1a0b0b] relative">
              {/* Silver Tint Overlay */}
              <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_center,_#cbd5e1_1px,_transparent_1px)] bg-[size:20px_20px]"></div>
              
              {messages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} relative z-10`}
                >
                  <div
                    className={`max-w-xs px-4 py-2 rounded-lg text-sm shadow-md font-medium ${
                      msg.sender === 'user'
                        /* User Bubble: Burgundy with high-contrast text */
                        ? 'bg-red-800 text-black border border-red-700'
                        /* Bot Bubble: Black with sharp Gold text */
                        : 'bg-black/80 text-amber-200 border border-amber-800/50'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start relative z-10">
                  <div className="bg-black/60 text-amber-400 border border-amber-800/50 px-4 py-2 rounded-lg text-sm italic">
                    Consulting the archives... 📚
                  </div>
                </div>
              )}
            </div>

            {/* Chat Input Area */}
            <div className="border-t border-amber-900/50 p-3 bg-red-950/40 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Ask me anything..."
                className="flex-1 bg-black/40 border border-amber-900/50 rounded-lg px-3 py-2 text-amber-100 placeholder-amber-900/60 focus:outline-none focus:border-amber-600/50 text-sm"
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                /* DARKENED SEND TEXT: Rich Black on Amber background */
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:bg-slate-900 text-slate-950 hover:text-black rounded-lg transition-all font-black text-sm border-2 border-amber-800 shadow-[0_0_10px_rgba(217,119,6,0.3)]"
              >
                SEND
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="fixed top-20 left-10 text-4xl z-20 opacity-30 pointer-events-none">📚</div>
      <div className="fixed bottom-32 right-12 text-5xl z-20 opacity-25 pointer-events-none">🦉</div>
      <div className="fixed top-1/3 right-8 text-3xl z-20 opacity-35 pointer-events-none">🕯️</div>
    </div>
  );
}