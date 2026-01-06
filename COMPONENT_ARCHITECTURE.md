# Pinhole Photography Assistant - Component Architecture

## Overview

This document outlines the component architecture for the Pinhole Photography Assistant application. The architecture follows a modular approach with clear separation of concerns, making the codebase more maintainable, testable, and extensible.

## Core Architecture Principles

1.  **Separation of Concerns**: Each component handles a specific piece of functionality.
2.  **Dependency Injection**: Components accept dependencies as parameters to allow easier testing.
3.  **Event-Driven Communication (Observer Pattern)**: Core logic modules (e.g., `LightMeter`, `Camera`, `Film`) act as subjects, emitting events when their state changes (e.g., `AppEvents.LIGHT_METER_LUX_CHANGED`, `AppEvents.CAMERA_FSTOP_CHANGED`). These events are managed by a central `EventBus` (`ts/utils/event-bus.ts`) and defined in `AppEvents` (`ts/constants/app-events.ts`). UI components (e.g., `LightMeterUI`, `CameraUI`) act as observers, subscribing to these events and updating their respective parts of the DOM in response. This promotes loose coupling.
4.  **Testable Interfaces**: Public APIs designed with testability in mind. TypeScript interfaces are used to define contracts for new modules.
5.  **Clear DOM Ownership**: Each UI component owns and manages a specific part of the DOM.
6.  **TypeScript Adoption**: New core modules and utilities are being written in TypeScript for improved type safety, maintainability, and developer experience. Existing JavaScript modules will be gradually refactored or replaced.

## Component Structure

### Core Modules (Business Logic)

These modules handle the core application logic without direct DOM manipulation. New modules are being developed in TypeScript and reside in the `ts/core/` directory.

#### 1. Camera (`camera.js`)
- Manages camera settings: focal length, pinhole diameter
- Calculates f-stop based on focal length and pinhole diameter
- Provides methods for getting/setting camera properties

#### 2. Film (`ts/core/film.ts`)
- Manages film properties: ISO, reciprocity failure profile. This module has been refactored to TypeScript.
- Handles reciprocity failure compensation calculations.
- Utilizes the central `EventBus` to emit events like `AppEvents.FILM_ISO_CHANGED` and `AppEvents.FILM_RECIPROCITY_PROFILE_CHANGED` when settings are updated. The event payloads include relevant data (e.g., new and old values).
- Provides film-related utility methods and access to current settings through a typed API (`IFilmSettingsWithDetails`).
- Interacts with the `Storage` utility for loading and saving settings.

#### 3. LightMeter (Refactoring to `ts/core/light-meter/`)

The `LightMeter` functionality is being refactored from the monolithic `lightMeter.js` into a set of cohesive, typed modules within the `ts/core/light-meter/` directory. This aims to improve modularity, testability, and maintainability.

-   **Key Design Goals**:
    -   Clear separation of concerns for different aspects of light metering.
    -   Strongly-typed interfaces for each sub-module.
    -   Centralized event management via the `EventBus` and `AppEvents`.

-   **Proposed Sub-Modules**:
    -   **`ICoreLightValues` (Interface)**: Defines the contract for managing fundamental light values (Lux, EV), metering mode, and value source. Implemented by `core-light-values.ts`.
    -   **`IScenarioProvider` (Interface)** (`ts/core/light-meter/interfaces/scenario-provider.interface.ts`): Defines the contract for managing and providing a hierarchical structure of lighting data (Conditions and their child Scenarios). This involves:
        -   **`ILightingCondition` (Interface)** (`ts/core/light-meter/interfaces/lighting-condition.interface.ts`): Represents a broad category of lighting (e.g., "Bright Sunlight", "Overcast"). Each `ILightingCondition` contains an array of specific `IScenario` objects and a `defaultScenarioId`.
        -   **`IScenario` (Interface)** (`ts/core/light-meter/interfaces/scenario.interface.ts`): Represents a specific, named lighting instance with corresponding Lux and EV values (e.g., "Direct Sun on Snow" within "Bright Sunlight").
        -   The `IScenarioProvider` contract is implemented by `scenario-provider.ts`.
    -   **`ICameraMeter` (Interface)**: Defines the contract for camera-based light metering (stream handling, frame processing). Implemented by `camera-meter.ts`.

    -   **`core-light-values.ts` (`CoreLightValues` class)**:
        -   Manages the current Lux value, EV value, metering mode, calibration constant, and value source.
        -   Handles conversions between Lux and EV, and value clamping.
        -   **Value Limits** (Updated May 27, 2025):
            -   MAX_LUX_VALUE: 130,000 (fixed value, not calculated)
            -   MAX_EV_VALUE: 16 (reduced from 21)
            -   MIN_LUX_VALUE: ~0.02 (calculated from MIN_EV_VALUE of -7)
            -   MIN_EV_VALUE: -7
            -   Note: EV 16 corresponds to 163,840 lux, which exceeds MAX_LUX_VALUE, creating an asymmetric behavior
        -   Receives the main `EventBus` instance during construction.
        -   Emits `CoreLightValuesEvents` (e.g., `LUX_CHANGED`, `EV_CHANGED`, `MODE_CHANGED`, `VALUE_SET`, `VALUE_SOURCE_CHANGED`) on this bus to report changes.
        -   **Event Emission Behavior** (Updated June 3, 2025):
            -   Always emits events even when setting the same mode and source values (no state change)
            -   Logs redundant calls but ensures consistent event emission for UI synchronization
            -   This behavior is crucial for UI components that depend on these events for updates
        -   Does not directly interact with UI or other high-level services; its state changes are communicated solely through these events.

    -   **`scenario-provider.ts` (`ScenarioProvider` class, implementing `IScenarioProvider` interface)**:
        -   Manages the hierarchical structure of lighting data: `ILightingCondition` and their child `IScenario` objects.
        -   Provides methods to retrieve conditions, scenarios (e.g., `getScenarioById`, `getScenarioForValue`, `getScenarioForTime`), and navigate/select them.
        -   Typically, it does not emit events itself; the `LightMeter` facade consumes its data and emits events based on changes to the active scenario or condition.

    -   **`camera-meter.ts` (`CameraMeter` class, implementing `ICameraMeter` interface)**:
        -   Encapsulates all logic related to using the device camera for light measurement.
        -   Receives the main `EventBus` instance during construction.
        -   Handles camera stream acquisition, frame processing for Lux derivation, and error handling.
        -   Status Management: Maintains an internal `_status` property that tracks the current state of the camera meter (e.g., `Idle`, `PermissionRequested`, `PermissionGranted`, `PermissionDenied`, `StartingStream`, `Streaming`, `StoppingStream`, `Error`).
        -   Stream Lifecycle:
            - `requestPermission()`: Handles camera permission requests, with appropriate status changes and event emissions.
            - `startStream()`: Initiates camera stream, sets up video element, and starts frame processing.
            - `stopStream()`: Properly terminates stream by stopping all tracks, clearing video srcObject, and resetting state.
            - `dispose()`: Cleans up resources by stopping stream and removing event listeners.
        -   Frame Processing: Uses requestAnimationFrame to process video frames at appropriate intervals, analyzing luminance from the video feed.
        -   Calibration: Applies a calibration factor to raw light readings to adjust for camera sensitivity.
        -   Emits internal `AppEvents` (e.g., `INTERNAL_CAMERA_METER_STREAM_STARTED`, `INTERNAL_CAMERA_METER_PERMISSION_DENIED`, `INTERNAL_CAMERA_METER_READING_UPDATED`, `INTERNAL_CAMERA_METER_STREAM_ERROR`) on this bus to report its status, data, and errors. These events are then consumed by the `LightMeter` facade which emits higher-level events.

    -   **`light-meter.ts` (`LightMeter` facade class)**:
        -   The new public-facing API for the light meter system.
        -   Composes instances of `CoreLightValues`, `CameraMeter`, and accesses the singleton `ScenarioProvider.getInstance()`. It receives the main `EventBus` in its constructor.
        -   Initializes with `activeCondition` and `activeScenario` as `null` (reflected as `undefined` in its status object via `getStatus()`) until explicitly set or derived.
        -   Provides methods for external control (e.g., `startCamera()`, `stopCamera()`, `setMode()`, `setCalibrationConstant()`, `setActiveConditionById()`).
        -   Listens to `CoreLightValuesEvents` emitted by its `CoreLightValues` instance and relevant `AppEvents` from its `CameraMeter` instance. It also listens for UI-driven `AppEvents` (e.g., for changing conditions) on its main event bus, using the `ScenarioProvider` to fetch the relevant data.
        -   Orchestrates actions based on these incoming events and its own public methods. In response, it emits higher-level, aggregated `AppEvents` (e.g., `LIGHT_METER_LUX_CHANGED`, `LIGHT_METER_EV_CHANGED`, `LIGHT_METER_MODE_CHANGED`, `LIGHT_METER_VALUE_SOURCE_CHANGED`, `LIGHT_METER_ACTIVE_CONDITION_UPDATED`, `LIGHT_METER_STATUS_CHANGED`) onto its main `EventBus`. These events serve as the primary, consolidated event source for UI components or other services interested in the overall light metering state.
        -   Interacts with `Storage` for any persistent settings it might manage (e.g., calibration constant, though mode itself is not persisted on init).

-   **Event Emission Flow**:
    1.  Internal sub-modules (`CoreLightValues`, `CameraMeter`) perform their specific tasks and emit granular, detailed events on the `EventBus` instance they were configured with (e.g., `CoreLightValuesEvents.VALUE_SET` from `CoreLightValues`, `AppEvents.LIGHT_METER_BUILT_IN_READING_UPDATED` from `CameraMeter`).
    2.  The `LightMeter` facade listens for these granular events (subscribing to the same `EventBus` instances its dependencies use).
    3.  Based on these events and its own logic, the `LightMeter` facade may perform further actions (e.g., tell `CoreLightValues` to change mode if the camera stream starts).
    4.  The `LightMeter` facade then emits higher-level `AppEvents` (e.g., `AppEvents.LIGHT_METER_LUX_CHANGED`, `AppEvents.LIGHT_METER_MODE_CHANGED`) on the main `EventBus` (the one it received in its own constructor). These events represent the consolidated state of the light meter system and are what UI components primarily subscribe to.
    This two-tier event system (granular events internally, aggregated `AppEvents` externally from the facade) promotes clear separation and provides a clean API for consumers like the UI.

#### 4. Exposure (`exposure.js`)
- Calculates exposure times based on camera settings, film properties, and light readings
- Applies reciprocity failure correction
- Provides both metered and corrected exposure times

#### 5. Timer (`ts/core/timer.ts`)
- Handles countdown functionality
- Manages wake lock to keep screen on during exposures
- Provides timer controls (start, pause, reset)
- Emits events for state changes (e.g., 'tick', 'timerStarted', 'timerCompleted', 'timerPaused', 'timerReset').

### UI Components (User Interface)

The UI components are responsible for rendering the user interface and handling user interactions. They use the core modules to perform calculations and display the results. For detailed UI implementation guidelines, visual system specifications, and interaction patterns, refer to the comprehensive [UI Design Guidelines](UI_DESIGN_GUIDELINES.md) document.

#### 1. CameraUI (`ts/ui/camera/camera-ui.ts`)
- Extends `UIComponent`.
- Renders the camera settings interface (focal length, pinhole diameter).
- Handles user input for camera parameters.
- Subscribes to `AppEvents.CAMERA_FSTOP_CHANGED` from the `Camera` module to update f-stop display.
- Calls `Camera` module methods to set focal length and pinhole diameter, which in turn trigger events.

#### 2. FilmUI (`ts/ui/film/film-ui.ts`)
- Extends `UIComponent`.
- Renders the film settings interface, including ISO selection (pills and input) and reciprocity profile selection.
- **Reciprocity Graph Rendering**: 
    - Manages the rendering of the reciprocity graph directly using `GraphUtils.js` (a JavaScript utility accessed via `ts/graphUtils.d.ts` for type safety).
    - Subscribes to `AppEvents.FILM_RECIPROCITY_PROFILE_CHANGED` from the `Film` module.
    - When the profile changes to a specific film, it calls `GraphUtils.drawReciprocityGraph` with the film's correction function and name to display the data lines.
    - When the "None" profile is selected (or if a profile is invalid), it calls `GraphUtils.drawReciprocityGraph` with a dummy correction function and a special profile name (`__EMPTY_GRAPH_NO_DATA__`). This instructs `GraphUtils.js` (which has been modified for this purpose) to draw only the graph axes, grid, and labels, effectively showing an empty graph frame without data lines.
    - Ensures the graph canvas container is always visible, providing a consistent UI structure.
- Handles user input for ISO and profile selection, calling `Film` module methods, which then emit events like `AppEvents.FILM_ISO_CHANGED` or `AppEvents.FILM_RECIPROCITY_PROFILE_CHANGED`.

#### 3. LightMeterUI (`ts/ui/light-meter/light-meter-ui.ts`)
- **Objective**: Provide a reactive and intuitive interface for light metering, adhering to the Observer pattern.
- **Single Source of Truth**: Treats the `LightMeter` facade as the single source of truth for all light-related data.
- **Event-Driven Updates**: Subscribes to events from the `LightMeter` module and updates the DOM accordingly.
- **Key Features**:
  - **Mode Switching**: Tab-based interface for Lux, EV, and Camera modes
  - **Value Display**: Dynamic display with primary value, scenario name, and condition range
  - **Interactive Gradient Bar**: Direct manipulation of light values with visual feedback
  - **Condition Pills**: Quick selection of common lighting scenarios
  - **Adjustment Controls**: Both coarse (condition cycling) and fine (±10%) adjustments
  - **Camera Integration**: Seamless video preview within main display area

- **Layout Implementation**:
  - **Vertical Stack Structure**: All components arranged in a consistent vertical hierarchy
  - **Mode Tabs**: Clean tab interface with active state styling
  - **Main Value Area**: 
    - Flexible container that adapts to content (values or video)
    - Background color matches current light condition
    - Dynamic text color based on background brightness
  - **Camera Mode Layout**:
    ```typescript
    // Camera controls positioned absolutely within main value area
    cameraControls.style.position = 'absolute';
    cameraControls.style.top = '0';
    cameraControls.style.left = '0';
    cameraControls.style.width = '100%';
    cameraControls.style.height = '100%';
    
    // Video fills the container
    cameraVideo.style.width = '100%';
    cameraVideo.style.height = '100%';
    cameraVideo.style.objectFit = 'cover';
    
    // Overlay buttons at bottom center
    cameraOverlayButtons.style.position = 'absolute';
    cameraOverlayButtons.style.bottom = '20px';
    cameraOverlayButtons.style.left = '50%';
    cameraOverlayButtons.style.transform = 'translateX(-50%)';
    ```

- **Component Files**:
  - `light-meter-ui.ts`: Main UI component class
  - `light-meter-ui-types.ts`: TypeScript interfaces and types
  - `light-meter-ui-camera.ts`: Camera-specific functionality
  - `light-meter-gradient-utils.ts`: Gradient bar calculations and rendering

- **CSS Architecture**:
  - All styles defined in `rams-light-meter.css`
  - Uses CSS variables for consistent theming
  - Responsive design with mobile-first approach
  - Gradient colors follow design guidelines: `#1e3a8a → #1d4ed8 → #60a5fa → #fbbf24 → #f59e0b → #d97706`

- **Event Subscriptions**:
  - `LIGHT_METER_MODE_CHANGED`: Updates active tab and UI visibility
  - `LIGHT_METER_READINGS_UPDATED`: Updates displayed values
  - `LIGHT_METER_ACTIVE_CONDITION_CHANGED`: Updates gradient marker and pills
  - `LIGHT_METER_CAMERA_STATUS_CHANGED`: Manages camera UI state

#### 4. ExposureUI (`exposure-ui.js`)
- Renders exposure calculation display
- Shows metered and adjusted exposure times
- Manages calculation trigger
- Updates exposure displays when inputs change
 too b 
#### 5. TimerUI (`ts/ui/timer/timer-ui.ts`)
- **Responsibilities**: Manages the complete user interface for the timer, including the countdown display, control buttons (Start/Pause/Resume, Reset), and the wake lock toggle.
- **Event Subscriptions**:
    - Subscribes to events from the `Timer` module: `tick`, `timerStarted`, `timerPaused`, `timerResumed`, `timerReset`, `timerCompleted`, and `wakeLockChanged`.
- **DOM Updates & State Management**:
    - Updates the timer's numerical display in response to `tick` events.
    - Dynamically updates the state (e.g., enabled/disabled, text content like "Start" vs "Resume") of the control buttons based on the events received from the `Timer` module, ensuring the UI accurately reflects the timer's current status (e.g., running, paused, completed).
    - Manages the visual state of the wake lock checkbox based on `wakeLockChanged` events.
- **User Interactions**:
    - Binds DOM events from user interactions (e.g., button clicks, checkbox changes) to the appropriate methods in the `Timer` module (e.g., `timer.start()`, `timer.pause()`, `timer.reset()`, `timer.setWakeLockEnabled()`).

#### 6. UI Coordinator (`ts/ui/ui-coordinator.ts`)
- **Central Orchestration Hub**: This TypeScript class is the successor to the original `js/modules/ui.js`. It acts as the primary coordinator for the application's user interface and core logic modules.
- **Initialization**: Responsible for instantiating all major UI components (`CameraUI`, `FilmUI`, `LightMeterUI`, `TimerUI`, etc.) and injecting their dependencies (such as core module instances and the `EventBus`).
- **Event Orchestration**: Binds to global application events (from `AppEvents`) and delegates actions or updates to the appropriate UI components or core modules. For example, it listens for `EXPOSURE_CALCULATED` to update the `TimerUI` with the new exposure time.
- **High-Level UI Logic**: Manages UI aspects that are global or involve multiple components, such as displaying global notifications or coordinating transitions between application states if necessary.
- **Inter-Component Communication**: While primarily promoting decoupled communication via the `EventBus` and core module events, the `UICoordinator` can facilitate interactions between UI components if direct coordination is essential. However, individual UI components (like `FilmUI` managing its reciprocity graph) remain responsible for their own detailed rendering and internal state management in response to events.

### Utilities

#### 1. Math (`ts/utils/math.ts`)
- Provides mathematical functions for exposure calculations, value clamping, rounding, and conversions (e.g., `luxToEV100`, `EV100ToLux`).
- Written in TypeScript.

#### 2. TimeFormat (`timeFormat.js`)
- Formats exposure times for display
- Converts between different time formats

#### 3. Storage (`storage.js` - migrating to `ts/utils/storage.ts`)
- Manages local storage for saving settings
- Handles loading/saving user preferences

#### 4. GraphUtils (`js/utils/graphUtils.js`)
- JavaScript utility responsible for rendering the reciprocity graph canvas.
- Used by `FilmUI.ts` via a TypeScript declaration file (`ts/graphUtils.d.ts`) to ensure type-safe interaction.
- Contains logic to draw axes, grid lines, and data curves for film reciprocity.
- Modified to support an "empty graph" state (drawing only the frame) when a specific profile name is passed.

#### 5. Selectors (`ts/constants/selectors.ts`)
- Centralizes DOM selectors for easier maintenance
- Provides test-friendly element selection

#### 6. EventBus (`ts/utils/event-bus.ts`)
- A centralized, typed event emitter/subscriber system.
- Used by core modules to announce state changes and by UI components (or other modules) to react to them.
- Promotes loose coupling between different parts of the application.

#### 7. AppEvents (`ts/constants/app-events.ts`)
- Defines a frozen object of standardized, typed string constants for event names used with the `EventBus`.
- Helps prevent typos and ensures consistency in event naming across the application.

## Component Interactions

1.  **Camera + Film + LightMeter → Exposure**
    -   Camera, Film, and the new `LightMeter` facade (from `ts/core/light-meter/light-meter.ts`) provide inputs to the Exposure module.
    -   Exposure calculates the exposure time.

2.  **Exposure → Timer**
    -   Calculated exposure time is passed to Timer module
    -   Timer uses this value for countdown

3.  **UI Components → Core Modules**
    -   UI components primarily interact with core modules like `LightMeter` by:
        a.  Calling public methods on the module's facade to initiate actions or set values (e.g., `lightMeter.startCamera()`, `lightMeter.setCalibrationConstant(12.5)`, `lightMeter.cycleToNextCondition()`).
        b.  Subscribing to `AppEvents` (emitted by the core module's facade, like `LightMeter`, on the central `EventBus`) to react to state changes (e.g., `eventBus.on(AppEvents.LIGHT_METER_LUX_CHANGED, (payload) => { /* update UI with payload.lux */ })`, `eventBus.on(AppEvents.LIGHT_METER_MODE_CHANGED, (payload) => { /* update mode display */ })`). This ensures UI updates are driven by a single source of truth for application state, promoting a reactive UI.

4.  **UI Coordinator → UI Components**
    -   UI coordinator initializes and manages UI components
    -   Handles global events and routing to appropriate components

## Testing Strategy

Each component should be tested at multiple levels:

1.  **Unit Tests**
    -   Test core functions in isolation
    -   Verify mathematical calculations
    -   Test pure business logic

2.  **Component Tests**
    -   Test UI components with their actual DOM elements
    -   Verify event handling and DOM updates
    -   Test component initialization and rendering

3.  **Integration Tests**
    -   Test interactions between components
    -   Verify end-to-end workflows
    -   Test that UI updates properly reflect state changes

## Implementation Guidelines

1.  Use dependency injection to make components testable
2.  Extract complex event handler logic to separate methods
3.  Add data-testid attributes to key DOM elements
4.  Document public APIs for each component
5.  Follow consistent naming conventions across components
