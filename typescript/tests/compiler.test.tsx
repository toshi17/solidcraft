// The parts of the compiler that need no SolidCraft: following parameters through the tree,
// reading edges and faces for selectors, and the commands each element becomes (sent to a
// session that only records them).
import { expect, test } from "bun:test";
import { Compiler, defineParams, type Element, edges, faces, Lin, link, render, resolveEdges, resolveFaces, type ModelEdge, type ModelFace } from "../src/index.ts";
import { shape } from "../src/select.ts";

test("numbers that move with a parameter become its expression; others are reported", () => {
  const params = defineParams({
    w: { type: "number", default: 40, unit: "mm" },
    n: { type: "int", default: 4 },
    rounded: { type: "boolean", default: true },
  });
  const mod = {
    params,
    default: ({ w, n, rounded }: { w: number; n: number; rounded: boolean }) => (
      <part name="p">
        <box size={[w, w / 2 + 3, 60 / w]} />
        <linearPattern count={n} dx={w - 2 * 5}>
          <hole at={[0, 0, 0]} d={rounded ? 3 : 4} />
        </linearPattern>
      </part>
    ),
  };
  const l = link(mod);
  const box = l.nodes[0]!.children[0]!;
  const size = box.props.size as { v: number; k: Record<string, number> }[];
  expect(size[0]!.k).toEqual({ w: 1 });
  expect(size[1]!.k).toEqual({ w: 0.5 });
  expect(size[1]!.v).toBe(23);
  expect(l.nonlinear.some((s) => s.includes("size[2]"))).toBe(true);
  expect(l.structural).toEqual(["rounded"]);
  const pat = l.nodes[0]!.children[1]!;
  expect((pat.props.count as { k: Record<string, number> }).k).toEqual({ n: 1 });
  expect((pat.props.dx as { k: Record<string, number> }).k).toEqual({ w: 1 });
});

test("a parameter that adds elements keeps its value and is listed", () => {
  const params = defineParams({ n: { type: "int", default: 2 } });
  const mod = {
    params,
    default: ({ n }: { n: number }) => (
      <part>
        {Array.from({ length: n }, (_, i) => (
          <box size={[1, 1, 1]} x={i * 2} />
        ))}
      </part>
    ),
  };
  expect(link(mod).structural).toEqual(["n"]);
});

const e = (index: number, start: number[] | null, end: number[] | null, mid: number[], length: number): ModelEdge => ({
  index,
  name: null,
  start: start as never,
  end: end as never,
  mid: mid as never,
  length,
});

test("edges are told apart by their ends, midpoint and length", () => {
  expect(shape(e(0, [0, 0, 0], [0, 0, 5], [0, 0, 2.5], 5), 1e-6)).toEqual({ kind: "line", dir: [0, 0, 1] });
  const full = shape(e(1, [10, 0, 0], [10, 0, 0], [-10, 0, 0], 2 * Math.PI * 10), 1e-6);
  expect(full.kind).toBe("arc");
  expect((full as { radius: number }).radius).toBeCloseTo(10, 9);
  const s = Math.SQRT1_2 * 5;
  const quarter = shape(e(2, [5, 0, 0], [0, 5, 0], [s, s, 0], (Math.PI / 2) * 5), 1e-6);
  expect((quarter as { radius: number }).radius).toBeCloseTo(5, 9);
  const threeQuarter = shape(e(3, [5, 0, 0], [0, -5, 0], [-s, s, 0], 1.5 * Math.PI * 5), 1e-6);
  expect((threeQuarter as { radius: number }).radius).toBeCloseTo(5, 9);
});

test("selectors pick a box's edges as the names say", () => {
  // a 10 x 10 x 4 box from the origin: four edges on top, four on the bottom, four upright
  const box: ModelEdge[] = [];
  const c = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ];
  let i = 0;
  for (const z of [0, 4])
    for (let k = 0; k < 4; k++) {
      const a = c[k]!;
      const b = c[(k + 1) % 4]!;
      box.push(e(i++, [a[0]!, a[1]!, z], [b[0]!, b[1]!, z], [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2, z], 10));
    }
  for (const a of c) box.push(e(i++, [a[0]!, a[1]!, 0], [a[0]!, a[1]!, 4], [a[0]!, a[1]!, 2], 4));
  expect(resolveEdges(edges.vertical(), box).length).toBe(4);
  expect(resolveEdges(edges.top(), box).map((x) => x.index)).toEqual([4, 5, 6, 7]);
  expect(resolveEdges(edges.bottom().and(edges.parallel("x")), box).length).toBe(2);
  expect(resolveEdges(edges.vertical().not(), box).length).toBe(8);
  expect(resolveEdges(edges.within([9, -1, -1], [11, 11, 5]), box).length).toBe(4); // the x = 10 side: two flat, two upright
  expect(resolveEdges(edges.circles(), box).length).toBe(0);
  expect(resolveEdges(undefined, box).length).toBe(12);
});

test("a mirror joins its body's copy across a plane through its own position", async () => {
  const log: { command: string; params: any }[] = [];
  const compiler = new Compiler({ run: async (command: string, params: any) => (log.push({ command, params }), {}) } as never, { w: { type: "number", default: 20, unit: "mm" } });
  compiler.paramValues = { w: 20 };
  const [node] = render(
    <mirror plane="XZ" y={new Lin(10, { w: 0.5 }) as never}>
      <box size={[4, 4, 4]} />
    </mirror>,
  );
  await compiler.solid(node!, { off: [Lin.of(0), Lin.of(0), Lin.of(1)] });
  const box = log.find((c) => c.command === "solid.box")!.params;
  expect(box.center).toEqual([2, 2, 3]); // the half is not moved by the mirror's position
  const m = log.find((c) => c.command === "solid.mirror")!.params;
  expect(m).toMatchObject({ bodies: [box.body_name], plane: { origin: [0, "w / 2", 1], normal: [0, 1, 0] }, combine: true });
  const [bad] = render(
    <mirror plane={"AB" as never}>
      <box size={1} />
    </mirror>,
  );
  await expect(compiler.solid(bad!, { off: [Lin.of(0), Lin.of(0), Lin.of(0)] })).rejects.toThrow("plane is XY, XZ or YZ");
});

/** The faces of a 10 x 10 x 4 box from the origin, with a bore of radius 2 along Z through it. */
function boxFaces(): ModelFace[] {
  const plane = (index: number, n: [number, number, number], c: [number, number, number]): ModelFace => ({ index, name: null, surface_type: "plane", point: c, centroid: c, plane_normal: n, area: 1 });
  return [
    plane(0, [0, 0, 1], [5, 5, 4]),
    plane(1, [0, 0, -1], [5, 5, 0]),
    plane(2, [1, 0, 0], [10, 5, 2]),
    plane(3, [-1, 0, 0], [0, 5, 2]),
    plane(4, [0, 1, 0], [5, 10, 2]),
    plane(5, [0, -1, 0], [5, 0, 2]),
    { index: 6, name: null, surface_type: "cylinder", point: [7, 5, 2], centroid: [5, 5, 2], plane_normal: null, area: 1 },
  ];
}

test("face selectors pick a box's faces as the names say", () => {
  const f = boxFaces();
  const ids = (s: Parameters<typeof resolveFaces>[0]) => resolveFaces(s, f).map((x) => x.index);
  expect(ids(faces.top())).toEqual([0]);
  expect(ids(faces.bottom())).toEqual([1]);
  expect(ids(faces.max("y").or(faces.min("x")))).toEqual([3, 4]);
  expect(ids(faces.facing("-y"))).toEqual([5]);
  expect(ids(faces.cylinders())).toEqual([6]);
  expect(ids(faces.planar().not())).toEqual([6]);
  expect(ids(faces.within([-1, -1, 1], [11, 11, 3]))).toEqual([2, 3, 4, 5, 6]);
  expect(ids(undefined)).toEqual([0, 1, 2, 3, 4, 5, 6]);
});

test("a shell opens the faces its selector picks, as points on them", async () => {
  const log: { command: string; params: any }[] = [];
  const s = { run: async (command: string, params: any) => (log.push({ command, params }), command === "model.faces" ? { faces: boxFaces() } : {}) };
  const compiler = new Compiler(s as never, {});
  const origin = { off: [Lin.of(0), Lin.of(0), Lin.of(0)] as [Lin, Lin, Lin] };
  const [open] = render(
    <shell t={1.5} open={faces.top()} side="outside">
      <box size={[10, 10, 4]} />
    </shell>,
  );
  await compiler.solid(open!, origin);
  expect(log.find((c) => c.command === "solid.shell")!.params).toMatchObject({ faces: [[5, 5, 4]], thickness: 1.5, direction: "outside" });
  const [sealed] = render(
    <shell t={1}>
      <box size={[10, 10, 4]} />
    </shell>,
  );
  await compiler.solid(sealed!, origin);
  expect(log.filter((c) => c.command === "solid.shell")[1]!.params.faces).toEqual([]);
  const [none] = render(
    <shell t={1} open={faces.facing("+x").and(faces.facing("-x"))}>
      <box size={[10, 10, 4]} />
    </shell>,
  );
  await expect(compiler.solid(none!, origin)).rejects.toThrow("picks no face");
});

test("a cylinder or cone along an axis starts at its base, or half its height back when centred", async () => {
  const log: { command: string; params: any }[] = [];
  const compiler = new Compiler({ run: async (command: string, params: any) => (log.push({ command, params }), {}) } as never, {});
  const origin = { off: [Lin.of(0), Lin.of(0), Lin.of(0)] as [Lin, Lin, Lin] };
  const [node] = render(
    <union>
      <cylinder axis="y" x={1} d={4} h={10} />
      <cylinder axis="x" center x={5} d={2} h={10} />
      <cone axis={[0, 0, -2]} z={3} d1={4} h={6} />
      <cylinder d={2} h={4} />
    </union>,
  );
  await compiler.solid(node!, origin);
  const [a, b, c, d] = log.filter((x) => x.command === "solid.cylinder" || x.command === "solid.cone").map((x) => x.params);
  expect(a).toMatchObject({ axis: "Y", base: [1, 0, 0] });
  expect(b).toMatchObject({ axis: "X", base: [0, 0, 0] });
  expect(c).toMatchObject({ axis: [0, 0, -1], base: [0, 0, 3] });
  expect(d.axis).toBeUndefined();
  expect(compiler.report.fixed).toEqual([]);
});

test("a cylinder's axis that moves with a parameter keeps its value, and says so", async () => {
  const compiler = new Compiler({ run: async () => ({}) } as never, { k: { type: "number", default: 1, unit: "" } });
  compiler.paramValues = { k: 1 };
  const [node] = render(<cylinder axis={[new Lin(1, { k: 1 }) as never, 0, 0]} d={2} h={4} />);
  await compiler.solid(node!, { off: [Lin.of(0), Lin.of(0), Lin.of(0)] });
  expect(compiler.report.fixed).toEqual([expect.stringMatching(/^<cylinder> \(compiler\.test\.tsx:\d+\) axis: \[1, 0, 0\] \(a direction, kept as numbers\)$/)]);
});

test("an extrude goes both ways, the other way, or through everything as its props say", async () => {
  const log: { command: string; params: any }[] = [];
  const compiler = new Compiler({ run: async (command: string, params: any) => (log.push({ command, params }), {}) } as never, {});
  const origin = { off: [Lin.of(0), Lin.of(0), Lin.of(0)] as [Lin, Lin, Lin] };
  const extrudes = () => log.filter((c) => c.command === "solid.extrude").map((c) => c.params);
  const [node] = render(
    <difference>
      <extrude h={10} symmetric>
        <rect w={20} h={20} />
      </extrude>
      <extrude h={2} reverse>
        <circle r={1} />
      </extrude>
      <extrude symmetric throughAll>
        <circle r={3} />
      </extrude>
    </difference>,
  );
  await compiler.solid(node!, origin);
  const [a, b, c] = extrudes();
  expect(a).toMatchObject({ direction: "symmetric", distance: 10, operation: "new" });
  expect(b).toMatchObject({ direction: "negative", distance: 2, operation: "cut" });
  expect(c).toMatchObject({ direction: "symmetric", through_all: true, operation: "cut" });
  expect(c.distance).toBeUndefined();
  const refused = async (el: Parameters<typeof render>[0], msg: string) => {
    const [n] = render(el);
    await expect(compiler.solid(n!, origin)).rejects.toThrow(msg);
  };
  await refused(
    <extrude throughAll>
      <circle r={3} />
    </extrude>,
    "goes after the body in <difference>",
  );
  await refused(
    <extrude h={2} symmetric reverse>
      <circle r={3} />
    </extrude>,
    "leave out reverse",
  );
  await refused(
    <difference>
      <box size={4} />
      <extrude h={2} throughAll>
        <circle r={1} />
      </extrude>
    </difference>,
    "throughAll has no h",
  );
});

/** A session that records the commands it is sent, and names each curve a line or an arc makes. */
function recorder() {
  const log: { command: string; params: any }[] = [];
  let k = 0;
  const curve = (command: string) => command === "sketch.line" || command.startsWith("sketch.arc.");
  const s = { run: async (command: string, params: any) => (log.push({ command, params }), curve(command) ? { created: { curves: [`c${++k}`] } } : {}) };
  return { log, compiler: new Compiler(s as never, {}) };
}
const origin = { off: [Lin.of(0), Lin.of(0), Lin.of(0)] as [Lin, Lin, Lin] };

test("lines and arcs are drawn as the sketch commands they name, moved by their position", async () => {
  const { log, compiler } = recorder();
  const [node] = render(
    <extrude h={2} x={1}>
      <line from={[0, 0]} to={[10, 0]} />
      <arc center={[10, 5]} from={[10, 0]} to={[10, 10]} clockwise />
      <arc from={[10, 10]} through={[5, 12]} to={[0, 10]} />
    </extrude>,
  );
  await compiler.solid(node!, origin);
  const draw = log.filter((c) => c.command.startsWith("sketch.") && c.command !== "sketch.create" && c.command !== "sketch.finish");
  expect(draw).toEqual([
    { command: "sketch.line", params: { points: [[0, 0], [10, 0]] } },
    { command: "sketch.arc.center_point", params: { center: [10, 5], start: [10, 0], end: [10, 10], clockwise: true } },
    { command: "sketch.arc.three_point", params: { start: [10, 10], through: [5, 12], end: [0, 10] } },
  ]);
  expect(log[0]!.params.plane.origin).toEqual([1, 0, 0]);
});

test("an arc whose ends are not at the same distance from its center, or a clockwise arc through a point, is an error", async () => {
  const { compiler } = recorder();
  const [node] = render(
    <extrude h={2}>
      <arc center={[10, 5]} from={[10, 0]} to={[10, 11]} />
    </extrude>,
  );
  await expect(compiler.solid(node!, origin)).rejects.toThrow("must be the same");
  const [both] = render(
    <extrude h={2}>
      <arc from={[0, 0]} through={[1, 1]} to={[2, 0]} clockwise />
    </extrude>,
  );
  await expect(compiler.solid(both!, origin)).rejects.toThrow("clockwise only applies with center");
});

test("a line or an arc that SolidCraft reports no curve for is an error", async () => {
  const s = { run: async () => ({}) };
  const [node] = render(
    <pipe d={4}>
      <line from={[0, 0]} to={[10, 0]} />
    </pipe>,
  );
  await expect(new Compiler(s as never, {}).solid(node!, origin)).rejects.toThrow("reported no curve");
});

test("a pipe follows its lines and arcs in order, and takes nothing else", async () => {
  const { log, compiler } = recorder();
  const [pipe] = render(
    <pipe d={4} wall={1}>
      <line from={[0, 0]} to={[10, 0]} />
      <arc center={[10, 5]} from={[10, 0]} to={[15, 5]} />
    </pipe>,
  );
  await compiler.solid(pipe!, origin);
  expect(log.find((c) => c.command === "solid.pipe")!.params).toMatchObject({ path: ["c1", "c2"], diameter: 4, wall: 1 });
  const [bad] = render(
    <pipe d={4}>
      <circle r={5} />
    </pipe>,
  );
  await expect(compiler.solid(bad!, origin)).rejects.toThrow("takes the <line>s and <arc>s");
});

test("a thread is picked on the face at its position and follows a length parameter", async () => {
  const log: { command: string; params: any }[] = [];
  const s = { run: async (command: string, params: any) => (log.push({ command, params }), {}) };
  const compiler = new Compiler(s as never, { len: { type: "number", default: 20, unit: "mm" } });
  compiler.paramValues = { len: 20 };
  const [node] = render(
    <union>
      <cylinder d={8} h={30} />
      <thread x={4} z={2} from={[0, 0, 0]} size="M8" modeled length={new Lin(20, { len: 1 }) as never} tip="start" />
    </union>,
  );
  await compiler.solid(node!, { off: [Lin.of(0), Lin.of(0), Lin.of(10)] });
  const t = log.find((c) => c.command === "solid.thread")!.params;
  expect(t).toMatchObject({ face: [4, 0, 12], from: [0, 0, 10], designation: "M8", modeled: true, length: "len", tip: "start" });
  expect(compiler.report.fixed).toEqual([]);
});

test("a thread whose position follows a parameter keeps it as a value, and says so", async () => {
  const s = { run: async () => ({}) };
  const compiler = new Compiler(s as never, { d: { type: "number", default: 8, unit: "mm" } });
  compiler.paramValues = { d: 8 };
  const [node] = render(
    <union>
      <cylinder d={8} h={30} />
      <thread x={new Lin(4, { d: 0.5 }) as never} z={2} size="M8" />
    </union>,
  );
  await compiler.solid(node!, { off: [Lin.of(0), Lin.of(0), Lin.of(0)] });
  expect(compiler.report.fixed).toEqual([expect.stringMatching(/^<thread> \(compiler\.test\.tsx:\d+\) position: \[4, 0, 2\] \(follows d; a pick, kept as a value\)$/)]);
});

test("an ellipse is drawn with its major axis along the longer radius", async () => {
  const log: { command: string; params: any }[] = [];
  const compiler = new Compiler({ run: async (command: string, params: any) => (log.push({ command, params }), {}) } as never, {});
  const origin = { off: [Lin.of(0), Lin.of(0), Lin.of(0)] as [Lin, Lin, Lin] };
  const [node] = render(
    <extrude h={1}>
      <ellipse x={2} rx={10} ry={4} />
      <ellipse y={1} rx={3} ry={5} />
    </extrude>,
  );
  await compiler.solid(node!, origin);
  const [a, b] = log.filter((c) => c.command === "sketch.ellipse").map((c) => c.params);
  expect(a).toEqual({ center: [2, 0], major: [12, 0], minor_radius: 4, axes: false });
  expect(b).toEqual({ center: [0, 1], major: [0, 6], minor_radius: 3, axes: false });
  const [flat] = render(
    <extrude h={1}>
      <ellipse rx={3} ry={0} />
    </extrude>,
  );
  await expect(compiler.solid(flat!, origin)).rejects.toThrow("rx and ry must be above 0");
});

test("a text sends its words and only the style it sets", async () => {
  const log: { command: string; params: any }[] = [];
  const compiler = new Compiler({ run: async (command: string, params: any) => (log.push({ command, params }), {}) } as never, {});
  const origin = { off: [Lin.of(0), Lin.of(0), Lin.of(0)] as [Lin, Lin, Lin] };
  const n = 3;
  const [node] = render(
    <extrude h={1}>
      <text x={5}>No. {n}</text>
      <text y={-10} height={4} align="center" angle={90} bold letterSpacing={0.5} lineSpacing={1.2}>
        {"A\nB"}
      </text>
    </extrude>,
  );
  await compiler.solid(node!, origin);
  const [a, b] = log.filter((c) => c.command === "sketch.text").map((c) => c.params);
  expect(a).toEqual({ at: [5, 0], text: "No. 3" });
  expect(b).toEqual({ at: [0, -10], text: "A\nB", height: 4, align: "center", angle: 90, bold: true, letter_spacing: 0.5, line_spacing: 1.2 });
  const [blank] = render(
    <extrude h={1}>
      <text> </text>
    </extrude>,
  );
  await expect(compiler.solid(blank!, origin)).rejects.toThrow("has no words");
  expect(() =>
    render(
      <extrude h={1}>
        <text>
          {/* @ts-expect-error a text holds words only */}
          <circle r={1} />
        </text>
      </extrude>,
    ),
  ).toThrow("holds only words, not elements");
});

test("a spline is drawn through its points from the position, closed only when asked", async () => {
  const log: { command: string; params: any }[] = [];
  const compiler = new Compiler({ run: async (command: string, params: any) => (log.push({ command, params }), {}) } as never, {});
  const origin = { off: [Lin.of(0), Lin.of(0), Lin.of(0)] as [Lin, Lin, Lin] };
  const [node] = render(
    <extrude h={1}>
      <spline x={10} closed points={[[0, 0], [5, 5], [0, 10]]} />
      <spline points={[[0, 0], [5, 5]]} />
    </extrude>,
  );
  await compiler.solid(node!, origin);
  const [a, b] = log.filter((c) => c.command === "sketch.spline.fit_point").map((c) => c.params);
  expect(a).toEqual({ points: [[10, 0], [15, 5], [10, 10]], periodic: true });
  expect(b).toEqual({ points: [[0, 0], [5, 5]] });
  const [short] = render(
    <extrude h={1}>
      <spline closed points={[[0, 0], [5, 5]]} />
    </extrude>,
  );
  await expect(compiler.solid(short!, origin)).rejects.toThrow("needs 3 or more points when closed");
});

test("a slot whose ends follow a parameter is drawn as two lines and two arcs", async () => {
  const log: { command: string; params: any }[] = [];
  const schema = defineParams({ travel: { type: "number", default: 20, unit: "mm" } });
  const compiler = new Compiler({ run: async (command: string, params: any) => (log.push({ command, params }), {}) } as never, schema);
  compiler.paramValues = { travel: 20 };
  const origin = { off: [Lin.of(0), Lin.of(0), Lin.of(0)] as [Lin, Lin, Lin] };
  const travel = new Lin(20, { travel: 1 });
  const [node] = render(
    <extrude h={1}>
      <slot y={5} length={30} width={10} />
      <slot length={travel.add(10) as never} width={10} />
    </extrude>,
  );
  await compiler.solid(node!, origin);
  const curves = log.filter((c) => c.command.startsWith("sketch.") && !["sketch.create", "sketch.finish"].includes(c.command));
  expect(curves.map((c) => c.command)).toEqual(["sketch.slot.center_to_center", "sketch.line", "sketch.arc.center_point", "sketch.line", "sketch.arc.center_point"]);
  expect(curves[0]!.params).toEqual({ p0: [-10, 5], p1: [10, 5], width: 10 });
  const [lo, end1, hi, end0] = curves.slice(1).map((c) => c.params);
  expect(lo).toEqual({ points: [["-travel / 2", -5], ["travel / 2", -5]] });
  expect(end1).toEqual({ center: ["travel / 2", 0], start: ["travel / 2", -5], end: ["travel / 2", 5], clockwise: false });
  expect(hi).toEqual({ points: [["travel / 2", 5], ["-travel / 2", 5]] });
  expect(end0).toEqual({ center: ["-travel / 2", 0], start: ["-travel / 2", 5], end: ["-travel / 2", -5], clockwise: false });
  expect(compiler.report.expanded).toEqual([expect.stringContaining("two lines and two arcs")]);
  const [round] = render(
    <extrude h={1}>
      <slot length={10} width={10} />
    </extrude>,
  );
  await expect(compiler.solid(round!, origin)).rejects.toThrow("the length must be above the width");
});

test("a coil sends the two of turns, pitch and height it is given", async () => {
  const log: { command: string; params: any }[] = [];
  const compiler = new Compiler({ run: async (command: string, params: any) => (log.push({ command, params }), {}) } as never, {});
  const origin = { off: [Lin.of(0), Lin.of(0), Lin.of(0)] as [Lin, Lin, Lin] };
  const [node] = render(
    <part name="p">
      <coil x={5} d={20} wire={2} turns={4} h={30} section="square" clockwise />
    </part>,
  );
  await compiler.solid(node!.children[0]!, origin);
  const coil = log.find((c) => c.command === "solid.coil")!.params;
  expect(coil).toMatchObject({ base: [5, 0, 0], diameter: 20, section_size: 2, revolutions: 4, height: 30, section: "square", clockwise: true });
  expect(coil.pitch).toBeUndefined();
  const [three] = render(<coil d={20} wire={2} turns={4} pitch={5} h={20} />);
  await expect(compiler.solid(three!, origin)).rejects.toThrow("give two of turns, pitch and h");
});

test("a split keeps one side of its children and removes the other", async () => {
  const log: { command: string; params: any }[] = [];
  // like SolidCraft: the split body stays the piece the normal points to, the other is made, named body_name
  const session = {
    run: async (command: string, params: any) => (log.push({ command, params }), command === "solid.split_body" ? { created_bodies: [params.body_name] } : {}),
  };
  const compiler = new Compiler(session as never, {});
  const origin = { off: [Lin.of(0), Lin.of(0), Lin.of(0)] as [Lin, Lin, Lin] };
  const [below, above] = render(
    <>
      <split plane="XY" z={4} keep="below">
        <box w={10} d={10} h={10} />
      </split>
      <split plane="YZ" x={2} keep="above">
        <box w={10} d={10} h={10} />
      </split>
    </>,
  );
  // each new piece has a name of its own (__tmp2, __tmp4), never "<body> (1)" again
  expect(await compiler.solid(below!, origin)).toBe("__tmp2");
  expect(await compiler.solid(above!, origin)).toBe("__tmp3");
  const steps = log.filter((c) => c.command.startsWith("solid.split") || c.command === "solid.remove").map((c) => [c.command, c.params.plane ?? c.params.bodies]);
  expect(steps).toEqual([
    ["solid.split_body", { origin: [0, 0, 4], normal: [0, 0, 1] }],
    ["solid.remove", ["__tmp1"]],
    ["solid.split_body", { origin: [2, 0, 0], normal: [1, 0, 0] }],
    ["solid.remove", ["__tmp4"]],
  ]);
  const [noKeep] = render(
    // @ts-expect-error keep is required
    <split plane="XY">
      <box w={10} d={10} h={10} />
    </split>,
  );
  await expect(compiler.solid(noKeep!, origin)).rejects.toThrow('keep is "below" or "above"');
  const missed = new Compiler({ run: async (command: string) => (command === "solid.split_body" ? { created_bodies: [] } : {}) } as never, {});
  await expect(missed.solid(below!, origin)).rejects.toThrow("the plane must cut the solid in two, not 1 pieces");
});

test("a cell grid cuts or raises cells in the field its shapes draw, picking regions by points", async () => {
  const log: { command: string; params: any }[] = [];
  const compiler = new Compiler({ run: async (command: string, params: any) => (log.push({ command, params }), {}) } as never, {});
  const origin = { off: [Lin.of(0), Lin.of(0), Lin.of(0)] as [Lin, Lin, Lin] };
  const [cut, raised] = render(
    <>
      <difference>
        <box w={40} d={40} h={4} />
        <cellGrid x={20} y={20} size={6} web={2} clip="whole" margin={1} throughAll regions={[[5, 5], [-5, 5]]}>
          <circle d={30} />
          <rect w={4} h={40} />
        </cellGrid>
      </difference>
      <union>
        <box w={40} d={40} h={4} />
        <cellGrid z={4} shape="polygon" sides={8} size={5} web={3} depth={2} angle={30}>
          <rect w={40} h={40} center={false} />
        </cellGrid>
      </union>
    </>,
  );
  await compiler.solid(cut!, origin);
  await compiler.solid(raised!, origin);
  const grids = log.filter((c) => c.command === "solid.cell_grid").map((c) => c.params);
  expect(grids[0]).toMatchObject({ size: 6, web: 2, mode: "cut", clip: "whole", margin: 1, through_all: true, profiles: [{ point: [5, 5] }, { point: [-5, 5] }] });
  expect(grids[0].depth).toBeUndefined();
  expect(grids[1]).toMatchObject({ shape: "polygon", sides: 8, size: 5, web: 3, mode: "raised", depth: 2, angle: 30 });
  expect(grids[1].through_all).toBeUndefined();
  const sketches = log.filter((c) => c.command === "sketch.create").map((c) => c.params.plane.origin);
  expect(sketches).toEqual([[20, 20, 0], [0, 0, 4]]);
  const bad = async (el: Element, msg: string) => {
    const [n] = render(el);
    await expect(compiler.solid(n!, origin)).rejects.toThrow(msg);
  };
  await bad(
    <union>
      <box w={10} d={10} h={4} />
      <cellGrid size={3} web={1} throughAll>
        <rect w={8} h={8} />
      </cellGrid>
    </union>,
    "throughAll cuts",
  );
  await bad(
    <difference>
      <box w={10} d={10} h={4} />
      <cellGrid size={3} web={1}>
        <rect w={8} h={8} />
      </cellGrid>
    </difference>,
    "needs a depth",
  );
  await bad(
    <intersection>
      <box w={10} d={10} h={4} />
      <cellGrid size={3} web={1} depth={1}>
        <rect w={8} h={8} />
      </cellGrid>
    </intersection>,
    "cannot be intersected",
  );
  await bad(
    <cellGrid size={3} web={1} depth={1}>
      <rect w={8} h={8} />
    </cellGrid>,
    "works on a body",
  );
});
