import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { FullscreenToggle } from '@/components/FullscreenToggle';
import { Switch } from '@/components/Switch';
import { formatSeconds } from '@/lib/time';
import type { SettingsIssue } from '@/types/socket';
import {
  Check,
  CircleAlert,
  CircleCheck,
  Copy,
  Lock,
  LogOut,
  RotateCcw,
  Save,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { SettingsFormController } from '../hooks/useSettingsForm';
import { LobbyColumn } from './LobbyColumn';
import { NumberStepper } from './NumberStepper';
import { MAX_PLAYERS, MIN_PLAYERS } from '@/app/home/schemas';
import {
  PHASE_DURATION_LABELS,
  PHASE_DURATION_LIMITS,
  TIMED_PHASES,
} from '../settings';

interface LobbySettingsProps {
  form: SettingsFormController;
  title: string;
  isPrivate: boolean;
  roomCode: string;
  /** 현재 방에 있는 인원. 최대 인원은 이보다 줄일 수 없다. */
  playerCount: number;
  /** 방장만 바꿀 수 있고, 나머지는 읽기 전용으로 본다. */
  editable: boolean;
  onLeave: () => void;
  className?: string;
}

/**
 * 방 정보와 직업 외 게임 설정(모드·페이즈 시간).
 * 방장이 고친 내용은 진영 인원·직업까지 함께 저장해야 마을 사람 모두에게 반영된다.
 */
export function LobbySettings({
  form,
  title,
  isPrivate,
  roomCode,
  playerCount,
  editable,
  onLeave,
  className,
}: LobbySettingsProps) {
  const { draft, issues, isDirty, change, save, discard } = form;
  const { maxPlayers, modes, phaseDurations } = draft;
  const disabled = !editable;

  return (
    <LobbyColumn
      title="설정"
      className={className}
      actions={
        <>
          {isDirty && <Badge tone="mayor">저장 안 됨</Badge>}
          <FullscreenToggle variant="plain" />
          <button
            type="button"
            title="나가기"
            aria-label="방 나가기"
            onClick={onLeave}
            className="-mr-2 grid size-9 shrink-0 cursor-pointer place-items-center rounded-control transition-colors hover:bg-blood short:size-8"
          >
            <LogOut className="size-5" aria-hidden />
          </button>
        </>
      }
      footer={
        editable && (
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="light"
              size="sm"
              disabled={!isDirty}
              onClick={discard}
            >
              <RotateCcw className="size-4" aria-hidden />
              되돌리기
            </Button>
            <Button
              variant="success"
              size="sm"
              disabled={!isDirty || issues.length > 0}
              onClick={save}
            >
              <Save className="size-4" aria-hidden />
              저장
            </Button>
          </div>
        )
      }
    >
      <div className="flex items-center gap-2 px-1">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-caption text-text-muted">
            {isPrivate && <Lock className="size-3.5" aria-hidden />}
            {isPrivate ? '비공개 마을' : '공개 마을'}
          </p>
          <h1 className="truncate text-lead">{title}</h1>
        </div>
        <RoomCodeButton code={roomCode} />
      </div>

      <IssueList issues={issues} />

      <Section title="방 설정">
        <NumberStepper
          label="최대 인원"
          value={maxPlayers}
          min={Math.max(MIN_PLAYERS, playerCount)}
          max={MAX_PLAYERS}
          format={(value) => `${value}명`}
          disabled={disabled}
          onChange={(value) => change('maxPlayers', value)}
        />
      </Section>

      <Section title="게임 모드">
        <Switch
          label="블라인드 모드"
          description="죽어도 진영과 직업을 공개하지 않아요"
          checked={modes.blind}
          disabled={disabled}
          onCheckedChange={(blind) => change('modes', { ...modes, blind })}
        />
      </Section>

      <Section title="페이즈 시간">
        {TIMED_PHASES.map((phase) => (
          <NumberStepper
            key={phase}
            label={PHASE_DURATION_LABELS[phase]}
            value={phaseDurations[phase]}
            {...PHASE_DURATION_LIMITS}
            format={formatSeconds}
            disabled={disabled}
            onChange={(seconds) =>
              change('phaseDurations', {
                ...phaseDurations,
                [phase]: seconds,
              })
            }
          />
        ))}
      </Section>

      <p className="px-1 text-caption text-text-muted">
        {editable
          ? '저장해야 마을 사람 모두에게 반영돼요.'
          : '방장만 바꿀 수 있어요.'}
      </p>
    </LobbyColumn>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-control bg-surface-sunken p-2.5 short:p-2">
      <h3 className="font-display text-body text-text-muted">{title}</h3>
      {children}
    </section>
  );
}

/** 시작할 수 없는 이유를 모두에게 보여 준다. 설정이 바뀔 때마다 읽어 주도록 live 영역에 둔다. */
function IssueList({ issues }: { issues: SettingsIssue[] }) {
  return (
    <div aria-live="polite">
      {issues.length === 0 ? (
        <p className="flex items-center gap-1.5 px-1 font-display text-body text-moss-deep">
          <CircleCheck className="size-5 shrink-0" aria-hidden />
          설정이 잘 맞춰졌어요
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5 rounded-control border-2 border-blood bg-surface-sunken p-2.5">
          {issues.map((issue) => (
            <li
              key={issue.message}
              className="flex items-start gap-1.5 text-caption font-medium text-blood"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {issue.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** 방 코드를 눌러 복사한다. 복사되면 잠시 확인 표시로 바뀐다. */
function RoomCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = () => {
    navigator.clipboard
      .writeText(code)
      .then(() => setCopied(true))
      .catch(() => {});
  };

  return (
    <Button
      variant="light"
      size="sm"
      onClick={copy}
      aria-label={`방 코드 ${code} 복사`}
      className="shrink-0"
    >
      {copied ? (
        <Check className="size-4" aria-hidden />
      ) : (
        <Copy className="size-4" aria-hidden />
      )}
      <span className="tracking-widest">{code}</span>
      <span aria-live="polite" className="sr-only">
        {copied && '복사했어요'}
      </span>
    </Button>
  );
}
