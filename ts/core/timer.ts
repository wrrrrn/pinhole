import { EventBus, EventName } from '../utils/event-bus.js';
import { AppEvents, TimerState, TimerTickPayload, TimerDurationPayload } from '../constants/app-events.js';
import TimeFormat from '../utils/time-format.js';

const PINHOLE_TIMER_SETTINGS_KEY = 'pinholeTimerSettings';

export interface TimerConfig {
  initialDurationSeconds?: number;
  isWakeLockEnabled?: boolean;
}

export class Timer {
  private totalSeconds: number = 0;
  private formattedTotalSeconds: string = ''; // Added to store formatted total duration
  private remainingSeconds: number = 0;
  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private intervalId: number | null = null;
  private startTime: number | null = null;
  private expectedEndTime: number | null = null;
  private elapsedTimeSinceLastStart: number = 0;

  private wakeLockSentinel: WakeLockSentinel | null = null;
  public isWakeLockSupported: boolean = 'wakeLock' in navigator;
  public isWakeLockEnabled: boolean = false; // Default to false
  public isWakeLockActive: boolean = false;

  private eventBus: EventBus;

  private log = (message: string, ...optionalParams: any[]): void => {
    console.log(message, ...optionalParams);
  }

  constructor(eventBus: EventBus, initialDurationSeconds: number = 0) {
    this.eventBus = eventBus;
    this.totalSeconds = initialDurationSeconds > 0 ? initialDurationSeconds : 0;
    this.remainingSeconds = this.totalSeconds;
    this.formattedTotalSeconds = TimeFormat.formatTimer(this.totalSeconds); // Initialize formatted total time

    this.timerTick = this.timerTick.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
    if (this.isWakeLockSupported) {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  // --- Public API Methods ---
  public setDuration(seconds: number): void {
    this.log('[Timer.setDuration] Received seconds:', seconds); // Add this log
    if (seconds > 0) {
      this.totalSeconds = seconds;
      this.remainingSeconds = seconds;
      this.formattedTotalSeconds = TimeFormat.formatTimer(this.totalSeconds);
      this.log('[Timer.setDuration] Set this.remainingSeconds to:', this.remainingSeconds); // Add this log

      this.eventBus.emit(AppEvents.TIMER_DURATION_SET, { durationSeconds: this.totalSeconds } as TimerDurationPayload);
      this.eventBus.emit(AppEvents.TIMER_TICK, { 
        remainingSeconds: this.remainingSeconds, 
        totalSeconds: this.totalSeconds 
      } as TimerTickPayload);
    } else {
      console.warn('[Timer.setDuration] Received non-positive seconds or invalid value:', seconds); // Add this for else case
    }
  }

  /**
   * Starts the timer from its `totalSeconds` duration.
   * @returns True if the timer was successfully started, false otherwise (e.g., if already running).
   */
  public async start(): Promise<boolean> {
    if (this.isRunning) {
      console.info('[Timer.start] Timer is already running.');
      return false;
    }
    if (this.totalSeconds <= 0) {
      console.warn('[Timer.start] Timer duration must be greater than 0 to start.');
      return false;
    }

    this.isRunning = true;
    this.isPaused = false;
    this.remainingSeconds = this.totalSeconds;
    this.startTime = Date.now();
    this.expectedEndTime = this.startTime + this.totalSeconds * 1000;

    if (this.isWakeLockEnabled && this.isWakeLockSupported) {
      await this.acquireWakeLock();
    }

    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
    }
    this.intervalId = window.setInterval(this.timerTick, 1000);

    this.eventBus.emit(AppEvents.TIMER_STARTED, this.getState());
    return true;
  }

  public pause = (): boolean => {
    this.log(`[Timer.pause] Attempting to pause. INTERNAL CHECK: isRunning: ${this.isRunning}, isPaused: ${this.isPaused}`);
    this.log(`[Timer.pause] INTERNAL CHECK: this.eventBus.emit IS: ${String(this.eventBus.emit)}`);

    if (!this.isRunning || this.isPaused) {
        this.log(`[Timer.pause] Not running or already paused. No action taken.`);
        return false;
    }

    this.isRunning = false;
    this.isPaused = true;

    if (this.intervalId !== null) {
        clearInterval(this.intervalId);
        this.intervalId = null;
        this.log(`[Timer.pause] Interval cleared.`);
    }

    // Update elapsed time when pausing
    if (this.startTime) { // Check if startTime is not null
        this.elapsedTimeSinceLastStart += Date.now() - this.startTime;
        this.startTime = null; // Reset startTime as it's no longer "running" continuously
        this.log(`[Timer.pause] Updated elapsedTimeSinceLastStart: ${this.elapsedTimeSinceLastStart}ms`);
    }
    
    // No wake lock release here if isWakeLockEnabled is false by default

    this.log(`[Timer.pause] Timer paused. Emitting ${AppEvents.TIMER_PAUSED} with state:`, this.getState());
    this.eventBus.emit(AppEvents.TIMER_PAUSED, this.getState());
    return true;
  }

  /**
   * Resumes the timer from its current state.
   * If the timer was set but never started, this will start it.
   * @returns True if the timer was successfully resumed or started, false otherwise.
   */
  public async resume(): Promise<boolean> {
    if (this.isRunning) {
      this.log('[Timer.resume] Timer is already running.');
      return false;
    }

    // Case 1: Timer was set (has duration) but never started (isPaused is false, remaining is total)
    if (!this.isPaused && this.totalSeconds > 0 && this.remainingSeconds === this.totalSeconds) {
      this.log('[Timer.resume] Timer was not paused (likely never started). Starting timer instead.');
      return this.start(); // Delegate to start(), which is now async
    }

    // Case 2: Timer is genuinely paused
    if (this.isPaused && this.remainingSeconds > 0) {
      this.isPaused = false;
      this.isRunning = true;
      this.startTime = Date.now(); // New start time for this segment
      this.expectedEndTime = this.startTime + this.remainingSeconds * 1000;

      if (this.isWakeLockEnabled && !this.isWakeLockActive && this.isWakeLockSupported) {
        await this.acquireWakeLock();
      }

      if (this.intervalId !== null) { // Should have been cleared by pause, but defensive
        clearInterval(this.intervalId);
      }
      this.intervalId = window.setInterval(this.timerTick, 1000);

      this.eventBus.emit(AppEvents.TIMER_RESUMED, this.getState());
      this.log('[Timer.resume] Timer resumed.', this.getState());
      return true;
    }

    // Case 3: Cannot resume (e.g., already finished, or not paused and not in a startable state)
    if (this.remainingSeconds <= 0) {
      this.log('[Timer.resume] Timer has already finished or has no duration. Cannot resume.');
    } else {
      this.log('[Timer.resume] Timer is not paused or in a resumable state.');
    }
    return false;
  }

  public reset(): boolean {
    this.isRunning = false;
    this.isPaused = false;

    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.releaseWakeLock();

    this.remainingSeconds = this.totalSeconds;
    this.startTime = null;
    this.expectedEndTime = null;
    this.elapsedTimeSinceLastStart = 0;

    this.eventBus.emit(AppEvents.TIMER_RESET, this.getState());
    return true;
  }

  public setWakeLockEnabled(enabled: boolean): void {
    this.isWakeLockEnabled = enabled;

    if (enabled && this.isRunning) {
      this.acquireWakeLock();
    } else if (!enabled) {
      this.releaseWakeLock();
    }
    this.eventBus.emit(AppEvents.TIMER_CONFIG_UPDATED, this.getState());
  }

  public getState(): TimerState {
    return {
      totalSeconds: this.totalSeconds,
      remainingSeconds: this.remainingSeconds,
      isRunning: this.isRunning,
      isPaused: this.isPaused,
      isWakeLockEnabled: this.isWakeLockEnabled,
      isWakeLockSupported: this.isWakeLockSupported,
      isWakeLockActive: !!this.wakeLockSentinel,
      formattedTime: this.getFormattedTime(),
      formattedTotalTime: this.formattedTotalSeconds, // Added formattedTotalTime
    };
  }

  public getFormattedTime(seconds?: number): string {
    const sec = typeof seconds === 'number' ? seconds : this.remainingSeconds;
    // For times less than 1 second, use formatTime which shows fractions
    if (sec < 1 && sec > 0) {
      return TimeFormat.formatTime(sec);
    }
    return TimeFormat.formatTimer(sec);
  }

  // --- Internal Logic Methods ---
  private timerTick(): void {
    if (this.expectedEndTime === null) {
      this.log('[Timer.timerTick] Error: expectedEndTime is null. Stopping timer.');
      this.isRunning = false;
      this.isPaused = false;
      if (this.intervalId !== null) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
      // Optionally emit TIMER_ERROR or a generic state update if needed
      this.eventBus.emit(AppEvents.TIMER_ERROR, { message: 'Timer encountered an internal error due to null expectedEndTime.' });
      this.releaseWakeLock(); // Ensure wake lock is released in error state too
      return;
    }

    const now: number = Date.now();
    const elapsed: number = now - (this.startTime ?? now); // Use now if startTime is null (should not happen if running)

    // Calculate drift
    const drift: number = elapsed - ((this.totalSeconds - this.remainingSeconds) * 1000);

    // Update remaining seconds based on expected end time to counter drift
    this.remainingSeconds = Math.max(0, Math.round((this.expectedEndTime - now) / 1000));

    if (this.remainingSeconds > 0) { // Only emit TICK if timer is still running with positive time
      this.eventBus.emit(AppEvents.TIMER_TICK, {
        remainingSeconds: this.remainingSeconds,
        totalSeconds: this.totalSeconds,
      } as TimerTickPayload);
    } else { // remainingSeconds is 0 or less
      this.remainingSeconds = 0; // Ensure it's exactly 0 for the final state
      this.isRunning = false;
      this.isPaused = false;
      if (this.intervalId !== null) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
      this.eventBus.emit(AppEvents.TIMER_FINISHED, this.getState());
      this.releaseWakeLock();
    }
  }

  private async acquireWakeLock(): Promise<void> {
    if (!this.isWakeLockSupported || !this.isWakeLockEnabled || this.wakeLockSentinel) {
      return;
    }
    try {
      this.wakeLockSentinel = await navigator.wakeLock.request('screen');
      this.isWakeLockActive = true;
      this.log('Screen Wake Lock Acquired');
      this.wakeLockSentinel.onrelease = () => {
        this.log('Screen Wake Lock Released (e.g., by system or visibility change)');
        this.isWakeLockActive = false;
        this.eventBus.emit(AppEvents.TIMER_CONFIG_UPDATED, this.getState());
      };
    } catch (err: any) {
      this.isWakeLockActive = false;
      this.log(`Failed to acquire screen wake lock: ${err.name}, ${err.message}`);
    }
    this.eventBus.emit(AppEvents.TIMER_CONFIG_UPDATED, this.getState());
  }

  private releaseWakeLock(): void {
    if (this.wakeLockSentinel) {
      this.wakeLockSentinel.release()
        .then(() => {
          this.log('Screen Wake Lock Released (programmatically)');
        })
        .catch((err: any) => {
          this.log(`Failed to release screen wake lock: ${err.name}, ${err.message}`);
        });
      this.wakeLockSentinel = null;
      this.isWakeLockActive = false;
    }
  }

  private handleVisibilityChange = async (): Promise<void> => {
    if (this.isWakeLockSupported && this.isWakeLockEnabled && this.isRunning && document.visibilityState === 'visible') {
      await this.acquireWakeLock();
    } else if (document.visibilityState === 'hidden' && this.isWakeLockActive && this.wakeLockSentinel) {
      // Only release if active and sentinel exists
      this.releaseWakeLock();
    }
    this.eventBus.emit(AppEvents.TIMER_CONFIG_UPDATED, this.getState());
  }

  private timerComplete(): void {
    // TODO: Implement logic
    // TODO: Emit AppEvents.TIMER_FINISHED (if not handled by timerTick directly)
  }

  private loadSavedSettings(): void {
    // TODO: Implement logic
  }

  private saveSettings(): void {
    // TODO: Implement logic
  }

  public destroy(): void {
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
    }
    this.releaseWakeLock();
    this.log('Timer instance destroyed');
  }
}
