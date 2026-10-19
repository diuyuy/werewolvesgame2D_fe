import { cn } from '@/lib/cn';

export type CloakColor =
  | 'white'
  | 'red'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'purple'
  | 'orange'
  | 'pink'
  | 'sky'
  | 'teal'
  | 'lime'
  | 'brown'
  | 'gray'
  | 'black';

/** fluid: 부모 너비를 꽉 채운다 (씬 위 배치 등 반응형 크기 조절용) */
type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'fluid';

interface PlayerAvatarProps {
  cloak: CloakColor;
  name?: string;
  dead?: boolean;
  mayor?: boolean;
  size?: AvatarSize;
  className?: string;
}

const sizeClasses: Record<AvatarSize, string> = {
  xs: 'size-9',
  sm: 'size-12',
  md: 'size-20',
  lg: 'size-28',
  fluid: 'aspect-square w-full',
};

/**
 * Phaser 스프라이트와 같은 방식으로 그린다:
 * 흰색 body 이미지에 망토 색을 곱하기(multiply)로 입히고, 외곽선·얼굴 detail 이미지를 위에 겹친다.
 */
export function PlayerAvatar({
  cloak,
  name,
  dead = false,
  mayor = false,
  size = 'md',
  className,
}: PlayerAvatarProps) {
  const pose = dead ? 'dead' : 'idle';
  const body = `/images/villager_${pose}_body.png`;
  const detail = `/images/villager_${pose}_detail.png`;
  const label = [name ?? '플레이어', mayor && '시장', dead && '사망']
    .filter(Boolean)
    .join(', ');

  return (
    <figure className={cn('flex flex-col items-center gap-1', className)}>
      <div
        role="img"
        aria-label={label}
        className={cn('relative', sizeClasses[size])}
      >
        <img src={body} alt="" className="absolute inset-0 size-full" />
        <div
          aria-hidden="true"
          className="absolute inset-0 mix-blend-multiply"
          style={{
            backgroundColor: `var(--cloak-${cloak})`,
            maskImage: `url(${body})`,
            maskSize: 'contain',
            maskRepeat: 'no-repeat',
            maskPosition: 'center',
          }}
        />
        <img src={detail} alt="" className="absolute inset-0 size-full" />
        {mayor && (
          <img
            src="/images/crown.png"
            alt=""
            className="absolute top-[-8%] left-1/2 w-[42%] translate-x-[-30%] rotate-12"
          />
        )}
      </div>
      {name && (
        <figcaption
          className={cn(
            'max-w-full truncate rounded-full border-2 border-line bg-surface px-2 font-display text-caption text-text',
            dead && 'line-through opacity-70',
          )}
        >
          {name}
        </figcaption>
      )}
    </figure>
  );
}
