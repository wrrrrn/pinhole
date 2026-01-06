# Pinhole Photography Assistant - Development Guide

## Overview

This guide outlines the recommended workflow for implementing changes to the Pinhole Photography Assistant application. It emphasizes Test-Driven Development (TDD), using existing tests as references, and ensuring code quality throughout the development process. For UI-specific implementation guidelines, please refer to the detailed [UI Design Guidelines](UI_DESIGN_GUIDELINES.md) document.

## Table of Contents

1. [Development Workflow](#development-workflow)
2. [Test-Driven Development (TDD) Approach](#test-driven-development-tdd-approach)
3. [Using Existing Tests as References](#using-existing-tests-as-references)
4. [Common Development Scenarios](#common-development-scenarios)
5. [Testing Guidelines](#testing-guidelines)
6. [Code Review Checklist](#code-review-checklist)
7. [Troubleshooting](#troubleshooting)

## Development Workflow

### Standard Development Cycle

1. **Understand Requirements**: Begin by thoroughly understanding the feature or fix requirements.
2. **Review Existing Code & Tests**: Explore related components and their test coverage.
3. **Write Tests First**: Follow TDD principles by writing failing tests that define expected behavior.
4. **Implement Code**: Write the minimal code necessary to make tests pass.
5. **Refactor**: Clean up code while maintaining test passing status.
6. **Document**: Update relevant documentation (markdown files, JSDoc comments).
7. **Review**: Conduct self-review against code standards before submission.
8. **Verify**: Run the full test suite to ensure no regressions.

### Managing Incremental Changes

For complex features, break down work into smaller, testable increments:

1. **Feature Decomposition**: Break features into smaller units of work.
2. **Incremental Testing**: Create tests for each increment.
3. **Integration Points**: Clearly identify how increments will integrate together.
4. **Progressive Validation**: Validate each increment before moving to the next.

## Test-Driven Development (TDD) Approach

### The TDD Cycle for Pinhole Photography Assistant

1. **Write a Failing Test**:
   - Identify the specific behavior to implement.
   - Write a test that verifies this behavior.
   - Run the test to confirm it fails (RED).
   - Example: For a new feature in `CoreLightValues`, first add a test in `core-light-values.test.ts`.

2. **Implement Minimal Code**:
   - Write just enough code to make the test pass.
   - Focus on functionality, not optimization.
   - Run the test to confirm it passes (GREEN).

3. **Refactor Code**:
   - Clean up the implementation while keeping tests passing.
   - Look for opportunities to improve design and readability.
   - Ensure the code follows project standards.

### TDD Best Practices

- **Test Isolation**: Each test should run independently without relying on the state from other tests.
- **Mock Dependencies**: Use Jest's mocking capabilities to isolate the code under test.
- **Test Behavior, Not Implementation**: Focus tests on observable behaviors rather than implementation details.
- **Descriptive Test Names**: Use clear, descriptive test names that explain the expected behavior.

## Using Existing Tests as References

The existing test suite serves as an excellent reference for understanding expected behavior and implementation patterns.

### Key Test Files to Reference

- **Core Light Values**: `ts/core/light-meter/__tests__/core-light-values.test.ts`
  - Contains tests for lux/EV value handling, mode changes, and event emission
  - Demonstrates proper event emission patterns, even for redundant calls

- **Light Meter**: `ts/core/light-meter/__tests__/light-meter.test.ts`
  - Shows facade pattern implementation and integration with sub-components
  - Includes mocking strategies for dependencies

- **Camera Meter**: `ts/core/light-meter/__tests__/camera-meter.test.ts`
  - Demonstrates camera stream handling and error scenarios
  - Shows how to mock MediaStream API

### Learning from Existing Tests

When implementing a new feature or fixing a bug:

1. **Find Similar Tests**: Look for tests of similar components or behaviors.
2. **Study Test Structure**: Observe how tests are organized and how edge cases are handled.
3. **Note Mocking Patterns**: Pay attention to how dependencies are mocked.
4. **Examine Assertions**: Study the types of assertions used for different behaviors.

For example, when working with event-emitting classes, reference existing tests to see:
- How events are captured and verified
- How timing issues are managed
- How complex object payloads are tested

## Common Development Scenarios

### 1. Adding a New Feature

1. **Identify Integration Points**: Determine where the feature will integrate with existing code.
2. **Write Interface Tests**: Create tests that define how other components will interact with your feature.
3. **Write Implementation Tests**: Create more detailed tests for the implementation.
4. **Implement Following TDD**: Follow the RED-GREEN-REFACTOR cycle.
5. **Update Documentation**: Document the new feature in relevant markdown files.

### 2. Fixing a Bug

1. **Create Regression Test**: Write a test that reproduces the bug (should fail).
2. **Analyze Root Cause**: Use debugging tools to understand why the bug occurs.
3. **Fix Implementation**: Make the minimal change needed to fix the bug.
4. **Verify Fix**: Confirm the regression test now passes.
5. **Check for Side Effects**: Run the full test suite to ensure no regressions.
6. **Document**: Add comments explaining the fix, especially if it's not obvious.

### 3. Refactoring Existing Code

1. **Ensure Test Coverage**: Verify sufficient test coverage before refactoring.
2. **Create Additional Tests**: Add tests for any uncovered behaviors.
3. **Refactor Incrementally**: Make small, focused changes.
4. **Run Tests Frequently**: Verify tests pass after each change.
5. **Document Design Decisions**: Explain significant architectural decisions.

### 4. UI Component Changes

1. **Review Component Architecture**: Understand how the component interacts with core modules.
2. **Test Event Handling**: Write tests for event subscription and handling.
3. **Mock Core Modules**: Use mocks to simulate core module behavior.
4. **Test DOM Updates**: Verify that DOM updates correctly reflect state changes.
5. **Test User Interactions**: Ensure user interactions trigger appropriate actions.

## Testing Guidelines

### Test Organization

- **Test Grouping**: Use `describe` blocks to group related tests.
- **Setup and Teardown**: Use `beforeEach` and `afterEach` for common setup and cleanup.
- **Shared Fixtures**: Place shared test fixtures in separate files for reuse.

### Test Coverage Goals

- **Core Modules**: Aim for 90%+ coverage.
- **UI Components**: Aim for 80%+ coverage.
- **Utility Functions**: Aim for 95%+ coverage.
- **Edge Cases**: Explicitly test boundary conditions and error scenarios.

### Testing Edge Cases

Always include tests for:
- **Boundary Values**: Minimum and maximum allowed values.
- **Error Handling**: How the code handles invalid inputs and error conditions.
- **State Transitions**: Changes between different application states.
- **Asynchronous Operations**: Proper handling of promises and callbacks.

### Event Testing

When testing event-based components:
1. **Subscribe to Events**: Set up listeners before triggering actions.
2. **Verify Event Payloads**: Check that event payloads contain expected data.
3. **Test Event Sequence**: Verify events fire in the expected order.
4. **Handle Async Events**: Use Jest's async testing capabilities for asynchronous events.

## Code Review Checklist

Before submitting code, ensure:

- [ ] All tests pass
- [ ] No TypeScript compilation errors
- [ ] No ESLint warnings (or they're explicitly justified)
- [ ] Code follows project's style guide
- [ ] New functionality is documented
- [ ] No unused code or commented-out code
- [ ] Error cases are handled appropriately
- [ ] Performance considerations are addressed
- [ ] Security implications are considered

## Troubleshooting

### Common Test Issues

1. **Event Timing Issues**:
   - Problem: Tests fail intermittently due to event timing.
   - Solution: Use Jest's fake timers or explicit promises to control timing.

2. **DOM Manipulation Errors**:
   - Problem: Tests fail when trying to manipulate DOM elements.
   - Solution: Ensure JSDOM environment is properly set up and elements exist before manipulation.

3. **Mock Implementation Failures**:
   - Problem: Mocks don't behave as expected.
   - Solution: Verify mock setup and implementation. Use `mockImplementation` for complex behavior.

4. **Inconsistent Test Results**:
   - Problem: Tests pass sometimes but fail others.
   - Solution: Check for state leakage between tests. Ensure proper cleanup in `afterEach`.

### Debugging Strategies

1. **Console Logging**: Add strategic `console.log` statements (remember to remove them).
2. **Jest --verbose**: Run tests with the `--verbose` flag for more detailed output.
3. **Test Isolation**: Run a single failing test to focus debugging efforts.
4. **Step Through Code**: Use the debugger to step through code execution.
5. **Examine Test Environment**: Verify the test environment matches expectations.

---

## Example: TDD Workflow for Adding a New Feature

Let's walk through a concrete example of using TDD to add a feature:

### Scenario: Adding Auto-Calibration to Camera Meter

1. **Write a Failing Test**:

```typescript
// camera-meter.test.ts
describe('CameraMeter', () => {
  describe('autoCalibrate', () => {
    it('should adjust calibration factor based on reference lux value', async () => {
      // Arrange
      const eventBus = new EventBus();
      const cameraMeter = new CameraMeter(eventBus);
      const mockStream = createMockStream();
      const referenceLux = 1000;
      
      // Mock current reading to be half of reference
      jest.spyOn(cameraMeter, 'getCurrentReading').mockReturnValue(500);
      
      // Act
      await cameraMeter.startStream();
      const result = await cameraMeter.autoCalibrate(referenceLux);
      
      // Assert
      expect(cameraMeter.getCalibrationFactor()).toBeCloseTo(2.0);
      expect(result).toBe(true);
      expect(eventBus.emit).toHaveBeenCalledWith(
        AppEvents.INTERNAL_CAMERA_METER_CALIBRATION_CHANGED, 
        { factor: expect.closeTo(2.0) }
      );
    });
  });
});
```

2. **Implement the Feature**:

```typescript
// camera-meter.ts
async autoCalibrate(referenceLux: number): Promise<boolean> {
  if (!this.isStreaming) {
    console.log('[CameraMeter] Cannot auto-calibrate: camera not streaming');
    return false;
  }
  
  const currentReading = this.getCurrentReading();
  if (!currentReading || currentReading <= 0) {
    console.log('[CameraMeter] Cannot auto-calibrate: invalid current reading');
    return false;
  }
  
  const newFactor = referenceLux / currentReading;
  this.setCalibrationFactor(newFactor);
  return true;
}
```

3. **Refactor If Needed**:

```typescript
// Improved implementation with validation and error handling
async autoCalibrate(referenceLux: number): Promise<boolean> {
  if (!this.isStreaming) {
    console.log('[CameraMeter] Cannot auto-calibrate: camera not streaming');
    return false;
  }
  
  if (referenceLux <= 0) {
    console.log('[CameraMeter] Cannot auto-calibrate: invalid reference lux value');
    return false;
  }
  
  const currentReading = this.getCurrentReading();
  if (!currentReading || currentReading <= 0) {
    console.log('[CameraMeter] Cannot auto-calibrate: invalid current reading');
    return false;
  }
  
  const newFactor = referenceLux / currentReading;
  
  // Limit calibration factor to reasonable range
  const limitedFactor = Math.max(0.1, Math.min(10, newFactor));
  
  this.setCalibrationFactor(limitedFactor);
  return true;
}
```

4. **Add More Tests for Edge Cases**:

```typescript
it('should return false when camera is not streaming', async () => {
  const cameraMeter = new CameraMeter(new EventBus());
  const result = await cameraMeter.autoCalibrate(1000);
  expect(result).toBe(false);
});

it('should limit calibration factor to reasonable range', async () => {
  // Arrange
  const cameraMeter = new CameraMeter(new EventBus());
  jest.spyOn(cameraMeter, 'isStreaming', 'get').mockReturnValue(true);
  
  // Extremely low reading would give very high factor
  jest.spyOn(cameraMeter, 'getCurrentReading').mockReturnValue(0.01);
  
  // Act
  await cameraMeter.autoCalibrate(1000);
  
  // Assert - should be capped at 10
  expect(cameraMeter.getCalibrationFactor()).toBe(10);
});
```

5. **Update Documentation**:

```typescript
/**
 * Automatically calibrates the camera meter based on a reference lux value.
 * This compares the current camera reading to the provided reference value
 * and adjusts the calibration factor accordingly.
 * 
 * The camera must be streaming for this to work.
 * 
 * @param referenceLux - Known lux value to calibrate against
 * @returns Promise resolving to true if calibration was successful
 */
async autoCalibrate(referenceLux: number): Promise<boolean> {
  // Implementation...
}
```

This example demonstrates the complete TDD cycle for adding a new feature, including writing tests first, implementing the minimal code to make tests pass, refactoring, adding edge case tests, and documenting the feature.
