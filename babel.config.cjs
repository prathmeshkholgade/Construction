// Used by Jest only (Vite has its own React transform).

// Jest runs CommonJS, where import.meta is a syntax error. React Router contains one
// import.meta.hot check, so import.meta becomes an empty object in tests.
const replaceImportMeta = ({ types: t }) => ({
  visitor: {
    MetaProperty(path) {
      if (path.node.meta.name === 'import') path.replaceWith(t.objectExpression([]));
    },
  },
});

module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
  plugins: [replaceImportMeta],
};
