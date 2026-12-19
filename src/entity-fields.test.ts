import { describe, expect, it } from "vitest";
import { bindEntities, fromPickers, toPickers, type SchemaItem } from "./entity-fields";

const number = (name: string): SchemaItem => ({ name, selector: { number: {} } });
const color = (name: string): SchemaItem => ({ name, selector: { ui_color: {} } });

describe("bindEntities", () => {
  it("puts an entity picker beside each field that takes an entity", () => {
    const schema = bindEntities(
      [
        color("color"),
        { type: "grid", name: "", schema: [number("thickness"), number("other")] },
        { type: "expandable", name: "text", schema: [color("color")] },
      ],
      ["color", "thickness", "text.color"],
    );
    expect(schema[0]).toMatchObject({ type: "grid", schema: [{ name: "color" }, { name: "color_entity" }] });
    expect(schema[1].schema!.map((item) => item.name)).toEqual(["thickness", "thickness_entity", "other"]);
    expect(schema[1].schema![1].selector).toEqual({
      entity: { filter: { domain: ["input_number", "number", "sensor"] } },
    });
    expect(schema[2].schema![0].schema!.map((item) => item.name)).toEqual(["color", "color_entity"]);
  });
});

describe("toPickers and fromPickers", () => {
  it("move entity IDs to their pickers and back, nested ones too", () => {
    const paths = ["thickness", "text.color"];
    const data = toPickers({ thickness: "input_number.t", text: { color: "input_text.c" } }, paths);
    expect(data).toEqual({ thickness_entity: "input_number.t", text: { color_entity: "input_text.c" } });
    expect(fromPickers(data, paths)).toEqual({
      thickness: "input_number.t",
      text: { color: "input_text.c" },
    });
  });

  it("leave plain values in their fields", () => {
    expect(toPickers({ thickness: 4 }, ["thickness"])).toEqual({ thickness: 4 });
  });
});
