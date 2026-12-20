import {
  PROGRESS_DEFAULTS,
  SOURCE_ITEMS,
  SOURCE_KEYS,
  barEntities,
  checkProgress,
  checkSource,
  effectList,
  isEntityId,
  minimalProgress,
  minimalSource,
  progressFromForm,
  progressOptions,
  readEntities,
  resolveNumber,
  sourceEntities,
  type ProgressDraw,
  type ProgressGiven,
  type ProgressOptions,
} from "@gizmogoody/progress-border";
import { BORDER_COLOR, DEFAULT_BORDER } from "./const";
import type { BorderCardConfig, BorderOptions, HomeAssistant, ProgressConfig } from "./types";

/** The progress options without the effects and their speeds, which the bar takes from the border: like any unknown key, they are never checked or read. */
export function barProgress(progress: ProgressConfig | undefined): ProgressConfig | undefined {
  if (!progress || typeof progress !== "object") return progress;
  const out = { ...progress } as Record<string, unknown>;
  for (const key of BAR_EFFECT_KEYS) delete out[key];
  return out as ProgressConfig;
}

/** The progress options' effects and speeds as given, for the editor to save back as it saves any unknown key. */
export function barEffectKeys(progress: ProgressConfig | undefined): Record<string, unknown> {
  const given = (progress ?? {}) as Record<string, unknown>;
  return Object.fromEntries(BAR_EFFECT_KEYS.filter((key) => key in given).map((key) => [key, given[key]]));
}

/**
 * The progress options from the editor's form: the bar's fields (with any unknown key, which the
 * form keeps), the source's fields, and the effects and speeds as given.
 */
export function progressFromEditor(
  bar: Record<string, unknown>,
  source: Record<string, unknown>,
  given: ProgressConfig,
): ProgressConfig {
  return {
    ...(progressFromForm(bar, barProgress(given) as ProgressGiven) as ProgressConfig),
    ...source,
    ...barEffectKeys(given),
  };
}

/** The progress options the bar takes from the border instead. */
const BAR_EFFECT_KEYS = ["effect", "rhythm_speed", "travel_speed"] as const;

/** Throws an error that names the first wrong option. */
export function checkConfig(config: BorderCardConfig): void {
  if (!config) throw new Error("Invalid configuration");
  if (!config.card) throw new Error("card is required: the card that the border wraps, such as type: tile");
  const border = config.border ?? {};
  checkProgress(
    { effect: border.effect, rhythm_speed: border.rhythm_speed, travel_speed: border.travel_speed },
    "border",
    [],
    true,
  );
  checkProgress(
    barProgress(config.progress),
    "progress",
    [BORDER_COLOR],
    true,
    SOURCE_ITEMS.map(([item]) => item),
  );
  checkSource(config.progress, "progress");
}

/** The border with the defaults filled in. */
export const borderOf = (config: BorderCardConfig): BorderOptions => ({
  ...DEFAULT_BORDER,
  ...config.border,
});

/** The border's width now, in px. */
export const borderThickness = (border: BorderOptions, hass?: HomeAssistant): number =>
  Math.max(0, resolveNumber(border.thickness, hass, 0));

/** The border's effects and their speeds now, which the progress bar uses too. */
const borderEffects = (border: BorderOptions, hass?: HomeAssistant) => ({
  effect: effectList(border.effect),
  rhythm_speed: resolveNumber(border.rhythm_speed, hass, PROGRESS_DEFAULTS.rhythm_speed),
  travel_speed: resolveNumber(border.travel_speed, hass, PROGRESS_DEFAULTS.travel_speed),
});

/**
 * Border Card's defaults for the bar: the border's color, thickness and effects, so a border
 * looks the same when it shows progress.
 */
export const barDefaults = (border: BorderOptions, hass?: HomeAssistant): ProgressGiven => ({
  color: BORDER_COLOR,
  thickness: borderThickness(border, hass),
  ...borderEffects(border, hass),
});

/** The plain border, drawn as a full bar around the card in the border's color. */
export function borderDraw(border: BorderOptions, color: string, hass?: HomeAssistant): ProgressDraw {
  return {
    options: progressOptions({
      enabled: true,
      path: "full",
      thickness: borderThickness(border, hass),
      ...borderEffects(border, hass),
    }),
    percent: 100,
    color,
  };
}

/** The bar's options now: entity IDs read, Border Card's and the bar's defaults filled in, and the border's effects. */
export function barOptions(config: BorderCardConfig, hass?: HomeAssistant): ProgressOptions {
  const border = borderOf(config);
  const given = readEntities(barProgress(config.progress) as ProgressGiven | undefined, hass);
  return { ...progressOptions(given, barDefaults(border, hass)), ...borderEffects(border, hass) };
}

/** Every entity the card reads, so it updates only when one of them changes. */
export function referencedEntities(config: BorderCardConfig): string[] {
  const border = borderOf(config);
  const progress = barProgress(config.progress);
  const values: unknown[] = [border.color, border.thickness, border.rhythm_speed, border.travel_speed];
  if (progress?.enabled) {
    values.push(...barEntities(progress as ProgressGiven), ...sourceEntities(progress));
  }
  return [...new Set(values.filter(isEntityId))];
}

/** The progress options to save: without the source's and the bar's defaults, and without what the bar leaves out. */
export function minimalConfigProgress(
  progress: ProgressConfig,
  config: BorderCardConfig,
  hass?: HomeAssistant,
): ProgressConfig | undefined {
  // The effects and speeds are kept as given, as any unknown key is
  const source = minimalSource(barProgress(progress)!);
  const bar = { ...source } as Record<string, unknown>;
  for (const key of SOURCE_KEYS) delete bar[key];
  const kept = minimalProgress(bar as ProgressGiven, barDefaults(borderOf(config), hass)) ?? {};
  const own = Object.fromEntries(
    SOURCE_KEYS.filter((key) => source[key] !== undefined).map((key) => [key, source[key]]),
  );
  const out = { ...kept, ...own, ...barEffectKeys(progress) } as ProgressConfig;
  return Object.keys(out).length ? out : undefined;
}
