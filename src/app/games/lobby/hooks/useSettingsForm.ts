import type { GameSettings } from '@/types/types';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { useForm, useWatch, type PathValue } from 'react-hook-form';
import { gameSettingsSchema, settingsIssues } from '../settings';

interface UseSettingsFormOptions {
  /** 저장된(서버에 반영된) 설정. */
  settings: GameSettings;
  playerCount: number;
  onSave: (settings: GameSettings) => void;
}

/**
 * 방장이 고치는 설정 초안. 저장해야 room.settings에 반영된다.
 * 저장된 설정이 바뀌면(저장 성공·다른 기기에서 변경) 초안도 그 값으로 다시 맞춘다.
 */
export function useSettingsForm({
  settings,
  playerCount,
  onSave,
}: UseSettingsFormOptions) {
  const schema = useMemo(() => gameSettingsSchema(playerCount), [playerCount]);
  const {
    control,
    setValue,
    reset,
    handleSubmit,
    formState: { isDirty },
  } = useForm<GameSettings>({
    resolver: zodResolver(schema),
    values: settings,
  });

  const [maxPlayers, teamCounts, roles, modes, phaseDurations] = useWatch({
    control,
    name: ['maxPlayers', 'teamCounts', 'roles', 'modes', 'phaseDurations'],
  });
  const draft = useMemo(
    () => ({ maxPlayers, teamCounts, roles, modes, phaseDurations }),
    [maxPlayers, teamCounts, roles, modes, phaseDurations],
  );

  // 문제는 저장을 누르기 전에도 바로 보여 준다. 저장 시 검증은 resolver가 같은 규칙으로 한다.
  const issues = useMemo(
    () => settingsIssues(draft, playerCount),
    [draft, playerCount],
  );

  // 최상위 키만 받으므로 경로 값은 GameSettings[K]와 같다.
  const change = <K extends keyof GameSettings>(
    key: K,
    value: GameSettings[K],
  ) =>
    setValue(key, value as PathValue<GameSettings, K>, { shouldDirty: true });

  // TODO: 서버 연동 후 ack의 issues가 오면 저장 실패로 보여 준다.
  const save = handleSubmit(onSave);

  return {
    draft,
    issues,
    isDirty,
    change,
    save,
    discard: () => reset(settings),
  };
}

export type SettingsFormController = ReturnType<typeof useSettingsForm>;
