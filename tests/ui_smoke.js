#!/usr/bin/env node
/* UI smoke test: boot the real page in jsdom and play it like a person.
 *
 * The engine tests prove the arithmetic; this proves the page wires it up: the
 * dedication, the strike, the rhythm, hiring, the span sheet, the ledger, the
 * codex, the crossing and the save.
 *
 *   node tests/ui_smoke.js
 */
'use strict';

var fs = require('fs');
var path = require('path');

var jsdom;
try {
  jsdom = require('jsdom');
} catch (e) {
  console.log('jsdom is not installed. Run: npm install');
  process.exit(2);
}

var JSDOM = jsdom.JSDOM;
var root = path.join(__dirname, '..');
var html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
var order = [
  'src/content.js',
  'src/content-more-items.js',
  'src/content-more-meta.js',
  'src/achievements.js',
  'src/merge-content.js',
  'src/engine.js',
  'src/ui.js',
];
var scripts = order
  .filter(function (f) {
    return fs.existsSync(path.join(root, f));
  })
  .map(function (f) {
    return fs.readFileSync(path.join(root, f), 'utf8');
  });

var pass = 0;
var failures = [];

function ok(cond, name, detail) {
  if (cond) {
    pass++;
    console.log('  \u2713 ' + name);
  } else {
    failures.push(name + (detail ? ' (' + detail + ')' : ''));
    console.log('  \u2717 ' + name + (detail ? '  \u2014 ' + detail : ''));
  }
}

function wait(ms) {
  return new Promise(function (r) {
    setTimeout(r, ms);
  });
}

async function boot(seed) {
  var dom = new JSDOM(html, { url: 'http://localhost/game/', runScripts: 'outside-only', pretendToBeVisual: true });
  var win = dom.window;
  var errors = [];
  win.addEventListener('error', function (ev) {
    errors.push(ev.message);
  });
  win.onerror = function (m) {
    errors.push(String(m));
  };
  if (seed) win.localStorage.setItem('bridgewright.save.v1', seed);
  scripts.forEach(function (src) {
    win.eval(src);
  });
  win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
  await wait(320);
  return { win: win, doc: win.document, errors: errors };
}

function text(doc, sel) {
  var el = doc.querySelector(sel);
  return el ? el.textContent.trim() : null;
}

function click(doc, sel) {
  var el = doc.querySelector(sel);
  if (!el) throw new Error('nothing to click at ' + sel);
  el.dispatchEvent(new doc.defaultView.MouseEvent('click', { bubbles: true }));
}

['../src/content.js', '../src/content-more-items.js', '../src/content-more-meta.js', '../src/achievements.js', '../src/merge-content.js'].forEach(function (f) {
  if (fs.existsSync(path.join(__dirname, f))) require(f);
});
var E = require('../src/engine.js');
var C = global.RCE_CONTENT;

function survey(w) {
  var m = w.materials;
  var sum = m.granite + m.heartwood + m.moonsteel;
  return {
    granite: (m.granite / sum) * 100,
    heartwood: (m.heartwood / sum) * 100,
    moonsteel: (m.moonsteel / sum) * 100,
  };
}

(async function () {
  console.log('A cold start: dedication, the strike, the rhythm');

  var a = await boot(null);
  var doc = a.doc;

  ok(doc.querySelector('#modal').classList.contains('on'), 'the dedication is up on a first visit');
  ok(text(doc, '#sheet').indexOf('For Matt') !== -1, 'and it names the engineer it is for');
  click(doc, '#sheet-ok');
  ok(!doc.querySelector('#modal').classList.contains('on'), 'the dedication closes');

  ok(text(doc, '#stone') === '0', 'the quarry starts empty');
  ok(text(doc, '#rhythm-mult') === 'x1.00', 'and the rhythm starts cold');

  for (var i = 0; i < 8; i++) click(doc, '#strike');
  await wait(250);
  ok(parseFloat(text(doc, '#stone')) > 0, 'striking puts stone in the bank (' + text(doc, '#stone') + ')');
  ok(text(doc, '#rhythm-mult') !== 'x1.00', 'and warms the rhythm (' + text(doc, '#rhythm-mult') + ')');
  var width = doc.querySelector('#rhythm').style.width;
  ok(parseFloat(width) > 0, 'the rhythm bar fills (' + width + ')');

  // the space bar strikes too, but not from behind a sheet
  var key = function () {
    doc.body.dispatchEvent(new a.win.KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
  };
  var before = parseFloat(text(doc, '#stone'));
  await wait(120);
  key();
  await wait(250);
  ok(parseFloat(text(doc, '#stone')) > before, 'space strikes the stone');

  var svg = doc.querySelector('#scene svg');
  ok(!!svg, 'the rift is drawn');
  ok(text(doc, '#scene-hint') === 'no spans raised', 'with nothing across it yet');
  ok(svg.innerHTML.indexOf('NOTHING HAS EVER CROSSED') !== -1, 'and says so');

  click(doc, '#tabs button[data-tab="apprentices"]');
  var rows = doc.querySelectorAll('#shop .item');
  ok(rows.length === C.apprentices.length, 'the apprentice list is full');
  ok(text(doc, '#shop .item .effect').indexOf('stone/sec') !== -1, 'and each card says what it carries');

  click(doc, '#tabs button[data-tab="tools"]');
  ok(doc.querySelectorAll('#shop .item').length === C.tools.length, 'the tool list is full');
  click(doc, '#tabs button[data-tab="spans"]');
  var cards = doc.querySelectorAll('#shop .span-card');
  ok(cards.length === 10, 'ten spans are waiting to be raised');
  ok(text(doc, '#shop .span-card .survey').length > 20, 'each with a survey');
  ok(cards[0].textContent.indexOf('wants:') !== -1, 'and what it wants to be made of');
  ok(a.errors.length === 0, 'no uncaught errors on the cold path', a.errors.join('; '));

  /* ---------------------------------------------------------------- */

  console.log('\nA funded quarry: the load test, the ledger, the codex');

  var rich = E.createState(11);
  rich.stone = 1e7;
  rich.apprentices = { goblin: 12, dwarf: 4 };
  rich.lastSave = Date.now();
  var b = await boot(E.save(rich));
  var bdoc = b.doc;

  ok(!bdoc.querySelector('#modal').classList.contains('on'), 'a save boots straight in');
  ok(parseFloat(text(bdoc, '#rate')) > 0, 'and the quarry is already working (' + text(bdoc, '#rate') + '/s)');

  click(bdoc, '#tabs button[data-tab="spans"]');
  var raise = bdoc.querySelector('#shop .span-card [data-raise]');
  ok(!!raise && !raise.disabled, 'the first span is affordable');
  raise.dispatchEvent(new b.win.MouseEvent('click', { bubbles: true }));
  ok(bdoc.querySelector('#modal').classList.contains('on'), 'the span sheet opens');
  ok(!!bdoc.querySelector('#alloc-granite'), 'with granite to apportion');
  ok(!!bdoc.querySelector('#budget'), 'and a budget');

  var beforeEff = text(bdoc, '#eff');
  var granite = bdoc.querySelector('#alloc-granite');
  granite.value = '90';
  granite.dispatchEvent(new b.win.Event('input', { bubbles: true }));
  ok(text(bdoc, '#eff') !== beforeEff, 'moving the split moves the capacity (' + beforeEff + ' \u2192 ' + text(bdoc, '#eff') + ')');
  var total = ['granite', 'heartwood', 'moonsteel'].reduce(function (acc, k) {
    return acc + parseInt(bdoc.querySelector('#val-' + k).textContent, 10);
  }, 0);
  ok(total === 100, 'and the split always totals 100% (' + total + ')');

  click(bdoc, '#sheet-survey');
  var grade = text(bdoc, '#grade');
  ok(grade === 'A' || grade === 'A+', 'matching the survey at the surcharge grades an A (' + grade + ')');
  ok(bdoc.querySelector('#sheet-raise').textContent === 'Raise the span', 'and the span can be raised');

  click(bdoc, '#sheet-raise');
  await wait(150);
  ok(!!bdoc.querySelector('#sheet .stamp'), 'the ledger stamps the grade');
  ok(text(bdoc, '#sheet .codex-quote').length > 60, 'and prints the codex entry');
  click(bdoc, '#sheet-ok');
  ok(!bdoc.querySelector('#modal').classList.contains('on'), 'sealing the ledger closes it');

  ok(text(bdoc, '#spans-count').indexOf('1 / 10') === 0, 'the ledger counts one span');
  ok(bdoc.querySelectorAll('#shop .span-card.done').length === 1, 'and the card reads as raised');
  ok(bdoc.querySelector('#scene svg').innerHTML.indexOf('NOTHING HAS EVER CROSSED') === -1, 'the drawing has a deck on it now');
  ok(text(bdoc, '#scene-hint').indexOf('1 span') === 0, 'and the scene says how far across it is');
  ok(bdoc.querySelectorAll('#grades .stat').length === 10, 'the grade board lists every span');
  var gradeText = bdoc.querySelector('#grades .stat b').textContent;
  ok(gradeText === 'A' || gradeText === 'A+', 'with the grade that was earned (' + gradeText + ')');

  click(bdoc, '#tabs button[data-tab="codex"]');
  var entries = bdoc.querySelectorAll('#shop .codex-entry');
  ok(entries.length === 10, 'the codex has a page per span');
  ok(bdoc.querySelectorAll('#shop .codex-entry.locked').length === 9, 'nine of them are still blank');
  ok(entries[0].textContent.indexOf('age 1') !== -1, 'and the written one is dated to the age it happened in');

  // Paddy
  click(bdoc, '#dig');
  await wait(200);
  ok(text(bdoc, '#paddy-line').length > 10, 'Paddy reports back');
  ok(bdoc.querySelector('#dig').disabled, 'and is busy digging');
  ok(b.errors.length === 0, 'no uncaught errors in the span flow', b.errors.join('; '));

  /* ---------------------------------------------------------------- */

  console.log('\nThe firehose: bulk buying, runes, rites and the tree');

  var flood = E.createState(21);
  flood.stone = 1e9;
  flood.runes = 25;
  flood.lastSave = Date.now();
  var f = await boot(E.save(flood));
  var fdoc = f.doc;

  var tabCount = fdoc.querySelectorAll('#tabs button').length;
  ok(tabCount === 7, 'there are seven tabs (' + tabCount + ')');

  click(fdoc, '#tabs button[data-tab="runes"]');
  var runeRows = fdoc.querySelectorAll('#shop .item');
  ok(runeRows.length === C.runes.length, 'the rune track lists all ' + C.runes.length + ' runes');
  ok(!!fdoc.querySelector('#shop .bulk'), 'and the bulk control is there');

  click(fdoc, '#shop .bulk [data-bulk="10"]');
  ok(fdoc.querySelector('#shop .bulk [data-bulk="10"]').classList.contains('on'), 'bulk ten is selected');
  click(fdoc, '#shop .item');
  await wait(200);
  ok(/^\u00d7[1-9]/.test(fdoc.querySelector('#shop .item .count').textContent),
    'bulk ten buys several levels in one click (' + fdoc.querySelector('#shop .item .count').textContent + ')');

  click(fdoc, '#tabs button[data-tab="rites"]');
  var rites = fdoc.querySelectorAll('#shop .rite');
  ok(rites.length === C.achievements.length, 'the rites page lists all ' + C.achievements.length + ' of them');
  ok(fdoc.querySelectorAll('#shop .rite.locked').length > 0, 'and most are still unearned');

  click(fdoc, '#tabs button[data-tab="meta"]');
  var nodes = fdoc.querySelectorAll('#shop .node');
  ok(nodes.length === C.meta.length, 'the runestone tree lists every node');
  ok(text(fdoc, '#shop .item .name').indexOf('Runestones: 25') !== -1, 'and shows the runes in hand');

  // buy the cheapest affordable node and check the runes went down
  var bought = null;
  nodes.forEach(function (n) {
    if (!bought && !n.classList.contains('maxed') && n.classList.contains('afford')) bought = n;
  });
  ok(!!bought, 'at least one node is affordable with 25 runes');
  bought.dispatchEvent(new f.win.MouseEvent('click', { bubbles: true }));
  await wait(200);
  ok(parseFloat(text(fdoc, '#runes')) < 25, 'buying a node spends runestones (' + text(fdoc, '#runes') + ')');

  var autoNode = null;
  fdoc.querySelectorAll('#shop .node').forEach(function (n) {
    if (n.textContent.indexOf('by itself') !== -1) autoNode = n;
  });
  if (autoNode) {
    autoNode.dispatchEvent(new f.win.MouseEvent('click', { bubbles: true }));
    await wait(250);
    ok(text(fdoc, '#auto-state') === 'self-buying', 'the auto-buyer switches the quarry to self-buying');
  }
  // every card's effect line must read as words, never as "+40% undefined"
  var jargon = [];
  var tabs = ['apprentices', 'tools', 'runes'];
  for (var ti = 0; ti < tabs.length; ti++) {
    click(fdoc, '#tabs button[data-tab="' + tabs[ti] + '"]');
    await wait(120);
    var cards = fdoc.querySelectorAll('#shop .item');
    for (var ci = 0; ci < cards.length; ci++) {
      var words = cards[ci].textContent;
      if (words.indexOf('undefined') >= 0 || words.indexOf('NaN') >= 0) jargon.push(tabs[ti] + ' card ' + ci + ': ' + words.replace(/\s+/g, ' ').slice(0, 60));
    }
  }
  ok(jargon.length === 0, 'no card reads undefined or NaN on any rack', jargon.join(' | '));

  click(fdoc, '#tabs button[data-tab="tools"]');
  await wait(120);
  var toolCards = fdoc.querySelectorAll('#shop .item');
  ok(toolCards.length === RCE_CONTENT.tools.length, 'the tools rack shows all ' + RCE_CONTENT.tools.length + ' tools');

  ok(f.errors.length === 0, 'no uncaught errors in the firehose tabs', f.errors.join('; '));

  /* ---------------------------------------------------------------- */

  console.log('\nThe far shore');

  var done = E.createState(3);
  done.stone = 0;
  C.works.forEach(function (w) {
    done.works[w.id] = { eff: 1.05, grade: 'A', spend: w.cost, split: survey(w) };
    done.codex[w.id] = { grade: 'A', eff: 1.05, text: w.codex.A, age: 1, min: 1 };
  });
  done.lastSave = Date.now();
  var c = await boot(E.save(done));
  var cdoc = c.doc;

  ok(text(cdoc, '#scene-hint') === 'the far shore, reached', 'the drawing reaches the far wall');
  ok(cdoc.querySelector('#scene svg').innerHTML.indexOf('THE FAR SHORE') !== -1, 'and says so on the drawing');
  ok(!cdoc.querySelector('#cross').disabled, 'and the crossing is available');
  ok(text(cdoc, '#cross').indexOf('+12') !== -1, 'worth twelve runestones (' + text(cdoc, '#cross') + ')');

  click(cdoc, '#cross');
  ok(cdoc.querySelector('#modal').classList.contains('on'), 'it asks before it signs');
  click(cdoc, '#sheet-cross');
  await wait(150);
  ok(text(cdoc, '#age') === '2', 'age two begins');
  ok(text(cdoc, '#sheet').indexOf('keystone is signed') !== -1, 'with a report of the age that ended');
  ok(text(cdoc, '#sheet').indexOf('A \u00d7') !== -1, 'counting the grades');
  click(cdoc, '#sheet-ok');
  ok(parseFloat(text(cdoc, '#runes')) === 12, 'and twelve runestones on the wall');
  ok(text(cdoc, '#spans-count') === '0 / 10', 'the crossing has to be built again');
  ok(parseFloat(text(cdoc, '#mult')) > 1.9, 'but everything is already faster (' + text(cdoc, '#mult') + ')');
  ok(c.errors.length === 0, 'no uncaught errors on the crossing path', c.errors.join('; '));

  /* ---------------------------------------------------------------- */

  console.log('\nThe ledger sheet');

  click(cdoc, '#stats');
  ok(cdoc.querySelector('#modal').classList.contains('on'), 'the ledger opens');
  ok(text(cdoc, '#sheet').indexOf('strikes') !== -1, 'with the strikes');
  var box = cdoc.querySelector('#save-box');
  ok(!!box && box.value.indexOf('"stone"') !== -1, 'and the save, ready to copy');
  var doctored = JSON.parse(box.value);
  doctored.stone = 777;
  box.value = JSON.stringify(doctored);
  click(cdoc, '#sheet-import');
  await wait(200);
  ok(text(cdoc, '#stone') === '777', 'importing a save replaces the crossing (' + text(cdoc, '#stone') + ')');

  click(cdoc, '#help');
  ok(text(cdoc, '#sheet').indexOf('Strike the stone') !== -1, 'the help sheet explains the strike');
  ok(text(cdoc, '#sheet').indexOf('x2.5') !== -1, 'and the rhythm cap');

  console.log('\n' + (failures.length ? '\u2717 ' + failures.length + ' failed, ' : '\u2713 all ') + pass + ' checks held');
  if (failures.length) {
    failures.forEach(function (f) {
      console.log('  FAIL: ' + f);
    });
    process.exit(1);
  }
  process.exit(0);
})();
