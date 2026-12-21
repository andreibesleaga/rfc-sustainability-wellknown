/** Units (3.4): the power-of-ten shift of each energy and carbon unit, and the conversions between a published unit and the base unit (kWh, kg). */
import { shift, mulInt, fromNumber } from "./decimal.mjs";

export const ENERGY_SHIFT = { Wh: -3, kWh: 0, MWh: 3, GWh: 6 };
export const CARBON_SHIFT = { gCO2e: -3, kgCO2e: 0, tCO2e: 3 };

/** The power-of-ten shift of `unit` in a unit table, or undefined for anything that is not an own key (a unit named "constructor" or "__proto__" is an unknown unit). */
export const shiftOf = (table, unit) => (typeof unit === "string" && Object.hasOwn(table, unit) ? table[unit] : undefined);

/** A base-unit value (kWh or kg) written in the unit with shift `k`: the value divided by 10^k. */
export const convert = (x, k) => (k >= 0 ? shift(x, k) : mulInt(x, 10 ** -k));

/** An energy figure in kWh, exactly; undefined when the unit is unknown. */
export function energyKwh(figure, unit) {
  const k = shiftOf(ENERGY_SHIFT, unit);
  if (k === undefined) return undefined;
  const x = fromNumber(figure);
  return k >= 0 ? mulInt(x, 10 ** k) : shift(x, -k);
}
