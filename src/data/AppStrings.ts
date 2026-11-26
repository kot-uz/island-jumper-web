import type { Language } from './SaveManager';

export interface AppStrings {
  settings: string;
  sound: string;
  music: string;
  vibration: string;
  trajectory: string;
  language: string;
  close: string;
  shop: string;
  selected: string;
  owned: string;
  achievements: string;
  levelUp: string;
  perfect: string;
  gameOver: string;
  score: string;
  best: string;
  newBest: string;
  tapToStart: string;
  tapToRestart: string;
  hintJump: string;
  hintCrumble: string;
  hintMoving: string;
  achievementTitles: Record<string, string>;
  achievementDescs: Record<string, string>;
}

const EN: AppStrings = {
  settings: 'Settings',
  sound: 'Sound',
  music: 'Music',
  vibration: 'Vibration',
  trajectory: 'Trajectory',
  language: 'Language',
  close: 'Close',
  shop: 'Shop',
  selected: 'Selected',
  owned: 'Owned',
  achievements: 'Achievements',
  levelUp: 'Level up',
  perfect: 'Perfect',
  gameOver: 'Game Over',
  score: 'Score',
  best: 'Best',
  newBest: 'New Best!',
  tapToStart: 'Tap to Start',
  tapToRestart: 'Tap to Restart',
  hintJump: 'Hold, then release to jump',
  hintCrumble: 'It crumbles - jump quickly!',
  hintMoving: 'Moving island - time your jump!',
  achievementTitles: {
    getting_started: 'Getting Started',
    on_a_roll: 'On a Roll',
    combo_master: 'Combo Master',
    perfectionist: 'Perfectionist',
    centurion: 'Centurion',
    coin_collector: 'Coin Collector',
    island_surfer: 'Island Surfer',
    daredevil: 'Daredevil',
  },
  achievementDescs: {
    getting_started: 'Reach a score of 10',
    on_a_roll: 'Hit a ×5 combo',
    combo_master: 'Hit a ×10 combo',
    perfectionist: 'Land 50 perfect jumps',
    centurion: 'Reach a score of 100',
    coin_collector: 'Earn 100 coins',
    island_surfer: 'Ride 25 moving islands',
    daredevil: 'Escape 25 crumbling islands',
  },
};

const RU: AppStrings = {
  settings: 'Настройки',
  sound: 'Звук',
  music: 'Музыка',
  vibration: 'Вибрация',
  trajectory: 'Траектория',
  language: 'Язык',
  close: 'Закрыть',
  shop: 'Магазин',
  selected: 'Выбрано',
  owned: 'Куплено',
  achievements: 'Достижения',
  levelUp: 'Уровень!',
  perfect: 'Отлично',
  gameOver: 'Игра окончена',
  score: 'Счёт',
  best: 'Рекорд',
  newBest: 'Новый рекорд!',
  tapToStart: 'Нажми для старта',
  tapToRestart: 'Нажми для рестарта',
  hintJump: 'Удержи и отпусти для прыжка',
  hintCrumble: 'Крошится - прыгай скорее!',
  hintMoving: 'Остров движется - поймай момент!',
  achievementTitles: {
    getting_started: 'Начало пути',
    on_a_roll: 'В ударе',
    combo_master: 'Мастер комбо',
    perfectionist: 'Перфекционист',
    centurion: 'Центурион',
    coin_collector: 'Коллекционер монет',
    island_surfer: 'Островной серфер',
    daredevil: 'Смельчак',
  },
  achievementDescs: {
    getting_started: 'Набери 10 очков',
    on_a_roll: 'Достигни комбо ×5',
    combo_master: 'Достигни комбо ×10',
    perfectionist: 'Сделай 50 идеальных прыжков',
    centurion: 'Набери 100 очков',
    coin_collector: 'Собери 100 монет',
    island_surfer: 'Прокатись на 25 движущихся островах',
    daredevil: 'Сбеги с 25 рассыпающихся островов',
  },
};

export function stringsFor(lang: Language): AppStrings {
  return lang === 'ru' ? RU : EN;
}

export function achievementTitle(s: AppStrings, id: string): string {
  return s.achievementTitles[id] ?? id;
}

export function achievementDesc(s: AppStrings, id: string): string {
  return s.achievementDescs[id] ?? '';
}
