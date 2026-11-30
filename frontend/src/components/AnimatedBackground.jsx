import React, { useEffect, useRef } from 'react';

export default function AnimatedBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let animationFrameId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Floating Silk Waves Parameters
    let time = 0;

    // Glowing Stardust Particles
    const stardust = Array.from({ length: 45 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2 + 0.8,
      speedY: -(Math.random() * 0.3 + 0.1),
      speedX: (Math.random() - 0.5) * 0.2,
      opacity: Math.random() * 0.6 + 0.2,
      pulseSpeed: Math.random() * 0.02 + 0.01,
      phase: Math.random() * Math.PI * 2,
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      time += 0.008;

      // 1. Draw Liquid Silk Waves (Floating Sheer Champagne & Bronze Curves)
      const waveConfigs = [
        { color1: 'rgba(180, 156, 132, 0.10)', color2: 'rgba(108, 84, 60, 0.04)', amplitude: 90, wavelength: 0.0018, speed: 0.8, yOffset: 0.25 },
        { color1: 'rgba(205, 181, 150, 0.08)', color2: 'rgba(180, 156, 132, 0.03)', amplitude: 120, wavelength: 0.0012, speed: -0.6, yOffset: 0.5 },
        { color1: 'rgba(108, 84, 60, 0.12)', color2: 'rgba(28, 24, 18, 0.06)', amplitude: 80, wavelength: 0.0022, speed: 1.1, yOffset: 0.75 },
        { color1: 'rgba(138, 114, 96, 0.10)', color2: 'rgba(205, 181, 150, 0.04)', amplitude: 140, wavelength: 0.0014, speed: -0.9, yOffset: 0.85 }
      ];

      waveConfigs.forEach((wave) => {
        ctx.beginPath();
        const baseBaseY = height * wave.yOffset;

        ctx.moveTo(0, baseBaseY);

        for (let x = 0; x <= width; x += 15) {
          const y = baseBaseY +
            Math.sin(x * wave.wavelength + time * wave.speed) * wave.amplitude +
            Math.cos(x * wave.wavelength * 0.5 + time * wave.speed * 0.7) * (wave.amplitude * 0.4);
          ctx.lineTo(x, y);
        }

        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, baseBaseY - wave.amplitude, width, baseBaseY + wave.amplitude);
        grad.addColorStop(0, wave.color1);
        grad.addColorStop(1, wave.color2);
        ctx.fillStyle = grad;
        ctx.fill();
      });

      // 2. Draw Soft Stardust Particles (Floating Golden & Amethyst Luminescence)
      stardust.forEach((p) => {
        p.phase += p.pulseSpeed;
        p.x += p.speedX;
        p.y += p.speedY;

        if (p.y < 0) p.y = height;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;

        const currentOpacity = p.opacity * (0.6 + Math.sin(p.phase) * 0.4);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(205, 181, 150, ${currentOpacity})`;
        ctx.shadowBlur = 12;
        ctx.shadowColor = 'rgba(180, 156, 132, 0.65)';
        ctx.fill();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
      <style>{`
        @keyframes ambientNebulaPulse {
          0% { transform: scale(1) translate(0, 0); opacity: 0.4; }
          50% { transform: scale(1.15) translate(40px, -30px); opacity: 0.65; }
          100% { transform: scale(1) translate(0, 0); opacity: 0.4; }
        }
      `}</style>

      {/* Warm Champagne Spotlight Glow */}
      <div style={{
        position: 'absolute', width: '1000px', height: '1000px', borderRadius: '50%',
        top: '10%', left: '15%',
        background: 'radial-gradient(circle, rgba(180, 156, 132, 0.16) 0%, rgba(108, 84, 60, 0.08) 50%, transparent 70%)',
        filter: 'blur(90px)', animation: 'ambientNebulaPulse 18s ease-in-out infinite'
      }} />

      {/* Liquid Silk Wave Canvas */}
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
    </div>
  );
}
