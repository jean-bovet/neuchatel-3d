/** How far the evening lights are up: 0 by day, 1 at night. Follows the sun of the chosen date and hour. */
export const buildingNight = {value: 0};
/**
 * After dark: from sunset to sunrise, when the evening lights are three
 * quarters up. Doors that close for the night all ask this.
 */
export const afterDark = () => buildingNight.value > 0.75;
