// Import Jest DOM extensions
require('@testing-library/jest-dom');

// IMPORTANT: Import 'jest' object for ESM compatibility
const { jest } = require('@jest/globals');

// Add TextEncoder and TextDecoder polyfills for JSDOM in ES modules environment
// For ES modules, we can directly define these classes if they don't exist
if (typeof TextEncoder === 'undefined') {
  class TextEncoder {
    encode(string) {
      const codeUnits = new Uint8Array(string.length * 3);
      let codePoint;
      let encodedLength = 0;
      
      for (let i = 0; i < string.length; i++) {
        codePoint = string.charCodeAt(i);
        
        if (codePoint < 0x80) {
          codeUnits[encodedLength++] = codePoint;
        } else if (codePoint < 0x800) {
          codeUnits[encodedLength++] = 0xC0 | (codePoint >> 6);
          codeUnits[encodedLength++] = 0x80 | (codePoint & 0x3F);
        } else if (codePoint < 0x10000) {
          codeUnits[encodedLength++] = 0xE0 | (codePoint >> 12);
          codeUnits[encodedLength++] = 0x80 | ((codePoint >> 6) & 0x3F);
          codeUnits[encodedLength++] = 0x80 | (codePoint & 0x3F);
        }
      }
      
      return codeUnits.subarray(0, encodedLength);
    }
  }
  
  global.TextEncoder = TextEncoder;
}

if (typeof TextDecoder === 'undefined') {
  class TextDecoder {
    decode(buffer) {
      let result = '';
      let i = 0;
      const length = buffer.length;
      
      while (i < length) {
        let codePoint;
        const byte1 = buffer[i++];
        
        if ((byte1 & 0x80) === 0) {
          codePoint = byte1;
        } else if ((byte1 & 0xE0) === 0xC0) {
          const byte2 = buffer[i++] & 0x3F;
          codePoint = ((byte1 & 0x1F) << 6) | byte2;
        } else if ((byte1 & 0xF0) === 0xE0) {
          const byte2 = buffer[i++] & 0x3F;
          const byte3 = buffer[i++] & 0x3F;
          codePoint = ((byte1 & 0x0F) << 12) | (byte2 << 6) | byte3;
        }
        
        result += String.fromCharCode(codePoint);
      }
      
      return result;
    }
  }
  
  global.TextDecoder = TextDecoder;
}

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: jest.fn(key => store[key] || null),
    setItem: jest.fn((key, value) => {
      store[key] = String(value);
    }),
    removeItem: jest.fn(key => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      store = {};
    }),
  };
})();

// Mock navigator.mediaDevices
const mediaDevicesMock = {
  getUserMedia: jest.fn().mockImplementation(() => Promise.resolve({
    getTracks: () => [{
      stop: jest.fn()
    }]
  })),
  enumerateDevices: jest.fn().mockResolvedValue([
    { kind: 'videoinput', deviceId: 'mock-camera-1' },
    { kind: 'videoinput', deviceId: 'mock-camera-2' }
  ])
};

// Mock wake lock API
const wakeLockMock = {
  request: jest.fn().mockResolvedValue({
    release: jest.fn().mockResolvedValue(undefined)
  })
};

// Apply mocks to global object
Object.defineProperty(window, 'localStorage', { value: localStorageMock });
Object.defineProperty(window, 'sessionStorage', { value: localStorageMock });
Object.defineProperty(navigator, 'mediaDevices', { value: mediaDevicesMock, configurable: true });
Object.defineProperty(navigator, 'wakeLock', { value: wakeLockMock, configurable: true });

// Mock canvas context
HTMLCanvasElement.prototype.getContext = jest.fn(() => ({
  clearRect: jest.fn(),
  beginPath: jest.fn(),
  moveTo: jest.fn(),
  lineTo: jest.fn(),
  stroke: jest.fn(),
  fillText: jest.fn(),
  fillRect: jest.fn(),
  setLineDash: jest.fn(),
  arc: jest.fn(),
  fill: jest.fn()
}));

// Mock requestAnimationFrame and cancelAnimationFrame
global.requestAnimationFrame = jest.fn((callback) => {
  return 1; // Return a mock ID
});
global.cancelAnimationFrame = jest.fn();

// Make jest available globally in all test files
global.jest = jest;
