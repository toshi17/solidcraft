// A round pill box: one closed hollow cylinder, cut across into a cup and a lid, the lid with a
// knob. The closed shell is a component both parts build, each keeping its own side of the cut.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  diameter: { type: "number", default: 50, min: 20, max: 170, unit: "mm" },
  height: { type: "number", default: 40, min: 15, max: 170, unit: "mm" },
  wall: { type: "number", default: 2, min: 1.2, max: 5, unit: "mm" },
  lid: { type: "number", default: 10, min: 5, max: 30, unit: "mm", comment: "the lid's height" },
});

type P = ParamValues<typeof params>;

function Shell({ diameter, height, wall }: P) {
  return (
    <difference>
      <cylinder d={diameter} h={height} />
      <cylinder z={wall} d={diameter - 2 * wall} h={height - 2 * wall} />
    </difference>
  );
}

export default function PillBox(p: P) {
  const cut = p.height - p.lid;
  return (
    <>
      <part name="cup" material="PLA">
        <split plane="XY" z={cut} keep="below">
          <Shell {...p} />
        </split>
      </part>
      <part name="lid" material="PLA">
        <union>
          <split plane="XY" z={cut} keep="above">
            <Shell {...p} />
          </split>
          <cylinder z={p.height} d={12} h={6} />
        </union>
      </part>
    </>
  );
}
