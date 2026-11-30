import React, { useState, useRef } from 'react';
import { scanAPI } from '../services/api';

export default function SkinToneModal({ isOpen, onClose, onSkinToneDetected }) {
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [isWebcamActive, setIsWebcamActive] = useState(false);

  const videoRef = useRef(null);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setSelectedImage(reader.result);
        setPreviewUrl(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const startWebcam = async () => {
    setIsWebcamActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert('Camera access denied: ' + err.message);
      setIsWebcamActive(false);
    }
  };

  const captureWebcam = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const b64 = canvas.toDataURL('image/jpeg');
      setSelectedImage(b64);
      setPreviewUrl(b64);

      if (videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach((track) => track.stop());
      }
      setIsWebcamActive(false);
    }
  };

  const handleDetectSkin = async () => {
    if (!selectedImage) {
      alert('Please upload a face/body photo or capture using your camera first.');
      return;
    }
    setLoading(true);
    try {
      const res = await scanAPI.skinTone({ image_base64: selectedImage });
      setResult(res.data);
      if (onSkinToneDetected) onSkinToneDetected(res.data);
    } catch (err) {
      alert('Skin tone error: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,0.85)',
      backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px'
    }}>
      <div className="card-glass" style={{ width: '100%', maxWidth: '540px', padding: '32px', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', color: 'var(--t2)', fontSize: '1.2rem' }}>✕</button>

        <div className="section-label">OPENCV SKIN SCANNER</div>
        <h2 style={{ fontFamily: 'var(--fd)', fontSize: '1.8rem', color: 'var(--t1)', marginBottom: '16px' }}>Skin Tone & Color Palette Detector</h2>

        {/* Upload options */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
          <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => fileInputRef.current?.click()}>
            📁 Upload Face Photo
          </button>
          <input type="file" ref={fileInputRef} accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />

          <button className="btn btn-outline" style={{ flex: 1 }} onClick={startWebcam}>
            📷 Use Camera
          </button>
        </div>

        {/* Webcam View */}
        {isWebcamActive && (
          <div style={{ marginBottom: '20px', textAlign: 'center' }}>
            <video ref={videoRef} autoPlay playsInline style={{ width: '100%', borderRadius: '8px', border: '2px solid var(--gold)' }} />
            <button className="btn btn-gold" style={{ marginTop: '12px', width: '100%' }} onClick={captureWebcam}>
              📸 Capture Photo
            </button>
          </div>
        )}

        {/* Image Preview */}
        {previewUrl && !isWebcamActive && (
          <div style={{ marginBottom: '20px', textAlign: 'center' }}>
            <img src={previewUrl} alt="Skin scan preview" style={{ maxHeight: '240px', borderRadius: '8px', border: '1px solid var(--gold-dim)', objectFit: 'contain' }} />
          </div>
        )}

        <button className="btn btn-gold" style={{ width: '100%' }} onClick={handleDetectSkin} disabled={loading}>
          {loading ? 'Analyzing Skin Pixels in YCrCb & HSV...' : 'Analyze Skin Tone'}
        </button>

        {result && (
          <div style={{ marginTop: '24px', background: 'var(--s2)', padding: '20px', borderRadius: '8px', border: '1px solid var(--gold)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: result.hex_color, border: '2px solid #fff', boxShadow: '0 0 10px rgba(255,255,255,0.3)' }} />
              <div>
                <h4 style={{ color: 'var(--gold)', textTransform: 'capitalize', fontSize: '1.2rem' }}>Tone: {result.tone}</h4>
                <div style={{ fontSize: '12px', color: 'var(--t2)', fontFamily: 'var(--fm)' }}>Extracted Hex: {result.hex_color}</div>
              </div>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--t2)', marginBottom: '16px' }}>{result.tip}</p>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--gold)', letterSpacing: '1px', marginBottom: '8px', fontFamily: 'var(--fm)' }}>RECOMMENDED COLOR PALETTE:</div>
              <div style={{ display: 'flex', gap: '10px' }}>
                {result.palette?.map((c, i) => (
                  <div key={i} style={{ width: '32px', height: '32px', borderRadius: '6px', background: c, border: '1px solid rgba(255,255,255,0.2)' }} title={c} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
