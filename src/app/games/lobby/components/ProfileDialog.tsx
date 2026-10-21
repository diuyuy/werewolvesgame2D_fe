import { nicknameSchema } from '@/app/home/schemas';
import { Button } from '@/components/Button';
import { Card, CardFooter } from '@/components/Card';
import { TextField } from '@/components/TextField';
import { cn } from '@/lib/cn';
import { PLAYER_COLORS, PLAYER_COLOR_LABELS } from '@/lib/player-colors';
import { socketErrorMessage, toastAckError } from '@/socket/errors';
import type { Ack, LobbyPlayer } from '@/types/socket';
import type { PlayerColor } from '@/types/types';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const profileSchema = z.object({ nickname: nicknameSchema });

type ProfileFormValues = z.infer<typeof profileSchema>;

interface ProfileDialogProps {
  me: LobbyPlayer;
  /** 다른 플레이어가 쓰고 있어 고를 수 없는 색. */
  takenColors: ReadonlySet<PlayerColor>;
  onRename: (nickname: string) => Promise<Ack>;
  onColorChange: (color: PlayerColor) => void;
  onClose: () => void;
}

/**
 * 로비에서 내 이름과 망토 색을 바꾼다. 준비한 참가자는 준비를 풀어야 열 수 있다.
 * 색은 누르는 즉시 바꾸고, 이름은 "이름 바꾸기"를 눌러야 반영한다. Esc나 바깥을 누르면 닫는다.
 */
export function ProfileDialog({
  me,
  takenColors,
  onRename,
  onColorChange,
  onClose,
}: ProfileDialogProps) {
  const [renaming, setRenaming] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { nickname: me.nickname },
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const onSubmit = handleSubmit(async ({ nickname }) => {
    if (nickname === me.nickname) {
      reset({ nickname });
      return;
    }

    setRenaming(true);
    const res = await onRename(nickname);
    setRenaming(false);

    if (res.ok) {
      reset({ nickname });
    } else if (
      res.error.code === 'NICKNAME_TAKEN' ||
      res.error.code === 'NICKNAME_INVALID'
    ) {
      setError('nickname', { message: socketErrorMessage(res.error) });
    } else {
      toastAckError(res);
    }
  });

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto scrollbar-chunky bg-ink/40 p-4"
      onClick={onClose}
    >
      <Card
        role="dialog"
        aria-modal="true"
        aria-label="내 이름·색 바꾸기"
        className="w-full max-w-sm p-4 sm:p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <form
          onSubmit={onSubmit}
          noValidate
          className="flex flex-col gap-2"
          aria-label="이름 바꾸기"
        >
          <TextField
            label="이름"
            maxLength={10}
            autoComplete="nickname"
            autoFocus
            error={errors.nickname?.message}
            {...register('nickname')}
          />
          <Button
            type="submit"
            variant="success"
            size="sm"
            disabled={!isDirty}
            pending={renaming}
            className="self-end"
          >
            이름 바꾸기
          </Button>
        </form>

        <fieldset className="mt-4 flex flex-col gap-1.5">
          <legend className="mb-1.5 font-display text-lead">망토 색</legend>
          <div className="grid grid-cols-7 gap-1.5">
            {PLAYER_COLORS.map((color) => (
              <ColorSwatch
                key={color}
                color={color}
                selected={color === me.color}
                taken={takenColors.has(color)}
                onSelect={() => onColorChange(color)}
              />
            ))}
          </div>
        </fieldset>

        <CardFooter className="mt-4">
          <Button variant="light" size="sm" onClick={onClose}>
            닫기
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

interface ColorSwatchProps {
  color: PlayerColor;
  selected: boolean;
  taken: boolean;
  onSelect: () => void;
}

function ColorSwatch({ color, selected, taken, onSelect }: ColorSwatchProps) {
  const label = PLAYER_COLOR_LABELS[color];

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={taken ? `${label} (다른 사람이 사용 중)` : label}
      title={label}
      disabled={taken}
      onClick={selected ? undefined : onSelect}
      className={cn(
        'grid aspect-square min-h-9 cursor-pointer place-items-center rounded-control border-3 border-line transition-transform',
        'hover:scale-105 disabled:cursor-not-allowed disabled:opacity-25 disabled:hover:scale-100',
        selected && 'shadow-chunky-sm ring-3 ring-lantern',
      )}
      style={{ backgroundColor: `var(--cloak-${color})` }}
    >
      {selected && (
        <span className="grid size-5 place-items-center rounded-full border-2 border-line bg-surface text-ink">
          <Check className="size-3" strokeWidth={3} aria-hidden />
        </span>
      )}
    </button>
  );
}
