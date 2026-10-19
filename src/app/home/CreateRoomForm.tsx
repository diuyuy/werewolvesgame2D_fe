import { Button } from '@/components/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/Card';
import { Switch } from '@/components/Switch';
import { TextField } from '@/components/TextField';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { apiErrorMessage, issueMessage, useCreateRoom } from './hooks/useRooms';
import type { NicknameControl } from './hooks/useNickname';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  createRoomSchema,
  type CreateRoomFormValues,
} from './schemas';

interface CreateRoomFormProps {
  nickname: NicknameControl;
  className?: string;
}

export function CreateRoomForm({ nickname, className }: CreateRoomFormProps) {
  const createRoom = useCreateRoom();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CreateRoomFormValues>({
    resolver: zodResolver(createRoomSchema),
    defaultValues: { title: '', maxPlayers: 8, isPrivate: false },
  });

  const onSubmit = handleSubmit((values) => {
    const name = nickname.ensure();
    if (!name) return;

    createRoom.mutate(
      { ...values, nickname: name },
      {
        onError: (error) => {
          const nicknameIssue = issueMessage(error, 'nickname');
          if (nicknameIssue) nickname.reject(nicknameIssue);
          for (const field of ['title', 'maxPlayers'] as const) {
            const message = issueMessage(error, field);
            if (message) setError(field, { message });
          }
        },
      },
    );
  });

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>새 마을 만들기</CardTitle>
        <CardDescription>
          마을을 열면 방장이 되어 게임을 설정해요.
        </CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit} noValidate>
        <CardContent>
          <TextField
            label="마을 이름"
            placeholder="보름달 뜨는 밤"
            maxLength={20}
            error={errors.title?.message}
            {...register('title')}
          />
          <TextField
            label="최대 인원"
            type="number"
            inputMode="numeric"
            min={MIN_PLAYERS}
            max={MAX_PLAYERS}
            hint={`${MIN_PLAYERS}~${MAX_PLAYERS}명`}
            error={errors.maxPlayers?.message}
            {...register('maxPlayers', { valueAsNumber: true })}
          />
          <Controller
            control={control}
            name="isPrivate"
            render={({ field }) => (
              <Switch
                label="비공개 마을"
                description="목록에 보이지 않고 방 코드로만 들어올 수 있어요"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
          {createRoom.isError && (
            <p role="alert" className="text-caption font-medium text-blood">
              {apiErrorMessage(createRoom.error)}
            </p>
          )}
          <Button
            type="submit"
            variant="primary"
            fullWidth
            disabled={createRoom.isPending}
          >
            {createRoom.isPending && (
              <Loader2 aria-hidden="true" className="size-5 animate-spin" />
            )}
            마을 열기
          </Button>
        </CardContent>
      </form>
    </Card>
  );
}
