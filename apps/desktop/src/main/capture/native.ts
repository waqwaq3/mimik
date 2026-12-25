import type { ActiveWindow, ElementRect, HookEvent, UiElement } from '@mimik/capture-native';

export type Addon = {
  elementAtPoint(x: number, y: number): Promise<UiElement | null>;
  focusedElement(): Promise<UiElement | null>;
  activeWindow(): ActiveWindow | null;
  windowAt(x: number, y: number): ActiveWindow | null;
  keyLabel(keycode: number): string | null;
  openMenus(): ElementRect[];
  resolveKey(keycode: number, shift: boolean, ctrl: boolean, alt: boolean): string | null;
  clearDeadKey(): void;
  releaseWebContent(): void;
  turnOnAccessibility(marker: string): Promise<void>;
  restoreAccessibility(marker: string): void;
  settleAccessibility(): void;
  wakeApps(): void;
  isSupported(): boolean;
  startInputHook(callback: (event: HookEvent) => void): void;
  floatAboveShell(window: number): void;
  focusWindow(window: number): void;
};

let addon: Addon | null | undefined;
let loadError: string | null = null;

export function nativeLoadError(): string | null {
  return loadError;
}

export function nativeNow(): Addon | null {
  return addon ?? null;
}

export async function loadNative(): Promise<Addon | null> {
  if (addon === undefined) {
    try {
      addon = (await import('@mimik/capture-native')) as unknown as Addon;
    } catch (error) {
      loadError = error instanceof Error ? error.message : String(error);
      process.stderr.write(
        `手順書作成支援アプリ: アクセシビリティ用ネイティブモジュールを読み込めませんでした。ボタン名やセル番地の自動取得と、ウィンドウ単位のキャプチャは無効になります。開発実行（pnpm dev:desktop）では packages/capture-native/ に capture-native.win32-x64-msvc.node（Windowsの場合）を配置するか、インストーラー版を利用してください。pnpm install ではこのモジュールはビルドされません。 (${loadError})\n`,
      );
      addon = null;
    }
  }
  return addon;
}
