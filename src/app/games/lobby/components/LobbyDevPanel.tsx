import { Button } from '@/components/Button';
import { Switch } from '@/components/Switch';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import type { RoomController } from '../hooks/useMockRoom';

interface LobbyDevPanelProps {
  isHost: boolean;
  dev: RoomController['dev'];
}

/** 방장·참가자 시점과 준비·입장·퇴장을 흉내 내는 개발용 패널. 화면 우측에 접어 둘 수 있다. */
export function LobbyDevPanel({ isHost, dev }: LobbyDevPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <aside className="fixed top-20 right-0 z-20 flex items-start">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="lobby-dev-panel"
        aria-label={open ? '개발용 패널 접기' : '개발용 패널 펼치기'}
        onClick={() => setOpen((prev) => !prev)}
        className="mt-3 cursor-pointer rounded-l-control border-3 border-r-0 border-line bg-surface px-1 py-3 font-display text-caption text-text shadow-chunky [writing-mode:vertical-rl]"
      >
        {open ? (
          <ChevronRight className="size-4" aria-hidden />
        ) : (
          <>
            <ChevronLeft className="mb-1 size-4" aria-hidden />
            DEV
          </>
        )}
      </button>
      <div
        id="lobby-dev-panel"
        hidden={!open}
        className="w-56 rounded-bl-panel border-3 border-r-0 border-line bg-surface p-3 text-text shadow-chunky-lg sm:w-64"
      >
        <h2 className="mb-3 text-lead">DEV · 로비</h2>
        <div className="flex flex-col gap-3">
          <Switch
            label="방장 시점"
            checked={isHost}
            onCheckedChange={dev.viewAsHost}
          />
          <div className="grid grid-cols-2 gap-2 border-t-2 border-line pt-3">
            <Button size="sm" onClick={() => dev.setOthersReady(true)}>
              모두 준비
            </Button>
            <Button size="sm" onClick={() => dev.setOthersReady(false)}>
              모두 취소
            </Button>
            <Button size="sm" variant="light" onClick={dev.join}>
              입장
            </Button>
            <Button size="sm" variant="light" onClick={dev.leave}>
              퇴장
            </Button>
          </div>
        </div>
      </div>
    </aside>
  );
}
