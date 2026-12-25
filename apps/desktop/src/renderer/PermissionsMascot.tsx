import { assetUrl } from '@mimik/core/env';

export function PermissionsMascot({ granted }: { granted: boolean[] }) {
  const done = granted.every(Boolean);
  return (
    <img
      src={assetUrl('/icon128.png')}
      alt=""
      aria-hidden="true"
      width={84}
      height={84}
      className={done ? '' : 'opacity-55 grayscale'}
    />
  );
}
