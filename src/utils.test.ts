import { beforeAll, describe, expect, it } from "vitest";
import type { BorderCardConfig, HassEntity, HomeAssistant } from "./types";
import {
  barOptions,
  checkConfig,
  computePercent,
  isEntityId,
  minimalConfigProgress,
  progressItems,
  progressPercent,
  readEntities,
  referencedEntities,
  resolveColor,
  resolveNumber,
} from "./utils";

// Node has no CSS.supports; this stand-in accepts the color forms the tests use.
beforeAll(() => {
  globalThis.CSS = {
    supports: (_property: string, value: string) =>
      /^(#[0-9a-f]{3,8}|rgb\(|hsl\(|transparent$|red$)/i.test(value),
  } as unknown as typeof CSS;
});

const hass = (states: Record<string, string>, attributes: Record<string, unknown> = {}): HomeAssistant => ({
  states: Object.fromEntries(
    Object.entries(states).map(([id, state]) => [id, { entity_id: id, state, attributes }]),
  ),
  formatEntityState: (stateObj: HassEntity) => `${stateObj.state} formatted`,
  formatEntityAttributeValue: (stateObj: HassEntity, attribute: string) =>
    `${String(stateObj.attributes[attribute])} formatted`,
});

const card = { type: "tile", entity: "light.x" };
const config = (extra: Partial<BorderCardConfig> = {}): BorderCardConfig =>
  ({ type: "custom:border-card", card, ...extra }) as BorderCardConfig;

describe("isEntityId", () => {
  it("accepts entity IDs and rejects colors and numbers", () => {
    expect(isEntityId("input_number.border")).toBe(true);
    expect(isEntityId("red")).toBe(false);
    expect(isEntityId("#ff9800")).toBe(false);
    expect(isEntityId(4)).toBe(false);
  });
});

describe("resolveColor", () => {
  it("reads a color from an entity's state", () => {
    expect(resolveColor("input_text.c", hass({ "input_text.c": "#00ff00" }))).toBe("#00ff00");
    expect(resolveColor("input_text.c", hass({ "input_text.c": "primary" }))).toBe("var(--primary-color)");
  });

  it("returns undefined for a missing entity or a state that is not a color", () => {
    expect(resolveColor("input_text.missing", hass({}))).toBeUndefined();
    expect(resolveColor("input_text.c", hass({ "input_text.c": "unknown" }))).toBeUndefined();
  });
});

describe("resolveNumber", () => {
  it("uses fixed numbers, reads entities, and falls back", () => {
    expect(resolveNumber(4, undefined, 0)).toBe(4);
    expect(resolveNumber("input_number.t", hass({ "input_number.t": "5.0" }), 0)).toBe(5);
    expect(resolveNumber("input_number.t", hass({ "input_number.t": "unavailable" }), 4)).toBe(4);
  });
});

describe("computePercent", () => {
  it("scales the value into the range and clamps it", () => {
    expect(computePercent("65", 0, 130)).toBe(50);
    expect(computePercent(200, 0, 130)).toBe(100);
    expect(computePercent(-5, 0, 100)).toBe(0);
  });

  it("is unknown for values that are not numbers or an empty range", () => {
    expect(computePercent("unknown", 0, 100)).toBeUndefined();
    expect(computePercent(5, 10, 10)).toBeUndefined();
  });
});

describe("progressPercent", () => {
  it("reads the entity's state, or its attribute, within min and max from entities", () => {
    const h = hass({ "sensor.p": "61", "input_number.max": "122" }, { level: 25 });
    expect(progressPercent({ entity: "sensor.p", max_value: "input_number.max" }, h)).toBe(50);
    expect(progressPercent({ entity: "sensor.p", attribute: "level" }, h)).toBe(25);
  });

  it("is unknown without the entity", () => {
    expect(progressPercent({ entity: "sensor.missing" }, hass({}))).toBeUndefined();
    expect(progressPercent({}, hass({}))).toBeUndefined();
  });
});

describe("progressItems", () => {
  it("formats the state and the attribute as Home Assistant shows them", () => {
    const h = hass({ "sensor.p": "61" }, { level: 25 });
    expect(progressItems({ entity: "sensor.p", attribute: "level" }, h)).toEqual({
      state: "61 formatted",
      attribute: "25 formatted",
    });
  });

  it("leaves the attribute empty when none is set", () => {
    expect(progressItems({ entity: "sensor.p" }, hass({ "sensor.p": "61" })).attribute).toBe("");
  });
});

describe("checkConfig", () => {
  it("requires the wrapped card", () => {
    expect(() => checkConfig({ type: "custom:border-card" } as BorderCardConfig)).toThrow(/card is required/);
  });

  it("names the replacement of a removed option", () => {
    expect(() => checkConfig(config({ progress: { text: { template: "{value}%" } as never } }))).toThrow(
      "progress.text.template is replaced by progress.text.content, such as [value, state]",
    );
    expect(() => checkConfig(config({ progress: { text: { position: "center" } as never } }))).toThrow(
      /progress\.text\.position is removed/,
    );
  });

  it("accepts entity IDs in numbers and Border Card's text items", () => {
    expect(() =>
      checkConfig(
        config({
          progress: { thickness: "input_number.t", text: { content: ["value", "state", "attribute"] } },
        }),
      ),
    ).not.toThrow();
    expect(() => checkConfig(config({ progress: { text: { content: ["remaining"] } } }))).toThrow(
      /text\.content/,
    );
  });
});

describe("readEntities", () => {
  it("reads numbers and colors from entities, and leaves out numbers that are not known", () => {
    const h = hass({ "input_number.t": "8", "input_text.c": "red", "input_number.bad": "unknown" });
    const out = readEntities(
      {
        thickness: "input_number.t",
        starts_at: "input_number.bad",
        track_color: "input_text.c",
        text: { color: "input_text.c" },
        thresholds: [{ below: 50, color: "input_text.c" }, { color: "green" }],
      },
      h,
    );
    expect(out.thickness).toBe(8);
    expect("starts_at" in out).toBe(false);
    expect(out.track_color).toBe("red");
    expect(out.text?.color).toBe("red");
    expect(out.thresholds).toEqual([{ below: 50, color: "red" }, { color: "green" }]);
  });
});

describe("barOptions", () => {
  it("takes the border's thickness and effect unless the bar sets its own", () => {
    const options = barOptions(
      config({ border: { thickness: 6, effect: "glow" }, progress: { enabled: true } }),
    );
    expect(options.thickness).toBe(6);
    expect(options.effect).toBe("glow");
    expect(options.color).toBe("border");
    expect(options.text.enabled).toBe(false);
    expect(barOptions(config({ border: { effect: "glow" }, progress: { effect: "comet" } })).effect).toBe(
      "comet",
    );
  });
});

describe("referencedEntities", () => {
  it("lists every entity the card reads", () => {
    const ids = referencedEntities(
      config({
        border: { color: "input_text.c" },
        progress: {
          enabled: true,
          entity: "sensor.p",
          ends_at: "input_number.e",
          thresholds: [{ color: "input_text.t" }],
        },
      }),
    );
    expect(ids.sort()).toEqual(["input_number.e", "input_text.c", "input_text.t", "sensor.p"]);
  });
});

describe("minimalConfigProgress", () => {
  it("leaves out Border Card's defaults and the bar's defaults", () => {
    const c = config({ border: { effect: "glow" } });
    expect(
      minimalConfigProgress(
        {
          enabled: true,
          entity: "sensor.p",
          min_value: 0,
          max_value: 100,
          attribute: "",
          effect: "glow",
          path: "full",
        },
        c,
      ),
    ).toEqual({ enabled: true, entity: "sensor.p" });
  });

  it("keeps what differs, and leaves out options the path does not use", () => {
    expect(
      minimalConfigProgress(
        { path: "top", start: 10, max_value: 130, text: { content: ["value", "state"] } },
        config(),
      ),
    ).toEqual({ path: "top", max_value: 130, text: { content: ["value", "state"] } });
  });

  it("keeps the text only when it is turned on", () => {
    expect(minimalConfigProgress({ text: { enabled: false } }, config())).toBeUndefined();
    expect(minimalConfigProgress({ text: { enabled: true } }, config())).toEqual({ text: { enabled: true } });
  });

  it("is undefined when nothing is left", () => {
    expect(minimalConfigProgress({ enabled: false, color: "border" }, config())).toBeUndefined();
  });
});
