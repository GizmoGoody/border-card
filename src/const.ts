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

/** The bar's color value that means the border's color, Border Card's default for the bar. */
export const BORDER_COLOR = "border";
