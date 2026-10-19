import { GameOverScreen } from './GameOverScreen';
import GameScreen from './GameScreen';
import { useMockGame } from './hooks/useMockGame';
import { LobbyScreen } from './lobby/LobbyScreen';
import { useMockRoom, type RoomController } from './lobby/hooks/useMockRoom';

/**
 * 방에 들어온 뒤의 화면. 같은 route에서 방·게임 상태에 따라 화면을 고른다.
 * 로비에서는 게임 상태가 없으므로 페이즈가 아니라 room.status로 판단한다.
 */
export default function RoomPage() {
  const lobby = useMockRoom();

  if (lobby.room.status === 'LOBBY') return <LobbyScreen lobby={lobby} />;

  return <InGame lobby={lobby} />;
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
  const game = useMockGame();

  if (game.gameOver) {
    return (
      <GameOverScreen
        gameOver={game.gameOver}
        players={game.players}
        myId={game.myId}
        onLeave={lobby.actions.leave}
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
