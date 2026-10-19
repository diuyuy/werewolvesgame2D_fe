import { Button } from '@/components/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/Card';
import { TextField } from '@/components/TextField';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { apiErrorMessage, issueMessage, useJoinRoom } from './hooks/useRooms';
import type { NicknameControl } from './hooks/useNickname';
import { joinByCodeSchema, type JoinByCodeFormValues } from './schemas';

interface JoinByCodeFormProps {
  nickname: NicknameControl;
  className?: string;
}

export function JoinByCodeForm({ nickname, className }: JoinByCodeFormProps) {
  const joinRoom = useJoinRoom();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<JoinByCodeFormValues>({
    resolver: zodResolver(joinByCodeSchema),
    defaultValues: { roomCode: '' },
  });

  const onSubmit = handleSubmit(({ roomCode }) => {
    const name = nickname.ensure();
    if (!name) return;

    joinRoom.mutate(
      { nickname: name, roomCode },
      {
        onError: (error) => {
          const nicknameIssue = issueMessage(error, 'nickname');
          if (nicknameIssue) nickname.reject(nicknameIssue);
        },
      },
    );
  });

  const roomCodeError =
    errors.roomCode?.message ??
    (joinRoom.isError ? apiErrorMessage(joinRoom.error) : undefined);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>방 코드로 입장</CardTitle>
        <CardDescription>
          비공개 마을은 초대받은 코드로 들어가요.
        </CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit} noValidate>
        <CardContent>
          <TextField
            label="방 코드"
            placeholder="SECRET"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className="[&_input]:uppercase"
            error={roomCodeError}
            {...register('roomCode')}
          />
          <Button
            type="submit"
            variant="secondary"
            fullWidth
            disabled={joinRoom.isPending}
          >
            {joinRoom.isPending && (
              <Loader2 aria-hidden="true" className="size-5 animate-spin" />
            )}
            입장하기
          </Button>
        </CardContent>
      </form>
    </Card>
  );
}
