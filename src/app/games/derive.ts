import type { Phase, PlayerId, VoteChoice } from '@/types/types';
import type { NightInput } from './hooks/useGame';

interface HighlightInput {
  myVote: VoteChoice | null;
  myWolfVote: PlayerId | null;
  nightInput: NightInput;
  /** 시장 승계 페이즈에 지명 권한자가 지명한 대상. */
  myNomination: PlayerId | null;
}

/**
 * 늑대 투표 중에는 내가 투표한 늑대 투표 대상의, 능력 사용 중에는 능력을 쓴 대상의,
 * 시장 승계 중에는 내가 지명한 대상의 이름표를 칠한다.
 */
export function highlightedVote(
  phase: Phase,
  { myVote, myWolfVote, nightInput, myNomination }: HighlightInput,
): VoteChoice | null {
  if (phase === 'WOLF_VOTE') return myWolfVote;
  if (phase === 'MAYOR_SUCCESSION') return myNomination;
  if (phase === 'NIGHT_ABILITY') {
    const submitted = nightInput.submittedAction;
    return submitted && 'targetId' in submitted ? submitted.targetId : null;
  }
  return myVote;
}
