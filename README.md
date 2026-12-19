# Border Card

![A tile card wrapped in a green border that shows progress around the full border](https://raw.githubusercontent.com/GizmoGoody/border-card/main/images/border-card.png)

A Home Assistant card that wraps any other card in a colored border. The border can also show progress from an entity, drawn as an animated bar along the border with an optional text label.

The wrapped card keeps its own look, size, and behavior, and the border is drawn over its outer edge. Border Card creates it with Home Assistant's own card helpers, so built-in and custom cards both work.

The progress bar is the shared [progress-border](https://github.com/GizmoGoody/progress-border) package, so it has the same options, look, and editor fields as the progress edge of [Prusa Connect Card](https://github.com/GizmoGoody/prusa-connect-card).

## Installation

### HACS

1. In HACS, open the menu (⋮) and select **Custom repositories**.
2. Add `https://github.com/GizmoGoody/border-card` with the type **Dashboard**.
3. Search for **Border Card**, then download it.
4. Reload the browser.

### Manual

1. Download `border-card.js` from the [latest release](https://github.com/GizmoGoody/border-card/releases/latest).
2. Copy it to `config/www/border-card.js`.
3. Go to **Settings → Dashboards → ⋮ → Resources → Add resource**. Enter the URL `/local/border-card.js` and choose **JavaScript module**.
4. Reload the browser.

## Usage

Add the card from the dashboard editor by searching for **Border Card**. Every option is available in the visual editor.

```yaml
type: custom:border-card
border:
  color: light-blue
  thickness: 4
progress:
  enabled: true
  entity: sensor.washer_progress
  track: match
card:
  type: tile
  entity: sensor.washer_status
```

## Options

### Card and border

| Option             | Default   | Description                                                                                       |
| ------------------ | --------- | ------------------------------------------------------------------------------------------------- |
| `card`             | required  | The card to wrap. Any card configuration works.                                                   |
| `border.color`     | `#03a9f4` | A theme color name (for example `primary` or `red`) or any CSS color. The bar's color by default. |
| `border.thickness` | `4`       | Border width in pixels. `0` hides the border. The bar's thickness by default.                     |
| `border.effect`    | `none`    | A moving or glowing border. See [Effects](#effects). The bar's effect by default.                 |

The plain border shows while the progress bar does not: with `progress.enabled: false`, or while the bar's visibility conditions are not met.

### Progress

Where the value comes from:

| Option               | Default | Description                                     |
| -------------------- | ------- | ----------------------------------------------- |
| `progress.entity`    |         | The entity that provides the value.             |
| `progress.attribute` |         | Use this attribute instead of the entity state. |
| `progress.min_value` | `0`     | The value that shows an empty bar.              |
| `progress.max_value` | `100`   | The value that shows a full bar.                |

While the value is not known (no entity, or a state that is not a number), the bar breathes along its whole range.

The bar:

| Option                                   | Default                                                                      | Description                                                                                                                                                                                                                                                                     |
| ---------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `progress.enabled`                       | `false`                                                                      | Shows the border as a progress bar.                                                                                                                                                                                                                                             |
| `progress.path`                          | `full`                                                                       | `full` (the whole border), `top`, `right`, `bottom`, `left` (one side), or `custom` (between `start` and `end`).                                                                                                                                                                |
| `progress.start_at`                      | `top`                                                                        | With `path: full`: the side whose middle the bar starts from.                                                                                                                                                                                                                   |
| `progress.start`, `progress.end`         | `0`, `360`                                                                   | With `path: custom`: the angles, in degrees clockwise from the top's middle.                                                                                                                                                                                                    |
| `progress.starts_at`, `progress.ends_at` | `0`, `100`                                                                   | Along one side: where the bar starts and ends, in % of the side, the way it grows.                                                                                                                                                                                              |
| `progress.thickness`                     | `border.thickness`                                                           | 0 to 50 px.                                                                                                                                                                                                                                                                     |
| `progress.direction`                     | `clockwise`                                                                  | `clockwise` or `counterclockwise`.                                                                                                                                                                                                                                              |
| `progress.ends`                          | `straight`                                                                   | `straight`, `round`, or `spoke` (pointing at the card's center; with `full` and `custom`).                                                                                                                                                                                      |
| `progress.color`                         | `border`                                                                     | `border` (the border's color), `thresholds`, or any color.                                                                                                                                                                                                                      |
| `progress.thresholds`                    | `[{below: 20, color: error}, {below: 60, color: warning}, {color: success}]` | With `color: thresholds`: the color of the range the progress is in, lowest first.                                                                                                                                                                                              |
| `progress.track`                         | `none`                                                                       | The unfilled part: `none`, `match` (the bar's color, dimmed), or `custom` (`track_color`, dimmed).                                                                                                                                                                              |
| `progress.track_color`                   |                                                                              | The track color when `track` is `custom`.                                                                                                                                                                                                                                       |
| `progress.effect`                        | `border.effect`                                                              | See [Effects](#effects). On the bar, `shimmer`, `comet`, and `chase` run the way the bar grows.                                                                                                                                                                                 |
| `progress.text.enabled`                  | `false`                                                                      | The text over the card, just inside its edge by the bar: at the bar's start until it fits inside the filled part, then just short of the fill's tip.                                                                                                                            |
| `progress.text.style`                    | `outlined`                                                                   | `outlined`, `filled`, or `plain`.                                                                                                                                                                                                                                               |
| `progress.text.content`                  | `[value]`                                                                    | The items the text shows, in this order: `value` (the progress in %), `state` (the entity's state), and `attribute` (the value of `progress.attribute`). Along the top or bottom edge they sit in one row; along the left or right side they stack, lined up against that side. |
| `progress.text.color`                    | `bar`                                                                        | `bar` (the bar's color) or any color.                                                                                                                                                                                                                                           |
| `progress.visibility`                    | always                                                                       | Home Assistant's visibility conditions, as in a card's Visibility tab. While they are not met, the plain border shows.                                                                                                                                                          |

### Effects

- `glow`: a steady glow in the border color.
- `pulse`: the glow grows and fades.
- `breathe`: the border slowly fades in and out.
- `flicker`: a neon-sign flicker with glow.
- `shimmer`: a white light runs around the border.
- `comet`: a bright head with a fading tail runs around the border.
- `chase`: dashes march around the border, like a marquee.
- `rainbow`: the border cycles through colors. It has no effect on grey, white, or black borders.

Animations stop when the device is set to reduce motion.

### Values from entities

Any number option also takes an entity ID, such as an `input_number`: `border.thickness`, `progress.min_value`, `progress.max_value`, `progress.start`, `progress.end`, `progress.starts_at`, `progress.ends_at`, and `progress.thickness`. The card then uses that entity's state.

Any color option also takes an entity ID, such as an `input_text`: `border.color`, `progress.color`, `progress.track_color`, `progress.text.color`, and the colors in `progress.thresholds`. The entity's state can be a theme color name (`red`, `primary`), any CSS color (`transparent`, `#ff9800`, `rgb(255, 152, 0)`, `hsl(36, 100%, 50%)`), or three numbers (`255, 152, 0`). When the state is not a color, the card uses the default color.

```yaml
type: custom:border-card
border:
  color: input_text.border_color
  thickness: input_number.border_thickness
card:
  type: tile
  entity: light.kitchen
```

### Examples

A bar along the bottom edge whose color follows the progress, with the percentage and the entity's state:

```yaml
type: custom:border-card
progress:
  enabled: true
  entity: sensor.phone_battery_level
  path: bottom
  color: thresholds
  thresholds:
    - below: 15
      color: red
    - below: 50
      color: amber
    - color: green
  text:
    enabled: true
    content: [value, state]
card:
  type: tile
  entity: sensor.phone_battery_level
```

A bar that shows only while the washer runs, with the plain border at other times:

```yaml
type: custom:border-card
border:
  color: grey
progress:
  enabled: true
  entity: sensor.washer_progress
  track: match
  visibility:
    - condition: state
      entity: sensor.washer_status
      state: running
card:
  type: tile
  entity: sensor.washer_status
```

## Breaking changes in 2.0.0

- `progress.text.position` is removed. The text now follows the tip of the bar.
- `progress.text.template` is replaced by `progress.text.content`, a list of `value`, `state`, and `attribute`. The `{state}` and `{attribute_name}` placeholders are gone; `attribute` shows the attribute set in `progress.attribute`.
- The text is off by default (it was on). Set `progress.text.enabled: true` to show it.
- The text is `outlined` by default (it was plain text). Set `progress.text.style: plain` for the old look.
- The text is the bar's color by default (it was the theme's text color). Set `progress.text.color` to a color for the old look, such as `var(--primary-text-color)`.
- While the value is not known, the bar breathes along its whole range (it showed an empty bar).

The card shows an error that names the replacement when a config still uses a removed option.

## Development

```sh
npm install
npm run build      # writes dist/border-card.js
npm run watch      # rebuilds on every change
npm run lint
npm run typecheck
npm test           # runs the unit tests
```

`dist/` is not committed. CI builds the card on every push and pull request and keeps it as a workflow artifact. Publishing a GitHub release attaches `border-card.js` to it, and HACS installs that file.

## License

MIT
