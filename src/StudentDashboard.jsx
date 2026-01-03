import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Download, Home, Trash2, FileText } from 'lucide-react';
import { deleteUser, signOut } from 'firebase/auth';
import { auth, db, storage } from './firebaseConfig';
import { collection, getDocs, query, where, deleteDoc, doc } from 'firebase/firestore';
import { ref, getDownloadURL } from 'firebase/storage';

export default function StudentDashboard({ user }) {
  const navigate = useNavigate();
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, text: "Hey! 🤖 I'm your study buddy. Need help understanding anything from your notes?", sender: 'bot' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [semester, setSemester] = useState('');
  const [subject, setSubject] = useState('');
  const [availableNotes, setAvailableNotes] = useState([]);
  const [filteredNotes, setFilteredNotes] = useState([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [userName, setUserName] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [downloading, setDownloading] = useState(null);

  const semesters = ['Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6', 'Semester 7', 'Semester 8'];

  useEffect(() => {
    loadAllNotes();
    fetchUserName();
  }, []);

  useEffect(() => {
    let filtered = availableNotes;
    
    if (semester) {
      filtered = filtered.filter(note => note.semester === semester);
    }
    
    if (subject) {
      filtered = filtered.filter(note => 
        note.subject.toLowerCase().includes(subject.toLowerCase())
      );
    }
    
    setFilteredNotes(filtered);
  }, [semester, subject, availableNotes]);

  const fetchUserName = async () => {
    try {
      const userDocs = await getDocs(collection(db, 'users'));
      const userDoc = userDocs.docs.find(doc => doc.data().uid === user.uid);
      if (userDoc) {
        setUserName(userDoc.data().name);
      }
    } catch (err) {
      console.error('Error fetching user:', err);
    }
  };

  const loadAllNotes = async () => {
    setLoadingNotes(true);
    try {
      const snapshot = await getDocs(collection(db, 'notes'));
      const notes = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        uploadedAt: doc.data().uploadedAt?.toDate?.() || new Date()
      }));
      setAvailableNotes(notes);
    } catch (err) {
      console.error('Error loading notes:', err);
      alert('Error loading notes: ' + err.message);
    } finally {
      setLoadingNotes(false);
    }
  };

  // ... (keep all your imports and initial state as they are)

  const handleDownload = async (note) => {
    setDownloading(note.id);
    try {
      if (!note.fileUrl) {
        alert('❌ File URL not found');
        return;
      }

      // Fetch the file with 'blob' to force a download
      const response = await fetch(note.fileUrl);
      if (!response.ok) throw new Error('Network response was not ok');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Forces the browser to download the file instead of opening it
      link.setAttribute('download', note.fileName || 'note.pdf');
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('❌ Download failed:', err);
      // If the proxy/fetch fails, fallback to opening in new tab
      window.open(note.fileUrl, '_blank');
    } finally {
      setDownloading(null);
    }
  };

  const handlePreview = (note) => {
    if (note.fileUrl) {
      // Direct link to the Firebase hosted PDF
      window.open(note.fileUrl, '_blank');
    } else {
      alert('❌ Preview unavailable: No URL found');
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      // REMOVED the note deletion loop here. 
      // Now, only the user document and auth account are deleted.
      
      await deleteDoc(doc(db, 'users', user.uid));
      await deleteUser(auth.currentUser);

      alert('✅ Account deleted successfully! Your contributions remain safe.');
      navigate('/');
    } catch (err) {
      if (err.code === 'auth/requires-recent-login') {
        alert('⚠️ Please sign out and sign back in to delete your account.');
        await signOut(auth);
        navigate('/login');
      } else {
        alert('❌ Error: ' + err.message);
      }
    } finally {
      setDeletingAccount(false);
    }
  };

// ... (Rest of your component remains exactly the same to preserve theme)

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
        <p className="absolute top-20 left-10 text-sm text-blue-300 italic">Knowledge is power, use it wisely 📚</p>
        <p className="absolute top-1/3 right-20 text-sm text-blue-300 italic">Every great scholar started here ✨</p>
        <p className="absolute bottom-32 left-20 text-sm text-blue-300 italic">Your future is written in these notes 🦉</p>
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <nav className="backdrop-blur-md bg-slate-900/40 border-b border-yellow-600/30 px-6 md:px-12 py-4">
          <div className="max-w-6xl mx-auto flex justify-between items-center">
            <div className="flex items-center gap-3">
              <BookOpen className="w-8 h-8 text-yellow-500" />
              <h1 className="text-2xl font-bold text-yellow-100" style={{ fontFamily: 'Georgia, serif' }}>
                NoteVault Student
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
                This will permanently delete your account and cannot be undone. Are you sure?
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
                Welcome, {userName}! 👨‍🎓
              </h2>
              <p className="text-yellow-200/70">Access all your semester notes and materials in one place</p>
            </div>

            <div className="bg-gradient-to-b from-blue-900/30 to-red-900/20 border-2 border-yellow-600/40 rounded-3xl p-8 backdrop-blur-md mb-8">
              <h3 className="text-2xl font-bold text-yellow-100 mb-6" style={{ fontFamily: 'Garamond, serif' }}>
                🔍 Find Your Notes
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-blue-100 text-sm font-semibold mb-2">
                    Select Semester 📚
                  </label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full bg-slate-900/50 border border-yellow-600/30 rounded-lg px-4 py-3 text-yellow-100 focus:outline-none focus:border-yellow-500 transition"
                  >
                    <option value="">All Semesters</option>
                    {semesters.map((sem) => (
                      <option key={sem} value={sem}>{sem}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-blue-100 text-sm font-semibold mb-2">
                    Search Subject 📖
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g., Data Structures, Web Development..."
                    className="w-full bg-slate-900/50 border border-yellow-600/30 rounded-lg px-4 py-3 text-yellow-100 placeholder-yellow-700/50 focus:outline-none focus:border-yellow-500 transition"
                  />
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => { setSemester(''); setSubject(''); }}
                  className="px-6 py-2 bg-slate-600 hover:bg-slate-500 text-slate-900 rounded-lg transition font-semibold"
                >
                  Clear Filters
                </button>
                <p className="text-yellow-200/70 text-sm self-center ml-auto">
                  Found {filteredNotes.length} note{filteredNotes.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-b from-blue-900/30 to-red-900/20 border-2 border-yellow-600/40 rounded-3xl p-8 backdrop-blur-md">
              <h3 className="text-2xl font-bold text-yellow-100 mb-6" style={{ fontFamily: 'Garamond, serif' }}>
                📖 Available Notes
              </h3>

              {loadingNotes ? (
                <p className="text-yellow-200/60 text-center py-8">Loading notes...</p>
              ) : filteredNotes.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-yellow-200/60 mb-3">No notes found matching your criteria</p>
                  <p className="text-blue-200/50 text-sm">Try adjusting your filters or check back later! 🎓</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredNotes.map((note) => (
                    <div key={note.id} className="bg-slate-900/50 border border-yellow-600/30 rounded-lg p-5 hover:border-yellow-500 transition">
                      <div className="flex items-start gap-3 mb-3">
                        <FileText className="w-6 h-6 text-yellow-500 flex-shrink-0 mt-1" />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-yellow-100 font-semibold break-words" title={note.subject}>
                            {note.subject || 'Unknown Subject'}
                          </h4>
                          <p className="text-yellow-200/60 text-sm break-words">{note.fileName || 'Unknown File'}</p>
                          <p className="text-blue-300/60 text-xs mt-1">by {note.uploadedByName || 'Unknown'}</p>
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleDownload(note)}
                          disabled={downloading === note.id}
                          className="flex-1 flex items-center justify-center gap-2 py-2 bg-slate-600 hover:bg-slate-500 disabled:bg-slate-700 text-slate-900 rounded-lg transition font-semibold text-sm"
                        >
                          <Download className="w-4 h-4" />
                          {downloading === note.id ? 'Downloading...' : 'Download'}
                        </button>
                        <button 
                          onClick={() => handlePreview(note)}
                          className="flex-1 py-2 bg-slate-600/50 hover:bg-slate-600 text-slate-900 rounded-lg transition font-semibold text-sm"
                        >
                          Preview
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-8 bg-gradient-to-b from-blue-900/30 to-red-900/20 border-2 border-yellow-600/40 rounded-2xl p-6 backdrop-blur-md text-center">
              <p className="text-yellow-200 italic text-lg">
                "The capacity to learn is a gift, the ability to learn is a skill, the willingness to learn is a choice." 📚✨
              </p>
            </div>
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