// A pebble-shaped coaster: a smooth closed outline through five points, scaled by its size, with
// a hole to hang it by.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  size: { type: "number", default: 80, min: 40, max: 170, unit: "mm" },
  thickness: { type: "number", default: 4, min: 2, max: 10, unit: "mm" },
});

export default function Pebble({ size, thickness }: ParamValues<typeof params>) {
  // the outline as fractions of the size, counter-clockwise
  const outline: [number, number][] = [
    [0.5, 0],
    [0.15, 0.32],
    [-0.4, 0.25],
    [-0.45, -0.2],
    [0.1, -0.35],
  ];
  return (
    <part name="pebble" material="PLA">
      <difference>
        <extrude h={thickness}>
          <spline closed points={outline.map(([x, y]) => [x * size, y * size])} />
        </extrude>
        <hole at={[size * 0.35, 0, thickness]} d={5} />
      </difference>
    </part>
  );
}
