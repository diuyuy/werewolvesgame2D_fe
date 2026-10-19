import GameScreen from './GameScreen';
import { LobbyScreen } from './lobby/LobbyScreen';
import { useMockRoom } from './lobby/hooks/useMockRoom';

/**
 * 방에 들어온 뒤의 화면. 같은 route에서 방·게임 상태에 따라 화면을 고른다.
 * 로비에서는 게임 상태가 없으므로 페이즈가 아니라 room.status로 판단한다.
 */
export default function RoomPage() {
  const lobby = useMockRoom();

  if (lobby.room.status === 'LOBBY') return <LobbyScreen lobby={lobby} />;

  // TODO: 서버 연동 후 game.phase === 'GAME_OVER'면 GameScreen 위에 게임 결과를 띄우고,
  // 'room:returnToLobby' 뒤 room:state의 status가 LOBBY로 돌아오면 로비를 보여 준다.
  return <GameScreen />;
}
