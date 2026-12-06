// An oval tag: an elliptical plate with an elliptical window, its long axis across, and a
// hanging hole.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  length: { type: "number", default: 60, min: 30, max: 150, unit: "mm" },
  height: { type: "number", default: 36, min: 20, max: 100, unit: "mm" },
  border: { type: "number", default: 5, min: 3, max: 10, unit: "mm" },
  thickness: { type: "number", default: 3, min: 1.5, max: 8, unit: "mm" },
});

export default function OvalTag({ length, height, border, thickness }: ParamValues<typeof params>) {
  return (
    <part name="tag" material="PLA">
      <difference>
        <extrude h={thickness}>
          <ellipse rx={length / 2} ry={height / 2} />
        </extrude>
        <extrude h={thickness}>
          {/* a window the other way round: tall and narrow */}
          <ellipse x={length / 6} rx={length / 6 - border} ry={height / 2 - border} />
        </extrude>
        <hole at={[-length / 2 + border, 0, thickness]} d={3} />
      </difference>
    </part>
  );
}
