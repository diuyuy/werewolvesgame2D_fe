import { PlayerAvatar } from '@/components/PlayerAvatar';
import { cn } from '@/lib/cn';
import type { LobbyPlayer } from '@/types/socket';
import type { PlayerId } from '@/types/types';
import { Check, Crown, Pencil, UserX, WifiOff } from 'lucide-react';
import { LobbyColumn } from './LobbyColumn';

interface LobbyPlayerListProps {
  players: LobbyPlayer[];
  maxPlayers: number;
  myId: PlayerId;
  /** 방장이면 다른 참가자를 내보낼 수 있다. */
  canKick: boolean;
  onKick: (targetId: PlayerId) => void;
  /** 내 이름·색 바꾸기 창을 연다. */
  onEditProfile: () => void;
  className?: string;
}

export function LobbyPlayerList({
  players,
  maxPlayers,
  myId,
  canKick,
  onKick,
  onEditProfile,
  className,
}: LobbyPlayerListProps) {
  const emptySeats = Math.max(0, maxPlayers - players.length);

  return (
    <LobbyColumn
      title="플레이어"
      count={`${players.length}/${maxPlayers}`}
      headerTone="bg-arcane"
      className={className}
    >
      <ul className="flex flex-col gap-1.5">
        {players.map((player) => (
          <PlayerRow
            key={player.id}
            player={player}
            isMe={player.id === myId}
            onKick={canKick && !player.isHost ? onKick : undefined}
            // 서버는 준비 중에도 바꿀 수 있게 허용하지만, 화면에서는 준비를 풀어야 바꿀 수 있게 한다.
            onEditProfile={
              player.id === myId && (player.isHost || !player.ready)
                ? onEditProfile
                : undefined
            }
          />
        ))}
        {Array.from({ length: emptySeats }, (_, i) => (
          <li
            key={`empty-${i}`}
            className="grid min-h-12 place-items-center rounded-control border-3 border-dashed border-line/25 text-caption text-text-muted short:min-h-10"
          >
            빈 자리
          </li>
        ))}
      </ul>
    </LobbyColumn>
  );
}

interface PlayerRowProps {
  player: LobbyPlayer;
  isMe: boolean;
  onKick?: (targetId: PlayerId) => void;
  onEditProfile?: () => void;
}

function PlayerRow({ player, isMe, onKick, onEditProfile }: PlayerRowProps) {
  const { id, nickname, color, isHost, ready, connected } = player;

  return (
    <li
      className={cn(
        'flex min-h-12 items-center gap-2 rounded-control border-3 border-l-8 border-line py-0.5 pr-1 pl-1.5 short:min-h-10',
        isMe ? 'bg-surface shadow-chunky-sm' : 'bg-surface-sunken',
      )}
      // 왼쪽 굵은 띠를 망토 색으로 칠해 게임 화면의 캐릭터와 이어지게 한다.
      style={{ borderLeftColor: `var(--cloak-${color})` }}
    >
      <PlayerAvatar
        cloak={color}
        size="xs"
        className={cn('shrink-0 short:scale-90', !connected && 'opacity-45')}
      />
      <span
        className={cn(
          'min-w-0 flex-1 truncate font-display text-lead short:text-body',
          !connected && 'text-text-muted',
        )}
      >
        {nickname}
        {isMe && <span className="ml-1 text-caption text-pond">(나)</span>}
      </span>
      <PlayerStatus isHost={isHost} ready={ready} connected={connected} />
      {onEditProfile && (
        <button
          type="button"
          aria-label="내 이름·색 바꾸기"
          title="이름·색 바꾸기"
          onClick={onEditProfile}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-text-muted transition-colors hover:bg-pond hover:text-parchment"
        >
          <Pencil className="size-4" aria-hidden />
        </button>
      )}
      {onKick && (
        <button
          type="button"
          aria-label={`${nickname} 내보내기`}
          onClick={() => onKick(id)}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-text-muted transition-colors hover:bg-blood hover:text-parchment"
        >
          <UserX className="size-4" aria-hidden />
        </button>
      )}
    </li>
  );
}

function PlayerStatus({
  isHost,
  ready,
  connected,
}: Pick<LobbyPlayer, 'isHost' | 'ready' | 'connected'>) {
  const [Icon, label, tone] = !connected
    ? [WifiOff, '연결 끊김', 'bg-surface-sunken text-text-muted']
    : isHost
      ? [Crown, '방장', 'bg-lantern text-ink']
      : ready
        ? [Check, '준비 완료', 'bg-moss text-parchment']
        : [null, '준비 중', 'bg-transparent text-text-muted'];

  return (
    <span
      title={label}
      className={cn(
        'grid size-7 shrink-0 place-items-center rounded-full',
        Icon && 'border-2 border-line',
        tone,
      )}
    >
      {Icon ? (
        <Icon className="size-4" strokeWidth={2.5} aria-hidden />
      ) : (
        <span aria-hidden className="text-caption">
          …
        </span>
      )}
      <span className="sr-only">{label}</span>
    </span>
  );
}
