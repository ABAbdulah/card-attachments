/* Each screen: now, options, what is wrong, what changes */
const S = [
  { id: 'home', n: 'Home', v: 'The right number is on top, but nothing below it says what it is. The renewal list has no title, and the review prompt sits under it.', now: N.home, o: [['A', 'Next charges first', P.homeA], ['B', 'Month calendar', P.homeB]],
    bad: [['P1', 'The three renewals have no heading. A new user sees logos and dates with no context.', 'HomeScreen.tsx:115'], ['P2', 'Only 3 renewals show. The API already sends 6, and there is no “See all”.', 'HomeScreen.tsx:115'], ['P2', 'Category totals and ending trials arrive from the API and no screen shows them.', 'types.ts, Dashboard'], ['P2', 'The title “Your subscriptions” repeats the next tab, and the header takes about 95 dp.', 'HomeScreen.tsx:33'], ['P3', 'The bottom strip puts savings, level, XP bar and streak in one line with no labels.', '']],
    good: ['The big number becomes what is still to leave your account, with a paid-so-far bar.', 'Charges that need an answer move above the list.', 'A: date column, real heading, then where the money goes.', 'B: every charge sits on its day. Most distinctive, and it uses the same data as Subscriptions.', 'XP and streak move to the Savings tab.'] },
  { id: 'empty', n: 'Home, first time', v: 'One clear action, but it shows a broken character to every new user.', now: N.empty, o: [['A', 'Say what you get', P.empty]],
    bad: [['P1', 'The title reads “Let?s find your subscriptions”. The apostrophe was saved as a question mark.', 'HomeScreen.tsx:76'], ['P2', 'The text offers “add them yourself”, but there is no button for it.', 'HomeScreen.tsx:74'], ['P3', 'A sleepy mascot is the wrong mood for the first minute.', '']],
    good: ['Says what the scan gives you before asking for a file.', 'Adds the second route: add one by hand.', 'Puts the privacy promise next to the button, where the doubt is.'] },
  { id: 'subs', n: 'Subscriptions', v: 'The switch on every row is the main problem. It takes the space the name needs, and it promises something the app cannot do.', now: N.subs, o: [['A', 'Sorted by next charge', P.subsA], ['B', 'Grouped by category', P.subsB]],
    bad: [['P1', 'A switch says “tap and it is off”. Here it opens a sheet and does not move, because the app cannot cancel for you.', 'SubscriptionRow.tsx:92'], ['P1', 'Green means “still charging you” on the switch, and “money saved” everywhere else.', 'Toggle.tsx:46'], ['P2', 'Logo, price and switch leave little room, so the renewal date is cut off.', 'SubscriptionRow.tsx'], ['P2', 'No sort and no search. Canva is billed Rs 16,800 a year but only shows Rs 1,400 per month.', ''], ['P2', 'Each row is its own bordered card, so 8 rows look like 8 separate things.', 'SubscriptionRow.tsx:50']],
    good: ['Tap a row to open it. Cancelling is a button on that screen.', 'Shows the price you are really charged, with “a month” or “a year”.', 'Three ways to sort: next charge, price, category.', 'Cancelled ones become one line at the end, with the saving.'] },
  { id: 'detail', n: 'Subscription details', v: 'Good facts, especially bank price against listed price. The one action that matters is hidden in a switch.', now: N.detail, o: [['A', 'Cancel is the button', P.detail]],
    bad: [['P1', 'No cancel button. The user must work out that the switch in the header starts it.', 'SubscriptionDetailScreen.tsx:121'], ['P2', 'Status appears twice: a green “Active” chip and a green switch.', ''], ['P2', 'The red “Remove from CardSweep” is the loudest button, but it does not stop any charge.', 'SubscriptionDetailScreen.tsx'], ['P3', 'Price history is a plain list, so a slow price rise is easy to miss.', '']],
    good: ['One main button, always in reach: “Cancel Claude”.', 'History shows the change between charges.', 'Edit stays in the header. Remove moves into the menu.'] },
  { id: 'cancel', n: 'Cancel sheet', v: 'This is the moment the app exists for, and the emphasis is the wrong way round.', now: N.cancel, o: [['A', 'Steps, then confirm', P.cancel]],
    bad: [['P1', 'The bright button is “I’ve cancelled it”. The step that has to come first, opening the billing page, is the quiet one. People can record a saving that never happened.', 'useToggleSubscription.tsx:68-78'], ['P2', 'The cancel steps exist, but on another screen.', 'SubscriptionDetailScreen.tsx']],
    good: ['Order follows reality: open billing, cancel, come back, confirm.', 'Shows the deadline and the amount at stake.', 'Keeps your honest promise to check the next statement.'] },
  { id: 'pick', n: 'Add: pick a service', v: 'Works, but it makes people read a long list when they could spot a logo.', now: N.pick, o: [['A', 'Logo grid', P.pick]],
    bad: [['P2', 'Eight services fill the screen. The logos are the fastest thing to recognise and they are small.', 'AddSubscriptionScreen.tsx'], ['P2', 'Adding your own only appears after you type, so nobody knows it is possible.', 'AddSubscriptionScreen.tsx']],
    good: ['Twelve logos at once. Typing switches to a list.', '“Something else” is always visible.'] },
  { id: 'form', n: 'Add: the form', v: 'Asking people to type 2027-01-24 is the hardest input in the app.', now: N.form, o: [['A', 'Price, cycle, calendar', P.form]],
    bad: [['P1', 'The date is typed as YYYY-MM-DD. There is no date picker.', 'AddSubscriptionScreen.tsx:374'], ['P2', 'Seven fields carry equal weight. Only price, cycle and date matter.', ''], ['P2', 'Dark theme: text on the selected purple chip has 3.98:1 contrast. It needs 4.5:1.', 'Chip.tsx:23'], ['P2', 'A full-screen ad can play before “added” is confirmed.', 'AddSubscriptionScreen.tsx:279']],
    good: ['Big price first, then cycle, then tap a day.', 'Name, card and notes fold away with sensible defaults.', 'The reminder promise sits under the date it depends on.'] },
  { id: 'scan', n: 'Scan a statement', v: 'Strong privacy copy. It does not help with the hard part, which is getting the file.', now: N.scan, o: [['A', 'Show how to get the file', P.scan]],
    bad: [['P1', '“Export as CSV instead” opens the same file picker. It does not export anything.', 'ImportScreen.tsx:217-219'], ['P2', 'How to download a statement only appears after a failure.', 'ImportScreen.tsx'], ['P2', 'The progress steps are timers (1.2 s and 3.2 s), not real progress. On slow internet it sits on “Finding subscriptions…”.', 'ImportScreen.tsx:290'], ['P3', 'The main button is mid-page here, and pinned to the bottom on other screens.', '']],
    good: ['Three steps to get the file, before you need it.', 'One privacy line in place of three.', 'Card choice becomes one line, since detection is the default.', 'While reading: a moving bar with no fake steps.'] },
  { id: 'review', n: 'Scan result and review', v: 'The best moment in the app is spread over two screens, with an ad between them.', now: N.review, o: [['A', 'One screen, tick list', P.review]],
    bad: [['P2', 'A full-screen ad can play between “Found 6” and seeing the 6.', 'ImportScreen.tsx:138'], ['P2', 'Each item is a tall card with two buttons, two tags and a reason. About three fit on screen.', 'ReviewScreen.tsx'], ['P2', 'Good matches are already ticked, yet every card still shows a yes/no question.', 'ReviewScreen.tsx']],
    good: ['The result is the heading: how many, and how much a month.', 'All six fit on one screen. Untick what is wrong.', 'Unsure ones stay unticked in their own group.', 'The ad, if you keep it, moves to after saving.'] },
  { id: 'cards', n: 'Cards', v: 'A strong idea, “who has my card”, shown as a flat list that mixes risk with history.', now: N.cards, o: [['A', 'Risk first', P.cards]],
    bad: [['P2', 'A one-time food order looks the same as a service that can charge again.', 'CardsScreen.tsx'], ['P2', 'Adobe can charge you and is not on your list. That is the finding, and it is row five.', 'CardsScreen.tsx'], ['P2', 'The tab says Cards, the title says “Where your card is saved”, the list shows merchants.', ''], ['P3', 'With no header buttons, an empty 44 dp band stays above the title.', 'Screen.tsx']],
    good: ['Your card and the count lead.', 'Two groups: can charge you again, and one-off shops.', 'Untracked services go first, with a “Check” button.'] },
  { id: 'progress', n: 'Progress', v: 'Money saved is the reward. XP, levels, streaks and badges bury it, and clash with “trustworthy, calm and premium” in your brief.', now: N.progress, o: [['A', 'Savings first, game second', P.progressA], ['B', 'Savings only, no game', P.progressB]],
    bad: [['P2', 'Four reward systems on one screen: ring, level, streak and 11 badges.', 'ProgressScreen.tsx'], ['P2', 'Locked badges all show the same padlock. You must tap each one to learn how to earn it.', 'ProgressScreen.tsx'], ['P2', 'It never lists which cancellations produced the saving.', ''], ['P3', 'A one-month streak reads “1 months in a row”.', 'ProgressScreen.tsx:164']],
    good: ['Lead with rupees saved so far, then the goal, then the proof.', 'A keeps level and badges in one small block with the next goal spelled out.', 'B replaces them with your three biggest remaining costs.', 'Rename the tab to Savings.'] },
  { id: 'alerts', n: 'Alerts', v: 'Clear, plain writing. It tells you what happened but not what to do.', now: N.alerts, o: [['A', 'New, with an action', P.alerts]],
    bad: [['P2', 'Cards open the subscription when tapped, but nothing shows that they can be tapped.', 'AlertsScreen.tsx'], ['P2', 'Unread is shown only by border colour, and everything is marked read the moment it opens.', 'AlertsScreen.tsx']],
    good: ['Grouped into new and earlier.', 'A visible button on each alert that needs something.'] },
  { id: 'settings', n: 'Settings', v: 'Complete and honest. It needs grouping, not a redesign.', now: N.settings, o: [['A', 'Clear groups', P.settings]],
    bad: [['P2', '“Delete my account” sits directly under “Export my data”, in the same card.', 'SettingsScreen.tsx:213-219'], ['P3', 'The free limits are not shown, so the upgrade has no reason beside it.', 'SettingsScreen.tsx']],
    good: ['Four named groups. Delete goes last, on its own.', 'The plan row says what the free plan includes.'] },
  { id: 'pay', n: 'Pro', v: 'Honest wording. It lists features when it could show what you are missing.', now: N.pay, o: [['A', 'Free against Pro', P.pay]],
    bad: [['P2', 'Five benefits in a row, with no comparison to what free gives you.', 'PaywallScreen.tsx'], ['P2', 'Both plans show a tick. Only the colour says which one is chosen.', 'PaywallScreen.tsx'], ['P3', 'An error is written on a button: “Could not load prices. Try again”.', 'PaywallScreen.tsx']],
    good: ['Opens with your own number: merchants you cannot see yet.', 'A small table built from the real limits: 1 scan, 5 added, 3 merchants.', 'Proper radio buttons, price on the right, renewal terms under the button.'] },
  { id: 'welcome', n: 'Welcome', v: 'The strongest screen. The arriving notifications explain the product without words.', now: N.welcome, o: [['A', 'Small tidy-up', P.welcome]],
    bad: [['P3', '“Get started” and “I already have an account” both open the same email screen.', 'WelcomeScreen.tsx:16-18'], ['P3', 'The headline is drawn at the heaviest weight, which feels loud for a calm brand.', 'tokens.ts']],
    good: ['Keep the animation and the headline.', 'One button that is true for both new and returning users.'] },
  { id: 'code', n: 'Sign-in code', v: 'Fast, and it sends itself. The big grey button suggests otherwise.', now: N.code, o: [['A', 'Say it is automatic', P.code]],
    bad: [['P2', 'A typo in the email can only be fixed by guessing that Back does it.', 'CodeScreen.tsx'], ['P3', 'The code submits on the sixth digit, so “Continue” is never needed.', 'CodeScreen.tsx']],
    good: ['Removes the extra button.', 'Adds “Wrong address?” beside the address.'] },
  { id: 'cur', n: 'Choose currency', v: 'Twelve equal rows for a choice the phone can already guess.', now: N.cur, o: [['A', 'Suggested first', P.cur]],
    bad: [['P2', 'Starts on PKR for everyone, wherever they are.', 'OnboardingScreen.tsx:71'], ['P3', 'Twelve bordered cards to scroll through.', 'OnboardingScreen.tsx']],
    good: ['The phone’s region picks the first choice.', 'Others sit behind one search row.', 'Each option shows what a price will look like.'] },
];
const FIX = [
  ['fonts', 'P1', 'Ship real font weights', 'Bundle separate Regular, SemiBold and Bold files, and one Fraunces weight. It improves every screen at once.'],
  ['states', 'P1', 'Make selected and off states visible', 'Dark theme: the selected tab in a segmented control differs from its track by 1.08:1. Light theme: a switched-off toggle is a white dot on near-white, 1.24:1. Controls need 3:1.'],
  ['switch', 'P1', 'Cancel is a button, never a switch', 'Green then has one meaning everywhere: money saved.'],
  ['row', 'P2', 'One list row for the whole app', 'Logo, name, one line of detail, price. Thin dividers in place of a border around every row.'],
  ['header', 'P2', 'One-line header', 'Title and icons share a row. This gives back about 45 dp on every main screen.'],
  ['game', 'P2', 'Keep XP off the money screens', 'Levels and badges live in one tab. Confetti is saved for a confirmed cancellation.'],
  ['ads', 'P2', 'No full-screen ad before a result', 'Show it after the user has seen and saved what they came for.'],
];
const H = [['Shows what is happening', 3, 'Good loading and confirmation. The scan steps are timed, not real.'], ['Speaks the user’s language', 3, 'Plain and honest. “est.”, XP and “Lv” need explaining.'], ['Control and freedom', 3, 'Back and close are everywhere. Removing cannot be undone.'], ['Consistency', 2, 'Two row styles, two corner sizes, and green with two meanings.'], ['Prevents mistakes', 2, 'Typed dates. “I’ve cancelled it” outranks cancelling.'], ['Recognition over memory', 3, 'Labelled tabs and real logos. What the switch does is hidden.'], ['Speed for regular users', 1, 'No sort, search or bulk action on any list you own.'], ['Clean, focused design', 2, 'Font weights are broken and too many boxes have equal weight.'], ['Helps after errors', 3, 'Clear messages. The CSV button does not do what it says.'], ['Help when needed', 3, 'Cancel steps are excellent. Help getting the statement comes too late.']];

const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const KEY = 'cardsweep-ui-decisions';
let st0 = {}; try { st0 = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { }
const D = Object.assign({ m: 'dark', type: 'fraunces', btn: 'cream', fix: Object.fromEntries(FIX.map(f => [f[0], true])), pick: {}, note: {} }, st0);
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { } };

$('#hero-new').innerHTML = P.homeA();
$('#fixes').innerHTML = FIX.map(([k, p, t, d]) => `<li><label><input type="checkbox" id="fix-${k}" data-fix="${k}"><span><h3>${t}</h3><p>${d}</p></span><span class="sev ${p}">${p}</span></label></li>`).join('');
$('#nav').innerHTML = S.map(s => `<a href="#${s.id}" data-nav="${s.id}">${s.n}</a>`).join('');
$('#screens').innerHTML = S.map(s => `<section class="band" id="${s.id}"><div class="w"><h2>${s.n}</h2><p class="lead mut">${s.v}</p><div class="sc"><div class="phones">
  <figure><figcaption><b>Now</b></figcaption>${s.now()}</figure>${s.o.map(([k, t, f]) => `<figure><figcaption><b>${s.o.length > 1 ? 'Option ' + k : 'Proposed'}:</b> ${t}</figcaption>${f()}</figure>`).join('')}</div>
  <div class="notes"><div><h3>What is wrong</h3><ul>${s.bad.map(([p, t, r]) => `<li><span class="sev ${p}">${p}</span>${t}${r ? ` <code>${r}</code>` : ''}</li>`).join('')}</ul></div><div><h3>What changes</h3><ul>${s.good.map(t => `<li>${t}</li>`).join('')}</ul></div>
  <fieldset class="dec"><legend>Your decision</legend><div class="opt">${[...s.o.map(([k, t]) => [k, s.o.length > 1 ? `${k}: ${t}` : 'Go with the proposal']), ['keep', 'Keep as it is'], ['change', 'Try something else']].map(([v, t]) => `<div class="sw"><label><input type="radio" name="p-${s.id}" id="p-${s.id}-${v}" value="${v}" data-pick="${s.id}"><span>${t}</span></label></div>`).join('')}</div><textarea id="note-${s.id}" data-note="${s.id}" aria-label="Note about ${s.n}" placeholder="Note, for example: like A but keep the streak"></textarea></fieldset></div></div></div></section>`).join('');
$('#heur').innerHTML = H.map(([a, b, c]) => `<tr><td>${a}</td><td>${b} of 4</td><td>${c}</td></tr>`).join('');

const text = () => {
  const l = ['CardSweep UI decisions', `Type: ${D.type === 'jakarta' ? 'Plus Jakarta Sans (brand brief)' : 'Fraunces + Nunito Sans, real weights'}`, `Main button: ${D.btn === 'purple' ? 'purple (brand brief)' : 'cream / dark indigo (current)'}`, '', 'Whole app:'];
  FIX.forEach(([k, , t]) => l.push(`- ${D.fix[k] ? 'Yes' : 'No'}: ${t}`)); l.push('', 'Screens:');
  S.forEach(s => { const p = D.pick[s.id], o = s.o.find(x => x[0] === p); l.push(`- ${s.n}: ${o ? (s.o.length > 1 ? `${p}, ${o[1]}` : `proposal (${o[1]})`) : p === 'keep' ? 'keep as it is' : p === 'change' ? 'try something else' : 'not decided'}${(D.note[s.id] || '').trim() ? `. Note: ${D.note[s.id].trim()}` : ''}`); });
  return l.join('\n');
};
const sync = () => {
  const r = document.documentElement; r.dataset.m = D.m; r.dataset.type = D.type; r.dataset.btn = D.btn;
  ['m', 'type', 'btn'].forEach(k => { const e = $(`input[name=${k}][value=${D[k]}]`); if (e) e.checked = true; });
  const n = S.filter(s => D.pick[s.id]).length;
  $$('[data-nav]').forEach(a => a.classList.toggle('ok', !!D.pick[a.dataset.nav]));
  $('#count').textContent = `${n} of ${S.length} decided`; $('#out').value = text(); keep();
};
$$('[data-fix]').forEach(e => e.checked = !!D.fix[e.dataset.fix]);
S.forEach(s => { if (D.pick[s.id]) { const e = $(`#p-${s.id}-${D.pick[s.id]}`); if (e) e.checked = true; } $(`#note-${s.id}`).value = D.note[s.id] || ''; });
document.addEventListener('input', e => { const t = e.target;
  if (t.dataset.fix) D.fix[t.dataset.fix] = t.checked; else if (t.dataset.pick) D.pick[t.dataset.pick] = t.value; else if (t.dataset.note) D.note[t.dataset.note] = t.value; else if (['m', 'type', 'btn'].includes(t.name)) D[t.name] = t.value; else return; sync(); });
$$('[data-copy]').forEach(b => b.onclick = async () => { const o = $('#out'); let ok = false; try { await navigator.clipboard.writeText(o.value); ok = true; } catch { o.focus(); o.select(); try { ok = document.execCommand('copy'); } catch { } }
  const was = b.dataset.t || (b.dataset.t = b.textContent); b.textContent = ok ? 'Copied' : 'Select and copy below'; setTimeout(() => b.textContent = was, 1800); });
sync();
