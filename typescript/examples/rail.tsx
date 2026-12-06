// A bent rail: a hollow tube swept along a path on the XZ plane, out along X, round a quarter
// bend and up.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  reach: { type: "number", default: 50, min: 20, max: 120, unit: "mm" },
  rise: { type: "number", default: 40, min: 10, max: 120, unit: "mm" },
  bend: { type: "number", default: 15, min: 8, max: 40, unit: "mm", comment: "radius of the bend, to the tube's centre line" },
  diameter: { type: "number", default: 10, min: 6, max: 16, unit: "mm" },
  wall: { type: "number", default: 1.5, min: 1, max: 3, unit: "mm" },
});

export default function Rail({ reach, rise, bend, diameter, wall }: ParamValues<typeof params>) {
  const x = reach + bend;
  return (
    <part name="rail" material="PETG">
      <pipe plane="XZ" d={diameter} wall={wall}>
        <line from={[0, 0]} to={[reach, 0]} />
        <arc center={[reach, bend]} from={[reach, 0]} to={[x, bend]} />
        <line from={[x, bend]} to={[x, bend + rise]} />
      </pipe>
    </part>
  );
}
