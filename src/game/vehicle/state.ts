export const vehiclePose = {
  x: 0,
  y: 1.1,
  z: 8,
  yaw: 0,
  speed: 0,
  steer: 0,
  throttle: 0,
  brake: 0,
  contacts: 0,
  resetVersion: 0,
  tick: 0,
  upY: 1,
  wheelTravel: [0.48, 0.48, 0.48, 0.48],
  wheelSpin: [0, 0, 0, 0],
};
let resetRequested = false;
export const recovery = {
  request() {
    resetRequested = true;
  },
  consume() {
    const value = resetRequested;
    resetRequested = false;
    return value;
  },
};
