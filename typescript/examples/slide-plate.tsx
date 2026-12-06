// A slide plate: two slots whose length is the travel it allows, plus the bolt that runs in them.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  width: { type: "number", default: 80, min: 50, max: 170, unit: "mm" },
  depth: { type: "number", default: 40, min: 25, max: 100, unit: "mm" },
  thickness: { type: "number", default: 4, min: 2, max: 10, unit: "mm" },
  travel: { type: "number", default: 30, min: 5, max: 100, unit: "mm" },
  bolt: { type: "number", default: 5.5, min: 3.4, max: 8.5, unit: "mm" },
});

export default function SlidePlate({ width, depth, thickness, travel, bolt }: ParamValues<typeof params>) {
  return (
    <part name="slide" material="PLA">
      <extrude h={thickness}>
        <rect w={width} h={depth} />
        <slot y={depth / 4} length={travel + bolt} width={bolt} />
        <slot y={-depth / 4} length={travel + bolt} width={bolt} />
      </extrude>
    </part>
  );
}
