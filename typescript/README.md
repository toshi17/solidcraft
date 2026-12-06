# solidcraft (TypeScript)

Parametric parts written as TSX that build real [SolidCraft](https://solidcraft.io) designs: a `.sc`
file with the whole history (sketches, extrudes, fillets, holes, patterns) and the parameters, so
the part stays editable in the app. It drives `solidcraft-cli mcp` the way the Python client does
(`python/`), and every engine command is also there, typed, through `Session`.

```tsx
import { defineParams, edges, type ParamValues } from "solidcraft";

export const params = defineParams({
  thickness: { type: "number", default: 6, min: 3, max: 12, unit: "mm" },
  size: { type: "number", default: 60, unit: "mm" },
});

export default function MotorMount({ thickness: t, size }: ParamValues<typeof params>) {
  return (
    <part name="mount" material="PETG">
      <difference>
        <fillet radius={6} edges={edges.vertical()}>
          <box size={[size, size, t]} center={[true, true, false]} />
        </fillet>
        <cylinder d={22.5} h={t} />
        <linearPattern count={2} dx={31}>
          <linearPattern count={2} dy={31}>
            <hole at={[-15.5, -15.5, t]} d={3.4} counterbore={{ d: 6.5, depth: 3 }} />
          </linearPattern>
        </linearPattern>
      </difference>
    </part>
  );
}
```

```sh
bunx solidcraft-ts build mount.tsx -o mount.sc     # build, save, reopen and check it rebuilds
bunx solidcraft-ts build mount.tsx -o mount.sc --param size=80 --script replay.json
```

`mount.sc` opens in SolidCraft with parameters `thickness` and `size`, a box whose size is
`size` × `size` × `thickness`, a fillet on its four upright edges, a cut, a counterbored hole and
one 2 × 2 pattern. Change `size` in the app and the plate, the fillet and the holes follow.

Set `"jsx": "react-jsx"` and `"jsxImportSource": "solidcraft"` in `tsconfig.json`. Bun runs the
files as they are.

## How it maps to SolidCraft

| TSX | SolidCraft |
|---|---|
| `defineParams` (number, int) | user parameters (`parameters.add`); every number in the tree that moves in proportion with one is written as an expression naming it (`size / 2 - 3`) |
| `<part name material>` | the body's name, its material (`material.assign`; PETG, ASA and TPU are made with `material.create`) |
| `<box>`, `<cylinder>`, `<cone>`, `<sphere>`, `<torus>` | `solid.box`, `solid.cylinder`, `solid.cone`, `solid.sphere`, `solid.torus` |
| `<cylinder axis>`, `<cone axis>` (`"x"`, `"y"`, `"z"` or `[x, y, z]`, default z) | the primitive's own `axis`: it runs from its base along it, or is centred on its position with `center` |
| `<coil d wire turns pitch h section>` | `solid.coil` up Z from the placement: two of turns, pitch and h; a circle, square or triangle section of side `wire` |
| `<extrude>`, `<revolve>`, `<loft>` with `<rect>`, `<roundedRect>`, `<circle>`, `<ellipse>`, `<polygon>`, `<slot>`, `<spline>`, `<text>`, `<line>`, `<arc>` | a sketch (`sketch.create`, its curves with expression coordinates) and `solid.extrude` / `solid.revolve` / `solid.loft` |
| `<extrude symmetric>`, `<extrude reverse>`, `<extrude throughAll>` | `solid.extrude` with `direction: symmetric` (h is the whole thickness, half each side) or `negative`, and `through_all` for a cut |
| `<ellipse rx ry>` | `sketch.ellipse` about the position, its major axis along the longer radius |
| `<spline points closed>` | `sketch.spline.fit_point` through the points, from the position; `closed` makes it periodic, a profile on its own |
| `<text height align angle font>WORDS</text>` | `sketch.text`, its baseline starting at the position; its words are fixed, its sizes and angle follow parameters |
| `<line from to>`, `<arc from to center>`, `<arc from to through>` | `sketch.line`, `sketch.arc.center_point`, `sketch.arc.three_point` |
| `<pipe d wall plane>` with `<line>`s and `<arc>`s | `solid.pipe` along those curves, in order: a round tube, hollow with `wall` |
| `<union>`, `<difference>`, `<intersection>` | the tool feature's own `operation` and `targets` (a box cut into the plate is one Box feature that cuts); `solid.combine` when the tool is itself a built body |
| `<split plane keep>` | `solid.split_body` across a plane through its position (the new piece named afresh, so splits can nest), then `solid.remove` of the side not kept: `keep="below"` or `"above"`, one body like any other solid |
| `<mirror plane>` | `solid.mirror` of the body inside it across a plane through the mirror's position (`combine`: the copy is joined to it) |
| `<fillet edges>`, `<chamfer edges>` | `solid.fillet` / `solid.chamfer` on the edges the selector picks |
| `<shell thickness open side>` | `solid.shell` on the body inside it, opening the faces the `open` selector picks (none: a sealed hollow) |
| `<hole>` (diameter or `size="M3"`, `counterbore`, `countersink`, `head`) | `solid.hole` |
| `<cellGrid shape size web depth throughAll clip regions>` with 2D shapes | a sketch of the field (a loop inside another keeps cells out) and `solid.cell_grid` on the body before it: cells cut in `<difference>`, raised in `<union>`; `regions` picks the field's regions by a point in each |
| `<thread size modeled length>` | `solid.thread` on the cylindrical face at its position: cosmetic, or with `modeled` the thread's groove cut into the body |
| `<linearPattern>`, `<polarPattern>` | `solid.pattern.rectangular` (a pattern of a pattern is one feature with two directions) and `solid.pattern.circular` of the features inside |
| `<translate>`, `x`/`y`/`z`/`at` | positions and sketch planes (expressions, so they follow parameters) |
| `<rotate>` | `solid.move` features on the body it turns |

Each feature is named after its element and source line (`Fillet mount.tsx:18`), so the timeline
points back at the TSX. An element this package cannot map yet is an error naming its line; nothing
is dropped. What could not follow a parameter is reported, never silently baked in: a number that
is not linear in a parameter (`60 / n`), and a parameter that changes the tree's shape (a count
used in `.map()`, a boolean).

## Lines and arcs

`<line>` and `<arc>` draw a profile of any outline. An arc goes about `center` (counter-clockwise
unless `clockwise`) or through `through`. Ends written at the same point are joined by SolidCraft,
so write each corner with the same numbers on both sides; then the outline stays closed when a
parameter moves it.

```tsx
<extrude h={thickness}>
  <line from={[0, -r]} to={[length, -r]} />
  <arc center={[length, 0]} from={[length, -r]} to={[length, r]} />
  <line from={[length, r]} to={[0, r]} />
  <arc center={[0, 0]} from={[0, r]} to={[0, -r]} />
</extrude>
```

An arc about a centre whose `from` and `to` are at different distances from it is an error naming
its line.

Inside `<pipe>`, the lines and arcs, in order and end to end, are the line a round tube follows:

```tsx
<pipe plane="XZ" d={10} wall={1.5}>
  <line from={[0, 0]} to={[reach, 0]} />
  <arc center={[reach, bend]} from={[reach, 0]} to={[reach + bend, bend]} />
  <line from={[reach + bend, bend]} to={[reach + bend, bend + rise]} />
</pipe>
```

## Threads

`<thread>` goes after the body in `<union>` or `<difference>`, as `<hole>` does. Its position is a
point on the cylindrical face to thread: a shaft's side, or a hole's wall. The thread starts at the
face's free end, or at the end nearest `from`. `size` is read by SolidCraft's thread service
(`"M8"`, `"M8x1"`, `"1/4-20 UNC"`, `"Tr20x4"`). Without `modeled` the thread is cosmetic and leaves
the body as it is; with it, the face is set to the thread's size and the groove is cut, as a
printed part needs.

```tsx
<union>
  <cylinder d={8} h={length} />
  <thread x={4} z={2} size="M8" modeled length={threaded} />
</union>
```

The position and `from` are picks, as the edges of a fillet are: SolidCraft takes them as numbers,
snaps each to a face and an end when the feature is made, and follows those faces when the design
rebuilds. A position written with a parameter (`x={d / 2}`) is therefore kept as its value, and
listed in the report with the other numbers that could not follow a parameter. `length` and
`offset` follow parameters.

## Selectors

`edges.vertical()`, `edges.top()`, `edges.bottom()`, `edges.parallel("x")`,
`edges.perpendicular("z")`, `edges.circles()`, `edges.radius(r)`, `edges.max("x")`,
`edges.min("y")`, `edges.within(min, max)`, `edges.index(...)`, and `.and()`, `.or()`, `.not()`.
Each is resolved against the body SolidCraft built at that step (`model.edges`), and the chosen
edges are passed as their midpoints, the pick SolidCraft's own tools record. SolidCraft then keeps
the fillet on those edges when the design rebuilds or a parameter changes. `edges.index` follows
SolidCraft's edge order, which changes when the body is built differently.

Faces are picked the same way, with `faces`: `faces.top()`, `faces.bottom()`, `faces.max("y")`,
`faces.min("x")` (the flat faces at the body's highest or lowest coordinate, facing out),
`faces.facing("+x")`, `faces.planar()`, `faces.cylinders()`, `faces.within(min, max)` (by
centroid), `faces.index(...)`, and `.and()`, `.or()`, `.not()`. Each chosen face is passed as a
point on it (`model.faces`). `<shell>` takes one as the faces it opens:

```tsx
<shell thickness={wall} open={faces.top().or(faces.max("y"))}>
  <box size={[width, depth, height]} />
</shell>
```

## Commands directly

```ts
import { Session } from "solidcraft";

const s = await Session.open();
await s.run("solid.box", { length: 60, width: 40, height: 8, body_name: "Plate" });
await s.run("file.save", { path: "plate.sc" });
await s.close();
```

`CommandParams` types every command's parameters. It is generated by `cargo xtask typescript` from
`solidcraft-cli commands --schemas` into `src/generated/` and is not committed, so it cannot drift
from the program.

## Finding solidcraft-cli

As the Python client: `$SOLIDCRAFT_CLI`, the CLI downloaded earlier for this package's version (in
the same user cache folder the Python client uses), a `solidcraft-cli` on `PATH` of the same minor
version or newer, then a download of this version's own from the GitHub release, checked against
its `SHA256SUMS.txt`. `SOLIDCRAFT_NO_DOWNLOAD=1` turns the download off.

## Tests

```sh
cargo xtask typescript --cli path/to/solidcraft-cli
cd typescript && bun install && bun run typecheck
SOLIDCRAFT_CLI=path/to/solidcraft-cli bun test
```

The tests build every example in `examples/`, check its volume against the value worked out by
hand, reopen the saved file with `solidcraft-cli eval` (which rebuilds the timeline), and change
each example's parameters in the saved design to check the history follows them.
