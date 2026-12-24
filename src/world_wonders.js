const pol = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];
export const ISLET_POS = { winter: pol(-7, 232), tiny: pol(41, 176), needle: pol(-70, 212), temple: pol(106, 112), cairn: pol(-157, 118) };
export function buildWonders() {}
