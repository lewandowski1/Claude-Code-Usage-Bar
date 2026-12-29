// The settings page: how the bar looks now, and a switch for each thing in it. The page itself keeps
// nothing. It gets `state` from extension.js, and sends back what's clicked as { set, value }.

// From VS Code's own icons (github.com/microsoft/vscode-codicons, CC BY 4.0).
const LOGO = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M7.09001 14.3L7.29001 13.43L7.51001 12.31L7.69001 11.41L7.86001 10.3L7.96001 9.93998V9.90998L7.88001 9.91998L7.04001 11.07L5.77001 12.79L4.76001 13.85L4.52001 13.95L4.10001 13.74L4.14001 13.35L4.38001 13.01L5.77001 11.23L6.61001 10.12L7.16001 9.48998V9.40998H7.12001L3.42001 11.82L2.76001 11.9L2.47001 11.63L2.51001 11.2L2.65001 11.06L3.76001 10.29L6.52001 8.74998L6.56001 8.60998L6.52001 8.53998H6.38001L5.92001 8.50998L4.35001 8.46998L2.99001 8.40998L1.66001 8.33998L1.32001 8.26998L1.01001 7.84998L1.04001 7.63998L1.32001 7.45998L1.73001 7.48998L2.61001 7.55998L3.94001 7.63998L4.91001 7.69998L6.34001 7.84998H6.56001L6.59001 7.74998L6.52001 7.68998L6.46001 7.62998L5.07001 6.70998L3.59001 5.72998L2.81001 5.15998L2.39001 4.86998L2.18001 4.59998L2.10001 4.00998L2.48001 3.58998L3.00001 3.62998L3.13001 3.65998L3.65001 4.06998L4.76001 4.91998L6.22001 5.99998L6.43001 6.16998L6.53001 6.10998V6.06998L6.43001 5.91998L5.65001 4.48998L4.81001 3.02998L4.43001 2.42998L4.33001 2.06998C4.29001 1.93998 4.27001 1.79998 4.27001 1.64998L4.70001 1.05998L4.94001 0.97998L5.53001 1.05998L5.77001 1.26998L6.13001 2.09998L6.70001 3.39998L7.61001 5.15998L7.88001 5.68998L8.02001 6.16998L8.08001 6.31998H8.18001V6.23998L8.25001 5.22998L8.39001 4.00998L8.53001 2.43998L8.57001 1.98998L8.79001 1.45998L9.22001 1.17998L9.56001 1.32998L9.84001 1.73998L9.80001 1.98998L9.65001 3.06998L9.31001 4.75998L9.10001 5.90998H9.23001L9.37001 5.75998L9.94001 4.99998L10.91 3.79998L11.33 3.31998L11.83 2.78998L12.15 2.53998H12.75L13.18 3.19998L12.98 3.88998L12.36 4.66998L11.84 5.32998L11.1 6.31998L10.65 7.11998L10.69 7.17998H10.79L12.46 6.81998L13.37 6.66998L14.43 6.48998L14.92 6.70998L14.98 6.92998L14.78 7.40998L13.63 7.68998L12.29 7.95998L10.29 8.43998H10.26L10.29 8.49998L11.19 8.57998L11.58 8.60998H12.53L14.29 8.73998L14.75 9.04998L15.02 9.40998L14.98 9.69998L14.27 10.05L13.32 9.82998L11.08 9.29998L10.32 9.11998H10.21V9.17998L10.85 9.80998L12.01 10.86L13.48 12.22L13.55 12.56L13.37 12.84L13.17 12.81L11.88 11.83L11.38 11.4L10.26 10.46H10.19V10.56L10.44 10.94L11.81 13L11.88 13.63L11.78 13.83L11.42 13.96L11.04 13.89L10.23 12.77L9.40001 11.5L8.73001 10.37L8.66001 10.43L8.25001 14.66L8.07001 14.87L7.65001 15.04L7.30001 14.77L7.10001 14.34L7.09001 14.3Z"/></svg>`;

const STYLE = `
  :root { --line: color-mix(in srgb, var(--vscode-foreground) 16%, transparent); --soft: color-mix(in srgb, var(--vscode-foreground) 5%, transparent); }
  body { max-width: 620px; margin: 0 auto; padding: 36px 24px 48px; font: 13px/1.5 var(--vscode-font-family); color: var(--vscode-foreground); }
  h1 { margin: 0 0 18px; font-size: 20px; font-weight: 600; }
  h2 { margin: 28px 0 8px; font-size: 13px; font-weight: 600; }
  a { color: var(--vscode-textLink-foreground); }
  small { display: block; font-size: 12px; opacity: 0.75; }
  footer { display: flex; gap: 18px; margin-top: 28px; font-size: 12px; }
  .box { border: 1px solid var(--line); border-radius: 10px; background: var(--soft); }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 24px; min-height: 36px; padding: 11px 16px; }
  .row + .row { border-top: 1px solid var(--line); }
  .row b { font-weight: 600; }
  .row.off { opacity: 0.45; }
  .row > :last-child { flex: none; }
  .switch { appearance: none; position: relative; width: 38px; height: 22px; margin: 0; border-radius: 11px; background: color-mix(in srgb, var(--vscode-foreground) 28%, transparent); cursor: pointer; transition: background 0.15s; }
  .switch::before { content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform 0.15s; }
  .switch:checked { background: var(--vscode-button-background); }
  .switch:checked::before { transform: translateX(16px); }
  .switch:disabled { cursor: default; }
  .pick { display: flex; gap: 2px; padding: 2px; border: 1px solid var(--line); border-radius: 8px; }
  .pick label { display: flex; align-items: center; justify-content: center; min-width: 40px; height: 26px; padding: 0 10px; border-radius: 6px; cursor: pointer; white-space: nowrap; }
  .pick label:hover { background: var(--soft); }
  .pick label:has(:checked) { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
  .pick label:has(:disabled) { opacity: 0.45; cursor: default; }
  .pick input { position: absolute; opacity: 0; pointer-events: none; }
  .switch:focus-visible, .pick label:has(:focus-visible) { outline: 2px solid var(--vscode-focusBorder); outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
`;

const row = (title, about, control, id = '') => `<div class="row"${id && ` id="${id}"`}><div><b>${title}</b><small>${about}</small></div>${control}</div>`;
const toggle = (name, title) => `<input type="checkbox" role="switch" class="switch" data-name="${name}" aria-label="${title}">`;
const pick = (name, title, options) =>
  `<div class="pick" role="radiogroup" aria-label="${title}">${Object.entries(options).map(([value, [inside, label]]) => `<label title="${label}"><input type="radio" name="${name}" value="${value}" aria-label="${label}">${inside}</label>`).join('')}</div>`;

const html = (nonce, links) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'">
<style>${STYLE}
  svg { width: 16px; height: 16px; fill: currentColor; }
  #bar { display: flex; align-items: center; height: 34px; padding: 0 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--vscode-statusBar-background, var(--soft)); color: var(--vscode-statusBar-foreground, inherit); font-size: 12px; white-space: nowrap; overflow: hidden; }
  #bar i { font-style: normal; opacity: 0.4; margin-right: 14px; }
  #usage { display: flex; align-items: center; gap: 5px; padding: 3px 8px; border-radius: 5px; box-shadow: 0 0 0 1.5px var(--vscode-button-background); }
  #usage.right { margin-left: auto; }
  #usage.warning { background: var(--vscode-statusBarItem-warningBackground); color: var(--vscode-statusBarItem-warningForeground); }
  #usage.error { background: var(--vscode-statusBarItem-errorBackground); color: var(--vscode-statusBarItem-errorForeground); }
  #note { margin: 8px 2px 0; }
</style></head><body>
<h1>Slim Usage Bar for Claude Code</h1>
<div id="bar" aria-label="How it looks now"><i>main</i><i>0 errors</i><span id="usage" aria-live="polite"></span></div>
<small id="note"></small>
<h2>What it shows</h2>
<div class="box">
${row('In front of the numbers', 'So you know what they are.', pick('label', 'In front of the numbers', { text: ['Claude', 'The word Claude'], logo: [LOGO, "Claude's logo"], none: ['Nothing', 'Nothing'] }))}
${row(`<span class="model">Fable</span>’s weekly limit`, "After the week’s number, like 23%/50%, once you’ve used some.", toggle('models', "A single model's weekly limit"))}
${row('When it resets', 'Like Sat 17:00.', toggle('time', 'When it resets'))}
${row('The word “resets”', 'In front of that time.', toggle('word', 'The word resets'), 'word')}
</div>
<h2>How it shows it</h2>
<div class="box">
${row('Side of the bar', 'At the bottom of VS Code.', pick('side', 'Side of the bar', { left: ['Left', 'Left'], right: ['Right', 'Right'] }))}
${row('Clock', 'How times are written.', pick('clock', 'Clock', { '24h': ['17:00', '24 hours'], '12h': ['5:00pm', '12 hours'] }))}
</div>
<small style="margin-top: 12px">Whatever you switch off is still there when you point at the bar.</small>
<footer><a href="${links.donate}">♥ Support the creator</a><a href="${links.website}">Visit creator website</a></footer>
<script nonce="${nonce}">
const code = acquireVsCodeApi();
const LOGO = ${JSON.stringify(LOGO)};
const $ = (what) => document.querySelector(what);
const send = (set, value) => code.postMessage({ set, value });
const switches = { models: $('[data-name=models]'), time: $('[data-name=time]'), word: $('[data-name=word]') };
let word = true; // what the word's switch goes back to with the time

switches.models.onchange = () => send('models', switches.models.checked ? 'bar' : 'hover');
switches.time.onchange = () => send('resets', switches.time.checked ? (word ? 'full' : 'time') : 'off');
switches.word.onchange = () => send('resets', switches.word.checked ? 'full' : 'time');
for (const radio of document.querySelectorAll('[type=radio]')) radio.onchange = () => send(radio.name, radio.value);

addEventListener('message', ({ data: state }) => {
  for (const name of ['label', 'side', 'clock']) $('[name=' + name + '][value="' + state[name] + '"]').checked = true;
  $('[value=logo]').disabled = !state.hasLogo;
  switches.models.checked = state.models === 'bar';
  switches.time.checked = state.resets !== 'off';
  if (state.resets !== 'off') word = state.resets === 'full';
  switches.word.checked = switches.time.checked && word;
  switches.word.disabled = !switches.time.checked;
  $('#word').classList.toggle('off', !switches.time.checked);
  for (const e of document.querySelectorAll('.model')) e.textContent = state.model;
  const usage = $('#usage');
  usage.className = state.side + ' ' + state.level;
  usage.textContent = state.text.replace('$(claude) ', '');
  if (state.text.startsWith('$(claude) ')) usage.insertAdjacentHTML('afterbegin', LOGO);
  $('#note').textContent = state.note;
});
code.postMessage({ set: 'ready' });
</script></body></html>`;

module.exports = { html };
