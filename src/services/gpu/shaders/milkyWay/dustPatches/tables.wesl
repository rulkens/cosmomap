// milkyWay/dustPatches/tables.wesl — where each step keeps its by-ring numbers in the shared
// `tables` buffer of vec4s.

const TABLE_ARMS: u32 = 0u;     // 10: a ring's mean, power, norm, and whether it has them
const TABLE_USUAL: u32 = 10u;   // 20: the lane's mean
const TABLE_HOLD: u32 = 30u;    // 20: scale on the arms, between them
const TABLE_MEAN: u32 = 50u;    // 20: painted young, old
const TABLE_COLOUR: u32 = 70u;  // 6: shift on the arms, between them
const TABLE_BAR: u32 = 76u;     // 20: the painted bar's dust scale
const TABLE_MAX: u32 = 96u;     // 1: the brightest dust, old, young and line light
const TABLE_UNIT: u32 = 97u;    // 1: the measured rings' units in the channels'
const TABLE_OWN: u32 = 98u;     // 96: the channels' own means by ring
