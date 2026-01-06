// Mock implementation of the light meter module
export default {
  setMethod: jest.fn(),
  setLuxValue: jest.fn(),
  setEVValue: jest.fn(),
  getSettings: jest.fn().mockReturnValue({
    method: 'lux',
    luxValue: 1000,
    evValue: 10,
    isStreaming: false,
    availableCameras: []
  }),
  activateCamera: jest.fn().mockResolvedValue(true),
  deactivateCamera: jest.fn().mockResolvedValue(true),
  switchCamera: jest.fn().mockResolvedValue(true),
  findClosestScenario: jest.fn().mockImplementation((lux) => ({
    scenario: lux >= 10000 ? 'Daylight' : 'Overcast Day',
    lux: lux >= 10000 ? 10000 : 1000
  }))
};
