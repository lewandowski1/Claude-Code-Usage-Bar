// What Claude Code knows about the plan's limits. Nothing here signs in or reads the login: Claude Code
// itself does the asking (`claude -p /usage`, which uses no tokens), and keeps the answer in its own
// settings file, where this reads it. That file isn't documented, so if the numbers ever move, the
// command's own text is read instead.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const HOUR = 3600e3;
const DAY = 24 * HOUR;
const folder = () => process.env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), '.claude');
const settingsFile = () => (process.env.CLAUDE_CONFIG_DIR ? path.join(process.env.CLAUDE_CONFIG_DIR, '.claude.json') : path.join(os.homedir(), '.claude.json'));

// One limit: { name, short, percent, resets (ms, or null), length (ms) }.
function fromSettings(json) {
  const cached = json?.cachedUsageUtilization;
  const usage = cached?.utilization;
  if (!usage || !cached.fetchedAtMs) return null;
  const limits = [];
  const add = (name, short, length, percent, resets) => {
    if (typeof percent === 'number') limits.push({ name, short, percent, resets: resets ? Date.parse(resets) : null, length });
  };
  add('5-hour session', '5h', 5 * HOUR, usage.five_hour?.utilization, usage.five_hour?.resets_at);
  add('Week, all models', 'week', 7 * DAY, usage.seven_day?.utilization, usage.seven_day?.resets_at);
  // Weekly limits for one model: only for the list, and only once there's something used.
  for (const limit of usage.limits ?? []) {
    const model = limit.scope?.model?.display_name;
    if (model && limit.percent > 0) add(`Week, ${model}`, '', 7 * DAY, limit.percent, limit.resets_at);
  }
  return limits.length ? { at: cached.fetchedAtMs, limits } : null;
}

// "Current week (all models): 21% used · day 4 of 7 · resets Jan 2, 2027, 5pm (Europe/London)"
function fromText(text, at = Date.now()) {
  const limits = [];
  for (const [, what, percent, rest] of String(text).matchAll(/^Current ([^:\n]+): (\d+(?:\.\d+)?)% used(.*)$/gm)) {
    const session = /session/i.test(what);
    const model = what.match(/\((?!all models)([^)]+)\)/)?.[1];
    const when = rest.match(/resets (?:(\w{3} \d+)(?:, (\d{4}))?(?:,| at)? )?(\d+)(?::(\d+))?\s*(am|pm)/i);
    let resets = null;
    if (when) {
      const now = new Date(at);
      const hour = (+when[3] % 12) + (/pm/i.test(when[5]) ? 12 : 0);
      const day = when[1] ? new Date(`${when[1]} ${when[2] ?? now.getFullYear()}`) : new Date(now.getFullYear(), now.getMonth(), now.getDate());
      resets = day.setHours(hour, +(when[4] ?? 0));
      if (resets < at) resets = when[1] ? new Date(resets).setFullYear(now.getFullYear() + 1) : resets + DAY;
    }
    if (model && !+percent) continue;
    limits.push({ name: session ? '5-hour session' : `Week, ${model ?? 'all models'}`, short: session ? '5h' : model ? '' : 'week', percent: +percent, resets, length: session ? 5 * HOUR : 7 * DAY });
  }
  return limits.length ? { at, limits } : null;
}

function read() {
  try {
    return fromSettings(JSON.parse(fs.readFileSync(settingsFile(), 'utf8')));
  } catch {
    return null; // Claude Code isn't here, or is writing the file right now
  }
}

// Whether Claude has worked in the last `ms`, in any window or terminal: it writes each session down in
// a file as it goes.
function worked(ms) {
  const since = Date.now() - ms;
  const projects = path.join(folder(), 'projects');
  try {
    return fs.readdirSync(projects).some((name) => {
      try {
        return fs.readdirSync(path.join(projects, name)).some((file) => file.endsWith('.jsonl') && fs.statSync(path.join(projects, name, file)).mtimeMs > since);
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

// Has Claude Code look the usage up. `paid` says that it took the command for a question, which would
// cost usage: a version that doesn't know /usage here. The caller never asks that version again.
function ask(program, empty) {
  const env = { ...process.env };
  for (const name of Object.keys(env)) if (/^(CLAUDECODE|CLAUDE_CODE_(ENTRYPOINT|SSE_PORT|SESSION_ID))$/.test(name)) delete env[name];
  fs.mkdirSync(empty, { recursive: true });
  const words = ['-p', '/usage', '--model', 'haiku', '--output-format', 'json', '--no-session-persistence', '--safe-mode'];
  return new Promise((resolve) => {
    execFile(program, words, { cwd: empty, env, timeout: 60000, windowsHide: true, maxBuffer: 4e6 }, (error, out) => {
      try {
        const answer = JSON.parse(out);
        resolve({ usage: fromText(answer.result), paid: answer.total_cost_usd > 0 || answer.num_turns > 0 });
      } catch {
        resolve({ usage: null, paid: false, error: error?.message ?? 'no answer' });
      }
    }).stdin?.end();
  });
}

module.exports = { ask, read, worked, fromSettings, fromText, settingsFile, HOUR, DAY };
