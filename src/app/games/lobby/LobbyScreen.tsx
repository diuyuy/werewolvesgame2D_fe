import { useMemo, useState } from 'react';
import { CloseRoomDialog } from './components/CloseRoomDialog';
import { LobbyActions } from './components/LobbyActions';
import { LobbyPlayerList } from './components/LobbyPlayerList';
import { LobbyRoleLineup } from './components/LobbyRoleLineup';
import { LobbyRolePool } from './components/LobbyRolePool';
import { LobbySettings } from './components/LobbySettings';
import { ProfileDialog } from './components/ProfileDialog';
import type { RoomController } from './hooks/useRoom';
import { useSettingsForm } from './hooks/useSettingsForm';

interface LobbyScreenProps {
  lobby: RoomController;
}

export function LobbyScreen({ lobby }: LobbyScreenProps) {
  const {
    room,
    roomCode,
    myId,
    me,
    isHost,
    issues,
    waitingCount,
    notReadyCount,
    canStart,
    actions,
  } = lobby;
  const settingsForm = useSettingsForm({
    settings: room.settings,
    playerCount: room.players.length,
    onSave: actions.updateSettings,
  });
  const [confirmingClose, setConfirmingClose] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const ready = me?.ready ?? false;
  const takenColors = useMemo(
    () =>
      new Set(
        room.players
          .filter((player) => player.id !== myId)
          .map((player) => player.color),
      ),
    [room.players, myId],
  );

  return (
    // 세로 화면은 열을 위아래로 쌓고(태블릿은 2열), 가로 화면·데스크톱은
    // 플레이어 | 모든 역할 | 역할 | 설정 네 열을 화면 높이에 맞춰 나란히 놓는다.
    // 시작 안내와 버튼은 세로 화면에선 아래에 붙어 있고, 가로 화면에선 설정 열 아래에 놓인다.
    <main className="mx-auto grid w-full max-w-7xl gap-3 px-safe-4 py-safe-4 sm:grid-cols-2 panels:h-dvh panels:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.2fr)] panels:grid-rows-[minmax(0,1fr)_auto] short:gap-2 short:px-safe-2 short:py-safe-2">
      <LobbyPlayerList
        className="panels:row-span-2"
        players={room.players}
        maxPlayers={room.maxPlayers}
        myId={myId}
        canKick={isHost}
        onKick={actions.kick}
        onEditProfile={() => setEditingProfile(true)}
      />
      <LobbyRolePool
        className="panels:row-span-2"
        form={settingsForm}
        editable={isHost}
      />
      <LobbyRoleLineup
        className="panels:row-span-2"
        form={settingsForm}
        playerCount={room.players.length}
        maxPlayers={room.maxPlayers}
        editable={isHost}
      />
      <LobbySettings
        form={settingsForm}
        title={room.title}
        isPrivate={room.isPrivate}
        roomCode={roomCode}
        playerCount={room.players.length}
        editable={isHost}
        // 방장이 나가면 방이 닫히므로 한 번 더 묻는다.
        onLeave={isHost ? () => setConfirmingClose(true) : actions.leave}
      />

      <LobbyActions
        className="sticky bottom-safe-3 z-10 sm:col-span-2 panels:static panels:col-span-1"
        isHost={isHost}
        // 시작은 저장된 설정으로 하므로, 저장하지 않은 변경이 있으면 먼저 저장하게 한다.
        canStart={canStart && !settingsForm.isDirty}
        unsaved={settingsForm.isDirty}
        waitingCount={waitingCount}
        notReadyCount={notReadyCount}
        issueCount={issues.length}
        ready={ready}
        shortcutDisabled={editingProfile || confirmingClose}
        onStart={actions.start}
        onToggleReady={() => actions.setReady(!ready)}
      />

      {editingProfile && me && (
        <ProfileDialog
          me={me}
          takenColors={takenColors}
          onRename={actions.setNickname}
          onColorChange={actions.setColor}
          onClose={() => setEditingProfile(false)}
        />
      )}

      {confirmingClose && (
        <CloseRoomDialog
          onCancel={() => setConfirmingClose(false)}
          onConfirm={() => {
            setConfirmingClose(false);
            actions.close();
          }}
        />
      )}
    </main>
  );
}
