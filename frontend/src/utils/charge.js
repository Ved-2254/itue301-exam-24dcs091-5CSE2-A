// Same rule as the server: 50 + 20 x weightKg, x1.5 for express, rounded to the nearest rupee.
// The server always recalculates; this is only the live estimate shown while typing.
export const BASE_CHARGE = 50;
export const PER_KG = 20;
export const EXPRESS_MULTIPLIER = 1.5;

export const calculateCharge = (weightKg, serviceType) =>
  Math.round((BASE_CHARGE + PER_KG * weightKg) * (serviceType === 'express' ? EXPRESS_MULTIPLIER : 1));
