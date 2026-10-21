import { Button } from '@/components/Button';
import { useConnectionStore } from '@/stores/connection.store';
import { useSessionStore } from '@/stores/session.store';
import { Navigate } from 'react-router';
import { GameOverScreen } from './GameOverScreen';
import GameScreen from './GameScreen';
import { useGame } from './hooks/useGame';
import { useRoomSocket } from './hooks/useRoomSocket';
import { LobbyScreen } from './lobby/LobbyScreen';
import { useRoom, type RoomController } from './lobby/hooks/useRoom';

/**
 * 방에 들어온 뒤의 화면. 세션이 없으면(입장 전, 강퇴, 방 닫힘, 나가기) 홈으로 돌려보낸다.
 */
export default function RoomPage() {
  const hasSession = useSessionStore((state) => state.session !== null);

  if (!hasSession) return <Navigate to="/" replace />;

  return <ConnectedRoom />;
}

/**
 * 소켓이 연결된 방 화면. 같은 route에서 방·게임 상태에 따라 화면을 고른다.
 * 로비에서는 게임 상태가 없으므로 페이즈가 아니라 room.status로 판단한다.
 */
function ConnectedRoom() {
  useRoomSocket();
  const lobby = useRoom();

  if (!lobby) return <RoomConnecting />;

  if (lobby.room.status === 'LOBBY') return <LobbyScreen lobby={lobby} />;

  return <InGame lobby={lobby} />;
}

/** 첫 방 상태를 받기 전 화면. 연결이 거부되면 홈으로 돌아갈 수 있게 한다. */
function RoomConnecting() {
  const failed = useConnectionStore((state) => state.status === 'failed');
  const clearSession = useSessionStore((state) => state.clearSession);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-safe-4 py-safe-0 text-center">
      <p aria-live="polite" className="font-display text-lead">
        {failed ? '마을에 들어가지 못했어요' : '마을로 가는 중이에요…'}
      </p>
      {failed && (
        <Button variant="primary" onClick={clearSession}>
          처음으로 돌아가기
        </Button>
      )}
    </main>
  );
}

interface InGameProps {
  lobby: RoomController;
}

/**
 * 게임 중 화면. 로비로 돌아가면 언마운트되어 다음 게임은 새 상태로 시작한다.
 * GAME_OVER 페이즈에는 게임 화면 대신 결과 화면을 보여 주고,
 * 'room:returnToLobby' 뒤 room:state의 status가 LOBBY로 돌아오면 로비를 보여 준다.
 */
function InGame({ lobby }: InGameProps) {
  const game = useGame();

  // 게임이 막 시작됐거나 재연결 동기화 전이면 게임 상태가 올 때까지 기다린다.
  if (!game) return <RoomConnecting />;

  if (game.gameOver) {
    return (
      <GameOverScreen
        gameOver={game.gameOver}
        players={game.players}
        myId={game.myId}
        isHost={lobby.isHost}
        onReturnToLobby={lobby.actions.returnToLobby}
      />
    );
  }

  return (
    <GameScreen
      game={game}
      isHost={lobby.isHost}
      onReturnToLobby={lobby.actions.returnToLobby}
    />
  );
}
