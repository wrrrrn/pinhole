# Pinhole Photography Assistant - Contracts and Interfaces

This document outlines the primary interfaces, data structures, and event contracts for the components within the Pinhole Photography Assistant, focusing on the Light Meter module.

## Table of Contents

1.  [Core Service Interfaces](#core-service-interfaces)
    *   [ILightMeter](#ilightmeter)
    *   [ICoreLightValues](#icorelightvalues)
    *   [ICameraMeter](#icamerameter)
    *   [IScenarioProvider](#iscenariaprovider)
2.  [Data Model Interfaces](#data-model-interfaces)
    *   [ILightingCondition](#ilightingcondition)
    *   [IScenario](#iscenario)
3.  [Key Data Structures & Enums](#key-data-structures--enums)
    *   [ILightMeterStatus](#ilightmeterstatus)
    *   [ILightMeterReadings](#ilightmeterreadings)
    *   [MeteringMode](#meteringmode)
    *   [ValueSource](#valuesource)
    *   [CameraMeterStatus](#camerameterstatus)
4.  [Event System (IEventBus)](#event-system-ieventbus)
    *   [Key Application Events](#key-application-events)
5.  [Camera and Exposure System Interfaces](#camera-and-exposure-system-interfaces)
    *   [Camera Class](#camera-class)
    *   [ICameraSettingsDetails](#icamerasettingsdetails)
    *   [Exposure Class](#exposure-class)
    *   [Camera Adapter Pattern](#camera-adapter-pattern)
6.  [Light Meter UI Interfaces](#light-meter-ui-interfaces)
    *   [LightMeterUIElements](#lightmeteruielements)
    *   [Light Meter UI Layout Contract](#light-meter-ui-layout-contract)
    *   [Camera Mode Layout Specifications](#camera-mode-layout-specifications)
    *   [Light Meter UI Events](#light-meter-ui-events)
    *   [Visual State Management](#visual-state-management)

---

## 1. Core Service Interfaces

These interfaces define the contracts for the main services within the light meter system.

### `ILightMeter`

**Path:** `ts/core/light-meter/interfaces/light-meter.interface.ts`

The public-facing API for the light meter system. This is the main facade interface that coordinates all light metering functionality. It orchestrates interactions between `ICoreLightValues`, `ICameraMeter`, and `IScenarioProvider`. Upon initialization, properties like `activeConditionId` and `activeScenarioId` within the status object (retrieved via `getStatus()`) will be `undefined` until a condition/scenario is explicitly set or derived.

**Methods:**

*   `getStatus(): ILightMeterStatus`: Retrieves the current comprehensive status of the light meter.
*   `setMode(mode: MeteringMode, source: ValueSource): void`: Sets the active metering mode (e.g., Lux, EV, Camera).
*   `setLux(lux: number, source: ValueSource): void`: Manually sets the Lux value.
*   `setEV(ev: number, source: ValueSource): void`: Manually sets the EV (Exposure Value).
*   `startCamera(): Promise<void>`: Initiates the camera stream for camera-based metering.
*   `stopCamera(): Promise<void>`: Stops the camera stream.
*   `requestCameraPermission(): Promise<boolean>`: Requests permission to use the camera.
*   `setCalibrationConstant(constant: number): void`: Sets the calibration constant for light readings.
*   `getActiveConditionId(): string | undefined`: Gets the ID of the currently active lighting condition.
*   `getActiveScenarioId(): string | undefined`: Gets the ID of the currently active scenario.
*   `setActiveConditionById(conditionId: string, source: ValueSource): void`: Sets the current lighting condition by its ID.
*   `cycleToNextCondition(direction: 'next' | 'prev', source: ValueSource): void`: Cycles to the next or previous lighting condition.
*   `cycleToNextScenario(direction: 'next' | 'prev', source: ValueSource): void`: Cycles to the next or previous scenario within the active condition.
*   `adjustReading(adjustType: 'coarse' | 'fine', adjustDirection: 'increase' | 'decrease'): void`: Adjusts the light reading. Coarse adjustments cycle through conditions, fine adjustments multiply/divide by 1.1.
*   `isCameraStreaming(): boolean`: Returns true if the camera is actively streaming.
*   `getCurrentReadings(): ILightMeterReadings`: Returns the current light meter readings.
*   `getCameraMeterStatus(): CameraMeterStatus`: Returns the current camera meter status.

**Events Emitted (via `IEventBus`):**

*   `AppEvents.LIGHT_METER_STATUS_CHANGED` (`ILightMeterStatus`): When any part of the light meter's status changes. This event typically signifies a change in the overall operational state (e.g., `Ready`, `Metering`, `Error`) or a significant configuration update. Granular value changes (e.g., Lux, EV) that don't alter the operational state will primarily trigger more specific events like `LIGHT_METER_READINGS_UPDATED` or `LIGHT_METER_LUX_CHANGED`, though the values within `ILightMeterStatus` will reflect all current readings.
*   `AppEvents.LIGHT_METER_MODE_CHANGED` (`{ mode: MeteringMode, source: ValueSource }`): When the metering mode changes.
*   `AppEvents.LIGHT_METER_READINGS_UPDATED` (`ILightMeterReadings`): When core light readings (Lux/EV) are updated.
*   `AppEvents.LIGHT_METER_LUX_CHANGED` (`{ lux: number, source: ValueSource }`): When the Lux value changes.
*   `AppEvents.LIGHT_METER_EV_CHANGED` (`{ ev: number, source: ValueSource }`): When the EV value changes.
*   `AppEvents.LIGHT_METER_CONDITION_CHANGED` (`{ conditionId: string | undefined, scenarioId: string | undefined, source: ValueSource }`): When the active lighting condition changes.
*   `AppEvents.LIGHT_METER_SCENARIO_CHANGED` (`{ scenarioId: string | undefined, source: ValueSource }`): When the active scenario changes.
*   `AppEvents.LIGHT_METER_CALIBRATION_CHANGED` (`{ constant: number }`): When the calibration constant is updated.
*   `AppEvents.LIGHT_METER_CAMERA_STREAM_STARTED` (`{ stream: MediaStream }`): When the camera stream successfully starts.
*   `AppEvents.LIGHT_METER_CAMERA_STREAM_STOPPED` (`void`): When the camera stream stops.
*   `AppEvents.LIGHT_METER_CAMERA_STREAM_ERROR` (`{ error?: Error }`): When a camera stream error occurs. The light meter will automatically fallback to Lux mode.
*   `AppEvents.LIGHT_METER_CAMERA_PERMISSION_DENIED` (`{ error: Error }`): When camera permission is denied. The light meter will automatically fallback to Lux mode.
*   `AppEvents.LIGHT_METER_ACTIVE_CONDITION_CHANGED` (`{ condition: ILightingCondition | null, scenario: IScenario | null }`): When the active condition/scenario pair changes.

**Important Behaviors:**
- When camera errors occur (stream error or permission denied), the light meter automatically falls back to Lux mode to ensure continued operation.
- The light meter properly handles internal camera meter events and re-emits them as public events for UI consumption.

### `ICoreLightValues`

**Path:** `ts/core/light-meter/interfaces/core-light-values.interface.ts`

Manages the fundamental light values (Lux, EV), their source, and the current metering mode. It converts between units and ensures values stay within valid ranges. Provides the foundation for all light measurement functionality in the application.

**Properties (accessed via getters/setters):**

*   `lux: number`
*   `ev: number`
*   `mode: MeteringMode`
*   `valueSource: ValueSource`
*   `calibrationConstant: number`

**Methods:**

*   `getLux(): number`
*   `getEV(): number`
*   `getMode(): MeteringMode`
*   `getValueSource(): ValueSource`
*   `getCalibrationConstant(): number`
*   `setLux(lux: number, source: ValueSource): void`
*   `setEV(ev: number, source: ValueSource): void`
*   `setMode(mode: MeteringMode, source: ValueSource): void` - **Updated June 3, 2025**: Always emits events even when the mode and source values don't change, ensuring consistent behavior for UI components that rely on these events for updates. This behavior is intentional and ensures UI synchronization, even though it might generate redundant events.
*   `setCalibrationConstant(constant: number): void`
*   `loadSettings(): void` (For loading persisted calibration/mode)
*   `saveSettings(): void` (For saving calibration/mode)

**Events Emitted (via its own `eventBus` instance, typically relayed by `LightMeter`):**

*   `CoreLightValuesEvents.VALUE_SET` (`{ lux: number, ev: number, mode: MeteringMode, source: ValueSource }`): When Lux, EV, or mode is set.
*   `CoreLightValuesEvents.MODE_CHANGED` (`{ mode: MeteringMode, source: ValueSource }`): When the metering mode changes. This event is emitted even when setting to the same mode, ensuring UI components are always updated.
*   `CoreLightValuesEvents.CALIBRATION_CHANGED` (`{ constant: number }`): When the calibration constant is updated.

### `ICameraMeter`

**Path:** `ts/core/light-meter/interfaces/camera-meter.interface.ts`

Handles all camera-related operations for light metering, including stream management and deriving light values from the camera feed.

**Methods:**

*   `getStatus(): CameraMeterStatus`: Gets the current status of the camera meter.
*   `isStreaming(): boolean`: Checks if the camera is currently streaming.
*   `hasPermission(): boolean`: Checks if camera permission has been granted.
*   `requestPermission(): Promise<boolean>`: Requests camera access permission from the user.
*   `startStream(): Promise<void>`: Starts the camera video stream.
*   `stopStream(): Promise<void>`: Stops the camera video stream.
*   `setCalibrationFactor(factor: number): void`: Sets a calibration factor specific to camera readings.
*   `getCalibrationFactor(): number | undefined`: Gets the camera-specific calibration factor.

**Events Emitted (via its own `eventBus` instance, typically relayed by `LightMeter`):**

*   `CameraMeterEvents.STATUS_CHANGED` (`{ status: CameraMeterStatus }`): When the camera's operational status changes.
*   `CameraMeterEvents.STREAM_STARTED`: When the camera stream successfully starts.
*   `CameraMeterEvents.STREAM_STOPPED`: When the camera stream stops.
*   `CameraMeterEvents.ERROR` (`{ errorType: string, message: string }`): When an error occurs (e.g., permission denied, device unavailable).
*   `CameraMeterEvents.DEVICES_CHANGED` (Payload TBD, e.g., `List<MediaDeviceInfo>`): When available camera devices change.
*   `AppEvents.LIGHT_METER_BUILT_IN_READING_UPDATED` (`{ lux: number }`): When a new light reading is derived from the camera stream.

### `IScenarioProvider`

**Path:** `ts/core/light-meter/interfaces/scenario-provider.interface.ts` (Describes the contract of `ScenarioProvider.ts`)

Manages and provides access to a hierarchical structure of lighting data, comprising `ILightingCondition` objects and their child `IScenario` objects. It's named `ScenarioProvider` as key methods focus on providing specific `IScenario` instances based on various inputs (e.g., time, light value, ID).

**Methods:**

*   `getConditions(): ILightingCondition[]`: Retrieves all available lighting conditions.
*   `getScenariosForCondition(conditionId: string): IScenario[]`: Gets all scenarios for a given lighting condition ID.
*   `getDefaultScenarioForCondition(conditionId: string): IScenario | undefined`: Gets the default scenario for a given lighting condition ID.
*   `getScenarioById(scenarioId: string): IScenario | undefined`: Gets a specific scenario by its ID.
*   `getScenarioForValue(value: number, mode: MeteringMode.Lux | MeteringMode.EV): IScenario`: Finds the scenario that most closely matches a given Lux or EV value.
*   `getScenarioForTime(date: Date): IScenario`: Provides a best-guess lighting scenario based on the current time.

---

## 2. Data Model Interfaces

These interfaces define the structure of data objects used within the light meter system.

### `ILightingCondition`

**Path:** `ts/core/light-meter/interfaces/lighting-condition.interface.ts`

Represents a general lighting condition (e.g., Sunny, Overcast, Indoors).

**Properties:**

*   `readonly id: string`: Unique identifier.
*   `readonly name: string`: Display name (e.g., "Bright Sunlight").
*   `readonly description?: string`: Optional descriptive text.
*   `readonly scenarios: IScenario[]`: Array of specific scenarios under this condition.
*   `readonly defaultScenarioId: string`: ID of the default scenario for this condition.
*   `readonly minLux: number`: Minimum Lux value typical for this condition.
*   `readonly maxLux: number`: Maximum Lux value typical for this condition.
*   `readonly minEV: number`: Minimum EV typical for this condition.
*   `readonly maxEV: number`: Maximum EV typical for this condition.
*   `readonly conditionColor?: string`: Optional color code associated with the condition for UI purposes.

### `IScenario`

**Path:** `ts/core/light-meter/interfaces/scenario.interface.ts`

Represents a specific lighting scenario within a broader `ILightingCondition` (e.g., "Direct Sunlight" under "Sunny").

**Properties:**

*   `readonly id: string`: Unique identifier.
*   `readonly name: string`: Display name (e.g., "Midday Sun").
*   `readonly description?: string`: Optional descriptive text.
*   `readonly lux: number`: Typical Lux value for this scenario.
*   `readonly ev: number`: Typical EV for this scenario.
*   `readonly isDefault: boolean`: Whether this is the default scenario for its parent condition.
*   `readonly parentConditionId: string`: ID of the `ILightingCondition` this scenario belongs to.
*   `readonly applicableModes: MeteringMode[]`: Metering modes for which this scenario is relevant.

---

## 3. Key Data Structures & Enums

### Value Limits

**Path:** `ts/core/light-meter/core-light-values.ts`

**Lux Value Range:**
* **Minimum:** 0.001 lux (effectively 0, but a small positive value is used for calculations)
* **Maximum:** 130,000 lux (fixed value as of June 2025)
  * Previously calculated as EV100ToLux(MAX_EV_VALUE, DEFAULT_CALIBRATION_CONSTANT_K)
  * Now uses a hard-coded constant for better readability and predictability

**EV Value Range:**
* **Minimum:** -7 EV (for extremely low light conditions)
* **Maximum:** 21 EV (for very bright conditions)

### `ILightMeterStatus`

**Path:** `ts/core/light-meter/interfaces/light-meter.interface.ts`

A comprehensive object representing the current state of the light meter.

**Properties:**

*   `lux: number`: Current Lux value.
*   `ev: number`: Current Exposure Value.
*   `mode: MeteringMode`: Current metering mode.
*   `valueSource: ValueSource`: How the current values were set (e.g., sensor, manual, system).
*   `calibrationConstant: number`: Current calibration constant.
*   `activeConditionId?: string`: ID of the currently selected lighting condition.
*   `activeScenarioId?: string`: ID of the currently selected scenario.
*   `activeConditionName?: string`: Name of the active condition.
*   `activeScenarioName?: string`: Name of the active scenario.
*   `cameraStatus: CameraMeterStatus`: Current status of the camera meter.
*   `isCameraStreaming: boolean`: True if the camera is actively streaming.
*   `hasCameraPermission: boolean`: True if camera permission has been granted.

### `ILightMeterReadings`

**Path:** `ts/core/light-meter/interfaces/light-meter.interface.ts`

Represents the core light readings.

**Properties:**

*   `lux: number`
*   `ev: number`

### `MeteringMode` (Enum)

**Path:** `ts/core/light-meter/interfaces/light-meter.interface.ts`

Defines the different ways light can be metered.

*   `Lux`: Metering based on Lux values.
*   `EV`: Metering based on Exposure Values.
*   `Camera`: Metering using the device camera.
*   `Condition`: Metering based on pre-defined lighting conditions/scenarios.

### `ValueSource` (Enum)

**Path:** `ts/core/light-meter/interfaces/light-meter.interface.ts`

Indicates the origin of the current light meter values.

*   `Initialization`: Set during component initialization.
*   `UserManual`: Manually input by the user (e.g., slider, direct input).
*   `UserSelection`: Selected by the user (e.g., choosing a condition/scenario).
*   `CameraSensor`: Derived from the camera sensor.
*   `System`: Set by the system (e.g., auto-adjustment based on conditions).
*   `ManualInput`: User manually entered a value.
*   `Slider`: Value changed via UI slider.
*   `FineAdjustment`: Value adjusted using fine adjustment controls (+/- 10%).
*   `CoarseAdjustment`: Value adjusted using coarse adjustment controls (condition cycling).

### `CameraMeterStatus` (Enum)

**Path:** `ts/core/light-meter/interfaces/camera-meter.interface.ts`

Defines the possible operational states of the `CameraMeter`.

*   `Idle`: Not active, no stream.
*   `PermissionRequested`: Awaiting user permission for camera access.
*   `PermissionGranted`: Permission granted, but not yet streaming.
*   `PermissionDenied`: User denied camera access.
*   `Initializing`: Camera is starting up.
*   `Streaming`: Camera is actively capturing video.
*   `Stopping`: Camera stream is in the process of stopping.
*   `ErrorDeviceNotFound`: No suitable camera device found.
*   `ErrorStreamFailed`: Failed to start or maintain the stream.
*   `ErrorUnknown`: An unspecified error occurred.

---

## 4. Event System (IEventBus)

**Path:** `ts/utils/event-bus.ts`

The application uses a central `IEventBus` for decoupled communication between components.

**Core Methods:**

*   `on<T extends object>(eventName: EventName<T>, callback: EventCallback<T>): void`: Subscribes to an event.
*   `off<T extends object>(eventName: EventName<T>, callback: EventCallback<T>): void`: Unsubscribes from an event.
*   `emit<T extends object>(eventName: EventName<T>, payload?: T): void`: Dispatches an event with an optional payload.
*   `once<T extends object>(eventName: EventName<T>, callback: EventCallback<T>): void`: Subscribes to an event for a single emission.

### Key Application Events (`AppEvents`)

**Path:** `ts/constants/app-events.ts`

These are globally recognized event names used for communication, particularly by `LightMeter` and consumed by UI components or other services.

*   `LIGHT_METER_STATUS_CHANGED`: Payload `ILightMeterStatus`.
*   `LIGHT_METER_MODE_CHANGED`: Payload `{ mode: MeteringMode, source: ValueSource }`.
*   `LIGHT_METER_READINGS_UPDATED`: Payload `ILightMeterReadings`.
*   `LIGHT_METER_CONDITION_CHANGED`: Payload `{ conditionId: string | undefined, scenarioId: string | undefined, source: ValueSource }`.
*   `LIGHT_METER_SCENARIO_CHANGED`: Payload `{ scenarioId: string | undefined, source: ValueSource }`.
*   `LIGHT_METER_CALIBRATION_CHANGED`: Payload `{ constant: number }`.
*   `LIGHT_METER_CAMERA_STATUS_CHANGED`: Payload `{ status: CameraMeterStatus }` (Often part of the full `ILightMeterStatus` payload on `LIGHT_METER_STATUS_CHANGED`).
*   `LIGHT_METER_BUILT_IN_READING_UPDATED`: Payload `{ lux: number }` (Emitted by `CameraMeter`, potentially consumed by `LightMeter` to update `CoreLightValues`).

---

## 5. Camera and Exposure System Interfaces

### `Camera` Class

**Path:** `ts/core/camera.ts`

The Camera class manages pinhole camera settings and calculations.

**Constructor:**
- `constructor(eventBus: EventBus, storage: typeof Storage)`

**Key Methods:**
- `setFocalLength(length: number): void` - Sets focal length in mm
- `setPinholeDiameter(diameter: number): void` - Sets pinhole diameter in mm  
- `getFocalLength(): number` - Returns current focal length
- `getPinholeDiameter(): number` - Returns current pinhole diameter
- `getFStop(): number` - Returns calculated f-stop value
- `getSettings(): ICameraSettingsDetails` - Returns all camera settings including f-stop

**Events Emitted:**
- `AppEvents.CAMERA_FOCAL_LENGTH_CHANGED` - When focal length changes
- `AppEvents.CAMERA_PINHOLE_DIAMETER_CHANGED` - When pinhole diameter changes
- `AppEvents.CAMERA_F_STOP_CHANGED` - When calculated f-stop changes
- `AppEvents.CAMERA_SETTINGS_LOADED` - When settings are loaded from storage

### `ICameraSettingsDetails`

**Path:** `ts/core/camera.ts`

```typescript
interface ICameraSettingsDetails {
  focalLength: number;
  pinholeDiameter: number;
  fStop: number; // Always present as it's calculated
}
```

### `Exposure` Class

**Path:** `ts/core/exposure.ts`

Calculates exposure times based on camera, film, and light meter data.

**Constructor:**
- `constructor(camera: ICamera, film: IFilm, lightMeter: ILightMeter, eventBus: EventBus)`

**Key Methods:**
- `calculate(): IExposureCalculationResult` - Performs exposure calculation
- `getLastCalculation(): IExposureCalculationData | null` - Returns last calculation result

**Events Emitted:**
- `AppEvents.EXPOSURE_CALCULATED` - When exposure calculation completes

### Camera Adapter Pattern

To bridge compatibility between the TypeScript Camera class and UI components expecting the ICamera interface, a CameraAdapter class is used:

```typescript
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
```

---

## 6. Light Meter UI Interfaces

### `LightMeterUIElements`

**Path:** `ts/ui/light-meter/light-meter-ui-types.ts`

Defines all DOM element references used by the Light Meter UI component.

```typescript
interface LightMeterUIElements {
  // Mode selector elements
  luxModeButton: HTMLButtonElement;
  evModeButton: HTMLButtonElement;
  cameraModeButton: HTMLButtonElement;
  
  // Main display elements
  mainValueDisplay: HTMLElement;
  primaryValue: HTMLElement;
  secondaryValue: HTMLElement;
  conditionRangeDisplay: HTMLElement;
  
  // Camera elements
  cameraControls: HTMLElement;
  cameraVideo: HTMLVideoElement;
  cameraOverlayButtons: HTMLElement;
  startCameraButton: HTMLButtonElement;
  stopCameraButton: HTMLButtonElement;
  cameraStatus: HTMLElement;
  cameraError: HTMLElement;
  
  // Interactive elements
  conditionPillsContainer: HTMLElement;
  gradientBar: HTMLElement;
  gradientMarker: HTMLElement;
  currentScenario: HTMLElement;
  
  // Adjustment controls
  coarseDecreaseButton: HTMLButtonElement;
  coarseIncreaseButton: HTMLButtonElement;
  fineDecreaseButton: HTMLButtonElement;
  fineIncreaseButton: HTMLButtonElement;
}
```

### Light Meter UI Layout Contract

The Light Meter UI follows a strict vertical layout hierarchy:

1. **Mode Selector Tabs** - Three tabs for mode switching (Lux, EV, Camera)
2. **Main Value Display Area** - Flexible container for values or camera video
3. **Condition Pills Container** - Horizontally scrollable scenario presets
4. **Gradient Bar** - 48px height interactive light visualization
5. **Coarse Adjustment Controls** - Condition cycling buttons
6. **Fine Adjustment Controls** - ±10% adjustment buttons

### Camera Mode Layout Specifications

```typescript
interface CameraModeLayout {
  // Camera controls fill the main value area
  cameraControls: {
    position: 'absolute';
    top: 0;
    left: 0;
    width: '100%';
    height: '100%';
  };
  
  // Video element fills the container
  cameraVideo: {
    width: '100%';
    height: '100%';
    objectFit: 'cover';
  };
  
  // Overlay buttons positioned at bottom
  cameraOverlayButtons: {
    position: 'absolute';
    bottom: '20px';
    left: '50%';
    transform: 'translateX(-50%)';
    backgroundColor: 'rgba(0, 0, 0, 0.7)';
    border: '1px solid rgba(255, 255, 255, 0.3)';
  };
}
```

### Light Meter UI Events

The UI component emits and responds to these events:

**User Interaction Events (Emitted)**:
- Mode button clicks → `setMode()` on LightMeter
- Gradient bar clicks → `setLux()` or `setEV()` based on mode
- Pill clicks → `setActiveScenarioById()`
- Adjustment button clicks → `adjustReading()`
- Camera button clicks → `startCamera()` or `stopCamera()`

**State Update Events (Subscribed)**:
- `LIGHT_METER_MODE_CHANGED` → Update active tab, show/hide elements
- `LIGHT_METER_READINGS_UPDATED` → Update displayed values
- `LIGHT_METER_ACTIVE_CONDITION_CHANGED` → Update gradient marker, pills
- `LIGHT_METER_CAMERA_STATUS_CHANGED` → Update camera UI state

### Visual State Management

```typescript
interface LightMeterUIState {
  // Current mode determines visible elements
  currentMode: MeteringMode;
  
  // Display state
  isLoading: boolean;
  isCameraActive: boolean;
  
  // Visual properties
  gradientPosition: number; // 0-100 percentage
  activeConditionColor: string; // Hex color for background
  textColor: string; // Dynamic based on background
  
  // Active selections
  activeConditionId: string | undefined;
  activeScenarioId: string | undefined;
}
```

---

This document serves as a reference for understanding the contracts and data flow within the Light Meter system. It should be updated as interfaces evolve.
