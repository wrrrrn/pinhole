import { EventBus } from '../utils/event-bus.js';
import { UIComponent, IUIComponentElements } from './core/ui-component.js';
import { Timer } from '../core/timer.js';
import { AppEvents, TimerState, TimerTickPayload, TimerDurationPayload } from '../constants/app-events.js';
import { TIMER_SELECTORS } from '../constants/app-selectors.js';

console.log('[TimerUI] Initialized TIMER_SELECTORS from app-selectors.ts:', JSON.stringify(TIMER_SELECTORS, null, 2)); // DEBUG

export interface ITimerUIElements extends IUIComponentElements {
  display: HTMLDivElement | null;
  digits: HTMLSpanElement | null;
  originalDurationValueDisplay: HTMLSpanElement | null;
  timerStartButton: HTMLButtonElement | null;
  timerPauseButton: HTMLButtonElement | null;
  resetButton: HTMLButtonElement | null;
}

export class TimerUI extends UIComponent<ITimerUIElements> {
  private timer: Timer;

  constructor(
    rootElement: HTMLElement,
    eventBus: EventBus,
    timer: Timer // Instance of the core Timer class
  ) {
    super(rootElement, eventBus);
    this.timer = timer;
  }

  protected _queryElements(): void {
    this.elements.display = this.querySelector<HTMLDivElement>(TIMER_SELECTORS.DISPLAY);
    this.elements.digits = this.querySelector<HTMLSpanElement>(TIMER_SELECTORS.DIGITS);
    this.elements.originalDurationValueDisplay = this.querySelector<HTMLSpanElement>(TIMER_SELECTORS.ORIGINAL_DURATION_VALUE);
    this.elements.timerStartButton = this.querySelector<HTMLButtonElement>(TIMER_SELECTORS.TIMER_START_BUTTON);
    this.elements.timerPauseButton = this.querySelector<HTMLButtonElement>(TIMER_SELECTORS.TIMER_PAUSE_BUTTON);
    this.elements.resetButton = this.querySelector<HTMLButtonElement>(TIMER_SELECTORS.TIMER_RESET_BUTTON);

    // Specific checks for essential elements
    if (!this.elements.display) console.warn(`[TimerUI] Element for 'display' with selector '${TIMER_SELECTORS.DISPLAY}' not found.`);
    if (!this.elements.digits) console.warn(`[TimerUI] Element for 'digits' with selector '${TIMER_SELECTORS.DIGITS}' not found.`);
    if (!this.elements.originalDurationValueDisplay) console.warn(`[TimerUI] Element for 'originalDurationValueDisplay' with selector '${TIMER_SELECTORS.ORIGINAL_DURATION_VALUE}' not found.`);
    if (!this.elements.timerStartButton) console.warn(`[TimerUI] Element for 'timerStartButton' with selector '${TIMER_SELECTORS.TIMER_START_BUTTON}' not found.`);
    if (!this.elements.timerPauseButton) console.warn(`[TimerUI] Element for 'timerPauseButton' with selector '${TIMER_SELECTORS.TIMER_PAUSE_BUTTON}' not found.`);
    if (!this.elements.resetButton) console.warn(`[TimerUI] Element for 'resetButton' with selector '${TIMER_SELECTORS.TIMER_RESET_BUTTON}' not found.`);
  }

  protected _bindInternalEventListeners(): void {
    if (this.elements.timerStartButton) {
      this.elements.timerStartButton.addEventListener('click', this.handleTimerStartClick);
    } else {
      console.warn('[TimerUI] timerStartButton not found, cannot bind click listener.');
    }
    if (this.elements.timerPauseButton) {
      this.elements.timerPauseButton.addEventListener('click', this.handleTimerPauseClick);
    } else {
      console.warn('[TimerUI] timerPauseButton not found, cannot bind click listener.');
    }
    if (this.elements.resetButton) {
      this.elements.resetButton.addEventListener('click', this.handleResetClick);
    } else {
      console.warn('[TimerUI] resetButton not found, cannot bind click listener.');
    }
  }

  protected _bindAppEventListeners(): void {
    this.subscribe(AppEvents.TIMER_TICK, (payload: TimerTickPayload) => this.handleTimerTick(payload));
    this.subscribe(AppEvents.TIMER_DURATION_SET, (payload: TimerDurationPayload) => this.handleDurationSet(payload));
    // Listen for general timer configuration changes, which includes wake lock status and timer status changes
    this.subscribe(AppEvents.TIMER_CONFIG_UPDATED, (state: TimerState) => this.handleTimerStateChange(state));
    this.subscribe(AppEvents.TIMER_STARTED, () => this.handleTimerStateChange(this.timer.getState()));
    this.subscribe(AppEvents.TIMER_PAUSED, () => this.handleTimerStateChange(this.timer.getState()));
    this.subscribe(AppEvents.TIMER_RESUMED, () => this.handleTimerStateChange(this.timer.getState()));
    this.subscribe(AppEvents.TIMER_STOPPED, () => this.handleTimerStateChange(this.timer.getState()));
    this.subscribe(AppEvents.TIMER_FINISHED, () => this.handleTimerStateChange(this.timer.getState()));
  }

  // Renamed from _updateStartStopPauseButton
  private _updateButtonStates(): void {
    if (!this.elements.timerStartButton || !this.elements.timerPauseButton || !this.elements.resetButton) return;

    const state = this.timer.getState();

    // Start Button
    this.elements.timerStartButton.disabled = state.isRunning || state.totalSeconds === 0;

    // Stop (Pause) Button
    this.elements.timerPauseButton.disabled = !state.isRunning;

    // RESET Button
    // Enabled if a duration has been set AND (it's running OR paused OR has finished and remaining is not equal to total)
    // Disabled if no duration ever set OR (it's stopped AND not paused AND remaining is equal to total - i.e., perfectly reset or pristine)
    const canReset = state.totalSeconds > 0 && 
                     (state.isRunning || state.isPaused || state.remainingSeconds < state.totalSeconds);
    this.elements.resetButton.disabled = !canReset;
  }

  private _updateOriginalDurationDisplay(): void {
    if (!this.elements.originalDurationValueDisplay) return;

    const totalSeconds = this.timer.getState().totalSeconds;
    if (totalSeconds > 0) {
      this.elements.originalDurationValueDisplay.textContent = this.timer.getFormattedTime(totalSeconds);
    } else {
      this.elements.originalDurationValueDisplay.textContent = 'N/A';
    }
  }

  protected _render(): void {
    const state = this.timer.getState();
    console.log('[TimerUI._render] state.formattedTime:', state.formattedTime, 'Current timer remainingSeconds:', this.timer.getState().remainingSeconds);

    if (this.elements.digits) { 
      this.elements.digits.textContent = state.formattedTime;
    }

    this._updateButtonStates();
    this._updateOriginalDurationDisplay();
  }

  private handleTimerStartClick = (): void => {
    console.log('[TimerUI] handleTimerStartClick invoked.'); // DEBUG

    // --- Add flash effect ---
    if (this.elements.display) {
      this.elements.display.classList.add('timer-display--flash');
      setTimeout(() => {
        if (this.elements.display) { // Check again in case element is gone
          this.elements.display.classList.remove('timer-display--flash');
        }
      }, 800); // Flash duration: 800ms
    }
    // --- End flash effect ---

    const state = this.timer.getState();
    if (state.isPaused) {
      this.timer.resume();
    } else {
      this.timer.start(); // For starting when stopped, finished, or never started
    }
  }

  private handleTimerPauseClick = (): void => {
    console.log('[TimerUI] handleTimerPauseClick invoked.'); // DEBUG
    this.timer.pause();
  }

  private handleResetClick = (): void => {
    console.log('[TimerUI] handleResetClick invoked.'); // DEBUG
    this.timer.reset();
    
    // Immediately update the display to show original duration after reset
    const state = this.timer.getState();
    if (this.elements.digits && state.totalSeconds > 0) {
      this.elements.digits.textContent = this.timer.getFormattedTime(state.totalSeconds);
    }
    this._updateButtonStates();
  }

  private handleTimerTick = (payload: TimerTickPayload): void => {
    console.log('[TimerUI.handleTimerTick] payload.remainingSeconds:', payload.remainingSeconds);
    if (this.elements.digits) { 
      const formattedTimeFromTick = this.timer.getFormattedTime(payload.remainingSeconds);
      console.log('[TimerUI.handleTimerTick] Setting display to:', formattedTimeFromTick);
      this.elements.digits.textContent = formattedTimeFromTick;
    }
  }

  private handleTimerStateChange = (state: TimerState): void => {
    // This is called by various timer events. _render will update everything.
    this._render();
  }
  
  private handleDurationSet = (payload: TimerDurationPayload): void => {
    // Duration set might imply a need to re-render if UI shows total duration
    // Or if start button enablement depends on totalSeconds > 0
    // The main time display should reflect the new total duration until timer starts
    if (this.elements.digits) {
      this.elements.digits.textContent = this.timer.getFormattedTime(payload.durationSeconds);
    }
    this._render(); 
  }

  public setExposureTime(seconds: number): void {
    console.log('[TimerUI.setExposureTime] Received seconds:', seconds);
    this.timer.setDuration(seconds);
    // _render() will be called via the TIMER_DURATION_SET event chain, 
    // so no explicit call to _update methods here is needed.
  }

  public destroy(): void {
    if (this.elements.timerStartButton) {
      this.elements.timerStartButton.removeEventListener('click', this.handleTimerStartClick);
    }
    if (this.elements.timerPauseButton) {
      this.elements.timerPauseButton.removeEventListener('click', this.handleTimerPauseClick);
    }
    if (this.elements.resetButton) {
      this.elements.resetButton.removeEventListener('click', this.handleResetClick);
    }
    super.destroy();
  }
}
