// La versione di prova: un'app a parte, che si installa accanto a quella normale e non si aggiorna da sola.
const { build, version } = require('./package.json');

module.exports = {
  ...build,
  appId: `${build.appId}.beta`,
  productName: 'IA Commander Beta',
  extraMetadata: { name: 'ia-commander-beta', productName: 'IA Commander Beta', version: `${version}-beta` },
  nsis: { ...build.nsis, shortcutName: 'IA Commander Beta' },
  publish: null,
};
