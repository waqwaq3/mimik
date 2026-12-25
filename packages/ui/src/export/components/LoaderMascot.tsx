import { assetUrl } from '@mimik/core/env';

export function LoaderMascot({ filming, size = 128 }: { filming: boolean; size?: number }) {
  return (
    <img
      src={assetUrl('/icon128.png')}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={filming ? '' : 'opacity-70'}
    />
  );
}
