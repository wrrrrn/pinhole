# Pinhole Photography Assistant - Testing Plan

## Background

This document outlines the testing strategy for the Pinhole Photography Assistant project. Our previous test suite was testing simplified representations of components rather than the actual components, leading to tests passing while the real application was breaking. The project is now transitioning towards TypeScript and Jest for a more robust and maintainable testing approach.

## Table of Contents

- [1. Current Testing Status](#1-current-testing-status)
- [2. Test Migration Strategy](#2-test-migration-strategy)
- [3. Code Refactoring for Testability](#3-code-refactoring-for-testability)
- [4. Test Structure and Organization (TypeScript Focus)](#4-test-structure-and-organization-typescript-focus)
- [5. Testing Implementation Approach (TypeScript Focus)](#5-testing-implementation-approach-typescript-focus)
- [6. Testing Priorities](#6-testing-priorities)
- [7. Implementation Timeline](#7-implementation-timeline)
- [8. Effective Mocking and Testing Strategies with Jest (TypeScript Focus)](#8-effective-mocking-and-testing-strategies-with-jest-typescript-focus)

## 1. Current Testing Status

*   **Overview:** The Pinhole Photography Assistant utilizes Jest as its primary testing framework for TypeScript code. The TypeScript migration has been successfully completed, with all core modules and UI components now written in TypeScript. Our focus now is on ensuring comprehensive test coverage and maintaining test quality.
*   **TypeScript Tests:**
    *   Located alongside source files (e.g., `*.test.ts`) or within `__tests__` subdirectories (e.g., `ts/core/light-meter/__tests__`).
    *   Focus on unit testing for core logic modules (e.g., `Exposure`, `LightMeter`, `Timer`) and component testing for UI elements.
    *   Current coverage includes:
        *   `ts/core/exposure.test.ts` - 100% coverage, all tests passing
        *   `ts/core/light-meter/light-meter.test.ts` - 66.56% coverage, all tests passing
        *   `ts/core/light-meter/camera-meter.test.ts` - 71.89% coverage, all tests passing
        *   `ts/core/timer.test.ts` - 86.12% coverage, all tests passing
        *   `ts/core/camera.test.ts` - 100% coverage, all tests passing
        *   `ts/core/film.test.ts` - 100% coverage, all tests passing
*   **Recent Test Fixes (June 2025):**
    *   Successfully resolved all failing camera meter tests by:
        *   Implementing proper mocking of video elements, streams, and media tracks
        *   Aligning test expectations with actual implementation behavior
        *   Improving asynchronous test design to avoid timeouts
        *   Creating more focused tests for specific functionality
        *   Implementing robust test cleanup to prevent cross-test interference
    *   Successfully resolved all failing light meter tests by:
        *   Correcting event handling and internal state checks
        *   Fixing camera mode checks in tests
        *   Adjusting floating-point precision in fine adjustment tests
        *   Implementing proper event emissions (e.g., `LIGHT_METER_CAMERA_STREAM_STOPPED`)
        *   Adding fallback to Lux mode on camera errors
        *   Ensuring proper event emission from `CoreLightValues.setMode` even for redundant mode changes
    *   All core module tests are now passing with comprehensive coverage (344 tests passing across 18 test suites)
*   **Legacy JavaScript Tests:**
    *   Located primarily in `js/modules/__tests__/` and `js/utils/__tests__/`.
    *   These tests covered older versions of modules which have now been migrated to TypeScript.
    *   **Status:** All critical functionality has been moved to TypeScript modules with corresponding TypeScript tests. Legacy JavaScript tests are retained for reference but are no longer part of the active test suite.
*   **Test Execution:** Tests can be run using `npm test` (assuming Jest is configured in `package.json` to find and execute `.test.ts` and `.test.js` files).

## 2. Test Maintenance and Expansion Strategy

*   **Priority:** Maintaining high test coverage and expanding tests for edge cases and new features is our current focus.
*   **Event Emission Testing:** After recent fixes, special attention should be paid to event emission behavior, particularly ensuring tests verify that events are consistently emitted even when there's no actual state change (as with the `CoreLightValues.setMode` fix).
*   **Camera Mode Testing:** Camera-related functionality requires special testing considerations, including proper mocking of the MediaStream API and handling of various camera states and transitions.
*   **Process:**
    1.  Identify areas with lower test coverage or lacking edge case testing (using Jest coverage reports).
    2.  Prioritize critical functionality that requires robust testing.
    3.  Develop comprehensive test suites for existing TypeScript modules.
    4.  Ensure all tests follow the component testing patterns established in the codebase.
    5.  Mock dependencies using proper dependency injection (e.g., `EventBus`, `Storage`).
    6.  When adding new features, follow test-driven development where possible.
*   **Current Test Status:**
    *   ✅ `ts/core/camera.test.ts` - Complete with 100% coverage
    *   ✅ `ts/core/film.test.ts` - Complete with 100% coverage
    *   ✅ `ts/utils/math.test.ts` - Complete with comprehensive utility function testing
    *   ✅ `ts/ui/camera/camera-ui.test.ts` - Complete with UI component testing
    *   ✅ `ts/ui/light-meter/light-meter-ui.test.ts` - Complete with UI component testing
    *   ✅ `ts/core/light-meter/scenario-provider.test.ts` - Complete with comprehensive scenario testing

## 3. Code Refactoring for Testability

(This section remains largely relevant as ongoing best practices.)

### 3.1 UI Component Decoupling

The current monolithic UI class should be broken down into smaller, focused component classes:
(Example remains valid for illustrating the principle, though the project has already adopted this for many components)
```typescript
// Before: One large UI class
class UI { /* ... */ }

// After: Modular component classes
class CameraUI { /* ... */ }
class FilmUI { /* ... */ }
class LightMeterUI { /* ... */ }

// UI becomes a coordinator
class UICoordinator {
  constructor(eventBus: EventBus) {
    this.cameraUI = new CameraUI(eventBus, /* DOM elements */);
    this.filmUI = new FilmUI(eventBus, /* DOM elements */);
    // ... and so on
  }
}
```
This modular approach will:
- Make each component easier to test in isolation
- Reduce test complexity and setup requirements
- Allow for more targeted test coverage

### 3.2 DOM Element Access

Add test-specific attributes to facilitate element selection in tests:
```html
<!-- Before -->
<input type="range" id="light-value">

<!-- After -->
<input type="range" id="light-value" data-testid="lux-slider">
```
Create a constants file for selectors (already implemented as `ts/constants/selectors.ts`):
```typescript
// ts/constants/selectors.ts
export const SELECTORS = {
  LIGHT_METER: {
    LUX_SLIDER: '[data-testid="lux-slider"]',
    EV_SLIDER: '[data-testid="ev-slider"]'
    // ...
  },
  // Other component selectors...
};
```

### 3.3 Event Handlers

Extract logic from event handlers to make them more testable:
(Example remains valid)
```typescript
// Before
elements.lightValue.addEventListener('input', (e: Event) => {
  const target = e.target as HTMLInputElement;
  const luxValue = parseFloat(target.value);
  // Complex formatting logic here
  lightMeter.setLuxValue(luxValue); // Assuming lightMeter is an instance
  this.updateLuxLevelIndicator(luxValue);
  // More logic...
});

// After
elements.lightValue.addEventListener('input', this.handleLuxValueChange.bind(this));

private handleLuxValueChange(e: Event): void {
  const target = e.target as HTMLInputElement;
  const luxValue = this.parseLuxValue(target.value);
  this.updateLuxDisplay(luxValue);
  lightMeter.setLuxValue(luxValue); // Assuming lightMeter is an instance
  this.updateVisualIndicators(luxValue);
}
```
This approach makes the handler logic:
- Easier to test directly without DOM events
- More modular and reusable
- Clearer in its responsibilities

### 3.4 Dependencies Injection

Modify modules to accept dependencies as parameters (already a practice in the TypeScript modules):
```typescript
// Before
class LightMeterUI {
  private lightMeter: LightMeter;
  constructor() {
    this.lightMeter = new LightMeter(); // or global LightMeter
  }
}

// After
interface ILightMeterUIDependencies {
  lightMeter: ILightMeter; // Use interfaces for dependencies
  eventBus: IEventBus;
}
class LightMeterUI {
  private lightMeter: ILightMeter;
  private eventBus: IEventBus;
  constructor(dependencies: ILightMeterUIDependencies) {
    this.lightMeter = dependencies.lightMeter;
    this.eventBus = dependencies.eventBus;
  }
}
```
This allows for:
- Easy mocking of dependencies in tests
- Better isolation of the unit under test
- Clearer understanding of component dependencies

### 3.5 HTML Structure

Define component templates or ensure UI components manage their own DOM structure, making it easier to set up for tests.
(The original content about `LIGHT_METER_TEMPLATE` is a valid approach, though direct DOM manipulation within component classes is also common.)

## 4. Test Structure and Organization (TypeScript Focus)

### 4.1 Directory Structure

Adopt a consistent structure for TypeScript tests:
*   **Co-location:** Place test files next to the source files (e.g., `camera.ts` and `camera.test.ts` in the same directory).
*   **`__tests__` Subdirectory:** Alternatively, for modules with multiple test files or complex fixtures, use a `__tests__` subdirectory (e.g., `ts/core/light-meter/` and `ts/core/light-meter/__tests__/`).
*   **Fixtures:** If needed, place test fixtures (mock data, HTML snippets) in a `fixtures` or `__fixtures__` subdirectory within the test directory.

Example for TypeScript:
```
ts/
  core/
    camera.ts
    camera.test.ts
    film.ts
    film.test.ts
    light-meter/
      light-meter.ts
      light-meter.test.ts
      __tests__/
        conditions-provider.test.ts
        core-light-values.test.ts
      __fixtures__/
        sample-light-data.json
  ui/
    camera/
      camera-ui.ts
      camera-ui.test.ts
    // ...
```

### 4.2 Jest Configuration

Ensure `jest.config.js` is configured for TypeScript:
```javascript
// jest.config.js
module.exports = {
  preset: 'ts-jest', // Use ts-jest preset
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['./jest.setup.js'], // For global test setup
  moduleDirectories: ['node_modules', 'src', 'ts'], // Adjust as per your source structure
  testMatch: ['**/__tests__/**/*.+(ts|tsx|js)', '**/?(*.)+(spec|test).+(ts|tsx|js)'],
  transform: {
    '^.+\.(ts|tsx)$': 'ts-jest',
  },
  collectCoverage: true,
  collectCoverageFrom: [
    'ts/**/*.ts', // Collect coverage from TypeScript files
    '!ts/**/*.d.ts', // Exclude declaration files
    '!ts/**/__tests__/**', // Exclude test files themselves
    '!ts/**/__mocks__/**', // Exclude mocks
  ],
  moduleNameMapper: {
    '\.(css|less)$': '<rootDir>/__mocks__/styleMock.js',
    '\.(jpg|jpeg|png|gif|svg)$': '<rootDir>/__mocks__/fileMock.js',
    // Add path aliases from tsconfig.json if used in tests
    // Example: '@/(.*)': '<rootDir>/ts/$1'
  },
};
```
*(Note: The user should verify their `jest.config.js` against this example and adapt it.)*

### 4.3 HTML Loading for Tests

For UI component tests that require a DOM, ensure the component's HTML structure is correctly set up. This can be done by:
*   Having the component class render its own HTML into a provided container.
*   Using a testing library (like Testing Library) that handles rendering components.
*   Loading minimal, representative HTML snippets in `beforeEach` blocks.

Avoid testing against the full `index.html` if possible, to keep tests focused and less brittle.

## 5. Testing Implementation Approach (TypeScript Focus)

### 5.1 Unit Tests

*   **Focus:** Test individual functions, methods, or classes in isolation.
*   **Core Logic:** Prioritize comprehensive unit tests for all public methods in core TypeScript modules (`Camera.ts`, `Film.ts`, `Exposure.ts`, `LightMeter.ts`, `Timer.ts`).
    *   Mock all external dependencies (e.g., `EventBus`, `StorageService`, other core modules).
    *   Verify correct return values, state changes, and event emissions (using `jest.spyOn` for event bus methods).
    *   Test edge cases, error handling, and different input combinations.
*   **Utilities:** Ensure all utility functions (e.g., in `ts/utils/`) have robust unit tests covering their logic.

### 5.2 Component Tests (UI)

*   **Focus:** Test individual UI components (e.g., `CameraUI.ts`, `FilmUI.ts`) to verify their rendering, event handling, and interaction with core logic (via `EventBus` or direct calls to injected services).
*   **Strategy:**
    1.  Render the component with necessary props and mocked dependencies.
    2.  Verify initial rendering: check for key elements, default values, and correct display based on initial state.
    3.  Simulate user interactions (e.g., clicks, input changes) using testing utilities or direct method calls if appropriate.
    4.  Assert that the correct methods on core modules are called or the correct events are emitted.
    5.  Assert that the DOM updates correctly in response to simulated events from core modules (e.g., an `EventBus` event triggering a display change).
*   **Tools:**
    *   Jest for assertions and mocking.
    *   `jsdom` (provided by Jest's default environment) for basic DOM manipulation.
    *   Consider `@testing-library/dom` or similar for more user-centric DOM interaction testing if needed, but start with direct DOM checks and event simulation.

### 5.3 Integration Tests

*   **Focus:** Test the interaction between multiple components or modules.
    1.  **Core Module Interactions:** Verify workflows involving several core modules (e.g., `LightMeter` reading -> `Exposure` calculation -> `Film` reciprocity adjustment).
        *   Use real instances of the modules under test.
        *   Mock external systems (like `Storage`) and potentially the `EventBus` to spy on events or control event flow if necessary.
    2.  **UI-Core Integration:** Test the flow from a UI interaction, through the UI component, to the core logic module, and back to a UI update via events.
        *   Instantiate the UI component and its associated core logic module(s).
        *   Simulate user action on the UI.
        *   Verify changes in the core logic state and/or subsequent UI updates.
*   **Scope:** Keep integration tests focused on specific, critical workflows. They should not replace end-to-end tests but ensure key integration points are working.

## 6. Testing Priorities

1.  **Core Logic Unit Tests (TypeScript):** Highest priority. Ensure the foundational business logic in `ts/core/` modules is robust and reliable. This includes `Exposure`, `Film`, `Camera`, `LightMeter`, and `Timer`.
2.  **Test Migration:** Migrate existing JavaScript tests for modules that have been converted to TypeScript. This ensures no loss of coverage and leverages the benefits of TS testing.
3.  **UI Component Tests (TypeScript):** Test UI components for rendering logic, user interactions, and communication with core services/event bus.
4.  **Integration Tests:** Develop integration tests for critical workflows between core modules and between UI and core logic.
5.  **Utility Function Tests:** Ensure all helper and utility functions are well-tested.

## 7. Implementation Timeline

*   **Ongoing:** As new TypeScript modules or components are developed, unit/component tests should be written concurrently (TDD is encouraged).
*   **Short-Term (Next 1-2 Sprints/Iterations):**
    *   Complete unit test migration for `Camera.ts` and `Film.ts`.
    *   Achieve high unit test coverage for all methods in `Exposure.ts`, `LightMeter.ts`, and `Timer.ts`.
    *   Begin developing component tests for primary UI components migrated to TypeScript (e.g., `CameraUI.ts`, `FilmUI.ts`, `NewLightMeterUI.ts`).
*   **Mid-Term (Next 3-4 Sprints/Iterations):**
    *   Complete component test coverage for all major UI views.
    *   Implement initial integration tests for key user flows (e.g., full exposure calculation cycle).
*   **Long-Term:** Maintain high test coverage. Regularly review and update tests as the application evolves. Explore end-to-end testing options if deemed necessary for critical PWA functionalities.

## 8. Effective Mocking and Testing Strategies with Jest (TypeScript Focus)

Working with the `LightMeter` component and its tests highlighted several key strategies for effective testing in a TypeScript and event-driven environment using Jest:

### 8.1. Strict Mock Adherence to Interfaces
   - **Principle**: When mocking dependencies (e.g., `ICoreLightValues`, `ICameraMeter`), ensure the mock object strictly implements the TypeScript interface of the dependency.
   - **Benefit**: This catches contract mismatches early (e.g., missing methods, incorrect return types for mock functions) and ensures tests are based on the actual expected behavior of the dependency.
   - **Example**:
     ```typescript
     // In your test setup
     const mockCoreLightValues: jest.Mocked<ICoreLightValues> = {
       getLux: jest.fn().mockReturnValue(100),
       getEV: jest.fn().mockReturnValue(testLuxToEv(100)),
       getMode: jest.fn().mockReturnValue(MeteringMode.Lux),
       getValueSource: jest.fn().mockReturnValue(ValueSource.Initialization),
       getCalibrationConstant: jest.fn().mockReturnValue(12.5),
       setLux: jest.fn(),
       setEV: jest.fn(),
       setMode: jest.fn(),
       setCalibrationConstant: jest.fn(),
       loadSettings: jest.fn(),
       saveSettings: jest.fn(),
       eventBus: new EventBus(), // Or a mocked EventBus instance
     };
     ```

### 8.2. Synchronizing Mock State Before Event Simulation
   - **Principle**: If a test involves simulating an event from a mocked dependency that causes the System Under Test (SUT) to query that dependency, ensure the mock's state (e.g., return values of its getter methods) is updated *before* the event callback is triggered.
   - **Benefit**: This accurately reflects how a real dependency would behave – its internal state changes, *then* it emits an event, and *then* the SUT reacts and potentially reads the new state.
   - **Example (from `LightMeter` tests)**:
     ```typescript
     // Before triggering the CoreLightValuesEvents.VALUE_SET callback:
     (mockCoreLightValues.getLux as jest.Mock).mockReturnValue(testPayload.lux);
     (mockCoreLightValues.getEV as jest.Mock).mockReturnValue(testPayload.ev);
     (mockCoreLightValues.getMode as jest.Mock).mockReturnValue(testPayload.mode);

     valueSetCallback(testPayload); // Now LightMeter will get the new values
     ```

### 8.3. Spying on Specific Event Bus Instances
   - **Principle**: If a component (like `LightMeter`) subscribes to events from a dependency's *own* event bus instance (e.g., `coreLightValues.eventBus`), ensure your test spies on or checks the mock calls of *that specific instance*, not just a globally mocked event bus.
   - **Benefit**: Accurately tests the SUT's interaction with the correct event source.
   - **Example**:
     ```typescript
     // In LightMeter, it subscribes to mockCoreLightValues.eventBus
     // So, in the test:
     const eventRegistration = mockCoreLightValues.eventBus.on.mock.calls.find(
       call => call[0] === CoreLightValuesEvents.VALUE_SET
     );
     expect(eventRegistration).toBeDefined();
     const valueSetCallback = eventRegistration[1];
     ```

### 8.4. Verifying State: Getters vs. Direct Event Emissions
   - **Principle**: Sometimes, a component might update its internal state based on an event, but not emit a broad "status changed" event if the overall operational state (e.g., `Ready`, `Error`) hasn't changed. In such cases, verify the state update by calling the SUT's getter methods after the event, rather than solely relying on a specific "status changed" event emission.
   - **Benefit**: Leads to more robust tests that verify the actual state rather than coupling tightly to specific event emission patterns that might be conditional.
   - **Example (from `LightMeter` tests for `VALUE_SET` from `CoreLightValues`)**:
     ```typescript
     valueSetCallback(testPayload);

     // Instead of expecting LIGHT_METER_STATUS_CHANGED immediately:
     const currentStatus = lightMeter.getStatus();
     expect(currentStatus.lux).toBe(testPayload.lux);
     expect(currentStatus.ev).toBe(testPayload.ev);
     // ... etc.
     ```

### 8.5. Using Event Enums for Clarity and Safety
   - **Principle**: When subscribing to or emitting events, use predefined event name enums (e.g., `AppEvents`, `CoreLightValuesEvents`) rather than raw strings.
   - **Benefit**: Prevents typos, improves readability, and leverages TypeScript's type safety.
   - **Example**:
     ```typescript
     // Good:
     expect(mockEventBus.emit).toHaveBeenCalledWith(AppEvents.LIGHT_METER_LUX_CHANGED, /* ... */);
     // Avoid:
     // expect(mockEventBus.emit).toHaveBeenCalledWith('lightMeterLuxChanged', /* ... */);
     ```

### 8.6. Accounting for Defined Initial State
   - **Principle**: Tests should respect the SUT's defined initial state. For example, if `LightMeter` initializes with `activeCondition` and `activeScenario` as `null`, tests for initial status should assert this.
   - **Benefit**: Ensures tests accurately reflect the component's contract from instantiation.
   - **Example (from `LightMeter` initialization test)**:
     ```typescript
     const status = lightMeter.getStatus();
     expect(status.condition).toBeNull(); // Or undefined, per actual implementation
     expect(status.scenario).toBeNull(); // Or undefined
     ```

### 8.7. Effective DOM and Browser API Mocking
   - **Principle**: When testing components that interact with browser APIs (like camera access or canvas manipulation), create detailed mocks that properly simulate the API behavior.
   - **Benefit**: Tests remain fast and reliable while accurately verifying interactions with browser APIs.
   - **Example (from `CameraMeter` tests)**:
     ```typescript
     // Mock video element with necessary properties and methods
     const mockVideoElement = {
       srcObject: null,
       width: 640,
       height: 480,
       play: jest.fn().mockResolvedValue(undefined),
       addEventListener: jest.fn(),
       removeEventListener: jest.fn()
     } as unknown as HTMLVideoElement;
     
     // Mock MediaStream with tracks that can be stopped
     const mockTrack = { stop: jest.fn() };
     const mockStream = {
       getTracks: jest.fn().mockReturnValue([mockTrack])
     } as unknown as MediaStream;
     ```

### 8.8. Testing Asynchronous Processes Without Timeouts
   - **Principle**: For components with asynchronous operations (like stream processing), design tests to directly invoke and verify the relevant methods instead of waiting for async operations to complete naturally.
   - **Benefit**: Tests run faster, are more deterministic, and avoid timeout issues while still verifying the correct behavior.
   - **Example (from `CameraMeter` stream starting test)**:
     ```typescript
     // Instead of waiting for the full async flow:
     test('should directly call methods for streamStart success', async () => {
       // Set up initial state
       cameraMeter._videoElement = mockVideoElement;
       cameraMeter._canvasElement = mockCanvasElement;
       cameraMeter._status = CameraMeterStatus.PermissionGranted;
       
       // Directly call the internal method
       await cameraMeter._startStream();
       
       // Verify state changes and event emissions
       expect(cameraMeter._status).toBe(CameraMeterStatus.Streaming);
       expect(eventBus.emit).toHaveBeenCalledWith(
         AppEvents.INTERNAL_CAMERA_METER_STREAM_STARTED, 
         expect.any(Object)
       );
     });
     ```

By applying these strategies, tests become more accurate, maintainable, and provide greater confidence in the component's behavior according to its defined contracts and interactions.
