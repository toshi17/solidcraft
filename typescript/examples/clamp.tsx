// A clamp block: a profile on the YZ plane extruded to both sides of X = 0, a bore cut through
// everything along Y, and a foot extruded down from the XY plane.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  width: { type: "number", default: 30, min: 15, max: 80, unit: "mm" },
  depth: { type: "number", default: 20, min: 10, max: 50, unit: "mm" },
  height: { type: "number", default: 25, min: 10, max: 60, unit: "mm" },
  bore: { type: "number", default: 8, min: 3, max: 20, unit: "mm" },
  foot: { type: "number", default: 4, min: 2, max: 10, unit: "mm", comment: "how far the foot reaches below the block" },
});

export default function Clamp({ width, depth, height, bore, foot }: ParamValues<typeof params>) {
  return (
    <part name="clamp" material="PETG">
      <difference>
        <union>
          {/* the block, centred on X = 0 whatever its width */}
          <extrude plane="YZ" h={width} symmetric>
            <rect w={depth} h={height} center={false} />
          </extrude>
          {/* the foot, half the depth, from Z = 0 downward */}
          <extrude h={foot} reverse>
            <rect y={depth / 2} w={width} h={depth / 2} />
          </extrude>
        </union>
        {/* the bore, through the block both ways from its middle */}
        <extrude plane="XZ" y={depth / 2} symmetric throughAll>
          <circle y={height / 2} d={bore} />
        </extrude>
      </difference>
    </part>
  );
}
