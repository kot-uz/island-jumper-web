export const UI_FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export function boldFont(size: number): string {
  return `bold ${size}px ${UI_FONT_FAMILY}`;
}
