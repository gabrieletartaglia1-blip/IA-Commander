// La versione di prova: un'app a parte, che si installa accanto a quella normale e non si aggiorna da sola.
const { build, version } = require('./package.json');

/** Quale beta di questa versione: da aumentare a ogni installer, e da rimettere a 1 quando cambia la versione. */
const BETA = 1;

module.exports = {
  ...build,
  appId: `${build.appId}.beta`,
  productName: 'IA Commander Beta',
  extraMetadata: { name: 'ia-commander-beta', productName: 'IA Commander Beta', version: `${version}-${BETA}-beta` },
  nsis: { ...build.nsis, shortcutName: 'IA Commander Beta' },
  publish: null,
};
