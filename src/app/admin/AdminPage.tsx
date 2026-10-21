import { apiErrorMessage, useRoomsQuery } from '@/app/home/hooks/useRooms';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/Card';
import { TextField } from '@/components/TextField';
import { cn } from '@/lib/cn';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, RefreshCw, ShieldAlert, Trash2, Users } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { DeleteAllRoomsDialog } from './DeleteAllRoomsDialog';
import {
  adminErrorMessage,
  useDeleteAllRooms,
} from './hooks/useDeleteAllRooms';

// 키 값은 그대로 보내야 하므로 trim으로 변형하지 않고 공백만인지 검사만 한다.
const adminKeySchema = z.object({
  adminKey: z
    .string()
    .refine((value) => value.trim().length > 0, '관리자 키를 입력해 주세요'),
});

type AdminKeyFormValues = z.infer<typeof adminKeySchema>;

export default function AdminPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col gap-6 px-safe-4 py-safe-6 sm:gap-8 sm:px-safe-6 sm:py-safe-10">
      <header className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full border-3 border-line bg-blood text-parchment shadow-chunky sm:size-14">
          <ShieldAlert aria-hidden="true" className="size-6 sm:size-7" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-headline sm:text-display">관리자</h1>
          <p className="text-text-muted">서버의 방을 관리합니다.</p>
        </div>
        <Link
          to="/"
          className="shrink-0 font-display text-body text-text-muted underline-offset-4 hover:underline"
        >
          홈으로
        </Link>
      </header>

      <div className="flex flex-col gap-6 md:grid md:grid-cols-[20rem_minmax(0,1fr)] md:items-start">
        <DeleteAllRoomsForm />
        <AdminRoomList />
      </div>
    </main>
  );
}

function DeleteAllRoomsForm() {
  const rooms = useRoomsQuery();
  const deleteRooms = useDeleteAllRooms();
  const [confirming, setConfirming] = useState(false);
  const {
    register,
    handleSubmit,
    getValues,
    resetField,
    formState: { errors },
  } = useForm<AdminKeyFormValues>({
    resolver: zodResolver(adminKeySchema),
    defaultValues: { adminKey: '' },
  });

  const onSubmit = handleSubmit(() => {
    deleteRooms.reset();
    setConfirming(true);
  });

  const cancel = useCallback(() => setConfirming(false), []);

  const confirm = () => {
    setConfirming(false);
    deleteRooms.mutate(getValues('adminKey'), {
      // 성공·실패와 상관없이 입력한 키는 바로 비운다.
      onSettled: () => resetField('adminKey'),
    });
  };

  const inGameCount = rooms.data?.filter(
    (room) => room.status === 'IN_GAME',
  ).length;

  return (
    <Card variant="notice" aria-labelledby="delete-rooms-form-title">
      <CardHeader>
        <CardTitle id="delete-rooms-form-title">전체 방 삭제</CardTitle>
        <CardDescription>
          로비와 게임 중인 방을 모두 삭제해요. 접속 중인 사용자의 화면은
          자동으로 로비로 이동하지 않아요.
        </CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit} noValidate>
        <CardContent>
          <TextField
            type="password"
            label="관리자 키"
            autoComplete="off"
            spellCheck={false}
            error={errors.adminKey?.message}
            disabled={deleteRooms.isPending}
            {...register('adminKey')}
          />
          <Button
            type="submit"
            variant="danger"
            fullWidth
            disabled={deleteRooms.isPending}
          >
            {deleteRooms.isPending ? (
              <Loader2 aria-hidden="true" className="size-5 animate-spin" />
            ) : (
              <Trash2 aria-hidden="true" className="size-5" />
            )}
            모든 방 삭제
          </Button>

          <div aria-live="polite">
            {deleteRooms.isSuccess && (
              <p className="rounded-control border-3 border-line bg-moss px-4 py-3 text-body text-parchment">
                {deleteRooms.data.deletedCount === 0
                  ? '삭제할 방이 없었어요.'
                  : `${deleteRooms.data.deletedCount}개의 방을 삭제했어요.`}
              </p>
            )}
            {deleteRooms.isError && (
              <p role="alert" className="text-caption font-medium text-blood">
                {adminErrorMessage(deleteRooms.error)}
              </p>
            )}
          </div>
        </CardContent>
      </form>

      {confirming && (
        <DeleteAllRoomsDialog
          roomCount={rooms.data?.length}
          inGameCount={inGameCount}
          onCancel={cancel}
          onConfirm={confirm}
        />
      )}
    </Card>
  );
}

function AdminRoomList() {
  const rooms = useRoomsQuery();

  return (
    <Card className="flex flex-col" aria-labelledby="admin-room-list-title">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <CardTitle id="admin-room-list-title">현재 방 목록</CardTitle>
          {rooms.data && (
            <span className="text-caption text-text-muted">
              {rooms.data.length}개
            </span>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void rooms.refetch()}
          disabled={rooms.isFetching}
          aria-label="방 목록 새로고침"
        >
          <RefreshCw
            aria-hidden="true"
            className={cn('size-4', rooms.isFetching && 'animate-spin')}
          />
          <span className="hidden sm:inline">새로고침</span>
        </Button>
      </header>

      {rooms.isPending ? (
        <div className="flex justify-center py-10">
          <Loader2
            aria-label="불러오는 중"
            className="size-6 animate-spin text-text-muted"
          />
        </div>
      ) : rooms.isError ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-text-muted">{apiErrorMessage(rooms.error)}</p>
          <Button size="sm" onClick={() => void rooms.refetch()}>
            다시 시도
          </Button>
        </div>
      ) : rooms.data.length === 0 ? (
        <p className="py-10 text-center text-text-muted">열린 방이 없어요</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rooms.data.map((room) => {
            const inGame = room.status === 'IN_GAME';
            return (
              <li
                key={room.roomId}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-control border-3 border-line bg-surface-sunken px-4 py-3"
              >
                <p className="min-w-0 flex-1 basis-40 truncate font-display text-lead">
                  {room.title}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-caption text-text-muted">
                  <Badge tone={inGame ? 'werewolf' : 'citizen'}>
                    {inGame ? '게임 중' : '대기 중'}
                  </Badge>
                  {room.isPrivate && <Badge>비공개</Badge>}
                  <span className="flex items-center gap-1">
                    <Users aria-hidden="true" className="size-4" />
                    <span className="sr-only">인원</span>
                    {room.playerCount} / {room.maxPlayers}
                  </span>
                  <span>#{room.roomCode}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
