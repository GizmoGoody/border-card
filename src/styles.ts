import { css } from "lit";

export const cardStyles = css`
  :host {
    display: block;
    height: 100%;
    --bc-radius: var(--ha-card-border-radius, 12px);
  }

  /* Not clipped, so the border's and the bar's glow can spread outside the card. */
  .container {
    position: relative;
    box-sizing: border-box;
    height: 100%;
    border-radius: var(--bc-radius);
    box-shadow: var(--ha-card-box-shadow, 0 2px 6px rgba(0, 0, 0, 0.2));
  }

  .container.no-border {
    box-shadow: none;
  }

  /*
   * The wrapped card keeps its full size, so its content sits exactly where it would without the border.
   * The border and the bar are drawn over its outer edge.
   */
  .inner {
    position: relative;
    z-index: 1;
    height: 100%;
    border-radius: var(--bc-radius);
    overflow: hidden;
    background: var(--ha-card-background, var(--card-background-color, white));
    /* Inherited by the wrapped card's ha-card. */
    --ha-card-border-radius: var(--bc-radius);
    --ha-card-box-shadow: none;
    --ha-card-border-width: 0;
  }

  .inner > * {
    display: block;
    height: 100%;
  }

  /* The border and the progress bar, drawn over the card (see @gizmogoody/progress-border). */
  .over {
    position: absolute;
    inset: 0;
    z-index: 2;
    border-radius: inherit;
    pointer-events: none;
  }
`;
