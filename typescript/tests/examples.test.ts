// Each example builds into a SolidCraft design, saves, reopens and rebuilds to the same body,
// with the volume worked out by hand; and the saved design's parameters still drive it
// (`solidcraft-cli eval --param`), which only works when the history is real.
import { afterAll, expect, setDefaultTimeout, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build, locateCli, reopen, type Module } from "../src/index.ts";

// Building an example, reopening it and rebuilding it once per parameter change takes seconds, more
// than bun's 5 s default. bun test does not read a timeout from bunfig.toml, so it is set here.
setDefaultTimeout(120_000);

const dir = mkdtempSync(join(tmpdir(), "solidcraft-ts-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const PI = Math.PI;

/** The material a fillet of radius r takes off a 90° edge (or adds in a 90° corner), per mm. */
const round = (r: number) => r * r * (1 - PI / 4);
/** A counterbored hole: the bore below the counterbore, and the counterbore. */
const cbore = (d: number, t: number, cd: number, depth: number) => PI * (d / 2) ** 2 * (t - depth) + PI * (cd / 2) ** 2 * depth;

interface Case {
  file: string;
  body: string;
  faces?: number;
  /** The volume at the given parameter values (the defaults when empty). */
  volume: (p: Record<string, number>) => number;
  changes: Record<string, number>[];
}

const cases: Case[] = [
  {
    // The wire's section lies in a plane through the axis and moves by a screw motion, whose
    // rise sweeps no volume: the wire is its section times the path of the section's centre
    // around the axis, pi d per turn.
    file: "spring.tsx",
    body: "spring",
    faces: 3,
    volume: ({ diameter = 20, wire = 2.5, turns = 6 }) => PI * (wire / 2) ** 2 * PI * diameter * turns,
    changes: [{ diameter: 30 }, { wire: 3.5 }, { pitch: 10 }, { turns: 9 }],
  },
  {
    // Each slot is a rectangle travel × bolt between two half circles of the bolt's diameter.
    file: "slide-plate.tsx",
    body: "slide",
    faces: 14,
    volume: ({ width = 80, depth = 40, thickness: t = 4, travel = 30, bolt = 5.5 }) => (width * depth - 2 * (travel * bolt + PI * (bolt / 2) ** 2)) * t,
    changes: [{ travel: 60 }, { bolt: 8 }, { depth: 60 }, { width: 120, thickness: 6 }],
  },
  {
    file: "nema17-mount.tsx",
    body: "mount",
    faces: 23,
    volume: ({ size = 60, thickness: t = 6, corner = 6 }) => size * size * t - 4 * round(corner) * t - PI * 11.25 ** 2 * t - 4 * cbore(3.4, t, 6.5, 3),
    changes: [{ size: 80 }, { thickness: 8 }, { corner: 10 }],
  },
  {
    file: "bracket.tsx",
    body: "bracket",
    faces: 21,
    volume: ({ width = 50, leg = 40, t = 5, bend = 4 }) => width * (2 * leg * t - t * t) + round(bend) * width - 4 * cbore(4.5, t, 8, 2.5),
    changes: [{ width: 80 }, { leg: 60 }, { bend: 6 }],
  },
  {
    // Pappus: the revolved profile, less the top fillet's ring (its section's centroid sits
    // (10 - 3π)/(3(4 - π)) r inside the corner) and the blind bore.
    file: "knob.tsx",
    body: "knob",
    faces: 8,
    volume: ({ diameter = 30, height = 14, skirt = 4, shaft = 6 }) => {
      const r = diameter / 2;
      const hub = r - 3;
      const f = 2;
      const ring = round(f) * 2 * PI * (hub - (f * (10 - 3 * PI)) / (3 * (4 - PI)));
      return PI * r * r * skirt + PI * hub * hub * (height - skirt) - ring - PI * (shaft / 2) ** 2 * (height - 3);
    },
    changes: [{ diameter: 40 }, { height: 20 }, { shaft: 8 }],
  },
  {
    file: "flange.tsx",
    body: "flange",
    faces: 13,
    volume: ({ od = 80, bolts = 6, bore = 20 }) => {
      const hubR = bore / 2 + 8;
      const c = 1.5;
      return PI * (od / 2) ** 2 * 8 + PI * hubR * hubR * 12 - (c * c / 2) * 2 * PI * (hubR - c / 3) - PI * (bore / 2) ** 2 * 20 - bolts * PI * 3.3 ** 2 * 8;
    },
    changes: [{ bolts: 8 }, { od: 100 }, { bore: 16 }],
  },
  {
    // A loft between rectangles whose sides change linearly: h/6 (A0 + 4 Amid + A1).
    file: "tray.tsx",
    body: "tray",
    faces: 11,
    volume: ({ length = 80, width = 50, depth = 20, wall = 2 }) => {
      const prism = (h: number, a: [number, number], b: [number, number]) => (h / 6) * (a[0] * a[1] + (a[0] + b[0]) * (a[1] + b[1]) + b[0] * b[1]);
      const outer = prism(depth, [length - 10, width - 10], [length, width]);
      const inner = prism(depth - wall, [length - 10 - 2 * wall, width - 10 - 2 * wall], [length - 2 * wall, width - 2 * wall]);
      return outer - inner;
    },
    changes: [{ wall: 3 }, { depth: 30 }, { length: 120 }],
  },
  {
    // An ellipse's area is pi a b: the plate, less the window and the hole.
    file: "oval-tag.tsx",
    body: "tag",
    faces: 5,
    volume: ({ length = 60, height = 36, border = 5, thickness: t = 3 }) =>
      (PI * (length / 2) * (height / 2) - PI * (length / 6 - border) * (height / 2 - border) - PI * 1.5 * 1.5) * t,
    changes: [{ length: 90 }, { height: 50 }, { border: 4 }, { thickness: 5 }],
  },
  {
    // Twice the half: its plate and boss, less the bore through both.
    file: "boss-plate.tsx",
    body: "plate",
    faces: 12,
    volume: ({ width = 80, depth = 30, thickness: t = 4, boss = 10, rise = 8, bore = 4 }) =>
      2 * ((width / 2) * depth * t + PI * (boss / 2) ** 2 * rise - PI * (bore / 2) ** 2 * (t + rise)),
    changes: [{ width: 120 }, { boss: 14 }, { rise: 15 }, { thickness: 6 }],
  },
  {
    // The box less the hollow: open at the top and the front, it runs to those faces.
    file: "shelf-bin.tsx",
    body: "bin",
    faces: 10,
    volume: ({ width = 80, depth = 60, height = 40, wall = 2 }) => width * depth * height - (width - 2 * wall) * (depth - wall) * (height - wall),
    changes: [{ width: 120 }, { depth: 40 }, { height: 60 }, { wall: 3 }],
  },
  {
    // The plate, less the bore along its width, with the pin and a frustum of height 8 (radii
    // (t - 2) / 2 and 1): pi h (r1^2 + r1 r2 + r2^2) / 3.
    file: "pin-plate.tsx",
    body: "plate",
    faces: 11,
    volume: ({ width = 60, depth = 30, thickness: t = 12, pin = 8, reach = 15, bore = 6 }) => {
      const r1 = (t - 2) / 2;
      return width * depth * t - PI * (bore / 2) ** 2 * width + PI * (pin / 2) ** 2 * reach + (PI * 8 * (r1 * r1 + r1 + 1)) / 3;
    },
    changes: [{ width: 90 }, { depth: 40 }, { thickness: 16 }, { reach: 25 }],
  },
  {
    // The block, less the bore through its depth, and the foot below it.
    file: "clamp.tsx",
    body: "clamp",
    faces: 11,
    volume: ({ width = 30, depth = 20, height = 25, bore = 8, foot = 4 }) =>
      width * depth * height - PI * (bore / 2) ** 2 * depth + width * (depth / 2) * foot,
    changes: [{ width: 50 }, { depth: 30 }, { bore: 12 }, { foot: 8 }],
  },
  {
    // Both ends are half circles; the tear drop is a half circle and a right triangle below it.
    file: "lever.tsx",
    body: "lever",
    faces: 10,
    volume: ({ length = 60, width = 16, thickness: t = 5, drop = 4 }) =>
      (length * width + PI * (width / 2) ** 2 - PI * (width / 4) ** 2 - (PI * drop * drop) / 2 - drop * drop) * t,
    changes: [{ length: 90 }, { width: 24 }, { drop: 5 }],
  },
  {
    // A swept ring's area times the centre line's length (Pappus holds round the bend too).
    file: "rail.tsx",
    body: "rail",
    faces: 8,
    volume: ({ reach = 50, rise = 40, bend = 15, diameter = 10, wall = 1.5 }) =>
      PI * ((diameter / 2) ** 2 - (diameter / 2 - wall) ** 2) * (reach + (PI * bend) / 2 + rise),
    changes: [{ reach: 80 }, { bend: 25 }, { wall: 2.5 }, { diameter: 14 }],
  },
  {
    // Square cells on a lattice of pitch cell + web centred on the plate: a cell is cut when it
    // lies wholly in the field and wholly outside the clear circle (clip "whole" leaves out any
    // the edges cross). Each cut takes cell² × t off the plate.
    file: "vent-plate.tsx",
    body: "plate",
    volume: ({ size = 60, t = 3, field = 40, cell = 6, web = 2, boss = 12 }) => {
      const pitch = cell + web;
      const n = Math.floor((field / 2 - cell / 2) / pitch);
      let cells = 0;
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++) {
          const gap = (c: number) => Math.max(0, Math.abs(c * pitch) - cell / 2);
          if (Math.hypot(gap(i), gap(j)) >= boss / 2) cells++;
        }
      return size * size * t - cells * cell * cell * t;
    },
    changes: [{ field: 56 }, { cell: 4 }, { boss: 20 }, { web: 3, t: 5 }],
  },
  {
    // Two cuts through the centre leave a quarter of the disc.
    file: "quarter-coaster.tsx",
    body: "quarter",
    faces: 5,
    volume: ({ diameter = 100, t = 4 }) => (PI * (diameter / 2) ** 2 * t) / 4,
    changes: [{ diameter: 150 }, { t: 6 }],
  },
];

const rel = (a: number, b: number) => Math.abs(a - b) / Math.max(1, Math.abs(b));

for (const c of cases) {
  test(`${c.file} builds a design that reopens, rebuilds and follows its parameters`, async () => {
    const cli = (await locateCli()).path;
    const mod = (await import(`../examples/${c.file}`)) as Module;
    const out = join(dir, c.file.replace(/\.tsx$/, ".sc"));
    const r = await build(mod, { out, cli });
    const body = r.bodies.find((b) => b.name === c.body);
    expect(body).toBeDefined();
    expect(r.bodies.length).toBe(1);
    expect(rel(body!.volume, c.volume({}))).toBeLessThan(1e-4);
    if (c.faces !== undefined) expect(body!.faces).toBe(c.faces);
    // every numeric parameter followed into an expression: nothing kept as a value
    expect(r.report.structural).toEqual([]);
    expect(r.report.fixed).toEqual([]);
    expect(r.report.nonlinear).toEqual([]);
    expect(r.reopened!.errors).toEqual([]);
    expect(r.reopened!.bodies.map((b) => b.name)).toEqual([c.body]);
    expect(rel(r.reopened!.bodies[0]!.volume, body!.volume)).toBeLessThan(1e-9);
    for (const change of c.changes) {
      const again = reopen(cli, out, Object.fromEntries(Object.entries(change).map(([k, v]) => [k, String(v)])));
      expect(again.errors).toEqual([]);
      expect({ change, rel: rel(again.bodies[0]!.volume, c.volume(change)) < 1e-4 }).toEqual({ change, rel: true });
    }
  });
}

test("pill-box.tsx builds a cup and a lid from one shell, each keeping its side of the cut", async () => {
  // Each piece is the outer cylinder's slice less the inner one's: the cup's hollow stops a wall
  // above the floor, the lid's a wall below the top; the lid has a 12 × 6 knob on top.
  const piece = (d: number, w: number, h: number) => PI * (d / 2) ** 2 * h - PI * (d / 2 - w) ** 2 * (h - w);
  const knob = PI * 6 * 6 * 6;
  const expected = ({ diameter = 50, height = 40, wall = 2, lid = 10 }: Record<string, number>) => ({
    cup: piece(diameter, wall, height - lid),
    lid: piece(diameter, wall, lid) + knob,
  });
  const cli = (await locateCli()).path;
  const mod = (await import("../examples/pill-box.tsx")) as Module;
  const out = join(dir, "pill-box.sc");
  const r = await build(mod, { out, cli });
  expect(r.bodies.map((b) => [b.name, b.faces])).toEqual([["cup", 5], ["lid", 7]]);
  expect(r.report.fixed).toEqual([]);
  expect(r.reopened!.errors).toEqual([]);
  const changes: Record<string, number>[] = [{}, { lid: 15 }, { height: 60 }, { diameter: 80, wall: 3 }];
  for (const change of changes) {
    const again = Object.keys(change).length ? reopen(cli, out, Object.fromEntries(Object.entries(change).map(([k, v]) => [k, String(v)]))) : r.reopened!;
    expect(again.errors).toEqual([]);
    const want = expected(change);
    const got = Object.fromEntries(again.bodies.map((b) => [b.name, b.volume]));
    expect({ change, cup: rel(got.cup!, want.cup) < 1e-4, lid: rel(got.lid!, want.lid) < 1e-4 }).toEqual({ change, cup: true, lid: true });
  }
}, 120_000);

test("pebble.tsx draws a spline whose outline scales with its size", async () => {
  // The outline's points are fractions of the size, so its area is a constant times size², and the
  // body is that area less the hole's, times the thickness.
  const cli = (await locateCli()).path;
  const mod = (await import("../examples/pebble.tsx")) as Module;
  const out = join(dir, "pebble.sc");
  const r = await build(mod, { out, cli });
  expect(r.bodies.map((b) => b.name)).toEqual(["pebble"]);
  expect(r.bodies[0]!.faces).toBe(4);
  expect(r.report.fixed).toEqual([]);
  expect(r.reopened!.errors).toEqual([]);
  expect(rel(r.reopened!.bodies[0]!.volume, r.bodies[0]!.volume)).toBeLessThan(1e-9);
  const shape = (volume: number, size: number, t: number) => (volume / t + PI * 2.5 * 2.5) / (size * size);
  const k = shape(r.bodies[0]!.volume, 80, 4);
  // the points make a convex pentagon of area 0.435 size²; the curve bulges past its sides but
  // stays within the 0.95 × 0.67 box around the points
  expect(k).toBeGreaterThan(0.435);
  expect(k).toBeLessThan(0.95 * 0.67);
  for (const [size, t] of [[120, 4], [60, 7]] as const) {
    const again = reopen(cli, out, { size: String(size), thickness: String(t) });
    expect(again.errors).toEqual([]);
    expect({ size, t, rel: rel(shape(again.bodies[0]!.volume, size, t), k) < 1e-4 }).toEqual({ size, t, rel: true });
  }
}, 120_000);

test("nameplate.tsx raises letters whose material goes with the relief and the square of the letter height", async () => {
  // The letters' outline has no simple area, but it is the same shape at any size: the material
  // above the plate is its area, which goes with the square of the capital height, times the relief.
  const cli = (await locateCli()).path;
  const mod = (await import("../examples/nameplate.tsx")) as Module;
  const out = join(dir, "nameplate.sc");
  const r = await build(mod, { out, cli });
  expect(r.bodies.map((b) => b.name)).toEqual(["plate"]);
  expect(r.report.fixed).toEqual([]);
  expect(r.reopened!.errors).toEqual([]);
  expect(rel(r.reopened!.bodies[0]!.volume, r.bodies[0]!.volume)).toBeLessThan(1e-9);
  const plate = (width: number) => width * 24 * 3 - 4 * round(4) * 3;
  const base = r.bodies[0]!.volume - plate(80);
  // the area of a 8 mm capital-height text of ten letters is well above zero and below the plate
  expect(base).toBeGreaterThan(0);
  expect(base).toBeLessThan(80 * 24);
  for (const [change, factor] of [
    [{ relief: "2.5" }, 2.5],
    [{ letter: "12", width: "120" }, (12 / 8) ** 2],
    [{ letter: "6", relief: "2" }, (6 / 8) ** 2 * 2],
  ] as const) {
    const again = reopen(cli, out, change);
    expect(again.errors).toEqual([]);
    const letters = again.bodies[0]!.volume - plate(Number("width" in change ? change.width : 80));
    expect({ change, rel: rel(letters, base * factor) < 1e-4 }).toEqual({ change, rel: true });
  }
}, 120_000);

test("bolt.tsx cuts a thread whose groove takes the same material from each millimetre", async () => {
  // The groove's section is the same all along a modelled thread, so the material it takes is
  // its threaded length times a constant k, at any length. k is above 0 and below the ring
  // between the shaft (d = 8) and the external thread's minor diameter, d3 = d - 1.226869 P (ISO 724, P = 1.25).
  const cli = (await locateCli()).path;
  const mod = (await import("../examples/bolt.tsx")) as Module;
  const out = join(dir, "bolt.sc");
  const r = await build(mod, { out, cli });
  expect(r.bodies.map((b) => b.name)).toEqual(["bolt"]);
  expect(r.bodies[0]!.faces).toBe(9);
  expect(r.report.fixed).toEqual([]);
  expect(r.reopened!.errors).toEqual([]);
  expect(rel(r.reopened!.bodies[0]!.volume, r.bodies[0]!.volume)).toBeLessThan(1e-9);
  const plain = (length: number) => PI * 4 * 4 * length + PI * 6.5 * 6.5 * 5;
  const ks: number[] = [];
  for (const [length, threaded] of [[30, 20], [30, 12], [40, 30]] as const) {
    const again = reopen(cli, out, { length: String(length), threaded: String(threaded) });
    expect(again.errors).toEqual([]);
    ks.push((plain(length) - again.bodies[0]!.volume) / threaded);
  }
  const d3 = 8 - 1.226869 * 1.25;
  for (const k of ks) {
    expect(k).toBeGreaterThan(0);
    expect(k).toBeLessThan(PI * (16 - (d3 / 2) ** 2));
    expect(rel(k, ks[0]!)).toBeLessThan(1e-4);
  }
}, 120_000);
