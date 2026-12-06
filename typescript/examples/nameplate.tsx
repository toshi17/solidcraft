// A name plate: raised letters on a rounded plate, centred on it.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  width: { type: "number", default: 80, min: 40, max: 170, unit: "mm" },
  depth: { type: "number", default: 24, min: 15, max: 60, unit: "mm" },
  thickness: { type: "number", default: 3, min: 1.5, max: 8, unit: "mm" },
  letter: { type: "number", default: 8, min: 4, max: 30, unit: "mm", comment: "capital height" },
  relief: { type: "number", default: 1, min: 0.4, max: 4, unit: "mm" },
});

export default function Nameplate({ width, depth, thickness, letter, relief }: ParamValues<typeof params>) {
  return (
    <part name="plate" material="PLA">
      <union>
        <extrude h={thickness}>
          <roundedRect w={width} h={depth} r={4} />
        </extrude>
        <extrude z={thickness} h={relief}>
          {/* the baseline half a capital below the middle, so the capitals sit centred */}
          <text y={-letter / 2} height={letter} align="center">
            SOLIDCRAFT
          </text>
        </extrude>
      </union>
    </part>
  );
}
