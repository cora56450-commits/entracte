import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ApiSettings,
  CharacterRelationStats,
  ChoiceOption,
  FanGestureName,
  GameConfig,
  GameState,
  LocationId,
  MinigameRuntimeResult,
  PlayerProfile,
  PlayPreferences,
  SaveSlotData,
} from './types/game';
import { DEFAULT_CONFIG, loadRuntimeConfig } from './data/defaultConfig';
import { getAct1Days, getAct1Fallback, getIntroCards } from './data/scriptLoader';
import { drawTopicsForTalk } from './data/prompts';
import { advanceScript, createInitialGameState, dismissIntroCard, FAN_GESTURES } from './engine/interpreter';
import { scriptedClapFor } from './engine/scriptedClap';
import { applyStatExpression, interpolateText } from './engine/conditionEval';
import { bgImageSrc } from './engine/bgAsset';
import {
  hasAnySave,
  loadApiSettings,
  loadChosenChoices,
  loadPlayPreferences,
  loadReadLines,
  markChoiceAsChosen,
  markLineAsRead,
  recordGalleryUnlock,
  saveApiSettings,
  savePlayPreferences,
  saveToSlot,
} from './engine/saveManager';

import { TitleScreen } from './components/TitleScreen';
import { SettingsModal } from './components/SettingsModal';
import { SaveLoadModal } from './components/SaveLoadModal';
import { GalleryModal } from './components/GalleryModal';
import { PauseMenuModal } from './components/PauseMenuModal';
import { ConfirmModal } from './components/ConfirmModal';
import { DemoEndScreen } from './components/DemoEndScreen';
import { RegisterModal } from './components/RegisterModal';
import { StageChrome } from './components/StageChrome';
import { StagePortraits } from './components/StagePortraits';
import { DialogueBox } from './components/DialogueBox';
import { TermHintCard, loadSeenTerms, saveSeenTerms, termEntry } from './components/TermHintCard';
import { IntroCardOverlay } from './components/IntroCardOverlay';
import {
  CornerFanTip,
  PlaybillOverlay,
  RumorOverlay,
  SceneTitleOverlay,
  ShowNoteOverlay,
  SkipNoteOverlay,
} from './components/StageOverlays';
import { ScheduleHubModal } from './components/ScheduleHubModal';
import { ScheduleMapView } from './components/ScheduleMapView';
import { SingMinigame } from './components/minigames/SingMinigame';
import { LinesMinigame } from './components/minigames/LinesMinigame';
import { DanceMinigame } from './components/minigames/DanceMinigame';
import { ImprovMinigame } from './components/minigames/ImprovMinigame';
import { QuizModal } from './components/minigames/QuizModal';
import { CavagnoleModal } from './components/minigames/CavagnoleModal';
import { FreeTalkChoiceModal, FreeTalkOverlay } from './components/FreeTalkOverlay';
import { HandbookModal } from './components/HandbookModal';
import {
  LetterReadModal,
  LetterReplyModal,
  MatchmakerListModal,
  PremiereResultModal,
} from './components/LetterModals';
import { KButton, KHeader } from './components/ui/RococoPrimitives';
import { X } from 'lucide-react';

const SLOT_TEXT: Record<string, string> = {
  morning: '晨',
  afternoon: '午后',
  night: '夜',
};

const BG_NAMES: Record<string, string> = {
  bg01: '小剧场舞台',
  bg02: '小剧场观众席',
  bg03: '空剧场',
  backstage: '剧场后台',
  aunt_apartment: '姑母套间',
  gallery: '凡尔赛长廊',
  hall_of_mirrors: '镜厅',
  card_room: '王后牌局厅',
  supper_room: '夜宵小厅',
  lucien_apartment: '吕西安套间',
  title: '凡尔赛小剧场',
};

export function App() {
  const days = useMemo(() => getAct1Days(), []);
  const fallback = useMemo(() => getAct1Fallback(), []);
  const introCards = useMemo(() => getIntroCards(), []);

  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [apiSettings, setApiSettings] = useState<ApiSettings>(() => loadApiSettings());
  const [playPrefs, setPlayPrefs] = useState<PlayPreferences>(() => loadPlayPreferences());
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [returningToTitle, setReturningToTitle] = useState(false);

  // Global cross-save progress records
  const [readLines, setReadLines] = useState<Set<string>>(() => loadReadLines());
  const [chosenKeys, setChosenKeys] = useState<Set<string>>(() => loadChosenChoices());
  const [hasUnsavedProgress, setHasUnsavedProgress] = useState(false);

  // Overlays & Menus
  const [showPauseMenu, setShowPauseMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [saveModalState, setSaveModalState] = useState<{ mode: 'load' | 'save_or_load'; tab: 'save' | 'load' } | null>(null);
  const [showGallery, setShowGallery] = useState(false);
  const [showHandbook, setShowHandbook] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showFanOverlay, setShowFanOverlay] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    body: string;
    cancelLabel: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // Playback states
  const [autoPlay, setAutoPlay] = useState(false);
  const [fastForwardToggle, setFastForwardToggle] = useState(false);
  const [ctrlHeld, setCtrlHeld] = useState(false);
  const [hideUi, setHideUi] = useState(false);
  const [debugAlign, setDebugAlign] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [chainCurtain, setChainCurtain] = useState<string | null>(null);
  const epilogueSavedRef = useRef(false);

  const effectiveFastForward = fastForwardToggle || ctrlHeld;

  useEffect(() => {
    loadRuntimeConfig().then((loaded) => setConfig(loaded));
    // warm the cache for the handbook's book spread (测试记录6 三-1)
    const book = new Image();
    book.src = './assets/ui/k/k_book.png';
  }, []);

  const flashToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 3200);
  }, []);

  // Stamina changes made by the script (choices, [stat], a fixed night event's rest): toast once, then clear.
  useEffect(() => {
    const note = gameState?.pendingStatToast;
    if (!note) return;
    flashToast(note);
    setGameState((prev) => (prev && prev.pendingStatToast ? { ...prev, pendingStatToast: undefined } : prev));
  }, [gameState?.pendingStatToast, flashToast]);

  // Independent gallery unlock tracking & standalone premiere epilogue save
  useEffect(() => {
    if (!gameState) return;
    recordGalleryUnlock({
      bg: gameState.bg,
      cg: gameState.cg?.id,
      demoCompleted: gameState.screen === 'demo_end',
    });
    if (gameState.screen === 'demo_end' && !epilogueSavedRef.current) {
      epilogueSavedRef.current = true;
      setAutoPlay(false);
      setFastForwardToggle(false);
      setHideUi(false);
      saveToSlot('premiere_curtain', gameState, '第一幕谢幕');
      setHasUnsavedProgress(false);
    }
  }, [gameState?.bg, gameState?.cg?.id, gameState?.screen]);

  const enrichFreeTalkSession = (s: GameState): GameState => {
    if (!s.freeTalkSession || s.freeTalkSession.drawnTopics.length > 0) return s;
    const topics = drawTopicsForTalk(s.freeTalkSession.charId, s);
    return {
      ...s,
      freeTalkSession: {
        ...s.freeTalkSession,
        drawnTopics: topics.map((t) => `${t.id}::${t.label}`),
      },
    };
  };

  const commitState = useCallback(
    (next: GameState, options?: { autoSave?: boolean; clean?: boolean }) => {
      const finalState = enrichFreeTalkSession(next);
      setGameState(finalState);
      if (options?.clean) {
        setHasUnsavedProgress(false);
      } else {
        setHasUnsavedProgress(true);
      }
      if (options?.autoSave) {
        saveToSlot('auto', finalState);
      }
    },
    []
  );

  const recordCurrentLineRead = useCallback((stateObj: GameState | null) => {
    const key = stateObj?.recentLine?.lineKey;
    if (!key) return;
    markLineAsRead(key);
    setReadLines((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }, []);

  const handleSaveApiSettings = (next: ApiSettings, nextPrefs?: PlayPreferences) => {
    setApiSettings(next);
    saveApiSettings(next);
    if (nextPrefs) {
      setPlayPrefs(nextPrefs);
      savePlayPreferences(nextPrefs);
    }
  };

  const startFreshGame = () => {
    setAutoPlay(false);
    setFastForwardToggle(false);
    setCtrlHeld(false);
    setHideUi(false);
    setShowPauseMenu(false);
    epilogueSavedRef.current = false;
    const initial = createInitialGameState(config, days[1]);
    const started = advanceScript(initial, days, config);
    commitState(started, { autoSave: true, clean: true });
  };

  const handleTitleNewGameClick = () => {
    if (hasAnySave()) {
      setConfirmState({
        title: '重新登记一位新人？',
        body: '本子里的旧页不会被删。',
        cancelLabel: '算了',
        confirmLabel: '重新登记',
        onConfirm: () => {
          setConfirmState(null);
          startFreshGame();
        },
      });
    } else {
      startFreshGame();
    }
  };

  const handleLoadSlot = (slot: SaveSlotData) => {
    setAutoPlay(false);
    setFastForwardToggle(false);
    setCtrlHeld(false);
    setHideUi(false);
    setShowPauseMenu(false);
    setSaveModalState(null);
    epilogueSavedRef.current = slot.state.screen === 'demo_end';
    commitState(structuredClone(slot.state), { clean: true });
  };

  const executeReturnToTitle = () => {
    setAutoPlay(false);
    setFastForwardToggle(false);
    setCtrlHeld(false);
    setHideUi(false);
    setShowPauseMenu(false);
    setConfirmState(null);
    setReturningToTitle(true);
    setGameState(null);
    setHasUnsavedProgress(false);
  };

  const handleRequestReturnToTitle = () => {
    if (!hasUnsavedProgress) {
      executeReturnToTitle();
    } else {
      setConfirmState({
        title: '回到标题页？',
        body: '今天还没记进本子的部分会丢掉。',
        cancelLabel: '留下',
        confirmLabel: '回标题',
        onConfirm: executeReturnToTitle,
      });
    }
  };

  const baseModalOpen = Boolean(
    showPauseMenu ||
      confirmState ||
      saveModalState ||
      showSettings ||
      showGallery ||
      showHandbook ||
      showHistory ||
      showFanOverlay
  );

  const isStageInterruptingNode = (s: GameState): boolean =>
    Boolean(
      s.pendingIntroCards.length > 0 ||
        s.pendingChoice ||
        s.pendingRegister ||
        s.pendingNote ||
        s.pendingPlaybill ||
        s.pendingQuiz ||
        s.pendingMinigame ||
        s.pendingRumor ||
        s.pendingLetter ||
        s.pendingLetterReply ||
        s.pendingMatchmaker ||
        s.pendingPremiereResult ||
        s.activeSlot ||
        s.freeTalkChoice ||
        s.freeTalkSession ||
        chainCurtain
    );

  // B5: first-time explanation of a term, in a troupe member's voice.
  const [seenTerms, setSeenTerms] = useState<Set<string>>(() => loadSeenTerms());
  const activeTermKey: string | null = (() => {
    if (!gameState || gameState.screen !== 'playing' || baseModalOpen || hideUi) return null;
    let key: string | null = null;
    if (gameState.freeTalkSession) {
      const cid = gameState.freeTalkSession.charId;
      key = config.portraits.characters[cid]?.loveInterest ? `rel_${cid}` : 'rel_affection';
    } else if (gameState.activeSlot && !gameState.showScheduleHub) {
      key = 'wardrobe';
    } else if (!isStageInterruptingNode(gameState) && !gameState.sceneTitle && !gameState.skipNote && gameState.recentLine) {
      key = 'topbar';
    }
    return key && !seenTerms.has(key) ? key : null;
  })();
  const activeTerm = activeTermKey && gameState ? termEntry(activeTermKey, gameState, config) : null;
  const dismissTerm = useCallback(() => {
    if (!activeTermKey) return;
    setSeenTerms((prev) => {
      const next = new Set(prev);
      next.add(activeTermKey);
      saveSeenTerms(next);
      return next;
    });
  }, [activeTermKey]);
  const isAnyModalOpen = baseModalOpen || Boolean(activeTerm);

  const handleAdvance = useCallback(() => {
    if (!gameState || gameState.screen !== 'playing') return;
    if (isAnyModalOpen || isStageInterruptingNode(gameState) || hideUi) return;

    recordCurrentLineRead(gameState);
    const prevDay = gameState.dayIndex;
    const next = advanceScript(gameState, days, config);
    commitState(next, { autoSave: next.dayIndex !== prevDay || Boolean(next.pendingRumor) });
    if (next.lastOutfitPenaltyNote && next.dayIndex !== prevDay) {
      flashToast(next.lastOutfitPenaltyNote);
    }
  }, [gameState, isAnyModalOpen, hideUi, recordCurrentLineRead, days, config, commitState, flashToast]);

  // Fast-forward loop (Ctrl hold or toggle) strictly honoring skipRead & stop conditions
  useEffect(() => {
    if (!effectiveFastForward || !gameState || gameState.screen !== 'playing') return;
    if (isAnyModalOpen || hideUi) return;

    if (isStageInterruptingNode(gameState)) {
      setFastForwardToggle(false);
      return;
    }

    if (playPrefs.skipRead && gameState.recentLine?.lineKey && !readLines.has(gameState.recentLine.lineKey)) {
      setFastForwardToggle(false);
      return;
    }

    const t = window.setTimeout(() => {
      recordCurrentLineRead(gameState);
      const next = advanceScript(gameState, days, config);
      commitState(next, { autoSave: next.dayIndex !== gameState.dayIndex || Boolean(next.pendingRumor) });
    }, 62);
    return () => window.clearTimeout(t);
  }, [
    effectiveFastForward,
    gameState,
    isAnyModalOpen,
    hideUi,
    playPrefs.skipRead,
    readLines,
    recordCurrentLineRead,
    days,
    config,
    commitState,
  ]);

  // Optional auto-play cadence when active (paused cleanly when menu/modals open)
  useEffect(() => {
    if (!autoPlay || effectiveFastForward || !gameState || gameState.screen !== 'playing') return;
    if (isAnyModalOpen || isStageInterruptingNode(gameState) || gameState.sceneTitle || gameState.skipNote || hideUi) {
      return;
    }
    const ms = Math.max(1200, Math.round(playPrefs.autoIntervalSec * 1000));
    const t = window.setTimeout(() => {
      handleAdvance();
    }, ms);
    return () => window.clearTimeout(t);
  }, [autoPlay, effectiveFastForward, gameState, isAnyModalOpen, hideUi, playPrefs.autoIntervalSec, handleAdvance]);

  // Global keyboard shortcuts: Esc (Pause menu), H (Hide UI), Ctrl (Fast-forward), F9 (Height align)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;

      if (e.key === 'Control' && gameState?.screen === 'playing' && !isAnyModalOpen && !isStageInterruptingNode(gameState)) {
        setCtrlHeld(true);
        return;
      }

      if (e.key === 'F9') {
        e.preventDefault();
        setDebugAlign((v) => !v);
        return;
      }

      if (inInput) return;

      // Top-most minor popups handle Escape cleanly
      if (e.key === 'Escape') {
        if (confirmState || showGallery || saveModalState) return; // handled inside child capture listener
        if (showSettings) {
          setShowSettings(false);
          return;
        }
        if (showHandbook) {
          setShowHandbook(false);
          return;
        }
        if (showHistory) {
          setShowHistory(false);
          return;
        }
        if (showFanOverlay) {
          setShowFanOverlay(false);
          return;
        }
        if (gameState?.screen === 'playing') {
          e.preventDefault();
          if (hideUi) {
            setHideUi(false);
          } else {
            setShowPauseMenu((v) => !v);
          }
        }
        return;
      }

      // H toggles Hide UI during stage scenes (yields inside minigames / free talk / modals)
      if ((e.key === 'h' || e.key === 'H') && gameState?.screen === 'playing' && !isAnyModalOpen && !isStageInterruptingNode(gameState)) {
        e.preventDefault();
        setHideUi((v) => !v);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control') {
        setCtrlHeld(false);
      }
    };

    const onBlur = () => {
      setCtrlHeld(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [gameState, isAnyModalOpen, confirmState, showGallery, saveModalState, showSettings, showHandbook, showHistory, showFanOverlay, hideUi]);

  const handleChoose = (opt: ChoiceOption) => {
    if (!gameState) return;
    if (opt.choiceKey) {
      markChoiceAsChosen(opt.choiceKey);
      setChosenKeys((prev) => {
        const nextSet = new Set(prev);
        nextSet.add(opt.choiceKey!);
        return nextSet;
      });
    }
    recordCurrentLineRead(gameState);

    let next: GameState = { ...gameState, pendingChoice: null };
    for (const eff of opt.effects || []) {
      next = applyStatExpression(eff, next, config);
    }
    const targetIp = days[next.dayIndex]?.labels[opt.target];
    if (targetIp !== undefined) {
      next.ip = targetIp;
    }
    commitState(advanceScript(next, days, config));
  };

  const handleDismissIntroCard = () => {
    if (!gameState || gameState.pendingIntroCards.length === 0) return;
    commitState(dismissIntroCard(gameState, days, config));
  };

  const handleRegisterSubmit = (profile: PlayerProfile) => {
    if (!gameState) return;
    const next: GameState = {
      ...gameState,
      profile,
      pendingRegister: null,
    };
    commitState(advanceScript(next, days, config), { autoSave: true });
  };

  const handleQuizComplete = (correctCount: number) => {
    if (!gameState) return;
    const next: GameState = {
      ...gameState,
      pendingQuiz: null,
      lastQuizCorrect: correctCount,
    };
    commitState(advanceScript(next, days, config));
  };

  // 测试记录6 四 7-1: the result card shows the clap the script will actually add
  const clapForGrade = (grade: string): number | undefined => {
    if (!gameState || gameState.pendingMinigame?.params?.chain) return undefined;
    const nodes = days[gameState.dayIndex]?.nodes;
    if (!nodes) return undefined;
    return scriptedClapFor(nodes, gameState.ip, gameState, grade);
  };

  const handleMinigameComplete = (res: MinigameRuntimeResult) => {
    if (!gameState) return;
    // only chain parts (they carry params.chain) move the chain on; the premiere accident improv
    // runs inside the chain but must not use up a part (测试记录6: 谢幕台词 was skipped)
    const isChainPart = Boolean(gameState.pendingMinigame?.params?.chain);
    let next: GameState = {
      ...gameState,
      pendingMinigame: null,
      lastMinigame: res,
      stats: {
        ...gameState.stats,
        money: Math.max(0, gameState.stats.money + (res.betWonDelta ?? 0)),
      },
    };

    if (next.chainState && isChainPart) {
      const ch = { ...next.chainState };
      ch.totalClap += res.clap;
      if (typeof res.percent === 'number') {
        ch.percentages = [...ch.percentages, res.percent];
      }
      ch.currentIndex += 1;

      if (ch.accidentRandom && !ch.accidentTriggered && ch.currentIndex === 2 && ch.accidents.length > 0) {
        const picked = ch.accidents[Math.floor(Math.random() * ch.accidents.length)];
        ch.accidentTriggered = true;
        next.vars = { ...next.vars, accident: picked.id };
        next.chainState = ch;
        const accidentIp = days[next.dayIndex]?.labels['首演_事故'];
        if (accidentIp !== undefined) {
          next.ip = accidentIp;
        }
        setChainCurtain('帷幕拉起，台上忽然响起一阵骚动……');
        window.setTimeout(() => {
          setChainCurtain(null);
          commitState(advanceScript(next, days, config));
        }, 550);
        return;
      }

      if (ch.currentIndex < ch.parts.length) {
        next.chainState = ch;
        const nextKind = ch.parts[ch.currentIndex];
        const partName =
          nextKind === 'sing' ? '第二幕 · 牧羊歌对唱' : nextKind === 'dance' ? '第二场 · 牧羊女群舞' : '终场 · 谢幕台词';
        setChainCurtain(`帷幕轻落 · 即将接入：${partName}`);
        window.setTimeout(() => {
          setChainCurtain(null);
          commitState({
            ...next,
            pendingMinigame: {
              kind: nextKind,
              params: { level: ch.difficulty === 'easy' ? '1' : '2', chain: ch.id },
              difficulty: ch.difficulty,
            },
          });
        }, 550);
        return;
      }

      next.lastChainClap = ch.totalClap;
      next.chainState = null;
    }

    commitState(advanceScript(next, days, config));
  };

  const incrementNightOutfitUsage = (s: GameState): GameState => {
    if (s.activeSlot?.slot !== 'night') return s;
    const updatedWardrobe = s.wardrobe.map((o) =>
      o.id === s.currentOutfitId ? { ...o, usedCountAct1: o.usedCountAct1 + 1 } : o
    );
    return { ...s, wardrobe: updatedWardrobe };
  };

  const handleMapSelectLocation = (locId: LocationId) => {
    if (!gameState || !gameState.activeSlot) return;
    const slot = gameState.activeSlot;
    const ev = slot.mapEvents[locId];
    let next = incrementNightOutfitUsage(gameState);

    if (ev) {
      const evKey = `${next.dayIndex}:${locId}:${ev.target}`;
      const targetIp = days[next.dayIndex]?.labels[ev.target];
      next = {
        ...next,
        activeSlot: null,
        showScheduleHub: false,
        triggeredOnceEvents: ev.mode === 'once' ? [...next.triggeredOnceEvents, evKey] : next.triggeredOnceEvents,
        visitedLocationsEver: next.visitedLocationsEver.includes(locId)
          ? next.visitedLocationsEver
          : [...next.visitedLocationsEver, locId],
        ip: targetIp !== undefined ? targetIp : slot.resumeIp,
      };
      commitState(advanceScript(next, days, config));
      return;
    }

    const locCfg = config.locations[locId];
    next = {
      ...next,
      bg: locCfg?.bg || next.bg,
      activeSlot: null,
      showScheduleHub: false,
      visitedLocationsEver: next.visitedLocationsEver.includes(locId)
        ? next.visitedLocationsEver
        : [...next.visitedLocationsEver, locId],
      ip: slot.resumeIp,
      recentLine: {
        speaker: '旁白',
        text: `你在${locCfg?.name || locId}逗留了片刻，听见远处的笑声与烛火轻微的噼啪声。`,
        isNarration: true,
        isHint: false,
      },
    };
    commitState(next);
  };

  const startFreeTalkAtLocation = (
    baseState: GameState,
    locId: LocationId,
    charId: string,
    resumeIp: number,
    openerDone = false
  ): GameState => {
    const locCfg = config.locations[locId];
    const group = locCfg?.group || '私下组';
    const openers = fallback.openers[charId]?.[group];
    const history: NonNullable<GameState['freeTalkSession']>['history'] = [];

    if (!openerDone && openers && openers.length > 0) {
      const beat = openers[Math.floor(Math.random() * openers.length)];
      for (const b of beat) {
        history.push({
          speaker: b.isNarration ? 'narration' : 'npc',
          text: interpolateText(b.text.replace(/\{家族\}/g, baseState.profile.familyName), baseState, config),
        });
      }
    } else if (!openerDone) {
      history.push({
        speaker: 'npc',
        text: `德·${baseState.profile.familyName}小姐，恰好在这里遇见你。`,
      });
    }

    const topics = drawTopicsForTalk(charId, baseState);

    // B3: with a working API he opens the talk himself (an action + a line, no candle);
    // the scripted opener above is kept only as the fallback.
    const apiReady = Boolean(apiSettings.testedOk && apiSettings.apiKey.trim());
    const awaitingOpener = !openerDone && apiReady;
    const openerFallback = awaitingOpener ? history.splice(0, history.length) : undefined;

    return {
      ...baseState,
      bg: locCfg?.bg || baseState.bg,
      portraits: [{ charId, mood: '平静', position: 'center' }],
      activeSlot: null,
      showScheduleHub: false,
      freeTalkChoice: null,
      talkedToday: baseState.talkedToday.includes(charId)
        ? baseState.talkedToday
        : [...baseState.talkedToday, charId],
      freeTalkSession: {
        charId,
        location: locId,
        nightTalk: baseState.activeSlot?.slot === 'night',
        turnsLeft: config.limits.freeTalkMaxTurns,
        maxTurns: config.limits.freeTalkMaxTurns,
        drawnTopics: topics.map((t) => `${t.id}::${t.label}`),
        history,
        sessionDelta: { trust: 0, special: 0, affection: 0 },
        consecutiveFailures: 0,
        latestMood: '平静',
        ended: false,
        resumeIp,
        awaitingOpener,
        openerFallback,
      },
    };
  };

  const handleMapSelectCharacter = (locId: LocationId, charId: string) => {
    if (!gameState || !gameState.activeSlot) return;
    const next = incrementNightOutfitUsage(gameState);
    commitState(startFreeTalkAtLocation(next, locId, charId, gameState.activeSlot.resumeIp, false));
  };

  const handleMorningTrain = () => {
    if (!gameState || !gameState.activeSlot) return;
    const next: GameState = {
      ...gameState,
      activeSlot: null,
      showScheduleHub: false,
      morningDone: true,
      currentSlot: 'afternoon',
      ip: gameState.activeSlot.resumeIp,
      stats: {
        ...gameState.stats,
        talent: Math.min(config.limits.statMax, gameState.stats.talent + config.limits.morningTrainTalentGain),
        stamina: Math.max(0, gameState.stats.stamina - config.limits.morningTrainStaminaCost),
      },
    };
    flashToast(
      `晨间练功完成：才艺 +${config.limits.morningTrainTalentGain}，体力 -${config.limits.morningTrainStaminaCost}`
    );
    commitState(advanceScript(next, days, config));
  };

  const handleRestOrSleep = () => {
    if (!gameState || !gameState.activeSlot) return;
    const isMorning = gameState.activeSlot.slot === 'morning';
    const gain = isMorning ? config.limits.morningRestStaminaGain : config.limits.nightSleepStaminaGain;
    const next: GameState = {
      ...gameState,
      activeSlot: null,
      showScheduleHub: false,
      morningDone: isMorning ? true : gameState.morningDone,
      currentSlot: isMorning ? 'afternoon' : gameState.currentSlot,
      ip: gameState.activeSlot.resumeIp,
      stats: {
        ...gameState.stats,
        stamina: Math.min(config.limits.statMax, gameState.stats.stamina + gain),
      },
    };
    flashToast(`好生歇息了一会儿：体力 +${gain}`);
    commitState(advanceScript(next, days, config));
  };

  const handlePeekFanGesture = (gesture: FanGestureName) => {
    if (!gameState || gameState.knownFans.includes(gesture)) return;
    commitState({
      ...gameState,
      knownFans: [...gameState.knownFans, gesture],
    });
    flashToast(`你在廊柱旁留意到贵妇们的暗号，暗暗记下了扇语「${gesture}」！`);
  };

  const handleConsumeCandy = () => {
    if (!gameState) return;
    commitState({
      ...gameState,
      items: gameState.items
        .map((it) => (it.name === '杏仁糖' ? { ...it, count: Math.max(0, it.count - 1) } : it))
        .filter((it) => it.count > 0),
    });
  };

  const handleUpdateFreeTalkSession = (
    updater: (prev: NonNullable<GameState['freeTalkSession']>) => NonNullable<GameState['freeTalkSession']>,
    statDelta?: Partial<CharacterRelationStats>
  ) => {
    setGameState((prev) => {
      if (!prev || !prev.freeTalkSession) return prev;
      const updatedSession = updater(prev.freeTalkSession);
      let nextChars = prev.stats.characters;
      if (statDelta) {
        const cid = updatedSession.charId;
        const isLI = Boolean(config.portraits.characters[cid]?.loveInterest);
        const cur = prev.stats.characters[cid] || (isLI ? { trust: 0, special: 0 } : { affection: 0 });
        nextChars = {
          ...prev.stats.characters,
          [cid]: isLI
            ? {
                trust: Math.max(0, Math.min(100, (cur.trust ?? 0) + (statDelta.trust ?? 0))),
                special: Math.max(0, Math.min(100, (cur.special ?? 0) + (statDelta.special ?? 0))),
              }
            : {
                affection: Math.max(0, Math.min(100, (cur.affection ?? 0) + (statDelta.affection ?? 0))),
              },
        };
      }
      const nextPortraits = prev.portraits.map((p) =>
        p.charId === updatedSession.charId ? { ...p, mood: updatedSession.latestMood } : p
      );
      return {
        ...prev,
        portraits: nextPortraits,
        freeTalkSession: updatedSession,
        stats: {
          ...prev.stats,
          characters: nextChars,
        },
      };
    });
    setHasUnsavedProgress(true);
  };

  const handleFinishFreeTalk = (
    finalSession: NonNullable<GameState['freeTalkSession']>,
    memorySummary?: string
  ) => {
    if (!gameState) return;
    const cid = finalSession.charId;
    const nextMemories = { ...gameState.memories };
    if (memorySummary) {
      const existing = [...(nextMemories[cid] || [])];
      existing.push({
        date: gameState.dayMeta.date,
        title: config.locations[finalSession.location]?.name || '闲谈',
        text: memorySummary,
      });
      if (existing.length > config.limits.maxMemoriesPerChar) {
        const firstTwo = `${existing[0].text}；${existing[1].text}`.slice(0, 48);
        existing.splice(0, 2, { date: existing[1].date, title: '合记', text: firstTwo });
      }
      nextMemories[cid] = existing;
    }

    const topicIds = finalSession.drawnTopics.map((x) => x.split('::')[0]).filter(Boolean);
    const prevRecent = gameState.recentTopics[cid] || [];
    const nextRecent = {
      ...gameState.recentTopics,
      [cid]: [...prevRecent, ...topicIds].slice(-6),
    };

    const talkGain = finalSession.nightTalk
      ? Math.max(0, Math.min(config.limits.statMax, gameState.stats.stamina + (config.limits.nightTalkStaminaGain ?? 5)) - gameState.stats.stamina)
      : 0;
    const next: GameState = {
      ...gameState,
      freeTalkSession: null,
      portraits: [],
      memories: nextMemories,
      recentTopics: nextRecent,
      ip: finalSession.resumeIp,
      stats: talkGain
        ? { ...gameState.stats, stamina: gameState.stats.stamina + talkGain }
        : gameState.stats,
    };
    if (talkGain) flashToast(`聊了一会儿，心里松快些：体力 +${talkGain}`);
    commitState(advanceScript(next, days, config), { autoSave: true });
  };

  const handleBuyAccessory = (cost: number, name: string) => {
    if (!gameState || gameState.stats.money < cost) return;
    if (name.includes('杏仁糖')) {
      const existing = gameState.items.find((i) => i.name === '杏仁糖');
      const items = existing
        ? gameState.items.map((i) => (i.name === '杏仁糖' ? { ...i, count: i.count + 2 } : i))
        : [...gameState.items, { name: '杏仁糖', count: 2 }];
      commitState({
        ...gameState,
        stats: { ...gameState.stats, money: gameState.stats.money - cost },
        items,
      });
      flashToast('购得两颗银纸杏仁糖。');
    } else {
      const wardrobe = gameState.wardrobe.map((w) =>
        w.id === gameState.currentOutfitId ? { ...w, usedCountAct1: 0 } : w
      );
      commitState({
        ...gameState,
        stats: { ...gameState.stats, money: gameState.stats.money - cost },
        wardrobe,
      });
      flashToast('换上一副新缎带，今夜常服重计新裁次数。');
    }
  };

  const candyCount = gameState?.items.find((i) => i.name === '杏仁糖')?.count ?? 0;
  const disableManualSave = Boolean(
    gameState && (gameState.pendingMinigame || gameState.freeTalkSession || gameState.pendingQuiz)
  );

  return (
    <div
      className="rococo-shell-bg"
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        className="theatre-viewport"
        onWheel={(e) => {
          if (
            e.deltaY < -10 &&
            gameState?.screen === 'playing' &&
            !isAnyModalOpen &&
            !isStageInterruptingNode(gameState) &&
            !hideUi
          ) {
            setShowHistory(true);
          }
        }}
      >
        {!gameState ? (
          <TitleScreen
            apiSettings={apiSettings}
            skipOpeningVideo={returningToTitle}
            onStartNewGame={handleTitleNewGameClick}
            onOpenLoad={() => setSaveModalState({ mode: 'load', tab: 'load' })}
            onOpenSettings={() => setShowSettings(true)}
            onOpenGallery={() => setShowGallery(true)}
            onQuickContinue={handleLoadSlot}
          />
        ) : gameState.screen === 'demo_end' ? (
          <DemoEndScreen
            playbillLines={gameState.endingPlaybillLines}
            onReturnToTitle={executeReturnToTitle}
            onOpenGallery={() => setShowGallery(true)}
          />
        ) : (
          <div
            style={{ position: 'relative', width: '100%', height: '100%' }}
            onClick={() => {
              if (hideUi) setHideUi(false);
            }}
            onContextMenu={(e) => {
              if (hideUi) {
                e.preventDefault();
                setHideUi(false);
              }
            }}
          >
            {/* Scene Background OR Full-Bleed Real CG Image (cg01..cg09.png) */}
            {(() => {
              const stageSrc = gameState.cg ? `./assets/cg/${gameState.cg.id}.png` : bgImageSrc(gameState.bg);
              // 测试记录6 二-3: a CG whose face sits behind the dialogue box gets zoomed and lifted
              const frame = gameState.cg ? config.cgFraming?.[gameState.cg.id] : undefined;
              const zoom = frame ? Math.max(1, frame.zoom) : 1;
              const over = (zoom - 1) * 100;
              return stageSrc ? (
                <img
                  src={stageSrc}
                  alt={gameState.cg ? gameState.cg.id : gameState.bg}
                  style={{
                    position: 'absolute',
                    left: `${-over * (frame?.anchorX ?? 0.5)}%`,
                    top: `${-over * (frame?.anchorY ?? 0.5)}%`,
                    width: `${zoom * 100}%`,
                    height: `${zoom * 100}%`,
                    objectFit: 'cover',
                  }}
                />
              ) : (
                <div aria-hidden style={{ position: 'absolute', inset: 0, background: '#000' }} />
              );
            })()}

            {/* Stage Standing Portraits (hidden when full CG is shown unless debugAlign) */}
            {/* …and during free talk, where the overlay draws its own portrait (测试记录3 · 三-4: no ghost) */}
            {((!gameState.cg && !gameState.freeTalkSession) || debugAlign) && (
              <StagePortraits
                portraits={gameState.portraits}
                activeSpeaker={gameState.recentLine?.speaker}
                config={config}
                debugAlign={debugAlign}
              />
            )}

            {/* Top Bar + Left Vertical Tag + Bottom-Left Oval Mirror (Hidden when Hide UI is active) */}
            {!hideUi && (
              <StageChrome
                state={gameState}
                config={config}
                onOpenPauseMenu={() => setShowPauseMenu(true)}
                onOpenHandbook={() => setShowHandbook(true)}
              />
            )}

            {!hideUi && toastMsg && (
              <div
                className="modal-animate"
                style={{
                  // under the top-right stats plaque, clear of the schedule page's title and day dots (测试记录6 三-5)
                  position: 'absolute',
                  top: 62,
                  right: 14,
                  zIndex: 72,
                  padding: '7px 18px',
                  borderRadius: 999,
                  background: 'rgba(247, 238, 223, 0.96)',
                  border: '1.5px solid #C9A35E',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
                  fontSize: 13.5,
                  fontWeight: 600,
                  color: '#8E4A57',
                  maxWidth: 'min(460px, 60%)',
                }}
              >
                {toastMsg}
              </div>
            )}

            {!hideUi && gameState.pendingFanTip && (
              <CornerFanTip
                charId={gameState.pendingFanTip.charId}
                gesture={gameState.pendingFanTip.gesture}
                config={config}
              />
            )}

            {/* Main Dialogue Box + Choices + 6 Control Buttons */}
            {!hideUi &&
              (gameState.recentLine || gameState.pendingChoice) &&
              !gameState.activeSlot &&
              !gameState.freeTalkSession && (
                <DialogueBox
                  speaker={gameState.recentLine?.speaker || ''}
                  text={gameState.recentLine?.text || ''}
                  isNarration={gameState.recentLine?.isNarration ?? true}
                  isHint={gameState.recentLine?.isHint ?? false}
                  se={gameState.recentLine?.se}
                  choices={gameState.pendingChoice}
                  chosenKeys={chosenKeys}
                  textSpeed={playPrefs.textSpeed}
                  autoPlay={autoPlay}
                  fastForward={effectiveFastForward}
                  shortcutsActive={!isAnyModalOpen && !hideUi}
                  onToggleAuto={() => {
                    setFastForwardToggle(false);
                    setAutoPlay((v) => !v);
                  }}
                  onToggleFastForward={() => {
                    setAutoPlay(false);
                    if (
                      playPrefs.skipRead &&
                      gameState.recentLine?.lineKey &&
                      !readLines.has(gameState.recentLine.lineKey) &&
                      !fastForwardToggle
                    ) {
                      flashToast('此句尚未读过，请关闭「跳过已读」或在读过后快进。');
                      return;
                    }
                    setFastForwardToggle((v) => !v);
                  }}
                  onHideUi={() => setHideUi(true)}
                  onOpenFanModal={() => setShowFanOverlay(true)}
                  onOpenLog={() => setShowHistory(true)}
                  onOpenHandbook={() => setShowHandbook(true)}
                  onAdvance={handleAdvance}
                  onChoose={handleChoose}
                  overCg={Boolean(gameState.cg)}
                />
              )}

            {/* Debut Character Intro Card */}
            {gameState.pendingIntroCards.length > 0 && introCards[gameState.pendingIntroCards[0]] && (
              <IntroCardOverlay
                card={introCards[gameState.pendingIntroCards[0]]}
                config={config}
                onDismiss={handleDismissIntroCard}
              />
            )}

            {/* Engine-driven Stage Overlays */}
            {gameState.sceneTitle && (
              <SceneTitleOverlay
                top={gameState.sceneTitle.top}
                bottom={gameState.sceneTitle.bottom}
                onDismiss={() => commitState(advanceScript(gameState, days, config))}
              />
            )}

            {gameState.skipNote && (
              <SkipNoteOverlay
                text={gameState.skipNote}
                onDismiss={() => commitState(advanceScript(gameState, days, config))}
              />
            )}

            {gameState.pendingNote && (
              <ShowNoteOverlay
                lines={gameState.pendingNote.lines}
                onDismiss={() =>
                  commitState(advanceScript({ ...gameState, pendingNote: null }, days, config))
                }
              />
            )}

            {gameState.pendingPlaybill && (
              <PlaybillOverlay
                lines={gameState.pendingPlaybill.lines}
                onDismiss={() =>
                  commitState(advanceScript({ ...gameState, pendingPlaybill: null }, days, config))
                }
              />
            )}

            {gameState.pendingRegister && (
              <RegisterModal
                initialProfile={gameState.profile}
                hint={gameState.pendingRegister.hint}
                onSubmit={handleRegisterSubmit}
              />
            )}

            {gameState.pendingQuiz && (
              <QuizModal
                questions={gameState.pendingQuiz.questions}
                onComplete={handleQuizComplete}
              />
            )}

            {/* Velvet Curtain Transition between chained premiere minigames */}
            {chainCurtain && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: 88,
                  background: 'radial-gradient(circle at 50% 45%, #4b1d28 0%, #1d0c10 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#F7EEDF',
                  fontSize: 20,
                  fontWeight: 700,
                  letterSpacing: '0.18em',
                }}
              >
                {chainCurtain}
              </div>
            )}

            {gameState.pendingMinigame && !chainCurtain && (
              <>
                {gameState.pendingMinigame.kind === 'sing' && (
                  <SingMinigame
                    clapForGrade={clapForGrade}
                    level={Number(gameState.pendingMinigame.params.level) || 1}
                    mode={gameState.pendingMinigame.params.mode}
                    difficulty={gameState.pendingMinigame.difficulty}
                    chainId={gameState.pendingMinigame.params.chain}
                    hasGoldenVoice={gameState.profile.talent === '金嗓子'}
                    lowStamina={gameState.stats.stamina < config.limits.staminaLowThreshold}
                    chainProgress={
                      gameState.chainState
                        ? `第 ${gameState.chainState.currentIndex + 1} / ${gameState.chainState.parts.length} 场`
                        : undefined
                    }
                    config={config}
                    onComplete={handleMinigameComplete}
                  />
                )}
                {gameState.pendingMinigame.kind === 'lines' && (
                  <LinesMinigame
                    clapForGrade={clapForGrade}
                    chainId={gameState.pendingMinigame.params.chain}
                    level={Number(gameState.pendingMinigame.params.level) || 1}
                    mode={gameState.pendingMinigame.params.mode}
                    hasPhotographicMemory={gameState.profile.talent === '过目不忘'}
                    lowStamina={gameState.stats.stamina < config.limits.staminaLowThreshold}
                    almondCandyCount={candyCount}
                    paused={isAnyModalOpen}
                    chainProgress={
                      gameState.chainState
                        ? `第 ${gameState.chainState.currentIndex + 1} / ${gameState.chainState.parts.length} 场`
                        : undefined
                    }
                    config={config}
                    onUseCandy={handleConsumeCandy}
                    onComplete={handleMinigameComplete}
                  />
                )}
                {gameState.pendingMinigame.kind === 'dance' && (
                  <DanceMinigame
                    clapForGrade={clapForGrade}
                    level={Number(gameState.pendingMinigame.params.level) || 1}
                    mode={gameState.pendingMinigame.params.mode}
                    hasNaturalDance={gameState.profile.talent === '天生舞步'}
                    lowStamina={gameState.stats.stamina < config.limits.staminaLowThreshold}
                    chainProgress={
                      gameState.chainState
                        ? `第 ${gameState.chainState.currentIndex + 1} / ${gameState.chainState.parts.length} 场`
                        : undefined
                    }
                    config={config}
                    onTriggerFlag={(flagName) =>
                      setGameState((prev) =>
                        prev ? { ...prev, flags: { ...prev.flags, [flagName]: true } } : prev
                      )
                    }
                    onComplete={handleMinigameComplete}
                  />
                )}
                {gameState.pendingMinigame.kind === 'improv' && (() => {
                  // 测试记录5 二-1: one id for both the AI prompt and the fallback lookup
                  // (scripts write event=云车卡住 directly; var(...) is still honoured).
                  const rawEvent = gameState.pendingMinigame.params.event || '';
                  const varName = rawEvent.replace(/^var\(/, '').replace(/\)$/, '');
                  const improvEventId = String(gameState.vars[varName] || rawEvent || '云车卡住');
                  return (
                  <ImprovMinigame
                    clapForGrade={clapForGrade}
                    eventId={improvEventId}
                    hasThickSkin={gameState.profile.talent === '厚脸皮'}
                    apiSettings={apiSettings}
                    state={gameState}
                    paused={isAnyModalOpen}
                    fallbackEntry={fallback.improvFallbacks[improvEventId]}
                    config={config}
                    onComplete={handleMinigameComplete}
                  />
                  );
                })()}
                {gameState.pendingMinigame.kind === 'cavagnole' && (
                  <CavagnoleModal
                    money={gameState.stats.money}
                    betOptions={(gameState.pendingMinigame.params.bet_options || gameState.pendingMinigame.params.bet || '1/2/3').split(/[/,]/).map(Number).filter((n) => n > 0)}
                    config={config}
                    onComplete={handleMinigameComplete}
                  />
                )}
                {/* 测试记录5 任务9-2: the top-bar 「菜单」 is covered during minigames, so keep a way in */}
                <button
                  type="button"
                  onClick={() => setShowPauseMenu(true)}
                  title="中场休息菜单（Esc）"
                  style={{
                    position: 'absolute',
                    right: 10,
                    bottom: 4,
                    zIndex: 75,
                    padding: '1px 10px',
                    borderRadius: 999,
                    border: '1px solid rgba(201, 163, 94, 0.7)',
                    background: 'rgba(29, 20, 22, 0.62)',
                    color: '#F7EEDF',
                    fontSize: 11,
                    letterSpacing: '0.08em',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  Esc · 菜单
                </button>
              </>
            )}

            {/* Schedule Hub (004) or Panoramic Map (005) */}
            {gameState.activeSlot && gameState.showScheduleHub && (
              <ScheduleHubModal
                state={gameState}
                config={config}
                almondCandyCount={candyCount}
                onMorningTrain={handleMorningTrain}
                onMorningRest={handleRestOrSleep}
                onProceedAfternoon={() => commitState({ ...gameState, showScheduleHub: false })}
                onOpenNightMap={() => commitState({ ...gameState, showScheduleHub: false })}
                onNightSleep={handleRestOrSleep}
                onOpenMenu={() => setShowPauseMenu(true)}
              />
            )}

            {gameState.activeSlot && !gameState.showScheduleHub && (
              <ScheduleMapView
                state={gameState}
                slotState={gameState.activeSlot}
                config={config}
                onBackToHub={() => commitState({ ...gameState, showScheduleHub: true })}
                onSelectLocation={handleMapSelectLocation}
                onSelectCharacterAtLocation={handleMapSelectCharacter}
                onRestOrSleep={handleRestOrSleep}
                onSelectOutfit={(id) => commitState({ ...gameState, currentOutfitId: id })}
                onPeekFanGesture={handlePeekFanGesture}
              />
            )}

            {gameState.freeTalkChoice && (
              <FreeTalkChoiceModal
                options={gameState.freeTalkChoice.options}
                locationName={
                  config.locations[gameState.freeTalkChoice.location]?.name ||
                  gameState.freeTalkChoice.location
                }
                config={config}
                talkedToday={gameState.talkedToday}
                onSelect={(charId) => {
                  const ftc = gameState.freeTalkChoice!;
                  commitState(
                    startFreeTalkAtLocation(gameState, ftc.location, charId, ftc.resumeIp, false)
                  );
                }}
              />
            )}

            {gameState.freeTalkSession && (
              <FreeTalkOverlay
                session={gameState.freeTalkSession}
                state={gameState}
                apiSettings={apiSettings}
                fallback={fallback}
                config={config}
                almondCandyCount={candyCount}
                topicLabels={gameState.freeTalkSession.drawnTopics.map((x) => x.split('::')[1] || x)}
                paused={isAnyModalOpen}
                onUseCandy={handleConsumeCandy}
                onOpenSettings={() => setShowSettings(true)}
                onUpdateSession={handleUpdateFreeTalkSession}
                onFinishSession={handleFinishFreeTalk}
              />
            )}

            {activeTerm && <TermHintCard entry={activeTerm} onDismiss={dismissTerm} />}

            {gameState.pendingRumor && (
              <RumorOverlay
                backstage={gameState.pendingRumor.backstage}
                fan={gameState.pendingRumor.fan}
                onDismiss={() =>
                  commitState(
                    advanceScript({ ...gameState, pendingRumor: null }, days, config),
                    { autoSave: true }
                  )
                }
              />
            )}

            {gameState.pendingLetter && (
              <LetterReadModal
                lines={gameState.pendingLetter.lines}
                onClose={() =>
                  commitState(advanceScript({ ...gameState, pendingLetter: null }, days, config))
                }
              />
            )}

            {gameState.pendingLetterReply && (
              <LetterReplyModal
                hint={gameState.pendingLetterReply.hint}
                apiSettings={apiSettings}
                state={gameState}
                fallback={fallback}
                onSubmit={(replyText, motherNextOpening) => {
                  const targetId = gameState.pendingLetterReply!.id;
                  const letters = gameState.letters.map((l) =>
                    l.id === targetId ? { ...l, playerReply: replyText, motherNextOpening } : l
                  );
                  commitState(
                    advanceScript({ ...gameState, letters, pendingLetterReply: null }, days, config),
                    { autoSave: true }
                  );
                }}
              />
            )}

            {gameState.pendingMatchmaker && (
              <MatchmakerListModal
                lines={gameState.pendingMatchmaker.lines}
                onClose={() =>
                  commitState(advanceScript({ ...gameState, pendingMatchmaker: null }, days, config))
                }
              />
            )}

            {gameState.pendingPremiereResult && (
              <PremiereResultModal
                lines={gameState.pendingPremiereResult.lines}
                clap={gameState.stats.clap}
                onClose={() =>
                  commitState(
                    advanceScript({ ...gameState, pendingPremiereResult: null }, days, config)
                  )
                }
              />
            )}
          </div>
        )}
      </div>

      {/* Board 017_PauseMenu (Intermission Pause Menu) */}
      {showPauseMenu && gameState && gameState.screen === 'playing' && (
        <PauseMenuModal
          dateLabel={`${gameState.dayMeta.date.slice(5).replace('-', '月')}日`}
          weekday={gameState.dayMeta.weekday}
          slotLabel={SLOT_TEXT[gameState.currentSlot] || '幕间'}
          locationName={
            // 测试记录3 · 三-9: on the schedule page / map the stage bg is stale, so name the page instead
            gameState.activeSlot
              ? gameState.showScheduleHub
                ? '排期表前'
                : '宫廷地图前'
              : gameState.freeTalkSession
              ? config.locations[gameState.freeTalkSession.location]?.name || '凡尔赛宫'
              : BG_NAMES[gameState.bg] || '凡尔赛宫'
          }
          disableSave={disableManualSave}
          onResume={() => setShowPauseMenu(false)}
          onOpenSave={() => setSaveModalState({ mode: 'save_or_load', tab: 'save' })}
          onOpenLoad={() => setSaveModalState({ mode: 'save_or_load', tab: 'load' })}
          onOpenGallery={() => setShowGallery(true)}
          onOpenSettings={() => setShowSettings(true)}
          onReturnTitle={handleRequestReturnToTitle}
        />
      )}

      {/* Global Modals */}
      {showSettings && (
        <SettingsModal
          settings={apiSettings}
          onSave={handleSaveApiSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {saveModalState && (
        <SaveLoadModal
          mode={saveModalState.mode}
          initialTab={saveModalState.tab}
          disableSave={disableManualSave}
          hasUnsavedProgress={hasUnsavedProgress}
          currentState={gameState || undefined}
          onSaved={() => setHasUnsavedProgress(false)}
          onLoadSlot={handleLoadSlot}
          onClose={() => setSaveModalState(null)}
        />
      )}

      {showGallery && <GalleryModal onClose={() => setShowGallery(false)} />}

      {showHandbook && gameState && (
        <HandbookModal
          state={gameState}
          config={config}
          onSelectOutfit={(id) => commitState({ ...gameState, currentOutfitId: id })}
          onBuyAccessory={handleBuyAccessory}
          onClose={() => setShowHandbook(false)}
        />
      )}

      {/* Quick Fan Reference Popup */}
      {showFanOverlay && gameState && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 82,
            background: 'rgba(18, 10, 12, 0.74)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setShowFanOverlay(false)}
        >
          <div
            className="rococo-lace-overlay modal-animate parchment-scroll"
            style={{
              width: 'min(580px, 94vw)',
              maxHeight: '85vh',
              overflowY: 'auto',
              borderRadius: 12,
              border: '1.5px solid #A8803F',
              padding: '18px 24px',
              position: 'relative',
              color: '#4A3226',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowFanOverlay(false)}
              aria-label="关闭扇语"
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                width: 30,
                height: 30,
                borderRadius: '50%',
                border: '1px solid #A8803F',
                background: '#F7EEDF',
                cursor: 'pointer',
              }}
            >
              <X size={15} />
            </button>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
              <KHeader>
                <span style={{ fontSize: 17, fontWeight: 700 }}>折扇暗语 · 随身对照（{gameState.knownFans.length}/6）</span>
              </KHeader>
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              {FAN_GESTURES.map((f) => {
                const known = gameState.knownFans.includes(f.name);
                return (
                  <div
                    key={f.name}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: known ? '1px solid #C9A35E' : '1px dashed rgba(168,128,63,0.45)',
                      background: 'rgba(255,252,245,0.9)',
                      opacity: known ? 1 : 0.55,
                    }}
                  >
                    <img src={f.icon} alt={f.name} style={{ width: 38, height: 38, objectFit: 'contain' }} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{known ? f.name : '未习得的动作'}</div>
                      <div style={{ fontSize: 12, color: '#6E5446', marginTop: 2 }}>
                        {known ? f.meaning : f.howToLearn}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Dialogue Log History Overlay */}
      {showHistory && gameState && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 82,
            background: 'rgba(18, 10, 12, 0.74)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setShowHistory(false)}
        >
          <div
            className="rococo-lace-overlay modal-animate parchment-scroll"
            style={{
              width: 'min(640px, 95vw)',
              maxHeight: '85vh',
              overflowY: 'auto',
              borderRadius: 12,
              border: '1.5px solid #A8803F',
              padding: '20px 26px',
              position: 'relative',
              color: '#4A3226',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
              <KHeader>
                <span style={{ fontSize: 17, fontWeight: 700 }}>台词回想 · 最近对白</span>
              </KHeader>
            </div>
            <div style={{ display: 'grid', gap: 8, fontSize: 13.5, lineHeight: 1.6 }}>
              {gameState.logHistory.map((h, idx) => (
                <div key={idx} style={{ borderBottom: '1px dashed rgba(168,128,63,0.35)', paddingBottom: 6 }}>
                  <span style={{ fontSize: 11, color: '#6E5446', marginRight: 6 }}>第{h.day}日</span>
                  {h.isNarration ? (
                    <span>{h.text}</span>
                  ) : (
                    <span>
                      <strong style={{ color: '#8E4A57' }}>{h.speaker}：</strong>「{h.text}」
                    </span>
                  )}
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'right', marginTop: 14 }}>
              <KButton variant="short-cream" onClick={() => setShowHistory(false)}>
                合上回想
              </KButton>
            </div>
          </div>
        </div>
      )}

      {/* Board 018_Confirm Unified Modal */}
      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          body={confirmState.body}
          cancelLabel={confirmState.cancelLabel}
          confirmLabel={confirmState.confirmLabel}
          onCancel={() => setConfirmState(null)}
          onConfirm={confirmState.onConfirm}
        />
      )}
    </div>
  );
}

export default App;
