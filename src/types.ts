import type {
  Effect,
  ProgressOptions,
  ProgressText,
  SourceOptions,
  Threshold,
} from "@gizmogoody/progress-border";

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
}

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  /** The state as Home Assistant shows it: translated, with its unit. */
  formatEntityState(stateObj: HassEntity): string;
  /** An attribute's value as Home Assistant shows it: translated, with its unit. */
  formatEntityAttributeValue(stateObj: HassEntity, attribute: string): string;
}

export interface LovelaceCardConfig {
  type: string;
  [key: string]: unknown;
}

export interface LovelaceGridOptions {
  columns?: number | "full";
  rows?: number | "auto";
  min_columns?: number;
  max_columns?: number;
  min_rows?: number;
  max_rows?: number;
}

/** A fixed number, or the entity ID of an input_number (or any entity with a numeric state). */
export type NumberValue = number | string;

/** A color (theme name, CSS color, or "r, g, b"), or the entity ID of an input_text (or any text entity). */
export type ColorValue = string;

export interface BorderOptions {
  color: ColorValue;
  thickness: NumberValue;
  /** The effects of the border, and of the progress bar while it shows: one, or a list. */
  effect?: Effect | Effect[];
  /** How fast the rhythm and the travel run, in % of their normal speed. */
  rhythm_speed?: NumberValue;
  travel_speed?: NumberValue;
}

/** The bar's options with numbers that may be entity IDs. */
type Bindable<T> = { [K in keyof T]?: T[K] extends number ? NumberValue : T[K] };

/**
 * The progress options as written by the user: the shared progress bar's options
 * (see @gizmogoody/progress-border) and where the value comes from. The bar's
 * effects are the border's.
 */
export type ProgressConfig = Bindable<
  Omit<ProgressOptions, "text" | "thresholds" | "effect" | "rhythm_speed" | "travel_speed">
> &
  SourceOptions & {
    text?: Partial<ProgressText>;
    thresholds?: Threshold[];
  };

/** The configuration as written by the user (every option is optional except the wrapped card). */
export interface BorderCardConfig extends LovelaceCardConfig {
  border?: Partial<BorderOptions>;
  progress?: ProgressConfig;
  card: LovelaceCardConfig;
}

/** A dashboard card element, as created by HA's card helpers. */
export interface LovelaceCard extends HTMLElement {
  hass?: HomeAssistant;
  preview?: boolean;
  layout?: string;
  getCardSize?(): number | Promise<number>;
  getGridOptions?(): LovelaceGridOptions;
}

export interface CardHelpers {
  createCardElement(config: LovelaceCardConfig): LovelaceCard;
}

declare global {
  interface Window {
    customCards?: Array<{
      type: string;
      name: string;
      description: string;
      preview?: boolean;
      documentationURL?: string;
    }>;
  }
}
