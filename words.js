// How the numbers are written.
// VS Code doesn't tell an extension how the computer writes the time, so it's a setting.
let h12 = false;
const use12 = (on) => (h12 = on);
const clock = (ms) => new Intl.DateTimeFormat('en-GB', { hour: h12 ? 'numeric' : '2-digit', minute: '2-digit', hour12: h12 }).format(ms).replace(/ (am|pm)/, '$1');
const weekday = (ms) => new Intl.DateTimeFormat('en-GB', { weekday: 'short' }).format(ms);

// "17:00" today, "Sat 17:00" in the coming days.
const when = (ms, now = Date.now()) => (new Date(ms).toDateString() === new Date(now).toDateString() ? clock(ms) : `${weekday(ms)} ${clock(ms)}`);

// "2 h 10 min", "3 days 22 h"
function span(ms) {
  const minutes = Math.max(0, Math.round(ms / 60e3));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'}${hours % 24 ? ` ${hours % 24} h` : ''}`;
}

// A limit whose time has come starts again at nothing.
const current = (limit, now = Date.now()) => (limit.resets && limit.resets <= now ? { ...limit, percent: 0, resets: null } : limit);

// Which limits the bar shows. A model with a weekly limit of its own, such as Fable, goes with the
// week's number, and only once some of it is used.
function shown(limits, { models }, now = Date.now()) {
  const all = limits.map((limit) => current(limit, now));
  const main = all.filter((limit) => limit.short);
  if (!main.length) return { main: all, extra: [] };
  return { main, extra: models ? all.filter((limit) => !limit.short && limit.percent > 0) : [] };
}

const LABELS = { text: 'Claude ', logo: '$(claude) ', none: '' };

// The bar at the bottom: "Claude 21% · resets Sat 17:00", or with two limits
// "Claude 5h 34% (16:20) · week 21% (Sat 17:00)". With Fable it's 21%/50%. A limit that's used up says
// when it's over. `look` is what the settings say: { label, resets: 'full', 'time' or 'off', models }.
function short(limits, look, now = Date.now()) {
  const { main, extra } = shown(limits, look, now);
  const label = LABELS[look.label];
  const full = main.filter((limit) => limit.percent >= 100).sort((a, b) => (b.resets ?? 0) - (a.resets ?? 0))[0];
  if (full && look.resets !== 'off') return `${label}${label ? 'limit' : 'Limit'} reached${full.resets ? ` · lifts ${when(full.resets, now)}` : ''}`;
  const used = (limit) => [limit, ...(limit.short === 'week' ? extra : [])].map(({ percent }) => `${Math.round(percent)}%`).join('/');
  const time = (limit, before, after = '') => (limit.resets && look.resets !== 'off' ? ` ${before}${when(limit.resets, now)}${after}` : '');
  if (main.length === 1) return `${label}${used(main[0])}${time(main[0], look.resets === 'full' ? '· resets ' : '· ')}`;
  return label + main.map((limit) => `${limit.short} ${used(limit)}${time(limit, '(', ')')}`).join(' · ');
}

const meter = (percent) => '▰'.repeat(Math.round(Math.min(100, percent) / 5)).padEnd(20, '▱');

const LINKS = { donate: 'https://nikma.xyz/donate/', website: 'https://nikma.xyz' };

// What shows on hovering, as markdown.
function long({ at, limits }, now = Date.now()) {
  const parts = limits.map((limit) => {
    const { name, percent, resets, length } = current(limit, now);
    const lines = [`**${name}**`, `${meter(percent)} ${Math.round(percent)}%`];
    if (resets) {
      lines.push(`${percent >= 100 ? 'Lifts' : 'Resets'} ${when(resets, now)}, in ${span(resets - now)}`);
      const gone = 1 - (resets - now) / length;
      // Where this ends up if it goes on as it has, once there's enough to go by.
      if (gone > 0.1 && gone < 1 && percent > 0 && percent < 100) {
        const end = now + ((100 - percent) / percent) * gone * length;
        lines.push(end < resets ? `At this pace it runs out ${when(end, now)}` : `At this pace you end at about ${Math.round(percent / gone)}%`);
      }
    }
    return lines.join('  \n');
  });
  const age = now - at;
  return [...parts, `Checked ${age < 90e3 ? 'just now' : `${span(age)} ago`}. Click to check again. [Change what's shown](command:claudeUsage.settings)`, '---', `[♥ Support the creator](${LINKS.donate}) · [Visit creator website](${LINKS.website})`].join('\n\n');
}

module.exports = { short, long, shown, LABELS, LINKS, when, span, current, use12 };
