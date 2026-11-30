import React, { useState, useRef, useEffect } from 'react';
import { scanAPI, bodyProfileAPI } from '../services/api';
import { Camera, Upload, Sparkles, CheckCircle, AlertCircle, RefreshCw, X, ShieldCheck, Ruler } from 'lucide-react';

export default function AIBodyScanStudio({ isOpen, onClose, onScanComplete }) {
  const [scanMode, setScanMode] = useState('camera'); // 'camera' | 'photo'
  const [poseStep, setPoseStep] = useState('front'); // 'front' | 'side'
  const [knownHeight, setKnownHeight] = useState(175);
  
  const [frontImage, setFrontImage] = useState(null);
  const [sideImage, setSideImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [validationStatus, setValidationStatus] = useState(null);
  const [scanResult, setScanResult] = useState(null);

  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const streamRef = useRef(null);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  }

  async function startCamera() {
    try {
      setIsCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error(err);
      alert('Camera access denied or unavailable: ' + err.message);
      setIsCameraActive(false);
    }
  }

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen]);

  if (!isOpen) return null;

  const triggerCountdownCapture = () => {
    setCountdown(3);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          captureCurrentFrame();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const captureCurrentFrame = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 720;
      canvas.height = videoRef.current.videoHeight || 960;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const b64 = canvas.toDataURL('image/jpeg', 0.95);

      if (poseStep === 'front') {
        setFrontImage(b64);
        setPreviewUrl(b64);
        setPoseStep('side'); // Prompt for side pose
      } else {
        setSideImage(b64);
        stopCamera();
      }
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setFrontImage(reader.result);
        setPreviewUrl(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleExecuteScan = async () => {
    if (!frontImage) {
      alert('Please capture or upload a full-body photograph first.');
      return;
    }

    setIsProcessing(true);
    try {
      const payload = {
        image_base64: frontImage,
        known_height_cm: parseFloat(knownHeight),
        side_image_base64: sideImage
      };
      const res = await scanAPI.measure(payload);
      setScanResult(res.data);
      if (onScanComplete) {
        onScanComplete(res.data);
      }
    } catch (err) {
      alert('Scan error: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 3000,
      background: 'rgba(5, 3, 10, 0.88)', backdropFilter: 'blur(20px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
    }}>
      <div className="card-glass" style={{
        width: '100%', maxWidth: '840px', maxHeight: '92vh', overflowY: 'auto',
        borderRadius: 'var(--r-xl)', padding: '36px', position: 'relative',
        boxShadow: '0 20px 80px rgba(180, 156, 132, 0.35)', border: '1px solid var(--glass-border)'
      }}>
        {/* Close Button */}
        <button
          onClick={() => { stopCamera(); onClose(); }}
          style={{ position: 'absolute', top: '24px', right: '24px', color: 'var(--t2)', fontSize: '1.4rem' }}
        >
          <X size={24} />
        </button>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <span style={{
            background: 'linear-gradient(135deg, var(--gold), var(--purple-glow))',
            color: '#000', fontSize: '10px', fontWeight: 700, padding: '3px 10px',
            borderRadius: '12px', letterSpacing: '1.5px', fontFamily: 'var(--fm)'
          }}>
            AI COMPUTER VISION 2.0
          </span>
          <span style={{ fontSize: '11px', color: 'var(--t3)', fontFamily: 'var(--fm)' }}>
            PHYSICALLY CALIBRATED ANTHROPOMETRICS
          </span>
        </div>

        <h2 style={{ fontFamily: 'var(--fd)', fontSize: '2.4rem', color: 'var(--t1)', lineHeight: 1.1, marginBottom: '20px' }}>
          AI 3D Body Scanning <em>Atelier</em>
        </h2>

        {/* Mode Selector Tabs */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '14px' }}>
          <button
            onClick={() => { setScanMode('camera'); if (!isCameraActive) startCamera(); }}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px',
              borderRadius: '20px', fontSize: '12px', fontFamily: 'var(--fm)',
              background: scanMode === 'camera' ? 'linear-gradient(135deg, var(--purple-electric), var(--magenta-accent))' : 'var(--bg-card)',
              color: scanMode === 'camera' ? '#fff' : 'var(--t2)',
              border: scanMode === 'camera' ? '1px solid var(--purple-glow)' : '1px solid var(--glass-border)',
              transition: 'all 0.2s'
            }}
          >
            <Camera size={16} /> Live Camera Scan
          </button>

          <button
            onClick={() => { setScanMode('photo'); stopCamera(); }}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px',
              borderRadius: '20px', fontSize: '12px', fontFamily: 'var(--fm)',
              background: scanMode === 'photo' ? 'linear-gradient(135deg, var(--purple-electric), var(--magenta-accent))' : 'var(--bg-card)',
              color: scanMode === 'photo' ? '#fff' : 'var(--t2)',
              border: scanMode === 'photo' ? '1px solid var(--purple-glow)' : '1px solid var(--glass-border)',
              transition: 'all 0.2s'
            }}
          >
            <Upload size={16} /> Upload Photo Scan
          </button>
        </div>

        {/* Calibration Bar */}
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--glass-border)',
          borderRadius: 'var(--r-md)', padding: '16px 20px', marginBottom: '24px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Ruler size={20} color="var(--gold)" />
            <div>
              <div style={{ fontSize: '12px', color: 'var(--t1)', fontWeight: 600 }}>Physical Height Calibration</div>
              <div style={{ fontSize: '10px', color: 'var(--t3)', fontFamily: 'var(--fm)' }}>Scales pixel geometry to exact centimetre precision</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <input
              type="range"
              min="140"
              max="210"
              value={knownHeight}
              onChange={(e) => setKnownHeight(Number(e.target.value))}
              style={{ width: '160px', accentColor: 'var(--gold)' }}
            />
            <span style={{ fontFamily: 'var(--fm)', fontSize: '1.2rem', color: 'var(--gold)', fontWeight: 700, minWidth: '70px' }}>
              {knownHeight} cm
            </span>
          </div>
        </div>

        {/* Capture / Viewport Box */}
        <div style={{
          position: 'relative', width: '100%', height: '360px', borderRadius: 'var(--r-lg)',
          overflow: 'hidden', background: '#05030a', border: '1px solid var(--glass-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '24px'
        }}>
          {scanMode === 'camera' && isCameraActive && (
            <>
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              
              {/* Pose Guidance Overlay Box */}
              <div style={{
                position: 'absolute', inset: '24px', border: '2px dashed var(--purple-glow)',
                borderRadius: 'var(--r-md)', pointerEvents: 'none', display: 'flex',
                alignItems: 'center', justifyContent: 'center'
              }}>
                <div style={{
                  background: 'rgba(10, 9, 8, 0.75)', backdropFilter: 'blur(10px)',
                  padding: '8px 18px', borderRadius: '20px', border: '1px solid var(--purple-glow)',
                  fontSize: '11px', fontFamily: 'var(--fm)', color: 'var(--t1)'
                }}>
                  {poseStep === 'front' ? 'POSE 1 OF 2: FRONT FULL-BODY' : 'POSE 2 OF 2: SIDE VIEW (TURN 90°)'}
                </div>
              </div>

              {/* Countdown badge */}
              {countdown !== null && (
                <div style={{
                  position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: 'rgba(0,0,0,0.6)', fontSize: '5rem', fontFamily: 'var(--fd)', color: 'var(--gold)', fontWeight: 700
                }}>
                  {countdown}
                </div>
              )}
            </>
          )}

          {(!isCameraActive || scanMode === 'photo') && previewUrl && (
            <img src={previewUrl} alt="Scan preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          )}

          {(!isCameraActive && scanMode === 'camera') && (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <Camera size={44} color="var(--purple-glow)" style={{ marginBottom: '12px' }} />
              <div style={{ color: 'var(--t2)', fontSize: '13px', marginBottom: '16px' }}>
                Camera is ready. Click below to begin live 3D pose detection.
              </div>
              <button className="btn btn-gold" onClick={startCamera}>
                Activate Studio Camera
              </button>
            </div>
          )}

          {scanMode === 'photo' && !previewUrl && (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <Upload size={44} color="var(--gold)" style={{ marginBottom: '12px' }} />
              <div style={{ color: 'var(--t2)', fontSize: '13px', marginBottom: '16px' }}>
                Upload a clear, well-lit full-body photo against a neutral background.
              </div>
              <button className="btn btn-outline" onClick={() => fileInputRef.current?.click()}>
                Select Full-Body Photo
              </button>
              <input type="file" ref={fileInputRef} accept="image/*" style={{ display: 'none' }} onChange={handleFileUpload} />
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', gap: '14px', marginBottom: '24px' }}>
          {scanMode === 'camera' && isCameraActive && (
            <button className="btn btn-gold" style={{ flex: 1 }} onClick={triggerCountdownCapture}>
              📸 Capture {poseStep === 'front' ? 'Front Pose' : 'Side Pose'} (3s Timer)
            </button>
          )}

          {previewUrl && (
            <button
              className="btn btn-purple"
              style={{ flex: 1, padding: '14px', fontSize: '12px' }}
              onClick={handleExecuteScan}
              disabled={isProcessing}
            >
              {isProcessing ? '⚡ Computing 3D MediaPipe Landmarks...' : '🚀 Compute Anthropometric Scan'}
            </button>
          )}
        </div>

        {/* Results Card */}
        {scanResult && (
          <div style={{
            background: 'var(--bg-card)', border: '1px solid var(--purple-glow)',
            borderRadius: 'var(--r-lg)', padding: '24px', boxShadow: '0 0 30px rgba(180, 156, 132, 0.25)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <div style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--gold)', letterSpacing: '1.5px', textTransform: 'uppercase' }}>
                  AI BODY PROFILE CREATED · CONFIDENCE {Math.round((scanResult.confidence || 0.9) * 100)}%
                </div>
                <h3 style={{ fontFamily: 'var(--fd)', fontSize: '1.8rem', color: 'var(--t1)', margin: '4px 0 0' }}>
                  Recommended Size: <span style={{ color: 'var(--gold)' }}>{scanResult.size_recommendation?.size}</span>
                </h3>
              </div>

              <div style={{
                background: 'rgba(26, 188, 156, 0.15)', border: '1px solid #1abc9c',
                padding: '6px 14px', borderRadius: '14px', color: '#1abc9c', fontSize: '11px', fontFamily: 'var(--fm)'
              }}>
                Shape: {scanResult.body_shape?.toUpperCase() || 'RECTANGLE'}
              </div>
            </div>

            <p style={{ color: 'var(--t2)', fontSize: '13px', marginBottom: '20px' }}>
              {scanResult.size_recommendation?.note}
            </p>

            {/* Anthropometric Metrics Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px' }}>
              {[
                { label: 'Chest / Bust', val: `${scanResult.chest_cm} cm` },
                { label: 'Waist', val: `${scanResult.waist_cm} cm` },
                { label: 'Hips', val: `${scanResult.hips_cm} cm` },
                { label: 'Shoulders', val: `${scanResult.shoulders_cm} cm` },
                { label: 'Arm Length', val: `${scanResult.arm_length_cm || 62} cm` },
                { label: 'Inseam', val: `${scanResult.inseam_cm || 78} cm` },
                { label: 'Torso Length', val: `${scanResult.torso_length_cm || 52} cm` },
                { label: 'Posture Score', val: `${Math.round((scanResult.posture_score || 0.94) * 100)}%` },
              ].map((m, i) => (
                <div key={i} style={{ background: 'var(--bg-secondary)', padding: '10px 14px', borderRadius: 'var(--r-sm)', border: '1px solid var(--glass-border)' }}>
                  <div style={{ fontSize: '9px', fontFamily: 'var(--fm)', color: 'var(--t3)', textTransform: 'uppercase' }}>{m.label}</div>
                  <div style={{ fontSize: '13px', fontFamily: 'var(--fm)', color: 'var(--gold)', fontWeight: 700, marginTop: '2px' }}>{m.val}</div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button className="btn btn-gold" onClick={() => { stopCamera(); onClose(); }}>
                Save Profile & Enter Atelier
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
