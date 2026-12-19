import { AudioManager } from '../audio/AudioManager';
import { CONFIG } from '../config';
import { LEVELS } from '../levels';
import { Renderer } from '../render/Renderer';
import { HUD } from '../ui/HUD';
import { Loading } from '../ui/Loading';
import { Clock } from './Clock';
import { Input } from './Input';
import { Simulation } from './StateMachine';

export class Game {
  private container: HTMLElement;
  private currentLevelIndex = 0;
  private sim: Simulation;
  private frameClock = new Clock();
  private input = new Input();
  private audio = new AudioManager();
  private loading = new Loading();
  private renderer: Renderer;
  private hud: HUD;
  private lastFrameTimeMs: number | null = null;
  private prevSteps = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    this.loading.begin(container);

    const initialLevel = LEVELS[this.currentLevelIndex].data;
    this.sim = new Simulation(initialLevel);
    this.renderer = new Renderer(container, initialLevel);
    this.hud = new HUD(container, LEVELS, {
      onRestart: () => this.restart(),
      onSelectLevel: (idx) => this.loadLevel(idx),
      onNextLevel: () => {
        const nextIdx = (this.currentLevelIndex + 1) % LEVELS.length;
        this.loadLevel(nextIdx);
      },
    });
    this.hud.setLevelIndex(this.currentLevelIndex);

    this.input.attach(
      window,
      () => {
        this.audio.unlockAndStart();
      },
      () => {
        this.restart();
      }
    );

    this.loading.finish();
  }

  public start(): void {
    requestAnimationFrame(this.loop);
  }

  public loadLevel(index: number): void {
    if (index < 0 || index >= LEVELS.length) {
      return;
    }
    this.currentLevelIndex = index;
    const levelData = LEVELS[index].data;
    this.renderer.dispose();
    this.renderer = new Renderer(this.container, levelData);
    this.sim = new Simulation(levelData);
    this.prevSteps = 0;
    this.hud.setLevelIndex(index);
  }

  public restart(): void {
    const levelData = LEVELS[this.currentLevelIndex].data;
    this.sim = new Simulation(levelData);
    this.prevSteps = 0;
  }

  private readonly loop = (nowMs: number): void => {
    if (this.lastFrameTimeMs === null) {
      this.lastFrameTimeMs = nowMs;
    }
    const deltaMs = nowMs - this.lastFrameTimeMs;
    this.lastFrameTimeMs = nowMs;

    const ticksToStep = this.frameClock.consumeFrameDelta(
      deltaMs,
      CONFIG.tickRate,
      CONFIG.maxTicksPerFrame
    );

    for (let i = 0; i < ticksToStep; i++) {
      const events = i === 0 ? this.input.flushEvents() : [];
      this.sim.stepTick(events);
      const state = this.sim.getState();
      if (state.steps < this.prevSteps) {
        this.prevSteps = state.steps;
      } else if (state.steps > this.prevSteps) {
        this.prevSteps = state.steps;
        this.audio.playStepVocal();
      }
      this.audio.setMovingState(state.sloth.phase === 'stepping' && !state.isFrozen);
    }

    const currentState = this.sim.getState();
    this.renderer.render(currentState);
    this.hud.update(currentState);

    requestAnimationFrame(this.loop);
  };
}
