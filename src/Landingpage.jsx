import React, { useState } from 'react';
import { BookOpen, Flame, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
export default function LandingPage() {
  const navigate = useNavigate(); 
  const [showAnimation, setShowAnimation] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, text: "Hey! 🤖 I'm your study buddy. Ask me anything about your notes or college life!", sender: 'bot' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = { id: Date.now(), text: input, sender: 'user' };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent', {
        method: 'POST',
        body: JSON.stringify({
          contents: [{
            parts: [{ text: input }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 256,
          }
        }),
        // Replace YOUR_GEMINI_API_KEY with your actual key from https://ai.google.dev
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': AIzaSyAzJSiCXvlGaVG-rqgvuR_Bchdv0qGtvKU,
        }
      });

      const data = await response.json();
      const botReply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I couldn't understand that. Try again! 📚";
      setMessages(prev => [...prev, { id: Date.now() + 1, text: botReply, sender: 'bot' }]);
    } catch (error) {
      setMessages(prev => [...prev, { id: Date.now() + 1, text: "Oops! Something went wrong. Make sure you've added your Gemini API key! 🔑", sender: 'bot' }]);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen w-full overflow-hidden">
      {/* Blurred Background */}
      <div
        className="fixed inset-0 z-0"
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(15, 23, 42, 0.92) 0%, rgba(30, 41, 59, 0.85) 100%), 
                           url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><defs><filter id="blur"><feGaussianBlur in="SourceGraphic" stdDeviation="8"/></filter></defs><path d="M100,200 Q300,150 500,200 T900,200 L900,600 Q700,650 500,600 T100,600 Z" fill="rgba(139,69,19,0.1)" filter="url(%23blur)"/><circle cx="600" cy="400" r="200" fill="rgba(184,134,11,0.08)" filter="url(%23blur)"/></svg>')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />

      {/* Dark Overlay */}
      <div className="fixed inset-0 bg-black/40 z-0" />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Navigation */}
        <nav className="backdrop-blur-md bg-slate-900/30 border-b border-amber-700/20 px-6 md:px-12 py-4">
          <div className="max-w-6xl mx-auto flex justify-between items-center">
            <div className="flex items-center gap-3">
              <BookOpen className="w-8 h-8 text-amber-600" />
              <h1 className="text-xl md:text-2xl font-bold text-amber-100" style={{ fontFamily: 'Georgia, serif' }}>
                NoteVault
              </h1>
            </div>
            <button 
              onClick={() => setChatOpen(!chatOpen)}
              className="text-3xl hover:scale-110 transition cursor-pointer"
            >
              🤖
            </button>
          </div>
        </nav>

        {/* Hero Section */}
        <div className="flex-1 flex items-center justify-center px-6 md:px-12 py-12">
          <div className="max-w-4xl mx-auto text-center">
            {/* College Name */}
            <p className="text-amber-600 text-lg md:text-3xl font-black tracking-widest uppercase mb-6">
              ✨ MCKV Institute Of Engineering ✨
            </p>

            {/* Main Heading */}
            <h2
              className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-4 leading-tight"
              style={{
                fontFamily: 'Garamond, serif',
                textShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
              }}
            >
              Your Notes,
              <br />
              <span className="text-amber-400">Perfectly Preserved</span>
            </h2>

            {/* Subtitle */}
            <p className="text-lg md:text-xl text-amber-100/70 mb-6 max-w-2xl mx-auto leading-relaxed" style={{ fontFamily: 'Crimson Text, serif' }}>
              Stop scrambling through chaotic folders. Access all your college notes in one enchanted vault, 
              <span className="text-amber-300 font-semibold"> curated by your professors</span> and organized for your success. 
              <span className="block text-sm mt-2 text-amber-200/60">Because scattered notes are so last semester. 📚✨</span>
            </p>

            {/* Engaging Features Text */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10 mt-12">
              <div className="bg-amber-900/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-4 hover:border-amber-600/50 transition">
                <p className="text-amber-100 text-sm md:text-base">
                  <span className="text-xl">📖</span> <br/>
                  All your notes in one mystical place
                </p>
              </div>
              <div className="bg-amber-900/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-4 hover:border-amber-600/50 transition">
                <p className="text-amber-100 text-sm md:text-base">
                  <span className="text-xl">🤖</span> <br/>
                  AI assistant to explain the confusing bits
                </p>
              </div>
              <div className="bg-amber-900/20 backdrop-blur-sm border border-amber-700/30 rounded-xl p-4 hover:border-amber-600/50 transition">
                <p className="text-amber-100 text-sm md:text-base">
                  <span className="text-xl">🔐</span> <br/>
                  Secure, organized & absolutely yours
                </p>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
             <button 
  onClick={() => navigate('/login')}
  className="px-8 py-4 bg-gradient-to-r from-amber-600 to-amber-500 text-white font-bold rounded-lg..."
>
  Login
</button>

<button 
  onClick={() => navigate('/login')}
  className="px-8 py-4 bg-gradient-to-r from-amber-700 to-amber-600 text-white font-bold rounded-lg..."
>
  Sign Up
</button>
            </div>

            {/* Funny Quote */}
            <p className="mt-12 text-amber-200/50 italic text-sm md:text-base">
              "A student without organized notes is like a library with no card catalog—chaotic, confused, and probably failing." 
              <br />
              <span className="text-amber-300 not-italic">— Probably someone wise, definitely not us.</span>
            </p>
          </div>
        </div>
      </div>

      {/* Gemini Chatbot Modal */}
      {/* Gemini Chatbot Modal */}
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
          /* DARKER CLOSE BUTTON: Using a very deep bronze/brown */
          className="text-[#451a03] hover:text-black text-2xl font-black transition-colors"
        >
          ✕
        </button>
      </div>

      {/* Chat Messages */}
      <div className="h-80 overflow-y-auto p-4 space-y-3 bg-[#1a0b0b] relative">
        <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_center,_#cbd5e1_1px,_transparent_1px)] bg-[size:20px_20px]"></div>
        
        {messages.map(msg => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} relative z-10`}
          >
            <div
              className={`max-w-xs px-4 py-2 rounded-lg text-sm shadow-md font-medium ${
                msg.sender === 'user'
                  /* User Bubble: Burgundy with almost-black text for clarity */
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
          /* DARKENED SEND TEXT: Using text-slate-950 (Rich Black) on Amber background */
          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:bg-slate-900 text-slate-950 hover:text-black rounded-lg transition-all font-black text-sm border-2 border-amber-800 shadow-[0_0_10px_rgba(217,119,6,0.3)]"
        >
          SEND
        </button>
      </div>
    </div>
  </div>
)}
      {/* Floating Animations */}
      {/* Floating Owls */}
      <div className="fixed top-20 left-10 text-4xl z-20 opacity-40 pointer-events-none">
        🦉
      </div>
      <div className="fixed bottom-32 right-12 text-5xl z-20 opacity-30 pointer-events-none">
        🦉
      </div>

      {/* Floating Candles */}
      <div className="fixed top-1/3 right-8 text-3xl z-20 opacity-50 pointer-events-none">
        🕯️
      </div>
      <div className="fixed bottom-1/4 left-12 text-2xl z-20 opacity-40 pointer-events-none">
        🕯️
      </div>

      {/* Floating Books */}
      <div className="fixed top-1/2 left-8 text-4xl z-20 opacity-35 pointer-events-none">
        📖
      </div>
      <div className="fixed bottom-1/3 right-20 text-3xl z-20 opacity-30 pointer-events-none">
        📚
      </div>

      {/* Sparkling Stars */}
      <div className="fixed top-1/4 right-1/4 text-2xl z-20 opacity-20 pointer-events-none">
        ✨
      </div>
      <div className="fixed bottom-1/2 left-1/3 text-xl z-20 opacity-15 pointer-events-none">
        ✨
      </div>
    </div>
  );
}