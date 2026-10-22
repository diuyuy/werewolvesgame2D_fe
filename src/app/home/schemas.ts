import { PLAYER_COLORS } from '@/lib/player-colors';
import { z } from 'zod';

// 최소 인원은 서버 검증 기준이 정해지면 맞춘다.
export const MIN_PLAYERS = 4;
/** 플레이어마다 다른 망토 색을 쓰므로 색 개수(14)까지만 모일 수 있다. */
export const MAX_PLAYERS = PLAYER_COLORS.length;

export const nicknameSchema = z
  .string()
  .trim()
  .min(1, '이름은 1글자 이상 지어 주세요')
  .max(10, '이름은 10글자까지 쓸 수 있어요');

export const createRoomSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, '마을 이름을 지어 주세요')
    .max(20, '마을 이름은 20글자까지 쓸 수 있어요'),
  maxPlayers: z
    .number({ error: '인원 수를 숫자로 적어 주세요' })
    .int('인원 수는 정수로 적어 주세요')
    .min(MIN_PLAYERS, `최소 ${MIN_PLAYERS}명부터 시작할 수 있어요`)
    .max(MAX_PLAYERS, `최대 ${MAX_PLAYERS}명까지 모일 수 있어요`),
  isPrivate: z.boolean(),
});

export type CreateRoomFormValues = z.infer<typeof createRoomSchema>;

export const joinByCodeSchema = z.object({
  roomCode: z.string().trim().min(1, '방 코드를 적어 주세요'),
});

export type JoinByCodeFormValues = z.infer<typeof joinByCodeSchema>;
