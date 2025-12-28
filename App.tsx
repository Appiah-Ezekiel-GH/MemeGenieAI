
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { ToneSelector } from './components/ToneSelector';
import { FloatingCapture } from './components/FloatingCapture';
import { MemeTone, GeneratedComment } from './types';
import { generateMemeComment } from './services/geminiService';
import { TONE_CONFIGS } from './constants';

type Tab = 'create' | 'history' | 'about';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('create');
  const [image, setImage] = useState<string | null>(null);
  const [tone, setTone] = useState<MemeTone>('Savage');
  const [isGenerating, setIsGenerating] = useState(false);
  const [history, setHistory] = useState<GeneratedComment[]>([]);
  const [currentComments, setCurrentComments] = useState<GeneratedComment[]>([]);
  const [loadingText, setLoadingText] = useState("CONSULTING THE GENIE...");

  const triggerHaptic = (type: 'light' | 'medium' | 'heavy' | 'success' = 'light') => {
    if (window.navigator && window.navigator.vibrate) {
      const patterns = { 
        light: 10, 
        medium: [15, 5, 15], 
        heavy: [30, 10, 30],
        success: [10, 30, 10] 
      };
      window.navigator.vibrate(patterns[type]);
    }
  };

  // Handle Incoming Share Intents (Web Share Target)
  useEffect(() => {
    const handleIncomingShare = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      
      // If we're on a platform that supports file sharing via POST/GET
      // or if it's passed as a URL parameter
      const sharedUrl = urlParams.get('url');
      const sharedText = urlParams.get('text');

      if (sharedUrl || sharedText) {
        // In a real PWA on Android, files are often passed via service worker
        // or a multipart request. For this web-demo, we simulate the intent detection.
        console.log("Detected external share intent:", { sharedUrl, sharedText });
        triggerHaptic('success');
      }
    };

    handleIncomingShare();
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('memegenie_history_v2');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("History parse error", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('memegenie_history_v2', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    if (isGenerating) {
      const phrases = [
        "PARSING THE PIXELS...",
        "INJECTING THE SAUCE...",
        "DECRYPTING THE VIBE...",
        "MANIFESTING RIZZ...",
        "CONSULTING THE ORACLE..."
      ];
      let i = 0;
      const interval = setInterval(() => {
        i = (i + 1) % phrases.length;
        setLoadingText(phrases[i]);
      }, 1500);
      return () => clearInterval(interval);
    }
  }, [isGenerating]);

  const handleGenerate = async () => {
    if (!image) return;
    triggerHaptic('heavy');
    setIsGenerating(true);
    setCurrentComments([]);

    try {
      const texts = await generateMemeComment(image, tone);
      const newComments: GeneratedComment[] = texts.map((text, index) => ({
        id: (Date.now() + index).toString(),
        text,
        tone,
        timestamp: Date.now(),
      }));
      
      setCurrentComments(newComments);
      setHistory(prev => [...newComments, ...prev].slice(0, 30));
      triggerHaptic('success');
    } catch (err: any) {
      alert("Genie Error: " + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCapture = useCallback((base64: string) => {
    triggerHaptic('medium');
    setImage(base64);
    setCurrentComments([]);
    setActiveTab('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleTabChange = (tab: Tab) => {
    if (tab !== activeTab) {
      triggerHaptic('light');
      setActiveTab(tab);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    triggerHaptic('medium');
    
    const toast = document.createElement('div');
    toast.className = 'fixed bottom-28 left-1/2 -translate-x-1/2 bg-sky-500 text-white px-6 py-3 rounded-2xl font-black text-[10px] shadow-2xl z-[150] animate-slide-up flex items-center gap-2';
    toast.innerHTML = '<span>COPIED TO CLIPBOARD</span><span class="text-lg">✨</span>';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 1500);
  };

  const shareRoast = async (text: string) => {
    if (navigator.share) {
      try {
        triggerHaptic('light');
        await navigator.share({
          title: 'MemeGenie Roast',
          text: `"${text}"`,
          url: window.location.href,
        });
      } catch (err) {
        console.log('Share cancelled');
      }
    } else {
      copyToClipboard(text);
    }
  };

  const currentToneConfig = useMemo(() => TONE_CONFIGS.find(c => c.id === tone), [tone]);

  return (
    <div className="flex flex-col h-full w-full bg-slate-950 text-slate-50 relative overflow-hidden">
      <FloatingCapture onCapture={handleCapture} isProcessing={isGenerating} />

      <header className="safe-top bg-slate-950/95 backdrop-blur-xl z-50 border-b border-white/5 flex flex-col items-center py-5 px-6 shrink-0">
        <h1 className="text-3xl font-bangers tracking-[0.15em] gradient-text drop-shadow-sm">MEMEGENIE AI</h1>
        <p className="text-[9px] font-black tracking-[0.4em] text-slate-500 uppercase mt-1">System Version 2.6</p>
      </header>

      <main className="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth bg-slate-950">
        <div className="pb-36">
          {activeTab === 'create' && (
            <div className="p-6 space-y-8 animate-slide-up">
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">01. Source</h2>
                  {image && !isGenerating && (
                    <button onClick={() => { setImage(null); setCurrentComments([]); }} className="text-[9px] font-black text-rose-500 uppercase tracking-widest px-3 py-1 bg-rose-500/10 rounded-full active:scale-95">Reset</button>
                  )}
                </div>
                
                <div className="relative">
                  <ImageUploader onImageSelected={setImage} currentImage={image} />
                </div>
              </div>

              {isGenerating ? (
                <div className="space-y-12 py-10 animate-slide-up flex flex-col items-center text-center">
                    <div className="relative">
                      <div className="text-8xl animate-float drop-shadow-[0_0_30px_rgba(56,189,248,0.5)]">🧞‍♂️</div>
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-sky-500/20 blur-3xl rounded-full -z-10"></div>
                    </div>
                    <p className="font-bangers text-3xl tracking-[0.2em] text-sky-400 animate-pulse px-4">{loadingText}</p>
                    <div className="w-full space-y-4 px-2">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="glass rounded-[24px] h-24 p-5 relative overflow-hidden">
                          <div className="absolute inset-0 animate-shimmer"></div>
                        </div>
                      ))}
                    </div>
                </div>
              ) : currentComments.length > 0 ? (
                <div className="space-y-5 animate-slide-up">
                  <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-sky-400 px-1">03. Result</h2>
                  <div className="space-y-3">
                    {currentComments.map((comment, idx) => (
                      <div key={comment.id} className="w-full glass rounded-[24px] p-5 border-white/5 flex flex-col gap-3 relative">
                        <div className="flex justify-between items-center">
                          <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Option {idx + 1}</span>
                          <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${currentToneConfig?.color}`}></div>
                        </div>
                        <p className="text-lg font-bold italic leading-tight text-slate-100">"{comment.text}"</p>
                        <div className="flex gap-2 pt-2 mt-auto">
                           <button 
                            onClick={() => copyToClipboard(comment.text)}
                            className="flex-1 py-3 bg-white/5 rounded-xl text-[10px] font-black uppercase tracking-widest active:bg-white/10"
                           >
                            Copy
                           </button>
                           <button 
                            onClick={() => shareRoast(comment.text)}
                            className="flex-1 py-3 bg-sky-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 shadow-lg"
                           >
                            Share
                           </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button onClick={handleGenerate} className="w-full py-5 glass border-sky-500/20 text-sky-400 rounded-3xl font-black text-[10px] uppercase tracking-[0.3em] active:scale-95 mt-4">Refresh Suggestions</button>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 px-1">02. Persona</h2>
                    <div className="glass rounded-[40px] p-5 shadow-2xl border-white/5">
                      <ToneSelector selectedTone={tone} onSelect={setTone} />
                      <div className="mt-5 pt-4 border-t border-white/5 text-center">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-relaxed">
                          {currentToneConfig?.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  {image && (
                    <div className="pt-6">
                      <button
                        onClick={handleGenerate}
                        className="w-full h-20 bg-gradient-to-br from-sky-400 to-indigo-600 rounded-[30px] font-bangers text-4xl tracking-[0.15em] shadow-xl active:scale-95 transition-all"
                      >
                        GENERATE
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="p-6 space-y-6 animate-slide-up">
              <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Vault</h2>
              {history.length === 0 ? (
                <div className="h-[60vh] flex flex-col items-center justify-center opacity-30 gap-4">
                  <div className="text-6xl">🌑</div>
                  <p className="font-black uppercase tracking-widest text-[10px]">Vault is empty</p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {history.map((item) => (
                    <div key={item.id} className="glass rounded-3xl p-5 border-white/5 text-left flex flex-col gap-3">
                      <div className="flex justify-between items-center">
                        <span className={`px-2 py-1 rounded-lg text-[8px] font-black uppercase text-white bg-gradient-to-r ${TONE_CONFIGS.find(t => t.id === item.tone)?.color}`}>
                          {item.tone}
                        </span>
                        <span className="text-[8px] font-bold text-slate-600 uppercase">{new Date(item.timestamp).toLocaleDateString()}</span>
                      </div>
                      <p className="text-slate-200 font-semibold italic">"{item.text}"</p>
                      <div className="flex gap-2 pt-1">
                        <button onClick={() => copyToClipboard(item.text)} className="p-2 bg-white/5 rounded-lg text-[8px] font-black uppercase text-slate-400">Copy</button>
                        <button onClick={() => shareRoast(item.text)} className="p-2 bg-sky-500/10 rounded-lg text-[8px] font-black uppercase text-sky-400">Share</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'about' && (
            <div className="p-8 space-y-10 animate-slide-up flex flex-col items-center text-center">
              <div className="w-28 h-28 bg-gradient-to-br from-sky-400 to-indigo-600 rounded-[35px] flex items-center justify-center text-6xl shadow-2xl relative">
                🧞‍♂️
                <div className="absolute -inset-4 bg-sky-500/20 blur-3xl -z-10 rounded-full"></div>
              </div>
              <div className="space-y-2">
                <h2 className="text-4xl font-bangers tracking-wider uppercase">MemeGenie Pro</h2>
                <p className="text-[10px] font-black text-sky-500 tracking-[0.5em] uppercase">Android WebApp Intent Enabled</p>
              </div>
              <div className="w-full space-y-4">
                <div className="glass rounded-[24px] p-5 flex justify-between items-center border-white/5 text-left">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">System Integration</span>
                  <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Active (Share Target)</span>
                </div>
                <p className="text-[8px] font-bold text-slate-600 uppercase leading-loose px-4">
                  PRO TIP: To send images from TikTok or IG, take a screenshot, hit Share, and select MemeGenie from your apps!
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      <nav className="safe-bottom fixed bottom-0 left-0 right-0 bg-slate-950/80 backdrop-blur-3xl border-t border-white/5 z-[60] flex justify-around items-center h-24 px-4">
        <NavButton isActive={activeTab === 'create'} onClick={() => handleTabChange('create')} label="Genie" icon={<svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>}/>
        <NavButton isActive={activeTab === 'history'} onClick={() => handleTabChange('history')} label="Vault" icon={<svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}/>
        <NavButton isActive={activeTab === 'about'} onClick={() => handleTabChange('about')} label="System" icon={<svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>}/>
      </nav>
    </div>
  );
};

const NavButton: React.FC<{ isActive: boolean, onClick: () => void, label: string, icon: React.ReactNode }> = ({ isActive, onClick, label, icon }) => (
  <button onClick={onClick} className={`flex flex-col items-center justify-center gap-1.5 transition-all duration-300 w-20 ${isActive ? 'text-sky-400 scale-105' : 'text-slate-600'}`}>
    <div className={`transition-all duration-300 ${isActive ? 'bg-sky-500/10' : ''} p-2.5 rounded-2xl`}>{icon}</div>
    <span className="text-[9px] font-black uppercase tracking-[0.25em]">{label}</span>
  </button>
);

export default App;
