// A locating plate: a pin standing out of its front face along Y, a cone point on its back face
// pointing -Y, and a bore along X through its middle, made as a cylinder centred on its axis.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  width: { type: "number", default: 60, min: 30, max: 120, unit: "mm" },
  depth: { type: "number", default: 30, min: 20, max: 60, unit: "mm" },
  thickness: { type: "number", default: 12, min: 10, max: 20, unit: "mm" },
  pin: { type: "number", default: 8, min: 4, max: 9, unit: "mm", comment: "pin diameter" },
  reach: { type: "number", default: 15, min: 5, max: 40, unit: "mm", comment: "how far the pin stands out" },
  bore: { type: "number", default: 6, min: 3, max: 9, unit: "mm" },
});

export default function PinPlate({ width, depth, thickness: t, pin, reach, bore }: ParamValues<typeof params>) {
  return (
    <part name="plate" material="PETG">
      <difference>
        <union>
          <box size={[width, depth, t]} />
          <cylinder axis="y" x={width / 2} y={depth} z={t / 2} d={pin} h={reach} />
          <cone axis={[0, -1, 0]} x={width / 4} z={t / 2} d1={t - 2} d2={2} h={8} />
        </union>
        {/* centred on the plate's middle, along X, longer than the plate */}
        <cylinder axis="x" center x={width / 2} y={depth / 2} z={t / 2} d={bore} h={width + 2} />
      </difference>
    </part>
  );
}
