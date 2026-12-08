// Scenario rule: charge = 50 + 20 x weightKg, x1.5 for express, rounded to the nearest rupee.
const calculateCharge = (weightKg, serviceType) => {
  const base = 50 + 20 * weightKg;
  const multiplier = serviceType === 'express' ? 1.5 : 1;
  return Math.round(base * multiplier);
};

module.exports = calculateCharge;
