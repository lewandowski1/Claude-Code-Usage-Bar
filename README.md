# Slim Usage Bar for Claude Code

Shows how much of your Claude plan is used, and when the limit resets, in the bar at the bottom of VS Code. It's there all the time, in every window, without typing `/usage`.

`Claude 21% · resets Sat 17:00`

- On plans with a 5-hour limit too, it shows both: `Claude 5h 34% (16:20) · week 21% (Sat 17:00)`.
- If you've used a model with a weekly limit of its own, such as Fable, that comes after the week's number: `Claude 23%/50% · resets Sat 17:00`.
- It turns yellow from 75% and red from 90%.
- When a limit is reached, it says when it's over: `Claude limit reached · lifts 16:20`. Once it has lifted, you get a message.
- Point at it for more: each limit, how long is left, and where you end up if you go on at the same pace.
- Click it to check again. It also checks by itself every 5 minutes while Claude is working or you use VS Code.

## Make it as small as you like

Point at the bar and click **Change what's shown**. That opens a page with a switch for each thing, and shows how the bar looks as you go:

- **In front of the numbers**: the word Claude, its logo (needs VS Code 1.109 or newer), or nothing
- **Fable's weekly limit**: in the bar, or only when you point at it
- **When it resets**, with or without the word "resets"
- **Side of the bar**: left or right
- **Clock**: 17:00 or 5:00pm

With everything off, all that's left is `23%`. The rest is there when you point at it.

You need [Claude Code](https://marketplace.visualstudio.com/items?itemName=anthropic.claude-code), signed in with a Pro or Max plan.

## How it works

It has Claude Code itself look the numbers up, with its own `/usage` command in the background. That uses none of your plan. Claude Code keeps the answer in its settings file (`.claude.json` in your home folder), and this reads it there. It never sees your login, and sends nothing anywhere.

If a future Claude Code took `/usage` for a question instead of a command, that would use a little of your plan. The extension notices, and leaves that version alone from then on: it only reads the numbers Claude Code has looked up on its own.

| File | What it does |
| --- | --- |
| `extension.js` | The text in the bar, and when to check again. Several windows share one check. |
| `usage.js` | Asks Claude Code, and reads its answer. |
| `words.js` | How the numbers are written. |
| `page.js` | The settings page. |

To build it: `npx @vscode/vsce package`. To install the result: `code --install-extension slim-usage-bar-1.2.2.vsix`.

Until 1.2.0 it was called Usage Bar for Claude Code. If you still have that one, uninstall it first: the two can't run side by side. Your settings stay.

Not affiliated with Anthropic. The logo on the settings page is from [VS Code's icons](https://github.com/microsoft/vscode-codicons) (CC BY 4.0).

## Links

- [Support the creator](https://nikma.xyz/donate/)
- [nikma.xyz](https://nikma.xyz), with my other extensions
- [@xnikma on X](https://x.com/xnikma), for questions and ideas

## License

MIT
