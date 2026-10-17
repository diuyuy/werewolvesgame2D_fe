import {
  GAME_EVENTS,
  REGISTRY_KEYS,
  RENDER_SCALE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '@/game/bridge';
import type { PlayerId } from '@/types/types';
import Phaser from 'phaser';
import { preloadVillageAssets, TEXTURES } from './assets';
import { NightOverlay } from './objects/NightOverlay';
import { SeatView } from './objects/SeatView';
import { readVillageState } from './state';

export class VillageScene extends Phaser.Scene {
  private nightOverlay!: NightOverlay;
  private seatLayer!: Phaser.GameObjects.Container;
  private seats = new Map<PlayerId, SeatView>();
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    .matches;

  constructor() {
    super('VillageScene');
  }

  preload() {
    preloadVillageAssets(this.load);
  }

  create() {
    // 캔버스는 RENDER_SCALE배 크기이므로 카메라를 그만큼 확대해 월드 전체를 맞춘다.
    this.cameras.main
      .setZoom(RENDER_SCALE)
      .centerOn(WORLD_WIDTH / 2, WORLD_HEIGHT / 2);

    this.add.image(0, 0, TEXTURES.background).setOrigin(0);
    // 좌석(캐릭터·이름표)은 밤에도 잘 보이도록 밤 연출 위에 그린다.
    this.nightOverlay = new NightOverlay(this);
    this.seatLayer = this.add.container();

    this.buildSeats();
    this.applyTimeOfDay(false);

    // 처음 set되는 키는 setdata, 이후 값 변경은 changedata로 들어온다.
    this.registry.events.on('setdata', this.handleRegistryChange, this);
    this.registry.events.on('changedata', this.handleRegistryChange, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.registry.events.off('setdata', this.handleRegistryChange, this);
      this.registry.events.off('changedata', this.handleRegistryChange, this);
    });
  }

  update(time: number) {
    if (this.reducedMotion) return;
    this.seats.forEach((seat) => seat.bob(time));
  }

  /** 좌석 구성이 바뀔 때만 다시 만들고, 투표·선택 상태는 기존 오브젝트를 갱신한다. */
  private handleRegistryChange(_parent: unknown, key: string) {
    if (key === REGISTRY_KEYS.players) {
      this.buildSeats();
    } else if (key === REGISTRY_KEYS.phase) {
      this.applyTimeOfDay(true);
      this.updateSeats();
    } else {
      this.updateSeats();
    }
  }

  /** 페이즈가 NIGHT면 밤 연출을 서서히 켜고, 아니면 끈다. */
  private applyTimeOfDay(animate: boolean) {
    const { phase } = readVillageState(this.registry);
    this.nightOverlay.setNight(
      phase === 'NIGHT',
      animate && !this.reducedMotion,
    );
  }

  private buildSeats() {
    const { players } = readVillageState(this.registry);

    this.seatLayer.removeAll(true);
    this.seats.clear();

    players.forEach((player) => {
      const seat = new SeatView(this, player, players.length, (playerId) => {
        this.game.events.emit(GAME_EVENTS.stumpClick, playerId);
      });
      this.seatLayer.add([seat.character, seat.stump]);
      this.seats.set(player.id, seat);
    });

    // 아래쪽(화면 앞쪽)에 있는 오브젝트가 위에 그려지도록 발 위치 기준 정렬
    this.seatLayer.sort('y');

    this.updateSeats();
  }

  /** 낮 투표가 없는 밤에는 득표 수를 숨긴다. */
  private updateSeats() {
    const { phase, voteTally, selectedTargetId, myVote } = readVillageState(
      this.registry,
    );

    this.seats.forEach((seat, playerId) => {
      seat.render({
        votes: voteTally ? (voteTally.byTarget[playerId] ?? 0) : null,
        showCount: phase !== 'NIGHT',
        selected: playerId === selectedTargetId,
        voted: playerId === myVote,
      });
    });
  }
}
