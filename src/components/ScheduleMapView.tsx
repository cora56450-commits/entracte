import React, { useRef, useState } from 'react';
import { ActiveSlotState, FanGestureName, GameConfig, GameState, LocationId } from '../types/game';
import { KButton, KNoteButton, KProportionalFrame, KTopbar } from './ui/RococoPrimitives';
import { ChevronLeft, ChevronRight, Shirt, Sparkles } from 'lucide-react';

interface ScheduleMapViewProps {
  state: GameState;
  slotState: ActiveSlotState;
  config: GameConfig;
  onBackToHub?: () => void;
  onSelectLocation: (locId: LocationId) => void;
  onSelectCharacterAtLocation: (locId: LocationId, charId: string) => void;
  onRestOrSleep: () => void;
  onSelectOutfit: (outfitId: string) => void;
  onPeekFanGesture: (gesture: FanGestureName) => void;
}

export const ScheduleMapView: React.FC<ScheduleMapViewProps> = ({
  state,
  slotState,
  config,
  onBackToHub,
  onSelectLocation,
  onSelectCharacterAtLocation,
  onRestOrSleep,
  onSelectOutfit,
  onPeekFanGesture,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; scrollLeft: number; moved: boolean }>({
    x: 0,
    scrollLeft: 0,
    moved: false,
  });
  const [selectedLoc, setSelectedLoc] = useState<LocationId | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollContainerRef.current;
    if (!el || (e.target as HTMLElement).closest('button')) return;
    setDragging(true);
    dragStartRef.current = { x: e.clientX, scrollLeft: el.scrollLeft, moved: false };
    el.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    const dx = e.clientX - dragStartRef.current.x;
    if (Math.abs(dx) > 4) dragStartRef.current.moved = true;
    el.scrollLeft = dragStartRef.current.scrollLeft - dx;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragging(false);
    const el = scrollContainerRef.current;
    if (el && el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
  };

  const panBy = (delta: number) => {
    scrollContainerRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const peekableFan: FanGestureName | null =
    state.dayIndex >= 3 && !state.knownFans.includes('扇尖指门')
      ? '扇尖指门'
      : state.dayIndex >= 4 && !state.knownFans.includes('半开扇在胸前慢摇')
      ? '半开扇在胸前慢摇'
      : null;

  const currentOutfit = state.wardrobe.find((o) => o.id === state.currentOutfitId);
  const selectedLocCfg = selectedLoc ? config.locations[selectedLoc] : null;
  const selectedLocHasEvent = selectedLoc ? Boolean(slotState.mapEvents[selectedLoc]) : false;
  const selectedChars = selectedLoc ? slotState.presentByLocation[selectedLoc] || [] : [];

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 63,
        background: 'rgba(18, 11, 13, 0.94)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '10px 2% 12px',
        color: '#4A3226',
      }}
    >
      {/* Top Bar (k_topbar + tt_qunali + outfit selector) */}
      <KTopbar slim>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {onBackToHub && (
            <KButton variant="short-cream" minWidthPx={76} heightPx={28} style={{ fontSize: 12 }} onClick={onBackToHub}>
              ← 回排期
            </KButton>
          )}
          <img src="./assets/ui/titles/tt_qunali.png" alt="去哪里" style={{ height: 22, objectFit: 'contain' }} />
          <span style={{ fontSize: 12.5, color: '#6E5446' }}>
            {state.dayMeta.date} · 夜幕出行（左右拖动画卷或点地标）
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {peekableFan && (
            <KButton
              variant="short-pink"
              minWidthPx={116}
              heightPx={28}
              style={{ fontSize: 11.5 }}
              onClick={() => onPeekFanGesture(peekableFan)}
            >
              <Sparkles size={12} /> 留意旁人使扇
            </KButton>
          )}

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12 }}>
            <Shirt size={14} color="#8E4A57" />
            <select
              className="rococo-select"
              value={state.currentOutfitId}
              onChange={(e) => onSelectOutfit(e.target.value)}
              style={{ width: 'auto', padding: '3px 8px', fontSize: 12 }}
              title={currentOutfit?.description}
            >
              {state.wardrobe
                .filter((w) => w.owned)
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}（已穿{o.usedCountAct1}次）
                  </option>
                ))}
            </select>
          </div>
        </div>
      </KTopbar>

      {/* Fixed Gold Frame + 4 Corners enclosing horizontally scrollable Versailles Map (005_Map.png) */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          margin: '10px 0',
          border: '2px solid #C9A35E',
          borderRadius: 10,
          background: '#221819',
          overflow: 'hidden',
          boxShadow: 'inset 0 0 0 3px rgba(168,128,63,0.4)',
        }}
      >
        <img src="./assets/ui/parts/corner_tl.png" alt="" style={{ position: 'absolute', top: 4, left: 4, width: 32, zIndex: 15, pointerEvents: 'none' }} />
        <img src="./assets/ui/parts/corner_tr.png" alt="" style={{ position: 'absolute', top: 4, right: 4, width: 32, zIndex: 15, pointerEvents: 'none' }} />
        <img src="./assets/ui/parts/corner_bl.png" alt="" style={{ position: 'absolute', bottom: 4, left: 4, width: 32, zIndex: 15, pointerEvents: 'none' }} />
        <img src="./assets/ui/parts/corner_br.png" alt="" style={{ position: 'absolute', bottom: 4, right: 4, width: 32, zIndex: 15, pointerEvents: 'none' }} />

        <button
          type="button"
          onClick={() => panBy(-260)}
          aria-label="向左浏览地图"
          style={{
            position: 'absolute',
            left: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 16,
            width: 36,
            height: 36,
            borderRadius: '50%',
            border: '1.5px solid #C9A35E',
            background: 'rgba(247, 238, 223, 0.92)',
            color: '#4A3226',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          onClick={() => panBy(260)}
          aria-label="向右浏览地图"
          style={{
            position: 'absolute',
            right: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 16,
            width: 36,
            height: 36,
            borderRadius: '50%',
            border: '1.5px solid #C9A35E',
            background: 'rgba(247, 238, 223, 0.92)',
            color: '#4A3226',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ChevronRight size={18} />
        </button>

        {/* Scrollable panoramic Versailles floorplan */}
        <div
          ref={scrollContainerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="parchment-scroll"
          style={{
            width: '100%',
            height: '100%',
            overflowX: 'auto',
            overflowY: 'hidden',
            cursor: dragging ? 'grabbing' : 'grab',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              position: 'relative',
              height: '100%',
              aspectRatio: '3584 / 1184',
              flexShrink: 0,
            }}
          >
            <img
              src="./assets/ui/parts/map_noband.jpg"
              alt="凡尔赛北翼与小剧场地图"
              draggable={false}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />

            {slotState.openLocations.map((locId) => {
              const loc = config.locations[locId];
              if (!loc) return null;
              const charsHere = slotState.presentByLocation[locId] || [];
              const hasEvent = Boolean(slotState.mapEvents[locId]);
              const isSelected = selectedLoc === locId;

              return (
                <button
                  key={locId}
                  type="button"
                  onClick={() => {
                    if (dragStartRef.current.moved) return;
                    setSelectedLoc(locId);
                  }}
                  style={{
                    position: 'absolute',
                    left: `${loc.mapX}%`,
                    top: `${loc.mapY}%`,
                    transform: isSelected ? 'translate(-50%, -50%) scale(1.07)' : 'translate(-50%, -50%)',
                    background: 'transparent',
                    border: 0,
                    padding: 0,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 3,
                    zIndex: isSelected ? 10 : 5,
                    transition: 'transform 140ms var(--ease-out)',
                  }}
                >
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <img
                      src={`./assets/ui/parts/${loc.pin}.png`}
                      alt=""
                      draggable={false}
                      style={{ width: 26, height: 26, objectFit: 'contain', filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.45))' }}
                    />
                    {hasEvent && (
                      <span
                        title="此处有今日事件"
                        style={{
                          marginLeft: -4,
                          width: 14,
                          height: 14,
                          borderRadius: '50%',
                          background: '#8E4A57',
                          border: '1.5px solid #F7EEDF',
                          color: '#F7EEDF',
                          fontSize: 9,
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        !
                      </span>
                    )}
                  </div>

                  {/* Sticky label using k_note_cream or k_note_pink */}
                  <div
                    style={{
                      position: 'relative',
                      padding: '4px 12px',
                      minWidth: 96,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.45))',
                    }}
                  >
                    <img
                      src={hasEvent ? './assets/ui/k/k_note_pink.png' : './assets/ui/k/k_note_cream.png'}
                      alt=""
                      draggable={false}
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
                    />
                    <span style={{ position: 'relative', zIndex: 1, fontSize: 12.5, fontWeight: 700, color: '#4A3226' }}>
                      {loc.name}
                    </span>
                  </div>

                  {/* Tiny circular character tokens present */}
                  {charsHere.length > 0 && (
                    <div style={{ display: 'flex', gap: 3, marginTop: 1 }}>
                      {charsHere.map((cid) => {
                        const cCfg = config.portraits.characters[cid];
                        const doneToday = state.talkedToday.includes(cid);
                        return (
                          <div
                            key={cid}
                            title={`${cCfg?.name || cid}${doneToday ? '（今日已谈）' : ''}`}
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: '50%',
                              overflow: 'hidden',
                              border: doneToday ? '1.5px solid #9e8a7d' : '2px solid #C9A35E',
                              background: '#F7EEDF',
                              opacity: doneToday ? 0.65 : 1,
                              boxShadow: '0 2px 6px rgba(0,0,0,0.45)',
                            }}
                          >
                            <img
                              src={cCfg?.src || './assets/portraits/player_default_cut.png'}
                              alt={cCfg?.name || cid}
                              style={{ width: '165%', height: 'auto', transform: 'translate(-20%, -5%)' }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Centered Location Detail Card (k_letter2) when a location is selected */}
        {selectedLocCfg && selectedLoc && (
          <div
            onClick={() => setSelectedLoc(null)}
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 25,
              background: 'rgba(18, 10, 12, 0.56)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div style={{ width: 'min(520px, 92vw)' }} onClick={(e) => e.stopPropagation()}>
              <KProportionalFrame
                kind="letter2"
                style={{ width: '100%' }}
                paddingOverride="11% 10% 10% 10%"
                contentClassName="flex flex-col justify-between"
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 18, fontWeight: 700, color: '#4A3226' }}>{selectedLocCfg.name}</span>
                    {selectedLocHasEvent && (
                      <KNoteButton color="pink" style={{ minHeight: 26, cursor: 'default' }}>
                        今日有事发生
                      </KNoteButton>
                    )}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#6E5446', marginTop: 4 }}>{selectedLocCfg.subtitle}</div>

                  {selectedChars.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                      {selectedChars.map((cid) => {
                        const cCfg = config.portraits.characters[cid];
                        const done = state.talkedToday.includes(cid);
                        return (
                          <KButton
                            key={cid}
                            variant={done ? 'short-cream' : 'short-pink'}
                            minWidthPx={116}
                            heightPx={32}
                            style={{ fontSize: 12.5 }}
                            disabled={done}
                            onClick={() => onSelectCharacterAtLocation(selectedLoc, cid)}
                          >
                            {done ? `${cCfg?.name || cid}（已谈）` : `与${cCfg?.name || cid}闲谈`}
                          </KButton>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12.5, color: '#8C7466', marginTop: 12 }}>
                      眼下这里没有熟面孔在场。
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                  <KButton variant="short-cream" minWidthPx={78} heightPx={30} onClick={() => setSelectedLoc(null)}>
                    合上
                  </KButton>
                  <KButton
                    variant="long-pink"
                    minWidthPx={156}
                    heightPx={34}
                    onClick={() => onSelectLocation(selectedLoc)}
                  >
                    {selectedLocHasEvent ? '前去触发此处事件' : '独自过去看看'}
                  </KButton>
                </div>
              </KProportionalFrame>
            </div>
          </div>
        )}
      </div>

      {/* Bottom centered sleep button */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <KButton variant="long-cream" minWidthPx={230} heightPx={36} onClick={onRestOrSleep}>
          倦了 · 回姑母套间睡觉（+{config.limits.nightSleepStaminaGain} 体力）
        </KButton>
      </div>
    </div>
  );
};
