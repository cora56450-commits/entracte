import React from 'react';
import { GameConfig, GameState } from '../types/game';
import { KButton, KHeader, KProportionalFrame } from './ui/RococoPrimitives';

interface ScheduleHubModalProps {
  state: GameState;
  config: GameConfig;
  almondCandyCount: number;
  onMorningTrain: () => void;
  onMorningRest: () => void;
  onProceedAfternoon: () => void;
  onOpenNightMap: () => void;
  onNightSleep: () => void;
  onOpenMenu?: () => void;
}

// Preview numbers come from the same config the settlement uses (测试记录2 · 三-3).
const TALENT_TRAIN_DESC: Record<string, string> = {
  金嗓子: '去冷风楼梯间练声开嗓',
  过目不忘: '对着剧本逐行默记对手词',
  天生舞步: '踩着粉笔记号顺两遍群舞',
  厚脸皮: '对镜排演突发接词救场',
};

export const ScheduleHubModal: React.FC<ScheduleHubModalProps> = ({
  state,
  config,
  almondCandyCount,
  onMorningTrain,
  onMorningRest,
  onProceedAfternoon,
  onOpenNightMap,
  onNightSleep,
  onOpenMenu,
}) => {
  const isMorning = state.currentSlot === 'morning' && !state.morningDone;
  const isAfternoon = state.currentSlot === 'afternoon' || (state.currentSlot === 'morning' && state.morningDone);
  const isNight = state.currentSlot === 'night';

  const morningDone = state.morningDone || state.currentSlot !== 'morning';
  const afternoonDone = isNight;
  const latestRumor = state.rumors[0];

  // 测试记录3 · 二-3: name tonight's places from the slot's open list, not a fixed sentence.
  const nightNames =
    state.activeSlot?.slot === 'night'
      ? state.activeSlot.openLocations.map((l) => config.locations[l]?.name).filter((n): n is string => Boolean(n))
      : [];
  const nightPlacesLine =
    nightNames.length >= 2
      ? `掌灯以后，${nightNames.slice(0, -1).join('、')}与${nightNames[nightNames.length - 1]}还亮着烛火，可择一处闲谈。`
      : '掌灯以后，宫里几处还亮着烛火，可择一处闲谈。';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 62,
        background: 'rgba(20, 12, 14, 0.72)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '14px 2.8% 18px',
        overflowY: 'auto',
      }}
    >
      {/* The stage top bar sits under this page, so its 「菜单」 is repeated here (测试记录2 · 四-8) */}
      {onOpenMenu && (
        <KButton
          variant="short-cream"
          minWidthPx={74}
          heightPx={30}
          style={{ position: 'absolute', top: 16, right: '2.8%', zIndex: 5, fontSize: 13 }}
          title="中场休息菜单（快捷键 Esc）"
          onClick={onOpenMenu}
        >
          菜单
        </KButton>
      )}
      {/* Top Header + 9-Day Gold Medal Row (004_Schedule.png) */}
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <KHeader>
            <img src="./assets/ui/titles/tt_paiqi.png" alt="排期" style={{ height: 24, objectFit: 'contain' }} />
            <span style={{ marginLeft: 10, fontSize: 16, fontWeight: 700 }}>
              {state.dayMeta.date} · {state.dayMeta.weekday}
            </span>
          </KHeader>
          <div
            style={{
              padding: '5px 14px',
              borderRadius: 999,
              background: '#F7EEDF',
              border: '1.5px solid #C9A35E',
              color: '#8E4A57',
              fontSize: 13.5,
              fontWeight: 700,
            }}
          >
            距首演 {Math.max(0, state.dayMeta.countdown)} 日
          </div>
        </div>

        {/* 9 gold countdown medals */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((dayNum) => {
            const isPremiere = dayNum === 9;
            const src = isPremiere
              ? './assets/ui/k/k_medal_premiere.png'
              : dayNum < state.dayIndex
              ? './assets/ui/k/k_medal_past.png'
              : dayNum === state.dayIndex
              ? './assets/ui/k/k_medal_today.png'
              : './assets/ui/k/k_medal_future.png';
            const isCurrent = dayNum === state.dayIndex;
            return (
              <div
                key={dayNum}
                style={{
                  position: 'relative',
                  width: isPremiere ? 48 : 38,
                  height: isPremiere ? 52 : 42,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: isCurrent ? 'scale(1.12)' : 'scale(1)',
                  filter: isCurrent ? 'drop-shadow(0 0 10px rgba(231,185,180,0.85))' : 'none',
                }}
              >
                <img src={src} alt={`第${dayNum}日`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />
                <span
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    marginTop: isPremiere ? 4 : -2,
                    fontSize: isPremiere ? 10.5 : 12.5,
                    fontWeight: 800,
                    color: '#4A3226',
                  }}
                >
                  {isPremiere ? '首演' : dayNum}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Center Content Grid: Left 3 Vertical Slot Cards + Right Status Panel */}
      <div
        style={{
          width: 'min(1140px, 100%)',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 2.2fr) minmax(250px, 1fr)',
          gap: 16,
          alignItems: 'end', // A4: right panel and the three cards share one bottom line
          marginTop: 8,
        }}
      >
        {/* 3 Proportional Schedule Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(175px, 1fr))', gap: 12 }}>
          {/* Card 1: Morning */}
          <KProportionalFrame
            kind="card"
            style={{ width: '100%' }}
            paddingOverride="23% 13.5% 64px 14.5%" /* A5: buttons sit 64px above the card bottom, clear of the corner roses */
            contentClassName="flex flex-col justify-between text-center"
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 6 }}>
                <img src="./assets/ui/titles/tt_chen.png" alt="晨" style={{ height: 20, objectFit: 'contain' }} />
                <img src="./assets/ui/titles/tt_liangong.png" alt="练功" style={{ height: 20, objectFit: 'contain' }} />
              </div>
              <p
                style={{
                  fontSize: 12.5,
                  lineHeight: 1.55,
                  color: morningDone ? '#8C7466' : '#4A3226',
                  margin: '6px 0',
                }}
              >
                {morningDone
                  ? '今日晨课已讫，气息与脚步已记录在案。'
                  : `${TALENT_TRAIN_DESC[state.profile.talent] || '按天赋打磨基本功，为午后排练预热'}（才艺 +${config.limits.morningTrainTalentGain} / 体力 -${config.limits.morningTrainStaminaCost}）`}
              </p>
            </div>

            {morningDone ? (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
                <img src="./assets/ui/parts/mg_seal_pink.png" alt="完" style={{ width: 42, height: 42, objectFit: 'contain' }} />
                <span style={{ fontSize: 12.5, fontWeight: 700, color: '#8E4A57' }}>晨课已完</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                <KButton
                  variant="short-pink"
                  minWidthPx={124}
                  heightPx={32}
                  style={{ fontSize: 12.5 }}
                  disabled={!isMorning || state.stats.stamina < 12}
                  onClick={onMorningTrain}
                >
                  练功 (+才艺)
                </KButton>
                <KButton
                  variant="short-cream"
                  minWidthPx={124}
                  heightPx={30}
                  style={{ fontSize: 12 }}
                  disabled={!isMorning}
                  onClick={onMorningRest}
                >
                  歇息 (+{config.limits.morningRestStaminaGain}体力)
                </KButton>
              </div>
            )}
          </KProportionalFrame>

          {/* Card 2: Afternoon */}
          <KProportionalFrame
            kind="card"
            style={{ width: '100%' }}
            paddingOverride="23% 13.5% 64px 14.5%" /* A5: buttons sit 64px above the card bottom, clear of the corner roses */
            contentClassName="flex flex-col justify-between text-center"
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 6 }}>
                <img src="./assets/ui/titles/tt_wuhou.png" alt="午后" style={{ height: 20, objectFit: 'contain' }} />
                <img src="./assets/ui/titles/tt_pailian.png" alt="排练" style={{ height: 20, objectFit: 'contain' }} />
              </div>
              <p
                style={{
                  fontSize: 12.5,
                  lineHeight: 1.55,
                  color: afternoonDone ? '#8C7466' : '#4A3226',
                  margin: '6px 0',
                }}
              >
                {state.todayEventSummary || '全团按点在北翼小剧场齐聚排练。'}
              </p>
            </div>

            {afternoonDone ? (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6 }}>
                <img src="./assets/ui/parts/mg_seal_pink.png" alt="完" style={{ width: 42, height: 42, objectFit: 'contain' }} />
                <span style={{ fontSize: 12.5, fontWeight: 700, color: '#8E4A57' }}>排练已完</span>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <KButton
                  variant={isAfternoon ? 'short-pink' : 'short-cream'}
                  minWidthPx={130}
                  heightPx={34}
                  disabled={!isAfternoon}
                  onClick={onProceedAfternoon}
                >
                  {isAfternoon ? '去后台排练' : '须先过晨课'}
                </KButton>
              </div>
            )}
          </KProportionalFrame>

          {/* Card 3: Night */}
          <KProportionalFrame
            kind="card"
            style={{ width: '100%' }}
            paddingOverride="23% 13.5% 64px 14.5%" /* A5: buttons sit 64px above the card bottom, clear of the corner roses */
            contentClassName="flex flex-col justify-between text-center"
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 6 }}>
                <img src="./assets/ui/titles/tt_ye.png" alt="夜" style={{ height: 20, objectFit: 'contain' }} />
                <img src="./assets/ui/titles/tt_qunali.png" alt="去哪里" style={{ height: 20, objectFit: 'contain' }} />
              </div>
              <p
                style={{
                  fontSize: 12.5,
                  lineHeight: 1.55,
                  color: isNight ? '#4A3226' : '#8C7466',
                  margin: '6px 0',
                }}
              >
                {isNight
                  ? nightPlacesLine
                  : '午后散场、烛火点起后方能出外闲谈或回房歇宿。'}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
              <KButton
                variant={isNight ? 'short-pink' : 'short-cream'}
                minWidthPx={130}
                heightPx={33}
                disabled={!isNight}
                onClick={onOpenNightMap}
              >
                打开宫廷地图
              </KButton>
              {isNight && (
                <KButton variant="short-cream" minWidthPx={130} heightPx={28} style={{ fontSize: 11.5 }} onClick={onNightSleep}>
                  直接回房睡觉
                </KButton>
              )}
            </div>
          </KProportionalFrame>
        </div>

        {/* Right Vertical Status Panel (k_panel.png) */}
        <KProportionalFrame
          kind="panel"
          style={{ width: '100%' }}
          paddingOverride="11% 12% 11% 12%"
          contentClassName="flex flex-col"
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
              <img src="./assets/ui/titles/tt_zhuangtai.png" alt="状态" style={{ height: 24, objectFit: 'contain' }} />
            </div>

            <div style={{ fontSize: 13, fontWeight: 700, textAlign: 'center', marginBottom: 10 }}>
              {state.profile.firstName} · {state.role || '待定牧羊女'}
            </div>

            <div style={{ display: 'grid', gap: 8, fontSize: 12.5 }}>
              {[
                { label: '掌声', val: state.stats.clap, max: 120, color: '#C9A35E', icon: 'icon_clap.png' },
                { label: '才艺', val: state.stats.talent, max: 60, color: '#E7B9B4', icon: 'icon_scroll.png' },
                {
                  label: '体力',
                  val: state.stats.stamina,
                  max: 100,
                  color: state.stats.stamina < config.limits.staminaLowThreshold ? '#8E4A57' : '#B9CBDD',
                  icon: 'icon_candle.png',
                },
              ].map((bar) => (
                <div key={bar.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <img src={`./assets/ui/parts/${bar.icon}`} alt="" style={{ width: 15, height: 15 }} />
                      {bar.label}
                    </span>
                    <strong>{bar.val}</strong>
                  </div>
                  <div style={{ height: 7, borderRadius: 99, background: 'rgba(74,50,38,0.12)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, Math.max(4, (bar.val / bar.max) * 100))}%`,
                        height: '100%',
                        background: bar.color,
                      }}
                    />
                  </div>
                </div>
              ))}

              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 4, borderTop: '1px dashed rgba(168,128,63,0.4)' }}>
                <span>钱袋路易：<strong>{state.stats.money}</strong></span>
                <span>杏仁糖：<strong>{almondCandyCount}</strong></span>
              </div>
            </div>
          </div>

          {/* A4: rumour box sits right under the money row, not on the bottom flourish */}
          <div
            style={{
              marginTop: 12,
              padding: '7px 9px',
              borderRadius: 6,
              background: 'rgba(247, 238, 223, 0.85)',
              border: '1px solid rgba(168,128,63,0.45)',
              fontSize: 11.5,
              lineHeight: 1.45,
              color: '#6E5446',
            }}
          >
            <strong style={{ color: '#8E4A57' }}>最近流言：</strong>
            {latestRumor ? latestRumor.backstage : '后台刚挂上节目单，大家正打听今晚谁领头唱第一句。'}
          </div>
        </KProportionalFrame>
      </div>
    </div>
  );
};
