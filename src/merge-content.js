/* Merge the upgrade packs into the one content object the engine reads.
 *
 * Load order in index.html: content.js, the content-more packs, achievements.js,
 * then this file, then the engine. Keeping the packs in their own files means a
 * writer can add fifty upgrades without touching a line of arithmetic.
 */
(function (global) {
  'use strict';

  var C = global.RCE_CONTENT;
  if (!C) return;

  var items = global.RCE_MORE_ITEMS || {};
  var more = global.RCE_MORE_META || {};

  C.apprentices = (C.apprentices || []).concat(items.apprentices || []);
  C.tools = (C.tools || []).concat(items.tools || []);
  C.runes = (items.runes || []).slice();
  // Two writers, two shapes: the pack writes check:{kind,value}, the rites
  // module reads kind/at. The seam is here, so neither side has to know.
  C.achievements = (more.achievements || []).map(function (a) {
    var check = a.check || {};
    return {
      id: a.id,
      name: a.name,
      text: a.text,
      icon: a.icon,
      kind: a.kind || check.kind,
      at: a.at !== undefined ? a.at : check.value,
      bonus: a.bonus,
    };
  });
  C.meta = (more.meta || []).slice();

  // packs are additive: the base game stays playable if a pack is missing
  C.packs = {
    apprentices: (items.apprentices || []).length,
    tools: (items.tools || []).length,
    runes: (items.runes || []).length,
    achievements: (more.achievements || []).length,
    meta: (more.meta || []).length,
  };

  // the racks are one progression, so they read in price order whatever order
  // the packs were authored in
  ['apprentices', 'tools', 'runes'].forEach(function (kind) {
    var list = C[kind];
    if (!list) return;
    list.sort(function (a, b) { return a.cost - b.cost; });
  });

  global.RCE_CONTENT = C;
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
})(typeof globalThis !== 'undefined' ? globalThis : this);
