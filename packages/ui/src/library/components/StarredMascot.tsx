import { MascotIcon } from '../../common/components/MascotIcon';

export function StarredMascot() {
  return (
    <div className="relative">
      <MascotIcon size={96} />
      <svg viewBox="0 0 24 24" className="absolute -top-2 -right-3 size-7" aria-hidden="true">
        <polygon
          points="12,1 15,8.5 23,9.3 17,14.8 18.8,22.5 12,18.3 5.2,22.5 7,14.8 1,9.3 9,8.5"
          fill="#FBBF24"
          stroke="#F59E0B"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
