import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const here = import.meta.dirname, app = 'D:/Abdullah/Appletto/bank card', mob = app + '/mobile';
const rd = f => fs.readFileSync(path.join(here, f), 'utf8'), b64 = f => fs.readFileSync(f).toString('base64');
const mock = rd('mock.js'), content = rd('content.js'), css = rd('page.css');
/* icons: every quoted kebab word that is a real lucide icon file */
const dir = mob + '/node_modules/lucide-react-native/dist/esm/icons/', icons = {}, logos = {};
const words = new Set([...mock.matchAll(/'([a-z][a-z0-9-]*)\*?'/g)].map(m => m[1]));
for (const w of words) {
  if (fs.existsSync(dir + w + '.mjs')) {
    let src = fs.readFileSync(dir + w + '.mjs', 'utf8'); const al = src.match(/export \{ default \} from '\.\/(.+?)'/); if (al) src = fs.readFileSync(dir + al[1], 'utf8');
    const m = src.match(/__iconData = (\{[\s\S]*?\n\});/);
    if (m) icons[w] = new Function('return ' + m[1])().node.map(([t, a]) => `<${t} ${Object.entries(a).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
  }
  if (fs.existsSync(`${mob}/assets/logos/${w}.png`)) logos[w] = 'data:image/png;base64,' + b64(`${mob}/assets/logos/${w}.png`);
}
const used = new Set([...mock.matchAll(/\bI\('([a-z0-9-]+)'/g)].map(m => m[1]));
const miss = [...used].filter(u => !icons[u]); if (miss.length) console.log('MISSING ICONS', miss);
const html = `<!doctype html><html lang="en" data-m="dark" data-type="fraunces" data-btn="cream"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CardSweep UI review</title>
<style>${css}</style>
<style>.sc{display:flex;flex-wrap:wrap;gap:32px 40px;align-items:flex-start}.sc .phones{max-width:100%}.sc .notes{margin-top:24px}</style></head><body>
<div id="ctl"><div class="w">
<fieldset class="sw"><legend>Theme</legend><label><input type="radio" name="m" id="m-d" value="dark"><span>Dark</span></label><label><input type="radio" name="m" id="m-l" value="light"><span>Light</span></label></fieldset>
<fieldset class="sw"><legend>Type</legend><label><input type="radio" name="type" id="t-f" value="fraunces"><span>Current, fixed</span></label><label><input type="radio" name="type" id="t-j" value="jakarta"><span>Plus Jakarta Sans</span></label></fieldset>
<fieldset class="sw"><legend>Main button</legend><label><input type="radio" name="btn" id="b-c" value="cream"><span>Current</span></label><label><input type="radio" name="btn" id="b-p" value="purple"><span>Purple</span></label></fieldset>
<button class="cta" type="button" data-copy>Copy my decisions</button></div></div>
<header class="hero"><div class="w"><div><h1>CardSweep UI review</h1>
<p>Good bones, honest writing, and one bug that makes the whole app look unfinished: Android ignores your font weights. Fix that, turn “cancel” into a real button, and most screens need tidying, not replacing.</p>
<div class="score"><b>25</b><span>out of 40 on the usability score.<br><span class="mut">28 and up is good. Most real apps land between 20 and 32.</span></span></div>
<p class="mut" style="font-size:16px">Pick an option under each screen, then copy your decisions and paste them back to Claude. Your picks stay saved in this browser.</p></div>
<div class="pair"><figure><figcaption><b>Now:</b> real screenshot, 3 December</figcaption><img class="shot" src="data:image/png;base64,${b64(mob + '/screenshots/welcome-light.png')}" alt="Current CardSweep Home screen in the light theme, with very thin text"></figure>
<figure><figcaption><b>Proposed:</b> same theme, sample amounts</figcaption><div id="hero-new"></div></figure></div></div></header>
<main><section class="band"><div class="w"><h2>The phone draws only two font weights</h2>
<p class="lead mut">The app bundles variable fonts. React Native on Android loads such a file at its default weight and ignores the rest. Nunito Sans defaults to 200, the thinnest. Fraunces defaults to 900, the heaviest. So a bold price and a small caption come out equally thin.</p>
<div class="proof"><div class="bad"><h3>What the phone draws</h3><div><span>Claude, Rs 6,003</span><small>bold, asked 600, gets 200</small></div><div><span>Renews tomorrow</span><small>body, asked 400, gets 200</small></div><div><span>Rs 26,722</span><small>total, asked 600, gets 900</small></div></div>
<div class="good"><h3>What the code asks for</h3><div><span style="font-weight:600">Claude, Rs 6,003</span><small>600</small></div><div><span style="font-weight:400">Renews tomorrow</span><small>400</small></div><div><span>Rs 26,722</span><small>600</small></div></div></div></div></section>
<section class="band"><div class="w"><h2>Seven changes for the whole app</h2><p class="lead mut">Untick any you do not want. P1 should be fixed before release, P2 in the next pass, P3 when there is time.</p><ul class="fix" id="fixes"></ul></div></section>
<section class="band"><div class="w"><h2>Two places where the app and your brand brief disagree</h2><div class="cols"><div><h3>Typeface</h3><p>The brief asks for one sans-serif: Inter, Manrope or Plus Jakarta Sans. The app uses Fraunces with Nunito Sans. Flip “Type” at the top to compare. The serif has more character, the sans looks more like a bank.</p></div><div><h3>Main button colour</h3><p>The brief asks for purple. The app uses cream in dark and indigo in light. Flip “Main button” to compare. White text on your purple passes contrast in both themes: 4.64:1 and 5.61:1.</p></div><div><h3>Leave this one as the app has it</h3><p>The brief’s muted text, <code>#817B91</code>, reaches only 3.57:1 on lavender, below the 4.5:1 minimum. The app’s <code>#62587B</code> reaches 5.77:1.</p></div></div></div></section>
<section class="band" style="padding-bottom:24px"><div class="w"><h2>Screen by screen</h2><p class="lead mut">“Now” is rebuilt from your code with the real fonts, colours and logos, because your PC was too low on memory to run the emulator. Compare it with the real screenshot above. Names, amounts and Pro prices are samples. Phones scroll.</p><nav class="nav" id="nav" aria-label="Screens"></nav></div></section>
<div id="screens"></div>
<section class="band"><div class="w"><h2>How the score adds up</h2><table><thead><tr><th>Usability rule</th><th>Score</th><th>Why</th></tr></thead><tbody id="heur"></tbody></table></div></section>
<section class="band"><div class="w"><h2>Three people using it</h2><div class="cols"><div><h3>In a hurry, one hand</h3><p>Wants to know what is about to be charged. Gets the total at once, then an unlabelled list. To cancel, must find a switch and then trust it.</p></div><div><h3>First time</h3><p>Meets “Let?s”, then a file request with no help getting the file. Sees “Lv 3” and a flame with no explanation.</p></div><div><h3>Low vision or screen reader</h3><p>Hairline text is hard to read at any contrast. The selected segment is nearly invisible in dark. The switch sits inside a tappable row, which iPhone’s VoiceOver usually cannot reach. That last point comes from the code and needs a device test.</p></div></div></div></section>
<section class="band"><div class="w"><h2>What I would keep</h2><div class="cols"><div><h3>Bank price against listed price</h3><p>Showing $20.00 beside the Rs 6,003 the bank took is the most useful fact in the app.</p></div><div><h3>Honest wording</h3><p>“We can’t cancel it for you” and “Nothing is added until you confirm it” build trust.</p></div><div><h3>The welcome phone</h3><p>Arriving notifications explain the product in three seconds.</p></div></div></div></section>
<section class="band"><div class="w"><h2>Order I would build it in</h2><ol class="ord"><li>Font files, visible states, and the broken apostrophe. Small change, biggest visible gain.</li><li>Shared parts: header, list row, segmented control, tab bar.</li><li>Home and Subscriptions.</li><li>Details and the cancel sheet.</li><li>Scan, result and review.</li><li>Add form with a date picker, then Cards and Savings.</li><li>Alerts, Settings, Pro and first run.</li><li>Real screenshots on a phone, both themes, large text.</li></ol>
<p class="mut" style="margin-top:20px">Your brief also wants “potentially unused subscriptions” on the dashboard. The app has no usage data, so I left it out rather than fake it.</p></div></section>
<section class="band"><div class="w"><h2 id="count">0 decided</h2><p class="lead mut">Paste this back to Claude to start the redesign.</p><textarea id="out" readonly aria-label="Your decisions as text"></textarea><p style="margin-top:16px"><button class="cta" style="margin:0" type="button" data-copy>Copy my decisions</button></p></div></section></main>
<style>@font-face{font-family:Nunito;src:url(data:font/ttf;base64,${b64(mob + '/assets/fonts/NunitoSans.ttf')});font-weight:200 1000}@font-face{font-family:Fraunces;src:url(data:font/ttf;base64,${b64(mob + '/assets/fonts/Fraunces.ttf')});font-weight:100 900}@font-face{font-family:Jakarta;src:url(data:font/woff2;base64,${b64(path.join(here, 'pjs.woff2'))});font-weight:200 800}</style>
<script>{const ICONS=${JSON.stringify(icons)};const LOGOS=${JSON.stringify(logos)};const IMG={icon:${JSON.stringify('data:image/png;base64,' + b64(app + '/brand/icon/cardsweep-icon-192.png'))}};
${mock}
${content}
}</script></body></html>`;
const out = process.argv[2]; fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html);
console.log(out, (html.length / 1048576).toFixed(2) + ' MB', Object.keys(icons).length + ' icons', Object.keys(logos).length + ' logos', pathToFileURL(out).href);
