import { isEntityId } from "./utils";

export interface SchemaItem {
  name: string;
  type?: string;
  title?: string;
  label?: string;
  helper?: string;
  flatten?: boolean;
  selector?: Record<string, unknown>;
  context?: Record<string, string>;
  schema?: SchemaItem[];
}

type FormData = Record<string, unknown>;

/** Entities that can set a number option or a color option. */
const NUMBER_DOMAINS = ["input_number", "number", "sensor"];
const COLOR_DOMAINS = ["input_text", "text", "input_select", "sensor"];
const ENTITY_SUFFIX = "_entity";

/** The entity picker beside a value field; a chosen entity replaces the value. */
function picker(field: SchemaItem): SchemaItem {
  const domains = field.selector && "number" in field.selector ? NUMBER_DOMAINS : COLOR_DOMAINS;
  return {
    name: `${field.name}${ENTITY_SUFFIX}`,
    label: "",
    selector: { entity: { filter: { domain: domains } } },
  };
}

/**
 * The fields with an entity picker beside each field that takes an entity: a field on its own gets a
 * row with its picker, and a field in a row gets its picker right after it.
 */
export function bindEntities(schema: SchemaItem[], paths: string[], prefix = ""): SchemaItem[] {
  const bound = (item: SchemaItem) => paths.includes(`${prefix}${item.name}`);
  return schema.map((item) => {
    if (item.type === "expandable") {
      const inner = item.name && !item.flatten ? `${prefix}${item.name}.` : prefix;
      return { ...item, schema: bindEntities(item.schema ?? [], paths, inner) };
    }
    if (item.type === "grid") {
      return { ...item, schema: (item.schema ?? []).flatMap((c) => (bound(c) ? [c, picker(c)] : [c])) };
    }
    return bound(item) ? { type: "grid", name: "", schema: [item, picker(item)] } : item;
  });
}

/** The object that holds the last key of a path. */
function parentOf(data: FormData, path: string[]): FormData | undefined {
  let node: unknown = data;
  for (const key of path.slice(0, -1)) node = (node as FormData | undefined)?.[key];
  return typeof node === "object" && node !== null ? (node as FormData) : undefined;
}

/** Entity IDs move from their field to the field's entity picker. */
export function toPickers(data: FormData, paths: string[]): FormData {
  for (const path of paths.map((p) => p.split("."))) {
    const parent = parentOf(data, path);
    const key = path[path.length - 1];
    if (parent && isEntityId(parent[key])) {
      parent[`${key}${ENTITY_SUFFIX}`] = parent[key];
      delete parent[key];
    }
  }
  return data;
}

/** The inverse of toPickers: a chosen entity replaces its field's value. */
export function fromPickers(data: FormData, paths: string[]): FormData {
  for (const path of paths.map((p) => p.split("."))) {
    const parent = parentOf(data, path);
    if (!parent) continue;
    const key = path[path.length - 1];
    const entity = parent[`${key}${ENTITY_SUFFIX}`];
    delete parent[`${key}${ENTITY_SUFFIX}`];
    if (entity) parent[key] = entity;
  }
  return data;
}
