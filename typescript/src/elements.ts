// The intrinsic elements' props, for the editor. Numbers are mm and degrees.
import type { Child } from "./element.ts";
import type { FaceSel, Sel } from "./select.ts";

type Vec2 = [number, number];
type Vec3 = [number, number, number];
type Children = { children?: Child };

/** Moves an element by x, y, z (added to `at`). */
interface Placement {
  x?: number;
  y?: number;
  z?: number;
  at?: Vec3;
  /** Feature name in SolidCraft's timeline (default: the element and its line). */
  name?: string;
}
interface Placement2D {
  x?: number;
  y?: number;
  at?: Vec2;
}

export interface PartProps extends Placement, Children {
  /** The body's name in SolidCraft. */
  name?: string;
  /** A SolidCraft material (Steel, Aluminum, PLA, PETG, ...). */
  material?: string;
}
export interface BoxProps extends Placement {
  size?: number | Vec3;
  w?: number;
  d?: number;
  h?: number;
  width?: number;
  depth?: number;
  height?: number;
  /** Centre on the placement (per axis with [x, y, z]); default: lower corner there. */
  center?: boolean | [boolean, boolean, boolean];
}
interface Round {
  r?: number;
  radius?: number;
  d?: number;
  diameter?: number;
}
/** The direction from a cylinder's or cone's base to its top: x, y, z or [x, y, z]. Default z. */
type AxisDir = "x" | "y" | "z" | "X" | "Y" | "Z" | Vec3;
export interface CylinderProps extends Placement, Round {
  h?: number;
  height?: number;
  /** Centre along the axis; default: the base on the placement. */
  center?: boolean;
  axis?: AxisDir;
}
export interface ConeProps extends Placement {
  axis?: AxisDir;
  r1?: number;
  r2?: number;
  d1?: number;
  d2?: number;
  h?: number;
  height?: number;
  center?: boolean;
}
export interface SphereProps extends Placement, Round {}
export interface TorusProps extends Placement {
  R: number;
  r: number;
}
/**
 * Its children cut across a plane through its position, keeping one side: `keep="below"` is the
 * piece on the plane axis's negative side (below an XY plane), `"above"` the other.
 */
export interface SplitProps extends Placement, Children {
  plane: "XY" | "XZ" | "YZ";
  keep: "below" | "above";
}
/** A wire wound up a helix about Z from the placement: give two of turns, pitch and h. */
export interface CoilProps extends Placement {
  /** The helix's diameter, through the wire's centre. */
  d: number;
  /** The wire's diameter, or its side when the section is square or a triangle. */
  wire: number;
  turns?: number;
  /** The rise per turn. */
  pitch?: number;
  /** The helix's height, along its centre line. */
  h?: number;
  /** The wire's section. Default "circle". */
  section?: "circle" | "square" | "triangle";
  /** Wind clockwise seen from above. Default false: counter-clockwise, a right-hand coil. */
  clockwise?: boolean;
}
export interface ExtrudeProps extends Placement, Children {
  h?: number;
  height?: number;
  distance?: number;
  /** Taper, degrees (positive grows outward). */
  draft?: number;
  /** Sketch plane: XY (default), XZ (sketch y is +Z) or YZ. */
  plane?: "XY" | "XZ" | "YZ";
  /** Extrude to both sides of the plane: `h` is the whole thickness, half on each side. */
  symmetric?: boolean;
  /** Extrude against the plane's normal (XY: down, XZ: toward +Y, YZ: toward -X). */
  reverse?: boolean;
  /** Inside <difference>: cut through every body in the way, with no `h` (with `symmetric`, both ways). */
  throughAll?: boolean;
}
/**
 * A round tube swept along the `<line>`s and `<arc>`s inside it, in order, end to end (an open
 * chain, or a closed one), drawn on `plane` as in `<extrude>`. Solid unless `wall` is given.
 */
export interface PipeProps extends Placement, Children, Round {
  /** Wall thickness of a hollow tube: above 0 and less than the radius. */
  wall?: number;
  /** Sketch plane of the path: XY (default), XZ (sketch y is +Z) or YZ. */
  plane?: "XY" | "XZ" | "YZ";
}
/** Revolves 2D shapes about Z: sketch x is the radius, sketch y the height. */
export interface RevolveProps extends Placement, Children {
  angle?: number;
}
/** Skins 2D sections stacked along Z: give each shape a `z`, or wrap it in `<section z>`. */
export interface LoftProps extends Placement, Children {}
export interface SectionProps extends Children {
  z: number;
}
export interface RectProps extends Placement2D {
  w?: number;
  h?: number;
  width?: number;
  height?: number;
  size?: number | Vec2;
  /** false puts the lower-left corner on the position. Default true. */
  center?: boolean;
  /** Inside <loft>: the section's height. */
  z?: number;
}
export interface RoundedRectProps extends RectProps {
  r?: number;
  radius?: number;
}
export interface CircleProps extends Placement2D, Round {
  z?: number;
}
/** An ellipse about its position: `rx` along sketch X, `ry` along sketch Y. */
export interface EllipseProps extends Placement2D {
  rx: number;
  ry: number;
  z?: number;
}
export interface PolygonProps extends Placement2D {
  points: Vec2[];
  z?: number;
}
/** A smooth curve through its points, from the position. */
export interface SplineProps extends Placement2D {
  points: Vec2[];
  /** Close it smoothly back to the first point, a profile on its own. Default false: open, ending at the last point. */
  closed?: boolean;
  z?: number;
}
/** Words as outlines: `<text height={6}>LABEL</text>`, the baseline starting at the position. */
export interface TextProps extends Placement2D {
  /** The words; a line break (`\n` in a string) starts a new line. */
  children: string | number | (string | number)[];
  /** The capital height in mm. Default 5. */
  height?: number;
  /** The lines against the position. Default "left". */
  align?: "left" | "center" | "right";
  /** The baseline's direction, degrees counter-clockwise from the sketch's x. Default 0. */
  angle?: number;
  /** An installed font's family or full name, or a .ttf or .otf file. Default: the built-in Liberation Sans. */
  font?: string;
  bold?: boolean;
  italic?: boolean;
  /** Extra space between letters, in mm. Default 0. */
  letterSpacing?: number;
  /** The line distance as a multiple of the font's. Default 1. */
  lineSpacing?: number;
  z?: number;
}
export interface SlotProps extends Placement2D {
  /** Overall length along sketch X. */
  length: number;
  width: number;
}
/** A straight line from `from` to `to`. Lines and arcs whose ends meet make a profile. */
export interface LineProps extends Placement2D {
  from: Vec2;
  to: Vec2;
  z?: number;
}
/**
 * An arc from `from` to `to`: about `center` (counter-clockwise unless `clockwise`; `to` at the
 * same distance from it as `from`), or through `through`.
 */
export interface ArcProps extends Placement2D {
  from: Vec2;
  to: Vec2;
  center?: Vec2;
  through?: Vec2;
  /** With `center`: go clockwise from `from` to `to`. */
  clockwise?: boolean;
  z?: number;
}
export interface FilletProps extends Placement, Children {
  radius?: number;
  r?: number;
  /** Which edges of the body: `edges.vertical()`, `edges.top()`, ... (default all). */
  edges?: Sel;
}
/**
 * Hollows the body inside it, leaving walls `thickness` thick. The faces `open` picks are taken
 * away (`faces.top()` for a box open at the top); with none, the hollow is sealed inside.
 */
export interface ShellProps extends Placement, Children {
  thickness?: number;
  t?: number;
  open?: FaceSel;
  /** Which way the walls grow from the body's faces. Default: inside, so the outside stays. */
  side?: "inside" | "outside" | "both";
}
export interface ChamferProps extends Placement, Children {
  distance?: number;
  d?: number;
  edges?: Sel;
}
/**
 * A grid of cells cut into the body before it (in <difference>), or raised from it (in <union>),
 * filling the field its 2D shapes draw on `plane` through its position: a honeycomb of
 * `shape="hexagon"` holes `size` across the flats with `web` between them, for instance. A loop
 * drawn inside another is kept clear of cells. Where the shapes cross, `regions` picks the ones that
 * are the field, by a point inside each (on the sketch plane, from the position).
 */
export interface CellGridProps extends Placement, Children {
  shape?: "hexagon" | "square" | "triangle" | "circle" | "polygon" | "voronoi";
  /** A cell's inscribed diameter: across the flats of a hexagon, the diameter of a circle. */
  size: number;
  /** The wall between neighbouring cells. */
  web: number;
  /** How deep the cells go (or how high they stand in <union>). Not with `throughAll`. */
  depth?: number;
  /** Inside <difference>: cut through every body in the way, with no `depth`. */
  throughAll?: boolean;
  /** Cells the field's edge crosses: left out (`whole`), trimmed to it (`free`), or the edge rows lined up with it (`snap`, the default). */
  clip?: "whole" | "snap" | "free";
  /** With `clip="whole"`, the least clearance from a cell to the field's edges. */
  margin?: number;
  /** The grid's turn about the position, degrees. */
  angle?: number;
  /** Sides of a `polygon` cell, 3 to 64. */
  sides?: number;
  /** Sketch plane: XY (default), XZ (sketch y is +Z) or YZ. */
  plane?: "XY" | "XZ" | "YZ";
  /** Go against the plane's normal (XY: down). */
  reverse?: boolean;
  /** The regions that are the field, one point inside each, when the shapes cross. Default: every region. */
  regions?: [number, number][];
}
/** A hole drilled into the body's face at its position (x, y, z on the face). */
export interface HoleProps extends Placement {
  d?: number;
  diameter?: number;
  /** A clearance hole for this screw ("M3"), ISO 273. */
  size?: string;
  fit?: "close" | "normal" | "loose";
  /** Default: through all. */
  depth?: number;
  counterbore?: { d: number; depth: number };
  countersink?: { d: number; angle?: number };
  /** With size: the screw head's recess, "ISO 4762" (socket head), "ISO 7380-1", "ISO 10642". */
  head?: string;
  direction?: Vec3;
}
/**
 * The body inside it and its mirror image across `plane`, joined: a plane through the position
 * (x, y, z), square to X (YZ), Y (XZ) or Z (XY). Draw one half and mirror it for a symmetric part.
 */
export interface MirrorProps extends Placement, Children {
  plane: "XY" | "XZ" | "YZ";
}
/**
 * A screw thread on the cylindrical face of the body at its position (x, y, z on the face), from
 * the face's free end, or the end nearest `from`. Cosmetic unless `modeled`.
 */
export interface ThreadProps extends Placement {
  /** The size as SolidCraft's thread service reads it: "M8", "M8x1", "1/4-20 UNC", "Tr20x4", ... */
  size: string;
  /** The series key, when `size` alone is not enough (iso_metric_fine, unc, ...). */
  series?: string;
  /** Tolerance class: "6g" on a shaft, "6H" in a hole. Default: the series' own. */
  class?: string;
  /** Cut the thread's groove into the body (and set the face to the thread's size). Default: false, cosmetic. */
  modeled?: boolean;
  /** How far it runs; default the whole face. */
  length?: number;
  /** How far in from the end the thread starts. */
  offset?: number;
  /** A point near the end of the face the thread starts at. */
  from?: Vec3;
  hand?: "right" | "left";
  /** Chamfered ends: the start, or both free ends. */
  tip?: "none" | "start" | "both";
}
export interface PolarPatternProps extends Placement, Children {
  count: number;
  angle?: number;
  axis?: "x" | "y" | "z";
  /** Move the children out along +X first (bolt circles). */
  radius?: number;
}
export interface LinearPatternProps extends Placement, Children {
  count: number;
  step?: Vec3;
  dx?: number;
  dy?: number;
  dz?: number;
}
export interface RotateProps extends Children {
  /** Degrees about X, then Y, then Z. */
  x?: number;
  y?: number;
  z?: number;
  by?: Vec3;
  axis?: "x" | "y" | "z" | Vec3;
  angle?: number;
}
export interface TranslateProps extends Placement, Children {
  by?: Vec3;
}
export interface GroupProps extends Placement, Children {}

export interface IntrinsicElements {
  assembly: Children;
  part: PartProps;
  group: GroupProps;
  union: GroupProps;
  difference: GroupProps;
  subtract: GroupProps;
  intersection: GroupProps;
  intersect: GroupProps;
  translate: TranslateProps;
  rotate: RotateProps;
  box: BoxProps;
  cylinder: CylinderProps;
  cone: ConeProps;
  sphere: SphereProps;
  torus: TorusProps;
  split: SplitProps;
  coil: CoilProps;
  extrude: ExtrudeProps;
  revolve: RevolveProps;
  loft: LoftProps;
  pipe: PipeProps;
  section: SectionProps;
  rect: RectProps;
  roundedRect: RoundedRectProps;
  circle: CircleProps;
  ellipse: EllipseProps;
  polygon: PolygonProps;
  slot: SlotProps;
  spline: SplineProps;
  text: TextProps;
  line: LineProps;
  arc: ArcProps;
  fillet: FilletProps;
  chamfer: ChamferProps;
  shell: ShellProps;
  hole: HoleProps;
  cellGrid: CellGridProps;
  mirror: MirrorProps;
  thread: ThreadProps;
  polarPattern: PolarPatternProps;
  linearPattern: LinearPatternProps;
}
