// A lever: an outline of lines and arcs (both ends rounded), a pivot hole, and a tear-drop hole
// whose round half is a clockwise arc and whose point is two lines. Ends at the same point join.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  length: { type: "number", default: 60, min: 30, max: 150, unit: "mm" },
  width: { type: "number", default: 16, min: 10, max: 30, unit: "mm" },
  thickness: { type: "number", default: 5, min: 2, max: 10, unit: "mm" },
  drop: { type: "number", default: 4, min: 2, max: 6, unit: "mm", comment: "radius of the tear drop's round half" },
});

export default function Lever({ length, width, thickness, drop }: ParamValues<typeof params>) {
  const r = width / 2;
  const d = drop;
  return (
    <part name="lever" material="PETG">
      <difference>
        <extrude h={thickness}>
          <line from={[0, -r]} to={[length, -r]} />
          <arc center={[length, 0]} from={[length, -r]} to={[length, r]} />
          <line from={[length, r]} to={[0, r]} />
          <arc center={[0, 0]} from={[0, r]} to={[0, -r]} />
        </extrude>
        <hole at={[0, 0, thickness]} d={r} />
        <extrude x={length} h={thickness}>
          <arc center={[0, 0]} from={[-d, 0]} to={[d, 0]} clockwise />
          <line from={[d, 0]} to={[0, -d]} />
          <line from={[0, -d]} to={[-d, 0]} />
        </extrude>
      </difference>
    </part>
  );
}
