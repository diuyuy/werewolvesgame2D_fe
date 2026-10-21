import { RENDER_SCALE } from '@/game/bridge';
import { cssColor, cssVar } from '@/game/theme';
import Phaser from 'phaser';
import { MAYOR_INAUGURATION, MAYOR_STAR, NAME_PLATE_SHADOW } from '../config';
import type { Rect } from '../layout';

/**
 * 양피지 패널 + 잉크 외곽선 이름표. 시장이면 이름 오른쪽에 노란 별을 붙인다.
 * 서로 아는 늑대 진영이면 이름을 붉은 글자로 쓴다.
 */
export class NamePlate extends Phaser.GameObjects.Container {
  /** 부모 원점 기준으로 이름표(그림자 포함)가 차지하는 영역. */
  readonly bounds: Rect;
  private label: Phaser.GameObjects.Text;
  private plate: Phaser.GameObjects.Graphics;
  /** 시장 별. 시장이 아니면 null. */
  private star: Phaser.GameObjects.Graphics | null = null;
  private plateWidth: number;
  private plateHeight: number;

  /** bottom은 부모 원점 기준, 그림자를 포함한 이름표 아래쪽 위치. */
  constructor(
    scene: Phaser.Scene,
    text: string,
    bottom: number,
    mayor = false,
  ) {
    super(scene);

    const label = new Phaser.GameObjects.Text(scene, 0, 0, text, {
      fontFamily: cssVar('--typeface-display'),
      fontSize: '22px',
      color: cssVar('--ink'),
      // 카메라 zoom만큼 텍스트 캔버스도 크게 그려야 선명하다.
      resolution: RENDER_SCALE,
    }).setOrigin(0.5);
    this.label = label;

    const starWidth = mayor ? MAYOR_STAR.gap + MAYOR_STAR.radius * 2 : 0;
    this.plateWidth = label.width + starWidth + 24;
    this.plateHeight = label.height + 8;
    this.plate = new Phaser.GameObjects.Graphics(scene);
    this.add([this.plate, label]);

    // 이름과 별을 한 덩어리로 보고 판 가운데에 둔다.
    if (mayor) {
      label.setX(-starWidth / 2);
      this.star = createStar(
        scene,
        label.x + label.width / 2 + starWidth - MAYOR_STAR.radius,
      );
      this.add(this.star);
    }

    this.setY(bottom - NAME_PLATE_SHADOW - this.plateHeight / 2);
    this.bounds = {
      left: -this.plateWidth / 2,
      right: this.plateWidth / 2,
      top: bottom - NAME_PLATE_SHADOW - this.plateHeight,
      bottom,
    };

    this.setHighlighted(false);
  }

  /** 이름표 판을 다시 그린다. 내가 투표한 대상이면 가로등 색으로 칠한다. */
  setHighlighted(highlighted: boolean) {
    const { plate, plateWidth: width, plateHeight: height } = this;

    plate.clear();
    plate.fillStyle(cssColor('--ink'));
    plate.fillRoundedRect(
      -width / 2,
      -height / 2 + NAME_PLATE_SHADOW,
      width,
      height,
      12,
    );
    plate.fillStyle(cssColor(highlighted ? '--lantern' : '--parchment'));
    plate.lineStyle(3, cssColor('--ink'));
    plate.fillRoundedRect(-width / 2, -height / 2, width, height, 12);
    plate.strokeRoundedRect(-width / 2, -height / 2, width, height, 12);
    return this;
  }

  /** 시장 별이 크게 튀어나왔다가 제 크기로 돌아온다. 시장이 아니면 아무것도 하지 않는다. */
  popStar() {
    if (!this.star) return;
    const { starPopScale, starPopMs } = MAYOR_INAUGURATION;
    this.star.setScale(starPopScale).setAlpha(0);
    this.scene.tweens.add({
      targets: this.star,
      scale: 1,
      alpha: 1,
      duration: starPopMs,
      ease: 'Back.easeOut',
    });
  }

  /** 늑대 진영이면 이름을 붉은 글자로, 아니면 잉크색으로 쓴다. */
  setWolf(wolf: boolean) {
    this.label.setColor(cssVar(wolf ? '--blood' : '--ink'));
    return this;
  }
}

/** 중심이 (x, 0)인 오각 별. 가로등 색으로 칠하고 잉크로 테두리를 둘러 노란 이름표 위에서도 보이게 한다. */
function createStar(scene: Phaser.Scene, x: number) {
  const { radius, innerRatio, outline } = MAYOR_STAR;
  const points = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? radius : radius * innerRatio;
    // 첫 꼭짓점이 위를 향하도록 -90도에서 시작한다.
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    return new Phaser.Math.Vector2(r * Math.cos(angle), r * Math.sin(angle));
  });

  const star = new Phaser.GameObjects.Graphics(scene, { x, y: 0 });
  star.fillStyle(cssColor('--lantern'));
  star.lineStyle(outline, cssColor('--ink'));
  star.fillPoints(points, true);
  star.strokePoints(points, true);
  return star;
}
