// A symmetric mounting plate: one half (a plate and a bored boss) drawn on the +X side and
// mirrored across the YZ plane, so both bosses follow the same parameters.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  width: { type: "number", default: 80, min: 40, max: 160, unit: "mm" },
  depth: { type: "number", default: 30, min: 20, max: 80, unit: "mm" },
  thickness: { type: "number", default: 4, min: 2, max: 10, unit: "mm" },
  boss: { type: "number", default: 10, min: 6, max: 16, unit: "mm", comment: "boss diameter" },
  rise: { type: "number", default: 8, min: 2, max: 30, unit: "mm", comment: "boss height above the plate" },
  bore: { type: "number", default: 4, min: 2, max: 8, unit: "mm" },
});

export default function BossPlate({ width, depth, thickness: t, boss, rise, bore }: ParamValues<typeof params>) {
  const x = width / 2 - boss;
  return (
    <part name="plate" material="PETG">
      <mirror plane="YZ">
        <difference>
          <union>
            <box size={[width / 2, depth, t]} />
            <cylinder x={x} y={depth / 2} z={t} d={boss} h={rise} />
          </union>
          <cylinder x={x} y={depth / 2} d={bore} h={t + rise} />
        </difference>
      </mirror>
    </part>
  );
}
