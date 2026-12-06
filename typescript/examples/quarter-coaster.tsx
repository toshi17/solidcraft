// A quarter of a round coaster, for a set of four that fit together: the disc is cut across Y,
// keeping +Y, then across X, keeping -X. The second cut splits the piece the first one kept, and
// keeps its new piece while the first cut removed its own: the design checks that this reopens.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  diameter: { type: "number", default: 100, min: 40, max: 170, unit: "mm" },
  t: { type: "number", default: 4, min: 2, max: 10, unit: "mm" },
});

type P = ParamValues<typeof params>;

export default function QuarterCoaster({ diameter, t }: P) {
  return (
    <part name="quarter" material="PLA">
      <split plane="YZ" keep="below">
        <split plane="XZ" keep="above">
          <cylinder d={diameter} h={t} />
        </split>
      </split>
    </part>
  );
}
