import { Card } from '@/components/Card';
import { TextField } from '@/components/TextField';
import { MoonStar } from 'lucide-react';
import { CreateRoomForm } from './home/CreateRoomForm';
import { InstallBanner } from './home/InstallBanner';
import { JoinByCodeForm } from './home/JoinByCodeForm';
import { RoomList } from './home/RoomList';
import { useNickname } from './home/hooks/useNickname';

export default function HomePage() {
  const { value, error, inputRef, change, control } = useNickname();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-6 px-safe-4 py-safe-6 sm:gap-8 sm:px-safe-6 sm:py-safe-10">
      <header className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full border-3 border-line bg-moonlit text-lantern shadow-chunky sm:size-14">
          <MoonStar aria-hidden="true" className="size-6 sm:size-7" />
        </span>
        <div className="min-w-0">
          <h1 className="text-headline sm:text-display">Werewolves Game</h1>
          <p className="text-text-muted">이름을 정하고 마을에 들어가 보세요.</p>
        </div>
      </header>

      <InstallBanner />

      {/* 모바일은 닉네임 → 목록 → 생성 → 코드 입장 순, 데스크톱은 좌측 패널 + 우측 목록 */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
        <div className="contents lg:flex lg:flex-col lg:gap-6">
          <Card className="order-1">
            <TextField
              ref={inputRef}
              label="내 이름"
              placeholder="달빛나그네"
              autoComplete="nickname"
              maxLength={10}
              hint="마을 사람들에게 보일 이름이에요 (2~10글자)"
              error={error}
              value={value}
              onChange={(event) => change(event.target.value)}
            />
          </Card>
          <CreateRoomForm nickname={control} className="order-3" />
          <JoinByCodeForm nickname={control} className="order-4" />
        </div>
        <RoomList nickname={control} className="order-2" />
      </div>
    </main>
  );
}
