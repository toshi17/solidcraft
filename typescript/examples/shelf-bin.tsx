// A shelf bin: a box hollowed to walls `wall` thick, open at the top and at the front (+Y).
import { defineParams, faces, type ParamValues } from "solidcraft";

export const params = defineParams({
  width: { type: "number", default: 80, min: 30, max: 170, unit: "mm" },
  depth: { type: "number", default: 60, min: 30, max: 170, unit: "mm" },
  height: { type: "number", default: 40, min: 15, max: 120, unit: "mm" },
  wall: { type: "number", default: 2, min: 1, max: 5, unit: "mm" },
});

export default function ShelfBin({ width, depth, height, wall }: ParamValues<typeof params>) {
  return (
    <part name="bin" material="PLA">
      <shell thickness={wall} open={faces.top().or(faces.max("y"))}>
        <box size={[width, depth, height]} />
      </shell>
    </part>
  );
}
