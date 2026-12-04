/** ホームの名刺の幅（モック: 326 = 名刺の大） */
export const HOME_CARD_WIDTH = 326;
/** 名刺同士の間隔。390 幅で、左右の名刺が 20px だけ覗く */
export const HOME_CARD_SPACING = 12;
/** 画面が狭いときも左右に 32 ずつ空ける */
export const homeCardWidth = (screenWidth: number) => Math.min(HOME_CARD_WIDTH, screenWidth - 64);
