import { version } from "../package.json";
import type { BorderOptions } from "./types";

export const CARD_TYPE = "border-card";
export const EDITOR_TYPE = "border-card-editor";
export const CARD_VERSION: string = version;
export const DOCS_URL = "https://github.com/GizmoGoody/border-card";

export const DEFAULT_BORDER: BorderOptions = {
  color: "#03a9f4",
  thickness: 4,
};

/** The values shown as an empty bar and as a full bar, unless the config sets them. */
export const DEFAULT_RANGE = { min_value: 0, max_value: 100 };

/** Border Card's own progress options: where the value comes from. */
export const SOURCE_KEYS = ["entity", "attribute", "min_value", "max_value"];

/** The bar's color value that means the border's color, Border Card's default for the bar. */
export const BORDER_COLOR = "border";

/** Border Card's own text items for the bar, after the progress: name and label. */
export const PROGRESS_ITEMS: [string, string][] = [
  ["state", "State"],
  ["attribute", "Attribute"],
];

/** Options of version 1 that no longer exist, with what replaces each. */
export const REMOVED_OPTIONS: [string, string][] = [
  ["position", "progress.text.position is removed: the text now follows the tip of the bar"],
  ["template", "progress.text.template is replaced by progress.text.content, such as [value, state]"],
];
