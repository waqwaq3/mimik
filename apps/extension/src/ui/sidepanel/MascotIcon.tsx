import { assetUrl } from '@mimik/core/env';

export function MascotIcon({ size = 44 }: { size?: number }) {
  return (
    <img
      src={assetUrl('/icon128.png')}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className="block shrink-0"
    />
  );
}
