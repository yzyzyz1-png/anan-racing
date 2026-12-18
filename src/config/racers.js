export const RACERS = [
  {
    id: 'achou',
    name: '阿醜',
    subtitle: '甩尾 / 極速型',
    carName: '寬體日系敞篷甩尾跑車',
    selectImg: '/assets/achou_select.png',
    rearImg: '/assets/achou_rear.png',
    aspect: 1514 / 1183,
    color: '#ef4444',
    accent: '#fbbf24',
    stats: {
      topSpeed: 96,
      accel: 78,
      handling: 80,
      drift: 95
    },
    physics: {
      maxSpeed: 111,       // ~0.7x scaled speed (~222 km/h display)
      accelRate: 48,
      turnSpeed: 2.15,
      driftGrip: 0.90,
      driftBoostBonus: 1.18
    },
    skill: {
      name: '鈴鐺音速衝刺',
      desc: '金色殘影高速推進，並可直接撞開沿途干擾與毛線球陷阱！',
      duration: 4.0,
      speedMult: 1.38
    },
    exhaustOffsets: [
      { x: -0.70, y: 0.28, z: 2.18 },
      { x: 0.70, y: 0.28, z: 2.18 }
    ],
    wheelOffsets: [
      { x: -1.05, y: 0.12, z: 1.32 },
      { x: 1.05, y: 0.12, z: 1.32 }
    ]
  },
  {
    id: 'momo',
    name: 'MOMO',
    subtitle: '加速 / 操控型',
    carName: '白色 BMW M4 雙門跑車',
    selectImg: '/assets/momo_select.png',
    rearImg: '/assets/momo_rear.png',
    aspect: 819 / 635,
    color: '#22d3ee',
    accent: '#38bdf8',
    stats: {
      topSpeed: 84,
      accel: 96,
      handling: 96,
      drift: 86
    },
    physics: {
      maxSpeed: 103,
      accelRate: 58,
      turnSpeed: 2.55,
      driftGrip: 0.97,
      driftBoostBonus: 1.08
    },
    skill: {
      name: '牧羊旋風',
      desc: '青色旋轉能量氣場，過彎具備超強抓地力零打滑＋持續加速推進！',
      duration: 4.8,
      speedMult: 1.24
    },
    exhaustOffsets: [
      { x: -0.72, y: 0.29, z: 2.25 },
      { x: 0.72, y: 0.29, z: 2.25 }
    ],
    wheelOffsets: [
      { x: -1.05, y: 0.12, z: 1.32 },
      { x: 1.05, y: 0.12, z: 1.32 }
    ]
  },
  {
    id: 'anan',
    name: '安安',
    subtitle: '平衡 / 推進型',
    carName: '橘色 Supra MK4 渦輪跑車',
    selectImg: '/assets/anan_select.png',
    rearImg: '/assets/anan_rear.png',
    aspect: 734 / 671,
    color: '#ff6b00',
    accent: '#fbbf24',
    stats: {
      topSpeed: 90,
      accel: 88,
      handling: 88,
      drift: 84
    },
    physics: {
      maxSpeed: 106,
      accelRate: 52,
      turnSpeed: 2.35,
      driftGrip: 0.93,
      driftBoostBonus: 1.12
    },
    skill: {
      name: '特務渦輪彈射',
      desc: '長效無敵雙噴射推進，免疫毛線球陷阱與所有碰撞減速！',
      duration: 5.2,
      speedMult: 1.30
    },
    exhaustOffsets: [
      { x: -0.74, y: 0.29, z: 2.24 },
      { x: 0.74, y: 0.29, z: 2.24 }
    ],
    wheelOffsets: [
      { x: -1.05, y: 0.12, z: 1.32 },
      { x: 1.05, y: 0.12, z: 1.32 }
    ]
  }
];

export const ITEMS = {
  nitro: {
    id: 'nitro',
    name: '藍色氮氣瓶',
    icon: '/assets/item_nitro.png',
    color: '#38bdf8'
  },
  shield: {
    id: 'shield',
    name: '發光護盾泡泡',
    icon: '/assets/item_shield.png',
    color: '#67e8f9'
  },
  yarn: {
    id: 'yarn',
    name: '干擾毛線球',
    icon: '/assets/item_yarn.png',
    color: '#fb7185'
  }
};

export const TOTAL_LAPS = 3;
export const TRACK_WIDTH = 22;
export const PLAYABLE_HALF_WIDTH = 9.3;
