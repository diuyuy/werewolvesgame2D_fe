import type { RoomListItem } from '@/apis/room.api';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card, CardTitle } from '@/components/Card';
import { cn } from '@/lib/cn';
import { Loader2, RefreshCw, Users } from 'lucide-react';
import {
  apiErrorMessage,
  issueMessage,
  useJoinRoom,
  useRoomsQuery,
} from './hooks/useRooms';
import type { NicknameControl } from './hooks/useNickname';

interface RoomListProps {
  nickname: NicknameControl;
  className?: string;
}

export function RoomList({ nickname, className }: RoomListProps) {
  const rooms = useRoomsQuery();
  const joinRoom = useJoinRoom();

  const join = (roomCode: string) => {
    const name = nickname.ensure();
    if (!name) return;

    joinRoom.mutate(
      { nickname: name, roomCode },
      {
        onError: (error) => {
          const nicknameIssue = issueMessage(error, 'nickname');
          if (nicknameIssue) nickname.reject(nicknameIssue);
          // 목록이 오래되어 가득 찼거나 시작된 방일 수 있으니 갱신한다.
          void rooms.refetch();
        },
      },
    );
  };

  const joiningCode = joinRoom.isPending
    ? joinRoom.variables.roomCode
    : undefined;

  return (
    <Card
      className={cn('flex flex-col', className)}
      aria-labelledby="room-list-title"
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <CardTitle id="room-list-title">열린 마을</CardTitle>
          {rooms.data && (
            <span className="text-caption text-text-muted">
              {rooms.data.length}곳
            </span>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void rooms.refetch()}
          disabled={rooms.isFetching}
          aria-label="마을 목록 새로고침"
        >
          <RefreshCw
            aria-hidden="true"
            className={cn('size-4', rooms.isFetching && 'animate-spin')}
          />
          <span className="hidden sm:inline">새로고침</span>
        </Button>
      </header>

      {joinRoom.isError && (
        <p role="alert" className="mb-4 text-caption font-medium text-blood">
          {apiErrorMessage(joinRoom.error)}
        </p>
      )}

      {rooms.isPending ? (
        <RoomListSkeleton />
      ) : rooms.isError ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-text-muted">{apiErrorMessage(rooms.error)}</p>
          <Button size="sm" onClick={() => void rooms.refetch()}>
            다시 시도
          </Button>
        </div>
      ) : rooms.data.length === 0 ? (
        <div className="flex flex-col items-center gap-1 py-10 text-center">
          <p className="font-display text-lead">아직 열린 마을이 없어요</p>
          <p className="text-caption text-text-muted">
            첫 번째 마을을 열어 보세요.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {rooms.data.map((room) => (
            <RoomRow
              key={room.roomId}
              room={room}
              joining={joiningCode === room.roomCode}
              disabled={joinRoom.isPending}
              onJoin={() => join(room.roomCode)}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}

interface RoomRowProps {
  room: RoomListItem;
  joining: boolean;
  disabled: boolean;
  onJoin: () => void;
}

function RoomRow({ room, joining, disabled, onJoin }: RoomRowProps) {
  const inGame = room.status === 'IN_GAME';
  const full = room.playerCount >= room.maxPlayers;
  const joinLabel = inGame ? '진행 중' : full ? '가득 참' : '입장';

  return (
    <li
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-3 rounded-control border-3 border-line bg-surface-sunken p-4',
        (inGame || full) && 'opacity-70',
      )}
    >
      <div className="flex min-w-0 flex-1 basis-48 flex-col gap-1">
        <p className="truncate font-display text-lead">{room.title}</p>
        <div className="flex flex-wrap items-center gap-2 text-caption text-text-muted">
          <Badge tone={inGame ? 'werewolf' : 'citizen'}>
            {inGame ? '게임 중' : '대기 중'}
          </Badge>
          <span className="flex items-center gap-1">
            <Users aria-hidden="true" className="size-4" />
            <span className="sr-only">인원</span>
            {room.playerCount} / {room.maxPlayers}
          </span>
          <span>#{room.roomCode}</span>
        </div>
      </div>
      <Button
        variant="light"
        size="sm"
        className="min-w-24 grow sm:grow-0"
        disabled={inGame || full || disabled}
        onClick={onJoin}
        aria-label={`${room.title} ${joinLabel}`}
      >
        {joining && (
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        )}
        {joinLabel}
      </Button>
    </li>
  );
}

function RoomListSkeleton() {
  return (
    <ul aria-hidden="true" className="flex flex-col gap-3">
      {Array.from({ length: 4 }, (_, index) => (
        <li
          key={index}
          className="h-21 animate-pulse rounded-control border-3 border-line/20 bg-surface-sunken"
        />
      ))}
    </ul>
  );
}
