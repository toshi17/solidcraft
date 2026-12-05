// A lever: an outline of lines and arcs (both ends rounded), a pivot hole, and a tear-drop hole
// whose round half is a clockwise arc and whose point is two lines.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  length: { type: "number", default: 60, min: 30, max: 150, unit: "mm" },
  width: { type: "number", default: 16, min: 10, max: 30, unit: "mm" },
  thickness: { type: "number", default: 5, min: 2, max: 10, unit: "mm" },
  drop: { type: "number", default: 4, min: 2, max: 6, unit: "mm", comment: "radius of the tear drop's round half" },
});

export default function Lever({ length, width, thickness, drop }: ParamValues<typeof params>) {
  const r = width / 2;
  return (
    <part name="lever" material="PETG">
      <difference>
        <extrude h={thickness}>
          <path points={[[0, -r], [length, -r], { center: [length, 0], to: [length, r] }, [0, r], { center: [0, 0], to: [0, -r] }]} />
        </extrude>
        <hole at={[0, 0, thickness]} d={r} />
        <extrude h={thickness}>
          <path x={length} points={[[-drop, 0], { center: [0, 0], to: [drop, 0], clockwise: true }, [0, -drop]]} closed />
        </extrude>
      </difference>
    </part>
  );
}
