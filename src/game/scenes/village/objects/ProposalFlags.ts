import { cssColor } from '@/game/theme';
import type { PlayerColor } from '@/types/types';
import Phaser from 'phaser';
import { PROPOSAL_FLAG } from '../config';

/** 이 좌석을 투표 대상으로 제안한 늑대. */
export interface Proposer {
  color: PlayerColor;
  /** 내가 꽂은 깃발이면 테두리를 둘러 구분한다. */
  mine: boolean;
}

/**
 * 늑대 투표 제안 깃발. 제안자 망토색 삼각 깃발을 그루터기 윗면에 나란히 꽂는다.
 * 원점은 그루터기 원점이며, 그루터기 컨테이너에 단다.
 */
export class ProposalFlags extends Phaser.GameObjects.Container {
  private graphics: Phaser.GameObjects.Graphics;
  /** 좌석이 왼쪽을 보면 깃발을 그루터기 반대편에 꽂고 깃발 방향도 뒤집는다. */
  private facingLeft: boolean;
  /** 마지막으로 그린 제안자. 그대로면 다시 그리지 않는다. */
  private drawnKey = '';

  constructor(scene: Phaser.Scene, facingLeft: boolean) {
    super(scene);
    this.facingLeft = facingLeft;
    this.graphics = new Phaser.GameObjects.Graphics(scene);
    this.add(this.graphics);
  }

  setProposers(proposers: Proposer[]) {
    const key = proposers
      .map(({ color, mine }) => `${color}:${String(mine)}`)
      .join(',');
    if (key === this.drawnKey) return this;
    this.drawnKey = key;

    const {
      base,
      gap,
      poleHeight,
      poleWidth,
      flagWidth,
      flagHeight,
      outline,
      mineOutline,
    } = PROPOSAL_FLAG;
    // 바깥쪽(그루터기 가장자리)으로 이어 꽂고, 깃발도 바깥쪽을 향하게 한다.
    const direction = this.facingLeft ? 1 : -1;
    const firstX = base.x * -direction;
    const graphics = this.graphics.clear();

    // 바깥쪽 깃발부터 그려 안쪽 깃발이 위에 오게 한다.
    [...proposers].reverse().forEach(({ color, mine }, reversedIndex) => {
      const index = proposers.length - 1 - reversedIndex;
      const x = firstX + direction * gap * index;
      const bottom = base.y;
      const top = bottom - poleHeight;
      // 깃대 꼭대기에서 바깥쪽으로 뾰족한 삼각 깃발.
      const flag = [
        x,
        top,
        x + direction * flagWidth,
        top + flagHeight / 2,
        x,
        top + flagHeight,
      ] as const;

      if (mine) {
        graphics.lineStyle(mineOutline, cssColor('--lantern'));
        graphics.lineBetween(x, bottom, x, top);
        graphics.strokeTriangle(...flag);
      }

      graphics.lineStyle(poleWidth, cssColor('--ink'));
      graphics.lineBetween(x, bottom, x, top);
      graphics.fillStyle(cssColor(`--cloak-${color}`));
      graphics.fillTriangle(...flag);
      graphics.lineStyle(outline, cssColor('--ink'));
      graphics.strokeTriangle(...flag);
    });

    return this;
  }
}
