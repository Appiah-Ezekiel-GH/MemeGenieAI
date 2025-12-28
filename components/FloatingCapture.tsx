
import React, { useState, useRef, useEffect } from 'react';

interface FloatingCaptureProps {
  onCapture: (base64: string) => void;
  isProcessing: boolean;
}

export const FloatingCapture: React.FC<FloatingCaptureProps> = ({ onCapture, isProcessing }) => {
  const [capturing, setCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [position, setPosition] = useState({ x: window.innerWidth - 60, y: window.innerHeight / 2 });
  const [isDragging, setIsDragging] = useState(false);
  const dragInfo = useRef({ startX: 0, startY: 0, initialX: 0, initialY: 0, hasMoved: false });

  const triggerTick = () => {
    if (window.navigator && window.navigator.vibrate) {
      window.navigator.vibrate(5);
    }
  };

  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    dragInfo.current = {
      startX: clientX,
      startY: clientY,
      initialX: position.x,
      initialY: position.y,
      hasMoved: false
    };
  };

  const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const deltaX = clientX - dragInfo.current.startX;
    const deltaY = clientY - dragInfo.current.startY;

    if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
      dragInfo.current.hasMoved = true;
      setIsDragging(true);
    }

    if (dragInfo.current.hasMoved) {
      const newX = Math.min(Math.max(10, dragInfo.current.initialX + deltaX), window.innerWidth - 60);
      const newY = Math.min(Math.max(60, dragInfo.current.initialY + deltaY), window.innerHeight - 150);
      setPosition({ x: newX, y: newY });
    }
  };

  const handleTouchEnd = () => {
    if (dragInfo.current.hasMoved) {
      const snapX = position.x > window.innerWidth / 2 ? window.innerWidth - 60 : 10;
      setPosition(prev => ({ ...prev, x: snapX }));
      triggerTick();
    }
    setTimeout(() => setIsDragging(false), 50);
  };

  const takeScreenshot = async () => {
    if (isDragging || capturing || isProcessing) return;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      alert("Screen capture is not supported. Use the system share menu instead!");
      return;
    }
    
    try {
      // Start Countdown to allow app switching
      setCapturing(true);
      setCountdown(3);
      
      const interval = setInterval(() => {
        setCountdown(prev => {
          if (prev === 1) {
            clearInterval(interval);
            return null;
          }
          return prev ? prev - 1 : null;
        });
      }, 1000);

      // We request the stream now to trigger the system prompt
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: 'monitor' },
        audio: false
      }).catch(err => {
        clearInterval(interval);
        setCountdown(null);
        throw err;
      });

      // Wait for countdown to finish before snapping
      await new Promise(resolve => setTimeout(resolve, 3000));

      const video = document.createElement('video');
      video.srcObject = stream;
      
      video.onloadedmetadata = () => {
        video.play();
        setTimeout(() => {
          const canvas = document.createElement('canvas');
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            onCapture(canvas.toDataURL('image/jpeg', 0.85));
          }
          stream.getTracks().forEach(track => track.stop());
          video.remove();
          setCapturing(false);
          triggerTick();
        }, 500);
      };
    } catch (err: any) {
      setCapturing(false);
      setCountdown(null);
      if (err.name !== 'NotAllowedError') {
        alert("Capture failed: " + err.message);
      }
    }
  };

  return (
    <div 
      className={`fixed z-[100] transition-transform duration-300 ${isDragging ? '' : 'transition-all'}`}
      style={{ left: `${position.x}px`, top: `${position.y}px` }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleTouchStart}
      onMouseMove={(e) => dragInfo.current.startX !== 0 && handleTouchMove(e)}
      onMouseUp={() => { dragInfo.current.startX = 0; handleTouchEnd(); }}
    >
      <button
        onClick={takeScreenshot}
        disabled={capturing || isProcessing}
        className={`w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-2xl ${
          isDragging ? 'scale-110 bg-white/40' : 'scale-100 bg-white/20'
        } backdrop-blur-2xl border border-white/20 relative`}
      >
        {countdown !== null ? (
          <span className="text-sky-400 font-black text-xl animate-pulse">{countdown}</span>
        ) : capturing ? (
          <div className="w-5 h-5 border-2 border-white/20 border-t-sky-400 rounded-full animate-spin"></div>
        ) : (
          <div className="w-9 h-9 rounded-full border-2 border-white/40 flex items-center justify-center relative">
            <div className="w-6 h-6 bg-white/60 rounded-full shadow-inner"></div>
            {isProcessing && <div className="absolute -inset-2 rounded-full border border-sky-400 animate-ping opacity-50"></div>}
          </div>
        )}
        
        {/* Tooltip for the outside capture hint */}
        {!capturing && !isProcessing && (
          <div className="absolute bottom-full mb-4 right-0 glass px-3 py-2 rounded-xl text-[7px] font-black uppercase tracking-widest text-slate-400 whitespace-nowrap opacity-0 hover:opacity-100 transition-opacity">
            Snap Outside
          </div>
        )}
      </button>
    </div>
  );
};
