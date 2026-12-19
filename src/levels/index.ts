import type { LevelData } from '../types';
import level01Data from './level01.json';
import level02Data from './level02.json';
import level03Data from './level03.json';

export interface LevelEntry {
  id: string;
  shortLabel: string;
  title: string;
  goalHint: string;
  data: LevelData;
}

export const LEVELS: LevelEntry[] = [
  {
    id: 'level01',
    shortLabel: 'L1',
    title: 'LEVEL 01 · 暖身：落石節奏',
    goalHint: '長按方向鍵蓄力（看地面落點框），避開慢速落石抵達終點！',
    data: level01Data as unknown as LevelData,
  },
  {
    id: 'level02',
    shortLabel: 'L2',
    title: 'LEVEL 02 · 進階：圓鋸與樹藤倒掛',
    goalHint: '在 X=8 蓄力到「大步 3 格」，倒掛攀爬頭頂樹藤越過圓鋸！',
    data: level02Data as unknown as LevelData,
  },
  {
    id: 'level03',
    shortLabel: 'L3',
    title: 'LEVEL 03 · 綜合：古樹石碑與深坑',
    goalHint: '先往左到 X=-3 啟動石碑展開深坑樹藤，再一路闖關！',
    data: level03Data as unknown as LevelData,
  },
];
