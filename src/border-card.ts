import { printBadge } from "@gizmogoody/card-badge";
import {
  barColor,
  ProgressBorder,
  progressStyles,
  toCssColor,
  type ProgressDraw,
} from "@gizmogoody/progress-border";
import { LitElement, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { classMap } from "lit/directives/class-map.js";
import { styleMap } from "lit/directives/style-map.js";
import "./border-card-editor";
import { CARD_TYPE, CARD_VERSION, DEFAULT_BORDER, DOCS_URL, EDITOR_TYPE } from "./const";
import { cardStyles, registerSpin } from "./styles";
import type {
  BorderCardConfig,
  CardHelpers,
  HomeAssistant,
  LovelaceCard,
  LovelaceGridOptions,
} from "./types";
import {
  barOptions,
  borderOf,
  borderThickness,
  checkConfig,
  progressItems,
  progressPercent,
  referencedEntities,
  resolveColor,
} from "./utils";

registerSpin();

/** Effects of the plain border drawn by an extra layer that moves around it. */
const MOVING_LAYERS: Record<string, string> = { shimmer: "shine", comet: "comet", chase: "chase" };

/** HA's card helpers, loaded once. They create the wrapped card the same way HA's conditional card does. */
let cardHelpers: CardHelpers | undefined;
const cardHelpersReady = window.loadCardHelpers?.().then((helpers) => (cardHelpers = helpers as CardHelpers));

export class BorderCard extends LitElement {
  static styles = [cardStyles, progressStyles];

  /** Set by HA when the card is shown in the editor preview. */
  @property({ type: Boolean }) preview = false;

  /** Set by HA to "grid" in sections views; passed on to the wrapped card. */
  @property({ attribute: false }) layout?: string;

  @state() private _config?: BorderCardConfig;

  private _hass?: HomeAssistant;

  /** The wrapped card, created by HA's card helpers (which also handle loading and errors). */
  private _card?: LovelaceCard;

  private _cardKey?: string;

  private _entities: string[] = [];

  /** The progress bar (the shared progress-border package), drawn over the card. */
  private _progress = new ProgressBorder(this, () => this.renderRoot.querySelector<HTMLElement>(".over"));

  static getConfigElement(): HTMLElement {
    return document.createElement(EDITOR_TYPE);
  }

  static getStubConfig(): Partial<BorderCardConfig> {
    return {
      card: { type: "markdown", content: "Your wrapped card content will appear here" },
    };
  }

  setConfig(config: BorderCardConfig): void {
    checkConfig(config);
    this._config = config;
    this._entities = referencedEntities(config);

    // Only hand the wrapped card a new config when it actually changed, so it is not rebuilt needlessly.
    const key = JSON.stringify(config.card);
    if (key !== this._cardKey) {
      this._cardKey = key;
      this._createCard();
    }
  }

  set hass(hass: HomeAssistant) {
    const previous = this._hass;
    this._hass = hass;
    if (this._card) this._card.hass = hass;
    // The bar's visibility conditions may follow any entity, so they get every update.
    // While the card is edited, the bar ignores them and shows, as Home Assistant shows a hidden card.
    this._progress.watch(this._config?.progress?.visibility, hass, this.preview);

    // HA replaces a state object only when it changes, so an identity check is enough.
    if (!previous || this._entities.some((id) => previous.states[id] !== hass.states[id])) {
      this.requestUpdate();
    }
  }

  get hass(): HomeAssistant | undefined {
    return this._hass;
  }

  getCardSize(): number | Promise<number> {
    return this._card?.getCardSize?.() ?? 1;
  }

  /** The wrapped card's sizing, so the Layout tab and sections treat this card like the card inside it. */
  getGridOptions(): LovelaceGridOptions {
    const own = this._card?.getGridOptions?.() ?? {};
    const configured = (this._config?.card.grid_options as LovelaceGridOptions | undefined) ?? {};
    return { ...own, ...configured };
  }

  protected updated(): void {
    if (this._card) {
      this._card.preview = this.preview;
      if (this.layout) this._card.layout = this.layout;
    }
  }

  private _createCard(): void {
    const config = this._config?.card;
    if (!config) return;
    if (!cardHelpers) {
      // Rare: the helpers are not loaded yet. Ask HA to rebuild this card once they are, so its size is read again.
      cardHelpersReady?.then(() => {
        this._createCard();
        this.dispatchEvent(new Event("ll-rebuild", { bubbles: true, composed: true }));
      });
      return;
    }
    const card = cardHelpers.createCardElement(config);
    // A custom card that loads later asks to be rebuilt; HA's own containers handle it the same way.
    card.addEventListener("ll-rebuild", (ev) => {
      ev.stopPropagation();
      this._createCard();
    });
    if (this._hass) card.hass = this._hass;
    card.preview = this.preview;
    if (this.layout) card.layout = this.layout;
    this._card = card;
    this.requestUpdate();
  }

  /** The bar for the entity's value now. */
  private _bar(color: string): ProgressDraw {
    const config = this._config!;
    const options = barOptions(config, this._hass);
    const percent = progressPercent(config.progress, this._hass);
    return {
      options,
      percent,
      color: barColor(options, percent, color),
      text: progressItems(config.progress, this._hass),
    };
  }

  protected render() {
    if (!this._config) return nothing;
    const border = borderOf(this._config);
    const thickness = borderThickness(border, this._hass);
    const color = resolveColor(border.color, this._hass) ?? toCssColor(DEFAULT_BORDER.color)!;
    const bar = this._config.progress?.enabled ? this._bar(color) : undefined;
    this._progress.watch(this._config.progress?.visibility, this._hass, this.preview);

    // The plain border shows while the bar does not: progress off, or its visibility conditions not met.
    const plain = !bar || !this._progress.visible;
    const effect = border.effect ?? "none";
    const visible = plain && thickness > 0;

    return html`
      <div
        class=${classMap({ container: true, "no-border": thickness === 0, [`effect-${effect}`]: visible })}
        style=${styleMap({ "--bc-color": color, "--bc-thickness": `${thickness}px` })}
      >
        ${visible ? html`<div class="band frame"></div>` : nothing}
        <div class="inner">${this._card}</div>
        <div class="over">${this._progress.render(bar)}</div>
        ${visible && effect in MOVING_LAYERS ? html`<div class="band ${MOVING_LAYERS[effect]}"></div>` : nothing}
      </div>
    `;
  }
}

if (!customElements.get(CARD_TYPE)) {
  customElements.define(CARD_TYPE, BorderCard);
  window.customCards = window.customCards ?? [];
  window.customCards.push({
    type: CARD_TYPE,
    name: "Border Card",
    description: "Wraps any card in a configurable border.",
    documentationURL: DOCS_URL,
  });
  printBadge({
    icon: "🔲",
    name: "Border Card",
    version: CARD_VERSION,
    description: "Wraps any card in a configurable border.",
    repo: "border-card",
  });
}
