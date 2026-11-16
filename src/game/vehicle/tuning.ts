/** SI units; vehicle forward is local -Z. */
export const vehicleTuning = {
  mass: 650,
  engineForce: 4600,
  reverseForce: 2600,
  maxSpeed: 30,
  maxReverseSpeed: 8,
  brakeImpulse: 24,
  rollingImpulse: 0.65,
  maxSteer: 0.52,
  highSpeedSteer: 0.19,
  steerResponse: 7,
  throttleResponse: 5,
  wheelRadius: 0.36,
  suspensionLength: 0.48,
  suspensionStiffness: 36,
  suspensionCompression: 4.4,
  suspensionRelaxation: 5,
  frictionSlip: 2.4,
  sideGrip: 1.15,
  angularDamping: 2.4,
  spawn: { x: 0, y: 1.1, z: 8 },
};
export const wheelMounts = [
  { x: -0.88, y: 0.05, z: -1.08 },
  { x: 0.88, y: 0.05, z: -1.08 },
  { x: -0.88, y: 0.05, z: 1.08 },
  { x: 0.88, y: 0.05, z: 1.08 },
];
