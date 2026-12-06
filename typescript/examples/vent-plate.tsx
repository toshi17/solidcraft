// A vent plate: a square of whole square cells cut through a plate, with a round boss in the
// middle left clear of cells. The cells are `cell` across with `web` between them, centred on the
// plate's centre, so a field `field` wide holds as many whole cells as fit in it. A cell the
// circle's edge crosses is left out, like one the field's edge crosses.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  size: { type: "number", default: 60, min: 30, max: 170, unit: "mm" },
  t: { type: "number", default: 3, min: 1.5, max: 10, unit: "mm" },
  field: { type: "number", default: 40, min: 10, max: 160, unit: "mm" },
  cell: { type: "number", default: 6, min: 2, max: 20, unit: "mm" },
  web: { type: "number", default: 2, min: 1, max: 10, unit: "mm" },
  boss: { type: "number", default: 12, min: 4, max: 40, unit: "mm", comment: "the diameter of the circle kept clear in the middle" },
});

type P = ParamValues<typeof params>;

export default function VentPlate({ size, t, field, cell, web, boss }: P) {
  return (
    <part name="plate" material="PLA">
      <difference>
        <box w={size} d={size} h={t} center={[true, true, false]} />
        <cellGrid shape="square" size={cell} web={web} clip="whole" throughAll>
          <rect w={field} h={field} center />
          <circle d={boss} />
        </cellGrid>
      </difference>
    </part>
  );
}
