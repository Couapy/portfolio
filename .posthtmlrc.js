module.exports = {
  plugins: {
    'posthtml-expressions': { locals: require('./src/content.json') },
  },
};
