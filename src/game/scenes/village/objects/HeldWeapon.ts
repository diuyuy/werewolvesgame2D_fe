import Phaser from 'phaser';
import { WEAPON_TEXTURES } from '../assets';
import { AIM, SHOT_SCENE, WEAPONS, type Weapon } from '../config';
import { playTween, playTweenChain } from '../tween';

/**
 * 사격 페이즈에 캐릭터가 든 무기. 원점은 손이며 손을 축으로 돌려 겨눈다.
 * 왼쪽을 볼 때는 이미지 대신 컨테이너를 뒤집어, 회전 축(손)이 그대로 따라가게 한다.
 */
export class HeldWeapon extends Phaser.GameObjects.Container {
  readonly kind: Weapon;

  /** 손은 handColor(망토색)로 칠한다. */
  constructor(scene: Phaser.Scene, kind: Weapon, handColor: number) {
    super(scene, 0, 0);
    this.kind = kind;

    const { origin, scale } = WEAPONS[kind];
    const textures = WEAPON_TEXTURES[kind];
    const [hand, gun] = [textures.hand, textures.detail].map((key) =>
      new Phaser.GameObjects.Image(scene, 0, 0, key)
        .setOrigin(origin.x, origin.y)
        .setScale(scale),
    );
    hand.setTint(handColor);
    this.add([hand, gun]);
  }

  get facingLeft(): boolean {
    return this.scaleX < 0;
  }

  /** 바라보는 방향을 바꾸고 그 방향의 손 위치로 옮긴다. */
  face(left: boolean) {
    const direction = left ? -1 : 1;
    // 방향이 바뀌면 거울에 비친 각도에서 이어서 돌도록 회전도 뒤집는다.
    if (Math.sign(this.scaleX) !== direction) {
      this.rotation = -this.rotation;
    }
    this.setPosition(AIM.handOffset.x * direction, AIM.handOffset.y).setScale(
      direction,
      1,
    );
  }

  /** 총구를 손에서 offset만큼 떨어진 대상 쪽으로 돌린다. null이면 수평으로 든다. */
  turnTo(offset: { x: number; y: number } | null) {
    let rotation = 0;
    if (offset) {
      const direction = Math.sign(this.scaleX);
      // 바라보는 방향 기준의 앞쪽 거리와 아래쪽 거리로 각도를 구한다.
      const forward = offset.x * direction;
      const angle = Phaser.Math.Clamp(
        Math.atan2(offset.y, Math.max(forward, 1)),
        -AIM.maxAngle,
        AIM.maxAngle,
      );
      // 뒤집힌 컨테이너는 회전 방향도 거울처럼 바뀐다.
      rotation = angle * direction;
    }

    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      rotation,
      duration: AIM.turnMs,
      ease: 'Sine.easeOut',
    });
  }

  /** 반동으로 총구가 살짝 들리며 뒤로 밀렸다가 겨누던 자세로 돌아온다. 끝나면 resolve된다. */
  fire(): Promise<void> {
    // 뒤집힌 컨테이너는 회전 방향도 거울처럼 바뀐다.
    const direction = Math.sign(this.scaleX);
    const { rotation, x } = this;

    this.scene.tweens.killTweensOf(this);
    return playTweenChain(this.scene, {
      targets: this,
      tweens: [
        {
          rotation: rotation - SHOT_SCENE.recoilAngle * direction,
          x: x - SHOT_SCENE.recoilKickback * direction,
          duration: SHOT_SCENE.recoilMs,
          ease: 'Quad.easeOut',
        },
        {
          rotation,
          x,
          duration: SHOT_SCENE.recoilReturnMs,
          ease: 'Sine.easeInOut',
        },
      ],
    });
  }

  /** 투명한 상태에서 서서히 나타난다. 끝나면 resolve된다. */
  fadeIn(): Promise<void> {
    this.scene.tweens.killTweensOf(this);
    this.setAlpha(0);
    return playTween(this.scene, {
      targets: this,
      alpha: 1,
      duration: SHOT_SCENE.weaponFadeMs,
    });
  }

  /** 서서히 사라진다. 끝나면 resolve된다. */
  fadeOut(): Promise<void> {
    this.scene.tweens.killTweensOf(this);
    return playTween(this.scene, {
      targets: this,
      alpha: 0,
      duration: SHOT_SCENE.weaponFadeMs,
    });
  }

  override destroy(fromScene?: boolean) {
    this.scene?.tweens.killTweensOf(this);
    super.destroy(fromScene);
  }
}
