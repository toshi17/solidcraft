// A printable bolt: a round head and a shaft with a modelled thread from its tip.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  length: { type: "number", default: 30, min: 15, max: 60, unit: "mm", comment: "shaft, below the head" },
  threaded: { type: "number", default: 20, min: 8, max: 50, unit: "mm", comment: "thread length from the tip" },
});

export default function Bolt({ length, threaded }: ParamValues<typeof params>) {
  return (
    <part name="bolt" material="PETG">
      <union>
        <cylinder d={8} h={length} />
        <cylinder z={length} d={13} h={5} />
        {/* on the shaft's face, from its free end at the tip */}
        <thread x={4} z={2} size="M8" modeled length={threaded} />
      </union>
    </part>
  );
}
