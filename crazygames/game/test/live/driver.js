/* A SCRIPTED PLAYER IN NODE FOR THE LIVE PROBES: the park's loan (the
   drift build fully upgraded, as a player drives it in the park) driven
   by the park's own scripted hands (game/test/park/hands.js) along one
   of the park's own lines (game/test/park/lines.js), stepped by the
   game's own physics at its own rate. In Node the park is the one
   park/layout.js builds without a page (the playground's), which is
   where those lines were drawn; the poses are real driving either way.
   When a line is done the car is put back at the start and drives it
   again, so a session lasts as long as asked. */
import { createWorld, STEP } from '../../src/physics/world.js';
import { stepVehicle, bodyPoints } from '../../src/physics/vehicle.js';
import { freeGround } from '../../src/ground/source.js';
import { handlingFor, EASY } from '../../src/physics/profile.js';
import { loanTune } from '../../src/park/loan.js';
import { NEWPLAY } from '../../src/tune.js';
import { PARK, wallGap } from '../../src/park/layout.js';
import * as H from '../park/hands.js';
import { parkLines } from '../park/lines.js';
import { poseFlags } from '../../src/live/client.js';

export const LINES = ['tour', 'donut', 'eight', 'wall', 'slalom', 'open', 'gate'];
const ARGS = { donut: [3], eight: [2], wall: [2], open: [2], slalom: [], gate: [], tour: [] };

export function createDriver(lineName) {
  const ground = freeGround();
  const L = parkLines(PARK, H);
  const path = L[lineName](...(ARGS[lineName] || []));
  const tune = loanTune(handlingFor(NEWPLAY.LOAN.car, NEWPLAY.LOAN.up, EASY, true), NEWPLAY.LOAN, true);
  const world = createWorld(ground, { tune });
  const deps = { stepVehicle, STEP, bodyPoints, wallGap };
  let hands = H.createHands(deps, ground, path, {}), t = 0, laps = 0, stuck = 0;
  const car = world.car;
  return {
    world, STEP,
    get t() { return t; }, get laps() { return laps; },
    /* one physics step */
    step() {
      const inp = hands.input(world);
      world.stepWorld(inp);
      t += STEP;
      stuck = car.speed < 1 ? stuck + STEP : 0;
      if (hands.done || stuck > 4) { world.reset(); hands = H.createHands(deps, ground, path, {}); laps++; stuck = 0; }
    },
    /* the pose as the game hands it to the live client */
    pose() { return { x: car.x, z: car.z, yaw: car.yaw, speed: car.speed, slip: car.slip, steer: car.steer, flags: poseFlags(car) }; },
  };
}
