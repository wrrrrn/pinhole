/**
 * Main application controller for the Pinhole Photography Assistant
 * Initializes and coordinates the different modules
 */

import { Camera } from './core/camera.js';
import { Film } from './core/film.js';
import { LightMeter } from './core/light-meter/light-meter.js';
import { CameraMeter } from './core/light-meter/camera-meter.js';
import { CoreLightValues } from './core/light-meter/core-light-values.js';
import { EventBus } from './utils/event-bus.js';
import { AppEvents } from './constants/app-events.js';
import { Exposure } from './core/exposure.js';
import { Timer } from './core/timer.js';
import { UICoordinator } from './ui/ui-coordinator.js';
import Storage, { IStorage } from './utils/storage.js';

/**
 * Main application class that initializes and coordinates all components
 */
export class PinholeApp {
  public version: string;
  public buildDate: string;
  
  private eventBus: EventBus;
  private camera: Camera;
  private film: Film;
  private coreLightValues: CoreLightValues;
  private cameraMeter: CameraMeter;
  private lightMeter: LightMeter;
  private exposure: Exposure;
  private timer: Timer;
  private ui: UICoordinator;

  constructor() {
    console.log('[[[[ PinholeApp CONSTRUCTOR CALLED ]]]]');
    // App version and info
    this.version = '1.0.0';
    this.buildDate = 'May 2025';

    // Initialize PWA features
    // this.initServiceWorker(); // Temporarily commented out

    // Instantiate EventBus first as it's needed by other modules
    this.eventBus = new EventBus();

    // Instantiate core modules
    console.log('[PinholeApp] About to create Camera instance.');
    this.camera = new Camera(this.eventBus, Storage); 
    console.log('[PinholeApp] Camera instance created:', this.camera);
    console.log('[PinholeApp] Camera instance after init:', this.camera);

    this.film = new Film(this.eventBus);

    console.log('[PinholeApp] About to create LightMeter components.');
    this.coreLightValues = new CoreLightValues(this.eventBus);
    this.cameraMeter = new CameraMeter(this.eventBus);

    // Pass undefined for scenarioProvider to use getInstance()
    this.lightMeter = new LightMeter(
      this.eventBus, 
      this.coreLightValues, 
      undefined, 
      this.cameraMeter
    );

    this.exposure = new Exposure(
      this.camera, 
      this.film, 
      this.lightMeter, 
      this.eventBus
    );

    this.timer = new Timer(this.eventBus);

    const uiConfig = {
      camera: this.camera,
      film: this.film,
      lightMeter: this.lightMeter,
      exposure: this.exposure,
      timer: this.timer,
      eventBus: this.eventBus 
    };
    
    this.ui = new UICoordinator(uiConfig);

    console.info(`Pinhole Photography Assistant v${this.version}`);
    console.info('Built: ' + this.buildDate);
  }
  
  /**
   * Initialize the service worker for PWA functionality
   */
  public initServiceWorker(): void {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
          .then(registration => {
            console.log('ServiceWorker registration successful with scope: ', registration.scope);
          })
          .catch(error => {
            console.error('ServiceWorker registration failed: ', error);
          });
      });
    }
  }
  
  /**
   * Check for experimental browser features and show compatibility warnings
   */
  public checkCompatibility(): void {
    const isWakeLockSupported = 'wakeLock' in navigator;
    if (!isWakeLockSupported) {
      this.showCompatibilityWarning(
        'Wake Lock API not supported', 
        'Your device does not support the Wake Lock API. The screen may turn off during long exposures. Keep the device plugged in and the browser tab active for best results.'
      );
    }
    
    const isCameraSupported = 'mediaDevices' in navigator && 'getUserMedia' in navigator.mediaDevices;
    if (!isCameraSupported) {
      this.showCompatibilityWarning(
        'Camera API not supported',
        'Your device or browser does not support the Camera API. The built-in light meter will not be available. Use manual Lux or EV input instead.'
      );
    }
  }
  
  /**
   * Show compatibility warning to the user
   * @param title - Warning title
   * @param message - Warning message
   */
  private showCompatibilityWarning(title: string, message: string): void {
    const warningKey = `warning_${title.replace(/\s+/g, '_').toLowerCase()}`;
    if (localStorage.getItem(warningKey) === 'acknowledged') {
      return;
    }
    
    const warningEl = document.createElement('div');
    warningEl.className = 'compatibility-warning';
    warningEl.innerHTML = `
      <h3>${title}</h3>
      <p>${message}</p>
      <button class="warning-close">Acknowledge</button>
    `;
    
    document.body.appendChild(warningEl);
    
    const closeButton = warningEl.querySelector('.warning-close');
    if (closeButton) {
      closeButton.addEventListener('click', () => {
        warningEl.remove();
        localStorage.setItem(warningKey, 'acknowledged');
      });
    }
  }
}

/**
 * Initialize the application when the DOM is fully loaded
 */
document.addEventListener('DOMContentLoaded', () => {
  // Add to window for debugging access
  (window as any).PinholeApp = new PinholeApp();
  (window as any).PinholeApp.checkCompatibility();
});

export default PinholeApp;
