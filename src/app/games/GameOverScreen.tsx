import { Button } from '@/components/Button';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { SEAT_CLOAKS } from '@/game/scenes/village/config';
import { cn } from '@/lib/cn';
import { ROLE_ICON_URLS, ROLE_LABELS, TEAM_LABELS } from '@/lib/roles';
import type {
  PlayerId,
  PublicGameOver,
  PublicPlayer,
  RoleId,
  Team,
} from '@/types/types';
import { Crown, Undo2 } from 'lucide-react';
import { useMemo } from 'react';

type Reveal = PublicGameOver['reveals'][number];

interface GameOverScreenProps {
  gameOver: PublicGameOver;
  players: PublicPlayer[];
  myId: PlayerId;
  /** 방장만 로비로 돌아가기 버튼을 보고, 나머지는 대기 안내를 본다. */
  isHost: boolean;
  onReturnToLobby: () => void;
}

/** 진영별 줄 배경과 직업 글자색. */
const TEAM_TONES: Record<Team, { row: string; text: string }> = {
  CITIZEN: { row: 'bg-moss/20', text: 'text-team-citizen' },
  WEREWOLF: { row: 'bg-blood/15', text: 'text-team-werewolf' },
  INDEPENDENT: { row: 'bg-arcane/15', text: 'text-team-independent' },
};

/** 직업이 없으면 진영 이름과 진영 아이콘으로 보여 준다. */
const TEAM_ICON_URLS: Record<Team, string> = {
  CITIZEN: '/images/icons/citizen.svg',
  WEREWOLF: '/images/icons/werewolf.svg',
  INDEPENDENT: '/images/icons/wizard.svg',
};

function identityLabel(role: RoleId | null, team: Team): string {
  return role ? ROLE_LABELS[role] : TEAM_LABELS[team];
}

/**
 * GAME_OVER 페이즈에 게임 화면 대신 보여 주는 결과 화면.
 * 내 승패를 제목으로, 전원의 진영·직업을 승리자부터 보여 준다.
 */
export function GameOverScreen({
  gameOver,
  players,
  myId,
  isHost,
  onReturnToLobby,
}: GameOverScreenProps) {
  const { winner, winnerIds, reveals } = gameOver;
  const isDraw = winner.team === 'DRAW';
  const isWin = winnerIds.includes(myId);

  // 승리자를 먼저, 같은 쪽 안에서는 좌석 순서로 보여 준다.
  const rows = useMemo(
    () =>
      players
        .map((player) => ({
          player,
          reveal: reveals.find(({ playerId }) => playerId === player.id),
          won: winnerIds.includes(player.id),
        }))
        .sort(
          (a, b) =>
            Number(b.won) - Number(a.won) ||
            a.player.seatIndex - b.player.seatIndex,
        ),
    [players, reveals, winnerIds],
  );

  const title = isDraw ? '무승부' : isWin ? '승리' : '패배';
  const summary =
    winner.team === 'DRAW'
      ? '살아남은 진영이 없습니다'
      : winner.team === 'INDEPENDENT'
        ? `${players.find(({ id }) => id === winner.playerId)?.nickname ?? '독립 진영'} 단독 승리`
        : `${TEAM_LABELS[winner.team]} 진영 승리`;

  return (
    // 마을 배경을 어둡게 깔고 그 위에 결과판을 놓는다.
    <main className="flex h-dvh w-full items-center justify-center bg-ink bg-[linear-gradient(rgb(27_29_46/0.55),rgb(27_29_46/0.55)),url(/images/background.webp)] bg-cover bg-center p-safe-4 short:p-safe-2">
      <section
        aria-labelledby="game-over-title"
        aria-describedby="game-over-summary"
        className="flex max-h-full w-full max-w-4xl flex-col gap-3 rounded-panel border-3 border-line bg-surface p-3 text-text shadow-chunky-lg roomy:gap-4 roomy:p-4 short:gap-2 short:p-2"
      >
        <header
          className={cn(
            'rounded-control border-3 border-line px-4 py-2 text-center text-parchment shadow-chunky roomy:py-4 short:py-1',
            isDraw ? 'bg-bark' : isWin ? 'bg-moss' : 'bg-blood',
          )}
        >
          <h1
            id="game-over-title"
            className="font-display text-headline roomy:text-display short:text-title"
          >
            {title}
          </h1>
          <p
            id="game-over-summary"
            className="font-display text-body roomy:text-lead short:text-caption"
          >
            {summary}
          </p>
        </header>

        <ul className="-mx-1 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-1 py-1 short:gap-1">
          {rows.map(({ player, reveal, won }) => (
            <ResultRow
              key={player.id}
              player={player}
              reveal={reveal}
              won={won}
              isMe={player.id === myId}
            />
          ))}
        </ul>

        <footer className="flex items-center justify-center">
          {isHost ? (
            <Button variant="success" onClick={onReturnToLobby}>
              <Undo2 className="size-5" aria-hidden />
              로비로 돌아가기
            </Button>
          ) : (
            <p
              aria-live="polite"
              className="py-2 text-center font-display text-body text-text-muted short:py-1 short:text-caption"
            >
              방장이 로비로 돌아가기를 기다리는 중이에요…
            </p>
          )}
        </footer>
      </section>
    </main>
  );
}

interface ResultRowProps {
  player: PublicPlayer;
  reveal: Reveal | undefined;
  won: boolean;
  isMe: boolean;
}

function ResultRow({ player, reveal, won, isMe }: ResultRowProps) {
  const cloak = SEAT_CLOAKS[player.seatIndex % SEAT_CLOAKS.length];
  const team = reveal?.team ?? 'CITIZEN';
  const role = reveal?.role ?? null;
  const tone = TEAM_TONES[team];
  // 감염 등으로 진영·직업이 바뀌었으면 원래 정체를 함께 보여 준다.
  const changed =
    reveal &&
    (reveal.originalTeam !== reveal.team ||
      reveal.originalRole !== reveal.role);

  return (
    <li
      className={cn(
        'grid min-h-14 grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 rounded-control border-2 px-2 sm:gap-4 sm:px-4 short:min-h-11',
        tone.row,
        isMe ? 'border-line shadow-chunky-sm' : 'border-line/15',
      )}
    >
      <div className="relative shrink-0">
        <PlayerAvatar
          cloak={cloak}
          dead={!player.alive}
          size="xs"
          className="short:scale-90"
        />
        {won && (
          <Crown
            className="absolute -top-2 -left-2 size-5 -rotate-20 fill-lantern text-ink"
            strokeWidth={2}
            aria-label="승리"
          />
        )}
      </div>

      <p className="min-w-0 truncate font-display text-body sm:text-lead short:text-body">
        {player.nickname}
        {isMe && <span className="ml-1 text-caption text-pond">(나)</span>}
        {!player.alive && (
          <span className="ml-1 text-caption text-text-muted">사망</span>
        )}
      </p>

      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <img
          src={role ? ROLE_ICON_URLS[role] : TEAM_ICON_URLS[team]}
          alt=""
          className="size-6 shrink-0 sm:size-7"
        />
        <div className="flex min-w-0 flex-col">
          <span
            className={cn(
              'truncate font-display text-body sm:text-lead short:text-body',
              tone.text,
            )}
          >
            {identityLabel(role, team)}
          </span>
          {changed && (
            <span className="truncate text-caption text-text-muted">
              원래 {identityLabel(reveal.originalRole, reveal.originalTeam)}
              {reveal.originalRole && ` (${TEAM_LABELS[reveal.originalTeam]})`}
            </span>
          )}
        </div>
      </div>
    </li>
  );
}
