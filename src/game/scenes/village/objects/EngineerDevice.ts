import Phaser from 'phaser';
import { TEXTURES } from '../assets';
import { ENGINEER_DEVICE } from '../config';

/**
 * 엔지니어 감지 장비. 원점은 장비 아래 끝 가운데.
 * 대상이 지난밤 능력을 썼으면 렌즈에 파란 불빛이 깜빡이고, 쓰지 않았으면 꺼진 렌즈를 보여 준다.
 * 좌석을 다시 만들어도 연출이 이어지도록 SeatView가 새 좌석으로 옮겨 단다.
 */
export class EngineerDevice extends Phaser.GameObjects.Container {
  readonly usedAbility: boolean;
  /** 사라지는 중이면 true. 끝나면 스스로 제거된다. */
  removing = false;
  private lamp: Phaser.GameObjects.Image;
  private glow: Phaser.GameObjects.Image;
  private anchorY: number;
  private blink: boolean;

  /** blink가 false면(모션 줄이기) 켜진 램프를 깜빡이지 않고 켜 둔다. */
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    usedAbility: boolean,
    blink: boolean,
  ) {
    super(scene, x, y);
    this.usedAbility = usedAbility;
    this.anchorY = y;
    this.blink = blink;

    const { scale, origin, lens, glowScale } = ENGINEER_DEVICE;
    const [base, lamp] = [TEXTURES.deviceBase, TEXTURES.deviceLampOn].map(
      (key) =>
        new Phaser.GameObjects.Image(scene, 0, 0, key)
          .setOrigin(origin.x, origin.y)
          .setScale(scale),
    );
    // 불빛은 렌즈 중심을 축으로 키워야 렌즈에서 번져 나오므로 원점을 렌즈에 둔다.
    const { width, height } = base;
    this.glow = new Phaser.GameObjects.Image(
      scene,
      (lens.x - origin.x * width) * scale,
      (lens.y - origin.y * height) * scale,
      TEXTURES.deviceGlow,
    )
      .setOrigin(lens.x / width, lens.y / height)
      .setScale(scale * glowScale)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.lamp = lamp;
    this.add([base, this.lamp, this.glow]);
    this.setLamp(false);
  }

  /** 장비가 위에서 떨어지며 살짝 튀어 오른 뒤 자리를 잡고, 이어서 램프 상태를 적용한다. */
  drop(): Promise<void> {
    const { dropHeight, dropMs } = ENGINEER_DEVICE;
    this.setLamp(false);
    this.setAlpha(0).setY(this.anchorY - dropHeight);

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this,
        y: this.anchorY,
        alpha: { value: 1, duration: dropMs / 3 },
        duration: dropMs,
        ease: 'Bounce.easeOut',
        onComplete: () => {
          this.applyLamp();
          resolve();
        },
      });
    });
  }

  /** 연출 없이 자리를 잡고 램프 상태를 바로 적용한다. */
  place() {
    this.scene.tweens.killTweensOf(this);
    this.setAlpha(1).setY(this.anchorY);
    this.applyLamp();
  }

  /** 서서히 사라진 뒤 제거된다. */
  fadeOut() {
    if (this.removing) return;
    this.removing = true;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      duration: ENGINEER_DEVICE.fadeOutMs,
      onComplete: () => this.destroy(),
    });
  }

  /** 무한 반복하는 깜빡임까지 함께 멈춘다. */
  override destroy(fromScene?: boolean) {
    this.scene?.tweens.killTweensOf([this, this.lamp, this.glow]);
    super.destroy(fromScene);
  }

  /** 능력을 썼으면 램프를 켜고 깜빡이며, 아니면 꺼 둔다. */
  private applyLamp() {
    this.setLamp(this.usedAbility);
    if (!this.usedAbility || !this.blink) return;

    const { blinkMs, blinkMinAlpha, glowAlpha } = ENGINEER_DEVICE;
    // 어두운 상태에서 시작해 켜지도록 최저 밝기부터 올린다.
    this.lamp.setAlpha(blinkMinAlpha);
    this.glow.setAlpha(0);
    this.scene.tweens.add({
      targets: this.lamp,
      alpha: 1,
      duration: blinkMs,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
    this.scene.tweens.add({
      targets: this.glow,
      alpha: glowAlpha,
      duration: blinkMs,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }

  private setLamp(on: boolean) {
    this.scene.tweens.killTweensOf([this.lamp, this.glow]);
    this.lamp.setVisible(on).setAlpha(1);
    this.glow.setVisible(on).setAlpha(ENGINEER_DEVICE.glowAlpha);
  }
}
