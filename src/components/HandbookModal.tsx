import React, { useEffect, useState } from 'react';
import { GameConfig, GameState } from '../types/game';
import { FAN_GESTURES } from '../engine/interpreter';
import { getIntroCards } from '../data/scriptLoader';
import { getDecodedHiddenLayers } from '../data/hiddenLayers';
import { KButton, KNoteButton, KProportionalFrame } from './ui/RococoPrimitives';
import { X } from 'lucide-react';

interface HandbookModalProps {
  state: GameState;
  config: GameConfig;
  onSelectOutfit: (id: string) => void;
  onBuyAccessory: (cost: number, name: string) => void;
  onClose: () => void;
}

type TabId = 'stats' | 'characters' | 'fans' | 'evidence' | 'wardrobe' | 'letters';

const RIGHT_PAGE_TITLES: Record<TabId, { zh: string; fr: string; img?: string }> = {
  stats: { zh: '我的数值', fr: 'État' },
  characters: { zh: '回忆簿', fr: 'Mémoires', img: './assets/ui/titles/tt_huiyi.png' },
  fans: { zh: '扇语图鉴', fr: "L'éventail" },
  evidence: { zh: '证物册', fr: 'Pièces' },
  wardrobe: { zh: '衣橱本子', fr: 'Garde-robe' },
  letters: { zh: '流言家书', fr: 'Lettres' },
};

const TAB_ITEMS: Array<{ id: TabId; label: string; color: 'pink' | 'yellow' | 'blue' | 'mint' | 'lilac' | 'cream' }> = [
  { id: 'stats', label: '我的数值', color: 'pink' },
  { id: 'characters', label: '三人与众人', color: 'yellow' },
  { id: 'fans', label: '扇语图鉴', color: 'blue' },
  { id: 'evidence', label: '证物册', color: 'mint' },
  { id: 'wardrobe', label: '衣橱本子', color: 'lilac' },
  { id: 'letters', label: '流言家书', color: 'cream' },
];

const CHAR_ORDER = ['lucien', 'octave', 'guy', 'hortense', 'aunt_boirose', 'baptiste', 'ninon', 'pompadour'];

export const HandbookModal: React.FC<HandbookModalProps> = ({
  state,
  config,
  onSelectOutfit,
  onBuyAccessory,
  onClose,
}) => {
  const [tab, setTab] = useState<TabId>('stats');
  // 测试记录6 三-1: don't show the text floating on nothing while k_book.png is still loading
  const [bookReady, setBookReady] = useState(() => {
    const img = new Image();
    img.src = './assets/ui/k/k_book.png';
    return img.complete;
  });
  useEffect(() => {
    if (bookReady) return;
    const img = new Image();
    img.onload = img.onerror = () => setBookReady(true);
    img.src = './assets/ui/k/k_book.png';
  }, [bookReady]);
  const [selectedCharId, setSelectedCharId] = useState<string>('lucien');
  const introCards = getIntroCards();

  const tier =
    config.clapTiers.find((t) => state.stats.clap >= t.min && state.stats.clap <= t.max) ||
    config.clapTiers[0];

  const talentAttrName =
    state.profile.talent === '金嗓子'
      ? '嗓音'
      : state.profile.talent === '过目不忘'
      ? '记性'
      : state.profile.talent === '天生舞步'
      ? '舞姿'
      : '急智';

  const charCfg = config.portraits.characters[selectedCharId];
  const charRel = state.stats.characters[selectedCharId] || {};
  const charCard = introCards[selectedCharId];
  const cardSeen = state.seenIntroCards.includes(selectedCharId);
  const charMemories = state.memories[selectedCharId] || [];
  const charLayers = state.unlockedLayers[selectedCharId] || [];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 82,
        background: 'rgba(18, 10, 12, 0.78)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          width: 'min(980px, 95vw)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Left Sticky Tabs Column (006_Handbook.png) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            marginRight: -16,
            zIndex: 5,
          }}
        >
          {TAB_ITEMS.map((t) => (
            <KNoteButton
              key={t.id}
              color={t.color}
              active={tab === t.id}
              onClick={() => setTab(t.id)}
              style={{ minWidth: 94, minHeight: 36 }}
            >
              {t.label}
            </KNoteButton>
          ))}
        </div>

        {/* Centered Proportional Book Spread (k_book.png 688 x 440) */}
        <div style={{ flex: 1, maxWidth: 830, position: 'relative', opacity: bookReady ? 1 : 0, transition: 'opacity 0.18s' }}>
          <button
            type="button"
            onClick={onClose}
            aria-label="合上手册"
            style={{
              position: 'absolute',
              top: 6,
              right: 8,
              zIndex: 25,
              width: 30,
              height: 30,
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
            <X size={15} />
          </button>

          {/* Page area measured on k_book.png: corner roses/leaves reach 17% in above 12% height, 6.5% in at
              18–26%, and 8–11% in below 78%. Text runs 18.3%–78% high and 9.6% from the sides, keeping
              >=12px from every flourish (UI设计规范 rule 3). CSS % padding is relative to width. */}
          <KProportionalFrame kind="book" style={{ width: '100%' }} paddingOverride="11.7% 9.6% 14% 9.6%">
            {/* Two-Page Interior Spread separated cleanly at spine ribbon (47.5% / 52.5%) */}
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                // wide enough that neither page touches the spine ribbon (49–52% of the book)
                gap: '9%',
                color: '#4A3226',
              }}
            >
              {/* LEFT PAGE */}
              <div className="parchment-scroll" style={{ overflowY: 'auto', paddingRight: 4, fontSize: 13 }}>
                {tab === 'stats' && (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid rgba(168,128,63,0.35)', paddingBottom: 6, marginBottom: 10 }}>
                      <img src="./assets/ui/titles/tt_huamingce.png" alt="剧团花名册" style={{ height: 22, objectFit: 'contain' }} />
                      <span className="font-fr" style={{ fontSize: 14, color: '#8E4A57' }}>Registre</span>
                    </div>
                    <div style={{ lineHeight: 1.8 }}>
                      <div><strong>名姓：</strong>{state.profile.firstName} · {state.profile.familyName}（{state.profile.age} 岁 · {state.profile.gender}）</div>
                      <div><strong>出身：</strong>{state.profile.origin}</div>
                      <div><strong>本幕角色：</strong>{state.role}
                        {/* the role text already names the row (测试记录6 三-2) */}
                        {state.role.includes('排') ? '' : `（${state.roleRow === 1 ? '第一排' : state.roleRow === 2 ? '第二排' : '第三排'}）`}</div>
                      <div><strong>天赋：</strong>{state.profile.talent}（关联：{talentAttrName}）</div>
                      <div><strong>随身：</strong>一个小本子</div>
                    </div>
                    <div style={{ marginTop: 10, padding: '8px 10px', borderRadius: 6, background: 'rgba(231,185,180,0.28)', border: '1px solid rgba(142,74,87,0.35)' }}>
                      <div style={{ fontWeight: 700, color: '#8E4A57' }}>口碑阶位：{tier.label}</div>
                      <div style={{ fontSize: 12, color: '#6E5446', marginTop: 2 }}>{tier.desc}</div>
                    </div>
                  </>
                )}

                {tab === 'characters' && (
                  <div>
                    <div style={{ fontWeight: 700, color: '#8E4A57', marginBottom: 8 }}>后台人物录（点选查看）</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                      <div style={{ width: 64, height: 64, borderRadius: '50%', overflow: 'hidden', border: '1.5px solid #C9A35E', background: '#F7EEDF', flexShrink: 0 }}>
                        <img
                          src={charCfg?.src || './assets/portraits/player_default_cut.png'}
                          alt={charCfg?.name}
                          style={{ width: '160%', height: 'auto', transform: 'translate(-18%, -4%)' }}
                        />
                      </div>
                      <div>
                        <div style={{ fontSize: 15.5, fontWeight: 700 }}>{charCfg?.fullName || charCfg?.name}</div>
                        <div style={{ fontSize: 12, color: '#8E4A57' }}>{charCfg?.roleTitle}</div>
                      </div>
                    </div>

                    {/* Love interests show ONLY trust + special; supporting cast shows ONLY affection */}
                    <div style={{ display: 'flex', gap: 12, padding: '6px 10px', borderRadius: 6, background: 'rgba(247,238,223,0.85)', border: '1px solid #C9A35E', marginBottom: 10 }}>
                      {charCfg?.loveInterest ? (
                        <>
                          <span>信任：<strong>{charRel.trust ?? 0}</strong></span>
                          <span>{charCfg.specialName}：<strong>{charRel.special ?? 0}</strong></span>
                        </>
                      ) : (
                        <span>好感：<strong>{charRel.affection ?? 0}</strong></span>
                      )}
                    </div>

                    {cardSeen && charCard ? (
                      <div style={{ background: 'rgba(255,252,245,0.88)', border: '1px solid rgba(168,128,63,0.45)', borderRadius: 6, padding: '8px 10px', lineHeight: 1.65 }}>
                        <div style={{ fontWeight: 700, color: '#8E4A57' }}>饰：{charCard.role}</div>
                        <div style={{ marginTop: 4 }}>{charCard.who}</div>
                        <div style={{ fontStyle: 'italic', color: '#6E5446', marginTop: 4 }}>
                          {charCard.quote_by}：「{charCard.quote}」
                        </div>
                      </div>
                    ) : (
                      <div style={{ color: '#8C7466', fontStyle: 'italic' }}>初见介绍卡尚未翻开。</div>
                    )}
                  </div>
                )}

                {tab === 'fans' && (
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div style={{ fontWeight: 700, color: '#8E4A57' }}>已学会的扇语（{state.knownFans.length}/6）</div>
                    {FAN_GESTURES.slice(0, 3).map((f) => {
                      const known = state.knownFans.includes(f.name);
                      return (
                        <div key={f.name} style={{ display: 'flex', gap: 8, padding: 6, borderRadius: 6, border: '1px solid rgba(168,128,63,0.35)', opacity: known ? 1 : 0.45 }}>
                          <img src={f.icon} alt={f.name} style={{ width: 34, height: 34, objectFit: 'contain' }} />
                          <div>
                            <div style={{ fontWeight: 700 }}>{known ? f.name : '未习得动作'}</div>
                            <div style={{ fontSize: 11.5, color: '#6E5446' }}>
                              {known ? (
                                f.meaning
                              ) : (
                                <>
                                  <span style={{ display: 'inline-block', marginRight: 6, padding: '0 6px', borderRadius: 8, background: 'rgba(231,185,180,0.45)', color: '#8E4A57', fontSize: 10.5, fontWeight: 700, fontStyle: 'normal' }}>怎么学</span>
                                  {f.howToLearn}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {tab === 'evidence' && (
                  <div style={{ display: 'grid', gap: 8 }}>
                    {/* same heading style as the right page (测试记录6 三-3) */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(168,128,63,0.35)', paddingBottom: 6, marginBottom: 2 }}>
                      <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.12em', color: '#A8803F' }}>线索</span>
                      <span className="font-fr" style={{ fontSize: 14, color: '#8E4A57', fontStyle: 'italic' }}>Indices</span>
                      <span style={{ marginLeft: 'auto', fontSize: 12, color: '#6E5446' }}>共 {state.evidence.length} 件</span>
                    </div>
                    {state.evidence.length === 0 ? (
                      <div style={{ color: '#8C7466' }}>尚未收录纸片或目击记录。</div>
                    ) : (
                      state.evidence.slice(0, Math.ceil(state.evidence.length / 2)).map((ev) => (
                        <div key={ev.id} style={{ padding: 8, borderRadius: 6, border: '1px solid #C9A35E', background: 'rgba(255,252,245,0.85)' }}>
                          <div style={{ fontWeight: 700 }}>{ev.title}</div>
                          <div style={{ fontSize: 12, color: '#6E5446', marginTop: 2 }}>{ev.description}</div>
                          {ev.updates.map((u, idx) => (
                            <div key={idx} style={{ fontSize: 11.5, color: '#8E4A57', marginTop: 2 }}>· {u}</div>
                          ))}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {tab === 'wardrobe' && (
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div style={{ fontWeight: 700, color: '#8E4A57' }}>衣箱现有裙装</div>
                    {state.wardrobe.filter((w) => w.owned).map((o) => {
                      const active = o.id === state.currentOutfitId;
                      return (
                        <div key={o.id} style={{ padding: 7, borderRadius: 6, border: active ? '1.5px solid #8E4A57' : '1px solid rgba(168,128,63,0.4)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong>{o.name}</strong>
                            <KButton variant={active ? 'short-pink' : 'short-cream'} minWidthPx={62} heightPx={26} style={{ fontSize: 11 }} onClick={() => onSelectOutfit(o.id)}>
                              {active ? '穿着中' : '换上'}
                            </KButton>
                          </div>
                          <div style={{ fontSize: 11.5, color: '#6E5446', marginTop: 2 }}>
                            {o.description}（本幕已穿 {o.usedCountAct1} 次）
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {tab === 'letters' && (
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div style={{ fontWeight: 700, color: '#8E4A57' }}>近夜流言簿</div>
                    {state.rumors.length === 0 ? (
                      <div style={{ color: '#8C7466' }}>尚未听到过夜流言。</div>
                    ) : (
                      state.rumors.map((r, i) => (
                        <div key={i} style={{ padding: 7, borderRadius: 6, border: '1px solid rgba(168,128,63,0.4)' }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#8E4A57' }}>{r.dayDate}</div>
                          <div style={{ fontSize: 12 }}>后台：{r.backstage}</div>
                          <div style={{ fontSize: 12, color: '#6E5446' }}>扇底：{r.fan}</div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* RIGHT PAGE */}
              <div className="parchment-scroll" style={{ overflowY: 'auto', paddingRight: 10, fontSize: 13 }}>
                {/* Title matches what this page shows */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(168,128,63,0.35)', paddingBottom: 6, marginBottom: 10 }}>
                  {RIGHT_PAGE_TITLES[tab].img ? (
                    <img src={RIGHT_PAGE_TITLES[tab].img} alt={RIGHT_PAGE_TITLES[tab].zh} style={{ height: 22, objectFit: 'contain' }} />
                  ) : (
                    <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.12em', color: '#A8803F' }}>{RIGHT_PAGE_TITLES[tab].zh}</span>
                  )}
                  <span className="font-fr" style={{ fontSize: 14, color: '#8E4A57', fontStyle: 'italic' }}>{RIGHT_PAGE_TITLES[tab].fr}</span>
                </div>

                {tab === 'stats' && (
                  <div style={{ lineHeight: 1.85 }}>
                    <div><strong>掌声（名声）：</strong>{state.stats.clap}</div>
                    <div><strong>才艺：</strong>{state.stats.talent}</div>
                    <div><strong>体力：</strong>{state.stats.stamina} / 100</div>
                    <div><strong>路易金币：</strong>{state.stats.money}</div>
                    <div><strong>杏仁糖：</strong>{state.items.find((x) => x.name === '杏仁糖')?.count ?? 0}</div>
                    {state.stats.talentCosts.length > 0 && (
                      <div style={{ marginTop: 8, fontSize: 12, color: '#6E5446' }}>
                        <strong>近日变动：</strong>
                        {state.stats.talentCosts.slice(-3).map((c, idx) => (
                          <div key={idx}>· {c.note}（{c.delta >= 0 ? `+${c.delta}` : c.delta}）</div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {tab === 'characters' && (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {charLayers.length > 0 && (
                      <div>
                        <div style={{ fontWeight: 700, color: '#8E4A57', marginBottom: 4 }}>已掀开的里层</div>
                        {getDecodedHiddenLayers(selectedCharId, charLayers).map((decoded, idx) => (
                          <div key={idx} style={{ padding: 7, borderRadius: 6, background: 'rgba(231,185,180,0.24)', border: '1px solid #8E4A57', marginBottom: 4, fontSize: 12 }}>
                            {decoded}
                          </div>
                        ))}
                      </div>
                    )}
                    <div>
                      <div style={{ fontWeight: 700, color: '#A8803F', marginBottom: 4 }}>相处回忆摘录（{charMemories.length}）</div>
                      {charMemories.length === 0 ? (
                        <div style={{ fontSize: 12, color: '#8C7466' }}>尚未留下夜晚闲谈摘要。</div>
                      ) : (
                        charMemories.map((m, i) => (
                          <div key={i} style={{ padding: 6, borderBottom: '1px dashed rgba(168,128,63,0.4)', fontSize: 12 }}>
                            <strong>{m.date} · {m.title}：</strong>{m.text}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {tab === 'fans' && (
                  <div style={{ display: 'grid', gap: 8 }}>
                    {FAN_GESTURES.slice(3).map((f) => {
                      const known = state.knownFans.includes(f.name);
                      return (
                        <div key={f.name} style={{ display: 'flex', gap: 8, padding: 6, borderRadius: 6, border: '1px solid rgba(168,128,63,0.35)', opacity: known ? 1 : 0.45 }}>
                          <img src={f.icon} alt={f.name} style={{ width: 34, height: 34, objectFit: 'contain' }} />
                          <div>
                            <div style={{ fontWeight: 700 }}>{known ? f.name : '未习得动作'}</div>
                            <div style={{ fontSize: 11.5, color: '#6E5446' }}>
                              {known ? (
                                f.meaning
                              ) : (
                                <>
                                  <span style={{ display: 'inline-block', marginRight: 6, padding: '0 6px', borderRadius: 8, background: 'rgba(231,185,180,0.45)', color: '#8E4A57', fontSize: 10.5, fontWeight: 700, fontStyle: 'normal' }}>怎么学</span>
                                  {f.howToLearn}
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {tab === 'evidence' && (
                  <div style={{ display: 'grid', gap: 8 }}>
                    {state.evidence.slice(Math.ceil(state.evidence.length / 2)).map((ev) => (
                      <div key={ev.id} style={{ padding: 8, borderRadius: 6, border: '1px solid #C9A35E', background: 'rgba(255,252,245,0.85)' }}>
                        <div style={{ fontWeight: 700 }}>{ev.title}</div>
                        <div style={{ fontSize: 12, color: '#6E5446', marginTop: 2 }}>{ev.description}</div>
                        {ev.linkedTo && ev.linkedTo.map((lk, idx) => (
                          <div key={idx} style={{ fontSize: 11.5, color: '#8E4A57', marginTop: 2 }}>↳ {lk.reason}</div>
                        ))}
                      </div>
                    ))}
                    {state.evidence.length <= 1 && (
                      <div style={{ fontSize: 12, color: '#8C7466' }}>若觉台词或字迹可疑，此处会记下互相印证的线索。</div>
                    )}
                  </div>
                )}

                {tab === 'wardrobe' && (
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div style={{ fontWeight: 700, color: '#A8803F' }}>街市小件与点缀（余钱 {state.stats.money} 路易）</div>
                    {[
                      { name: '新缎带蝴蝶结（换新用）', cost: 4 },
                      { name: '糖炒杏仁糖罐（+2 颗）', cost: 3 },
                    ].map((item) => (
                      <div key={item.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 7, borderRadius: 6, border: '1px solid rgba(168,128,63,0.4)' }}>
                        <span>{item.name}</span>
                        <KButton
                          variant="short-cream"
                          minWidthPx={68}
                          heightPx={26}
                          style={{ fontSize: 11.5 }}
                          disabled={state.stats.money < item.cost}
                          onClick={() => onBuyAccessory(item.cost, item.name)}
                        >
                          {item.cost} 路易
                        </KButton>
                      </div>
                    ))}
                  </div>
                )}

                {tab === 'letters' && (
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div style={{ fontWeight: 700, color: '#8E4A57' }}>母亲家书抄存</div>
                    {state.letters.map((lt) => (
                      <div key={lt.id} style={{ padding: 7, borderRadius: 6, border: '1px solid #C9A35E' }}>
                        <div style={{ fontWeight: 700 }}>{lt.title}</div>
                        {lt.playerReply && <div style={{ fontSize: 12, color: '#8E4A57', marginTop: 4 }}>你的回信：{lt.playerReply}</div>}
                      </div>
                    ))}
                    {state.matchmakerList && (
                      <div style={{ padding: 7, borderRadius: 6, background: 'rgba(231,185,180,0.25)', fontSize: 12 }}>
                        <strong>未撕掉的名单：</strong>{state.matchmakerList.join(' / ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </KProportionalFrame>
        </div>

        {/* Right Character Portrait Circles when viewing Characters tab (006_Handbook.png) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            marginLeft: -12,
            zIndex: 5,
            opacity: tab === 'characters' ? 1 : 0.3,
            pointerEvents: tab === 'characters' ? 'auto' : 'none',
            transition: 'opacity 180ms ease',
          }}
        >
          {CHAR_ORDER.map((cid) => {
            const c = config.portraits.characters[cid];
            const active = selectedCharId === cid;
            return (
              <button
                key={cid}
                type="button"
                onClick={() => setSelectedCharId(cid)}
                title={c?.name || cid}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: active ? '2.5px solid #8E4A57' : '1.5px solid #C9A35E',
                  background: '#F7EEDF',
                  padding: 0,
                  cursor: 'pointer',
                  transform: active ? 'scale(1.12)' : 'scale(1)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
                }}
              >
                <img
                  src={c?.src || './assets/portraits/player_default_cut.png'}
                  alt={c?.name || cid}
                  style={{ width: '165%', height: 'auto', transform: 'translate(-20%, -5%)' }}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
