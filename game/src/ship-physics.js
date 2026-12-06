// Thrust and drift for a mail tug with a cold hold and not much propellant.
// Nothing stops the ship but the brake burn, a planet, or a rock.

import { WORLD, windAt } from './world-data.js';

export function freshShip() {
  return {
    x: 430, y: 1040, vx: 26, vy: -14, angle: -0.5,
    propellant: 100, battery: 100, hull: 100,
    burning: false, braking: false, strandedFor: 0,
  };
}

const THRUST = 148;        // px/s^2 at full burn
const BURN_RATE = 4.6;     // propellant units per second of burn
const BRAKE_RATE = 3.4;

export function stepShip(ship, input, dt, events) {
  const speed = Math.hypot(ship.vx, ship.vy);
  ship.burning = false;
  ship.braking = false;

  let ax = 0, ay = 0;
  if (input.thrustX || input.thrustY) {
    const m = Math.hypot(input.thrustX, input.thrustY) || 1;
    ax = (input.thrustX / m) * THRUST;
    ay = (input.thrustY / m) * THRUST;
    ship.angle = Math.atan2(input.thrustY, input.thrustX);
  } else if (input.burnToward) {
    const dx = input.burnToward.x - ship.x, dy = input.burnToward.y - ship.y;
    const m = Math.hypot(dx, dy) || 1;
    ax = (dx / m) * THRUST; ay = (dy / m) * THRUST;
    ship.angle = Math.atan2(dy, dx);
  }

  if ((ax || ay) && ship.propellant > 0) {
    ship.vx += ax * dt; ship.vy += ay * dt;
    ship.propellant = Math.max(0, ship.propellant - BURN_RATE * dt);
    ship.burning = true;
  } else if (speed > 4) {
    // The tug noses along its drift when the engine is quiet.
    const want = Math.atan2(ship.vy, ship.vx);
    let diff = want - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += diff * Math.min(1, dt * 2.2);
  }

  if (input.brake && speed > 6 && ship.propellant > 0) {
    const cut = Math.min(speed, 120 * dt);
    ship.vx -= (ship.vx / speed) * cut;
    ship.vy -= (ship.vy / speed) * cut;
    ship.propellant = Math.max(0, ship.propellant - BRAKE_RATE * dt);
    ship.braking = true;
  }

  // Solar wind is free velocity, if you planned the route to use it.
  const wind = windAt(ship.x, ship.y);
  ship.vx += wind.x * dt; ship.vy += wind.y * dt;
  ship.inWind = Math.hypot(wind.x, wind.y) > 7;

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(WORLD.w - 40, ship.x));
  ship.y = Math.max(40, Math.min(WORLD.h - 40, ship.y));

  // Battery trickles back from the solar sail; scans spend it in lumps.
  ship.battery = Math.min(100, ship.battery + dt * 2.6);

  if (ship.propellant <= 0 && Math.hypot(ship.vx, ship.vy) < 9) {
    ship.strandedFor += dt;
    if (ship.strandedFor > 3) events.push({ type: 'stranded' });
  } else {
    ship.strandedFor = 0;
  }
  return ship;
}

// Rocks and planet rims: bounce, scrape the hull, shake the camera.
export function collideShip(ship, colonies, rocks, events) {
  for (const c of colonies) {
    const dx = ship.x - c.x, dy = ship.y - c.y;
    const d = Math.hypot(dx, dy), min = c.r + 20;
    if (d < min && d > 0.01) {
      ship.x = c.x + (dx / d) * min;
      ship.y = c.y + (dy / d) * min;
      const into = (ship.vx * dx + ship.vy * dy) / d;
      if (into < -55) {
        ship.hull = Math.max(0, ship.hull - Math.round((-into - 40) / 6));
        events.push({ type: 'scrape', hard: -into > 130 });
      }
      if (into < 0) {
        ship.vx -= 1.55 * into * (dx / d);
        ship.vy -= 1.55 * into * (dy / d);
      }
    }
  }
  for (const rock of rocks) {
    const dx = ship.x - rock.x, dy = ship.y - rock.y;
    const d = Math.hypot(dx, dy), min = rock.r + 15;
    if (d < min && d > 0.01) {
      ship.x = rock.x + (dx / d) * min;
      ship.y = rock.y + (dy / d) * min;
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 85) {
        ship.hull = Math.max(0, ship.hull - Math.round((speed - 70) / 7));
        events.push({ type: 'scrape', hard: speed > 150 });
      }
      ship.vx = (dx / d) * speed * 0.45;
      ship.vy = (dy / d) * speed * 0.45;
    }
  }
}
