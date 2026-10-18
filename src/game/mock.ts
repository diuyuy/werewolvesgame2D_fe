import type { PublicPlayer, VoteTally } from '@/types/types';

/** 서버 연동 전까지 사용하는 14인 마을 mock 데이터. */
const NICKNAMES = [
  '달빛나그네',
  '도토리',
  '파수꾼',
  '늦잠쟁이',
  '숲지기',
  '반딧불',
  '물방앗간',
  '은방울',
  '부엉이',
  '대장장이',
  '빵굽는곰',
  '안개꽃',
  '양치기',
  '등불지기',
];

export const MOCK_PLAYERS: PublicPlayer[] = NICKNAMES.map((nickname, i) => ({
  id: `player-${i}`,
  nickname,
  seatIndex: i,
  connected: true,
  alive: true,
  isMayor: i === 2,
  isHost: i === 0,
  revealedTeam: null,
}));

export const MOCK_VOTE_TALLY: VoteTally = {
  byTarget: {
    'player-0': 1,
    'player-1': 0,
    'player-2': 2,
    'player-3': 0,
    'player-4': 3.5,
    'player-5': 0,
    'player-6': 1,
    'player-7': 0,
    'player-8': 2,
    'player-9': 0,
    'player-10': 1,
    'player-11': 0,
    'player-12': 0,
    'player-13': 1,
  },
  skip: 0,
  aliveCount: MOCK_PLAYERS.length,
};
