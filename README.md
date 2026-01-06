# Pinhole Exposure Calculator

A Progressive Web App (PWA) that helps pinhole photographers calculate exposure times based on camera specifications, film sensitivity, and light readings.

## Live Demo

The app is deployed and available at: [https://pinhole-exposure-calculator.windsurf.build/](https://pinhole-exposure-calculator.windsurf.build/)

## Features

- **Camera Setup**: Input focal length and pinhole diameter to automatically calculate f-stop
- **Film Settings**: Set film ISO and select reciprocity failure profiles
- **Light Metering**: Three methods for light input:
  - Manual Lux value with interactive reference values and condition pills.
  - Manual EV (at ISO 100) with interactive reference values and condition pills.
  - Experimental built-in light meter using device camera.
- **Exposure Calculation**: Real-time calculation of exposure times with reciprocity failure compensation
- **Timer**: Built-in countdown timer with wake lock support for long exposures
- **Offline Use**: Works offline after initial load (PWA)
- **UI Enhancements**:
  - Color-coded light level references
  - Interactive reference values - clicking sets the value for calculations
  - **Interactive Condition Pills**: Clickable pills (e.g., "Overcast", "Full Moon") that:
    - Set the Lux/EV value.
    - Dynamically adjust the slider's range (zoom) for finer control around the selected condition.
  - **Improved Indicator Precision**: The triangular indicator on the light reference scales (Lux/EV) now uses an interpolation method for more accurate alignment with visual markers, especially when the slider range is zoomed.
  - Enhanced Light Meter Value Display:
    - Clearer layout with primary value (e.g., "0.050") and its unit (e.g., "lux") on a single line.
    - Secondary value (e.g., "≈ -5.64 EV") positioned directly below the primary value for quick comparison.
    - Prominent display of the current lighting condition name (e.g., "Overcast Summer Day").
    - Dynamic background color for the value display area, visually reflecting the current light intensity.
    - Improved visibility during loading states with a default background, ensuring buttons and text are always readable.
  - Better Integrated Adjustment Buttons: The `+/-` buttons for fine-tuning light values are now more harmoniously spaced within the main display area.
  - In built-in light meter mode, clicking on reference turns off camera and displays selected value
  - Visual highlighting to show where current reading falls on the scale
  - Notification system for contextual feedback

### Local Development

To run the app locally:

1. Clone this repository
2. Open the project folder in your terminal
3. Start a local server:
   ```
   # Using Python
   python -m http.server
   
   # Or using Node.js (with http-server package)
   npx http-server
   ```
4. Open your browser to `http://localhost:8000`

### Deployment

The app is deployed using Netlify. To deploy your own version:

1. Fork this repository
2. Sign up for a Netlify account
3. Connect your GitHub repository to Netlify
4. Configure the build settings (no build command needed, publish directory is the root)
5. Deploy

## Usage

1. **Camera Setup**:
   - Enter your pinhole camera's focal length in mm
   - Enter your pinhole diameter in mm
   - The f-stop will be calculated automatically

2. **Film Settings**:
   - Enter your film's ISO/ASA
   - Select the appropriate reciprocity failure profile

3. **Light Measurement**:
   - Choose your preferred light input method:
     - Enter a lux value from an external light meter
     - Enter an EV value (at ISO 100) from a photographic light meter
     - Use the experimental built-in meter (requires camera permission)

4. **Calculate Exposure**:
   - Click "Calculate Exposure" to get your exposure time
   - The app will show both the metered time and the reciprocity-adjusted time

5. **Timer**:
   - The timer will be set to the calculated exposure time
   - Use Start/Pause/Reset controls to manage your exposure
   - Enable "Keep screen on" to prevent your device from sleeping during long exposures

## Technical Implementation

- Built with TypeScript, HTML, and CSS
- No external dependencies or frameworks
- ES6 modules for clean code organization
- Event-driven architecture using an Observer pattern for decoupled module communication, enhancing UI responsiveness.
- Local storage for saving settings
- Service worker for offline functionality
- Comprehensive test suite using Jest with 100% coverage for core modules

## Architecture

The application follows a modular component architecture fully implemented in TypeScript. Core modules (like `LightMeter`) emit events on state changes, and UI components (like `LightMeterUI`) subscribe to these events to update the display, promoting loose coupling.

### Core Modules (TypeScript)
- **Camera**: Manages camera settings (focal length, pinhole diameter, f-stop) - 100% test coverage
- **Film**: Handles film properties (ISO, reciprocity profiles) - 100% test coverage
- **LightMeter**: Controls light metering (manual lux, EV, built-in camera) - 65.1% test coverage, all 61 tests passing
- **Exposure**: Calculates exposure times with reciprocity correction - 100% test coverage
- **Timer**: Provides timing functionality with wake lock - 86.54% test coverage

### UI Components
- **CameraUI**: Manages camera setup interface
- **FilmUI**: Manages film settings interface
- **LightMeterUI**: Manages light metering interfaces
- **ExposureUI**: Displays exposure calculations
- **TimerUI**: Manages timer interface

### Utilities
- **Math**: Core mathematical functions (TypeScript)
- **TimeFormat**: Formats exposure times (TypeScript)
- **Storage**: Manages local storage (TypeScript)
- **GraphUtils**: Renders reciprocity graphs
- **EventBus**: Type-safe event system (TypeScript)

## Testing Approach

The application implements a comprehensive testing strategy with all core module tests passing:

1. **Unit Tests**: Test individual functions and modules in isolation
2. **Component Tests**: Test UI components with their actual initialization code
3. **Integration Tests**: Test complete flows from inputs to outputs

Key testing principles:
- Tests use real component code rather than simplified representations
- DOM testing with JSDOM for accurate HTML interactions
- Dependency injection for better isolation and testability
- Data-testid attributes for reliable element selection
- Type-safe mocking with Jest and TypeScript

### Test Coverage Status (June 2025)
- All modules have been migrated to TypeScript with comprehensive test coverage
- Light meter tests: All 61 tests passing with proper event handling
- Camera, Film, Exposure modules: 100% test coverage
- Timer module: 86.54% test coverage
- UI components: Tests pending implementation

## Browser Compatibility

This app works best in modern browsers that support:
- ES6 JavaScript
- CSS Variables
- Service Workers (for offline use)
- Wake Lock API (for keeping screen on during exposures)
- MediaDevices API (for built-in light meter)

## PWA Features
- Full offline functionality via service worker caching
- Installable on mobile devices
- Wake lock support for long exposures
- Camera access for built-in light metering

## Changing the URL

To change the deployment URL:
1. Log in to Netlify and claim your site using the claim link provided during deployment
2. Go to Site settings > Domain management
3. Under Custom domains, click "Add custom domain"
4. Follow the instructions to set up your preferred domain name

Alternatively, you can redeploy with a new subdomain by:
1. Editing the windsurf_deployment.yaml file to remove the project_id
2. Running a new deployment with a different subdomain name

## License

This project is for personal use. Created as an MVP to serve the developer's pinhole photography needs.

## Credits

Built in May 2025 as a personal photography tool.

---

*Note: The built-in light meter is experimental and should be calibrated against a dedicated light meter for critical exposures.*
