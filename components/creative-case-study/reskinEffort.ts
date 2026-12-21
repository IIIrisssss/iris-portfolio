// Estimated working days for one designer delivering both standard reskins.
export const wheelDays = 5;
export const qrDays = 2;
export const manualDays = wheelDays + qrDays;
export const platformDays = 4;
export const savedDays = manualDays - platformDays;
export const timeReduction = `${((savedDays / manualDays) * 100).toFixed(1)}%`;
