# auto-hamster-bots (play-crypto-bots)

Playwright automation for Telegram Mini App games (tap-to-earn and farming bots). It logs into Telegram Web with saved sessions and goes through each of your accounts. For every game it collects rewards, completes the configured tasks and runs a game-specific autoplay script.

> [!WARNING]
> Automating these games may break the terms of service of Telegram and of the games themselves, and accounts can be restricted or banned. The files in `config/` hold full Telegram sessions and proxy credentials. Use at your own risk and never commit them. This project is not affiliated with Telegram or any of the games.

## Features

- Multiple accounts, each with its own proxy, device profile and bot list
- Login by restoring a saved Telegram Web `localStorage`, so there are no phone or code prompts
- Mobile emulation: Playwright device profiles, random geolocation, `tgWebAppPlatform` set to `ios`/`android`, and spoofed `navigator.platform`, `vendor` and `maxTouchPoints`
- Declarative game definitions: selectors for the start screen, balance, popups, claim buttons and multi-step tasks
- An in-page helper script for tapping, autoplay loops and watching ads
- New tabs, popups and ad iframes close on their own; `X-Frame-Options` and CSP are stripped for selected game hosts
- Retries with page reloads, an early stop when a Telegram session expires, and a per-account summary at the end
- Runs on Chromium (default), Firefox or WebKit

## How it works

```
for each account:
  launch the browser (mobile device profile, proxy) and inject the helper script
  open web.telegram.org and restore the saved session from localStorage
  for each bot:
    open the bot chat or referral link → press Play / Launch → Confirm
    wait for the Mini App iframe and its start element
    close popups and modals, log balance and mining rate
    press claim buttons → run tasks → run the autoplay script
  print stats: played / not played
```

## Requirements

- Node.js 20.11 or newer (Deno and Bun also work, see [Other runtimes](#other-runtimes))
- Playwright browsers
- A Telegram account logged in at web.telegram.org for each account you want to run

## Installation

```bash
git clone https://github.com/draftpin/play-crypto-bots.git
cd play-crypto-bots
npm install
npx playwright install chromium   # add firefox / webkit if you plan to use them
cp .env.example .env
cp config/users.ts.example config/users.ts
mkdir -p config/localStorage
```

## Configuration

### Accounts: `config/users.ts`

Export `myUsers`, keyed by account name. A value of `true` uses the defaults; an object sets options.

```ts
export const myUsers = {
  alice: true,

  bob: {
    proxy: 'http://1.2.3.4:8080:user:pass',
    deviceName: 'iPhone 13',
    includeBots: [ 'Dropee', 'Blum' ],
    excludeBots: [ 'ZAVOD' ],
    group: 'farm',
  },
}
```

| Option | Description |
| --- | --- |
| `proxy` | `http://host:port:username:password` |
| `deviceName` | A Playwright device name such as `iPhone 13` or `Pixel 7`. If it's missing or unknown, a random mobile device is picked on every run, so set it to keep the fingerprint stable. |
| `includeBots` | Optional bots to run in addition to the default set |
| `excludeBots` | Bots to skip |
| `group` | A group name or an array of names. Accounts with a group are left out of a plain run and are selected by group name (see [Usage](#usage)). |

`includeBots` and `excludeBots` apply only when no bot list is given on the command line.

### Telegram sessions: `config/localStorage/<account>.json`

Each account needs a JSON dump of web.telegram.org's `localStorage`. The file name must match the account key in `users.ts`.

1. Log in at https://web.telegram.org in a regular browser. Use a separate browser profile per account.
2. Open the DevTools console and run:

   ```js
   const tokens = {}
   for (let i = 0; i < localStorage.length; i++) {
     tokens[localStorage.key(i)] = localStorage.getItem(localStorage.key(i))
   }
   copy(tokens)
   ```

3. Paste the clipboard into `config/localStorage/<account>.json`.

Don't log out in that browser afterwards. Logging out ends the session on Telegram's side, and the exported copy stops working with it.

A few Mini Apps keep their own login inside the iframe. For those, save a dump of the app's `localStorage` to `config/localStorage/<BotName>/<account>.json`. At the moment this applies to HOT Wallet (`config/localStorage/Hot/`).

### Environment: `.env`

| Variable | Description |
| --- | --- |
| `SCREENSHOT_DIR` | Where screenshots are saved, relative to the project root. Leave unset to disable. |
| `API_KEY` | Sent as the `GBOT-API-Key` header when downloading the answers (see below) |
| `ANSWER_URL` | URL of the answers JSON (see below) |
| `SCRIPT_URL` | URL of the remote helper script. Only used if you switch back to the remote script (see below). |
| `GBOT_USE_GROUPS` | Comma-separated groups to run when no accounts are given on the command line |

### Helper script and answers

At startup the local helper script [src/injected.js](src/injected.js) is injected into every page and frame, where it defines `window.gBot`. Edits to it take effect on the next run. To download it from `SCRIPT_URL` instead, swap the commented-out `content:` line back in at the `addInitScript` call in `GBotController.startBrowser()`.

Quiz answers and the ZAVOD team name are downloaded from `ANSWER_URL`. The format is:

```json
{
  "ZAVOD": { "wantTeamName": "My Team" },
  "Zoo": { "riddle": "answer", "rebus": "answer" }
}
```

## Usage

```
npm start [accounts|groups] [bots] [modes]
```

Each argument is a comma-separated list with no spaces. Pass `_` to leave a position empty.

**Accounts or groups.** If any value matches a `group`, every account in those groups runs. Otherwise the values are read as account names. When this argument is left out, accounts without a group run (or the groups from `GBOT_USE_GROUPS`, if it's set).

**Bots.** These are keys from [src/gBots.ts](src/gBots.ts). Matching ignores case, and a partial name of three or more characters works too: `dropee` finds `Dropee` and `yellow` finds `Yellow YesCoin`. When this argument is left out, the default bots run plus the account's `includeBots`, minus its `excludeBots`.

**Modes:**

| Mode | Effect |
| --- | --- |
| `onlystart` | Open the game, close the first popup and stop |
| `onlybalance` | Open the game, close modals and log the balance and mining rate, with no claims or tasks |
| `nomobile` | Use a desktop browser context without device emulation |
| `browser:firefox`, `browser:webkit` | Use another browser engine instead of Chromium |
| `closebrowser` | Dev mode only: close the browser after each account (alias `stopbrowser`) |
| `fullstop` | Dev mode only: exit the process when finished (alias `forcestop`) |

Examples:

```bash
npm start                                # default bots, all accounts without a group
npm start alice,bob                      # default bots for two accounts
npm start alice dropee,blum              # specific bots for one account
npm start farm                           # every account in the group "farm"
npm start _ _ onlybalance                # check balances only
npm start alice dropee browser:webkit
```

Log lines are prefixed with `[Account-Bot]`, and output from the helper script inside the page appears with a `[GBOT]` tag. Most log messages are in Russian.

### Dev mode

```bash
npm run dev alice dropee
```

This takes the same arguments. The browser opens in a visible window, logging is more verbose and right-click works inside Mini Apps. When the run ends, the browser and the process stay open so you can inspect the page. Add `closebrowser,fullstop` to get the normal shutdown.

### Running on a schedule

`autoclaim.sh` runs `npm start` every two hours in a loop. You can use cron instead:

```cron
0 */2 * * * cd /path/to/play-crypto-bots && npm start >> logs/autoclaim.log 2>&1
```

### Other runtimes

```bash
./deno.sh alice dropee
./bun.sh alice dropee
```

## Games

[src/gBots.ts](src/gBots.ts) has 47 game definitions. Only ZAVOD runs by default; the others are marked `optional` and run when named on the command line or listed in an account's `includeBots`. These games change their markup often, and many definitions are kept for reference and may no longer work.

## Adding a game

Add an entry to `gBots` in [src/gBots.ts](src/gBots.ts). The key is the name you use on the command line.

```ts
'MyGame': {
  optional: true,
  tgTitle: 'My Game',
  tgLink: '#@MyGameBot',
  tgRefLink: 'https://t.me/MyGameBot/app?startapp=ref123',
  startElem: '#app',
  balanceElem: '.balance',
  closeModal: [ '.modal .close' ],
  claimButton: [ [ '::-p-text(Claim)', { maxTries: 3 } ] ],
  tasks: [
    {
      taskEnter: [ [ '::-p-text(Tasks)', { required: true } ] ],
      claimButton: '::-p-text(Check-in)',
    },
  ],
},
```

**Selectors** are Playwright CSS selectors, with two extras:

- `::-p-text(Text)` matches an element by its text.
- `button::-p-text(Text)` matches a button containing that text. The part before `::` only switches on button matching and isn't used as a selector.

The value `'back'` in `closeModal`, `claimButton` or `closeTask` calls `history.back()` inside the Mini App.

### Game options

| Field | Purpose |
| --- | --- |
| `tgLink` | Chat hash for web.telegram.org/k/, e.g. `#@SomeBot`. If you give an array, the links are tried in order. |
| `tgALink` | Open in web.telegram.org/a/ instead (e.g. `#7123456789`), for bots that misbehave in the /k/ client |
| `tgRefLink` | A t.me link. If it contains `startapp=`, the Mini App opens directly. |
| `tgStartButtons`, `tgStartButtonsRole` | Labels of the inline buttons that launch the game, and their role (`button` or `link`). If not set, Go, Play, Open, Enter, Играть and Открыть are tried, then the blue menu button. |
| `tgStartTries` | Attempts per bot (default 3) |
| `optional` | Leave the bot out of the default set |
| `startElem` | Element that means the game has loaded. If not set, `balanceElem` is used, then the first claim button, then `#app`. |
| `badText` | If the start screen contains any of these strings, the game counts as not loaded |
| `startDelay`, `actionsDelay` | Extra waits in ms after loading and between steps |
| `balanceElem`, `minerElem` | Elements whose numbers are logged as balance and mining rate |
| `closePopup` | A promo popup to close once after start |
| `closeModal` | Selectors clicked repeatedly until none are left |
| `removeElems` | Elements removed from the DOM before claiming (ads, overlays) |
| `claimButton` | Buttons to press, in order |
| `tasks` | Multi-step tasks, see below |
| `evaluate`, `evaluateTimeout`, `evaluateArgs` | A function run inside the Mini App, usually a `gBot.*` autoplay helper. The timeout defaults to 5 minutes. |
| `enterBots` | Accept Telegram Confirm dialogs that come up while in a game. By default they're cancelled. |
| `screenShot` | Save screenshots before and after `evaluate` |

### Claim button options

A claim button is either a selector string or `[selector, options]`:

| Option | Default | Purpose |
| --- | --- | --- |
| `last` | `false` | Use the last match instead of the first |
| `maxTries` | `10` | How many times to click while the button stays visible |
| `required` | `false` | Skip the rest of the list if this button isn't pressed |
| `claimTimeout` | `10000` | How long to wait for the button on the first try (ms) |
| `claimAfterTimeout` | `2000` | Pause after each click (ms) |
| `claimDone` | | Selector (or function) meaning the reward is already claimed |
| `noCheckDisabled` | `false` | Click even when the button is disabled |
| `claimNotVisible` | `false` | Fall back to a JavaScript click when Playwright can't click |
| `removeElems` | | Elements to remove before clicking |
| `inputType: 'text'` | | Type text into this field instead of clicking (used for team names) |

### Task options

| Field | Purpose |
| --- | --- |
| `taskEnter` | Buttons that open the task. A button with `{ required: true }` cancels the task if it isn't found. |
| `waitFor` or `taskCard`, `waitForTimeout` | Element to wait for before claiming (default 20 s) |
| `closePopup`, `removeElems` | Same as for the game |
| `taskAnswer` | `[inputSelector, question]`: types in the answer from answers.json |
| `taskChangeTeam` | Joins the team named in `wantTeamName` in answers.json, leaving the current team first |
| `claimButton` | Buttons to press |
| `closeTask` | How to leave the task (default `'back'`) |

## Project structure

```
src/
  playwright.ts           entry point: CLI arguments, account and bot loops, claim and task engine
  GBotController.ts       browser lifecycle, device emulation, Telegram login, iframe handling
  gBots.ts                game definitions
  interfaces.ts           config types (IUserConfig, IPlayBot, IBotTask, IBotClaimOpts)
  injected.js             in-page helper script (window.gBot)
  http.ts                 downloads the helper script and answers.json
  screenshot.ts           saves screenshots
  page/bypass.ts          strips CSP and X-Frame-Options, spoofs the mobile platform
  page/popup.ts           closes new tabs and popups
  page/framenavigated.ts  per-frame hooks: closing ads, per-app localStorage
  utils.ts                logging and helpers
  DEV.ts                  dev mode flag
  puppeteer.ts            old Puppeteer version, unmaintained (puppeteer isn't a dependency)
config/
  users.ts.example        account config template
  users.ts                your accounts (gitignored)
  localStorage/           Telegram sessions (gitignored)
```

## Troubleshooting

| Message | Meaning |
| --- | --- |
| `_NOT_AUTH_TG` / `Разлогинило в Телеграмме!` | The session file is missing or expired. Export `localStorage` again. The remaining bots for that account are skipped. |
| `_NOT_VALID_BOT` | The bot was never started on this account (Telegram shows a START button). Open it in Telegram and press START once. |
| `_NOT_LOADED` | The Mini App iframe or its start element didn't appear. It's retried up to `tgStartTries` times. |

If a game stops working after an update, its selectors are probably out of date. Run `npm run dev <account> <bot>` and inspect the iframe in the visible browser.

## License

ISC, as declared in `package.json`.
