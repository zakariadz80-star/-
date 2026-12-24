import type { AppLanguage } from './types.ts';

export interface UiStrings {
  title: string;
  subtitle: string;
  play: string;
  multiplayer: string;
  character: string;
  worlds: string;
  rewards: string;
  settings: string;
  levelShort: string;
  winsShort: string;
  controlsHint: string;
  tapHeroHint: string;
  langSwitch: string;
  langLabel: string;
  rewardsTitle: string;
  dailyTitle: string;
  dailySubtitle: string;
  claim: string;
  claimed: string;
  comeBackTomorrow: string;
  dayPrefix: string;
  streakLabel: string;
  milestonesTitle: string;
  xpLabel: string;
  close: string;
  settingsTitle: string;
  sfxTitle: string;
  sfxDesc: string;
  musicTitle: string;
  musicDesc: string;
  quickSoundsTitle: string;
  quickSoundsDesc: string;
  quickSoundCooldownLabel: string;
  qualityTitle: string;
  qualityDesc: string;
  qualityLow: string;
  qualityMedium: string;
  qualityHigh: string;
  touchTitle: string;
  touchDesc: string;
  cameraSensTitle: string;
  languageTitle: string;
  languageDesc: string;
  enabled: string;
  muted: string;
  stopped: string;
  shown: string;
  hidden: string;
  saveAndClose: string;
}

const AR_STRINGS: UiStrings = {
  title: 'قفزة الأبطال',
  subtitle: 'Qafzat AlAbtal',
  play: 'العب',
  multiplayer: 'جماعي',
  character: 'الشخصية',
  worlds: 'العوالم',
  rewards: 'الجوائز',
  settings: 'الإعدادات',
  levelShort: 'مستوى',
  winsShort: 'فوز',
  controlsHint: 'WASD أو الأسهم · مسافة للقفز · Shift للاندفاع · Esc إيقاف',
  tapHeroHint: 'المس البطل للرقص',
  langSwitch: 'EN',
  langLabel: 'العربية',
  rewardsTitle: 'الجوائز والتحديات',
  dailyTitle: 'المكافأة اليومية',
  dailySubtitle: 'سجّل دخولك يومياً لزيادة سلسلة المكافآت الذهبية',
  claim: 'استلام',
  claimed: 'تم الاستلام',
  comeBackTomorrow: 'استُلمت اليوم · عد غداً',
  dayPrefix: 'يوم',
  streakLabel: 'سلسلة الدخول',
  milestonesTitle: 'إنجازات البطل',
  xpLabel: 'خبرة المستوى',
  close: 'إغلاق',
  settingsTitle: 'الإعدادات',
  sfxTitle: 'المؤثرات الصوتية',
  sfxDesc: 'أصوات القفز والخطوات والتصادم',
  musicTitle: 'موسيقى المراحل',
  musicDesc: 'لحن حماسي مختلف لكل ساحة',
  quickSoundsTitle: 'الأصوات السريعة',
  quickSoundsDesc: 'منفصلة عن التعابير المرئية · تُسمع للجميع عند ربط الملفات',
  quickSoundCooldownLabel: 'مدة الانتظار بين الأصوات',
  qualityTitle: 'جودة الرسومات',
  qualityDesc: 'العالية تفعّل الإضاءة المتوهجة والظلال الحادة',
  qualityLow: 'منخفضة',
  qualityMedium: 'متوسطة',
  qualityHigh: 'عالية',
  touchTitle: 'أزرار اللمس وعصا التحكم',
  touchDesc: 'مناسبة للهواتف أو للاختبار بالماوس',
  cameraSensTitle: 'حساسية الكاميرا',
  languageTitle: 'لغة الواجهة',
  languageDesc: 'التبديل الفوري بين العربية والإنجليزية',
  enabled: 'مفعّل',
  muted: 'مكتوم',
  stopped: 'متوقفة',
  shown: 'ظاهرة',
  hidden: 'مخفية',
  saveAndClose: 'حفظ وإغلاق',
};

const EN_STRINGS: UiStrings = {
  title: 'Qafzat AlAbtal',
  subtitle: 'Heroes Leap 3D',
  play: 'PLAY',
  multiplayer: 'MULTIPLAYER',
  character: 'CHARACTER',
  worlds: 'WORLDS',
  rewards: 'REWARDS',
  settings: 'SETTINGS',
  levelShort: 'LV',
  winsShort: 'Wins',
  controlsHint: 'WASD / Arrows · Space Jump · Shift Dash · Esc Pause',
  tapHeroHint: 'Tap hero to dance',
  langSwitch: 'عربي',
  langLabel: 'English',
  rewardsTitle: 'Rewards & Milestones',
  dailyTitle: 'Daily Login Bonus',
  dailySubtitle: 'Claim every day to build a bigger gold streak',
  claim: 'CLAIM',
  claimed: 'CLAIMED',
  comeBackTomorrow: 'Claimed today · Back tomorrow',
  dayPrefix: 'Day',
  streakLabel: 'Streak',
  milestonesTitle: 'Hero Milestones',
  xpLabel: 'Level XP',
  close: 'Close',
  settingsTitle: 'Settings',
  sfxTitle: 'Sound Effects',
  sfxDesc: 'Jump, footstep, and collision audio',
  musicTitle: 'Stage Music',
  musicDesc: 'Dynamic soundtrack for every arena',
  quickSoundsTitle: 'Quick Sounds',
  quickSoundsDesc: 'Separate from visual Emotes · heard by all when clips are linked',
  quickSoundCooldownLabel: 'Sound Cooldown',
  qualityTitle: 'Graphics Quality',
  qualityDesc: 'High enables sharper shadows and bloom lighting',
  qualityLow: 'Low',
  qualityMedium: 'Medium',
  qualityHigh: 'High',
  touchTitle: 'Touch Controls',
  touchDesc: 'On-screen joystick and jump/dash buttons',
  cameraSensTitle: 'Camera Sensitivity',
  languageTitle: 'Interface Language',
  languageDesc: 'Switch instantly between Arabic and English',
  enabled: 'On',
  muted: 'Muted',
  stopped: 'Off',
  shown: 'Shown',
  hidden: 'Hidden',
  saveAndClose: 'Save & Close',
};

export function getUiText(lang: AppLanguage = 'ar'): UiStrings {
  return lang === 'en' ? EN_STRINGS : AR_STRINGS;
}
