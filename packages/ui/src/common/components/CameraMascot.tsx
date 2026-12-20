import { assetUrl } from '@mimik/core/env';

interface CameraMascotProps {
  size?: number;
  flash?: 'loop' | 'off' | 'shutter';
}

export function CameraMascot({ size = 64 }: CameraMascotProps) {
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
