import { beforeAll, describe, expect, it } from "vitest";
import type { BorderCardConfig, HassEntity, HomeAssistant } from "./types";
import { progressFormData } from "@gizmogoody/progress-border";
import {
  barDefaults,
  barOptions,
  barProgress,
  borderDraw,
  borderOf,
  checkConfig,
  minimalConfigProgress,
  progressFromEditor,
  referencedEntities,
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

describe("checkConfig", () => {
  it("requires the wrapped card", () => {
    expect(() => checkConfig({ type: "custom:border-card" } as BorderCardConfig)).toThrow(/card is required/);
  });

  it("allows one effect of each kind on the border", () => {
    expect(() => checkConfig(config({ border: { effect: ["breathe", "flicker"] } }))).toThrow(/use only one/);
  });

  it("treats the progress bar's own effects and speeds as unknown keys", () => {
    const progress = { enabled: true, entity: "sensor.p", track: "match" as const };
    const withExtra = config({
      border: { effect: "halo" },
      progress: { ...progress, effect: "sparkle", travel_speed: -5 } as never,
    });
    const without = config({ border: { effect: "halo" }, progress });
    expect(() => checkConfig(withExtra)).not.toThrow();
    expect(barOptions(withExtra)).toEqual(barOptions(without));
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

describe("barOptions", () => {
  it("takes the border's thickness, effects and speeds", () => {
    const options = barOptions(
      config({
        border: { thickness: 6, effect: ["halo", "comet"], travel_speed: 150 },
        progress: { enabled: true },
      }),
    );
    expect(options.thickness).toBe(6);
    expect(options.effect).toEqual(["halo", "comet"]);
    expect(options.travel_speed).toBe(150);
    expect(options.rhythm_speed).toBe(100);
    expect(options.color).toBe("border");
    expect(options.text.enabled).toBe(false);
  });

  it("reads the speeds from entities", () => {
    const h = hass({ "input_number.s": "200" });
    expect(barOptions(config({ border: { rhythm_speed: "input_number.s" } }), h).rhythm_speed).toBe(200);
  });
});

describe("borderDraw", () => {
  it("draws the plain border as a full bar with the border's effects", () => {
    const draw = borderDraw({ color: "red", thickness: 5, effect: "marquee" }, "red");
    expect(draw.percent).toBe(100);
    expect(draw.options).toMatchObject({
      enabled: true,
      path: "full",
      thickness: 5,
      effect: ["marquee"],
      track: "none",
    });
    expect(draw.options.text.enabled).toBe(false);
  });
});

describe("referencedEntities", () => {
  it("lists every entity the card reads", () => {
    const ids = referencedEntities(
      config({
        border: { color: "input_text.c", travel_speed: "input_number.s" },
        progress: {
          enabled: true,
          entity: "sensor.p",
          ends_at: "input_number.e",
          thresholds: [{ color: "input_text.t" }],
        },
      }),
    );
    expect(ids.sort()).toEqual([
      "input_number.e",
      "input_number.s",
      "input_text.c",
      "input_text.t",
      "sensor.p",
    ]);
  });
});

describe("minimalConfigProgress", () => {
  it("leaves out Border Card's defaults and the bar's defaults", () => {
    const c = config({ border: { effect: "halo" } });
    expect(
      minimalConfigProgress(
        {
          enabled: true,
          entity: "sensor.p",
          min_value: 0,
          max_value: 100,
          attribute: "",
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

describe("the editor's progress", () => {
  it("keeps the effects and speeds as it keeps any unknown key", () => {
    const given = {
      enabled: true,
      entity: "sensor.p",
      effect: "sparkle",
      shrvvsshsgssbssn: 1,
    } as unknown as Parameters<typeof minimalConfigProgress>[0];
    const c = config({ border: { effect: "halo" }, progress: given });
    // A change in the bar's fields: the form's data, with the track changed
    const form = progressFormData(barProgress(given) as never, {
      defaults: barDefaults(borderOf(c)),
      effects: false,
    });
    const changed = progressFromEditor({ ...form, track: "match" }, { entity: "sensor.p" }, given);
    expect(minimalConfigProgress(changed, c)).toEqual({
      enabled: true,
      entity: "sensor.p",
      track: "match",
      effect: "sparkle",
      shrvvsshsgssbssn: 1,
    });
  });
});
