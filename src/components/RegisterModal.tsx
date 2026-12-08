import React, { useState } from 'react';
import { GenderOption, OriginProvince, PlayerProfile, TalentType } from '../types/game';
import { KButton, KHeader, KNoteButton } from './ui/RococoPrimitives';

interface RegisterModalProps {
  initialProfile: PlayerProfile;
  hint: string;
  onSubmit: (profile: PlayerProfile) => void;
}

const ORIGINS: Array<{ name: OriginProvince; desc: string; color: 'pink' | 'yellow' | 'blue' | 'mint' | 'lilac' }> = [
  { name: '加斯科涅', desc: '说话带点火药味，家里穷得体面', color: 'pink' },
  { name: '布列塔尼', desc: '雨与花岗岩，脾气倔得像石头', color: 'blue' },
  { name: '勃艮第', desc: '葡萄园与老地窖，总惦记家中旧事', color: 'lilac' },
  { name: '普罗旺斯', desc: '被太阳晒暖的口音，袖口常沾薰衣草香', color: 'yellow' },
  { name: '诺曼底', desc: '果园与奶油，耐得住凡尔赛最冷的楼梯间', color: 'mint' },
];

const TALENTS: Array<{ name: TalentType; desc: string; attr: string }> = [
  { name: '金嗓子', desc: '音色通透；唱段判定窗口更宽', attr: '嗓音' },
  { name: '过目不忘', desc: '记词翻倍；能辨认刻意藏住的笔迹', attr: '记性' },
  { name: '天生舞步', desc: '舞步踩拍多一次容错，易进前排', attr: '舞姿' },
  { name: '厚脸皮', desc: '即兴救场限时更宽、评级上调一档', attr: '急智' },
];

export const RegisterModal: React.FC<RegisterModalProps> = ({ initialProfile, hint, onSubmit }) => {
  const [firstName, setFirstName] = useState(initialProfile.firstName);
  const [familyName, setFamilyName] = useState(initialProfile.familyName);
  const [age, setAge] = useState(initialProfile.age);
  const [gender, setGender] = useState<GenderOption>(initialProfile.gender);
  const [origin, setOrigin] = useState<OriginProvince>(initialProfile.origin);
  const [talent, setTalent] = useState<TalentType>(initialProfile.talent);
  const [appearance, setAppearance] = useState(initialProfile.appearance);
  const [personality, setPersonality] = useState(initialProfile.personality);
  const [extraNote, setExtraNote] = useState(initialProfile.extraNote || '');

  const selectedOriginInfo = ORIGINS.find((o) => o.name === origin);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      firstName: firstName.trim() || '塞莱丝特',
      familyName: familyName.trim() || '瓦卢瓦',
      age: Math.max(18, Math.min(35, Number(age) || 19)),
      gender,
      origin,
      talent,
      appearance: appearance.trim() || '黑发灰眼，不太习惯扑太厚的粉',
      personality: personality.trim() || '表面乖巧，心里默默记账',
      extraNote: extraNote.trim() || undefined,
    });
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 75,
        background: 'rgba(18, 11, 13, 0.78)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="rococo-lace-overlay modal-animate parchment-scroll"
        style={{
          width: 'min(940px, 96vw)',
          maxHeight: '92vh',
          overflowY: 'auto',
          borderRadius: 12,
          border: '1.5px solid #A8803F',
          boxShadow: '0 24px 70px rgba(0,0,0,0.65)',
          padding: '16px 24px 20px',
          position: 'relative',
          color: '#4A3226',
        }}
      >
        {/* Decorative gold corners */}
        <img src="./assets/ui/parts/corner_tl.png" alt="" style={{ position: 'absolute', top: 6, left: 6, width: 32, pointerEvents: 'none' }} />
        <img src="./assets/ui/parts/corner_tr.png" alt="" style={{ position: 'absolute', top: 6, right: 6, width: 32, pointerEvents: 'none' }} />
        <img src="./assets/ui/parts/corner_bl.png" alt="" style={{ position: 'absolute', bottom: 6, left: 6, width: 32, pointerEvents: 'none' }} />
        <img src="./assets/ui/parts/corner_br.png" alt="" style={{ position: 'absolute', bottom: 6, right: 6, width: 32, pointerEvents: 'none' }} />

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
          <KHeader>
            <img src="./assets/ui/titles/tt_huamingce.png" alt="剧团花名册" style={{ height: 24, objectFit: 'contain' }} />
            <span style={{ marginLeft: 8, fontSize: 13.5, fontWeight: 600, color: '#6E5446' }}>选角登记</span>
          </KHeader>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(200px, 240px) 1fr',
            gap: 20,
            alignItems: 'start',
          }}
        >
          {/* Left: Player full-body preview + default notebook note (no keepsake selection!) */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              background: 'rgba(255,250,242,0.72)',
              border: '1px solid rgba(168,128,63,0.45)',
              borderRadius: 10,
              padding: '12px 10px',
            }}
          >
            <img
              src="./assets/portraits/player_default_cut.png"
              alt="本人立绘"
              style={{ width: '100%', maxHeight: 270, objectFit: 'contain' }}
            />
            <div
              style={{
                marginTop: 8,
                paddingTop: 8,
                borderTop: '1px dashed rgba(168,128,63,0.45)',
                fontSize: 12.5,
                color: '#6E5446',
                lineHeight: 1.5,
                textAlign: 'center',
              }}
            >
              <strong style={{ color: '#4A3226' }}>随身之物：一个小本子</strong>
              <div>入宫起便揣在裙袋里，只记人名、台词、口风与银钱。</div>
            </div>
          </div>

          {/* Right: Registration ledger form */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div style={{ fontSize: 13, color: '#6E5446' }}>
              {hint || '姑母布瓦罗兹夫人拿着鹅毛笔，等着在花名册上落墨。'}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10 }}>
              <label style={{ fontSize: 13 }}>
                <div style={{ fontWeight: 600, marginBottom: 3 }}>名</div>
                <input className="rococo-input" value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={16} />
              </label>
              <label style={{ fontSize: 13 }}>
                <div style={{ fontWeight: 600, marginBottom: 3 }}>姓（用于「XX 小姐」）</div>
                <input className="rococo-input" value={familyName} onChange={(e) => setFamilyName(e.target.value)} maxLength={16} />
              </label>
              <label style={{ fontSize: 13 }}>
                <div style={{ fontWeight: 600, marginBottom: 3 }}>年龄（18–35）</div>
                <input
                  className="rococo-input"
                  type="number"
                  min={18}
                  max={35}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                />
              </label>
              <div style={{ fontSize: 13 }}>
                <div style={{ fontWeight: 600, marginBottom: 3 }}>身形</div>
                {/* A11: two 64px plaques, right-aligned inside the grid cell */}
                <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                  {(['女', '扶他'] as GenderOption[]).map((g) => (
                    <KButton
                      key={g}
                      type="button"
                      variant={gender === g ? 'short-pink' : 'short-cream'}
                      minWidthPx={64}
                      heightPx={34}
                      // 测试记录6 三-6: selection as clear as the talent cards (pink fill + rim)
                      style={{
                        width: 64,
                        padding: 0,
                        borderRadius: 8,
                        outline: gender === g ? '2px solid #8E4A57' : 'none',
                        outlineOffset: 2,
                        background: gender === g ? 'rgba(231,185,180,0.42)' : undefined,
                        fontWeight: gender === g ? 800 : 500,
                      }}
                      onClick={() => setGender(g)}
                    >
                      {g}
                    </KButton>
                  ))}
                </div>
              </div>
            </div>

            {/* Origin provinces as sticky tags */}
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 5 }}>出身行省</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {ORIGINS.map((o) => (
                  <KNoteButton
                    key={o.name}
                    color={o.color}
                    active={origin === o.name}
                    onClick={() => setOrigin(o.name)}
                    style={
                      origin === o.name
                        ? { outline: '2px solid #8E4A57', outlineOffset: 1, borderRadius: 6, background: 'rgba(231,185,180,0.42)', fontWeight: 800 }
                        : undefined
                    }
                  >
                    {o.name}
                  </KNoteButton>
                ))}
              </div>
              {selectedOriginInfo && (
                <div style={{ fontSize: 12, color: '#6E5446', marginTop: 4 }}>
                  {selectedOriginInfo.name}：{selectedOriginInfo.desc}
                </div>
              )}
            </div>

            {/* Talent 4 options */}
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 5 }}>自带天赋（影响小游戏手感与隐藏发现）</div>
              {/* A11: four talents as a 2×2 grid instead of 3+1 */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                {TALENTS.map((t) => {
                  const selected = talent === t.name;
                  return (
                    <button
                      key={t.name}
                      type="button"
                      onClick={() => setTalent(t.name)}
                      style={{
                        textAlign: 'left',
                        padding: '8px 11px',
                        borderRadius: 8,
                        border: selected ? '1.5px solid #8E4A57' : '1px solid rgba(168,128,63,0.45)',
                        background: selected ? 'rgba(231,185,180,0.42)' : 'rgba(255,250,242,0.84)',
                        color: '#4A3226',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                        {t.name} <span style={{ fontSize: 11.5, color: '#8E4A57' }}>· {t.attr}</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#6E5446', marginTop: 2 }}>{t.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label style={{ fontSize: 13 }}>
                <div style={{ fontWeight: 600, marginBottom: 3 }}>外貌印象</div>
                <input className="rococo-input" value={appearance} onChange={(e) => setAppearance(e.target.value)} maxLength={60} />
              </label>
              <label style={{ fontSize: 13 }}>
                <div style={{ fontWeight: 600, marginBottom: 3 }}>性情底色</div>
                <input className="rococo-input" value={personality} onChange={(e) => setPersonality(e.target.value)} maxLength={60} />
              </label>
            </div>

            <label style={{ fontSize: 13 }}>
              <div style={{ fontWeight: 600, marginBottom: 3 }}>自注一句（选填）</div>
              <input
                className="rococo-input"
                value={extraNote}
                onChange={(e) => setExtraNote(e.target.value)}
                placeholder="譬如习惯把左袖折起半寸，或最怕冷风……"
                maxLength={70}
              />
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
              <KButton type="submit" variant="long-pink" minWidthPx={210} heightPx={40}>
                签下名字 · 进剧场后台
              </KButton>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
