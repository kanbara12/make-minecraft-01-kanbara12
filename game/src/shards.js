// The run's score: starshards in hand, the light still left, hearts, and how full each of the two
// altars is. Nothing here touches the world or the screen; the isle's state is just these numbers.
import { ALTAR_NEED, HEART_MAX, LIGHT_START, SHARD_GOAL } from './config.js';

export function createShards() {
  const run = {
    shards: 0,
    hearts: HEART_MAX,
    light: LIGHT_START,
    altars: [0, 0],
    elapsed: 0,
  };

  function reset() {
    run.shards = 0;
    run.hearts = HEART_MAX;
    run.light = LIGHT_START;
    run.altars = [0, 0];
    run.elapsed = 0;
  }

  /** Pick up `n` starshards; returns how many actually fit in the pack. */
  function add(n) {
    const before = run.shards;
    run.shards = Math.min(SHARD_GOAL, run.shards + n);
    return run.shards - before;
  }

  /** Feed one altar from the pack; returns how many shards it took. */
  function deposit(side) {
    const room = ALTAR_NEED - run.altars[side];
    const taken = Math.min(room, run.shards);
    run.altars[side] += taken;
    run.shards -= taken;
    return taken;
  }

  /** Burn down the isle's light; true when it has gone out. */
  function drain(dt) {
    run.elapsed += dt;
    run.light = Math.max(0, run.light - dt);
    return run.light === 0;
  }

  /** Lose a heart; returns the hearts left. */
  function hurt() {
    run.hearts = Math.max(0, run.hearts - 1);
    return run.hearts;
  }

  const bothLit = () => run.altars[0] >= ALTAR_NEED && run.altars[1] >= ALTAR_NEED;

  /** The line the win screen shows under its title. */
  function summary() {
    const hearts = `${run.hearts} ${run.hearts === 1 ? 'heart' : 'hearts'}`;
    const seconds = Math.floor(run.elapsed);
    return `cleared with ${hearts} left · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} on the clock`;
  }

  return { run, reset, add, deposit, drain, hurt, bothLit, summary };
}
