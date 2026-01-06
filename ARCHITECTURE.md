# Pinhole Photography Assistant - System Architecture

## Overview

The Pinhole Photography Assistant is a Progressive Web Application (PWA) designed to help photographers calculate exposure times for pinhole photography. It offers a clean, minimalist UI following Dieter Rams' principles of "less, but better" while providing powerful functionality for pinhole photography enthusiasts.

This document serves as the primary reference for the system architecture, covering all aspects from component design to development workflow. It reflects the current state following the completed TypeScript migration, with all JavaScript code now fully migrated to TypeScript.

## Core Architecture Principles

1. **Separation of Concerns**: Each component handles a specific piece of functionality with clear boundaries.
2. **Dependency Injection**: Components accept dependencies as parameters to allow easier testing and flexibility.
3. **Event-Driven Communication (Observer Pattern)**: Core logic modules act as subjects, emitting events when their state changes, while UI components act as observers, subscribing to these events and updating the DOM in response.
4. **Testable Interfaces**: Public APIs designed with testability in mind, with TypeScript interfaces defining contracts for modules.
5. **Clear DOM Ownership**: Each UI component owns and manages a specific part of the DOM.
6. **TypeScript Adoption**: All core modules and utilities are written in TypeScript for improved type safety, maintainability, and developer experience.
7. **Centralized Event Management**: A central `EventBus` (`ts/utils/event-bus.ts`) manages events defined in `AppEvents` (`ts/constants/app-events.ts`).

## System Architecture

### General Architecture

```
┌─────────────────────────────┐
│       User Interface        │
│    (TypeScript Components)  │
└───────────────┬─────────────┘
                │
                ▼
┌─────────────────────────────┐
│      Application Core       │
│     (TypeScript Modules)    │
└───────────────┬─────────────┘
                │
                ▼
┌─────────────────────────────┐
│    Progressive Web App      │
│  (Service Worker, Manifest) │
└─────────────────────────────┘
```

### PWA Features
- **Offline Functionality**: Service worker caching strategy
- **Mobile Integration**: Installable on mobile devices with homescreen icon
- **Device Integration**: Camera API for light metering, Wake Lock API for screen timeout prevention

### Key Subsystems

#### 1. Camera (`ts/core/camera.ts`)
- **Responsibility**: Manages pinhole camera configuration (focal length, pinhole diameter)
- **Key Features**:
  - Calculates f-stop based on focal length and pinhole diameter
  - Persists camera settings via Storage utility
  - Emits events when camera properties change
- **Test Coverage**: 100% coverage

#### 2. Film (`ts/core/film.ts`)
- **Responsibility**: Manages film properties and reciprocity profiles
- **Key Features**:
  - Handles ISO settings and reciprocity failure compensation
  - Provides film-related utility methods through typed API (`IFilmSettingsWithDetails`)
  - Interacts with Storage utility for saving/loading settings
- **Test Coverage**: 100% coverage

#### 3. Light Meter (`ts/core/light-meter/`)
- **Design**: Modular architecture with separate components for different aspects
- **Key Components**:
  - **CoreLightValues (`core-light-values.ts`)**: Manages fundamental light values (Lux, EV), metering mode, and calibration
    - Supports maximum Lux value of 130,000 (as of June 2025)
    - Always emits events on setMode calls, even for redundant values, ensuring UI synchronization
    - 100% test coverage
  - **ScenarioProvider (`scenario-provider.ts`)**: Manages hierarchical structure of lighting data
    - Organizes lighting conditions and their child scenarios
    - Provides methods for retrieving and navigating conditions/scenarios
    - Comprehensive test coverage
  - **CameraMeter (`camera-meter.ts`)**: Handles camera-based light metering
    - Manages camera stream for measuring light
    - Implements real-time light value calculation from video frames
    - 71.89% test coverage
  - **LightMeter (`light-meter.ts`)**: Facade that orchestrates all light meter components
    - Provides public API for the light meter system
    - Coordinates interactions between sub-components
    - 66.56% test coverage
- **Overall Status**: All tests passing (as of June 2025)

#### 4. Exposure Calculator (`ts/core/exposure.ts`)
- **Responsibility**: Calculates exposure times based on camera settings, film properties, and light readings
- **Key Features**:
  - Applies reciprocity failure correction
  - Provides both metered and corrected exposure times
  - Updates calculations automatically when inputs change
- **Test Coverage**: 100% coverage

#### 5. Timer (`ts/core/timer.ts`)
- **Responsibility**: Manages countdown functionality for long exposures
- **Key Features**:
  - Handles wake lock to keep screen on during exposures
  - Provides timer controls (start, pause, reset)
  - Emits events for state changes (tick, timerStarted, timerCompleted, etc.)
- **Test Coverage**: 86.12% coverage

#### 6. UI Coordinator (`ts/ui/ui-coordinator.ts`)
- **Responsibility**: Orchestrates UI components and global interactions
- **Key Features**:
  - Initializes all UI components with necessary dependencies
  - Manages application-wide UI state
  - Coordinates interactions between different UI sections

## TypeScript Architecture

The application has been fully migrated to TypeScript, maintaining a modular architecture with ES6 modules. This approach provides type safety, better tooling support, and improved maintainability.

### Module Organization

```
ts/
├── app.ts                # Main application entry point
├── core/
│   ├── camera.ts         # Camera configuration (100% coverage)
│   ├── film.ts           # Film profiles and properties (100% coverage)
│   ├── light-meter/      # Light metering functionality (65.1% coverage)
│   │   ├── light-meter.ts
│   │   ├── core-light-values.ts (100% coverage)
│   │   ├── camera-meter.ts
│   │   └── scenario-provider.ts
│   ├── exposure.ts       # Exposure calculation (100% coverage)
│   └── timer.ts          # Exposure timer (86.54% coverage)
├── ui/
│   ├── camera/
│   │   └── camera-ui.ts  # Camera UI component
│   ├── film/
│   │   └── film-ui.ts    # Film UI component
│   ├── light-meter/
│   │   └── light-meter-ui.ts # Light meter UI component
│   ├── exposure/
│   │   └── exposure-ui.ts # Exposure UI component
│   ├── timer/
│   │   └── timer-ui.ts   # Timer UI component
│   └── ui-coordinator.ts # UI orchestration
├── utils/
│   ├── event-bus.ts      # Event system
│   ├── graph-utils.ts    # Graph visualization
│   ├── math.ts           # Mathematical utilities
│   ├── time-format.ts    # Time formatting helpers
│   └── storage.ts        # Local storage management
├── constants/
│   ├── app-events.ts     # Event definitions
│   └── app-selectors.ts  # DOM selector constants
└── types/
    └── graph-utils.d.ts  # Type declarations
```

### CSS Architecture

The application uses a modular CSS architecture for improved maintainability and organization:

```
css/
├── rams-base.css         # Foundational styles, CSS variables, typography
├── rams-forms.css        # Form elements, inputs, buttons, controls
├── rams-light-meter.css  # Light meter specific styles
└── rams-modules.css      # Other module-specific styles (camera, film, exposure, timer)
```

**Key Features:**
- **CSS Variables**: Centralized color palette, spacing, and typography definitions
- **Modular Organization**: Styles grouped by component/feature for easier maintenance
- **Rams Design Principles**: Clean, minimalist aesthetic with focus on functionality
- **Responsive Design**: Mobile-first approach with appropriate breakpoints

### Testing Infrastructure

The application implements comprehensive testing using Jest and TypeScript:

```
ts/
├── core/
│   ├── camera.test.ts     # 100% coverage
│   ├── film.test.ts       # 100% coverage
│   ├── light-meter/
│   │   ├── light-meter.test.ts        # 61 tests, all passing
│   │   ├── core-light-values.test.ts  # 100% coverage
│   │   └── scenario-provider.test.ts  # Basic tests
│   ├── exposure.test.ts   # 100% coverage
│   └── timer.test.ts      # 86.54% coverage
```

### Communication Patterns

- **Event Emitters**: Core modules (e.g., `LightMeter`, `Camera`, `Film`) act as subjects (or observables). They include an event emitter (typically the central `EventBus`) that allows other parts of the application to subscribe to specific events (e.g., `AppEvents.LIGHT_METER_LUX_CHANGED`, `AppEvents.FILM_RECIPROCITY_PROFILE_CHANGED`). Facade modules like `LightMeter` also listen to more granular events from their dependencies (e.g., `CoreLightValuesEvents` from an `ICoreLightValues` instance, often on the same shared `EventBus` or a dedicated one passed during construction) and then emit consolidated, higher-level `AppEvents`.
- **Event Listeners (Observers)**: UI components (e.g., `LightMeterUI`, `CameraUI`, `FilmUI`) act as observers. They register listeners for events emitted by the core modules. When an event is emitted, the listener's callback function is executed, typically to update the relevant part of the UI. For complex UI elements like the reciprocity graph in `FilmUI`, the component itself manages the detailed rendering logic based on these events.
- **Decoupling**: This pattern decouples the core logic from the UI. Core modules don't need to know about the specific UI components that display their data. They only need to emit events when their state changes. Similarly, UI components react to these changes without directly calling methods on or knowing the internal workings of other UI components tied to the same data.

This event-driven approach enhances modularity and makes the system more extensible and maintainable. UI updates become reactive to state changes in the underlying data models.

## UI Components

The application follows a component-based UI architecture, with each component extending a common `UIComponent` base class. All UI components are written in TypeScript and follow the Observer pattern, reacting to events from core modules.

### Key UI Components

#### 1. CameraUI (`ts/ui/camera/camera-ui.ts`)
- **Responsibility**: Renders and manages camera settings interface
- **Features**:
  - Provides inputs for focal length and pinhole diameter
  - Displays calculated f-stop
  - Subscribes to `CAMERA_*` events for updates

#### 2. FilmUI (`ts/ui/film/film-ui.ts`)
- **Responsibility**: Manages film settings interface
- **Features**:
  - Renders ISO selection pills and input
  - Handles reciprocity profile selection
  - Manages reciprocity graph rendering via `GraphUtils` utility
  - Updates in response to `FILM_*` events

#### 3. LightMeterUI (`ts/ui/light-meter/light-meter-ui.ts`)
- **Responsibility**: Provides interface for light metering
- **Features**:
  - **Mode Switching**: Tabs for Lux, EV, and Camera modes
  - **Manual Mode Implementations**:
    - Lux mode: Logarithmic scale for Lux mode (0.001 to 130,000 lux)
    - EV mode: Linear scale for EV mode (-7 to 21 EV)
  - **Camera Mode Integration**: 
    - Reuses main value display area for video preview
    - Camera controls overlay positioned at bottom of video
    - No duplicate value displays - uses standard display elements
  - **Interactive Gradient Bar**: Visual representation of light levels with direct manipulation
  - **Condition Pills**: Quick access to common lighting scenarios
  - **Fine/Coarse Adjustments**: Precision control over values
- **Layout Structure**:
  ```
  ┌─────────────────────────────────┐
  │      Mode Selector Tabs         │
  ├─────────────────────────────────┤
  │   Main Value Display Area       │
  │   (Video in Camera Mode)        │
  ├─────────────────────────────────┤
  │    Condition Pills Container    │
  ├─────────────────────────────────┤
  │      Gradient Bar (48px)        │
  ├─────────────────────────────────┤
  │  Coarse Adjustment Controls     │
  ├─────────────────────────────────┤
  │   Fine Adjustment Controls      │
  └─────────────────────────────────┘
  ```
- **Camera Mode Specifics**:
  - Video element fills entire main value area
  - Camera buttons positioned absolutely within video area
  - Semi-transparent background for button visibility
  - Maintains consistent layout across all modes
- **Event Handling**: Subscribes to light meter events and updates UI reactively
- **DOM Management**: Creates complete UI structure programmatically

#### 4. TimerUI (`ts/ui/timer/timer-ui.ts`)
- **Responsibility**: Provides countdown timer interface
- **Features**:
  - Start/pause/reset controls
  - Visual and audible completion notification
  - Wake lock status indicator
  - Subscribes to `Timer` events for updates

#### 5. ExposureUI (`ts/ui/exposure/exposure-ui.ts`)
- **Responsibility**: Displays calculated exposure information
- **Features**:
  - Shows base and reciprocity-adjusted exposure times
  - Provides one-click timer start based on calculated time
  - Updates automatically when inputs change

## UI Design Principles

The user interface follows Dieter Rams' design principles of "less, but better," emphasizing clarity, minimalism, and functionality. For comprehensive UI design guidelines, patterns, and specifications, see the [UI Design Guidelines](UI_DESIGN_GUIDELINES.md) document.

Key principles include:

- Minimalist aesthetic with clean, unobtrusive layouts
- Clear visual hierarchy that emphasizes essential information
- Consistent interaction patterns across all components
- Accessible design with appropriate contrast ratios
- Responsive layouts that work across device sizes

The UI is designed to be mobile-first and responsive, with a focus on providing immediate visual feedback as users adjust parameters.

### Calculation Chain
1. Camera module calculates f-stop (and emits an 'fStopChanged' event if applicable).
2. Light Meter module converts between light measurement systems (and emits 'luxChanged' or 'evChanged' events).
3. Exposure module calculates base exposure time.
4. Film module applies reciprocity correction.
5. UI module (or specific UI components subscribing to events) updates all relevant displays reactively.

### Timer Chain
1. User starts timer based on calculated exposure.
2. Timer module activates wake lock (if available).
3. Timer counts down and notifies on completion.
4. UI module updates timer display.

## State Management

The application uses a simple yet effective state management approach:

1. **Module-based State**: Each core module maintains its own state (e.g., `LightMeter` manages `luxValue`, `evValue`, `currentMode`; `Film` manages `iso`, `reciprocityProfile`). The `LightMeter` facade, for instance, initializes with its `activeCondition` and `activeScenario` as `null` (or `undefined` in its status object) until explicitly set or derived.
2. **Persistence**: State relevant to user preferences (e.g., last used camera settings, film ISO) is saved to localStorage by the respective modules.
3. **Reactivity**: State changes within core modules trigger events via the central `EventBus`. UI components subscribe to these events and update their DOM accordingly. This makes the UI reactive to changes in the application's state.
4. **Coordination**: The `UICoordinator` (`ts/ui/ui-coordinator.ts`) initializes all UI components (like `CameraUI`, `FilmUI`, `LightMeterUI`, `TimerUI`), passing necessary dependencies (such as core module instances and the `EventBus`). It orchestrates high-level UI events and interactions. While individual UI components manage their specific rendering logic in response to events from core modules (e.g., `FilmUI` renders the reciprocity graph), the `UICoordinator` ensures all parts of the UI are properly set up and can communicate effectively.

## Progressive Web App Implementation

### Service Worker (`sw.js`)
- **Cache Strategy**: Cache-first for static assets, network-first for HTML/JS
- **Offline Support**: Full offline functionality once cached
- **Update Handling**: Clear cache on version changes

### Manifest (`manifest.json`)
- Defines app metadata for installation
- Specifies icons, colors, and display properties
- Sets application scope and orientation

## Development Workflow

### Test-Driven Development (TDD) Approach

The project follows a Test-Driven Development approach with the following workflow:

1. **Write a Failing Test**: Create tests that define expected behavior before implementing code
2. **Implement Minimal Code**: Write just enough code to make the test pass
3. **Refactor**: Clean up the implementation while keeping tests passing
4. **Document**: Update relevant documentation to reflect the changes

### Using Existing Tests as References

The existing test suite serves as an excellent reference for understanding expected behavior and implementation patterns. Key test files include:

- **Core Light Values**: `ts/core/light-meter/__tests__/core-light-values.test.ts`
- **Light Meter**: `ts/core/light-meter/__tests__/light-meter.test.ts`
- **Camera Meter**: `ts/core/light-meter/__tests__/camera-meter.test.ts`

### Testing Strategy

The project employs a multi-level testing approach:

1. **Unit Tests**: Test individual functions and classes in isolation
   - Core Modules: 90%+ coverage target
   - UI Components: 80%+ coverage target
   - Utility Functions: 95%+ coverage target

2. **Component Tests**: Test UI components with their DOM elements
   - Test event handling and DOM updates
   - Verify component initialization and rendering

3. **Integration Tests**: Test interactions between components
   - Focus on critical user workflows
   - Verify that UI updates properly reflect state changes

### Special Testing Considerations

1. **Event Testing**: When testing event-based components
   - Set up listeners before triggering actions
   - Verify event payloads contain expected data
   - Test event sequences

2. **Edge Cases**: Always test boundary conditions
   - Test minimum and maximum values (e.g., minimum/maximum lux and EV values)
   - Test error handling scenarios
   - Verify behavior during state transitions

## Future Improvements

1. **UI Component Testing**: Enhance test coverage for UI components
2. **Integration Testing**: Add end-to-end tests for critical user workflows
3. **Performance Monitoring**: Implement performance metrics and monitoring
4. **Accessibility**: Enhance ARIA labels and keyboard navigation
5. **Internationalization**: Add support for multiple languages

## Development Guidelines

### Code Style
- Use TypeScript with strict typing
- Declare types for all variables and functions
- Create custom types and interfaces to model data clearly
- Document public classes and methods with JSDoc
- Keep functions short and focused on a single purpose
- Use higher-order functions (map, filter, reduce) to simplify logic

### UI Principles
- Follow Dieter Rams' "less, but better" principle
- Provide immediate feedback for user actions
- Use clear visual hierarchies
- Implement event-driven communication between components
- Maintain clear separation of concerns

### Deployment
- Use Netlify for hosting
- Configure cache headers appropriately
- Include appropriate meta tags for SEO and social sharing
