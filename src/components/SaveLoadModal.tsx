import React, { useEffect, useState } from 'react';
import { GameState, SaveSlotData } from '../types/game';
import { deleteSaveSlot, loadAllSaveSlots, SaveSlotId, saveToSlot } from '../engine/saveManager';
import { KButton, KHeader, KNoteButton, KProportionalFrame } from './ui/RococoPrimitives';
import { ConfirmModal } from './ConfirmModal';
import { Trash2, X } from 'lucide-react';

interface SaveLoadModalProps {
  mode: 'load' | 'save_or_load';
  initialTab?: 'save' | 'load';
  disableSave?: boolean;
  hasUnsavedProgress?: boolean;
  currentState?: GameState;
  onSaved?: () => void;
  onLoadSlot: (slot: SaveSlotData) => void;
  onClose: () => void;
}

const BASE_SLOTS: Array<{ id: SaveSlotId; title: string; numLabel: string }> = [
  { id: 'auto', title: '自动墨迹', numLabel: '自动页' },
  { id: 'slot1', title: '书签 · 其一', numLabel: '一号签' },
  { id: 'slot2', title: '书签 · 其二', numLabel: '二号签' },
  { id: 'slot3', title: '书签 · 其三', numLabel: '三号签' },
];

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  mode,
  initialTab,
  disableSave = false,
  hasUnsavedProgress = false,
  currentState,
  onSaved,
  onLoadSlot,
  onClose,
}) => {
  const defaultTab: 'save' | 'load' =
    initialTab && (initialTab !== 'save' || !disableSave)
      ? initialTab
      : mode === 'save_or_load' && !disableSave
      ? 'save'
      : 'load';

  const [activeTab, setActiveTab] = useState<'save' | 'load'>(defaultTab);
  const [slots, setSlots] = useState<Record<string, SaveSlotData>>(() => loadAllSaveSlots());
  const [toast, setToast] = useState<string | null>(null);
  const [confirmPrompt, setConfirmPrompt] = useState<{
    title: string;
    body: string;
    cancelLabel: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  useEffect(() => {
    if (confirmPrompt) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [confirmPrompt, onClose]);

  const performSave = (slotId: 'slot1' | 'slot2' | 'slot3') => {
    if (!currentState) return;
    saveToSlot(slotId, currentState);
    setSlots(loadAllSaveSlots());
    setToast('已抄录进随身本子。');
    onSaved?.();
  };

  const handleSaveClick = (slotId: 'slot1' | 'slot2' | 'slot3', numLabel: string) => {
    const existing = slots[slotId];
    if (existing) {
      setConfirmPrompt({
        title: `${numLabel}上已经记着 ${existing.dateLabel} · ${existing.slotLabel}。`,
        body: '要改记成今天吗？',
        cancelLabel: '算了',
        confirmLabel: '改记今天',
        onConfirm: () => {
          setConfirmPrompt(null);
          performSave(slotId);
        },
      });
    } else {
      performSave(slotId);
    }
  };

  const handleLoadClick = (data: SaveSlotData) => {
    if (mode === 'save_or_load' && hasUnsavedProgress) {
      setConfirmPrompt({
        title: `翻回 ${data.dateLabel} · ${data.slotLabel} 那一页？`,
        body: '现在没记下的部分会丢掉。',
        cancelLabel: '算了',
        confirmLabel: '翻回去',
        onConfirm: () => {
          setConfirmPrompt(null);
          onLoadSlot(data);
        },
      });
    } else {
      onLoadSlot(data);
    }
  };

  const handleDelete = (slotId: string) => {
    deleteSaveSlot(slotId);
    setSlots(loadAllSaveSlots());
    setToast('已撕去此页记录。');
  };

  // In Load tab, include standalone "premiere_curtain" epilogue slot if it exists
  const slotsToRender =
    activeTab === 'load' && slots.premiere_curtain
      ? [...BASE_SLOTS, { id: 'premiere_curtain' as SaveSlotId, title: '第一幕谢幕（独立章尾）', numLabel: '谢幕页' }]
      : BASE_SLOTS;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 92,
        background: 'rgba(20, 12, 14, 0.76)',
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
          width: 'min(980px, 96vw)',
          maxHeight: '92vh',
          overflowY: 'auto',
          borderRadius: 12,
          border: '1.5px solid #A8803F',
          boxShadow: '0 22px 64px rgba(0,0,0,0.62)',
          padding: '18px 24px 24px',
          position: 'relative',
          color: '#4A3226',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭随身本子"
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

        {/* Top Header + Sticky Tabs */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', gap: 8 }}>
            {mode === 'save_or_load' && !disableSave && (
              <KNoteButton
                color="pink"
                active={activeTab === 'save'}
                onClick={() => setActiveTab('save')}
              >
                写进本子
              </KNoteButton>
            )}
            <KNoteButton
              color="blue"
              active={activeTab === 'load'}
              onClick={() => setActiveTab('load')}
            >
              翻看旧页
            </KNoteButton>
          </div>

          <KHeader>
            <img src="./assets/ui/titles/tt_benzi.png" alt="随身本子" style={{ height: 24, objectFit: 'contain' }} />
            <span style={{ fontSize: 15.5, fontWeight: 700, marginLeft: 8 }}>
              · {activeTab === 'save' ? '存档' : '读档'}
            </span>
          </KHeader>

          <div style={{ minWidth: 150, textAlign: 'right', fontSize: 12.5, color: '#8E4A57' }}>
            {toast || '本子随身携带'}
          </div>
        </div>

        {/* Proportional k_card slots */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
            gap: 14,
          }}
        >
          {slotsToRender.map(({ id, title, numLabel }) => {
            const data = slots[id];
            const canSaveHere =
              activeTab === 'save' && !disableSave && id !== 'auto' && id !== 'premiere_curtain' && Boolean(currentState);
            const canLoadHere = Boolean(data);

            return (
              <KProportionalFrame
                key={id}
                kind="card"
                style={{ width: '100%' }}
                paddingOverride="20% 13% 13% 14%"
                contentClassName="flex flex-col justify-between text-center"
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#8E4A57', marginBottom: 6 }}>
                    {title}
                  </div>

                  {/* Mirror thumbnail */}
                  <div
                    style={{
                      position: 'relative',
                      width: 68,
                      height: 86,
                      margin: '0 auto 6px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <div
                      style={{
                        width: 54,
                        height: 68,
                        borderRadius: '50%',
                        overflow: 'hidden',
                        background: '#2b1b1e',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {data ? (
                        <img
                          src={`./assets/bg/${data.bg}.jpg`}
                          alt={data.locationName}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <span style={{ fontSize: 11, color: '#C9A35E' }}>空页</span>
                      )}
                    </div>
                    <img
                      src="./assets/ui/k/mirror_frame_clean.png"
                      alt=""
                      draggable={false}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        pointerEvents: 'none',
                      }}
                    />
                  </div>

                  {data ? (
                    <div style={{ fontSize: 12, lineHeight: 1.45, color: '#4A3226' }}>
                      <div style={{ fontWeight: 700 }}>
                        {data.dateLabel} · {data.slotLabel}
                      </div>
                      <div style={{ color: '#6E5446' }}>{data.locationName}</div>
                      <div style={{ color: '#6E5446', fontSize: 11.5 }}>
                        {data.familyName} · 掌声 {data.clap}
                      </div>
                      <div style={{ color: '#8C7466', fontSize: 10.5, marginTop: 2 }}>
                        {new Date(data.savedAt).toLocaleString('zh-CN', {
                          month: 'numeric',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 12.5, color: '#8C7466', marginTop: 14 }}>
                      这一页还是空白的
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 6 }}>
                  {canSaveHere && (
                    <KButton
                      type="button"
                      variant="short-pink"
                      minWidthPx={76}
                      heightPx={30}
                      onClick={() => handleSaveClick(id as 'slot1' | 'slot2' | 'slot3', numLabel)}
                    >
                      {data ? '覆写' : '写入'}
                    </KButton>
                  )}
                  {canLoadHere && (
                    <KButton
                      type="button"
                      variant={activeTab === 'load' ? 'short-pink' : 'short-cream'}
                      minWidthPx={76}
                      heightPx={30}
                      onClick={() => handleLoadClick(data!)}
                    >
                      翻开
                    </KButton>
                  )}
                  {data && (
                    <button
                      type="button"
                      onClick={() => handleDelete(id)}
                      title="撕去这页"
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        border: '1px solid rgba(168,128,63,0.45)',
                        background: 'rgba(247,238,223,0.9)',
                        color: '#8E4A57',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </KProportionalFrame>
            );
          })}
        </div>
      </div>

      {confirmPrompt && (
        <ConfirmModal
          title={confirmPrompt.title}
          body={confirmPrompt.body}
          cancelLabel={confirmPrompt.cancelLabel}
          confirmLabel={confirmPrompt.confirmLabel}
          onCancel={() => setConfirmPrompt(null)}
          onConfirm={confirmPrompt.onConfirm}
        />
      )}
    </div>
  );
};
