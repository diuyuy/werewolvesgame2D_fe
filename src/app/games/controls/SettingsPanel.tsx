import { Button } from '@/components/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/Card';
import type { SettingsAnchor, SoundVolume } from '@/game/bridge';
import { useSoundStore } from '@/stores/sound.store';
import {
  AudioLines,
  Music,
  Undo2,
  Volume2,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useId, type CSSProperties } from 'react';

/** 설정 창과 설정 버튼 사이 간격 (CSS px). */
const ANCHOR_GAP = 8;

const VOLUME_SLIDERS: {
  channel: keyof SoundVolume;
  label: string;
  icon: LucideIcon;
}[] = [
  { channel: 'master', label: '전체 음향', icon: Volume2 },
  { channel: 'bgm', label: '배경 음악', icon: Music },
  { channel: 'sfx', label: '효과음', icon: AudioLines },
];

interface SettingsPanelProps {
  /** 설정 버튼 위치. 창을 버튼 바로 아래, 오른쪽 끝을 맞춰 띄운다. */
  anchor: SettingsAnchor;
  /** 방장이면 맨 아래에 "로비로 이동" 버튼을 보여 준다. */
  isHost: boolean;
  onClose: () => void;
  onReturnToLobby: () => void;
}

/**
 * 타이머 옆 설정 버튼을 누르면 띄우는 창. 음량을 조절하고, 방장은 로비로 돌아갈 수 있다.
 * Esc나 바깥을 누르면 닫는다. 화면 크기가 바뀌면 버튼 위치도 바뀌므로 닫는다.
 */
export function SettingsPanel({
  anchor,
  isHost,
  onClose,
  onReturnToLobby,
}: SettingsPanelProps) {
  const titleId = useId();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', onClose);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);

  const top = anchor.top + ANCHOR_GAP;

  return (
    <div className="absolute inset-0" onClick={onClose}>
      <Card
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="absolute flex w-72 max-w-[calc(100%-2rem)] flex-col overflow-y-auto p-4 scrollbar-chunky sm:p-5 short:p-3"
        style={{
          top,
          right: anchor.right,
          maxHeight: `calc(100% - ${top}px - 1rem)`,
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <CardHeader className="mb-3 short:mb-2">
          <CardTitle id={titleId} className="text-lead">
            설정
          </CardTitle>
        </CardHeader>
        <CardContent className="gap-3 short:gap-1">
          {VOLUME_SLIDERS.map(({ channel, label, icon }) => (
            <VolumeSlider
              key={channel}
              channel={channel}
              label={label}
              icon={icon}
            />
          ))}
        </CardContent>
        {isHost && (
          <div className="mt-4 border-t-3 border-dashed border-line pt-4 short:mt-3 short:pt-3">
            <Button
              variant="danger"
              size="sm"
              fullWidth
              onClick={onReturnToLobby}
            >
              <Undo2 className="size-4" aria-hidden />
              로비로 이동
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}

interface VolumeSliderProps {
  channel: keyof SoundVolume;
  label: string;
  icon: LucideIcon;
}

function VolumeSlider({ channel, label, icon: Icon }: VolumeSliderProps) {
  const id = useId();
  const value = useSoundStore(({ volume }) => volume[channel]);
  const setVolume = useSoundStore(({ setVolume }) => setVolume);
  const percent = Math.round(value * 100);

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={id}
          className="flex items-center gap-2 font-display text-body"
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </label>
        <span className="text-caption text-text-muted tabular-nums">
          {percent}%
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={1}
        value={percent}
        onChange={(event) =>
          setVolume(channel, Number(event.target.value) / 100)
        }
        className="slider-chunky"
        style={{ '--fill': `${percent}%` } as CSSProperties}
      />
    </div>
  );
}
