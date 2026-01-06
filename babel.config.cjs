module.exports = {
  presets: [
    [
      '@babel/preset-env',
      {
        targets: {
          node: 'current',
        },
        modules: false, // Tell preset-env to not transform ES modules
      },
    ],
  ],
  plugins: [
    '@babel/plugin-transform-modules-commonjs', // Add this plugin to transform ES modules to CommonJS
  ],
};
