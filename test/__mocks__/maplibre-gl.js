// WebGL and module workers are not available in jsdom.
module.exports = {
  Map: jest.fn(),
  setWorkerUrl: jest.fn()
};
