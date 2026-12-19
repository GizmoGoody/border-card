import {
  EFFECT_LABELS,
  loadConditionsEditor,
  progressFormData,
  progressFromForm,
  progressSchema,
  type EditorCard,
} from "@gizmogoody/progress-border";
import { mdiCodeBraces, mdiListBoxOutline, mdiSwapHorizontal } from "@mdi/js";
import { LitElement, css, html, nothing } from "lit";
import { property, query, state } from "lit/decorators.js";
import {
  BORDER_COLOR,
  DEFAULT_BORDER,
  DEFAULT_RANGE,
  EDITOR_TYPE,
  PROGRESS_ITEMS,
  SOURCE_KEYS,
} from "./const";
import type { BorderCardConfig, HomeAssistant, LovelaceCardConfig, ProgressConfig } from "./types";
import { bindEntities, fromPickers, toPickers, type SchemaItem } from "./entity-fields";
import { barDefaults, borderOf, minimalConfigProgress } from "./utils";

type FormData = Record<string, unknown>;
/** The progress options as the bar's editor functions take them; numbers there may also be entity IDs. */
type BarGiven = Parameters<typeof progressSchema>[0];

interface CardElementEditor extends HTMLElement {
  toggleMode(): void;
}

/** Fields that take a value or an entity, by their path in each form's data. */
const BORDER_BINDABLE = ["color", "thickness"];
const PROGRESS_BINDABLE = [
  "min_value",
  "max_value",
  "thickness",
  "starts_at",
  "ends_at",
  "start",
  "end",
  "color",
  "track_color",
  "color_1",
  "color_2",
  "color_3",
  "text.color",
];

/** Help for a menu: what the menu is for, then what the option chosen does (as the progress bar's fields do). */
const choiceHelp = (lead: string, chosen: string | undefined, help: Record<string, string>): string =>
  [lead, chosen !== undefined ? help[chosen] : undefined].filter(Boolean).join(" ");

const BORDER_EFFECT_HELP: Record<string, string> = {
  none: "None: the border stays still.",
  glow: "Glow: the border glows in its color.",
  pulse: "Pulse: the border's glow grows and fades.",
  breathe: "Breathe: the border fades out and back in.",
  flicker: "Flicker: the border flickers now and then.",
  shimmer: "Shimmer: a shine runs around the border.",
  comet: "Comet: a bright head with a tail runs around the border.",
  chase: "Chase: dashes run around the border.",
  rainbow: "Rainbow: the border's color cycles through the rainbow.",
};

function borderSchema(effect: string): SchemaItem[] {
  return bindEntities(
    [
      {
        name: "color",
        label: "Border color",
        helper: "The border's color. The progress bar is this color too, unless the bar sets its own color.",
        selector: { ui_color: {} },
      },
      {
        name: "thickness",
        label: "Thickness",
        helper:
          "The border's width; 0 hides the border. The progress bar is this thick too, unless the bar sets its own thickness.",
        selector: { number: { min: 0, max: 50, step: 1, mode: "box", unit_of_measurement: "px" } },
      },
      {
        name: "effect",
        label: "Effect",
        helper: choiceHelp(
          "The border's effect, also the progress bar's unless the bar sets its own.",
          effect,
          BORDER_EFFECT_HELP,
        ),
        selector: {
          select: { mode: "dropdown", options: EFFECT_LABELS.map(([value, label]) => ({ value, label })) },
        },
      },
    ],
    BORDER_BINDABLE,
  );
}

/** Border Card's own progress fields, before the progress bar's: where the value comes from. */
const SOURCE_SCHEMA: SchemaItem[] = [
  {
    name: "entity",
    label: "Entity",
    helper: "The entity whose state, or the attribute below, sets the progress.",
    selector: { entity: {} },
  },
  {
    name: "attribute",
    label: "Attribute",
    helper: "The entity's attribute to use instead of its state. Leave the attribute empty to use the state.",
    selector: { attribute: {} },
    context: { filter_entity: "entity" },
  },
  {
    name: "min_value",
    label: "Minimum value",
    helper: "The value shown as an empty bar.",
    selector: { number: { step: "any", mode: "box" } },
  },
  {
    name: "max_value",
    label: "Maximum value",
    helper: "The value shown as a full bar.",
    selector: { number: { step: "any", mode: "box" } },
  },
];

/** What Border Card adds to the progress bar's fields: its defaults, the border color, and its text items. */
function editorCard(config: BorderCardConfig, hass?: HomeAssistant): EditorCard {
  return {
    defaults: barDefaults(borderOf(config), hass),
    color: {
      default_color: BORDER_COLOR,
      extra_options: [{ value: BORDER_COLOR, label: "Border color", icon: "mdi:border-all" }],
      help: { [BORDER_COLOR]: "Border color: the bar is the border's color." },
    },
    items: PROGRESS_ITEMS,
  };
}

/** Schemas are kept while they stay the same, so ha-form rebuilds only when the fields change. */
const schemas = new Map<string, SchemaItem[]>();
function memo(schema: SchemaItem[]): SchemaItem[] {
  const key = JSON.stringify(schema);
  if (!schemas.has(key)) schemas.set(key, schema);
  return schemas.get(key)!;
}

const progressOf = (config: BorderCardConfig): ProgressConfig =>
  config.progress && typeof config.progress === "object" ? config.progress : {};

/** The border form's data: the defaults shown (but the color: HA's color picker lists theme colors only). */
function borderFormData(config: BorderCardConfig): FormData {
  const border = { ...config.border };
  return toPickers(
    { ...border, thickness: border.thickness ?? DEFAULT_BORDER.thickness, effect: border.effect ?? "none" },
    BORDER_BINDABLE,
  );
}

/** The border options to save: the defaults left out. */
function borderFromForm(data: FormData): FormData | undefined {
  const border = fromPickers(structuredClone(data), BORDER_BINDABLE);
  for (const [key, value] of Object.entries(border)) {
    const fallback = key === "effect" ? "none" : DEFAULT_BORDER[key as keyof typeof DEFAULT_BORDER];
    if (value === undefined || value === "" || value === fallback) delete border[key];
  }
  return Object.keys(border).length ? border : undefined;
}

/**
 * HA's card picker and tab elements load with its own stack card editor.
 * Loading that editor, the way HA does when it is opened, makes them available here.
 */
async function loadHaEditorElements(): Promise<void> {
  if (customElements.get("hui-card-picker") && customElements.get("ha-tab-group")) return;
  const helpers = await window.loadCardHelpers?.();
  const stack = helpers?.createCardElement({ type: "vertical-stack", cards: [] });
  const stackClass = stack?.constructor as { getConfigElement?: () => Promise<unknown> } | undefined;
  await stackClass?.getConfigElement?.();
}

const label = (s: SchemaItem) => s.label ?? s.title ?? s.name;
const helper = (s: SchemaItem) => s.helper;

export class BorderCardEditor extends LitElement {
  @property({ attribute: false }) hass?: HomeAssistant;

  @property({ attribute: false }) lovelace?: unknown;

  @state() private _config?: BorderCardConfig;

  @state() private _guiMode = true;

  @state() private _guiModeAvailable = true;

  @state() private _picking = false;

  /** Home Assistant's conditions editor, for the bar's visibility, once it is loaded. */
  @state() private _conditionsReady = false;

  @query("hui-card-element-editor") private _cardEditor?: CardElementEditor;

  static styles = css`
    ha-expansion-panel {
      display: block;
      --expansion-panel-content-padding: 0;
      border-radius: var(--ha-border-radius-md, 8px);
      --ha-card-border-radius: var(--ha-border-radius-md, 8px);
    }
    ha-expansion-panel > [slot="header"] {
      margin: 0;
      font-size: inherit;
      font-weight: inherit;
    }
    .group {
      padding: 12px;
      display: grid;
      gap: 16px;
    }
    .visibility .heading {
      font-weight: 500;
    }
    .visibility .help {
      margin: 4px 0 12px;
      color: var(--secondary-text-color);
    }
    .card {
      margin-top: 24px;
    }
    .toolbar {
      display: flex;
      align-items: center;
    }
    ha-tab-group {
      flex: 1;
    }
    .options {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .editor {
      padding-top: 8px;
    }
  `;

  connectedCallback(): void {
    super.connectedCallback();
    loadHaEditorElements().then(() => this.requestUpdate());
    loadConditionsEditor().then(() => (this._conditionsReady = true));
  }

  setConfig(config: BorderCardConfig): void {
    this._config = config;
  }

  protected render() {
    if (!this.hass || !this._config) return nothing;
    const c = this._config;
    const border = borderFormData(c);
    const given = progressOf(c);
    const barGiven = given as BarGiven;
    const card = editorCard(c, this.hass);
    const progressFields = memo(
      bindEntities(
        [...SOURCE_SCHEMA, ...(progressSchema(barGiven, card) as unknown as SchemaItem[])],
        PROGRESS_BINDABLE,
      ),
    );
    const progressData = toPickers(
      {
        ...progressFormData(barGiven, card),
        entity: given.entity,
        attribute: given.attribute,
        min_value: given.min_value ?? DEFAULT_RANGE.min_value,
        max_value: given.max_value ?? DEFAULT_RANGE.max_value,
      },
      PROGRESS_BINDABLE,
    );
    const picking = this._picking || !c.card;

    return html`
      <ha-expansion-panel outlined expanded>
        <div slot="header" role="heading" aria-level="3">Border card</div>
        <div class="group">
          <ha-form
            id="border"
            .hass=${this.hass}
            .data=${border}
            .schema=${memo(borderSchema(String(border.effect)))}
            .computeLabel=${label}
            .computeHelper=${helper}
            @value-changed=${this._borderChanged}
          ></ha-form>
          <ha-expansion-panel id="progress-panel" outlined>
            <div slot="header" role="heading" aria-level="3">Progress</div>
            <div class="group">
              <ha-form
                id="progress"
                .hass=${this.hass}
                .data=${progressData}
                .schema=${progressFields}
                .computeLabel=${label}
                .computeHelper=${helper}
                @value-changed=${this._progressChanged}
              ></ha-form>
              <div class="visibility">
                <div class="heading">Visibility</div>
                <p class="help">
                  The progress bar shows when all conditions below are met. With no conditions, the bar always
                  shows. While the bar is hidden, the plain border shows. While the dashboard is edited, and
                  in the editor's preview, the bar always shows.
                </p>
                ${
                  this._conditionsReady
                    ? html`<ha-card-conditions-editor
                        id="visibility"
                        .hass=${this.hass}
                        .conditions=${given.visibility ?? []}
                        @value-changed=${this._visibilityChanged}
                      ></ha-card-conditions-editor>`
                    : nothing
                }
              </div>
            </div>
          </ha-expansion-panel>
        </div>
      </ha-expansion-panel>
      <div class="card">
        <div class="toolbar">
          <ha-tab-group>
            <ha-tab-group-tab slot="nav" active>Card</ha-tab-group-tab>
          </ha-tab-group>
        </div>
        <div class="editor">
          <div class="options">
            <ha-icon-button
              .path=${this._guiMode ? mdiCodeBraces : mdiListBoxOutline}
              .label=${this._guiMode ? "Show code editor" : "Show visual editor"}
              .disabled=${picking || !this._guiModeAvailable}
              @click=${this._toggleMode}
            ></ha-icon-button>
            <ha-icon-button
              .path=${mdiSwapHorizontal}
              .label=${"Change card type"}
              .disabled=${!c.card}
              @click=${this._togglePicker}
            ></ha-icon-button>
          </div>
          ${
            picking
              ? html`<hui-card-picker
                  .hass=${this.hass}
                  .lovelace=${this.lovelace}
                  @config-changed=${this._cardPicked}
                ></hui-card-picker>`
              : html`<hui-card-element-editor
                  .hass=${this.hass}
                  .lovelace=${this.lovelace}
                  .value=${c.card}
                  @config-changed=${this._cardChanged}
                  @GUImode-changed=${this._guiModeChanged}
                ></hui-card-element-editor>`
          }
        </div>
      </div>
    `;
  }

  private _borderChanged(ev: CustomEvent<{ value: FormData }>): void {
    ev.stopPropagation();
    const config = { ...this._config! };
    const border = borderFromForm(ev.detail.value);
    if (border) config.border = border;
    else delete config.border;
    this._fireConfig(config);
  }

  private _progressChanged(ev: CustomEvent<{ value: FormData }>): void {
    ev.stopPropagation();
    const data = fromPickers(structuredClone(ev.detail.value), PROGRESS_BINDABLE);
    const source = Object.fromEntries(SOURCE_KEYS.map((key) => [key, data[key]]));
    for (const key of SOURCE_KEYS) delete data[key];
    const given = progressOf(this._config!);
    this._setProgress({ ...(progressFromForm(data, given as BarGiven) as ProgressConfig), ...source });
  }

  private _visibilityChanged(ev: CustomEvent<{ value: unknown[] }>): void {
    ev.stopPropagation();
    this._setProgress({ ...progressOf(this._config!), visibility: ev.detail.value });
  }

  private _setProgress(progress: ProgressConfig): void {
    const config = { ...this._config! };
    const minimal = minimalConfigProgress(progress, config, this.hass);
    if (minimal) config.progress = minimal;
    else delete config.progress;
    this._fireConfig(config);
  }

  private _cardChanged(ev: CustomEvent<{ config: LovelaceCardConfig; guiModeAvailable?: boolean }>): void {
    ev.stopPropagation();
    this._guiModeAvailable = ev.detail.guiModeAvailable ?? true;
    this._fireConfig({ ...this._config!, card: ev.detail.config });
  }

  private _cardPicked(ev: CustomEvent<{ config: LovelaceCardConfig }>): void {
    ev.stopPropagation();
    this._picking = false;
    this._guiMode = true;
    this._fireConfig({ ...this._config!, card: ev.detail.config });
  }

  private _guiModeChanged(ev: CustomEvent<{ guiMode: boolean; guiModeAvailable: boolean }>): void {
    ev.stopPropagation();
    this._guiMode = ev.detail.guiMode;
    this._guiModeAvailable = ev.detail.guiModeAvailable;
  }

  private _toggleMode(): void {
    this._cardEditor?.toggleMode();
  }

  private _togglePicker(): void {
    this._picking = !this._picking;
  }

  private _fireConfig(config: BorderCardConfig): void {
    this._config = config;
    this.dispatchEvent(
      new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }),
    );
  }
}

if (!customElements.get(EDITOR_TYPE)) {
  customElements.define(EDITOR_TYPE, BorderCardEditor);
}
