import React, { useState } from 'react';
import { ApiSettings, PlayPreferences } from '../types/game';
import { testApiConnection } from '../engine/apiClient';
import { DEFAULT_PREFS, loadPlayPreferences, savePlayPreferences } from '../engine/saveManager';
import { KButton, KHeader, KProportionalFrame } from './ui/RococoPrimitives';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, X } from 'lucide-react';

interface SettingsModalProps {
  settings: ApiSettings;
  onSave: (next: ApiSettings, prefs?: PlayPreferences) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onSave, onClose }) => {
  const [baseUrl, setBaseUrl] = useState(settings.baseUrl);
  const [model, setModel] = useState(settings.model);
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(
    settings.testedOk
      ? {
          ok: true,
          text: `接口已验证连通${settings.lastLatencyMs ? `（延迟 ${settings.lastLatencyMs} ms）` : ''}，可随时开幕。`,
        }
      : null
  );

  const [prefs, setPrefs] = useState<PlayPreferences>(() => loadPlayPreferences());

  const handleTest = async () => {
    setTesting(true);
    setStatusMsg(null);
    const candidate: ApiSettings = {
      baseUrl: baseUrl.trim() || 'https://api.deepseek.com/v1',
      model: model.trim() || 'deepseek-chat',
      apiKey: apiKey.trim(),
      testedOk: false,
    };
    const res = await testApiConnection(candidate);
    setTesting(false);
    const nextMsg = res.latencyMs ? `${res.message}（响应 ${res.latencyMs} ms）` : res.message;
    setStatusMsg({ ok: res.ok, text: nextMsg });
    const nextSettings: ApiSettings = {
      ...candidate,
      testedOk: res.ok,
      lastTestedAt: res.ok ? Date.now() : undefined,
      lastLatencyMs: res.latencyMs,
    };
    onSave(nextSettings, prefs);
  };

  const handleConfirm = () => {
    savePlayPreferences(prefs);
    const unchanged =
      apiKey.trim() === settings.apiKey &&
      baseUrl.trim() === settings.baseUrl &&
      model.trim() === settings.model;
    onSave(
      {
        baseUrl: baseUrl.trim() || 'https://api.deepseek.com/v1',
        model: model.trim() || 'deepseek-chat',
        apiKey: apiKey.trim(),
        testedOk: unchanged ? settings.testedOk : false,
        lastTestedAt: unchanged ? settings.lastTestedAt : undefined,
        lastLatencyMs: unchanged ? settings.lastLatencyMs : undefined,
      },
      prefs
    );
    onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 85,
        background: 'rgba(20, 12, 14, 0.74)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="rococo-lace-overlay modal-animate parchment-scroll"
        style={{
          width: 'min(940px, 96vw)',
          maxHeight: '92vh',
          overflowY: 'auto',
          borderRadius: 12,
          border: '1.5px solid #A8803F',
          boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
          padding: '18px 24px 22px',
          position: 'relative',
          color: '#4A3226',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭设置"
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            width: 32,
            height: 32,
            borderRadius: '50%',
            border: '1px solid #A8803F',
            background: '#F7EEDF',
            color: '#4A3226',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={16} />
        </button>

        {/* Centered decorative header */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
          <KHeader>
            <img src="./assets/ui/titles/tt_shezhi.png" alt="后台设置" style={{ height: 26, objectFit: 'contain' }} />
          </KHeader>
        </div>

        {/* Two-column proportional layout: Left k_letter (API) + Right k_panel (Play Preferences) */}
        <div className="settings-grid">
          {/* Left: API Letter Sheet */}
          <KProportionalFrame
            kind="letter"
            style={{ width: '100%', maxWidth: 575, justifySelf: 'center' }}
            paddingOverride="9.5% 11.5% 9% 11.5%"
            contentClassName="flex flex-col justify-between gap-2"
          >
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#8E4A57', marginBottom: 2 }}>
                对白接口连接（OpenAI 兼容）
              </div>
              <div style={{ fontSize: 11.5, color: '#6E5446', lineHeight: 1.35, marginBottom: 5 }}>
                密钥仅存本地浏览器缓存；偶遇断连自动切兜底台词并保留烛火。
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: 12 }}>
                  <div style={{ fontWeight: 600, marginBottom: 1 }}>接口地址（Base URL）</div>
                  <input
                    className="rococo-input"
                    style={{ padding: '4px 9px', fontSize: 13 }}
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="https://api.deepseek.com/v1"
                  />
                </label>

                <label style={{ fontSize: 12 }}>
                  <div style={{ fontWeight: 600, marginBottom: 1 }}>模型名称（Model）</div>
                  <input
                    className="rococo-input"
                    style={{ padding: '4px 9px', fontSize: 13 }}
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="deepseek-chat"
                  />
                </label>

                <label style={{ fontSize: 12 }}>
                  <div style={{ fontWeight: 600, marginBottom: 1 }}>API 密钥（API Key）</div>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      className="rococo-input"
                      type={showKey ? 'text' : 'password'}
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="sk-..."
                      style={{ padding: '4px 32px 4px 9px', fontSize: 13 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((v) => !v)}
                      aria-label={showKey ? '隐藏密钥' : '显示密钥'}
                      style={{
                        position: 'absolute',
                        right: 8,
                        background: 'transparent',
                        border: 0,
                        color: '#6E5446',
                        cursor: 'pointer',
                      }}
                    >
                      {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>
              </div>
            </div>

            <div>
              {statusMsg && (
                <div
                  style={{
                    marginBottom: 8,
                    padding: '6px 10px',
                    borderRadius: 6,
                    fontSize: 12.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: statusMsg.ok ? 'rgba(201,163,94,0.16)' : 'rgba(142,74,87,0.14)',
                    border: statusMsg.ok ? '1px solid #C9A35E' : '1px solid #8E4A57',
                    color: statusMsg.ok ? '#4A3226' : '#8E4A57',
                  }}
                >
                  {statusMsg.ok ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                  <span>{statusMsg.text}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <KButton
                  variant="short-pink"
                  type="button"
                  onClick={handleTest}
                  disabled={testing || !apiKey.trim()}
                >
                  {testing ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : null}
                  <span>{testing ? '测试中...' : '测试连接'}</span>
                </KButton>
              </div>
            </div>
          </KProportionalFrame>

          {/* Right: Look-and-Play Preferences Panel */}
          <KProportionalFrame
            kind="panel"
            style={{ width: 'min(278px, 100%)', justifySelf: 'center' }}
            paddingOverride="11% 12.5% 10% 12.5%"
            contentClassName="flex flex-col justify-between"
          >
            <div>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  textAlign: 'center',
                  color: '#4A3226',
                  borderBottom: '1px solid rgba(168,128,63,0.35)',
                  paddingBottom: 5,
                  marginBottom: 9,
                }}
              >
                看戏的习惯
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: 13 }}>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 5 }}>台词出字速度</div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    {(
                      [
                        { id: 'slow', label: '慢' },
                        { id: 'normal', label: '适中' },
                        { id: 'fast', label: '快' },
                      ] as const
                    ).map((opt) => (
                      <KButton
                        key={opt.id}
                        type="button"
                        variant={prefs.textSpeed === opt.id ? 'short-pink' : 'short-cream'}
                        minWidthPx={0}
                        heightPx={28}
                        style={{ flex: 1, padding: '0 6px', fontSize: 12, borderWidth: '6px 14px', borderImageWidth: '7px 15px' }}
                        onClick={() => setPrefs((p) => ({ ...p, textSpeed: opt.id }))}
                      >
                        {opt.label}
                      </KButton>
                    ))}
                  </div>
                </div>

                <div>
                  <div style={{ fontWeight: 600, marginBottom: 5 }}>
                    自动翻页停顿：{prefs.autoIntervalSec.toFixed(1)} 秒
                  </div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    {[1.8, 3.0, 4.5].map((sec) => (
                      <KButton
                        key={sec}
                        type="button"
                        variant={Math.abs(prefs.autoIntervalSec - sec) < 0.2 ? 'short-pink' : 'short-cream'}
                        minWidthPx={0}
                        heightPx={28}
                        style={{ flex: 1, padding: '0 6px', fontSize: 11.5, borderWidth: '6px 14px', borderImageWidth: '7px 15px' }}
                        onClick={() => setPrefs((p) => ({ ...p, autoIntervalSec: sec }))}
                      >
                        {sec}秒
                      </KButton>
                    ))}
                  </div>
                </div>

                <label>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, marginBottom: 4 }}>
                    <span>配乐音量</span>
                    <span>{prefs.bgmVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={prefs.bgmVolume}
                    onChange={(e) => setPrefs((p) => ({ ...p, bgmVolume: Number(e.target.value) }))}
                    style={{ width: '100%', accentColor: '#8E4A57' }}
                  />
                </label>

                <label>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, marginBottom: 4 }}>
                    <span>舞台音效</span>
                    <span>{prefs.seVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={prefs.seVolume}
                    onChange={(e) => setPrefs((p) => ({ ...p, seVolume: Number(e.target.value) }))}
                    style={{ width: '100%', accentColor: '#8E4A57' }}
                  />
                </label>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontWeight: 600 }}>跳过已读台词</span>
                  <KButton
                    type="button"
                    variant={prefs.skipRead ? 'short-pink' : 'short-cream'}
                    minWidthPx={76}
                    heightPx={32}
                    onClick={() => setPrefs((p) => ({ ...p, skipRead: !p.skipRead }))}
                  >
                    {prefs.skipRead ? '开启' : '关闭'}
                  </KButton>
                </div>
              </div>
            </div>

            <div style={{ fontSize: 11.5, color: '#6E5446', textAlign: 'center', marginTop: 10 }}>
              随身本子随时可调 · 第一幕无需额外音频许可
            </div>
          </KProportionalFrame>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 14, marginTop: 14 }}>
          <KButton variant="long-pink" type="button" onClick={handleConfirm}>
            保存并返回
          </KButton>
          <KButton
            variant="long-cream"
            type="button"
            onClick={() => {
              setBaseUrl('https://api.deepseek.com/v1');
              setModel('deepseek-chat');
              setPrefs({ ...DEFAULT_PREFS });
              setStatusMsg(null);
            }}
          >
            恢复默认
          </KButton>
        </div>
      </div>
    </div>
  );
};
