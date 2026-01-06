import { EventBus } from '../../utils/event-bus.js';
import { LightMeter } from '../../core/light-meter/light-meter.js';
import { MeteringMode, ValueSource } from '../../core/light-meter/interfaces/core-light-values.interface.js';
import { AppEvents } from '../../constants/app-events.js';
import { LightMeterUIElements } from './light-meter-ui-types.js';
import { CameraMeterStatus } from '../../core/light-meter/interfaces/camera-meter.interface.js';

/**
 * Handles camera-related functionality for the Light Meter UI
 */
export class LightMeterCameraHandler {
  private readonly eventBus: EventBus;
  private readonly lightMeter: LightMeter;
  private readonly elements: LightMeterUIElements;
  private expectingCameraStart: boolean = false;

  /**
   * Create camera handler with dependencies
   */
  constructor(eventBus: EventBus, lightMeter: LightMeter, elements: LightMeterUIElements) {
    this.eventBus = eventBus;
    this.lightMeter = lightMeter;
    this.elements = elements;
    
    this.bindEventListeners();
  }

  /**
   * Bind camera-related event listeners
   */
  private bindEventListeners(): void {
    // Subscribe to camera-related events
    this.eventBus.on(
      AppEvents.LIGHT_METER_CAMERA_STREAM_STARTED,
      this.handleCameraStarted.bind(this)
    );
    
    this.eventBus.on(
      AppEvents.LIGHT_METER_CAMERA_STREAM_ERROR,
      this.handleCameraError.bind(this)
    );
    
    this.eventBus.on(
      AppEvents.LIGHT_METER_CAMERA_PERMISSION_DENIED,
      this.handleCameraPermissionDenied.bind(this)
    );
    
    // Bind UI button event handlers
    if (this.elements.cameraModeButton) {
      this.elements.cameraModeButton.addEventListener('click', this.handleCameraModeButtonClick.bind(this));
    }
    
    if (this.elements.startCameraButton) {
      this.elements.startCameraButton.addEventListener('click', this.handleStartCameraButtonClick.bind(this));
    }
    
    if (this.elements.stopCameraButton) {
      this.elements.stopCameraButton.addEventListener('click', this.handleStopCameraButtonClick.bind(this));
    }
  }
  
  /**
   * Handle camera mode button click
   */
  private handleCameraModeButtonClick(): void {
    const currentMode = this.lightMeter.getCurrentReadings().mode;
    
    // Toggle between camera mode and previous mode
    if (currentMode !== MeteringMode.Camera) {
      // Only change mode, don't start camera
      console.log('[LightMeterUI] Changing to Camera mode');
      this.lightMeter.setMode(MeteringMode.Camera, ValueSource.ManualInput);
      this.updateCameraModeUI(MeteringMode.Camera);
    } else {
      // If already in camera mode, stop camera and switch to Lux mode
      this.lightMeter.stopCamera();
      this.lightMeter.setMode(MeteringMode.Lux, ValueSource.ManualInput);
      this.updateCameraModeUI(MeteringMode.Lux);
    }
  }
  
  /**
   * Update camera mode UI based on current mode
   */
  public updateCameraModeUI(mode: MeteringMode): void {
    // Update camera mode button active state
    if (this.elements.luxModeButton) {
      this.elements.luxModeButton.classList.toggle('active', mode === MeteringMode.Lux);
    }
    
    if (this.elements.evModeButton) {
      this.elements.evModeButton.classList.toggle('active', mode === MeteringMode.EV);
    }
    
    if (this.elements.cameraModeButton) {
      this.elements.cameraModeButton.classList.toggle('active', mode === MeteringMode.Camera);
    }
    
    // Show/hide camera controls based on mode
    if (this.elements.manualControls) {
      this.elements.manualControls.style.display = 
        mode === MeteringMode.Camera ? 'none' : 'flex';
    }
    
    if (this.elements.cameraControls) {
      this.elements.cameraControls.style.display = 
        mode === MeteringMode.Camera ? 'flex' : 'none';
    }
    
    // Show/hide camera UI elements
    if (this.elements.cameraVideoElement) {
      this.elements.cameraVideoElement.style.display = 
        mode === MeteringMode.Camera ? 'block' : 'none';
    }
  }
  
  /**
   * Handler for camera start button click
   */
  private handleStartCameraButtonClick(): void {
    console.log('[LightMeterUI] Start camera button clicked');
    this.expectingCameraStart = true;
    
    // Clear any previous errors
    if (this.elements.cameraStreamError) {
      this.elements.cameraStreamError.textContent = '';
      this.elements.cameraStreamError.style.display = 'none';
    }
    
    // Start camera
    this.lightMeter.startCamera().catch(error => {
      console.error('[LightMeterUI] Error starting camera:', error);
      this.expectingCameraStart = false;
    });
  }
  
  /**
   * Handler for camera stop button click
   */
  private handleStopCameraButtonClick(): void {
    console.log('[LightMeterUI] Stop camera button clicked');
    this.lightMeter.stopCamera();
    
    // Update UI immediately
    if (this.elements.startCameraButton) {
      this.elements.startCameraButton.style.display = 'inline-block';
    }
    
    if (this.elements.stopCameraButton) {
      this.elements.stopCameraButton.style.display = 'none';
    }
    
    if (this.elements.cameraVideoElement) {
      this.elements.cameraVideoElement.srcObject = null;
    }
  }
  
  /**
   * Event handler for camera stream started event
   */
  private handleCameraStarted(payload: { stream: MediaStream }): void {
    console.log('[LightMeterUI] Camera stream started');
    this.expectingCameraStart = false;
    
    // Update button states
    if (this.elements.startCameraButton) {
      this.elements.startCameraButton.style.display = 'none';
    }
    
    if (this.elements.stopCameraButton) {
      this.elements.stopCameraButton.style.display = 'inline-block';
    }
    
    // Connect stream to video element if available
    if (this.elements.cameraVideoElement && payload && payload.stream) {
      this.elements.cameraVideoElement.srcObject = payload.stream;
      this.elements.cameraVideoElement.play().catch(err => {
        console.error('[LightMeterUI] Error playing video stream:', err);
      });
    }
  }
  
  /**
   * Event handler for camera error event
   */
  private handleCameraError(payload: any): void {
    console.log('[LightMeterUI] Camera error');
    this.expectingCameraStart = false;
    
    // Show error message
    if (this.elements.cameraStreamError && payload && payload.error) {
      this.elements.cameraStreamError.textContent = payload.error.message || 'Unknown error';
      this.elements.cameraStreamError.style.display = 'block';
    }
    
    if (this.elements.startCameraButton) {
      this.elements.startCameraButton.style.display = 'inline-block';
    }
    
    if (this.elements.stopCameraButton) {
      this.elements.stopCameraButton.style.display = 'none';
    }
  }
  
  /**
   * Event handler for camera permission denied event
   */
  private handleCameraPermissionDenied(payload: any): void {
    console.log('[LightMeterUI] Camera permission denied');
    this.expectingCameraStart = false;
    
    // Show error message
    if (this.elements.cameraStreamError) {
      this.elements.cameraStreamError.textContent = 'Camera permission denied. Please allow camera access.';
      this.elements.cameraStreamError.style.display = 'block';
    }
    
    if (this.elements.startCameraButton) {
      this.elements.startCameraButton.style.display = 'inline-block';
    }
    
    if (this.elements.stopCameraButton) {
      this.elements.stopCameraButton.style.display = 'none';
    }
  }
  
  /**
   * Update camera overlay with current readings
   */
  public updateCameraOverlay(primaryValue: string, secondaryValue: string): void {
    // Camera overlay removed - values now shown in main display
  }
}
