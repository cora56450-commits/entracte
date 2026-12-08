import { GameConfig } from '../types/game';

export const DEFAULT_CONFIG: GameConfig = {
  cgFraming: {
    cg01: { zoom: 1.4, anchorX: 0.3, anchorY: 1 },
  },
  "apiDefaults": {
    "baseUrl": "https://api.deepseek.com/v1",
    "model": "deepseek-chat",
    "timeoutMs": 28000
  },
  "initialStats": {
    "clap": 10,
    "talent": 40,
    "stamina": 80,
    "money": 150,
    "almondCandy": 3,
    "characters": {
      "lucien": { "trust": 10, "special": 5 },
      "octave": { "trust": 10, "special": 0 },
      "guy": { "trust": 15, "special": 5 },
      "aunt_boirose": { "affection": 60 },
      "hortense": { "affection": 40 },
      "baptiste": { "affection": 30 },
      "ninon": { "affection": 70 },
      "marcelin": { "affection": 10 }
    }
  },
  "limits": {
    "statMin": 0,
    "statMax": 100,
    "staminaLowThreshold": 30,
    "freeTalkMaxTurns": 8,
    "deltaPerTurnMin": -3,
    "deltaPerTurnMax": 3,
    "deltaPerSessionMin": -8,
    "deltaPerSessionMax": 8,
    "maxMemoriesPerChar": 12,
    "wardrobeRepeatLimit": 3,
    "wardrobeRepeatClapPenalty": -1,
    "morningTrainTalentGain": 2,
    "morningTrainStaminaCost": 10,
    "morningRestStaminaGain": 20,
    "nightSleepStaminaGain": 30,
    "nightTalkStaminaGain": 5,
    "nightEventStaminaGain": 10
  },
  "clapTiers": [
    { "min": 0, "max": 19, "label": "群舞", "desc": "第三排牧羊女群舞" },
    { "min": 20, "max": 49, "label": "配角", "desc": "有名有姓的小配角" },
    { "min": 50, "max": 79, "label": "有唱段的配角", "desc": "站在聚光脚灯旁的重要配角" },
    { "min": 80, "max": 100, "label": "女主角候选", "desc": "下一季可与伯爵夫人争演主角" }
  ],
  "minigames": {
    "gradeThresholds": { "S": 90, "A": 75, "B": 55, "C": 0 },
    "clap": {
      "S": 3,
      "A": 2,
      "B": 1,
      "C": 0,
      "妙": 3,
      "可": 1,
      "砸": -1
    },
    "sing": {
      "tutorialNotes": 8,
      "level1Notes": 16,
      "level2Notes": 28,
      "scalesNotes": 24,
      "perfectMs": 60,
      "goodMs": 120,
      "goldenVoiceMultiplier": 1.5
    },
    "lines": {
      "memorizeSec": 3,
      "goldenMemorySec": 6,
      "sentenceLimitSec": 20,
      "prompterLimitSec": 5,
      "tutorialCount": 2,
      "level1Count": 3,
      "level2Count": 5,
      "prompterCount": 6
    },
    "dance": {
      "tutorialMeasures": 2,
      "level1Measures": 4,
      "level2Measures": 5,
      "soloMeasures": 6,
      "level1Faults": 3,
      "level2Faults": 2,
      "naturalDanceExtraFault": 1
    },
    "improv": {
      "timeSec": 40,
      "thickSkinSec": 55
    },
    "cavagnole": {
      "rounds": 3,
      "payoutMultiplier": 5
    }
  },
  "portraits": {
    "referenceWidth": 1920,
    "referenceHeight": 1080,
    "dialogCenterPct": 55.7,
    "duoOffsetPct": 15.2,
    "characters": {
      "guy": {
        "name": "居伊",
        "fullName": "居伊·德·弗朗克莱尔",
        "src": "./assets/portraits/guy_cut.png",
        "width": 1233,
        "height": 2048,
        "scale": 0.591,
        "headTopInImage": 79,
        "screenHeadTop": 165,
        "heightCm": 185,
        "specialName": "合拍",
        "roleTitle": "国王黑火枪手",
        "loveInterest": true
      },
      "lucien": {
        "name": "吕西安",
        "fullName": "吕西安·德·贝尔米洛",
        "src": "./assets/portraits/lucien_cut.png",
        "width": 1628,
        "height": 2048,
        "scale": 0.503,
        "headTopInImage": 63,
        "screenHeadTop": 183,
        "heightCm": 183,
        "specialName": "素颜",
        "roleTitle": "贝尔米洛公爵 · 男主演",
        "loveInterest": true
      },
      "octave": {
        "name": "奥克塔夫",
        "fullName": "奥克塔夫·克拉韦尔",
        "src": "./assets/portraits/octave_cut.png",
        "width": 1529,
        "height": 2048,
        "scale": 0.570,
        "headTopInImage": 31,
        "screenHeadTop": 192,
        "heightCm": 182,
        "specialName": "刺",
        "roleTitle": "宫廷作曲家 · 大键琴师",
        "loveInterest": true
      },
      "hortense": {
        "name": "奥尔唐丝",
        "fullName": "奥尔唐丝·德·维尔弗洛尔伯爵夫人",
        "src": "./assets/portraits/hortense_cut.png",
        "width": 1233,
        "height": 2048,
        "scale": 0.781,
        "headTopInImage": 130,
        "screenHeadTop": 346,
        "heightCm": 165,
        "specialName": "",
        "roleTitle": "剧团台柱 · 女高音",
        "loveInterest": false
      },
      "player": {
        "name": "玩家",
        "fullName": "德·某小姐",
        "src": "./assets/portraits/player_default_cut.png",
        "width": 1232,
        "height": 1632,
        "scale": 0.496,
        "headTopInImage": 119,
        "screenHeadTop": 373,
        "heightCm": 162,
        "specialName": "",
        "roleTitle": "外省新人",
        "loveInterest": false
      },
      "ninon": {
        "name": "妮农",
        "fullName": "妮农",
        "src": "./assets/portraits/ninon_cut.png",
        "width": 1233,
        "height": 2048,
        "scale": 0.619,
        "headTopInImage": 123,
        "screenHeadTop": 391,
        "heightCm": 160,
        "specialName": "",
        "roleTitle": "贴身女仆",
        "loveInterest": false
      },
      "pompadour": {
        "name": "蓬帕杜夫人",
        "fullName": "蓬帕杜侯爵夫人",
        "src": "./assets/portraits/pompadour_cut.png",
        "width": 1233,
        "height": 2048,
        "scale": 0.683,
        "headTopInImage": 85,
        "screenHeadTop": 410,
        "heightCm": 158,
        "specialName": "",
        "roleTitle": "剧场主人 · 国王宠姬",
        "loveInterest": false
      },
      "baptiste": {
        "name": "巴蒂斯特",
        "fullName": "老巴蒂斯特",
        "src": "./assets/portraits/baptiste_cut.png",
        "width": 1233,
        "height": 2048,
        "scale": 0.514,
        "headTopInImage": 104,
        "screenHeadTop": 436,
        "heightCm": 155,
        "specialName": "",
        "roleTitle": "资深提词人",
        "loveInterest": false
      },
      "aunt_boirose": {
        "name": "布瓦罗兹夫人",
        "fullName": "布瓦罗兹夫人（姑母）",
        "src": "./assets/portraits/aunt_boirose_cut.png",
        "width": 1233,
        "height": 2048,
        "scale": 0.514,
        "headTopInImage": 183,
        "screenHeadTop": 463,
        "heightCm": 152,
        "specialName": "",
        "roleTitle": "王后宫廷女官 · 姑母",
        "loveInterest": false
      },
      "marcelin": {
        "name": "马塞兰",
        "fullName": "马塞兰先生",
        "src": "./assets/silhouettes/silhouette_marcelin.png",
        "width": 1024,
        "height": 1536,
        "scale": 0.68,
        "headTopInImage": 78,
        "screenHeadTop": 210,
        "heightCm": 180,
        "specialName": "",
        "roleTitle": "芭蕾教习",
        "loveInterest": false,
        "isSilhouette": true
      },
      "dupont": {
        "name": "杜蓬太太",
        "fullName": "杜蓬太太",
        "src": "./assets/silhouettes/silhouette_dupont.png",
        "width": 1024,
        "height": 1536,
        "scale": 0.62,
        "headTopInImage": 90,
        "screenHeadTop": 410,
        "heightCm": 158,
        "specialName": "",
        "roleTitle": "服装师",
        "loveInterest": false,
        "isSilhouette": true
      },
      "leboeuf": {
        "name": "老勒布",
        "fullName": "老勒布",
        "src": "./assets/silhouettes/silhouette_leboeuf.png",
        "width": 1024,
        "height": 1536,
        "scale": 0.64,
        "headTopInImage": 85,
        "screenHeadTop": 355,
        "heightCm": 164,
        "specialName": "",
        "roleTitle": "机关师",
        "loveInterest": false,
        "isSilhouette": true
      }
    }
  },
  "locations": {
    "aunt_apartment": {
      "id": "aunt_apartment",
      "name": "姑母套间",
      "subtitle": "王后宫侧翼 · 窄窄的小床与壁炉蜡烛",
      "bg": "aunt_apartment",
      "mapX": 80,
      "mapY": 55,
      "pin": "pin_pink",
      "group": "私下组"
    },
    "backstage": {
      "id": "backstage",
      "name": "后台",
      "subtitle": "屏风、假发架与扑粉气味",
      "bg": "backstage",
      "mapX": 43,
      "mapY": 44,
      "pin": "pin_cream",
      "group": "后台组"
    },
    "theatre": {
      "id": "theatre",
      "name": "剧场",
      "subtitle": "镀金扶手椅、大键琴与一排脚灯",
      "bg": "bg02",
      "mapX": 23,
      "mapY": 56,
      "pin": "pin_pink",
      "group": "后台组"
    },
    "gallery": {
      "id": "gallery",
      "name": "长廊",
      "subtitle": "大理石冷风与往来的侍从",
      "bg": "gallery",
      "mapX": 67,
      "mapY": 67,
      "pin": "pin_blue",
      "group": "宫中组"
    },
    "card_room": {
      "id": "card_room",
      "name": "牌局厅",
      "subtitle": "挂毯、卡瓦尼奥尔抽签桌与银路易",
      "bg": "card_room",
      "mapX": 80,
      "mapY": 44,
      "pin": "pin_cream",
      "group": "宫中组"
    },
    "hall_of_mirrors": {
      "id": "hall_of_mirrors",
      "name": "镜厅",
      "subtitle": "三百五十七面镜子与冬夜雪光",
      "bg": "hall_of_mirrors",
      "mapX": 93,
      "mapY": 66,
      "pin": "pin_blue",
      "group": "宫中组"
    },
    "supper_room": {
      "id": "supper_room",
      "name": "夜宵小厅",
      "subtitle": "首演散场后的烛台、冷肉与香槟",
      "bg": "supper_room",
      "mapX": 50,
      "mapY": 50,
      "pin": "pin_cream",
      "group": "宫中组"
    }
  }
};

export async function loadRuntimeConfig(): Promise<GameConfig> {
  try {
    const res = await fetch('./config.json', { cache: 'no-cache' });
    if (!res.ok) return DEFAULT_CONFIG;
    const data = (await res.json()) as Partial<GameConfig>;
    return {
      ...DEFAULT_CONFIG,
      ...data,
      apiDefaults: { ...DEFAULT_CONFIG.apiDefaults, ...(data.apiDefaults || {}) },
      initialStats: {
        ...DEFAULT_CONFIG.initialStats,
        ...(data.initialStats || {}),
        characters: {
          ...DEFAULT_CONFIG.initialStats.characters,
          ...(data.initialStats?.characters || {}),
        },
      },
      limits: { ...DEFAULT_CONFIG.limits, ...(data.limits || {}) },
      minigames: { ...DEFAULT_CONFIG.minigames, ...(data.minigames || {}) },
      portraits: {
        ...DEFAULT_CONFIG.portraits,
        ...(data.portraits || {}),
        characters: {
          ...DEFAULT_CONFIG.portraits.characters,
          ...(data.portraits?.characters || {}),
        },
      },
      locations: { ...DEFAULT_CONFIG.locations, ...(data.locations || {}) },
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}
