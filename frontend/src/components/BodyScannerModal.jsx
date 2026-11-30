import React, { useState, useRef } from 'react';
import { scanAPI } from '../services/api';

export default function BodyScannerModal({ isOpen, onClose, onScanComplete }) {
  const [height, setHeight] = useState(175);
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
      alert('Camera access denied or unavailable: ' + err.message);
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

      // Stop webcam tracks
      if (videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach((track) => track.stop());
      }
      setIsWebcamActive(false);
    }
  };

  const handleRunScan = async () => {
    if (!selectedImage) {
      alert('Please upload a photo or capture an image using your camera first.');
      return;
    }
    setLoading(true);
    try {
      const res = await scanAPI.measure({ image_base64: selectedImage, known_height_cm: height });
      setResult(res.data);
      if (onScanComplete) onScanComplete(res.data);
    } catch (err) {
      alert('Scan error: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,0.85)',
      backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px'
    }}>
      <div className="card-glass" style={{ width: '100%', maxWidth: '580px', padding: '32px', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '16px', right: '16px', color: 'var(--t2)', fontSize: '1.2rem' }}>✕</button>

        <div className="section-label">REAL MEDIAPIPE BODY SCANNER</div>
        <h2 style={{ fontFamily: 'var(--fd)', fontSize: '1.8rem', color: 'var(--t1)', marginBottom: '16px' }}>AI 3D Pose & Measurement Engine</h2>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '12px', color: 'var(--t2)', marginBottom: '8px' }}>Your Height (cm)</label>
          <input
            type="number"
            value={height}
            onChange={(e) => setHeight(parseFloat(e.target.value))}
            style={{ width: '100%', background: 'var(--s2)', border: '1px solid var(--s4)', color: 'var(--t1)', padding: '10px', borderRadius: '4px' }}
          />
        </div>

        {/* Input Methods: File Upload or Camera */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
          <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => fileInputRef.current?.click()}>
            📁 Upload Photo
          </button>
          <input type="file" ref={fileInputRef} accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />

          <button className="btn btn-outline" style={{ flex: 1 }} onClick={startWebcam}>
            📷 Use Camera
          </button>
        </div>

        {/* Webcam View */}
        {isWebcamActive && (
          <div style={{ marginBottom: '20px', textCenter: 'center' }}>
            <video ref={videoRef} autoPlay playsInline style={{ width: '100%', borderRadius: '8px', border: '2px solid var(--gold)' }} />
            <button className="btn btn-gold" style={{ marginTop: '12px', width: '100%' }} onClick={captureWebcam}>
              📸 Capture Photo
            </button>
          </div>
        )}

        {/* Image Preview */}
        {previewUrl && !isWebcamActive && (
          <div style={{ marginBottom: '20px', textAlign: 'center' }}>
            <img src={previewUrl} alt="Scan preview" style={{ maxHeight: '240px', borderRadius: '8px', border: '1px solid var(--gold-dim)', objectFit: 'contain' }} />
          </div>
        )}

        <button className="btn btn-gold" style={{ width: '100%' }} onClick={handleRunScan} disabled={loading}>
          {loading ? 'Processing MediaPipe Landmarks...' : 'Initiate AI Body Scan'}
        </button>

        {result && (
          <div style={{ marginTop: '24px', background: 'var(--s2)', padding: '20px', borderRadius: '8px', border: '1px solid var(--gold)' }}>
            <h4 style={{ color: 'var(--gold)', marginBottom: '8px', fontSize: '1.2rem' }}>
              Recommended Size: {result.size_recommendation?.size} ({result.size_recommendation?.confidence}%)
            </h4>
            <p style={{ fontSize: '13px', color: 'var(--t2)', marginBottom: '16px' }}>{result.size_recommendation?.note}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px', color: 'var(--t1)', fontFamily: 'var(--fm)' }}>
              <div>Chest: <strong>{result.chest_cm} cm</strong></div>
              <div>Waist: <strong>{result.waist_cm} cm</strong></div>
              <div>Hips: <strong>{result.hips_cm} cm</strong></div>
              <div>Shoulders: <strong>{result.shoulders_cm} cm</strong></div>
              <div>Body Type: <strong style={{ color: 'var(--gold)', textTransform: 'capitalize' }}>{result.body_type}</strong></div>
              <div>Engine: <strong>{result.method}</strong></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
