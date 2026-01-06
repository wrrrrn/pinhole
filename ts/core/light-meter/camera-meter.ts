import { EventBus } from '../../utils/event-bus.js';
import { ICameraMeter, CameraMeterStatus } from './interfaces/camera-meter.interface.js';
import { AppEvents } from '../../constants/app-events.js';
import { luxToEV100, round } from '../../utils/math.js'; 

const VIDEO_WIDTH_IDEAL = 640;
const VIDEO_HEIGHT_IDEAL = 480;

/**
 * @class CameraMeter
 * Manages camera-based light metering, including stream handling,
 * frame processing for Lux estimation, and permission management.
 */
export class CameraMeter implements ICameraMeter {
  public readonly eventBus: EventBus;
  private _status: CameraMeterStatus = CameraMeterStatus.Idle;
  private _stream: MediaStream | null = null;
  private _videoElement: HTMLVideoElement | null = null;
  private _canvasElement: HTMLCanvasElement | null = null;
  private _animationFrameId: number | null = null;
  private _hasPermission: boolean = false;
  private _calibrationFactor: number = 1.0; // Default calibration factor

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this._initializeMediaElements();
  }

  private _initializeMediaElements(): void {
    if (typeof document !== 'undefined') {
      this._videoElement = document.createElement('video');
      this._videoElement.setAttribute('playsinline', ''); // Essential for iOS
      this._videoElement.style.display = 'none';
      document.body.appendChild(this._videoElement);

      this._canvasElement = document.createElement('canvas');
      this._canvasElement.style.display = 'none';
      document.body.appendChild(this._canvasElement);
    } else {
      console.warn('CameraMeter: Document not available, cannot create media elements. This might be a non-browser environment.');
    }
  }

  public getStatus(): CameraMeterStatus {
    return this._status;
  }

  public isStreaming(): boolean {
    return this._status === CameraMeterStatus.Streaming && !!this._stream;
  }

  public hasPermission(): boolean {
    return this._hasPermission;
  }

  public async requestPermission(): Promise<boolean> {
    if (this._hasPermission) {
      return true;
    }
    this._status = CameraMeterStatus.RequestingPermission;
    this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STATUS_CHANGED, { status: this._status });
    this.eventBus.emit(AppEvents.LIGHT_METER_MODE_CHANGED, { mode: 'camera', source: 'internal' }); // Notify UI about mode attempting to use camera

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.error('CameraMeter: getUserMedia not supported.');
      this._status = CameraMeterStatus.PermissionDenied;
      this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_PERMISSION_DENIED, { error: new Error('getUserMedia not supported') });
      this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STATUS_CHANGED, { status: this._status });
      return false;
    }

    try {
      // Request a generic video stream just to trigger permission prompt
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      // Permission granted, stop tracks immediately as we don't need this specific stream yet
      stream.getTracks().forEach(track => track.stop()); // Stop the test stream
      this._hasPermission = true;
      this._status = CameraMeterStatus.Idle;
      this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STATUS_CHANGED, { status: this._status });
      this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_PERMISSION_GRANTED, undefined);
      console.log('CameraMeter: Camera permission granted.');
      return true;
    } catch (error: any) {
      console.error('CameraMeter: Permission denied or error.', error);
      this._hasPermission = false;
      this._status = CameraMeterStatus.PermissionDenied;
      this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_PERMISSION_DENIED, { error });
      this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STATUS_CHANGED, { status: this._status });
      return false;
    }
  }

  public async startStream(): Promise<void> {
    if (this.isStreaming()) {
      console.log('CameraMeter: Stream already active.');
      return;
    }

    if (!this._videoElement || !this._canvasElement) {
      console.error('CameraMeter: Video or Canvas element not initialized.');
      this._status = CameraMeterStatus.Error;
      this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STREAM_ERROR, { error: new Error('Media elements not initialized.') });
      throw new Error('Media elements not initialized.');
    }

    if (!this.hasPermission()) {
      const permissionGranted = await this.requestPermission();
      if (!permissionGranted) {
        // Error/status already handled by requestPermission()
        throw new Error('Camera permission denied.');
      }
    }

    this._status = CameraMeterStatus.StartingStream;
    this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STATUS_CHANGED, { status: this._status });
    this.eventBus.emit(AppEvents.LIGHT_METER_MODE_CHANGED, { mode: 'camera', source: 'internal' });

    const streamConstraints: MediaStreamConstraints = {
      video: {
        facingMode: 'environment', // Prefer back camera
        width: { ideal: VIDEO_WIDTH_IDEAL },
        height: { ideal: VIDEO_HEIGHT_IDEAL },
      },
      audio: false,
    };

    try {
      this._stream = await navigator.mediaDevices.getUserMedia(streamConstraints);
      this._videoElement.srcObject = this._stream;
      
      await new Promise<void>((resolve, reject) => {
        this._videoElement!.onloadedmetadata = () => {
          if (!this._videoElement) return;
          this._videoElement.play().then(() => {
            // Set canvas dimensions once video metadata is loaded
            this._canvasElement!.width = this._videoElement!.videoWidth;
            this._canvasElement!.height = this._videoElement!.videoHeight;
            resolve();
          }).catch(e => {
            console.error('CameraMeter: Error playing video.', e);
            this._status = CameraMeterStatus.Error;
            this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STREAM_ERROR, { error: new Error('Error playing video: ' + (e as Error).message) });
            this.stopStream(); // Attempt to clean up
          });
        };
        this._videoElement!.onerror = (e) => {
          console.error('CameraMeter: Video element error.', e);
          this._status = CameraMeterStatus.Error;
          // The event 'e' itself might not be an Error instance, so wrap it or extract message
          const errorMsg = (typeof e === 'string') ? e : (e instanceof Event && e.type) ? `Video error event: ${e.type}` : 'Unknown video error';
          this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STREAM_ERROR, { error: new Error(errorMsg) });
          this.stopStream(); // Attempt to clean up
        };
      });

      this._status = CameraMeterStatus.Streaming;
      this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STATUS_CHANGED, { status: this._status });
      this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STREAM_STARTED, { stream: this._stream });
      this._startFrameProcessingLoop();
      console.log('CameraMeter: Stream started successfully.');

    } catch (error: any) {
      console.error('CameraMeter: Failed to start stream.', error);
      this._status = CameraMeterStatus.Error;
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        this._status = CameraMeterStatus.PermissionDenied;
        this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_PERMISSION_DENIED, { error });
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STREAM_ERROR, { error: new Error('No suitable camera found.') });
      } else {
        this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STREAM_ERROR, { error: new Error('Failed to get user media: ' + error.message) });
      }
      this._stream = null;
      throw error; 
    }
  }

  public async stopStream(): Promise<void> {
    if (!this.isStreaming() && this._status !== CameraMeterStatus.StartingStream && this._status !== CameraMeterStatus.Streaming) {
      console.log('CameraMeter: Stream not active or starting.');
      return;
    }
    const previousStatus = this._status;
    this._status = CameraMeterStatus.StoppingStream;

    if (this._animationFrameId) {
      cancelAnimationFrame(this._animationFrameId);
      this._animationFrameId = null;
    }

    if (this._stream) {
      this._stream.getTracks().forEach(track => track.stop());
      this._stream = null;
    }

    if (this._videoElement) {
      this._videoElement.srcObject = null;
      // No need to remove from DOM if we reuse it, but if we create per startStream, then remove.
      // For now, let's assume we reuse them, created in constructor.
    }
    // If elements were created in constructor and appended to body, they should be cleaned up if CameraMeter instance is destroyed.
    // For now, stopStream doesn't remove them from DOM.

    this._status = CameraMeterStatus.Idle;
    if (previousStatus === CameraMeterStatus.Streaming || previousStatus === CameraMeterStatus.StartingStream) {
      this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STREAM_STOPPED, undefined);
    }
    this.eventBus.emit(AppEvents.INTERNAL_CAMERA_METER_STATUS_CHANGED, { status: this._status });
    console.log('CameraMeter: Stream stopped.');
  }

  public setCalibrationFactor(factor: number): void {
    if (factor <= 0) {
      console.warn('CameraMeter: Calibration factor must be positive. Received:', factor);
      return;
    }
    this._calibrationFactor = factor;
    // Emit calibration changed event
    this.eventBus.emit(AppEvents.LIGHT_METER_CALIBRATION_CONSTANT_CHANGED, { constant: factor });
    // If currently streaming, the next analyzed frame will use the new factor.
    // Optionally, could re-emit last known reading with new calibration, but might be excessive.
  }

  public getCalibrationFactor(): number {
    return this._calibrationFactor;
  }

  // --- Private methods for frame processing ---
  private _startFrameProcessingLoop(): void {
    if (!this.isStreaming() || !this._videoElement) {
      return;
    }
    // Ensure video is playing before starting to analyze frames
    if (this._videoElement.paused) {
        this._videoElement.play().catch(e => {
            console.error('CameraMeter: Error trying to play video in processing loop.', e);
            this.stopStream(); // Stop if we can't play video
            return;
        });
    }
    this._analyzeCurrentFrame();
  }

  private _analyzeCurrentFrame(): void {
    if (!this.isStreaming() || !this._videoElement || !this._canvasElement || !this._stream || this._videoElement.readyState < this._videoElement.HAVE_METADATA) {
      if (this.isStreaming()) { // If still supposed to be streaming, try again
        this._animationFrameId = requestAnimationFrame(() => this._analyzeCurrentFrame());
      }
      return;
    }

    const context = this._canvasElement.getContext('2d', { willReadFrequently: true });
    if (!context) {
      console.error('CameraMeter: Failed to get 2D context from canvas.');
      this.stopStream(); // Stop if canvas is not working
      return;
    }

    // Ensure canvas dimensions match video dimensions
    if (this._canvasElement.width !== this._videoElement.videoWidth || this._canvasElement.height !== this._videoElement.videoHeight) {
        this._canvasElement.width = this._videoElement.videoWidth;
        this._canvasElement.height = this._videoElement.videoHeight;
        if (this._canvasElement.width === 0 || this._canvasElement.height === 0) {
            // Video dimensions not yet available, try again next frame
            this._animationFrameId = requestAnimationFrame(() => this._analyzeCurrentFrame());
            return;
        }
    }

    context.drawImage(this._videoElement, 0, 0, this._canvasElement.width, this._canvasElement.height);
    
    try {
      const imageData = context.getImageData(0, 0, this._canvasElement.width, this._canvasElement.height);
      let totalLuminance = 0;
      const pixels = imageData.data;
      const numPixels = pixels.length / 4;

      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        // Standard luminance calculation
        totalLuminance += 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }

      if (numPixels > 0) {
        const avgLuminance = totalLuminance / numPixels; // 0-255 range
        // TODO: This conversion is very simplistic and needs proper calibration research.
        // For now, let's assume avgLuminance (0-255) can be mapped to a Lux range.
        // A common rough heuristic is that full white (255) might be ~1000 lux in some contexts,
        // but this is highly dependent on camera auto-exposure, gain, etc.
        // Let's use a placeholder factor and apply our calibrationFactor.
        const rawEstimatedLux = avgLuminance * 5; // Placeholder: e.g. 255 * 5 = 1275 lux
        const calibratedLux = rawEstimatedLux * this._calibrationFactor;
        const finalLux = round(Math.max(0.001, calibratedLux), 3); // Clamp to min lux

        this.eventBus.emit(AppEvents.LIGHT_METER_BUILT_IN_READING_UPDATED, { lux: finalLux });
      }      
    } catch (error: any) {
      // Ignore getImageData errors that can happen if canvas is tainted or size is 0
      // console.warn('CameraMeter: Error processing frame data:', error.message);
    }

    // Continue the loop
    if (this.isStreaming()) {
      this._animationFrameId = requestAnimationFrame(() => this._analyzeCurrentFrame());
    }
  }

  /**
   * Cleans up DOM elements created by this instance.
   * Should be called when the CameraMeter instance is no longer needed.
   */
  public dispose(): void {
    this.stopStream(); // Ensure stream is stopped
    if (this._videoElement && this._videoElement.parentElement) {
      this._videoElement.parentElement.removeChild(this._videoElement);
      this._videoElement = null;
    }
    if (this._canvasElement && this._canvasElement.parentElement) {
      this._canvasElement.parentElement.removeChild(this._canvasElement);
      this._canvasElement = null;
    }
    console.log('CameraMeter: Disposed media elements.');
  }
}
