// Prova dell'app su un emulatore: node e2e.mjs <apk da provare> <apk "più nuovo", stessa firma>
// Controlla avvio, richieste ai siti, download vero delle carte, una partita al tavolo e l'aggiornamento da dentro l'app.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { _android } from 'playwright-core';

const PKG = 'io.github.gabrieletartaglia1.iacommander';
const [apk, newer] = process.argv.slice(2);
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 28 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const log = (...a) => console.log(`E2E ${((Date.now() - t0) / 1000).toFixed(0)}s`, ...a);
const check = (what, ok, extra = '') => {
  log(ok ? 'OK' : 'NO', what, extra);
  if (!ok) throw new Error(what);
};
const versionCode = () => Number(/versionCode=(\d+)/.exec(adb('shell', 'dumpsys', 'package', PKG))?.[1]);

// Il primo schermo intero di un telefono nuovo mostra un avviso di Android che copre l'app finché non lo si chiude.
adb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed');
// L'emulatore è lento: niente finestre "non risponde" delle altre app sopra la nostra.
adb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1');
adb('install', '-r', apk);
let device;
const open = async () => {
  // Un collegamento nuovo ogni volta: quello vecchio ricorda la pagina dell'app appena chiusa.
  await device?.close().catch(() => undefined);
  await sleep(2000);
  adb('shell', 'am', 'start', '-n', `${PKG}/.MainActivity`);
  await sleep(3000);
  [device] = await _android.devices();
  const page = await (await device.webView({ pkg: PKG }, { timeout: 60_000 })).page();
  page.on('pageerror', (e) => log('ERRORE PAGINA', e.message));
  page.on('console', (m) => m.type() === 'error' && log('CONSOLE', m.text()));
  return page;
};

try {
  let page = await open();
  await page.waitForSelector('header h1', { timeout: 60_000 });
  log('user agent', await page.evaluate(() => navigator.userAgent));
  check('modo a dita', await page.evaluate(() => document.documentElement.classList.contains('touch')));
  check('sito non ammesso rifiutato', (await page.evaluate(() => fetch('/__net?u=' + encodeURIComponent('https://example.com/')).then((r) => r.status))) === 403);
  // Un sito esterno può non rispondere una volta: si riprova, ma si scrive che cosa ha detto.
  let post;
  for (let i = 0; i < 4 && post?.status !== 200; i++) {
    if (post) await sleep(5000);
    post = await page.evaluate(() => fetch('/__net?m=POST&c=application%2Fjson&a=application%2Fjson&u=' + encodeURIComponent('https://backend.commanderspellbook.com/find-my-combos?limit=5') + '&b=' + encodeURIComponent('{"commanders":[],"main":[{"card":"Sol Ring","quantity":1}]}')).then(async (r) => ({ status: r.status, text: (await r.text()).slice(0, 200) })));
    log('Spellbook', post.status, post.status === 200 ? '' : post.text);
  }
  check('POST a Commander Spellbook', post.status === 200);

  // Il primo avvio scarica davvero le carte.
  await page.waitForFunction(() => /\d\d\.\d{3} carte/.test(document.querySelector('.db-info')?.textContent ?? ''), undefined, { timeout: 480_000, polling: 1000 });
  log('carte', await page.textContent('.db-info'));
  check('carte salvate', (await page.evaluate(() => fetch('/__data/cards.json').then((r) => r.text()).then((t) => JSON.parse(t).cards.length))) > 30_000);
  adb('shell', 'am', 'force-stop', PKG);
  const t = Date.now();
  page = await open();
  await page.waitForFunction(() => /\d\d\.\d{3} carte/.test(document.querySelector('.db-info')?.textContent ?? ''), undefined, { timeout: 120_000 });
  log(`secondo avvio con le carte già salvate: ${Date.now() - t} ms`);

  // Una partita.
  await page.getByText('Gioca una partita').click();
  await page.getByText('Inizia la partita').click({ timeout: 30_000 });
  await page.waitForSelector('.pg', { timeout: 120_000 });
  await sleep(6000);
  const view = await page.evaluate(() => ({ w: innerWidth, h: innerHeight, or: screen.orientation.type }));
  check('tavolo in orizzontale e abbastanza grande', view.w > view.h && view.h > 480, JSON.stringify(view));
  if (await page.locator('.starter').count()) await page.locator('.starter').click();
  await page.getByRole('button', { name: 'Tieni', exact: true }).click({ timeout: 60_000 });
  await page.waitForSelector('.pg:not(.mulligan)', { timeout: 30_000 });
  check('un tocco non apre l\'anteprima', !(await page.locator('.pg-preview').count()));
  // Tenere premuta una carta, con un dito vero (coordinate dello schermo).
  const box = await page.evaluate(() => {
    const r = document.querySelector('.hand-slot:nth-child(3) .card-tile').getBoundingClientRect();
    return { x: (r.x + r.width / 2) / innerWidth, y: (r.y + r.height / 2) / innerHeight };
  });
  const size = /(\d+)x(\d+)/.exec(adb('shell', 'wm', 'size'));
  const [short, long] = [Number(size[1]), Number(size[2])].sort((a, b) => a - b);
  // In orizzontale la fotocamera sta a sinistra e lì la pagina non arriva.
  const edge = long - (short * view.w) / view.h;
  const at = [Math.round(edge + box.x * (long - edge)), Math.round(box.y * short)].map(String);
  await page.evaluate(() => {
    window.trace = [];
    for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'contextmenu', 'click', 'mouseover', 'mouseout', 'dragstart', 'scroll']) {
      document.addEventListener(t, (e) => window.trace.push(`${t}${e.isTrusted ? '' : '*'}@${e.target.className || e.target.tagName}`), true);
    }
  });
  // La finestra "non risponde" di un'altra app dell'emulatore (di solito il launcher) prenderebbe i tocchi al posto della nostra.
  for (let i = 0; i < 5; i++) {
    const stuck = /mCurrentFocus=.*Not Responding: ([\w.]+)/.exec(adb('shell', 'dumpsys', 'window'))?.[1];
    if (!stuck) break;
    check('bloccata un\'altra app, non la nostra', stuck !== PKG, stuck);
    adb('shell', 'am', 'force-stop', stuck);
    await sleep(1500);
  }
  adb('shell', 'input', 'swipe', ...at, ...at, '900');
  await sleep(500);
  log('eventi', at.join(','), await page.evaluate(() => `${document.documentElement.className} | ${window.trace.join(' ')}`));
  log('finestra attiva', /mCurrentFocus=.*/.exec(adb('shell', 'dumpsys', 'window'))?.[0]);
  check('tenendo premuto si apre l\'anteprima', (await page.locator('.pg-preview').count()) === 1);
  adb('shell', 'input', 'tap', ...at);
  await sleep(500);
  check('un tocco la chiude', !(await page.locator('.pg-preview').count()));
  await sleep(4000); // il salvataggio automatico
  adb('shell', 'input', 'keyevent', 'BACK');
  await sleep(1000);
  adb('shell', 'am', 'force-stop', PKG);
  page = await open();
  await page.waitForSelector('.saved-game', { timeout: 120_000 });
  check('partita ripresa dopo la chiusura', true);
  check('cornice normale nei menù', await page.evaluate(() => innerWidth < innerHeight));
  await page.evaluate(() => localStorage.setItem('prova', 'resta'));

  // Aggiornamento: l'APK nuovo al posto di quello che l'app scaricherebbe da GitHub, poi il tasto vero.
  const before = versionCode();
  const put = (file) => {
    adb('push', file, '/data/local/tmp/n.apk');
    adb('shell', 'chmod', '644', '/data/local/tmp/n.apk');
    adb('shell', `run-as ${PKG} sh -c 'mkdir -p cache && cp /data/local/tmp/n.apk cache/aggiornamento.apk'`);
  };
  const tapUpdate = async () => {
    await page.evaluate(() => window.iacUpdate({ state: 'ready', version: '99.0.0' }));
    await page.getByRole('button', { name: 'Aggiorna', exact: true }).click();
  };
  const focus = () => /mCurrentFocus=.*/.exec(adb('shell', 'dumpsys', 'window'))?.[0] ?? '';
  const until = async (ok, seconds) => {
    for (let i = 0; i < seconds && !ok(); i++) await sleep(1000);
    return ok();
  };

  // Se l'installazione diretta non riesce si apre la schermata di Android: qui il file non è un APK.
  adb('shell', 'appops', 'set', PKG, 'REQUEST_INSTALL_PACKAGES', 'allow');
  writeFileSync('/tmp/rotto.apk', 'non sono un apk');
  put('/tmp/rotto.apk');
  await tapUpdate();
  check('la pagina dice che sta installando', await page.getByText('Installo la nuova versione').isVisible());
  check('installazione non riuscita: si apre la schermata di Android', await until(() => /packageinstaller/i.test(focus()), 40), focus());
  adb('shell', 'am', 'force-stop', PKG);

  // La prima volta manca il permesso. Android chiude l'app quando lo si dà: alla riapertura l'aggiornamento riparte da solo.
  adb('shell', 'appops', 'set', PKG, 'REQUEST_INSTALL_PACKAGES', 'deny');
  page = await open();
  put(newer);
  await tapUpdate();
  check('si apre la pagina del permesso', await until(() => /settings/i.test(focus()), 20), focus());
  const pid = () => { try { return adb('shell', 'pidof', PKG).trim(); } catch { return ''; } };
  const old = pid();
  adb('shell', 'appops', 'set', PKG, 'REQUEST_INSTALL_PACKAGES', 'allow');
  await sleep(3000);
  log('dopo il permesso l\'app è', pid() === old ? 'ancora aperta' : 'stata chiusa da Android');
  adb('shell', 'am', 'force-stop', PKG);
  adb('shell', 'am', 'start', '-n', `${PKG}/.MainActivity`);
  check('dato il permesso, l\'aggiornamento parte da solo', await until(() => versionCode() > before, 60), `${before} → ${versionCode()}`);

  // Con il permesso già dato: si torna alla versione di prima (i dati restano) e si preme il tasto.
  adb('install', '-r', '-d', apk);
  check('tornata la versione di prima', versionCode() === before);
  page = await open();
  await page.waitForSelector('header h1', { timeout: 60_000 });
  put(newer);
  await tapUpdate();
  let asked = false;
  for (let i = 0; i < 40 && versionCode() === before; i++) {
    await sleep(1500);
    // La conferma di Android, se compare.
    try {
      adb('shell', 'uiautomator', 'dump', '/sdcard/u.xml');
      const xml = adb('shell', 'cat', '/sdcard/u.xml');
      const m = /text="(?:Update|Install)"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/i.exec(xml);
      if (m && /packageinstaller/.test(xml)) {
        asked = true;
        adb('shell', 'input', 'tap', String((+m[1] + +m[3]) >> 1), String((+m[2] + +m[4]) >> 1));
      }
    } catch { /* la schermata sta cambiando */ }
  }
  check('app aggiornata da dentro', versionCode() > before, `${before} → ${versionCode()}, conferma chiesta: ${asked}`);
  await sleep(3000);
  page = await open();
  await page.waitForSelector('.saved-game', { timeout: 120_000 });
  check('dati rimasti dopo l\'aggiornamento', (await page.evaluate(() => localStorage.getItem('prova'))) === 'resta');
  log('TUTTO OK');
} catch (e) {
  log('FALLITO', e.message);
  console.log(adb('logcat', '-d', '-t', '400').split('\n').filter((l) => /iacommander|AndroidRuntime|chromium|PackageInst/i.test(l)).slice(-80).join('\n'));
  process.exitCode = 1;
} finally {
  await device?.close().catch(() => undefined);
}
