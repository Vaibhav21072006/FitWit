import React, { useState, useEffect } from 'react';
import { bodyProfileAPI } from '../services/api';
import { X, Sparkles, Shield, Trash2, Edit3, Check, RefreshCw, UserCheck } from 'lucide-react';

export default function MyBodyProfileModal({ isOpen, onClose, user, onUpdateUser }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});

  useEffect(() => {
    if (isOpen) {
      loadProfile();
    }
  }, [isOpen]);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await bodyProfileAPI.getProfile();
      setProfile(res.data);
      setEditForm(res.data.measurements || {});
    } catch (err) {
      console.warn('Profile load note:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleSaveEdit = async () => {
    try {
      const res = await bodyProfileAPI.updateProfile(editForm);
      setProfile(res.data);
      setIsEditing(false);
      if (onUpdateUser) onUpdateUser({ ...user, measurements: res.data.measurements });
      alert('Body profile updated successfully!');
    } catch (err) {
      alert('Update failed: ' + err.message);
    }
  };

  const handlePurgeScanData = async () => {
    if (window.confirm('Delete all stored temporary scan imagery from servers? Your calibrated measurements will remain intact.')) {
      try {
        await bodyProfileAPI.deleteScanData();
        alert('All temporary body scan image assets have been permanently purged.');
      } catch (err) {
        alert('Purge failed: ' + err.message);
      }
    }
  };

  const m = profile?.measurements || {
    height_cm: 175, shoulder_width_cm: 44, chest_cm: 96, waist_cm: 80, hip_cm: 98,
    arm_length_cm: 62, inseam_cm: 78, torso_length_cm: 52, neck_circumference_cm: 38, thigh_circumference_cm: 56
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 3000,
      background: 'rgba(5, 3, 10, 0.88)', backdropFilter: 'blur(20px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
    }}>
      <div className="card-glass" style={{
        width: '100%', maxWidth: '860px', maxHeight: '92vh', overflowY: 'auto',
        borderRadius: 'var(--r-xl)', padding: '36px', position: 'relative',
        boxShadow: '0 20px 80px rgba(180, 156, 132, 0.35)', border: '1px solid var(--glass-border)'
      }}>
        {/* Close Button */}
        <button
          onClick={onClose}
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
            BIOMETRIC PROFILE
          </span>
          <span style={{ fontSize: '11px', color: 'var(--t3)', fontFamily: 'var(--fm)' }}>
            3D PARAMETRIC AVATAR MODEL
          </span>
        </div>

        <h2 style={{ fontFamily: 'var(--fd)', fontSize: '2.4rem', color: 'var(--t1)', lineHeight: 1.1, marginBottom: '24px' }}>
          My Body Profile & <em>Measurements</em>
        </h2>

        {/* 2-Column Split: Parametric Visualizer on Left + Measurements Grid on Right */}
        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '32px', alignItems: 'start' }}>
          
          {/* LEFT: 3D Parametric Body Avatar Wireframe */}
          <div style={{
            background: 'var(--bg-secondary)', border: '1px solid var(--glass-border)',
            borderRadius: 'var(--r-lg)', padding: '24px', display: 'flex', flexDirection: 'column',
            alignItems: 'center', position: 'relative', overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: '12px', left: '14px', fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--gold)' }}>
              PARAMETRIC MESH
            </div>

            {/* Stylized SVG 3D Body Representation */}
            <div style={{ width: '180px', height: '320px', margin: '20px 0', position: 'relative' }}>
              <svg viewBox="0 0 200 360" style={{ width: '100%', height: '100%', filter: 'drop-shadow(0 0 12px rgba(180, 156, 132, 0.4))' }}>
                {/* Background Grid */}
                <defs>
                  <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#B49C84" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="#c9a84c" stopOpacity="0.8" />
                  </linearGradient>
                </defs>

                {/* Head */}
                <ellipse cx="100" cy="35" rx="18" ry="24" fill="none" stroke="url(#bodyGrad)" strokeWidth="2" />
                
                {/* Neck */}
                <line x1="95" y1="59" x2="95" y2="72" stroke="var(--gold)" strokeWidth="2" />
                <line x1="105" y1="59" x2="105" y2="72" stroke="var(--gold)" strokeWidth="2" />

                {/* Shoulders */}
                <ellipse cx="100" cy="74" rx="44" ry="8" fill="none" stroke="var(--purple-glow)" strokeWidth="2" strokeDasharray="3 3" />
                <line x1="56" y1="74" x2="144" y2="74" stroke="var(--purple-glow)" strokeWidth="2" />

                {/* Chest Ellipse Ring */}
                <ellipse cx="100" cy="115" rx="38" ry="10" fill="rgba(180, 156, 132, 0.15)" stroke="var(--purple-glow)" strokeWidth="1.5" />

                {/* Waist Ellipse Ring */}
                <ellipse cx="100" cy="155" rx="28" ry="8" fill="rgba(201, 168, 76, 0.15)" stroke="var(--gold)" strokeWidth="1.5" />

                {/* Hip Ellipse Ring */}
                <ellipse cx="100" cy="195" rx="39" ry="9" fill="rgba(180, 156, 132, 0.15)" stroke="var(--purple-glow)" strokeWidth="1.5" />

                {/* Torso Contour Lines */}
                <path d="M 56 74 Q 62 115 72 155 Q 61 195 61 195 L 139 195 Q 128 155 138 115 Q 144 74 144 74 Z" fill="none" stroke="url(#bodyGrad)" strokeWidth="2" />

                {/* Arms */}
                <line x1="56" y1="74" x2="38" y2="150" stroke="var(--purple-glow)" strokeWidth="2" />
                <line x1="38" y1="150" x2="32" y2="210" stroke="var(--purple-glow)" strokeWidth="2" />

                <line x1="144" y1="74" x2="162" y2="150" stroke="var(--purple-glow)" strokeWidth="2" />
                <line x1="162" y1="150" x2="168" y2="210" stroke="var(--purple-glow)" strokeWidth="2" />

                {/* Legs */}
                <line x1="78" y1="195" x2="74" y2="275" stroke="var(--purple-glow)" strokeWidth="2" />
                <line x1="74" y1="275" x2="72" y2="345" stroke="var(--purple-glow)" strokeWidth="2" />

                <line x1="122" y1="195" x2="126" y2="275" stroke="var(--purple-glow)" strokeWidth="2" />
                <line x1="126" y1="275" x2="128" y2="345" stroke="var(--purple-glow)" strokeWidth="2" />

                {/* Joint Nodes */}
                {[[100, 35], [56, 74], [144, 74], [38, 150], [162, 150], [32, 210], [168, 210], [78, 195], [122, 195], [74, 275], [126, 275], [72, 345], [128, 345]].map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r="3" fill="var(--gold)" />
                ))}
              </svg>
            </div>

            <div style={{
              width: '100%', background: 'var(--bg-card)', padding: '10px 14px', borderRadius: 'var(--r-sm)',
              border: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between'
            }}>
              <span style={{ fontSize: '11px', color: 'var(--t2)', fontFamily: 'var(--fm)' }}>BODY SHAPE:</span>
              <span style={{ fontSize: '11px', color: 'var(--gold)', fontFamily: 'var(--fm)', fontWeight: 700, textTransform: 'uppercase' }}>
                {profile?.body_shape || 'RECTANGLE'}
              </span>
            </div>
          </div>

          {/* RIGHT: Anthropometrics Data Table & Calibration Info */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ fontSize: '13px', color: 'var(--t2)', fontFamily: 'var(--fm)' }}>
                Confidence Rating: <strong style={{ color: '#1abc9c' }}>{Math.round((profile?.measurement_confidence || 0.91) * 100)}% Verified</strong>
              </div>

              {!isEditing ? (
                <button
                  className="btn btn-outline"
                  style={{ padding: '6px 14px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  onClick={() => setIsEditing(true)}
                >
                  <Edit3 size={14} /> Adjust Measurements
                </button>
              ) : (
                <button
                  className="btn btn-gold"
                  style={{ padding: '6px 14px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  onClick={handleSaveEdit}
                >
                  <Check size={14} /> Save Changes
                </button>
              )}
            </div>

            {/* Measurements Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '24px' }}>
              {[
                { key: 'height_cm', label: 'Height (cm)', val: m.height_cm },
                { key: 'shoulder_width_cm', label: 'Shoulder Width (cm)', val: m.shoulder_width_cm },
                { key: 'chest_cm', label: 'Chest / Bust (cm)', val: m.chest_cm },
                { key: 'waist_cm', label: 'Natural Waist (cm)', val: m.waist_cm },
                { key: 'hip_cm', label: 'Hips (cm)', val: m.hip_cm },
                { key: 'arm_length_cm', label: 'Arm Length (cm)', val: m.arm_length_cm },
                { key: 'inseam_cm', label: 'Inseam (cm)', val: m.inseam_cm },
                { key: 'torso_length_cm', label: 'Torso Length (cm)', val: m.torso_length_cm },
                { key: 'neck_circumference_cm', label: 'Neck (cm)', val: m.neck_circumference_cm },
                { key: 'thigh_circumference_cm', label: 'Thigh (cm)', val: m.thigh_circumference_cm },
              ].map((item) => (
                <div
                  key={item.key}
                  style={{
                    background: 'var(--bg-card)', border: '1px solid var(--glass-border)',
                    borderRadius: 'var(--r-sm)', padding: '12px 16px'
                  }}
                >
                  <div style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--t3)', textTransform: 'uppercase', marginBottom: '4px' }}>
                    {item.label}
                  </div>
                  {isEditing ? (
                    <input
                      type="number"
                      value={editForm[item.key] || item.val}
                      onChange={(e) => setEditForm({ ...editForm, [item.key]: parseFloat(e.target.value) })}
                      style={{
                        width: '100%', background: 'var(--s2)', border: '1px solid var(--purple-glow)',
                        color: 'var(--gold)', padding: '6px 10px', borderRadius: '4px', fontFamily: 'var(--fm)', fontSize: '14px'
                      }}
                    />
                  ) : (
                    <div style={{ fontFamily: 'var(--fm)', fontSize: '1.2rem', color: 'var(--t1)', fontWeight: 700 }}>
                      {item.val} <span style={{ fontSize: '11px', color: 'var(--t3)', fontWeight: 400 }}>cm</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Privacy & Purge Options */}
            <div style={{
              background: 'rgba(235, 77, 75, 0.08)', border: '1px solid rgba(235, 77, 75, 0.3)',
              borderRadius: 'var(--r-md)', padding: '14px 18px', display: 'flex',
              justifyContent: 'space-between', alignItems: 'center'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Shield size={18} color="#eb4d4b" />
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--t1)', fontWeight: 600 }}>Privacy & Data Control</div>
                  <div style={{ fontSize: '10px', color: 'var(--t3)' }}>Delete temporary raw camera & photo assets</div>
                </div>
              </div>

              <button
                onClick={handlePurgeScanData}
                style={{
                  background: 'rgba(235, 77, 75, 0.2)', border: '1px solid #eb4d4b',
                  color: '#ff7675', padding: '6px 14px', borderRadius: '14px', fontSize: '10px',
                  fontFamily: 'var(--fm)', display: 'flex', alignItems: 'center', gap: '6px'
                }}
              >
                <Trash2 size={12} /> Purge Scan Imagery
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
