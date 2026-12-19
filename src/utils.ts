import {
  checkProgress,
  minimalProgress,
  progressOptions,
  toCssColor,
  type ProgressOptions,
  type ProgressText,
} from "@gizmogoody/progress-border";
import {
  BORDER_COLOR,
  DEFAULT_BORDER,
  DEFAULT_RANGE,
  PROGRESS_ITEMS,
  REMOVED_OPTIONS,
  SOURCE_KEYS,
} from "./const";
import type {
  BorderCardConfig,
  BorderOptions,
  ColorValue,
  HassEntity,
  HomeAssistant,
  NumberValue,
  ProgressConfig,
} from "./types";

const ENTITY_ID = /^[a-z0-9_]+\.[a-z0-9_]+$/;

/** The bar's options that are numbers, and those that are colors; each may be an entity ID. */
const NUMBER_OPTIONS = ["start", "end", "starts_at", "ends_at", "thickness"] as const;
const COLOR_OPTIONS = ["color", "track_color"] as const;

export function isEntityId(value: unknown): value is string {
  return typeof value === "string" && ENTITY_ID.test(value);
}

/** A value as text, read from the entity's state when the value is an entity ID. */
function valueText(value: unknown, hass: HomeAssistant | undefined): string | undefined {
  if (isEntityId(value)) return hass?.states[value]?.state;
  return value === undefined ? undefined : String(value);
}

/** A color value as CSS, read from the entity's state when the value is an entity ID; undefined when it is not a color. */
export function resolveColor(value: ColorValue | undefined, hass?: HomeAssistant): string | undefined {
  return toCssColor(valueText(value, hass));
}

/** A number value, read from the entity's state when the value is an entity ID; the fallback when it is not a number. */
export function resolveNumber(
  value: NumberValue | undefined,
  hass: HomeAssistant | undefined,
  fallback: number,
) {
  if (typeof value === "number") return value;
  const number = parseFloat(valueText(value, hass) ?? "");
  return Number.isFinite(number) ? number : fallback;
}

/** Throws an error that names the first wrong option. */
export function checkConfig(config: BorderCardConfig): void {
  if (!config) throw new Error("Invalid configuration");
  if (!config.card) throw new Error("card is required: the card that the border wraps, such as type: tile");
  const text = config.progress?.text as Record<string, unknown> | undefined;
  for (const [key, message] of REMOVED_OPTIONS) {
    if (text && typeof text === "object" && key in text) throw new Error(message);
  }
  checkProgress(
    config.progress,
    "progress",
    [BORDER_COLOR],
    true,
    PROGRESS_ITEMS.map(([item]) => item),
  );
}

/** The border with the defaults filled in. */
export const borderOf = (config: BorderCardConfig): BorderOptions => ({
  ...DEFAULT_BORDER,
  ...config.border,
});

/** The border's width now, in px. */
export const borderThickness = (border: BorderOptions, hass?: HomeAssistant): number =>
  Math.max(0, resolveNumber(border.thickness, hass, 0));

/**
 * Border Card's defaults for the bar: the border's color, effect and thickness, so a border
 * looks the same when it shows progress, and no text until it is turned on.
 */
export const barDefaults = (border: BorderOptions, hass?: HomeAssistant) => ({
  color: BORDER_COLOR,
  effect: border.effect ?? "none",
  thickness: borderThickness(border, hass),
  text: { enabled: false },
});

/**
 * The bar's options with every entity ID read: numbers as numbers (left out when the state is not
 * a number, so the default applies), and colors as the entity's state.
 */
export function readEntities(
  given: ProgressConfig | undefined,
  hass: HomeAssistant | undefined,
): ProgressConfig {
  const out: Record<string, unknown> = { ...given };
  for (const key of NUMBER_OPTIONS) {
    if (!isEntityId(out[key])) continue;
    const number = parseFloat(valueText(out[key], hass) ?? "");
    if (Number.isFinite(number)) out[key] = number;
    else delete out[key];
  }
  for (const key of COLOR_OPTIONS) {
    if (isEntityId(out[key])) out[key] = valueText(out[key], hass);
  }
  if (given?.text && isEntityId(given.text.color)) {
    out.text = { ...given.text, color: valueText(given.text.color, hass) };
  }
  if (Array.isArray(given?.thresholds)) {
    out.thresholds = given.thresholds.map((range) =>
      isEntityId(range?.color) ? { ...range, color: valueText(range.color, hass) ?? "" } : range,
    );
  }
  return out as ProgressConfig;
}

/** The bar's options now: entity IDs read, and Border Card's and the bar's defaults filled in. */
export function barOptions(config: BorderCardConfig, hass?: HomeAssistant): ProgressOptions {
  const given = readEntities(config.progress, hass) as Partial<Omit<ProgressOptions, "text">> & {
    text?: Partial<ProgressText>;
  };
  return progressOptions(given, barDefaults(borderOf(config), hass));
}

/** The progress (0 to 100) of a value between min and max; undefined when the value is not a number or the range is empty. */
export function computePercent(raw: unknown, min: number, max: number): number | undefined {
  const value = typeof raw === "number" ? raw : parseFloat(String(raw));
  const range = max - min;
  if (!Number.isFinite(value) || range === 0) return undefined;
  return Math.max(0, Math.min(100, ((value - min) / range) * 100));
}

/** The progress of the configured entity (its state, or its attribute) now; undefined while it is not known. */
export function progressPercent(
  progress: ProgressConfig | undefined,
  hass?: HomeAssistant,
): number | undefined {
  const stateObj = progress?.entity ? hass?.states[progress.entity] : undefined;
  if (!stateObj) return undefined;
  const raw = progress!.attribute ? stateObj.attributes[progress!.attribute] : stateObj.state;
  const min = resolveNumber(progress!.min_value, hass, DEFAULT_RANGE.min_value);
  const max = resolveNumber(progress!.max_value, hass, DEFAULT_RANGE.max_value);
  return computePercent(raw, min, max);
}

/** Border Card's text items for the bar, formatted as Home Assistant shows them; empty when there is nothing to show. */
export function progressItems(
  progress: ProgressConfig | undefined,
  hass?: HomeAssistant,
): Record<string, string> {
  const stateObj: HassEntity | undefined = progress?.entity ? hass?.states[progress.entity] : undefined;
  if (!hass || !stateObj) return { state: "", attribute: "" };
  const attribute = progress!.attribute;
  return {
    state: hass.formatEntityState(stateObj),
    attribute: attribute ? hass.formatEntityAttributeValue(stateObj, attribute) : "",
  };
}

/** Every entity the card reads, so it updates only when one of them changes. */
export function referencedEntities(config: BorderCardConfig): string[] {
  const border = borderOf(config);
  const progress = config.progress;
  const values: unknown[] = [border.color, border.thickness];
  if (progress?.enabled) {
    values.push(
      progress.entity,
      progress.min_value,
      progress.max_value,
      progress.text?.color,
      ...NUMBER_OPTIONS.map((key) => progress[key]),
      ...COLOR_OPTIONS.map((key) => progress[key]),
      ...(Array.isArray(progress.thresholds) ? progress.thresholds.map((range) => range?.color) : []),
    );
  }
  return [...new Set(values.filter(isEntityId))];
}

/** The progress options to save: without Border Card's own defaults, and without what the bar leaves out. */
export function minimalConfigProgress(
  progress: ProgressConfig,
  config: BorderCardConfig,
  hass?: HomeAssistant,
): ProgressConfig | undefined {
  const out: Record<string, unknown> = { ...progress };
  for (const key of SOURCE_KEYS) {
    const value = out[key];
    if (value === undefined || value === "" || value === DEFAULT_RANGE[key as keyof typeof DEFAULT_RANGE]) {
      delete out[key];
    }
  }
  return minimalProgress(out, barDefaults(borderOf(config), hass)) as ProgressConfig | undefined;
}
