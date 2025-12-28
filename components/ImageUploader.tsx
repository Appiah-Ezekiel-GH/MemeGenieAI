
import React, { useRef, useState, useEffect, useCallback } from 'react';

interface ImageUploaderProps {
  onImageSelected: (base64: string) => void;
  currentImage: string | null;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageSelected, currentImage }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [showFlash, setShowFlash] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const triggerHaptic = (type: 'light' | 'medium' | 'success' = 'light') => {
    if (window.navigator && window.navigator.vibrate) {
      const patterns = { light: 10, medium: 20, success: [10, 30, 10] };
      window.navigator.vibrate(patterns[type]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onImageSelected(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCapturedImage(null);
    
    try {
      const constraints = { 
        video: { 
          facingMode: 'user', 
          width: { ideal: 1280 }, 
          height: { ideal: 720 } 
        }, 
        audio: false 
      };
      
      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(newStream);
      setIsCameraActive(true);
      triggerHaptic('light');
    } catch (err: any) {
      console.error("Camera access error:", err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        alert("Camera access denied. Check your privacy settings!");
      } else {
        alert("Camera failed to start. Ensure no other app is using it.");
      }
    }
  };

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    setStream(null);
    setIsCameraActive(false);
    setCapturedImage(null);
  }, [stream]);

  const capturePhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Trigger visual and physical feedback
      setShowFlash(true);
      triggerHaptic('medium');
      setTimeout(() => setShowFlash(false), 150);

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Handle mirroring for front-facing camera
        ctx.save();
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.restore();

        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        setCapturedImage(dataUrl);
      }
    }
  };

  const confirmPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (capturedImage) {
      triggerHaptic('success');
      onImageSelected(capturedImage);
      stopCamera();
    }
  };

  const retakePhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCapturedImage(null);
    triggerHaptic('light');
  };

  useEffect(() => {
    if (isCameraActive && videoRef.current && stream && !capturedImage) {
      videoRef.current.srcObject = stream;
    }
  }, [isCameraActive, stream, capturedImage]);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const triggerFileUpload = () => {
    if (!isCameraActive) {
      fileInputRef.current?.click();
    }
  };

  return (
    <div className={`relative w-full aspect-[4/3] rounded-[32px] overflow-hidden transition-all duration-500 shadow-2xl ${
        currentImage || isCameraActive ? 'border-2 border-sky-500/50' : 'border-2 border-white/10 bg-white/5'
      }`}
    >
      {isCameraActive ? (
        <div className="relative w-full h-full bg-black">
          {capturedImage ? (
            /* --- REVIEW STATE --- */
            <div className="relative w-full h-full animate-slide-up flex flex-col items-center">
              <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
              
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20"></div>
              
              <div className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-6 px-8 z-20">
                <div className="text-center">
                  <h3 className="text-white font-bangers text-2xl tracking-widest drop-shadow-lg">GENIE READY?</h3>
                  <p className="text-[9px] text-white/60 font-black uppercase tracking-[0.3em] mt-1">Review your capture</p>
                </div>
                
                <div className="flex w-full gap-4">
                  <button 
                    onClick={retakePhoto}
                    className="flex-1 h-16 bg-white/10 backdrop-blur-xl text-white rounded-[24px] font-black text-[10px] uppercase tracking-widest border border-white/20 active:scale-95 transition-all shadow-xl"
                  >
                    Retake
                  </button>
                  <button 
                    onClick={confirmPhoto}
                    className="flex-1 h-16 bg-sky-500 text-white rounded-[24px] font-black text-[10px] uppercase tracking-widest shadow-[0_10px_30px_rgba(14,165,233,0.4)] active:scale-95 transition-all"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* --- CAPTURE STATE --- */
            <>
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted
                className="w-full h-full object-cover scale-x-[-1]" 
              />
              
              {/* Shutter Flash Animation */}
              <div className={`absolute inset-0 bg-white z-[60] transition-opacity duration-150 pointer-events-none ${showFlash ? 'opacity-100' : 'opacity-0'}`} />
              
              {/* Camera Overlays */}
              <div className="absolute inset-0 border-[20px] border-black/10 pointer-events-none">
                <div className="w-full h-full border border-white/10 flex items-center justify-center">
                  <div className="w-3/4 h-3/4 border border-white/5 rounded-2xl" />
                </div>
              </div>

              <div className="absolute bottom-8 left-0 right-0 flex justify-center items-center gap-12 z-10 px-6">
                <button 
                  onClick={(e) => { e.stopPropagation(); stopCamera(); }}
                  className="w-14 h-14 bg-black/40 backdrop-blur-md text-white rounded-full flex items-center justify-center active:scale-90 border border-white/10"
                >
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                
                <button 
                  onClick={capturePhoto}
                  className="relative group active:scale-90 transition-transform"
                >
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center p-1 shadow-2xl">
                    <div className="w-full h-full border-2 border-slate-200 rounded-full flex items-center justify-center">
                      <div className="w-14 h-14 bg-sky-500 rounded-full shadow-inner" />
                    </div>
                  </div>
                </button>

                <div className="w-14 h-14 invisible" />
              </div>
            </>
          )}
        </div>
      ) : currentImage ? (
        /* --- PREVIEW STATE (Post-Select) --- */
        <div className="relative w-full h-full group bg-slate-900 flex items-center justify-center">
          <img src={currentImage} alt="Preview" className="max-w-full max-h-full object-contain p-4" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
             <div className="flex gap-4 translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
               <button onClick={startCamera} className="bg-sky-500 text-white p-5 rounded-[24px] shadow-2xl active:scale-90 transition-all border border-sky-400/30">
                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /></svg>
               </button>
               <button onClick={triggerFileUpload} className="bg-white text-slate-900 p-5 rounded-[24px] shadow-2xl active:scale-90 transition-all">
                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
               </button>
             </div>
          </div>
        </div>
      ) : (
        /* --- IDLE STATE --- */
        <div onClick={triggerFileUpload} className="h-full flex flex-col items-center justify-center gap-6 cursor-pointer active:bg-white/5 transition-colors p-8">
          <div className="relative">
            <div className="w-24 h-24 bg-sky-500/10 text-sky-500 rounded-[40px] flex items-center justify-center border border-sky-500/10 shadow-inner">
              <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
            <div className="absolute -top-2 -right-2 w-8 h-8 bg-sky-500 rounded-full flex items-center justify-center text-white text-lg animate-bounce shadow-lg">✨</div>
          </div>
          <div className="text-center space-y-2">
            <p className="font-black uppercase tracking-[0.25em] text-sm text-slate-100">Upload Screenshot</p>
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-[0.35em]">Import your canvas from gallery</p>
          </div>
          
          <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          
          <button 
            onClick={startCamera} 
            className="w-full py-4 bg-slate-900 text-sky-400 border border-sky-500/20 rounded-[20px] text-[10px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all hover:bg-slate-800"
          >
            Launch Lens
          </button>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
      <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
    </div>
  );
};
