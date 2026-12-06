// The parts of the compiler that need no SolidCraft: following parameters through the tree,
// reading edges and faces for selectors, and the commands each element becomes (sent to a
// session that only records them).
import { expect, test } from "bun:test";
import { Compiler, defineParams, edges, faces, Lin, link, render, resolveEdges, resolveFaces, type ModelEdge, type ModelFace } from "../src/index.ts";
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
