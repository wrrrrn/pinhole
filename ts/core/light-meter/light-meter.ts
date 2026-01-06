import { EventBus, EventName, IEventBus, EventCallback } from '../../utils/event-bus.js'; 
import { AppEvents } from '../../constants/app-events.js';

// Interfaces from the same module directory first
import { ICameraMeter, CameraMeterStatus } from './interfaces/camera-meter.interface.js';
import { IScenarioProvider } from './interfaces/scenario-provider.interface.js';
import { ScenarioProvider } from './scenario-provider.js';
import { ICoreLightValues, MeteringMode, ValueSource, CoreLightValuesEvents, ValueSetPayload, ModeChangedPayload, CalibrationChangedPayload } from './interfaces/core-light-values.interface.js';
import { ILightMeter, ILightMeterStatus, ILightMeterReadings, LightMeterStatus } from './interfaces/light-meter.interface.js';
import { ILightingCondition } from './interfaces/lighting-condition.interface.js';
import { IScenario } from './interfaces/scenario.interface.js';

/**
 * @file LightMeter Facade Implementation 
 */

export class LightMeter implements ILightMeter {
  public activeCondition: ILightingCondition | null = null;
  public activeScenario: IScenario | null = null;
  public cameraMeterStatus: CameraMeterStatus = CameraMeterStatus.Idle;
  public stream: MediaStream | null = null;

  private coreLightValues: ICoreLightValues;
  private cameraMeter: ICameraMeter | null = null;
  private scenarioProvider: IScenarioProvider;
  public readonly eventBus: IEventBus;
  private currentOverallState: LightMeterStatus = LightMeterStatus.Idle;
  private currentValueSource: ValueSource;
  private lastError: Error | null = null;
  private _wasSetFromScenario: boolean = false; // Flag to track if value was set from scenario
  private _skipConditionUpdate: boolean = false; // Flag to skip condition update during coarse adjustment

  constructor(
    eventBus: IEventBus,
    coreLightValuesInstance: ICoreLightValues,
    scenarioProviderInstance?: IScenarioProvider,
    cameraMeterInstance?: ICameraMeter
  ) {
    this.eventBus = eventBus;
    this.coreLightValues = coreLightValuesInstance;

    this.scenarioProvider = scenarioProviderInstance || ScenarioProvider.getInstance();

    if (cameraMeterInstance) {
      this.cameraMeter = cameraMeterInstance;
      this.cameraMeterStatus = this.cameraMeter.getStatus();
    } else {
      this.cameraMeterStatus = CameraMeterStatus.Idle;
    }

    // Initialize currentValueSource from CoreLightValues
    this.currentValueSource = this.coreLightValues.getValueSource();

    this._registerInternalListeners();

    // Initialize active condition and scenario based on current values
    const currentMode = this.coreLightValues.getMode();
    const currentValue = currentMode === MeteringMode.Lux ? this.coreLightValues.getLux() : this.coreLightValues.getEV();
    console.log(`[LightMeter] Initializing with mode: ${currentMode}, value: ${currentValue}`);
    this._updateActiveConditionAndScenario(currentValue, currentMode);

    this.currentOverallState = LightMeterStatus.Ready;
    this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
  }

  private _registerInternalListeners(): void {
    console.log(`[LightMeter] Registering listeners. this.eventBus:`, this.eventBus, `this.coreLightValues.eventBus:`, this.coreLightValues.eventBus, `Same?`, this.eventBus === this.coreLightValues.eventBus);
    
    this.coreLightValues.eventBus.on(
      CoreLightValuesEvents.VALUE_SET,
      (payload: ValueSetPayload) => {
        const { lux, ev, mode, source } = payload;
        this.currentValueSource = source; // Update current value source
        this.eventBus.emit(AppEvents.LIGHT_METER_LUX_CHANGED, { lux, ev, source });
        this.eventBus.emit(AppEvents.LIGHT_METER_EV_CHANGED, { lux, ev, source });
        this.eventBus.emit(AppEvents.LIGHT_METER_VALUE_SOURCE_CHANGED, { source });
        
        // Skip condition update if flag is set (during coarse adjustment)
        if (!this._skipConditionUpdate) {
          this._updateActiveConditionAndScenario(mode === MeteringMode.Lux ? lux : ev, mode);
        }
        
        this._wasSetFromScenario = payload.source === ValueSource.ScenarioPill || payload.source === ValueSource.Initialization; // Update flag based on source
        // If a value is set (e.g. manual input) and we are not in camera mode, ensure state is Ready.
        if (this.coreLightValues.getMode() !== MeteringMode.Camera && this.currentOverallState !== LightMeterStatus.Ready) {
          this.currentOverallState = LightMeterStatus.Ready;
          this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
        }
      }
    );

    console.log(`[LightMeter] About to register MODE_CHANGED listener on CoreLightValues eventBus`);
    console.log(`[LightMeter] Event name: ${CoreLightValuesEvents.MODE_CHANGED}`);
    this.coreLightValues.eventBus.on(
      CoreLightValuesEvents.MODE_CHANGED,
      async (payload: ModeChangedPayload) => { // Made async to handle start/stopCamera
        const { mode, oldMode, source } = payload;
        console.log(`[LightMeter] MODE_CHANGED received: mode=${mode}, oldMode=${oldMode}, source=${source}`);
        this.eventBus.emit(AppEvents.LIGHT_METER_MODE_CHANGED, { mode, source });
        console.log(`[LightMeter] Emitted LIGHT_METER_MODE_CHANGED`);

        if (mode === MeteringMode.Lux || mode === MeteringMode.EV) {
          this._updateActiveConditionAndScenario(mode === MeteringMode.Lux ? this.coreLightValues.getLux() : this.coreLightValues.getEV(), mode);
          if (oldMode === MeteringMode.Camera) {
            await this.stopCamera(); // stopCamera will set state to Ready
          } else if (this.currentOverallState !== LightMeterStatus.Ready) {
            this.currentOverallState = LightMeterStatus.Ready;
            this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
          }
        } else if (mode === MeteringMode.Camera) {
          console.log('[LightMeter] Mode changed to Camera. Current camera status:', this.cameraMeterStatus);
          console.log('[LightMeter] Current overall state:', this.currentOverallState);
          // Don't automatically start the camera - wait for user to click Start Camera button
          // Just set the state to Ready
          if (this.currentOverallState !== LightMeterStatus.Ready) {
            this.currentOverallState = LightMeterStatus.Ready;
            this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
          }
        }
      }
    );

    this.coreLightValues.eventBus.on(
      CoreLightValuesEvents.CALIBRATION_CHANGED,
      (payload: CalibrationChangedPayload) => {
        const { newK } = payload;
        this.eventBus.emit(AppEvents.LIGHT_METER_CALIBRATION_CONSTANT_CHANGED, { constant: newK });
        // Status object will pick up new constant via getStatus()
        this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() }); 
      }
    );

    // Listen to events from the CameraMeter instance itself (if it exists)
    if (this.cameraMeter) {
      // Handler for when the camera stream actually starts
      const _handleCameraStreamStarted = (payload: { stream: MediaStream }): void => {
        this.stream = payload.stream;
        this.cameraMeterStatus = CameraMeterStatus.Streaming; // Update local CameraMeter status cache
        this.currentOverallState = LightMeterStatus.Metering;
        this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
        this.eventBus.emit(AppEvents.LIGHT_METER_CAMERA_STREAM_STARTED, payload); // Re-emit for external listeners
      };
      this.cameraMeter.eventBus.on(AppEvents.INTERNAL_CAMERA_METER_STREAM_STARTED, _handleCameraStreamStarted);

      // Handler for when the camera stream stops for any reason (requested or unexpected)
      const _handleCameraStreamStopped = (): void => {
        this.stream = null;
        this.cameraMeterStatus = CameraMeterStatus.Idle; // Update local CameraMeter status cache
        // If mode is still Camera, overall state becomes Ready, otherwise it might be handled by mode change logic
        if (this.coreLightValues.getMode() === MeteringMode.Camera) {
          this.currentOverallState = LightMeterStatus.Ready;
          this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
        }
        this.eventBus.emit(AppEvents.LIGHT_METER_CAMERA_STREAM_STOPPED, undefined); // Re-emit for external listeners
      };
      this.cameraMeter.eventBus.on(AppEvents.INTERNAL_CAMERA_METER_STREAM_STOPPED, _handleCameraStreamStopped);

      // Handler for errors originating from the CameraMeter's stream
      const _handleCameraStreamError = (payload: { error?: Error }): void => {
        this.stream = null;
        this.cameraMeterStatus = CameraMeterStatus.Error; // Update local CameraMeter status cache
        this.currentOverallState = LightMeterStatus.Error;
        this.lastError = payload.error || new Error('Camera stream error');
        
        // Fallback to Lux mode
        if (this.coreLightValues.getMode() === MeteringMode.Camera) {
          this.coreLightValues.setMode(MeteringMode.Lux, ValueSource.System);
        }
        
        this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
        this.eventBus.emit(AppEvents.LIGHT_METER_CAMERA_STREAM_ERROR, payload); // Re-emit for external listeners
      };
      this.cameraMeter.eventBus.on(AppEvents.INTERNAL_CAMERA_METER_STREAM_ERROR, _handleCameraStreamError);
      
      // Handler for camera permission denial from CameraMeter
      const _handleCameraPermissionDenied = (payload: { error: Error }): void => {
        this.stream = null;
        this.cameraMeterStatus = CameraMeterStatus.PermissionDenied; // Update local CameraMeter status cache
        this.currentOverallState = LightMeterStatus.Error;
        this.lastError = payload.error;
        
        // Fallback to Lux mode
        if (this.coreLightValues.getMode() === MeteringMode.Camera) {
          this.coreLightValues.setMode(MeteringMode.Lux, ValueSource.System);
        }
        
        this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
        this.eventBus.emit(AppEvents.LIGHT_METER_CAMERA_PERMISSION_DENIED, payload); // Re-emit for external listeners
      };
      this.cameraMeter.eventBus.on(AppEvents.INTERNAL_CAMERA_METER_PERMISSION_DENIED, _handleCameraPermissionDenied);

      // Handler for camera permission granted from CameraMeter
      const _handleCameraPermissionGranted = (): void => {
        // This might not change status directly, but could enable UI elements or trigger other logic.
        // For now, just re-emit. If status needs to change (e.g. from a 'PermissionRequired' state), handle here.
        this.eventBus.emit(AppEvents.LIGHT_METER_CAMERA_PERMISSION_GRANTED, undefined);
      };
      this.cameraMeter.eventBus.on(AppEvents.INTERNAL_CAMERA_METER_PERMISSION_GRANTED, _handleCameraPermissionGranted);

      // Handler for general status changes from CameraMeter
      const _handleCameraStatusChange = (payload: { status: CameraMeterStatus; error?: Error }): void => {
        this.cameraMeterStatus = payload.status;
        switch (payload.status) {
          case CameraMeterStatus.Idle:
            // If mode is still Camera, LightMeter becomes Ready. If stream was active, this might be redundant with STREAM_STOPPED.
            if (this.coreLightValues.getMode() === MeteringMode.Camera && this.currentOverallState !== LightMeterStatus.Ready) {
              this.currentOverallState = LightMeterStatus.Ready;
              this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
            }
            break;
          case CameraMeterStatus.Streaming:
            if (this.currentOverallState !== LightMeterStatus.Metering) {
              this.currentOverallState = LightMeterStatus.Metering;
              this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
            }
            break;
          case CameraMeterStatus.Error:
            if (this.currentOverallState !== LightMeterStatus.Error) {
              this.currentOverallState = LightMeterStatus.Error;
              // Fallback to Lux mode might be aggressive here if not already handled by a specific error event like STREAM_ERROR
              // this.coreLightValues.setMode(MeteringMode.Lux, ValueSource.System); 
              this.lastError = payload.error instanceof Error ? payload.error : new Error(String(payload.error)); // Ensure Error type
              this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
            }
            break;
          // StartingStream, PermissionRequested might not directly change LightMeter's overall state immediately,
          // but rather lead to Streaming or Idle/Error.
        }
        // Re-emit CameraMeter's own status change for transparency if needed by other modules
        this.eventBus.emit(AppEvents.LIGHT_METER_CAMERA_STATUS_CHANGED, payload);
      };
      this.cameraMeter.eventBus.on(AppEvents.INTERNAL_CAMERA_METER_STATUS_CHANGED, _handleCameraStatusChange);

      // Handler for built-in light meter readings from CameraMeter
      this.cameraMeter.eventBus.on(AppEvents.INTERNAL_CAMERA_METER_READING_UPDATED, (payload: { lux: number }) => {
        if (this.coreLightValues.getMode() === MeteringMode.Camera) {
          this.coreLightValues.setLux(payload.lux, ValueSource.CameraSensor);
          // Ensure state is Metering when readings are coming in Camera mode
          if (this.currentOverallState !== LightMeterStatus.Metering) {
            this.currentOverallState = LightMeterStatus.Metering;
            this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
          }
        }
      });

      // Handler for camera light meter readings (used in newer implementations)
      // This event is emitted by CameraMeter._analyzeCurrentFrame
      this.eventBus.on(AppEvents.LIGHT_METER_BUILT_IN_READING_UPDATED, (payload: { lux: number }) => {
        if (this.coreLightValues.getMode() === MeteringMode.Camera) {
          this.coreLightValues.setLux(payload.lux, ValueSource.CameraSensor);
          // Ensure state is Metering when readings are coming in Camera mode
          if (this.currentOverallState !== LightMeterStatus.Metering) {
            this.currentOverallState = LightMeterStatus.Metering;
            this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
          }
        }
      });
    }

    // Restore listener for active condition/scenario changes if scenarioProvider exists
    if (this.scenarioProvider) {
      this.eventBus.on(AppEvents.LIGHT_METER_ACTIVE_CONDITION_CHANGED, 
        (payload: { condition: ILightingCondition | null, scenario?: IScenario | null, source: ValueSource }) => {
          const { condition, scenario, source } = payload;
          // Update internal active condition/scenario
          this.activeCondition = condition;
          this.activeScenario = scenario || null; // Ensure it's null if undefined

          if (scenario && source === ValueSource.ScenarioPill) { // Only set value if source is ScenarioPill
            const currentMode = this.coreLightValues.getMode();
            if (currentMode === MeteringMode.Lux) {
              this.coreLightValues.setLux(scenario.lux, source);
            } else if (currentMode === MeteringMode.EV) {
              this.coreLightValues.setEV(scenario.ev, source);
            }
            // If in Camera mode, changing scenario via pill might imply switching mode or just updating UI hints.
            // Current CoreLightValues listeners will handle state if mode changes.
          }
          // Always emit status changed as activeCondition/scenario are part of the status
          this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
        }
      );
    }
  }

  private _emitActiveConditionAndScenarioChanged(c: ILightingCondition | null, s: IScenario | null, source: ValueSource): void {
    this.eventBus.emit(AppEvents.LIGHT_METER_ACTIVE_CONDITION_CHANGED, { condition: c, scenario: s, source });
    this.eventBus.emit(AppEvents.LIGHT_METER_ACTIVE_SCENARIO_CHANGED, { scenario: s, source });
  }

  private _updateActiveConditionAndScenario(value: number, mode: MeteringMode): void {
    console.log(`[LightMeter] _updateActiveConditionAndScenario called with value: ${value}, mode: ${mode}`);
    if (!this.scenarioProvider) {
      console.warn('[LightMeter] No scenarioProvider available');
      if (this.activeCondition !== null || this.activeScenario !== null) {
        this.activeCondition = null;
        this.activeScenario = null;
        this._emitActiveConditionAndScenarioChanged(null, null, ValueSource.System);
      }
      return;
    }

    const queryMode = mode === MeteringMode.Camera ? MeteringMode.Lux : mode;

    const newCondition = this.scenarioProvider.findClosestCondition(value, queryMode);
    const newScenario = this.scenarioProvider.findClosestScenario(value, queryMode);
    
    console.log(`[LightMeter] Found condition: ${newCondition?.name || 'null'}, scenario: ${newScenario?.name || 'null'}`);
    
    if (newCondition !== this.activeCondition || newScenario !== this.activeScenario) {
      this.activeCondition = newCondition || null;
      this.activeScenario = newScenario || null;
      this._emitActiveConditionAndScenarioChanged(this.activeCondition, this.activeScenario, ValueSource.System);
    }
  }

  public setLux(lux: number, source: ValueSource = ValueSource.ManualInput): void {
    this.coreLightValues.setLux(lux, source);
    this.currentValueSource = source;
  }

  public setEV(ev: number, source: ValueSource = ValueSource.ManualInput): void {
    this.coreLightValues.setEV(ev, source);
    this.currentValueSource = source;
  }

  public setMode(mode: MeteringMode, source: ValueSource = ValueSource.ManualInput): void {
    this.coreLightValues.setMode(mode, source);
  }

  public setCalibrationConstant(constant: number): void {
    this.coreLightValues.setCalibrationConstant(constant);
  }

  public async requestCameraPermission(): Promise<boolean> {
    if (!this.cameraMeter) {
      console.warn('[LightMeter] Camera meter not available to request permission.');
      this.currentOverallState = LightMeterStatus.Error;
      this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
      return false;
    }

    try {
      // CameraMeter's requestPermission will emit events handled by our listeners.
      const permissionGranted = await this.cameraMeter.requestPermission();
      // The actual state change (Error on denial) will be handled by _handleCameraPermissionDenied.
      // If granted, state doesn't change here, it waits for a startStream attempt.
      return permissionGranted;
    } catch (error) {
      console.error('[LightMeter] Error during explicit camera permission request:', error);
      // This catch is a safety net. _handleCameraPermissionDenied should also catch it if event is emitted.
      this.currentOverallState = LightMeterStatus.Error;
      this.lastError = error instanceof Error ? error : new Error(String(error));
      this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
      // Ensure a specific permission denied event is emitted if the catch is generic
      this.eventBus.emit(AppEvents.LIGHT_METER_CAMERA_PERMISSION_DENIED, { error: error instanceof Error ? error : new Error('Unknown error requesting permission') });
      return false;
    }
  }

  public async startCamera(): Promise<void> {
    console.log('[LightMeter] startCamera called');
    console.trace('[LightMeter] startCamera stack trace');
    
    if (!this.cameraMeter) {
      console.warn('[LightMeter] Camera meter not available to start.');
      this.currentOverallState = LightMeterStatus.Error;
      this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
      return Promise.reject(new Error('Camera meter not available.'));
    }

    if (this.cameraMeterStatus === CameraMeterStatus.Streaming || this.cameraMeterStatus === CameraMeterStatus.StartingStream) {
      console.warn(`[LightMeter] Camera already streaming or starting (current: ${this.cameraMeterStatus}).`);
      if (this.currentOverallState !== LightMeterStatus.Metering) {
        this.currentOverallState = LightMeterStatus.Metering;
        this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
      }
      return Promise.resolve();
    }
    
    try {
      // Check permission first
      let hasPerm = this.cameraMeter.hasPermission ? this.cameraMeter.hasPermission() : true; // Assume true if method not on mock
      if (!hasPerm) {
        console.log('[LightMeter] Camera permission not yet granted. Requesting...');
        hasPerm = await this.cameraMeter.requestPermission();
      }

      if (!hasPerm) {
        console.warn('[LightMeter] Camera permission denied. Cannot start stream.');
        // _handleCameraPermissionDenied (if event was emitted by requestPermission) should have set state to Error.
        // If no event, or to be sure:
        if (this.currentOverallState !== LightMeterStatus.Error) {
            this.currentOverallState = LightMeterStatus.Error;
            this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
        }
        return Promise.reject(new Error('Camera permission denied.'));
      }
      
      // If permission is granted, proceed to start stream.
      // cameraMeter.startStream() will trigger events that _handleCameraStreamStarted listens to.
      this.cameraMeterStatus = CameraMeterStatus.StartingStream; // Tentative status
      await this.cameraMeter.startStream();
      // Successful startStream will trigger _handleCameraStreamStarted, setting state to Metering.
    } catch (error) {
      console.error('[LightMeter] Error in startCamera process:', error);
      this.cameraMeterStatus = CameraMeterStatus.Error; // Reflect local camera meter status
      this.currentOverallState = LightMeterStatus.Error; // Update overall LightMeter state
      this.lastError = error instanceof Error ? error : new Error(String(error));
      this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
      this.eventBus.emit(AppEvents.LIGHT_METER_CAMERA_STREAM_ERROR, { error: error instanceof Error ? error : new Error('Unknown error during startCamera') });
      if (this.stream) {
        this.stream = null;
      }
      return Promise.reject(error);
    }
  }

  public async stopCamera(): Promise<void> {
    if (!this.cameraMeter) {
      // No camera meter, nothing to stop. State should ideally be Ready or Idle.
      if (this.currentOverallState !== LightMeterStatus.Ready && this.currentOverallState !== LightMeterStatus.Idle) {
         this.currentOverallState = LightMeterStatus.Ready;
         this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
      }
      return Promise.resolve();
    }

    if (this.cameraMeterStatus !== CameraMeterStatus.Streaming && this.cameraMeterStatus !== CameraMeterStatus.StartingStream) {
      // Not streaming, nothing to stop. Ensure state is Ready if it's Camera mode.
      if (this.coreLightValues.getMode() === MeteringMode.Camera && this.currentOverallState !== LightMeterStatus.Ready) {
        this.currentOverallState = LightMeterStatus.Ready;
        this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
      }
      return Promise.resolve();
    }

    try {
      // Ensure cameraMeter exists
      if (!this.cameraMeter) {
        const err = new Error('CameraMeter not initialized.');
        this.lastError = err;
        throw err;
      }

      // cameraMeter.stopStream() will trigger events that _handleCameraStreamStopped listens to.
      // That handler will set state to Ready.
      await this.cameraMeter.stopStream();
      // If stopStream resolves, _handleCameraStreamStopped should set state to Ready.
      // If mode is still Camera, state becomes Ready. If mode changed, that logic handles state.
      // Explicitly set to Ready here as a safeguard if mode is still Camera
      if (this.coreLightValues.getMode() === MeteringMode.Camera) {
        this.currentOverallState = LightMeterStatus.Ready;
      } // If mode changed away, the MODE_CHANGED handler would set it to Ready.
      this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });

    } catch (error) {
      console.error('[LightMeter] Error stopping camera stream directly in stopCamera:', error);
      this.cameraMeterStatus = CameraMeterStatus.Error;
      this.currentOverallState = LightMeterStatus.Error;
      this.lastError = error instanceof Error ? error : new Error(String(error));
      this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
      this.eventBus.emit(AppEvents.LIGHT_METER_CAMERA_STREAM_ERROR, { error: error instanceof Error ? error : new Error('Unknown error stopping camera stream') });
      if (this.stream) {
        this.stream = null;
      }
      return Promise.reject(error);
    }
  }

  public getStatus(): ILightMeterStatus {
    return {
      state: this.currentOverallState,
      lux: this.coreLightValues.getLux(),
      ev: this.coreLightValues.getEV(),
      mode: this.coreLightValues.getMode(),
      condition: this.activeCondition,
      scenario: this.activeScenario,
      valueSource: this.currentValueSource,
      cameraStatus: this.cameraMeterStatus,
      calibrationConstant: this.coreLightValues.getCalibrationConstant(),
      stream: this.stream,
      lastError: this.lastError ? this.lastError.message : null, // Return message string or null
    };
  }

  public emitReadingUpdated(lux: number): void {
    if (this.coreLightValues.getMode() === MeteringMode.Camera) {
      this.coreLightValues.setLux(lux, ValueSource.CameraSensor);
      if (this.currentOverallState !== LightMeterStatus.Metering) {
        this.currentOverallState = LightMeterStatus.Metering;
        this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
      }
    }
  }

  public isCameraStreaming(): boolean {
    return this.cameraMeterStatus === CameraMeterStatus.Streaming;
  }

  public getCurrentReadings(): ILightMeterReadings {
    return {
      lux: this.coreLightValues.getLux(),
      ev: this.coreLightValues.getEV(),
      mode: this.coreLightValues.getMode(),
      scenario: this.activeScenario,
      activeCondition: this.activeCondition,
    };
  }

  // --- Methods primarily for UI interaction ---
  public getCameraMeterStatus(): CameraMeterStatus {
    return this.cameraMeterStatus;
  }

  public adjustReading(adjustType: 'coarse' | 'fine', adjustDirection: 'increase' | 'decrease'): void {
    const currentMode = this.coreLightValues.getMode();
    
    if (currentMode === MeteringMode.Camera) {
      console.warn('[LightMeter] Cannot adjust readings in Camera mode.');
      return;
    }

    if (adjustType === 'coarse') {
      // Coarse adjustment: skip to next/previous condition
      if (!this.activeCondition) {
        console.warn('[LightMeter] No active condition for coarse adjustment.');
        return;
      }

      console.log(`[LightMeter] Coarse adjustment from condition: ${this.activeCondition.name} (${this.activeCondition.id})`);
      
      const direction = adjustDirection === 'increase' ? 'next' : 'previous';
      const adjacentCondition = this.scenarioProvider?.getAdjacentCondition(this.activeCondition.id, direction);
      
      if (adjacentCondition) {
        console.log(`[LightMeter] Found ${direction} condition: ${adjacentCondition.name} (${adjacentCondition.id})`);
        // Get the default scenario for the adjacent condition
        const defaultScenario = this.scenarioProvider?.getDefaultScenarioForCondition(adjacentCondition.id);
        if (defaultScenario) {
          console.log(`[LightMeter] Default scenario for ${adjacentCondition.name}: ${defaultScenario.name} (EV: ${defaultScenario.ev}, Lux: ${defaultScenario.lux})`);
          
          // Explicitly set the active condition and scenario before setting the value
          this.activeCondition = adjacentCondition;
          this.activeScenario = defaultScenario;
          this._wasSetFromScenario = true;
          
          // Set flag to skip condition update
          this._skipConditionUpdate = true;
          
          // Set value to the center of the new condition's default scenario
          if (currentMode === MeteringMode.Lux) {
            // Set the value without triggering _updateActiveConditionAndScenario
            this.setLux(defaultScenario.lux, ValueSource.CoarseAdjustment);
            this._emitLuxChanged(defaultScenario.lux, ValueSource.CoarseAdjustment);
          } else {
            // Set the value without triggering _updateActiveConditionAndScenario
            this.setEV(defaultScenario.ev, ValueSource.CoarseAdjustment);
            this._emitEVChanged(defaultScenario.ev, ValueSource.CoarseAdjustment);
          }
          
          // Reset flag
          this._skipConditionUpdate = false;
          
          // Emit the condition and scenario change events
          this._emitActiveConditionAndScenarioChanged(this.activeCondition, this.activeScenario, ValueSource.CoarseAdjustment);
        } else {
          console.warn(`[LightMeter] No default scenario found for condition: ${adjacentCondition.name}`);
        }
      } else {
        console.log(`[LightMeter] No ${direction} condition available from ${this.activeCondition.name}.`);
      }
    } else {
      // Fine adjustment: multiply/divide by 1.1x
      const currentValue = currentMode === MeteringMode.Lux ? this.coreLightValues.getLux() : this.coreLightValues.getEV();
      let newValue: number;
      
      if (adjustDirection === 'increase') {
        newValue = currentValue * 1.1;
      } else {
        newValue = currentValue / 1.1;
      }
      
      // Apply the new value
      if (currentMode === MeteringMode.Lux) {
        this.setLux(newValue, ValueSource.FineAdjustment);
      } else {
        this.setEV(newValue, ValueSource.FineAdjustment);
      }
    }
  }

  private _emitLuxChanged(lux: number, source: ValueSource): void {
    this.eventBus.emit(AppEvents.LIGHT_METER_LUX_CHANGED, { lux, ev: this.coreLightValues.getEV(), source });
  }

  private _emitEVChanged(ev: number, source: ValueSource): void {
    this.eventBus.emit(AppEvents.LIGHT_METER_EV_CHANGED, { lux: this.coreLightValues.getLux(), ev, source });
  }

  public isCurrentValueFromScenario(): boolean {
    return this._wasSetFromScenario;
  }

  private _updateAndNotify(status?: LightMeterStatus): void {
    if (status) {
      this.currentOverallState = status;
    }
    this.eventBus.emit(AppEvents.LIGHT_METER_STATUS_CHANGED, { status: this.getStatus() });
  }

  public getMinEvCap(): number {
    console.warn('[LightMeter] getMinEvCap() not yet implemented. Returning default 0.');
    // This might come from CoreLightValues or be a constant
    return 0; 
  }

  public getMaxEvCap(): number {
    console.warn('[LightMeter] getMaxEvCap() not yet implemented. Returning default 20.');
    // This might come from CoreLightValues or be a constant
    return 20; 
  }

  public getAvailableScenarios(mode: MeteringMode): IScenario[] {
    if (!this.scenarioProvider) {
      console.error('[LightMeter] ScenarioProvider not available for getAvailableScenarios.');
      return [];
    }
    try {
      return this.scenarioProvider.getScenariosForMode(mode);
    } catch (error) {
      console.error('[LightMeter] Error getting available scenarios:', error);
      this.lastError = error instanceof Error ? error : new Error(String(error));
      this._updateAndNotify(LightMeterStatus.Error);
      return [];
    }
  }

  public setValueFromScenario(scenarioId: string, source: ValueSource, mode: MeteringMode): void {
    if (!this.scenarioProvider) {
      console.error('[LightMeter] ScenarioProvider not available for setValueFromScenario.');
      this.lastError = new Error('ScenarioProvider not available.');
      this._updateAndNotify(LightMeterStatus.Error);
      return;
    }

    const scenario = this.scenarioProvider.getScenarioById(scenarioId);

    if (scenario) {
      // The setLux/setEV methods will trigger _handleCoreLightValuesChanged,
      // which will then set _wasSetFromScenario based on the source.
      if (mode === MeteringMode.Lux) {
        this.setLux(scenario.lux, source);
      } else if (mode === MeteringMode.EV) {
        this.setEV(scenario.ev, source);
      }
      // If in Camera mode, changing scenario via pill might imply switching mode or just updating UI hints.
      // Current CoreLightValues listeners will handle state if mode changes.
    } else {
      console.error(`[LightMeter] Scenario with ID '${scenarioId}' not found.`);
      this.lastError = new Error(`Scenario with ID '${scenarioId}' not found.`);
      // Optionally, update status to Error, though the value itself hasn't changed to an error state.
      // For now, just log it. If a status update is desired, uncomment below:
      // this._updateAndNotify(LightMeterStatus.Error);
    }
  }
}
