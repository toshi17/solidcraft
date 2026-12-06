// A compression spring: a round wire wound up a helix, its turns spaced by the pitch.
import { defineParams, type ParamValues } from "solidcraft";

export const params = defineParams({
  diameter: { type: "number", default: 20, min: 8, max: 60, unit: "mm", comment: "through the wire's centre" },
  wire: { type: "number", default: 2.5, min: 1, max: 6, unit: "mm" },
  pitch: { type: "number", default: 6, min: 3, max: 20, unit: "mm" },
  turns: { type: "int", default: 6, min: 2, max: 20 },
});

export default function Spring({ diameter, wire, pitch, turns }: ParamValues<typeof params>) {
  return (
    <part name="spring" material="PETG">
      {/* lifted by half the wire, so the first turn starts on the bed */}
      <coil z={wire / 2} d={diameter} wire={wire} pitch={pitch} turns={turns} />
    </part>
  );
}
