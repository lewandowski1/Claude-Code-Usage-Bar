// Claude's plan usage at the bottom of the VS Code window: how much is used, and when it starts again.
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');
const { ask, read, worked, settingsFile, DAY } = require('./usage');
const { short, long, shown, LABELS, LINKS, use12 } = require('./words');
const page = require('./page');

const OLD = 5 * 60e3; // the numbers are looked up again after this long
const SOON = 20e3; // the shortest time between two checks by clicking
const CLAUDE = 'anthropic.claude-code';

// What each setting can be, the usual one first. A window that doesn't know a setting (see notSaved) gets the usual one.
const CHOICES = { label: ['text', 'logo', 'none'], models: ['bar', 'hover'], resets: ['full', 'time', 'off'], side: ['right', 'left'], clock: ['24h', '12h'] };
const setting = (name) => vscode.workspace.getConfiguration('claudeUsage').get(name) ?? CHOICES[name][0];

let context;
let item;
let look; // what the settings say the bar shows
let usage = null;
let checking = false;
let changed = 0; // when Claude Code's file last changed

// VS Code has had an icon of Claude's logo since 1.109.
const hasLogo = Number(vscode.version.split('.')[1]) >= 109 || Number(vscode.version.split('.')[0]) > 1;

const claude = () => vscode.extensions.getExtension(CLAUDE);

// Claude Code's program: the one inside its VS Code extension, or else the one that's installed.
function program() {
  const inside = claude() && path.join(claude().extensionPath, 'resources', 'native-binary', process.platform === 'win32' ? 'claude.exe' : 'claude');
  return inside && fs.existsSync(inside) ? inside : 'claude';
}
const version = () => claude()?.packageJSON.version ?? 'installed';

function draw() {
  if (!usage) {
    item.text = checking ? '$(loading~spin) Claude' : `${LABELS[look.label] || 'Claude '}usage ?`;
    item.tooltip = checking ? 'Looking up your usage…' : "Couldn't look up your usage. Is Claude Code installed and signed in with a Pro or Max plan? Click to try again.";
    item.backgroundColor = undefined;
    return;
  }
  const now = Date.now();
  const text = short(usage.limits, look, now);
  // While it checks, the logo makes room for the turning circle.
  item.text = checking ? `$(loading~spin) ${text.replace(LABELS.logo, '')}` : text;
  item.tooltip = new vscode.MarkdownString(long(usage, now));
  item.tooltip.isTrusted = { enabledCommands: ['claudeUsage.settings'] };
  const level = levelOf(usage.limits, now);
  item.backgroundColor = level ? new vscode.ThemeColor(`statusBarItem.${level}Background`) : undefined;
}

function levelOf(limits, now) {
  const { main, extra } = shown(limits, look, now);
  const most = Math.max(...[...main, ...extra].map((limit) => limit.percent));
  return most >= 90 ? 'error' : most >= 75 ? 'warning' : '';
}

// ---------- the settings page ----------

let panel = null;

function tell() {
  if (!panel) return;
  const now = Date.now();
  const limits = usage?.limits ?? [{ name: 'Week, all models', short: 'week', percent: 23, resets: now + 3 * DAY, length: 7 * DAY }];
  const model = limits.find((limit) => !limit.short);
  panel.webview.postMessage({
    ...Object.fromEntries(Object.keys(CHOICES).map((name) => [name, setting(name)])),
    label: look.label,
    hasLogo,
    model: model?.name.replace('Week, ', '') ?? 'Fable',
    text: short(limits, look, now),
    level: levelOf(limits, now),
    note: usage ? (look.models && !model ? "Your own numbers. You haven't used Fable this week, so there's nothing to show for it yet." : 'Your own numbers.') : 'Example numbers: yours aren’t known yet.',
  });
}

function openSettings() {
  if (panel) return panel.reveal();
  panel = vscode.window.createWebviewPanel('claudeUsage.settings', 'Slim Usage Bar', vscode.window.tabGroups.activeTabGroup.viewColumn, { enableScripts: true, localResourceRoots: [] });
  panel.iconPath = vscode.Uri.joinPath(context.extensionUri, 'icon.png');
  panel.onDidDispose(() => (panel = null));
  panel.webview.onDidReceiveMessage(({ set, value }) => {
    if (set === 'ready') return tell();
    // Shows at once: place() draws the bar again when a setting changes.
    if (CHOICES[set]?.includes(value)) vscode.workspace.getConfiguration('claudeUsage').update(set, value, vscode.ConfigurationTarget.Global).then(undefined, notSaved);
  });
  panel.webview.html = page.html(randomUUID(), LINKS);
}

// The page goes back to what's saved, and says why. A window that was open while another version of this
// extension was swapped for this one doesn't know the settings until it's loaded again.
async function notSaved(error) {
  tell();
  const reload = /not a registered configuration/.test(error?.message) && 'Reload Window';
  const answer = await vscode.window.showWarningMessage(reload ? "This window can't save that until it's reloaded." : `Couldn't save that. ${error?.message ?? error}`, ...(reload ? [reload] : []));
  if (reload && answer === reload) vscode.commands.executeCommand('workbench.action.reloadWindow');
}

function reread() {
  let time = 0;
  try {
    time = fs.statSync(settingsFile()).mtimeMs;
  } catch {
    return;
  }
  if (time === changed) return;
  const found = read();
  if (!found) return;
  changed = time;
  if (!usage || found.at > usage.at) take(found);
}

function take(found) {
  const full = usage?.limits.find((limit) => limit.short && limit.percent >= 100);
  usage = found;
  const lifted = full && !found.limits.some((limit) => limit.short && limit.percent >= 100);
  if (lifted && vscode.window.state.focused) vscode.window.showInformationMessage("Claude's limit has lifted. You can go on.");
}

// Several windows share the numbers: whoever gets this file asks, and the others read the answer.
function myTurn(apart) {
  const file = path.join(context.globalStorageUri.fsPath, 'asked');
  try {
    if (Date.now() - fs.statSync(file).mtimeMs < apart) return false;
  } catch {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }
  fs.writeFileSync(file, '');
  return true;
}

async function check(apart = OLD) {
  if (checking || context.globalState.get('dontAsk') === version() || !myTurn(apart)) return;
  checking = true;
  draw();
  const answer = await ask(program(), path.join(context.globalStorageUri.fsPath, 'empty'));
  checking = false;
  if (answer.paid) await context.globalState.update('dontAsk', version());
  reread();
  if (answer.usage && (!usage || answer.usage.at - usage.at > OLD)) take(answer.usage);
  draw();
}

function tick() {
  reread();
  draw();
  tell();
  // Only while someone's here or Claude is working, or once a limit starts again.
  const over = usage?.limits.some((limit) => limit.resets && limit.resets <= Date.now());
  if (over || ((!usage || Date.now() - usage.at > OLD) && (vscode.window.state.focused || worked(OLD)))) check();
}

function place() {
  item?.dispose();
  const left = setting('side') === 'left';
  use12(setting('clock') === '12h');
  look = { label: setting('label'), resets: setting('resets'), models: setting('models') === 'bar' };
  if (!(look.label in LABELS) || (look.label === 'logo' && !hasLogo)) look.label = 'text';
  // A name for each side: VS Code keeps an item with the same name where it was.
  item = vscode.window.createStatusBarItem(left ? 'claudeUsage.left' : 'claudeUsage', left ? vscode.StatusBarAlignment.Left : vscode.StatusBarAlignment.Right, left ? -1000 : 1000);
  item.name = 'Claude usage';
  item.command = 'claudeUsage.check';
  draw();
  item.show();
  tell();
}

exports.activate = (extension) => {
  context = extension;
  reread();
  place();
  tick();
  const timer = setInterval(tick, 15e3);
  context.subscriptions.push(
    { dispose: () => (clearInterval(timer), item.dispose()) },
    vscode.commands.registerCommand('claudeUsage.check', () => check(SOON)),
    vscode.commands.registerCommand('claudeUsage.settings', openSettings),
    vscode.window.onDidChangeWindowState((state) => state.focused && tick()),
    vscode.workspace.onDidChangeConfiguration((e) => e.affectsConfiguration('claudeUsage') && place()),
  );
};
