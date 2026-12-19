import { css } from "lit";

/**
 * The plain border's moving effects turn an angle, which CSS can animate only when it is registered.
 * @property does not work inside a shadow root, so this registers it once on the document.
 */
export function registerSpin(): void {
  try {
    CSS.registerProperty({
      name: "--border-card-spin",
      syntax: "<angle>",
      inherits: false,
      initialValue: "0deg",
    });
  } catch {
    // Already registered by another copy of the card.
  }
}

export const cardStyles = css`
  :host {
    display: block;
    height: 100%;
    --bc-radius: var(--ha-card-border-radius, 12px);
  }

  .container {
    position: relative;
    box-sizing: border-box;
    height: 100%;
    border-radius: var(--bc-radius);
    box-shadow: var(--ha-card-box-shadow, 0 2px 6px rgba(0, 0, 0, 0.2));
    overflow: hidden;
  }

  .container.effect-glow {
    box-shadow:
      var(--ha-card-box-shadow, 0 2px 6px rgba(0, 0, 0, 0.2)),
      0 0 20px var(--bc-color);
  }

  .container.effect-pulse {
    animation: bc-pulse 2s ease-in-out infinite;
  }

  @keyframes bc-pulse {
    0%,
    100% {
      box-shadow:
        var(--ha-card-box-shadow, 0 2px 6px rgba(0, 0, 0, 0.2)),
        0 0 4px var(--bc-color);
    }
    50% {
      box-shadow:
        var(--ha-card-box-shadow, 0 2px 6px rgba(0, 0, 0, 0.2)),
        0 0 24px var(--bc-color);
    }
  }

  .effect-breathe .frame {
    animation: bc-breathe 3s ease-in-out infinite;
  }

  @keyframes bc-breathe {
    50% {
      opacity: 0.25;
    }
  }

  .container.effect-flicker {
    animation: bc-flicker-glow 4s linear infinite;
  }

  .effect-flicker .frame {
    animation: bc-flicker 4s linear infinite;
  }

  @keyframes bc-flicker {
    0%,
    19%,
    21%,
    23%,
    25%,
    54%,
    56%,
    100% {
      opacity: 1;
    }
    20%,
    24%,
    55% {
      opacity: 0.3;
    }
  }

  @keyframes bc-flicker-glow {
    0%,
    19%,
    21%,
    23%,
    25%,
    54%,
    56%,
    100% {
      box-shadow:
        var(--ha-card-box-shadow, 0 2px 6px rgba(0, 0, 0, 0.2)),
        0 0 16px var(--bc-color);
    }
    20%,
    24%,
    55% {
      box-shadow: var(--ha-card-box-shadow, 0 2px 6px rgba(0, 0, 0, 0.2));
    }
  }

  /* Comet and chase run in the border color, so the solid border underneath is dimmed. */
  .effect-comet .frame,
  .effect-chase .frame {
    opacity: 0.3;
  }

  .effect-rainbow .frame {
    animation: bc-hue 6s linear infinite;
  }

  @keyframes bc-hue {
    to {
      filter: hue-rotate(360deg);
    }
  }

  .container.no-border {
    box-shadow: none;
  }

  /* A layer the shape of the border: the whole box, with the content area masked out. */
  .band {
    position: absolute;
    inset: 0;
    box-sizing: border-box;
    padding: var(--bc-thickness);
    border-radius: inherit;
    pointer-events: none;
    -webkit-mask:
      linear-gradient(#000 0 0) content-box,
      linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask:
      linear-gradient(#000 0 0) content-box exclude,
      linear-gradient(#000 0 0);
  }

  .frame {
    z-index: 2;
    background: var(--bc-color);
  }

  .comet {
    z-index: 2;
    background: conic-gradient(
      from var(--border-card-spin),
      transparent 0 200deg,
      color-mix(in srgb, var(--bc-color) 10%, transparent) 220deg,
      var(--bc-color) 350deg,
      #fff 357deg,
      transparent 360deg
    );
    animation: bc-spin 2.5s linear infinite;
  }

  .chase {
    z-index: 2;
    background: repeating-conic-gradient(
      from var(--border-card-spin),
      var(--bc-color) 0 6deg,
      transparent 6deg 12deg
    );
    animation: bc-spin 12s linear infinite;
  }

  .shine {
    z-index: 2;
    background: conic-gradient(
      from var(--border-card-spin),
      transparent 0 270deg,
      rgba(255, 255, 255, 0.8) 330deg,
      transparent 360deg
    );
    animation: bc-spin 3s linear infinite;
  }

  @keyframes bc-spin {
    to {
      --border-card-spin: 360deg;
    }
  }

  /*
   * The wrapped card keeps its full size, so its content sits exactly where it would without the border.
   * The border layers are drawn over its outer edge.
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

  /* The progress bar, drawn over the card (see @gizmogoody/progress-border). */
  .over {
    position: absolute;
    inset: 0;
    z-index: 2;
    border-radius: inherit;
    overflow: hidden;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .container,
    .band {
      animation: none !important;
    }
  }
`;
