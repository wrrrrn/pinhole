/**
 * Rams-Edition UICoordinator module for the Pinhole Photography Assistant
 * Implements Dieter Rams' principles of "less, but better"
 */

// Core TS Modules (compiled to build_ts)
import { Camera } from '../core/camera.js';
import { Film } from '../core/film.js'; // NEW TS Film
import { LightMeter } from '../core/light-meter/light-meter.js';
import { Exposure, IExposureCalculationData } from '../core/exposure.js'; // NEW - only need Exposure class and its data interfaces
import { CoreLightValues } from '../core/light-meter/core-light-values.js';
import { CameraMeter } from '../core/light-meter/camera-meter.js';
import { MeteringMode, ValueSource } from '../core/light-meter/interfaces/core-light-values.interface.js';

// Utilities
import Storage from '../utils/storage.js';

// Import CoreLightValues and ScenarioProvider
import { ScenarioProvider } from '../core/light-meter/scenario-provider.js'; // Corrected import, kept in case ScenarioProvider type is used elsewhere

// Camera adapter to make TypeScript Camera compatible with CameraUI's ICamera interface
interface ICamera {
  focalLength: number;
  pinholeDiameter: number;
  fStop: number;
  setFocalLength: (length: number) => void;
  setPinholeDiameter: (diameter: number) => void;
}

class CameraAdapter implements ICamera {
  constructor(private camera: Camera) {}
  
  get focalLength(): number {
    return this.camera.getFocalLength();
  }
  
  get pinholeDiameter(): number {
    return this.camera.getPinholeDiameter();
  }
  
  get fStop(): number {
    return this.camera.getFStop();
  }
  
  setFocalLength(length: number): void {
    this.camera.setFocalLength(length);
  }
  
  setPinholeDiameter(diameter: number): void {
    this.camera.setPinholeDiameter(diameter);
  }
}

// Core TS Modules (compiled to build_ts)
import { Timer } from '../core/timer.js';
import { EventBus } from '../utils/event-bus.js';
import { AppEvents } from '../constants/app-events.js';
import { SELECTORS } from '../constants/selectors.js';

// UI TS Components (compiled to build_ts/ui/...)
import { CameraUI } from './camera/camera-ui.js';
import { FilmUI } from './film/film-ui.js';
import { TimerUI } from './timer-ui.js';
import { LightMeterUI } from './light-meter/light-meter-ui.js';
import { ExposureUI, ExposureUIProps } from './exposure/exposure-ui.js';

// Interfaces
interface Emitter {
  on(event: string, callback: (...args: any[]) => void): void;
  // off(event: string, callback: (...args: any[]) => void): void;
  // emit(event: string, ...args: any[]): void;
}

interface UICoordinatorDependencies {
  camera?: Camera; // Use concrete Camera class (from TS)
  film?: Film;     // Use concrete Film class (from TS)
  lightMeter?: LightMeter; // Use concrete LightMeter class (from TS)
  exposure?: Exposure;
  timer?: Timer;
  eventBus?: EventBus;
}

interface UICoordinatorElements {
  activateCamera: HTMLButtonElement | null;
  videoPreview: HTMLVideoElement | null;
  switchCamera: HTMLButtonElement | null;
  cameraFeedCanvas: HTMLCanvasElement | null;
  notificationContainer: HTMLElement | null;
  notificationMessage: HTMLElement | null;
  evLevelIndicator: HTMLElement | null; // Added for EV color indication
  exposureContainer: HTMLElement | null; // Added for ExposureUI root
  // Placeholders for elements mentioned in handleCameraPreviewClick / not in original elements list
  meterMethodRadios?: NodeListOf<HTMLInputElement> | null; // Example: document.querySelectorAll('input[name="meter-method"]')
  evInput?: HTMLInputElement | null;                     // Example: document.querySelector('#ev-input')
  evOutput?: HTMLElement | null;                       // Example: document.querySelector('#ev-output')
}

// Define payload interfaces for events if not already globally available
interface FilmReciprocityProfileChangedPayload {
  profileName: string;
  // Add other relevant properties if the event carries more data, e.g.:
  // oldProfileName?: string;
  // filmId?: string;
}

interface LightMeterBuiltInReadingPayload {
  lux: number;
}

// For EXPOSURE_CALCULATED, we'll use IExposureCalculationData from exposure.ts
// but we need to import it. Assuming exposure.ts exports it.
// If IExposureCalculationResult is the actual payload, we'd use that.
// For now, let's assume the relevant part is IExposureCalculationData for the success case.

// Payloads for internal module events (Camera.js, Film.js)
interface CameraSettingsChangedPayload {
  fStop?: number;
  pinholeDiameter?: number;
  focalLength?: number;
}

interface FilmSettingsChangedPayload {
  iso?: number;
  reciprocityProfileName?: string; // Matches typical structure
}

// Payloads for AppEvents from EventBus
interface LightMeterEvChangedPayload {
  ev: number;
  source: ValueSource; // Assuming source is part of the payload
}

interface LightMeterLuxChangedPayload {
  lux: number;
  source: ValueSource; // Assuming source is part of the payload
}

interface LightMeterModeChangedPayload {
  mode: MeteringMode;
  oldMode?: MeteringMode;
  source: ValueSource; // Assuming source is part of the payload
}

interface LightMeterCameraStreamErrorPayload {
  error: Error;
}

interface ExposureCalculatedPayload extends IExposureCalculationData {
  // IExposureCalculationData already includes meteredSeconds, adjustedSeconds, etc.
  // This interface can be extended if UICoordinator needs additional properties specific to its handling
}

class UICoordinator {
  private camera: Camera; // Use concrete Camera class
  private film: Film;     // Use concrete Film class (TS version)
  private lightMeter: LightMeter; // Use concrete LightMeter class (TS version)
  private exposure: Exposure; // Type is now the new TS Exposure class
  private timer: Timer;
  private eventBus: EventBus;

  private cameraUI: CameraUI | null;
  private filmUI: FilmUI | null;
  private lightMeterUI: LightMeterUI | null;
  private timerUI: TimerUI | null;
  private exposureUI: ExposureUI | null = null; // Made nullable and initialized

  private elements: UICoordinatorElements;
  private currentEVValue?: number;

  constructor(dependencies: UICoordinatorDependencies = {}) {
    this.eventBus = dependencies.eventBus || new EventBus();

    // Instantiate core modules
    this.camera = dependencies.camera || new Camera(this.eventBus, Storage); // Camera is TS
    this.film = dependencies.film || new Film(this.eventBus); // Uses new TS Film

    // Use the lightMeter from dependencies if provided, otherwise create a new one
    if (dependencies.lightMeter) {
      this.lightMeter = dependencies.lightMeter;
    } else {
      // Only create CoreLightValues and CameraMeter if we need to create a new LightMeter
      const coreLightValues = new CoreLightValues(this.eventBus); 
      const cameraMeter = new CameraMeter(this.eventBus);
      this.lightMeter = new LightMeter(
        this.eventBus,
        coreLightValues, 
        undefined, // scenarioProvider - will use getInstance() internally
        cameraMeter 
      );
    }

    this.exposure = dependencies.exposure || new Exposure(this.camera, this.film, this.lightMeter, this.eventBus); // Uses new TS Exposure
    this.timer = dependencies.timer || new Timer(this.eventBus); // Timer is TS

    const cameraContainerElement = document.querySelector<HTMLElement>(SELECTORS.CAMERA.CONTAINER);
    if (cameraContainerElement) {
      this.cameraUI = new CameraUI(cameraContainerElement, this.eventBus, new CameraAdapter(this.camera));
    } else {
      console.error(`Camera container (${SELECTORS.CAMERA.CONTAINER}) not found for CameraUI initialization.`);
      this.cameraUI = null;
    }

    const filmContainerElement = document.querySelector<HTMLElement>(SELECTORS.FILM.CONTAINER);
    if (filmContainerElement) {
      this.filmUI = new FilmUI(filmContainerElement, this.eventBus, this.film);
    } else {
      console.error(`Film container (${SELECTORS.FILM.CONTAINER}) not found for FilmUI initialization.`);
      this.filmUI = null;
    }

    // Instantiate LightMeterUI
    const lightMeterContainer = document.querySelector<HTMLElement>(SELECTORS.LIGHT_METER.CONTAINER); // Corrected selector
    if (lightMeterContainer) {
      this.lightMeterUI = new LightMeterUI(this.eventBus, this.lightMeter, lightMeterContainer); // Corrected argument order
      this.lightMeterUI.initialize(); // Initialize the UI
    } else {
      console.error(`LightMeterUI container (${SELECTORS.LIGHT_METER.CONTAINER}) not found.`); // Corrected selector
      this.lightMeterUI = null;
    }

    const timerContainerElement = document.querySelector<HTMLElement>(SELECTORS.TIMER.CONTAINER);
    if (timerContainerElement) {
      this.timerUI = new TimerUI(timerContainerElement, this.eventBus, this.timer); 
    } else {
      console.error(`Timer container (${SELECTORS.TIMER.CONTAINER}) not found for TimerUI initialization.`);
      this.timerUI = null; 
    }

    const exposureContainerElement = document.querySelector<HTMLElement>(SELECTORS.EXPOSURE.CONTAINER);

    // Instantiate ExposureUI
    if (exposureContainerElement && this.exposure) { // Use this.exposure
      const exposureUIProps: ExposureUIProps = {
        rootElement: exposureContainerElement,
        eventBus: this.eventBus,
        exposureModule: this.exposure, // Use this.exposure
      };
      this.exposureUI = new ExposureUI(exposureUIProps);
      this.exposureUI.initialize(); // Initialize ExposureUI
    } else {
      console.error('UICoordinator: Exposure container or module not found, ExposureUI not initialized.');
      // this.exposureUI remains null as initialized
    }

    this.elements = {
      activateCamera: document.querySelector(SELECTORS.LIGHT_METER.BUILT_IN.ACTIVATE_BUTTON),
      videoPreview: document.querySelector(SELECTORS.LIGHT_METER.BUILT_IN.VIDEO) as HTMLVideoElement | null,
      switchCamera: document.querySelector(SELECTORS.LIGHT_METER.BUILT_IN.SWITCH_BUTTON) as HTMLButtonElement | null,
      cameraFeedCanvas: document.querySelector(SELECTORS.LIGHT_METER.BUILT_IN.CANVAS) as HTMLCanvasElement | null,
      notificationContainer: document.querySelector(SELECTORS.NOTIFICATION.CONTAINER) as HTMLElement | null,
      notificationMessage: document.querySelector(SELECTORS.NOTIFICATION.MESSAGE) as HTMLElement | null,
      evLevelIndicator: document.querySelector(SELECTORS.LIGHT_METER.EV_LEVEL_INDICATOR) as HTMLElement | null,
      exposureContainer: exposureContainerElement, // Assign the queried element
      evOutput: document.querySelector(SELECTORS.LIGHT_METER.EV_OUTPUT) as HTMLElement | null,
      // Query placeholders - replace with actual selectors if available in SELECTORS or use correct IDs/names
      meterMethodRadios: document.querySelectorAll<HTMLInputElement>('input[name="meter-method"]'), // Example selector
      evInput: document.querySelector<HTMLInputElement>('#ev-input'), // Example selector
    };
    
    this.bindEvents();
    this.initializeUI();
  }
  
  initializeUI(): void {
    this.camera.loadSavedSettings();
    this.film.loadSavedSettings();

    if (this.lightMeterUI) {
      this.lightMeterUI.initialize();
    }

    if (this.timerUI) {
      this.timerUI.initialize();
    }

    this.calculateExposureInRealTime();
    console.log('Pinhole UICoordinator Initialized (Rams Edition)');
  }

  bindEvents(): void {
    if (this.elements.activateCamera) {
      this.elements.activateCamera.addEventListener('click', () => {
        if (this.lightMeter.isCameraStreaming()) {
          this.lightMeter.stopCamera(); 
          if(this.elements.activateCamera) this.elements.activateCamera.textContent = 'Activate Camera';
          return;
        }

        // LightMeterUI will handle its own video element based on events from LightMeter
        if (this.lightMeterUI) { 
          this.lightMeter.startCamera(); 
          if(this.elements.activateCamera) this.elements.activateCamera.textContent = 'Deactivate Camera';
        } else {
          this.showNotification('LightMeterUI not initialized.', 'error');
        }
      });
    }
    if (this.elements.videoPreview) {
      this.elements.videoPreview.addEventListener('click', this.handleCameraPreviewClick.bind(this));
    }
    if (this.elements.switchCamera) {
        this.elements.switchCamera.addEventListener('click', () => {
          // this.lightMeter.switchCamera(this._handleBuiltInLightMeterReading); 
        });
    }

    this.eventBus.on(AppEvents.CAMERA_FSTOP_CHANGED, this.handleCameraChange);

    this.eventBus.on(AppEvents.FILM_ISO_CHANGED, this.handleFilmChange);
    this.eventBus.on(AppEvents.FILM_RECIPROCITY_PROFILE_CHANGED, this.handleFilmChange);

    this.eventBus.on(AppEvents.LIGHT_METER_CAMERA_STREAM_STOPPED, () => {
        if(this.elements.activateCamera) this.elements.activateCamera.disabled = false;
    });
    this.eventBus.on(AppEvents.LIGHT_METER_CAMERA_STREAM_ERROR, (payload: LightMeterCameraStreamErrorPayload) => { 
      console.error('Camera stream error:', payload.error);
      this.showNotification(`Camera error: ${payload.error.message}`, 'error');
      if(this.elements.activateCamera) this.elements.activateCamera.disabled = false;
      if(this.elements.switchCamera) this.elements.switchCamera.disabled = false; 
    });
    this.eventBus.on(AppEvents.LIGHT_METER_CAMERA_PERMISSION_DENIED, () => {
        if(this.elements.activateCamera) this.elements.activateCamera.disabled = false;
        if(this.elements.switchCamera) this.elements.switchCamera.disabled = true;
    });

    this.eventBus.on(AppEvents.LIGHT_METER_CAMERA_STREAM_STARTED, () => {
      if(this.elements.activateCamera) this.elements.activateCamera.disabled = true;
      if(this.elements.switchCamera) this.elements.switchCamera.disabled = false;
    });

    this.eventBus.on(AppEvents.LIGHT_METER_LUX_CHANGED, (payload: LightMeterLuxChangedPayload) => { 
      // If Lux changes directly (e.g. manual input mode, or external sensor not via built-in camera)
      // We might want to update currentEVValue based on this lux if not in camera mode
      // For now, just recalculate exposure. The LightMeter itself should emit EV_CHANGED if this lux implies an EV change.
      this.calculateExposureInRealTime();
    });

    this.eventBus.on(AppEvents.LIGHT_METER_EV_CHANGED, (payload: LightMeterEvChangedPayload) => {
      this.currentEVValue = payload.ev; // Update currentEVValue
      // LightMeterUI will listen for LIGHT_METER_EV_CHANGED on the eventBus and update itself.
      // No direct call to lightMeterUI.updateEV() is needed here.
      if (typeof this.currentEVValue === 'number') { // Check if currentEVValue is a valid number
        this.updateEVLevelIndicator(this.currentEVValue);
      }
      this.calculateExposureInRealTime();
    });

    this.eventBus.on(AppEvents.LIGHT_METER_MODE_CHANGED, (payload: LightMeterModeChangedPayload) => { 
      console.log('[UICoordinator] Light meter mode changed:', payload.mode, 'from', payload.oldMode, 'source:', payload.source);
      // Potentially more UI updates needed based on mode change
    });

    this.eventBus.on(AppEvents.EXPOSURE_CALCULATED, (payload: ExposureCalculatedPayload) => {
      console.log('[UICoordinator] Received AppEvents.EXPOSURE_CALCULATED. Payload:', payload);
      // The ExposureUI component now listens to this event directly and updates itself.
      // However, the UICoordinator might still need to react to it for other purposes,
      // like setting the timer.
      if (this.timerUI && payload && (typeof payload.adjustedSeconds === 'number' || typeof payload.meteredSeconds === 'number')) {
        console.log('[UICoordinator] timerUI is initialized. Calling timerUI.setExposureTime with adjustedSeconds:', payload.adjustedSeconds, 'or meteredSeconds:', payload.meteredSeconds);
        this.timerUI.setExposureTime(payload.adjustedSeconds ?? payload.meteredSeconds ?? 0);
      } else {
        console.warn('[UICoordinator] Conditions not met to set timer exposure time.');
        if (!this.timerUI) {
          console.warn('[UICoordinator] Reason: timerUI is not initialized. Check if #timer-module exists in HTML and if TimerUI was instantiated correctly in initializeUI.');
        }
        if (!payload) {
          console.warn('[UICoordinator] Reason: Payload for EXPOSURE_CALCULATED is missing.');
        }
        if (payload && !(typeof payload.adjustedSeconds === 'number' || typeof payload.meteredSeconds === 'number')) {
          console.warn('[UICoordinator] Reason: payload.adjustedSeconds or payload.meteredSeconds is not a number. Actual payload:', payload);
        }
      }
    });
  }

  private handleCameraChange = (): void => {
    console.log('[UICoordinator] Camera settings changed, recalculating exposure.');
    this.exposure.calculate(); // Recalculate exposure
  };

  private handleFilmChange = (): void => {
    console.log('[UICoordinator] Film settings changed, recalculating exposure.');
    this.exposure.calculate(); // Recalculate exposure
  };

  handleReciprocityProfileChange(payload: FilmReciprocityProfileChangedPayload): void {
    // FilmUI is responsible for updating the graph itself.
    // UICoordinator only needs to recalculate exposure if necessary.
    this.calculateExposureInRealTime();
  }

  handleCameraPreviewClick(event?: MouseEvent): void {
    if (typeof this.currentEVValue === 'undefined') {
      console.warn('[UICoordinator.handleCameraPreviewClick] currentEVValue is undefined.');
      return;
    }
    
    const evValue = this.currentEVValue;
    
    this.lightMeter.stopCamera().then(() => {
      // Update the mode and value display elements
      // Set the light meter to EV mode and update with the captured value
      this.lightMeter.setMode(MeteringMode.EV, ValueSource.ManualInput); 
      this.lightMeter.setEV(evValue, ValueSource.CameraSensor); 

      // Update UI to reflect EV input mode
      if (this.elements.meterMethodRadios) {
        this.elements.meterMethodRadios.forEach(radio => {
          if (radio.value === 'ev') {
            radio.checked = true;
          }
        });
      }
      
      // this.showActiveMeterInputGroup('ev'); // This method was not defined in original ui.js
      console.warn('[UICoordinator.handleCameraPreviewClick] showActiveMeterInputGroup method is not implemented.');

      if (this.elements.evOutput) {
        this.elements.evOutput.textContent = evValue.toString();
      }
      if (this.elements.evInput) { // Added null check for evInput
        const targetValue = parseFloat(this.elements.evInput.value);
        if (!isNaN(targetValue)) {
          // TODO: Determine appropriate ValueSource based on context
          this.lightMeter.setEV(targetValue, ValueSource.ManualInput); 
        }
      }
      this.updateEVLevelIndicator(evValue); 
      
      this.showNotification(`Captured EV: ${evValue} from camera`);
      this.calculateExposureInRealTime();
    });
  }

  // Placeholder for a method that was called but not defined in the original ui.js
  private updateEVLevelIndicator(ev: number): void {
    if (this.elements.evLevelIndicator) {
      this.elements.evLevelIndicator.style.backgroundColor = this.getEVColor(ev);
      // If the indicator itself should also display the EV text, you might add:
      // this.elements.evLevelIndicator.textContent = `EV ${ev.toFixed(1)}`;
      // However, this.elements.evOutput is typically used for the textual EV display.
    }
  }

  calculateExposureInRealTime(): void {
    if (!this.camera || !this.film || !this.lightMeter || !this.exposure) {
      console.warn('UICoordinator: Missing core components for exposure calculation.');
      return;
    }
    
    const result = this.exposure.calculate(); 
    
    if (result.status === 'error') {
      this.showNotification(`Error: ${result.message || 'Unknown calculation error'}`, 'error');
      return;
    }
    
    if (!result.data) {
      this.showNotification('Error: Calculation successful but no data returned.', 'error');
      return;
    }

    // ExposureUI now listens to AppEvents.EXPOSURE_CALCULATED and updates itself.
    // The Exposure module itself emits this event within its calculate method.
  }

  getEVColor(ev: number): string {
    if (ev <= -2) return '#4A00E0'; 
    if (ev <= 0) return '#8E2DE2'; 
    if (ev <= 2) return '#0072ff'; 
    if (ev <= 4) return '#00c6ff'; 
    if (ev <= 6) return '#00D0A0'; 
    if (ev <= 8) return '#90D900'; 
    if (ev <= 10) return '#F2E300'; 
    if (ev <= 12) return '#FFC400'; 
    if (ev <= 14) return '#FF8000'; 
    if (ev <= 16) return '#FF4000'; 
    return '#F00000';     
  }

  showNotification(message: string, type: 'info' | 'error' | 'warning' = 'info', duration: number = 3000): void {
    let notificationEl = document.getElementById('notification-message');
    
    if (!notificationEl) {
      notificationEl = document.createElement('div');
      notificationEl.id = 'notification-message';
      // Consider appending to a more specific container if available, e.g., this.elements.notificationContainer
      document.body.appendChild(notificationEl);
    }
    
    notificationEl.textContent = message;
    notificationEl.className = `notification-message ${type}`;
    
    setTimeout(() => {
      if (notificationEl) notificationEl.className = 'notification-message';
    }, duration);
  }

  // private _handleExposureCalculated(payload: ExposureCalculatedPayload): void {
  //   // Payload is now directly the ExposureCalculatedPayload, not nested under 'data'
  //   if (this.timerUI && payload && (typeof payload.adjustedSeconds === 'number' || typeof payload.meteredSeconds === 'number')) {
  //     this.timerUI.setExposureTime(payload.adjustedSeconds ?? payload.meteredSeconds ?? 0);
  //   }
  // }
}

export { UICoordinator }; 

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  console.log('[UICoordinator] DOM loaded, initializing...');
  const coordinator = new UICoordinator();
  console.log('[UICoordinator] Initialization complete');
});
