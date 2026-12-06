import React, { useEffect, useRef, useState } from 'react';
import { ApiSettings, SaveSlotData } from '../types/game';
import { loadAllSaveSlots } from '../engine/saveManager';
import { KButton, KProportionalFrame } from './ui/RococoPrimitives';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

interface TitleScreenProps {
  apiSettings: ApiSettings;
  skipOpeningVideo?: boolean;
  onStartNewGame: () => void;
  onOpenLoad: () => void;
  onOpenSettings: () => void;
  onOpenGallery: () => void;
  onQuickContinue?: (latest: SaveSlotData) => void;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

const SESSION_KEY = 'entracte_opening_seen_v1';

export const TitleScreen: React.FC<TitleScreenProps> = ({
  apiSettings,
  skipOpeningVideo = false,
  onStartNewGame,
  onOpenLoad,
  onOpenSettings,
  onOpenGallery,
}) => {
  const canStart = Boolean(apiSettings.testedOk && apiSettings.apiKey.trim());
  const allSaves = Object.values(loadAllSaveSlots()).sort((a, b) => b.savedAt - a.savedAt);
  const latestSave = allSaves[0] || null;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const shouldSkipInit =
    skipOpeningVideo ||
    prefersReduced ||
    (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(SESSION_KEY) === '1');

  const [videoDone, setVideoDone] = useState(shouldSkipInit);
  const [menuVisible, setMenuVisible] = useState(shouldSkipInit);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const finishOpening = () => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setMenuVisible(true);
    setVideoDone(true);
  };

  // Skip opening animation cleanly on any click or keypress while video is active
  useEffect(() => {
    if (videoDone) return;
    const onKey = () => finishOpening();
    window.addEventListener('keydown', onKey, { once: true });
    return () => window.removeEventListener('keydown', onKey);
  }, [videoDone]);

  // Subtle gold dust motes drifting inside the right-to-left spotlight cone
  useEffect(() => {
    if (prefersReduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      canvas.width = parent ? parent.clientWidth : 1280;
      canvas.height = parent ? parent.clientHeight : 720;
    };
    resize();

    const motes: DustMote[] = Array.from({ length: 48 }, () => ({
      x: canvas.width * (0.12 + Math.random() * 0.72),
      y: canvas.height * (0.06 + Math.random() * 0.85),
      r: 0.9 + Math.random() * 1.9,
      vx: -0.14 + Math.random() * 0.28,
      vy: 0.1 + Math.random() * 0.24,
      alpha: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let tick = 0;
    const render = () => {
      tick += 0.02;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const m of motes) {
        m.x += m.vx + Math.sin(tick + m.phase) * 0.12;
        m.y += m.vy;
        if (m.y > canvas.height) {
          m.y = -4;
          m.x = canvas.width * (0.14 + Math.random() * 0.7);
        }
        if (m.x < 0) m.x = canvas.width;
        if (m.x > canvas.width) m.x = 0;
        const twinkle = m.alpha * (0.65 + 0.35 * Math.sin(tick * 2 + m.phase));
        ctx.fillStyle = `rgba(247, 224, 168, ${twinkle.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [prefersReduced]);

  return (
    <div
      onClick={!videoDone ? finishOpening : undefined}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        backgroundColor: '#171012',
        cursor: !videoDone ? 'pointer' : 'default',
      }}
    >
      {/* Resting stage backdrop */}
      <img
        src="./assets/title/title_stage.jpg"
        alt="凡尔赛小剧场空舞台"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
        }}
      />

      {/* Breathing golden spotlight beam + flickering footlights */}
      <div
        className="title-spotlight pointer-events-none"
        style={{
          position: 'absolute',
          inset: 0,
          mixBlendMode: 'screen',
          background:
            'radial-gradient(ellipse 46% 74% at 44% 58%, rgba(255, 224, 152, 0.36) 0%, rgba(201, 163, 94, 0.12) 48%, rgba(0, 0, 0, 0) 78%)',
        }}
      />
      <div
        className="title-candle-glow pointer-events-none"
        style={{
          position: 'absolute',
          bottom: '-6%',
          left: '16%',
          width: '52%',
          height: '28%',
          mixBlendMode: 'screen',
          background:
            'radial-gradient(ellipse at 50% 60%, rgba(255, 200, 118, 0.34) 0%, rgba(255, 180, 90, 0) 70%)',
        }}
      />

      {/* Ambient floating gold dust inside the beam */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: videoDone ? 0.9 : 0.25,
          transition: 'opacity 600ms ease',
        }}
      />

      {/* Subtle right vignette so playbill & gold logo read cleanly */}
      <div
        className="pointer-events-none"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(16, 10, 12, 0.08) 0%, rgba(16, 10, 12, 0.16) 52%, rgba(18, 10, 12, 0.56) 100%)',
        }}
      />

      {/* First-launch opening curtain & candle animation video */}
      {!videoDone && (
        <video
          ref={videoRef}
          src="./assets/title/title_opening.mp4"
          muted
          autoPlay
          playsInline
          onTimeUpdate={(e) => {
            if (e.currentTarget.currentTime >= 5.6 && !menuVisible) {
              setMenuVisible(true);
            }
          }}
          onEnded={finishOpening}
          onError={finishOpening}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            zIndex: 5,
          }}
        />
      )}

      {!videoDone && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            finishOpening();
          }}
          style={{
            position: 'absolute',
            bottom: 18,
            right: 22,
            zIndex: 30,
            padding: '6px 14px',
            borderRadius: 999,
            border: '1px solid rgba(247, 238, 223, 0.45)',
            background: 'rgba(24, 14, 16, 0.6)',
            color: '#F7EEDF',
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          点击任意处跳过开幕
        </button>
      )}

      {/* Top-left compact API connection status pill (never collides with right-side Logo) */}
      <button
        type="button"
        onClick={onOpenSettings}
        style={{
          position: 'absolute',
          top: '3.2%',
          left: '2.5%',
          zIndex: 25,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 12px',
          borderRadius: 999,
          border: canStart ? '1px solid rgba(201,163,94,0.75)' : '1px solid rgba(231,185,180,0.85)',
          background: canStart ? 'rgba(247, 238, 223, 0.92)' : 'rgba(142, 74, 87, 0.92)',
          color: canStart ? '#4A3226' : '#F7EEDF',
          fontSize: 12.5,
          fontWeight: 600,
          cursor: 'pointer',
          opacity: menuVisible ? 1 : 0,
          transition: 'opacity 500ms ease',
        }}
      >
        {canStart ? <CheckCircle2 size={14} color="#7f5b24" /> : <AlertCircle size={14} />}
        <span>
          {canStart
            ? `后台接口就绪${apiSettings.lastLatencyMs ? ` · ${apiSettings.lastLatencyMs}ms` : ''}`
            : '须先至「后台」测通 API 方可开幕'}
        </span>
      </button>

      {/* Left corner small year stamp */}
      <div
        className="title-corner-stamp pointer-events-none"
        style={{
          position: 'absolute',
          bottom: '3.5%',
          left: '3%',
          zIndex: 12,
          color: 'rgba(247, 238, 223, 0.78)',
          fontSize: 13,
          textShadow: '0 2px 6px rgba(0,0,0,0.8)',
          opacity: menuVisible ? 1 : 0,
          transition: 'opacity 600ms ease',
        }}
      >
        <span className="font-fr" style={{ fontSize: 15 }}>Versailles, Janvier 1749</span>
        <span style={{ marginLeft: 10 }}>· 小剧场第一幕</span>
      </div>

      {/* Right column (desktop) / Centered column (mobile portrait): Logo + Playbill plaque */}
      <div
        className="title-menu-stack"
        style={{
          opacity: menuVisible ? 1 : 0,
          transform: menuVisible ? undefined : 'translateY(12px)',
          transition: 'opacity 700ms var(--ease-out), transform 700ms var(--ease-out)',
          pointerEvents: menuVisible ? 'auto' : 'none',
        }}
      >
        <img
          src="./assets/title/logo_mujian.png"
          alt="幕间 ENTR'ACTE"
          draggable={false}
          style={{
            width: '86%',
            height: 'auto',
            maxHeight: '26%',
            objectFit: 'contain',
            filter: 'drop-shadow(0 6px 18px rgba(0, 0, 0, 0.55))',
          }}
        />

        <KProportionalFrame
          kind="playbill2"
          style={{ width: '100%' }}
          paddingOverride="11% 13% 9% 13%"
          contentClassName="flex flex-col items-center justify-between"
        >
          {/* Centered inside upper cartouche plate */}
          <img
            src="./assets/ui/titles/tt_jiemudan.png"
            alt="节目单"
            draggable={false}
            style={{
              height: 20,
              width: 'auto',
              objectFit: 'contain',
              marginTop: 28,
              marginBottom: 8,
            }}
          />

          <div
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 'clamp(5px, 0.85vh, 8px)',
            }}
          >
            <KButton
              variant="long-pink"
              heightPx={32}
              minWidthPx={196}
              style={{ fontSize: 14 }}
              disabled={!canStart}
              onClick={onStartNewGame}
              title={!canStart ? '请先点「后台设置」填入并测试通过密钥' : '开始新剧目'}
            >
              开幕 · 新游戏
            </KButton>

            <KButton
              variant="long-cream"
              heightPx={31}
              minWidthPx={196}
              style={{ fontSize: 14 }}
              disabled={!latestSave}
              onClick={onOpenLoad}
            >
              {latestSave ? `续演 · ${latestSave.dateLabel}` : '续演 · 读档'}
            </KButton>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%' }}>
              <KButton
                variant="short-cream"
                heightPx={30}
                minWidthPx={94}
                style={{ fontSize: 13.5, padding: '0 12px' }}
                onClick={onOpenGallery}
              >
                画廊
              </KButton>
              <KButton
                variant="short-cream"
                heightPx={30}
                minWidthPx={94}
                style={{ fontSize: 13.5, padding: '0 12px' }}
                onClick={onOpenSettings}
              >
                后台设置
              </KButton>
            </div>
          </div>

          <div
            style={{
              marginTop: 4,
              fontSize: 11.5,
              color: !canStart ? '#8E4A57' : '#6E5446',
              textAlign: 'center',
              lineHeight: 1.3,
            }}
          >
            {!canStart ? '提示：请先验证模型密钥再开幕' : `《迷途的爱神》排练第一幕`}
          </div>
        </KProportionalFrame>
      </div>
    </div>
  );
};
