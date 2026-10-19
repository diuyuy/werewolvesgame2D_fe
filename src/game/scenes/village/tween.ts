import Phaser from 'phaser';

/** 트윈을 실행한다. 끝나면 resolve되며, config의 onComplete는 쓰지 않는다. */
export function playTween(
  scene: Phaser.Scene,
  config: Phaser.Types.Tweens.TweenBuilderConfig,
): Promise<void> {
  return new Promise((resolve) => {
    scene.tweens.add({ ...config, onComplete: () => resolve() });
  });
}

/** 트윈들을 차례로 실행한다. 모두 끝나면 resolve되며, config의 onComplete는 쓰지 않는다. */
export function playTweenChain(
  scene: Phaser.Scene,
  // 각 단계의 targets를 생략할 수 있도록 Phaser의 chain 시그니처를 그대로 따른다.
  config: Phaser.Types.Tweens.TweenChainBuilderConfig | object,
): Promise<void> {
  return new Promise((resolve) => {
    scene.tweens.chain({ ...config, onComplete: () => resolve() });
  });
}
