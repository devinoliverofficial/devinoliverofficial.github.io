(function (root) {
  'use strict';
  var CATEGORIES = [
    { key: 'bus', label: 'Bus' },
    { key: 'crew', label: 'Crew' },
    { key: 'food', label: 'Food' },
    { key: 'gas', label: 'Gas' },
    { key: 'hotels', label: 'Hotels' },
    { key: 'flights', label: 'Flights' },
    { key: 'rideshare', label: 'Uber/Lyft' },
    { key: 'transport', label: 'Transportation' },
    { key: 'production', label: 'Production' },
    { key: 'studio', label: 'Studio' },
    { key: 'supplies', label: 'Supplies' },
    { key: 'card', label: 'Credit card' },
    { key: 'offdebt', label: 'Off Tour Debt' },
    { key: 'loan', label: 'Loan' },
    { key: 'interest', label: 'Interest charges' },
    { key: 'merch', label: 'Merch bill', note: 'Printing, plus any merch advance you have to pay back.' },
    { key: 'commission', label: 'Commission' },
    { key: 'merchTips', label: 'Merch tips', note: 'Tips from the merch table still to pay out: deposited with the merch, or cash not handed over yet.' },
    { key: 'misc', label: 'Misc' },
    { key: 'utilities', label: 'Monthly utilities' }
  ];
  var DERIVED = ['commission', 'merchTips', 'reimbursements'];
  function isDerived(key) { return DERIVED.indexOf(key) >= 0; }
  var TYPED_CATEGORIES = CATEGORIES.filter(function (c) { return !isDerived(c.key); });
  var COMMISSION_LINES = [
    { key: 'management', label: 'Management', basis: 'income' },
    { key: 'agent', label: 'Booking agent', basis: 'guarantee' },
    { key: 'lawyer', label: 'Lawyer', basis: 'income' }
  ];
  var INCOME_FIELDS = [
    { key: 'guarantee', label: 'Guarantee' },
    { key: 'backend', label: 'Back end' },
    { key: 'merch', label: 'Merch' },
    { key: 'vip', label: 'VIPs' },
    { key: 'buyouts', label: 'Buyouts' },
    { key: 'catering', label: 'Catering budget' },
    { key: 'misc', label: 'Misc' }
  ];
  var OTHER_INCOME_KINDS = [
    { key: 'merch', label: 'Merch' },
    { key: 'guarantee', label: 'Guarantee' },
    { key: 'royalties', label: 'Royalties' },
    { key: 'advance', label: 'Advance' },
    { key: 'other', label: 'Other' }
  ];
  var OTHER_NOTE_MAX = 60;
  function otherKindLabel(kind) {
    var hit = OTHER_INCOME_KINDS.filter(function (k) { return k.key === kind; })[0];
    return hit ? hit.label : 'Income';
  }
  function otherNote(v) {
    var t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    return Array.from(t).filter(function (ch) { return !/^[\uD800-\uDFFF]$/.test(ch); })
      .slice(0, OTHER_NOTE_MAX).join('').trim();
  }
  function otherEntryLabel(x) {
    var e = isObj(x) ? x : {};
    return (e.kind === 'other' ? otherNote(e.label) : '') || otherKindLabel(e.kind);
  }
  var BAND_ROLES = ['Vocals', 'Guitar', 'Bass', 'Drums', 'Keys', 'DJ', 'Programming'];
  var CREW_ROLES = ['Tour manager', 'FOH engineer', 'Merch manager', 'Driver', 'Backline tech',
    'Monitor engineer', 'Drum tech', 'Lighting director', 'Photographer / videographer', 'Playback tech',
    'Production manager', 'Stage manager',
    'Assistant TM / production coordinator', 'Truck driver', 'Head of security / personal security',
    'VIP coordinator', 'Wardrobe / stylist', 'Hair & makeup artist', 'Head rigger', 'Tour accountant',
    'Band', 'Touring Musician'];
  var ARTIST_CREW_ROLES = CREW_ROLES;
  function creditGroupName(g) {
    if (!g) return '';
    if (g.year) {
      var y = String(g.key || '').slice(5);
      return y && y !== '0' ? y + ' · other shows' : 'Undated shows';
    }
    return g.name || 'Untitled tour';
  }
  function pickedIds(p) {
    var shows = p && isObj(p.shows) ? p.shows : {};
    return Object.keys(shows).filter(function (id) { return shows[id]; });
  }
  function creditTally(groups, sel) {
    var out = { tours: 0, shows: 0 };
    (groups || []).forEach(function (g) {
      var n = 0;
      if (sel && sel.all) n = num(g.n);
      else {
        var p = sel && isObj(sel.picks) ? sel.picks[g.key] : null;
        if (!isObj(p)) return;
        n = p.mode === 'shows' ? pickedIds(p).length : num(g.n);
      }
      if (!(n > 0)) return;
      out.shows += n;
      if (!g.year) out.tours += 1;
    });
    return out;
  }
  function creditClaim(sel) {
    if (sel && sel.all) return { all: true };
    var picks = [];
    Object.keys(sel && isObj(sel.picks) ? sel.picks : {}).forEach(function (k) {
      var p = sel.picks[k];
      if (!isObj(p)) return;
      if (p.mode === 'shows') {
        var ids = pickedIds(p);
        if (ids.length) picks.push({ key: k, mode: 'shows', shows: ids });
      } else picks.push({ key: k, mode: 'all' });
    });
    return { picks: picks };
  }
  function creditSelection(claim) {
    var sel = { all: false, picks: {} };
    if (!isObj(claim)) return sel;
    if (claim.all === true) { sel.all = true; return sel; }
    (Array.isArray(claim.picks) ? claim.picks : []).forEach(function (p) {
      if (!isObj(p) || !p.key) return;
      var shows = {};
      if (p.mode === 'shows') (Array.isArray(p.shows) ? p.shows : []).forEach(function (id) { shows[String(id)] = true; });
      sel.picks[p.key] = { mode: p.mode === 'shows' ? 'shows' : 'all', shows: shows };
    });
    return sel;
  }
  var ONE_OFF_SHOW = 'One-off show';
  function isShowRow(t) {
    if (!isObj(t)) return false;
    if (t.kind === 'show') return true;
    return t.kind == null && num(t.shows) === 1 && !!t.first && String(t.name || '').trim() === showDocName(String(t.first));
  }
  function showRowWords(t) {
    var s = isObj(t) ? t : {}, first = parseDay(s.first) ? String(s.first) : '';
    var trim = function (v) { return String(v || '').trim(); };
    var name = trim(s.name), venue = trim(s.venue), city = trim(s.city);
    var given = name && name !== 'Show' && name !== showDocName(first) ? name : '';
    var title = given || venue || city || ONE_OFF_SHOW;
    var where = title === city ? '' : title === venue ? city : (city || venue);
    return { title: title, line: [title === ONE_OFF_SHOW ? '' : ONE_OFF_SHOW, first ? sumDay(first) : 'No date yet', where].filter(Boolean).join(' · ') };
  }
  function tourTimeline(own, past, today) {
    var mine = (own || []).filter(isObj), out = [];
    var low = function (v) { return String(v || '').trim().toLowerCase(); };
    mine.forEach(function (t) {
      var a = String(t.first || ''), b = String(t.last || t.first || '');
      if (isShowRow(t)) {
        var w = showRowWords(t);
        out.push({ own: true, show: true, tour: t, name: w.title, line: w.line, artist: t.artist || '', first: a, last: b,
          n: num(t.shows), now: false });
        return;
      }
      out.push({ own: true, tour: t, name: t.name || 'Untitled tour', artist: t.artist || '', first: a, last: b,
        n: num(t.shows), now: !!(a && today && today >= a && today <= b) });
    });
    var tours = mine.filter(function (t) { return !isShowRow(t); });
    (past || []).filter(isObj).forEach(function (p) {
      var a = String(p.first || ''), b = String(p.last || p.first || '');
      var dup = p.kind !== 'festival' && p.kind !== 'shows' && !!a && tours.some(function (t) {
        var ta = String(t.first || ''), tb = String(t.last || t.first || '');
        if (!ta) return false;
        if (p.artist && low(p.artist) !== low(t.artist)) return false;
        return a <= tb && b >= ta;
      });
      if (dup) return;
      out.push({ own: false, tour: p, name: p.name || 'Untitled tour', artist: p.artist || '', first: a, last: b,
        n: num(p.n), now: false });
    });
    return out.sort(function (x, y) {
      if (x.now !== y.now) return x.now ? -1 : 1;
      return String(y.last).localeCompare(String(x.last)) || String(x.name).localeCompare(String(y.name));
    });
  }
  function tourTally(list) {
    var out = { tours: 0, shows: 0 };
    (list || []).forEach(function (t) {
      if (isObj(t)) { if (isShowRow(t)) out.shows += 1; else out.tours += 1; }
    });
    return out;
  }
  var HISTORY_TIERS = [
    { key: 'diamond', label: 'Diamond', n: 1000 },
    { key: 'gold', label: 'Gold', n: 500 },
    { key: 'silver', label: 'Silver', n: 250 },
    { key: 'bronze', label: 'Bronze', n: 50 },
    { key: 'green', label: 'Green', n: 0 }
  ];
  var LEGACY_BAR = { key: 'legacy', label: 'Legacy', shows: 1500, tours: 50, countries: 30, cities: 250 };
  function historyTier(sum) {
    var s = isObj(sum) ? sum : {};
    if (num(s.shows) >= LEGACY_BAR.shows && num(s.tours) >= LEGACY_BAR.tours &&
        num(s.countries) >= LEGACY_BAR.countries && num(s.cities) >= LEGACY_BAR.cities) {
      return LEGACY_BAR;
    }
    for (var i = 0; i < HISTORY_TIERS.length; i++) {
      if (num(s.shows) >= HISTORY_TIERS[i].n) return HISTORY_TIERS[i];
    }
    return null;
  }
  var CREW_TITLES = CREW_ROLES;
  var DEBT_CHIPS = ['Credit card', 'Loan', 'Gear payment'];
  var DAILY_CHIPS = ['Food', 'Parking', 'Tolls', 'Repairs', 'Laundry', 'Gear'];
  var DAY_BY_DAY = 'dayByDay';
  var CHARGE_CATEGORIES = CATEGORIES.concat([{ key: DAY_BY_DAY, label: 'Day by day' }]);
  function extraCatNames(tour) {
    var src = tour && isObj(tour.extraCats) ? tour.extraCats : {}, out = {};
    Object.keys(src).forEach(function (k) {
      var label = k.indexOf('x-') === 0 ? String(src[k] || '').trim().slice(0, 30) : '';
      if (label) out[k] = label;
    });
    return out;
  }
  function unnamedExtraCats(tour) {
    if (!isObj(tour)) return [];
    var names = extraCatNames(tour), seen = {}, out = [];
    var note = function (k) {
      if (typeof k !== 'string' || k.indexOf('x-') !== 0 || seen[k]) return;
      seen[k] = true;
      if (!names[k]) out.push(k);
    };
    [tour.charges, tour.cashLog].forEach(function (map) {
      if (!isObj(map)) return;
      Object.keys(map).forEach(function (id) { if (isObj(map[id])) note(map[id].category); });
    });
    var exp = isObj(tour.expenses) ? tour.expenses : {};
    Object.keys(exp).forEach(function (k) {
      if (isObj(exp[k]) && (num(exp[k].projected) > 0 || num(exp[k].paid) > 0)) note(k);
    });
    pnlOwedRows(tour).forEach(function (x) { note(x.category); });
    return out;
  }
  function extraCatLabel(key) {
    var s = String(key == null ? '' : key).replace(/^x-/, '').replace(/[^a-z0-9]+/gi, ' ').trim().slice(0, 30);
    if (!s) return 'Added category';
    var plain = function (v) { return String(v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
    var builtIn = CHARGE_CATEGORIES.map(function (c) { return c.label; }).concat(['Members', 'Members & Crew', 'Reimbursements'])
      .some(function (l) { return plain(l) === s.toLowerCase(); });
    return s.charAt(0).toUpperCase() + s.slice(1) + (builtIn ? ' (added)' : '');
  }
  function extraCategories(tour) {
    var names = extraCatNames(tour);
    unnamedExtraCats(tour).forEach(function (k) { names[k] = extraCatLabel(k); });
    return Object.keys(names)
      .sort(function (a, b) { return names[a].localeCompare(names[b]); })
      .map(function (k) { return { key: k, label: names[k] }; });
  }
  function withMemberLabel(tour, list) {
    if (!crewTwoLines(tour)) return list;
    return list.map(function (c) { return c.key === 'crew' ? { key: 'crew', label: 'Members & Crew' } : c; });
  }
  function typedCategoriesFor(tour) { return catsOffKept(tour, pnlCatsOf(tour, studioCategories(tour, withMemberLabel(tour, TYPED_CATEGORIES)).concat(extraCategories(tour)))); }
  function chargeCategoriesFor(tour) { return pnlCatsOf(tour, studioCategories(tour, withMemberLabel(tour, CHARGE_CATEGORIES)).concat(extraCategories(tour))); }
  function slugCategory(label) {
    var s = String(label == null ? '' : label).toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
    return s ? 'x-' + s : '';
  }
  var CAT_AZ = typeof Intl !== 'undefined' && Intl.Collator ? new Intl.Collator('en') : null;
  function catAZKey(c, name) {
    var shown = typeof name === 'function' ? name(c) : isObj(c) ? c.label : c;
    var s = isObj(c) && c.key === 'crew' ? 'crew' : String(shown == null ? '' : shown).toLowerCase();
    return s.replace(/^[^\p{L}\p{N}]+/u, '') || s;
  }
  function catsAZ(list, name) {
    var cmp = CAT_AZ ? CAT_AZ.compare : function (a, b) { return a < b ? -1 : a > b ? 1 : 0; };
    return (Array.isArray(list) ? list : []).map(function (c, i) { return { c: c, k: catAZKey(c, name), i: i }; })
      .sort(function (a, b) { return cmp(a.k, b.k) || a.i - b.i; })
      .map(function (x) { return x.c; });
  }
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    if (v == null) return 0;
    var n = parseFloat(String(v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function optNum(v) {
    if (v == null || v === '') return null;
    var n = num(v);
    return isFinite(n) ? n : null;
  }
  var round = function (n) { return Math.round(n); };
  var NF = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var NF2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function money(n, sign) {
    var c = Math.round(num(n) * 100), a = Math.abs(c);
    var s = '$' + (a % 100 ? NF2.format(a / 100) : NF.format(a / 100));
    if (c < 0) return '-' + s;
    return sign && c > 0 ? '+' + s : s;
  }
  function moneyCents(n) {
    var c = Math.round(num(n) * 100);
    return (c < 0 ? '-' : '') + '$' + NF2.format(Math.abs(c) / 100);
  }
  var ROLLOVER_HOURS = 5;
  function pad(n) { return String(n).length < 2 ? '0' + n : String(n); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return ymd(d) === s ? d : null;
  }
  function tourToday(now, tz) {
    var at = now == null ? Date.now() : now;
    if (tz) {
      try {
        var p = {};
        new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
          .formatToParts(new Date(at - ROLLOVER_HOURS * 3600e3)).forEach(function (x) { p[x.type] = x.value; });
        return p.year + '-' + p.month + '-' + p.day;
      } catch (e) {   }
    }
    var d = new Date(at);
    return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() - ROLLOVER_HOURS, d.getMinutes()));
  }
  function addDays(s, n) {
    var d = parseDay(s) || new Date();
    d.setDate(d.getDate() + n);
    return ymd(d);
  }
  function daysBetween(a, b) {
    var da = parseDay(a), db = parseDay(b);
    if (!da || !db) return 0;
    return Math.round((db - da) / 86400e3);
  }
  var STATE_TZ = {
    AL: 'America/Chicago', AK: 'America/Anchorage', AZ: 'America/Phoenix', AR: 'America/Chicago',
    CA: 'America/Los_Angeles', CO: 'America/Denver', CT: 'America/New_York', DE: 'America/New_York',
    DC: 'America/New_York', FL: 'America/New_York', GA: 'America/New_York', HI: 'Pacific/Honolulu',
    ID: 'America/Boise', IL: 'America/Chicago', IN: 'America/Indiana/Indianapolis', IA: 'America/Chicago',
    KS: 'America/Chicago', KY: 'America/New_York', LA: 'America/Chicago', ME: 'America/New_York',
    MD: 'America/New_York', MA: 'America/New_York', MI: 'America/Detroit', MN: 'America/Chicago',
    MS: 'America/Chicago', MO: 'America/Chicago', MT: 'America/Denver', NE: 'America/Chicago',
    NV: 'America/Los_Angeles', NH: 'America/New_York', NJ: 'America/New_York', NM: 'America/Denver',
    NY: 'America/New_York', NC: 'America/New_York', ND: 'America/Chicago', OH: 'America/New_York',
    OK: 'America/Chicago', OR: 'America/Los_Angeles', PA: 'America/New_York', RI: 'America/New_York',
    SC: 'America/New_York', SD: 'America/Chicago', TN: 'America/Chicago', TX: 'America/Chicago',
    UT: 'America/Denver', VT: 'America/New_York', VA: 'America/New_York', WA: 'America/Los_Angeles',
    WV: 'America/New_York', WI: 'America/Chicago', WY: 'America/Denver', PR: 'America/Puerto_Rico',
    ON: 'America/Toronto', QC: 'America/Toronto', BC: 'America/Vancouver', AB: 'America/Edmonton',
    MB: 'America/Winnipeg', SK: 'America/Regina', NS: 'America/Halifax', NB: 'America/Moncton',
    NL: 'America/St_Johns', PE: 'America/Halifax', YT: 'America/Whitehorse'
  };
  var CITY_TZ = {
    'el paso': 'America/Denver', 'pensacola': 'America/Chicago', 'panama city': 'America/Chicago',
    'knoxville': 'America/New_York', 'chattanooga': 'America/New_York', 'johnson city': 'America/New_York',
    'bowling green': 'America/Chicago', 'paducah': 'America/Chicago', 'owensboro': 'America/Chicago',
    'evansville': 'America/Chicago', 'gary': 'America/Chicago', 'rapid city': 'America/Denver',
    'scottsbluff': 'America/Denver', "coeur d'alene": 'America/Los_Angeles', 'spokane': 'America/Los_Angeles',
    'ontario': 'America/Boise', 'fargo': 'America/Chicago', 'bismarck': 'America/Chicago',
    'sioux falls': 'America/Chicago', 'ironwood': 'America/Chicago'
  };
  var COUNTRY_TZ = {
    'UK': 'Europe/London', 'ENGLAND': 'Europe/London', 'SCOTLAND': 'Europe/London', 'WALES': 'Europe/London',
    'IRELAND': 'Europe/Dublin', 'GERMANY': 'Europe/Berlin', 'FRANCE': 'Europe/Paris', 'SPAIN': 'Europe/Madrid',
    'ITALY': 'Europe/Rome', 'NETHERLANDS': 'Europe/Amsterdam', 'BELGIUM': 'Europe/Brussels',
    'SWEDEN': 'Europe/Stockholm', 'NORWAY': 'Europe/Oslo', 'DENMARK': 'Europe/Copenhagen',
    'FINLAND': 'Europe/Helsinki', 'POLAND': 'Europe/Warsaw', 'AUSTRIA': 'Europe/Vienna',
    'SWITZERLAND': 'Europe/Zurich', 'PORTUGAL': 'Europe/Lisbon', 'CZECHIA': 'Europe/Prague',
    'CZECH REPUBLIC': 'Europe/Prague', 'JAPAN': 'Asia/Tokyo', 'AUSTRALIA': 'Australia/Sydney',
    'NEW ZEALAND': 'Pacific/Auckland', 'MEXICO': 'America/Mexico_City', 'BRAZIL': 'America/Sao_Paulo',
    'GB': 'Europe/London', 'IE': 'Europe/Dublin', 'DE': 'Europe/Berlin', 'FR': 'Europe/Paris', 'ES': 'Europe/Madrid',
    'IT': 'Europe/Rome', 'NL': 'Europe/Amsterdam', 'BE': 'Europe/Brussels', 'SE': 'Europe/Stockholm', 'NO': 'Europe/Oslo',
    'DK': 'Europe/Copenhagen', 'FI': 'Europe/Helsinki', 'PL': 'Europe/Warsaw', 'AT': 'Europe/Vienna', 'CH': 'Europe/Zurich',
    'PT': 'Europe/Lisbon', 'CZ': 'Europe/Prague', 'AU': 'Australia/Sydney', 'NZ': 'Pacific/Auckland'
  };
  var AU_CITY_TZ = {
    'sydney': ['Australia/Sydney', 'NSW'], 'newcastle': ['Australia/Sydney', 'NSW'], 'wollongong': ['Australia/Sydney', 'NSW'],
    'canberra': ['Australia/Sydney', 'ACT'], 'melbourne': ['Australia/Melbourne', 'VIC'], 'geelong': ['Australia/Melbourne', 'VIC'],
    'hobart': ['Australia/Hobart', 'TAS'], 'brisbane': ['Australia/Brisbane', 'QLD'], 'gold coast': ['Australia/Brisbane', 'QLD'],
    'sunshine coast': ['Australia/Brisbane', 'QLD'], 'cairns': ['Australia/Brisbane', 'QLD'], 'townsville': ['Australia/Brisbane', 'QLD'],
    'adelaide': ['Australia/Adelaide', 'SA'], 'perth': ['Australia/Perth', 'WA'], 'fremantle': ['Australia/Perth', 'WA'],
    'darwin': ['Australia/Darwin', 'NT']
  };
  function tzForCity(city, posted) {
    var parts = String(city == null ? '' : city).split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    var town = (parts[0] || '').toLowerCase();
    var tail = (parts[parts.length - 1] || '').toUpperCase().replace(/\./g, '');
    var abroad = !!(STATE_TZ[tail] && COUNTRY_TZ[tail]) &&
      String(posted == null ? '' : posted).split('/')[0] === COUNTRY_TZ[tail].split('/')[0];
    var aussie = tail === 'AU' || tail === 'AUSTRALIA';
    var au = AU_CITY_TZ[town];
    if (au && (aussie || tail === au[1])) return au[0];
    if (parts.length > 1 && CITY_TZ[town]) return CITY_TZ[town];
    if (parts.length > 1 && STATE_TZ[tail] && !abroad) return STATE_TZ[tail];
    if (aussie && /^Australia\//.test(String(posted == null ? '' : posted))) return String(posted);
    if (COUNTRY_TZ[tail] && (!STATE_TZ[tail] || abroad)) return COUNTRY_TZ[tail];
    return '';
  }
  function zonedTime(day, hour, minute, tz) {
    var d = parseDay(day);
    if (!d || !tz) return null;
    try {
      var fmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
      var offset = function (ms) {
        var p = {};
        fmt.formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
        return Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute) - ms;
      };
      var wall = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), hour || 0, minute || 0);
      var first = wall - offset(wall);
      return wall - offset(first);
    } catch (e) { return null; }
  }
  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function rows(map) {
    if (!isObj(map)) return [];
    return Object.keys(map).reduce(function (out, id) {
      if (isObj(map[id])) out.push(Object.assign({ id: id }, map[id]));
      return out;
    }, []);
  }
  function byDate(a, b) {
    return String(a.date || '').localeCompare(String(b.date || '')) ||
      (a.createdAt || 0) - (b.createdAt || 0);
  }
  function byDateUndatedLast(a, b) {
    var x = parseDay(a.date) ? 0 : 1, y = parseDay(b.date) ? 0 : 1;
    return x - y || byDate(a, b);
  }
  function showsNear(tour, date, days) {
    if (!parseDay(date)) return [];
    var n = Math.max(0, Math.floor(num(days)));
    return rows(tour && tour.shows).filter(function (s) {
      return parseDay(s.date) && Math.abs(daysBetween(s.date, date)) <= n;
    }).sort(byDate);
  }
  function yearSlice(tour, year) {
    var y = String(year), t = isObj(tour) ? tour : {};
    var dated = function (o) {
      var out = {};
      Object.keys(isObj(o) ? o : {}).forEach(function (k) {
        if (isObj(o[k]) && String(o[k].date || '').slice(0, 4) === y) out[k] = o[k];
      });
      return out;
    };
    var began = bookYears(t)[0] || '';
    var out = {};
    Object.keys(t).forEach(function (k) { out[k] = t[k]; });
    var exp = normExpenses(t.expenses), expenses = {};
    Object.keys(exp).forEach(function (k) { expenses[k] = { projected: null, paid: began === y ? num(exp[k].paid) : 0 }; });
    out.expenses = expenses;
    out.charges = dated(t.charges);
    out.otherIncome = dated(t.otherIncome);
    out.extras = dated(t.extras);
    out.cashLog = dated(t.cashLog);
    out.debts = {};
    out.shows = {};
    out.crew = {};
    delete out.cardAway; delete out.feedCards; delete out.merchToSort;
    return out;
  }
  function bookYears(tour) {
    var t = isObj(tour) ? tour : {}, seen = {};
    var began = String(t.offFrom || '').slice(0, 4);
    if (!/^\d{4}$/.test(began)) began = t.createdAt ? String(new Date(t.createdAt).getFullYear()) : '';
    if (/^\d{4}$/.test(began)) seen[began] = true;
    [t.charges, t.otherIncome, t.extras, t.cashLog].forEach(function (o) {
      rows(o).forEach(function (x) { var d = String(x && x.date || '').slice(0, 4); if (/^\d{4}$/.test(d)) seen[d] = true; });
    });
    var list = Object.keys(seen).sort();
    if (/^\d{4}$/.test(began)) list = [began].concat(list.filter(function (x) { return x !== began; }));
    return list;
  }
  function emptyExpenses() {
    var o = {};
    TYPED_CATEGORIES.forEach(function (c) { o[c.key] = { projected: null, paid: 0 }; });
    return o;
  }
  function emptyCommission() {
    var o = {};
    COMMISSION_LINES.forEach(function (c) {
      o[c.key] = { mode: 'flat', value: 0, base: defaultCommissionBase(c) };
    });
    return o;
  }
  function defaultCommissionBase(line) {
    var b = {};
    INCOME_FIELDS.forEach(function (f) {
      b[f.key] = line.basis === 'guarantee' ? f.key === 'guarantee' : true;
    });
    return b;
  }
  function emptyIncome() {
    var o = {};
    INCOME_FIELDS.forEach(function (f) { o[f.key] = 0; });
    return o;
  }
  function normExpenses(e) {
    var out = emptyExpenses();
    var src = isObj(e) ? e : {};
    Object.keys(out).forEach(function (k) {
      var r = isObj(src[k]) ? src[k] : {};
      out[k] = { projected: optNum(r.projected), paid: num(r.paid) };
    });
    Object.keys(src).forEach(function (k) {
      if (out[k] || k.indexOf('x-') !== 0) return;
      var r = isObj(src[k]) ? src[k] : {};
      out[k] = { projected: optNum(r.projected), paid: num(r.paid) };
    });
    return out;
  }
  function normCommission(c) {
    var out = emptyCommission();
    var src = isObj(c) ? c : {};
    var rule = function (line, r) {
      var base = defaultCommissionBase(line);
      if (isObj(r.base)) INCOME_FIELDS.forEach(function (f) { base[f.key] = !!r.base[f.key]; });
      return { mode: r.mode === 'pct' ? 'pct' : 'flat', value: num(r.value), base: base };
    };
    COMMISSION_LINES.forEach(function (line) {
      out[line.key] = rule(line, isObj(src[line.key]) ? src[line.key] : {});
    });
    Object.keys(src).forEach(function (k) {
      if (k.indexOf('x-') !== 0 || !isObj(src[k])) return;
      var r = src[k];
      var label = String(r.label == null ? '' : r.label).trim().slice(0, 40);
      if (!label) return;
      var x = rule({ basis: 'income' }, r);
      x.label = label;
      x.at = num(r.at);
      out[k] = x;
    });
    return out;
  }
  function commissionLines(c) {
    var n = normCommission(c);
    var extra = Object.keys(n).filter(function (k) { return k.indexOf('x-') === 0; })
      .sort(function (a, b) { return n[a].at - n[b].at || (a < b ? -1 : 1); })
      .map(function (k) { return { key: k, label: n[k].label, basis: 'income', custom: true }; });
    return COMMISSION_LINES.concat(extra);
  }
  function buyoutIncome(show) {
    var total = num(show && isObj(show.income) ? show.income.buyouts : 0);
    if (!(total > 0)) return 0;
    var sp = buyoutSplitOf(show);
    if (sp) return sp.income;
    var tr = show && isObj(show.buyoutTrack) ? show.buyoutTrack : null;
    if (!tr) return 0;
    var paid = isObj(tr.paid) ? tr.paid : {};
    var artists = Object.keys(paid).filter(function (k) { return isObj(paid[k]) && paid[k].artist; }).length;
    return Math.min(total, round(num(tr.perHead) * artists * 100) / 100);
  }
  var BUYOUT_FROM = '2026-10-16';
  function buyoutShows(t) {
    return rows(t && t.shows).filter(function (sh) {
      return !!parseDay(sh.date) && sh.date >= BUYOUT_FROM && num(isObj(sh.income) ? sh.income.buyouts : 0) > 0;
    }).sort(byDate);
  }
  function buyoutDays(t, today) {
    var to = parseDay(today) ? today : tourToday();
    return rows(t && t.shows).filter(function (sh) {
      return !!parseDay(sh.date) && sh.date >= BUYOUT_FROM && sh.date <= to && !noBuyoutsNight(sh);
    }).sort(byDate);
  }
  function noBuyoutsNight(show) {
    return !!show && show.buyoutsNone === true && !(num(isObj(show.income) ? show.income.buyouts : 0) > 0);
  }
  function buyoutDocGot(show, crew, people) {
    var paid = show && isObj(show.buyoutTrack) && isObj(show.buyoutTrack.paid) ? show.buyoutTrack.paid : {};
    var low = function (v) { return String(v == null ? '' : v).trim().toLowerCase(); };
    var list = (Array.isArray(people) ? people : []).filter(function (p) { return p && p.userId; });
    var one = function (test) {
      var ids = {};
      list.forEach(function (p) { if (test(p)) ids[p.userId] = true; });
      var k = Object.keys(ids);
      return k.length === 1 ? k[0] : k.length ? false : null;
    };
    var byEmail = function (e) {
      e = low(e);
      return e ? one(function (p) { return low(p.email) === e || low(p.invitedEmail) === e; }) : null;
    };
    var byName = function (n) {
      n = low(n);
      return n ? one(function (p) { return low(p.name) === n; }) : null;
    };
    var map = isObj(crew) ? crew : {};
    var out = {};
    Object.keys(paid).forEach(function (k) {
      if (!isObj(paid[k])) return;
      var u = null;
      if (k.indexOf('e:') === 0) u = byEmail(k.slice(2));
      else if (k.indexOf('n:') === 0) u = byName(k.slice(2));
      else if (isObj(map[k])) {
        u = byEmail(map[k].email);
        if (u === null) u = byName(map[k].name);
      }
      if (u) out[u] = true;
    });
    return out;
  }
  function buyoutBumpLine(names) {
    var full = [];
    (Array.isArray(names) ? names : []).forEach(function (n) {
      n = String(n == null ? '' : n).trim().replace(/\s+/g, ' ');
      if (n && full.indexOf(n) < 0) full.push(n);
    });
    if (!full.length) return '';
    var first = function (n) { return n.split(' ')[0]; };
    var said = full.map(function (n) {
      var f = first(n).toLowerCase();
      var shared = full.some(function (m) { return m !== n && first(m).toLowerCase() === f; });
      return shared ? n : first(n);
    });
    var who = said.length === 1 ? said[0]
      : said.slice(0, -1).join(', ') + ' & ' + said[said.length - 1];
    return 'Give ' + who + ' their buyout';
  }
  var SUPPLY_SEEN_MAX = 1000;
  function supplyFresh(rows, seen, me) {
    var known = {};
    (Array.isArray(seen) ? seen : []).forEach(function (k) { known[String(k)] = true; });
    return (Array.isArray(rows) ? rows : []).filter(function (r) {
      return isObj(r) && r.id != null && !known[String(r.id)] && r.addedBy !== me && !r.doneAt &&
        String(r.body == null ? '' : r.body).trim() !== '';
    }).sort(function (a, b) {
      return String(a.at || '').localeCompare(String(b.at || '')) || (Number(a.id) - Number(b.id) || 0);
    });
  }
  function supplySeen(rows, seen) {
    var out = (Array.isArray(seen) ? seen : []).map(String), has = {}, live = {};
    out.forEach(function (k) { has[k] = true; });
    (Array.isArray(rows) ? rows : []).forEach(function (r) {
      if (!isObj(r) || r.id == null) return;
      var k = String(r.id);
      live[k] = true;
      if (!has[k]) { has[k] = true; out.push(k); }
    });
    var extra = out.length - SUPPLY_SEEN_MAX;
    return extra > 0 ? out.filter(function (k) {
      if (live[k] || extra <= 0) return true;
      extra -= 1;
      return false;
    }) : out;
  }
  function supplySplash(lines, nameOf) {
    var list = (Array.isArray(lines) ? lines : []).filter(function (r) {
      return isObj(r) && String(r.body == null ? '' : r.body).trim() !== '';
    });
    if (!list.length) return null;
    var item = function (r) {
      var w = String(r.body).replace(/\s+/g, ' ').trim();
      return (w.length > 60 ? w.slice(0, 59).replace(/\s+$/, '') + '\u2026' : w).toUpperCase();
    };
    var join = function (names, show, noun) {
      if (names.length <= 3) {
        return names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' & ' + names[names.length - 1];
      }
      var more = names.length - show;
      return names.slice(0, show).join(', ') + ' & ' + more + ' ' + (noun === 'others' && more === 1 ? 'other' : noun);
    };
    var items = list.map(item);
    var said = join(items, 3, 'MORE');
    var who = [];
    list.forEach(function (r) {
      var n = String(typeof nameOf === 'function' ? nameOf(r.addedBy) || '' : '').trim().replace(/\s+/g, ' ') || 'Someone';
      if (who.indexOf(n) < 0) who.push(n);
    });
    return { big: [said, list.length === 1 ? 'WAS ADDED TO SUPPLIES' : 'WERE ADDED TO SUPPLIES'],
      who: 'by ' + join(who, 2, 'others') };
  }
  function tourManagerTitle(title) {
    return String(title || '').split(',').some(function (r) { return r.trim().toLowerCase() === 'tour manager'; });
  }
  function buyoutTrackers(list) {
    var leads = (Array.isArray(list) ? list : []).filter(function (m) {
      return !!(m && m.userId && (m.owner || (m.role === 'editor' && m.manager)));
    });
    var titled = leads.filter(function (m) {
      return [m.tourRole, isObj(m.base) ? m.base.tourRole : null].concat(Array.isArray(m.titles) ? m.titles : [])
        .some(tourManagerTitle);
    });
    var seen = {};
    var ids = (titled.length ? titled : leads).map(function (m) { return m.userId; })
      .filter(function (u) { if (seen[u]) return false; seen[u] = true; return true; });
    return { titled: titled.length > 0, ids: ids };
  }
  function buyoutOwedTo(shows, got, userId) {
    var g = isObj(got) ? got : {};
    return (shows || []).filter(function (sh) { return !g[sh.id + '|' + userId]; });
  }
  function muteLow(v) { return String(v == null ? '' : v).trim().toLowerCase(); }
  function muteEntriesFor(t, uid, mails) {
    var m = t && isObj(t.muted) ? t.muted : {};
    var ms = (Array.isArray(mails) ? mails : [mails]).map(muteLow).filter(Boolean);
    return Object.keys(m).filter(function (k) {
      var e = m[k];
      if (!isObj(e)) return false;
      return (!!uid && e.uid === uid) || (!!muteLow(e.email) && ms.indexOf(muteLow(e.email)) >= 0);
    }).map(function (k) { return { key: k, e: m[k] }; });
  }
  function muteSpansIn(e) {
    var out = [];
    (isObj(e) && Array.isArray(e.spans) ? e.spans : []).forEach(function (s) {
      if (!isObj(s) || !parseDay(s.from)) return;
      var to = parseDay(s.to) ? s.to : '';
      if (to && to <= s.from) return;
      out.push({ from: s.from, to: to });
    });
    return out;
  }
  function mutedSpansOf(t, uid, mails) {
    var out = [];
    muteEntriesFor(t, uid, mails).forEach(function (h) { out = out.concat(muteSpansIn(h.e)); });
    return out.sort(function (a, b) { return a.from < b.from ? -1 : a.from > b.from ? 1 : 0; });
  }
  function mutedOn(spans, day) {
    return !!parseDay(day) && (spans || []).some(function (s) { return s.from <= day && (!s.to || day < s.to); });
  }
  function muteHeld(spans) {
    return (spans || []).some(function (s) { return !s.to; });
  }
  function muteTap(t, who, on, day, at) {
    if (!parseDay(day)) return null;
    var uid = who && who.uid ? who.uid : null;
    var mails = (who && Array.isArray(who.mails) ? who.mails : []).map(muteLow).filter(Boolean);
    var hits = muteEntriesFor(t, uid, mails);
    var copy = function (h) {
      return (Array.isArray(h.e.spans) ? h.e.spans : []).filter(isObj).map(function (s) { return Object.assign({}, s); });
    };
    var open = function (s) { return !!parseDay(s.from) && !parseDay(s.to); };
    var out = {};
    if (on) {
      if (hits.some(function (h) { return copy(h).some(open); })) return null;
      var h0 = hits[0] || null;
      var key = h0 ? h0.key : uid ? 'u:' + uid : mails[0] ? 'e:' + mails[0] : '';
      if (!key) return null;
      var spans = h0 ? copy(h0) : [];
      var back = spans.filter(function (s) { return parseDay(s.from) && parseDay(s.to) && s.from <= day && s.to >= day; })[0];
      if (back) { delete back.to; delete back.off; }
      else spans.push({ from: day, at: num(at) || null });
      var was = h0 ? h0.e : {};
      out[key] = { uid: uid || was.uid || null, email: mails[0] || muteLow(was.email) || null,
        name: String((who && who.name) || was.name || '').trim() || null, spans: spans };
      return out;
    }
    hits.forEach(function (h) {
      var changed = false;
      var spans = copy(h).filter(function (s) {
        if (!open(s)) return true;
        changed = true;
        if (s.from >= day) return false;
        s.to = day; s.off = num(at) || null;
        return true;
      });
      if (changed) out[h.key] = Object.assign({}, h.e, { spans: spans });
    });
    return Object.keys(out).length ? out : null;
  }
  function buyoutR2(n) { return Math.round(num(n) * 100) / 100; }
  function buyoutLow(v) { return String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, ' '); }
  function buyoutSince(v) {
    var ms = typeof v === 'number' ? v : typeof v === 'string' && /\D/.test(v) ? Date.parse(v) : num(v);
    return isFinite(ms) && ms > 1e11 ? tourToday(ms) : '';
  }
  function buyoutSettingsOf(t) {
    var s = t && isObj(t.buyoutSettings) ? t.buyoutSettings : {};
    var amt = buyoutR2(s.crewAmount);
    return { at: num(s.at) || null, crewAmount: amt > 0 ? amt : null, people: isObj(s.people) ? s.people : {} };
  }
  function buyoutRoster(t, seats) {
    var sett = buyoutSettingsOf(t);
    var out = [];
    rows(t && t.crew).forEach(function (e) {
      if (isHelper(e)) return;
      var name = String(e.name || '').trim().replace(/\s+/g, ' ');
      if (!name) return;
      out.push({ key: e.id, name: name, title: String(e.title || '').trim(), email: buyoutLow(e.email), uid: null,
        member: isMember(e), entry: true, owner: false, since: buyoutSince(e.createdAt), mails: [buyoutLow(e.email)] });
    });
    (Array.isArray(seats) ? seats : []).forEach(function (s) {
      if (!s) return;
      var twice = s.userId ? out.filter(function (p) { return p.uid === s.userId; })[0] : null;
      if (twice) { if (s.owner) { twice.owner = true; twice.since = ''; } return; }
      var mails = [buyoutLow(s.email), buyoutLow(s.invitedEmail)].filter(Boolean);
      var nm = buyoutLow(s.name);
      var free = out.filter(function (p) { return !p.seated; });
      var hit = free.filter(function (p) { return p.email && mails.indexOf(p.email) >= 0; })[0];
      if (!hit && nm) {
        var by = free.filter(function (p) { return buyoutLow(p.name) === nm; });
        if (by.length === 1) hit = by[0];
      }
      var since = buyoutSince(s.addedAt);
      if (!hit) {
        var key = mails[0] ? 'e:' + mails[0] : nm ? 'n:' + nm : s.userId ? 'u:' + s.userId : '';
        if (!key) return;
        hit = { key: key, name: String(s.name || '').trim() || mails[0] || 'Someone', title: String(s.tourRole || '').trim(),
          email: mails[0] || '', uid: null, member: isMember({ title: s.tourRole }), entry: false, owner: false, since: since, mails: [] };
        out.push(hit);
      } else if (s.addedSure && since) hit.since = since;
      else if (since && (!hit.since || since < hit.since)) hit.since = since;
      hit.seated = true;
      hit.mails = hit.mails.concat(mails);
      if (s.userId) hit.uid = s.userId;
      if (!hit.email && mails[0]) hit.email = mails[0];
      if (s.owner) { hit.owner = true; hit.since = ''; }
    });
    var ppl = sett.people, used = {};
    var keys = Object.keys(ppl).filter(function (k) { return isObj(ppl[k]); });
    out.forEach(function (p) { if (isObj(ppl[p.key])) { p.set = ppl[p.key]; used[p.key] = true; } });
    out.forEach(function (p) {
      if (p.set) return;
      var left = keys.filter(function (k) { return !used[k]; });
      var k = (p.uid && left.filter(function (x) { return ppl[x].uid === p.uid; })[0]) ||
        (p.email && left.filter(function (x) { return buyoutLow(ppl[x].email) === p.email; })[0]) || null;
      if (!k) {
        var named = left.filter(function (x) { return buyoutLow(ppl[x].name) === buyoutLow(p.name); });
        if (named.length === 1) k = named[0];
      }
      if (k) { p.set = ppl[k]; used[k] = true; }
    });
    out.forEach(function (p) { p.setKey = p.set ? Object.keys(ppl).filter(function (k) { return ppl[k] === p.set; })[0] || null : null; });
    out.forEach(function (p) {
      var x = p.set || {};
      if (!p.entry && (x.member === true || x.member === false)) p.member = x.member;
      p.on = x.off !== true;
      var own = buyoutR2(x.amount);
      p.amount = own > 0 ? own : null;
      p.fixed = !p.member && p.on ? (p.amount != null ? p.amount : sett.crewAmount) : null;
      p.muted = mutedSpansOf(t, p.uid, p.mails);
      delete p.set; delete p.seated; delete p.entry; delete p.mails;
    });
    return out.sort(function (a, b) {
      return (b.member ? 1 : 0) - (a.member ? 1 : 0) || a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    });
  }
  function buyoutSplitNew(t, show, seats, at) {
    var day = show && parseDay(show.date) ? show.date : '';
    var people = {};
    buyoutRoster(t, seats).forEach(function (p) {
      if (!p.on || (day && p.since && p.since > day) || (day && mutedOn(p.muted, day))) return;
      var x = { name: p.name, member: !!p.member };
      if (p.fixed != null) x.amount = p.fixed;
      if (p.uid) x.uid = p.uid;
      if (p.email) x.email = p.email;
      people[p.key] = x;
    });
    return { at: num(at) || null, people: people };
  }
  function buyoutSplitOf(show) {
    var sp = show && isObj(show.buyoutSplit) && isObj(show.buyoutSplit.people) ? show.buyoutSplit.people : null;
    if (!sp) return null;
    var total = Math.max(0, buyoutR2(isObj(show.income) ? show.income.buyouts : 0));
    var list = Object.keys(sp).filter(function (k) { return isObj(sp[k]); }).map(function (k) {
      var x = sp[k], amt = buyoutR2(x.amount);
      return { key: k, name: String(x.name || '').trim(), member: x.member === true, uid: x.uid || null,
        email: buyoutLow(x.email), fixed: x.member !== true && amt > 0 ? amt : null };
    });
    var fixed = buyoutR2(list.reduce(function (n, p) { return n + (p.fixed || 0); }, 0));
    var left = Math.max(0, buyoutR2(total - fixed));
    var sharers = list.filter(function (p) { return p.fixed == null; });
    var m = sharers.filter(function (p) { return p.member; }).length;
    var each = sharers.length ? buyoutR2(left / sharers.length) : 0;
    var members = !sharers.length ? 0 : m === sharers.length ? left : buyoutR2(left * m / sharers.length);
    list.forEach(function (p) { p.share = p.fixed != null ? p.fixed : each; });
    list.sort(function (a, b) {
      return (b.member ? 1 : 0) - (a.member ? 1 : 0) || a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    });
    return { total: total, fixed: fixed, left: left, each: each, short: fixed > total,
      members: list.filter(function (p) { return p.member; }).length,
      crew: list.filter(function (p) { return !p.member; }).length,
      income: Math.min(total, members), people: list };
  }
  function buyoutOwed(t, shows, seats) {
    var list = (Array.isArray(seats) ? seats : []).filter(function (s) { return s && s.userId; });
    var roster = buyoutRoster(t, seats);
    var byUid = {};
    roster.forEach(function (p) { if (p.uid) byUid[p.uid] = p; });
    var out = {};
    (shows || []).forEach(function (sh) {
      if (!sh || noBuyoutsNight(sh)) return;
      var sp = isObj(sh.buyoutSplit) && isObj(sh.buyoutSplit.people) ? sh.buyoutSplit.people : null;
      var ents = sp ? Object.keys(sp).filter(function (k) { return isObj(sp[k]); }).map(function (k) {
        return { key: k, uid: sp[k].uid || null, email: buyoutLow(sp[k].email), name: buyoutLow(sp[k].name) };
      }) : null;
      list.forEach(function (s) {
        var p = byUid[s.userId] || null, owed;
        if (ents) {
          var mails = [buyoutLow(s.email), buyoutLow(s.invitedEmail)].filter(Boolean);
          var nm = buyoutLow(s.name);
          owed = ents.some(function (e) {
            return (p && e.key === p.key) || (e.uid && e.uid === s.userId) || (e.email && mails.indexOf(e.email) >= 0);
          }) || (!!nm && ents.filter(function (e) { return e.name === nm; }).length === 1 &&
            !ents.some(function (e) { return e.name === nm && e.uid && e.uid !== s.userId; }));
        } else {
          var hush = p ? p.muted : mutedSpansOf(t, s.userId, [s.email, s.invitedEmail]);
          owed = !mutedOn(hush, sh.date) && (!p || (p.on && (!p.since || !parseDay(sh.date) || p.since <= sh.date)));
        }
        if (owed) out[sh.id + '|' + s.userId] = true;
      });
    });
    return out;
  }
  function taxWithheldOf(show) {
    return Math.max(0, round(num(show && show.taxWithheld) * 100) / 100);
  }
  function guaranteeNet(show) {
    var inc = show && isObj(show.income) ? show.income : {};
    var logged = num(inc.guarantee);
    if (!(logged > 0)) return 0;
    if (guaranteeRoom(show) > 0 || !show || show.guaranteePaidBy === 'agency' || show.guaranteeReceived !== false) {
      return Math.max(0, round((logged - guaranteeLost(show) - guaranteeKept(show)) * 100) / 100);
    }
    var why = guaranteeWhy(show);
    var off = (why.agent || 0) + (why.mgmt || 0) + (why.venue || 0) + (why.fee || 0) + (why.other || 0);
    if (show.guaranteeDeposit != null && num(show.guaranteeDeposit) > 0) {
      off = Math.min(off, Math.max(0, logged - num(show.guaranteeDeposit) - (why.owed || 0) - (why.advance || 0) - (why.cash || 0)));
    }
    return Math.max(0, round((logged - off) * 100) / 100);
  }
  function incomeOf(show, key) {
    if (key === 'buyouts') return buyoutIncome(show);
    var inc = show && isObj(show.income) ? show.income : {};
    if (key === 'guarantee') return guaranteeNet(show);
    if (key === 'merch') return Math.max(0, round((num(inc.merch) - merchTipsPaidCash(show)) * 100) / 100);
    return num(inc[key]);
  }
  function showIncomeTotal(show) {
    return INCOME_FIELDS.reduce(function (t, f) { return t + incomeOf(show, f.key); }, 0);
  }
  function merchTips(show) {
    var t = show && isObj(show.merchTips) ? show.merchTips : null;
    var amount = t ? Math.max(0, round(num(t.amount) * 100) / 100) : 0;
    return { amount: amount, how: t && t.how === 'deposited' ? 'deposited' : 'cash', paid: !!(t && t.paid) };
  }
  function merchTipsPaidCash(show) {
    var t = merchTips(show);
    return t.how === 'cash' && t.paid ? t.amount : 0;
  }
  function merchTipsOwed(show) {
    var t = merchTips(show);
    if (!(t.amount > 0)) return 0;
    return t.how === 'deposited' || !t.paid ? t.amount : 0;
  }
  function guaranteeIn(show) { return !show || show.guaranteePaidBy === 'agency' || show.guaranteeReceived !== false; }
  var DEPOSIT_HOW = { check: 'Check deposit', wire: 'Wire', ach: 'Direct deposit (ACH)', transfer: 'Transfer' };
  function depositHowWord(how) { return Object.prototype.hasOwnProperty.call(DEPOSIT_HOW, how) ? DEPOSIT_HOW[how] : ''; }
  var PAID_BY_WORDS = { check: 'check', direct: 'direct deposit', agency: 'agency deposit' };
  function paidByWords(paidBy) { return Object.prototype.hasOwnProperty.call(PAID_BY_WORDS, paidBy) ? PAID_BY_WORDS[paidBy] : ''; }
  function depositFit(how, paidBy) {
    if (!depositHowWord(how)) return 0;
    if (paidBy === 'agency') return -1;
    if (paidBy === 'check') return how === 'check' ? 1 : -1;
    if (paidBy === 'direct') return how === 'wire' || how === 'ach' ? 1 : how === 'check' ? -1 : 0;
    return 0;
  }
  var DEPOSIT_PAYER = { atvenu: 'atVenu', livenation: 'Live Nation' };
  function depositPayerWord(payer) { return Object.prototype.hasOwnProperty.call(DEPOSIT_PAYER, payer) ? DEPOSIT_PAYER[payer] : ''; }
  var DEPOSIT_PAYER_HINT = {
    atvenu: 'From atVenu, so it is likely merch: atVenu pays a show\u2019s merch card sales, less its card fee, about 2 business days after the show, one deposit per show.',
    livenation: 'From Live Nation. It is usually a show\u2019s guarantee or settlement from a Live Nation show. You decide what it was.'
  };
  function depositPayerHint(payer) { return Object.prototype.hasOwnProperty.call(DEPOSIT_PAYER_HINT, payer) ? DEPOSIT_PAYER_HINT[payer] : ''; }
  function depositPayerFit(payer, kind) {
    if (payer !== 'atvenu') return 0;
    return kind === 'merch' ? 1 : kind === 'guarantee' ? -1 : 0;
  }
  function depositHead(payer, how, account) {
    var p = depositPayerWord(payer), w = depositHowWord(how), a = String(account || '');
    var first = p ? (w ? p + ' \u00b7 ' + w : p + ' deposit') : (w || (a ? 'Deposit' : 'Bank deposit'));
    return a ? first + ' \u00b7 ' + a : first;
  }
  function depositHitOrder(a, b) {
    if (a.rank !== b.rank) return a.rank - b.rank;
    var wa = num(a.who), wb = num(b.who);
    if (wa !== wb) return wb - wa;
    var fa = num(a.fit), fb = num(b.fit);
    if (fa !== fb) return fb - fa;
    if (a.waiting !== b.waiting) return a.waiting ? -1 : 1;
    return a.rank === 2 ? a.off - b.off : a.gap - b.gap;
  }
  function depositLead(hit) {
    var x = isObj(hit) ? hit : {}, d = cents(x.d);
    if (x.rank === 0) return d ? 'This number is ' + money(Math.abs(d)) + (d < 0 ? ' under ' : ' over ') : 'This number matches ';
    return x.rank === 1 ? 'This number is within 1% of ' : 'This could be ';
  }
  function depositTieLead(list) {
    var all = (list || []).filter(isObj), x = all[0] || {};
    if (x.rank === 0 && all.some(function (h) { return cents(h.d) !== 0; })) return 'This number is within $1 of ';
    return depositLead(x);
  }
  function depositTies(hits) {
    var list = (hits || []).slice().sort(depositHitOrder);
    if (!list.length) return [];
    return list.filter(function (x) {
      return x.rank === list[0].rank && num(x.who) === num(list[0].who) && num(x.fit) === num(list[0].fit);
    }).slice(0, 5);
  }
  function depositFitSay(how, paidBy, where) {
    var word = depositHowWord(how), fit = depositFit(how, paidBy), w = String(where || 'the show');
    if (!word || !fit) return '';
    if (fit > 0) return word + ' · matches ' + w + ' (paid by ' + paidByWords(paidBy) + ').';
    if (paidBy === 'agency') return word + ', but ' + w + ' is paid by agency deposit: the booking agent holds that money, so it does not reach your account.';
    return word + ', but ' + w + ' is marked paid by ' + paidByWords(paidBy) + '.';
  }
  var GUARANTEE_REASONS = [
    { key: 'agent', label: 'Booking agent\u2019s commission' },
    { key: 'mgmt', label: 'Management commission' },
    { key: 'tax', label: 'Taxes withheld' },
    { key: 'advance', label: 'Deposit paid earlier' },
    { key: 'cash', label: 'Paid in cash at the show' },
    { key: 'owed', label: 'Still owed by the promoter' },
    { key: 'venue', label: 'Venue deduction' },
    { key: 'fee', label: 'Bank or wire fee' },
    { key: 'other', label: 'Other' }
  ];
  function guaranteeWhy(show) {
    var src = show && isObj(show.guaranteeWhy) ? show.guaranteeWhy : {};
    var out = {};
    GUARANTEE_REASONS.forEach(function (r) {
      var v = round(num(src[r.key]) * 100) / 100;
      if (v > 0) out[r.key] = v;
    });
    var tax = round(num(show && show.taxWithheld) * 100) / 100;
    if (tax > 0) out.tax = tax; else delete out.tax;
    return out;
  }
  function guaranteeTotal(show) {
    var inc = show && isObj(show.income) ? show.income : {};
    return round((num(inc.guarantee) + Math.max(0, num(show && show.taxWithheld))) * 100) / 100;
  }
  function guaranteeGap(show) {
    var total = guaranteeTotal(show);
    var has = !!show && show.guaranteeDeposit != null && num(show.guaranteeDeposit) > 0;
    var deposit = has ? round(num(show.guaranteeDeposit) * 100) / 100 : null;
    var why = guaranteeWhy(show);
    var explained = Object.keys(why).reduce(function (t, k) { return t + why[k]; }, 0);
    var short = deposit == null ? 0 : round((total - deposit) * 100) / 100;
    return { total: total, deposit: deposit, short: short, explained: round(explained * 100) / 100,
      unexplained: round((short - explained) * 100) / 100, why: why };
  }
  function guaranteeRoom(show) {
    if (!show || show.guaranteePaidBy === 'agency' || show.guaranteeReceived === false) return 0;
    if (show.guaranteeDeposit == null || !(num(show.guaranteeDeposit) > 0)) return 0;
    var inc = isObj(show.income) ? show.income : {};
    return Math.max(0, round((num(inc.guarantee) - num(show.guaranteeDeposit)) * 100) / 100);
  }
  function guaranteeOwed(show) {
    var room = guaranteeRoom(show);
    return room > 0 ? Math.min(room, guaranteeWhy(show).owed || 0) : 0;
  }
  function guaranteeLost(show) {
    var room = guaranteeRoom(show);
    if (!(room > 0)) return 0;
    var why = guaranteeWhy(show);
    return Math.max(0, Math.min(room - Math.min(room, why.owed || 0), (why.venue || 0) + (why.fee || 0) + (why.other || 0)));
  }
  function guaranteeKept(show, who) {
    var room = guaranteeRoom(show);
    if (!(room > 0)) return 0;
    var why = guaranteeWhy(show);
    room = Math.max(0, round((room - guaranteeOwed(show) - guaranteeLost(show) - (why.advance || 0) - (why.cash || 0)) * 100) / 100);
    var a = Math.min(room, why.agent || 0), m = Math.min(room - a, why.mgmt || 0);
    return who === 'agent' ? a : who === 'mgmt' ? m : a + m;
  }
  function merchDue(show) {
    if (show && show.merchCardDeposit != null && num(show.merchCardDeposit) >= 0) {
      return round(num(show.merchCardDeposit) * 100) / 100;
    }
    var inc = show && isObj(show.income) ? show.income : {};
    return Math.max(0, round((num(inc.merch) - num(show && show.merchCash)) * 100) / 100);
  }
  function merchTen(night, avg) {
    night = optNum(night); avg = num(avg);
    if (!(avg > 0) || night == null || !(night >= 0)) return null;
    return Math.max(1, Math.min(10, Math.round(5 * night / avg)));
  }
  function merchNightlyAvg(t) {
    var nights = rows(t && t.shows).filter(function (s) { return s.loggedAt && num(s.income && s.income.merch) > 0; });
    if (!nights.length) return 0;
    return nights.reduce(function (n, s) { return n + num(s.income.merch); }, 0) / nights.length;
  }
  function showReviewScores(review) {
    var r = isObj(review) ? review : {};
    var stars = function (k) {
      var n = isObj(r[k]) ? num(r[k].stars) : 0;
      return n >= 0.5 ? n : null;
    };
    var one = function (v) { return v == null ? null : Math.round(v * 10) / 10; };
    var parts = ['venue', 'greenroom', 'staff', 'catering', 'sound', 'stage']
      .map(stars).filter(function (v) { return v != null; });
    return {
      venue: parts.length ? one(parts.reduce(function (a, b) { return a + b; }, 0) / parts.length) : null,
      city: one(stars('area')),
      crowd: one(stars('crowd'))
    };
  }
  function showReceived(show) {
    var inc = show && isObj(show.income) ? show.income : {};
    return {
      guarantee: num(inc.guarantee) > 0 ? !!show && show.guaranteeReceived === true && !(guaranteeOwed(show) > 0) : !!show && show.guaranteeNone === true,
      merch: num(inc.merch) > 0 ? !!show && show.merchReceived === true : !!show && show.merchNone === true
    };
  }
  function showMoneyState(show) {
    if (!show || !show.loggedAt) return null;
    var r = showReceived(show);
    return r.guarantee && r.merch ? 'settled' : 'owed';
  }
  var CASH_MOVES = { deposit: 'Deposited in the bank', handoff: 'Handed off (not a tour cost)' };
  function cashByShow(tour) {
    var nights = rows(tour && tour.shows).filter(function (s) {
      return s.loggedAt && num(s.merchCash) > 0;
    }).sort(byDate).map(function (s) {
      return { show: s, took: round(num(s.merchCash) * 100) / 100, used: 0, entries: [] };
    });
    var byId = {};
    nights.forEach(function (n) { byId[n.show.id] = n; });
    var loose = [];
    rows(tour && tour.cashLog).sort(function (a, b) {
      return String(a.date || '').localeCompare(String(b.date || '')) || (a.createdAt || 0) - (b.createdAt || 0);
    }).forEach(function (x) {
      if (x.showId && byId[x.showId]) { byId[x.showId].used += num(x.amount); byId[x.showId].entries.push(x); }
      else loose.push(x);
    });
    var spare = loose.reduce(function (t, x) { return t + num(x.amount); }, 0);
    nights.forEach(function (n) {
      var room = Math.max(0, n.took - n.used);
      var take = Math.min(room, spare);
      n.used += take; spare -= take;
      n.left = round((n.took - n.used) * 100) / 100;
      n.used = round(n.used * 100) / 100;
    });
    return { nights: nights, loose: loose };
  }
  function cashSummary(tour) {
    var took = rows(tour && tour.shows).reduce(function (t, s) {
      return s.loggedAt ? t + num(s.merchCash) : t;
    }, 0);
    var used = rows(tour && tour.cashLog).reduce(function (t, x) { return t + num(x.amount); }, 0);
    return { took: round(took * 100) / 100, used: round(used * 100) / 100,
      left: round((took - used) * 100) / 100 };
  }
  function newestFirst(a, b) {
    var da = parseDay(a && a.date) ? a.date : '0000', db = parseDay(b && b.date) ? b.date : '0000';
    if (da !== db) return db < da ? -1 : 1;
    if (a.seq != null && b.seq != null && isFinite(a.seq) && isFinite(b.seq) && Number(a.seq) !== Number(b.seq)) {
      return Number(a.seq) - Number(b.seq);
    }
    var pa = String(a.posted || a.date || ''), pb = String(b.posted || b.date || '');
    if (pa !== pb) return pb < pa ? -1 : 1;
    return String(a.merchant || '').localeCompare(String(b.merchant || ''));
  }
  var VENDOR_ALIASES = [
    { label: 'Amazon', re: /\b(amazon|amzn|amz|prime video)\b/ },
    { label: 'Verizon', re: /\b(verizon|vzw|vzwrlss|vz wireless)\b/ },
    { label: 'AT&T', re: /\b(at t|att)\b/ },
    { label: 'T-Mobile', re: /\b(t mobile|tmobile)\b/ },
    { label: 'LA Fitness', re: /\bla ?fitness\b/ },
    { label: 'Planet Fitness', re: /\bplanet fit(ness)?\b/ },
    { label: 'Apple', re: /\b(apple|itunes|icloud)\b/ },
    { label: 'Google', re: /\b(google|youtube|gsuite)\b/ },
    { label: 'Spotify', re: /\b(sp)?otify\b/ },
    { label: 'Netflix', re: /\bnetflix\b/ },
    { label: 'Adobe', re: /\badobe\b/ },
    { label: 'Dropbox', re: /\bdropbox\b/ },
    { label: 'Squarespace', re: /\b(sq)?uarespace\b/ },
    { label: 'QuickBooks', re: /\b(quickbooks|intuit|tuit)\b/ },
    { label: 'Xfinity', re: /\b(xfinity|comcast)\b/ },
    { label: 'Spectrum', re: /\b(spectrum|ectrum|trum|charter comm\w*)\b/ },
    { label: 'Storage', re: /\b(storage|extra space|cubesmart|storquest|u haul|uhaul)\b/ }
  ];
  var VENDOR_TAIL = /^(com|net|org|co|inc|llc|ltd|corp|usa|us|bill|billing|payment|payments|pmt|pymt|autopay|recurring|online|web|www)$/;
  function vendorNorm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function vendorOf(name) {
    var n = vendorNorm(name);
    if (!n) return { key: '', label: 'Other' };
    for (var i = 0; i < VENDOR_ALIASES.length; i++) {
      if (VENDOR_ALIASES[i].re.test(n)) return { key: vendorNorm(VENDOR_ALIASES[i].label), label: VENDOR_ALIASES[i].label };
    }
    var words = n.split(' ').filter(function (w, i) { return i === 0 || !/\d/.test(w); });
    while (words.length > 1 && VENDOR_TAIL.test(words[words.length - 1])) words.pop();
    var key = words.join(' ') || n;
    var raw = String(name).trim();
    var whole = vendorNorm(raw) === key;
    var label = whole && raw !== raw.toUpperCase() && raw !== raw.toLowerCase() ? raw
      : whole && raw === raw.toUpperCase() && /&/.test(raw) && raw.length <= 6 ? raw
      : key.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
    return { key: key, label: label };
  }
  function vendorGroups(entries, over) {
    var o = isObj(over) ? over : {};
    var one = isObj(o.one) ? o.one : {}, by = isObj(o.by) ? o.by : {}, names = isObj(o.names) ? o.names : {};
    var said = function (v) { return typeof v === 'string' && vendorNorm(v) ? v.trim() : ''; };
    var map = {}, order = [];
    (entries || []).forEach(function (e) {
      var forced = (e.id != null && said(one[e.id])) || (!e.loose && said(by[vendorNorm(e.name)]));
      var src = forced ? { key: '', label: forced }
        : e.loose ? { key: '', label: 'Other' } : vendorOf(e.name);
      var label = forced || (src.key ? (said(names[src.key]) || src.label) : 'Other');
      var id = vendorNorm(label);
      if (!id || id === 'other') { id = ''; label = 'Other'; }
      var g = map['k:' + id];
      if (!g) {
        g = map['k:' + id] = { key: id, label: label, keys: [], total: 0, credit: 0, debit: 0, cash: 0, count: 0, entries: [] };
        order.push(g);
      }
      if (id && src.key && g.keys.indexOf(src.key) < 0) g.keys.push(src.key);
      g.entries.push(e); g.count += 1;
      if (e.counts === false) return;
      var a = num(e.amount);
      g.total += a;
      g[e.how === 'cash' ? 'cash' : e.how === 'debit' ? 'debit' : 'credit'] += a;
    });
    order.forEach(function (g) {
      ['total', 'credit', 'debit', 'cash'].forEach(function (k) { g[k] = round(g[k] * 100) / 100; });
    });
    return order.sort(function (a, b) {
      return (a.key === '' ? 1 : 0) - (b.key === '' ? 1 : 0) || b.total - a.total || a.label.localeCompare(b.label);
    });
  }
  function tourRun(tour) {
    if (isStudioDoc(tour)) return studioSpan(tour);
    if (isPnlBook(tour)) return pnlBookSpan(tour);
    var a = tourStart(tour), b = tourEnd(tour);
    if (!a || !b) return null;
    if (parseDay(tour.rehearsalStart) && tour.rehearsalStart < a) a = tour.rehearsalStart;
    return { from: a, to: b };
  }
  function tourDays(tour) {
    if (pnlType(tour) === 'studio') return pnlBookDates(tour).length;
    var r = tourRun(tour);
    return r ? Math.max(0, daysBetween(r.from, r.to)) + 1 : 0;
  }
  function personRun(tour, p) {
    var r = tourRun(tour);
    if (!r) return null;
    var from = p && parseDay(p.from) && p.from > r.from ? p.from : r.from;
    var to = p && parseDay(p.to) && p.to < r.to ? p.to : r.to;
    if (pnlType(tour) === 'studio') {
      var mine = pnlBookDates(tour).filter(function (d) { return d >= from && d <= to; });
      return mine.length ? { from: mine[0], to: mine[mine.length - 1], days: mine.length } : { from: from, to: to, days: 0 };
    }
    return to < from ? { from: from, to: to, days: 0 } : { from: from, to: to, days: daysBetween(from, to) + 1 };
  }
  function personDays(tour, p) { var r = personRun(tour, p); return r ? r.days : 0; }
  function payPeriods(tour, per, p) {
    var d = p ? personDays(tour, p) : tourDays(tour);
    if (!d) return 0;
    if (per === 'day') return d;
    if (per === 'week') return d / 7;
    if (per === 'month') return d / 30;
    return 0;
  }
  function crewPay(tour, p) {
    var rate = num(p && p.rate), n = payPeriods(tour, p && p.per, p);
    if (p && !p.payTyped && rate > 0 && n > 0) return round(rate * n * 100) / 100;
    return num(p && p.pay);
  }
  function isMember(p) {
    if (!p) return false;
    if (p.member === true) return true;
    if (p.member === false) return false;
    if (p.band === true) return true;
    if (p.band === false) return false;
    return /^\s*(artist|member|band member)\s*$/i.test(String(p.title || ''));
  }
  function crewProjection(tour, list) {
    return rows(tour && tour.crew).reduce(function (t, p) { return list && pnlListOf(tour, p.id) !== list ? t : t + crewPay(tour, p); }, 0);
  }
  function crewSplit(tour) {
    var out = { members: 0, crew: 0, hasMembers: false };
    rows(tour && tour.crew).forEach(function (p) {
      if (pnlListOf(tour, p.id) !== 'crew') return;
      if (isMember(p)) { out.hasMembers = true; out.members += crewPay(tour, p); } else out.crew += crewPay(tour, p);
    });
    return out;
  }
  function pnlOneCrew(tour) {
    var ty = pnlType(tour);
    return (ty === 'studio' || ty === 'other') && isObj(tour.pnl.cats);
  }
  function crewTwoLines(tour) {
    var listed = rows(tour && tour.crew).filter(function (p) { return isMember(p) && pnlListOf(tour, p.id) === 'crew'; });
    if (!listed.length) return false;
    if (!pnlOneCrew(tour)) return true;
    if (listed.some(function (p) { return crewPay(tour, p) > 0; })) return true;
    return rows(tour.charges).some(function (x) { return !x.accounted && chargeLineParts(tour, x).some(function (q) { return q.line === 'members' && q.amount !== 0; }); }) ||
      rows(tour.cashLog).some(function (x) { return !CASH_MOVES[x.category] && chargeLineParts(tour, x).some(function (q) { return q.line === 'members' && q.amount !== 0; }); });
  }
  function chargeLine(tour, x) {
    var k = x && x.category ? x.category : null;
    if (!isPeopleCat(tour, k)) return k;
    if (crewSplitOf(x)) { var parts = chargeLineParts(tour, x); return parts.length === 1 ? parts[0].line : k; }
    var p = crewOf(tour, x);
    return p ? personLine(tour, x.crewId, p) : k;
  }
  function crewOf(tour, x) {
    var p = x && x.crewId && tour && isObj(tour.crew) ? tour.crew[x.crewId] : null;
    return isObj(p) ? p : null;
  }
  function crewSplitOf(x) {
    var sp = x && isObj(x.crewSplit) ? x.crewSplit : null;
    if (!sp) return null;
    var out = {}, n = 0, sum = 0;
    Object.keys(sp).forEach(function (k) {
      var a = round(num(sp[k]) * 100) / 100;
      if (a > 0) { out[k] = a; n += 1; sum += a; }
    });
    if (!n || sum > num(x.amount) + 0.01) return null;
    return out;
  }
  function crewShares(tour, x) {
    var amt = round(num(x && x.amount) * 100) / 100;
    var sp = crewSplitOf(x);
    if (sp) {
      var shares = [], named = 0;
      Object.keys(sp).forEach(function (k) {
        var p = tour && isObj(tour.crew) && isObj(tour.crew[k]) ? tour.crew[k] : null;
        if (!p) return;
        shares.push({ crewId: k, person: p, amount: sp[k] });
        named += sp[k];
      });
      return { shares: shares, loose: Math.max(0, round((amt - named) * 100) / 100), split: true };
    }
    var one = crewOf(tour, x);
    return one ? { shares: [{ crewId: x.crewId, person: one, amount: amt }], loose: 0, split: false }
      : { shares: [], loose: amt, split: false };
  }
  function crewShareOf(tour, x, crewId) {
    if (!crewId) return 0;
    return crewShares(tour, x).shares.reduce(function (t, s) { return s.crewId === crewId ? t + s.amount : t; }, 0);
  }
  function chargeLineParts(tour, x) {
    var k = x && x.category ? x.category : null;
    if (!k) return [];
    if (!isPeopleCat(tour, k)) return [{ line: k, amount: num(x.amount) }];
    var sh = crewShares(tour, x), by = {};
    sh.shares.forEach(function (s) { var l = personLine(tour, s.crewId, s.person); by[l] = (by[l] || 0) + s.amount; });
    if (sh.loose > 0) by[k] = (by[k] || 0) + sh.loose;
    return Object.keys(by).map(function (l) { return { line: l, amount: round(by[l] * 100) / 100 }; });
  }
  function isHelper(p) { return !!(p && p.helper === true); }
  var WHO_STOP = {};
  ('zelle venmo paypal cashapp cash app square sqc payment payments pmt paid pay transfer transfers xfer trnsfr trf ' +
   'online banking bank mobile web internet ach wire direct instant sent send to from for the and chk chkg checking ' +
   'sav savings acct account card crd debit credit purchase pos ref conf confirmation des indn ppd ccd inc llc ltd corp ' +
   'company america bofa boa amex chase wells fargo visa mastercard express american business gold deposit withdrawal ' +
   'fee fees request money apple google recurring memo week weeks tour per diem diems rent merch refund return ' +
   'reversal via with your you our new misc other jr sr ii iii').split(' ').forEach(function (w) { WHO_STOP[w] = true; });
  var WHO_TITLE = { mr: true, mrs: true, ms: true, miss: true, mister: true, dr: true };
  var WHO_SUFFIX = /^(jr|sr|ii|iii|iv)$/;
  var WHO_NICK = [['robert', 'rob', 'bob', 'bobby', 'robbie'], ['william', 'will', 'bill', 'billy', 'liam'], ['james', 'jim', 'jimmy', 'jamie'],
    ['michael', 'mike', 'mikey', 'mick'], ['david', 'dave', 'davey'], ['andrew', 'andy', 'drew'], ['anthony', 'tony'], ['elizabeth', 'liz', 'beth', 'lizzy'],
    ['steven', 'stephen', 'steve'], ['jacob', 'jake'], ['connor', 'conor', 'conner'], ['spencer', 'spence'], ['richard', 'rick', 'rich', 'dick', 'ricky'],
    ['katherine', 'catherine', 'kathryn', 'kate', 'katie', 'kathy', 'cathy', 'kat'], ['edward', 'ed', 'eddie', 'ted', 'teddy'],
    ['margaret', 'maggie', 'meg'], ['rebecca', 'becky', 'becca'], ['susan', 'sue', 'suzy'], ['jennifer', 'jen', 'jenny']];
  function whoKey(name) { return String(name == null ? '' : name).trim().toLowerCase().replace(/\s+/g, ' '); }
  function whoText(text) {
    return String(text == null ? '' : text)
      .replace(/["“”][^"“”]*(["“”]|$)/g, ' ')
      .replace(/\b(conf(irmation)?|ref)\b\s*(#|no\.?)?\s*:?\s*\S*/gi, ' ');
  }
  function whoParts(text) {
    var s = whoText(text), digits = [], handles = [], toks = [], whole = [], m, seg = 0;
    var dre = /(?:^|[^a-z0-9])[x*•·#]*(\d{4})(?![a-z0-9])/gi;
    while ((m = dre.exec(s))) { if (s.charAt(m.index) !== '/' && digits.indexOf(m[1]) < 0) digits.push(m[1]); }
    var hre = /(?:^|\s)([@$])([a-z][a-z0-9._-]{1,29})/gi;
    while ((m = hre.exec(s))) {
      var hd = m[2].toLowerCase().replace(/[._-]+$/, '');
      if (hd.length >= 3 && handles.indexOf(m[1] + hd) < 0) handles.push(m[1] + hd);
    }
    s.split(/[;,|:*()]+/).forEach(function (part) {
      seg += 1;
      part.split(/[\s\/&+]+/).forEach(function (tok) {
        if (!tok || /[0-9]/.test(tok)) return;
        var w = tok.toLowerCase().replace(/['’.]/g, '').replace(/[^a-z-]/g, '').replace(/^-+|-+$/g, '');
        if (!w) return;
        var flat = w.replace(/-/g, '');
        toks.push({ w: flat, seg: seg });
        whole.push(flat);
        if (w.indexOf('-') >= 0) w.split('-').forEach(function (p) { if (p.length >= 2) toks.push({ w: p, seg: seg, part: true }); });
      });
    });
    var payee = whole.filter(function (w) { return w.length >= 2 && !WHO_STOP[w] && !WHO_TITLE[w]; }).slice(0, 8);
    return { digits: digits, handles: handles, toks: toks, payee: payee.join(' '), payeeWords: payee.length };
  }
  function whoCard(account) {
    var m = /(\d{4})\D*$/.exec(String(account == null ? '' : account));
    return m ? m[1] : '';
  }
  function looksLikePay(text) {
    return /\b(zelle|venmo|paypal|cash ?app|transfer|xfer|trnsfr|wire|payment to|pmt to|sent to|chk)\b/i.test(whoText(text));
  }
  function whoNameParts(name) {
    var parts = String(name == null ? '' : name).toLowerCase().replace(/['’.]/g, '').split(/[^a-z-]+/).filter(Boolean);
    while (parts.length > 1 && WHO_SUFFIX.test(parts[parts.length - 1])) parts.pop();
    return parts.map(function (x) { return x.replace(/-/g, ''); }).filter(Boolean);
  }
  function whoFirstLike(a, b) {
    if (a === b) return true;
    var lo = a.length < b.length ? a : b, hi = lo === a ? b : a;
    if (lo.length >= 3 && hi.length - lo.length >= 2 && hi.indexOf(lo) === 0) return true;
    return WHO_NICK.some(function (g) { return g.indexOf(a) >= 0 && g.indexOf(b) >= 0; });
  }
  function whoBefore(toks, i) {
    for (var j = i - 1; j >= 0 && toks[j].seg === toks[i].seg; j--) {
      var w = toks[j].w;
      if (w.length < 2) continue;
      return WHO_STOP[w] || WHO_TITLE[w] ? '' : w;
    }
    return '';
  }
  function whoFit(person, toks) {
    var np = whoNameParts(person && person.name);
    if (!np.length) return '';
    var words = toks.map(function (t) { return t.w; });
    var where = function (w) { var out = []; words.forEach(function (x, i) { if (x === w) out.push(i); }); return out; };
    if (np.length === 1) {
      if (np[0].length < 4) return '';
      var at = where(np[0]);
      if (!at.length) return '';
      var beside = at.every(function (i) {
        var t = toks[i + 1];
        if (t && t.seg === toks[i].seg && t.w.length >= 2 && !WHO_STOP[t.w] && !WHO_TITLE[t.w] && !t.part && t.w !== np[0]) return true;
        var b = whoBefore(toks, i);
        return !!b && b !== np[0];
      });
      return beside ? 'first' : 'single';
    }
    var first = np[0], last = np[np.length - 1];
    if (where(first + last).length || where(last + first).length) return 'exact';
    var lastAt = where(last), firstAt = where(first);
    var likeAt = [];
    words.forEach(function (x, i) { if (x !== first && x.length >= 2 && whoFirstLike(first, x)) likeAt.push(i); });
    if (lastAt.length) {
      if (firstAt.length) return 'exact';
      if (likeAt.length) return 'near';
      var other = lastAt.every(function (i) { var b = whoBefore(toks, i); return !!b && !whoFirstLike(first, b); });
      return other ? 'clash' : 'last';
    }
    if (firstAt.length) {
      var initial = firstAt.some(function (i) { var t = toks[i + 1]; return !!t && t.seg === toks[i].seg && t.w === last.charAt(0); });
      if (initial) return 'near';
      var another = firstAt.every(function (i) {
        var t = toks[i + 1];
        return !!t && t.seg === toks[i].seg && t.w.length >= 2 && !WHO_STOP[t.w] && !WHO_TITLE[t.w] && !t.part && t.w !== last;
      });
      return another ? 'clash' : 'first';
    }
    return '';
  }
  function whoIndex() { return { digit: {}, handle: {}, payee: {}, combo: {}, card: {}, who: {} }; }
  function whoBump(map, key, person) {
    var by = map[key] || (map[key] = {}), k = whoKey(person.name);
    var rec = by[k] || (by[k] = { n: 0, name: String(person.name).trim(), id: '', email: '' });
    rec.n += 1;
    if (person.id) rec.id = String(person.id);
    if (person.email) rec.email = String(person.email).trim().toLowerCase();
  }
  function whoComboKey(parts, card) { return parts.payee + '|' + parts.digits.join(',') + '|' + card; }
  function whoLearn(idx, line, person) {
    if (!isObj(idx) || !isObj(person) || !whoKey(person.name)) return idx;
    var l = isObj(line) ? line : {}, parts = whoParts(l.merchant), card = whoCard(l.account);
    parts.digits.forEach(function (d) { whoBump(idx.digit, d, person); });
    parts.handles.forEach(function (h) { whoBump(idx.handle, h, person); });
    var named = parts.payeeWords >= 2 && whoFit(person, parts.toks) !== '';
    if (named) whoBump(idx.payee, parts.payee, person);
    if (named || parts.digits.length) whoBump(idx.combo, whoComboKey(parts, card), person);
    if (card) whoBump(idx.card, card, person);
    var k = whoKey(person.name);
    idx.who[k] = (idx.who[k] || 0) + 1;
    return idx;
  }
  function whoHistory(books) {
    var idx = whoIndex();
    (books || []).forEach(function (t) {
      rows(t && t.charges).forEach(function (ch) {
        if (ch.accounted || ch.category !== 'crew' || !(num(ch.amount) > 0)) return;
        var p = crewOf(t, ch);
        if (p && whoKey(p.name)) whoLearn(idx, ch, { id: ch.crewId, name: p.name, email: p.email });
      });
    });
    return idx;
  }
  function whoLeader(by) {
    if (!isObj(by)) return null;
    var keys = Object.keys(by), top = null, rest = 0;
    keys.forEach(function (k) { if (!top || by[k].n > by[top].n) top = k; });
    keys.forEach(function (k) { if (k !== top) rest += by[k].n; });
    return top && by[top].n >= 3 * rest ? by[top] : null;
  }
  function whoFind(pool, rec) {
    var low = whoKey(rec.name), i;
    for (i = 0; i < pool.length; i++) if (rec.id && pool[i].id === rec.id) return pool[i];
    for (i = 0; i < pool.length; i++) {
      var em = String(pool[i].email || '').trim().toLowerCase();
      if (rec.email && em && em === rec.email) return pool[i];
    }
    for (i = 0; i < pool.length; i++) if (low && whoKey(pool[i].name) === low) return pool[i];
    return null;
  }
  function whoSuggest(line, people, idx) {
    var out = { pick: null, choices: [], basis: '' };
    var l = isObj(line) ? line : {}, text = String(l.merchant == null ? '' : l.merchant);
    var pay = looksLikePay(text);
    var pool = [], seen = {};
    (people || []).forEach(function (p) {
      var k = p && whoKey(p.name);
      if (!k || seen[k]) return;
      seen[k] = true; pool.push(p);
    });
    if (!pool.length) return out;
    var parts = whoParts(text), card = whoCard(l.account), ix = isObj(idx) ? idx : whoIndex();
    var learned = [], learnedKeys = {}, soft = [], softKeys = {};
    var learn = function (rec, only) {
      var p = rec && whoFind(pool, rec);
      if (!p) return;
      var into = only ? soft : learned, keys = only ? softKeys : learnedKeys;
      if (!keys[whoKey(p.name)]) { keys[whoKey(p.name)] = true; into.push(p); }
    };
    if (pay) {
      var combo = parts.payeeWords >= 2 || parts.digits.length ? whoLeader(ix.combo[whoComboKey(parts, card)]) : null;
      if (combo) learn(combo);
      else {
        parts.digits.forEach(function (d) { learn(whoLeader(ix.digit[d])); });
        var newAccount = parts.digits.length > 0 && !learned.length;
        parts.handles.forEach(function (h) { learn(whoLeader(ix.handle[h]), newAccount); });
        if (parts.payeeWords >= 2) learn(whoLeader(ix.payee[parts.payee]), newAccount);
      }
    }
    var fits = pool.map(function (p) {
      var f = pay ? whoFit(p, parts.toks) : '';
      if (f === 'single') {
        var w = whoNameParts(p.name)[0];
        f = pool.filter(function (q) { return whoNameParts(q.name).indexOf(w) >= 0; }).length === 1 ? 'exact' : 'first';
      }
      return { p: p, f: f };
    });
    var of = function (kind) { return fits.filter(function (x) { return x.f === kind; }).map(function (x) { return x.p; }); };
    var fitOf = function (p) { var x = fits.filter(function (y) { return y.p === p; })[0]; return x ? x.f : ''; };
    var byCard = ix.card[card] || {};
    var order = function (list) {
      return list.slice().sort(function (a, b) {
        var ka = whoKey(a.name), kb = whoKey(b.name);
        return ((byCard[kb] ? byCard[kb].n : 0) - (byCard[ka] ? byCard[ka].n : 0)) || ((ix.who[kb] || 0) - (ix.who[ka] || 0));
      });
    };
    var done = function (pick, choices, basis) {
      if (pick) { out.pick = pick; out.basis = basis; }
      else { out.choices = order(choices).slice(0, 5); out.basis = basis; }
      return out;
    };
    var union = function (a, b) {
      var all = a.slice();
      b.forEach(function (p) { if (all.indexOf(p) < 0) all.push(p); });
      return all;
    };
    var exact = of('exact'), near = of('near');
    learned = learned.filter(function (p) { return fitOf(p) !== 'clash'; });
    soft = soft.filter(function (p) { return fitOf(p) !== 'clash'; });
    if (exact.length === 1) {
      var others = union(learned, soft).filter(function (p) { return p !== exact[0]; });
      return others.length ? done(null, [exact[0]].concat(others), 'name') : done(exact[0], [], 'name');
    }
    if (exact.length > 1) return done(null, union(union(exact, learned), soft), 'name');
    var partial = union(of('last'), of('first'));
    if (learned.length === 1) {
      var rival = union(near, partial).filter(function (p) { return p !== learned[0]; });
      return rival.length && !fitOf(learned[0]) ? done(null, [learned[0]].concat(rival), 'learned') : done(learned[0], [], 'learned');
    }
    if (learned.length > 1) return done(null, learned, 'learned');
    if (soft.length) {
      if (near.length === 1 && soft.every(function (p) { return p === near[0]; })) return done(near[0], [], 'name');
      return done(null, union(soft, union(near, partial)), 'learned');
    }
    if (near.length === 1) return done(near[0], [], 'name');
    if (near.length > 1) return done(null, near, 'name');
    return partial.length ? done(null, partial, 'name') : out;
  }
  var MY_PAY_CATS = [
    { key: 'food', label: 'Food' },
    { key: 'gas', label: 'Gas' },
    { key: 'hotels', label: 'Hotels' },
    { key: 'flights', label: 'Flights' },
    { key: 'rideshare', label: 'Uber/Lyft' },
    { key: 'transport', label: 'Transportation' },
    { key: 'supplies', label: 'Supplies' },
    { key: 'interest', label: 'Interest charges' },
    { key: 'misc', label: 'Misc' },
    { key: 'utilities', label: 'Monthly utilities' },
    { key: 'x-fees', label: 'Fees' },
    { key: 'x-gear', label: 'Gear' }
  ];
  var MY_PAY_WAS = { lodging: 'hotels', travel: 'transport', gear: 'x-gear', other: 'misc' };
  var MY_PAY_KEPT = ['food', 'lodging', 'travel', 'gear', 'other'];
  function payCatOf(key) {
    var k = String(key == null ? '' : key);
    if (MY_PAY_WAS[k]) return MY_PAY_WAS[k];
    if (/^x-[a-z0-9-]+$/.test(k) || CHARGE_CATEGORIES.some(function (c) { return c.key === k; })) return k;
    return 'misc';
  }
  function payFileKey(key) {
    var k = String(key == null ? '' : key), out = k;
    Object.keys(MY_PAY_WAS).forEach(function (old) { if (MY_PAY_WAS[old] === k) out = old; });
    return out;
  }
  var MY_PAY_GUESSED = ['travel', 'other'];
  function payFileKept(key) { var k = payFileKey(key); return MY_PAY_KEPT.indexOf(k) >= 0 && MY_PAY_GUESSED.indexOf(k) < 0; }
  function payLearnable(cat) { return MY_PAY_GUESSED.indexOf(String(cat == null ? '' : cat)) < 0; }
  function payHintCat(hint) { return hint === 'food' ? 'food' : hint === 'lodging' ? 'hotels' : ''; }
  function payCategories(book, o) {
    o = isObj(o) ? o : {};
    var b = isObj(book) ? book : {}, names = {}, keys = [];
    var put = function (k, label) {
      if (typeof k !== 'string' || !k) return;
      if (keys.indexOf(k) < 0) keys.push(k);
      label = String(label == null ? '' : label).trim().slice(0, 30);
      if (label && !names[k]) names[k] = label;
    };
    var own = extraCatNames(b);
    Object.keys(own).forEach(function (k) { put(k, own[k]); });
    var given = isObj(o.names) ? o.names : {};
    Object.keys(given).forEach(function (k) { if (k.indexOf('x-') === 0) names[k] = names[k] || String(given[k] || '').trim().slice(0, 30); });
    (Array.isArray(o.more) ? o.more : []).forEach(function (c) { if (c) put(c.key, c.label); });
    MY_PAY_CATS.forEach(function (c) { put(c.key, c.label); });
    rows(b.entries).forEach(function (e) { put(payCatOf(e.category)); });
    var proj = isObj(b.projected) ? b.projected : {};
    Object.keys(proj).forEach(function (k) { if (optNum(proj[k]) != null) put(payCatOf(k)); });
    var at = function (k) { for (var i = 0; i < CHARGE_CATEGORIES.length; i++) if (CHARGE_CATEGORIES[i].key === k) return i; return -1; };
    var label = function (k) {
      if (names[k]) return names[k];
      var i = at(k);
      return i >= 0 ? CHARGE_CATEGORIES[i].label : extraCatLabel(k);
    };
    var built = keys.filter(function (k) { return at(k) >= 0; }).sort(function (x, y) { return at(x) - at(y); });
    var added = keys.filter(function (k) { return at(k) < 0; }).sort(function (x, y) { return label(x).localeCompare(label(y)); });
    return built.concat(added).map(function (k) { return { key: k, label: label(k) }; });
  }
  function payBook(book, o) {
    var b = isObj(book) ? book : {};
    var entries = rows(b.entries), proj = isObj(b.projected) ? b.projected : {};
    var cats = payCategories(b, { names: o && o.names });
    var projOf = function (k) {
      if (Object.prototype.hasOwnProperty.call(proj, k)) return optNum(proj[k]);
      var old = Object.keys(MY_PAY_WAS).filter(function (w) { return MY_PAY_WAS[w] === k && Object.prototype.hasOwnProperty.call(proj, w); })[0];
      return old ? optNum(proj[old]) : null;
    };
    var by = {};
    cats.forEach(function (c) {
      by[c.key] = { key: c.key, label: c.label, projected: projOf(c.key), credit: 0, debit: 0, cash: 0, total: 0, n: 0 };
    });
    entries.forEach(function (e) {
      var g = by[payCatOf(e && e.category)], a = num(e && e.amount);
      if (!g || !a) return;
      g[e.how === 'cash' ? 'cash' : e.how === 'debit' ? 'debit' : 'credit'] += a;
      g.total += a; g.n += 1;
    });
    var lines = cats.map(function (c) {
      var g = by[c.key];
      ['credit', 'debit', 'cash', 'total'].forEach(function (k) { g[k] = round(g[k] * 100) / 100; });
      return g;
    });
    var spent = round(lines.reduce(function (t, l) { return t + l.total; }, 0) * 100) / 100;
    var projected = round(lines.reduce(function (t, l) { return t + (l.projected == null ? 0 : l.projected); }, 0) * 100) / 100;
    return { lines: lines, spent: spent, projected: projected };
  }
  var MY_PAY_INCOME = [
    { key: 'weekly', label: 'Weekly pay' },
    { key: 'perdiem', label: 'Per diems' },
    { key: 'buyout', label: 'Buyouts' },
    { key: 'bonus', label: 'Bonus' },
    { key: 'other', label: 'Other' }
  ];
  function payIncome(book, payments) {
    var b = isObj(book) ? book : {};
    var by = {};
    MY_PAY_INCOME.forEach(function (c) { by[c.key] = { key: c.key, label: c.label, total: 0, n: 0 }; });
    var tour = { key: 'tour', label: 'Pay from the tour', total: 0, n: 0 };
    (Array.isArray(payments) ? payments : rows(payments)).forEach(function (p) {
      var a = num(p && p.amount);
      if (a) { tour.total += a; tour.n += 1; }
    });
    rows(b.income).forEach(function (e) {
      var g = by[e && e.category] || by.other, a = num(e && e.amount);
      if (!a) return;
      g.total += a; g.n += 1;
    });
    var lines = [tour].concat(MY_PAY_INCOME.map(function (c) { return by[c.key]; }));
    lines.forEach(function (l) { l.total = round(l.total * 100) / 100; });
    return { lines: lines, gross: round(lines.reduce(function (t, l) { return t + l.total; }, 0) * 100) / 100 };
  }
  function payBalanceSeries(book, payments, until) {
    var b = isObj(book) ? book : {};
    var inc = {}, out = {}, undated = { inc: 0, out: 0 };
    var add = function (map, d, a) {
      if (!a) return;
      if (parseDay(d)) map[d] = (map[d] || 0) + a; else undated[map === inc ? 'inc' : 'out'] += a;
    };
    (Array.isArray(payments) ? payments : rows(payments)).forEach(function (p) { add(inc, p && p.date, num(p && p.amount)); });
    rows(b.income).forEach(function (e) { add(inc, e.date, num(e.amount)); });
    rows(b.entries).forEach(function (e) { add(out, e.date, num(e.amount)); });
    var days = Object.keys(inc).concat(Object.keys(out)).filter(function (d, i, a) { return a.indexOf(d) === i; }).sort();
    if (!days.length) return [];
    var end = parseDay(until) && until > days[days.length - 1] ? until : days[days.length - 1];
    if (days.indexOf(end) < 0) days.push(end);
    days.unshift(addDays(days[0], -1));
    var ci = undated.inc, co = undated.out;
    return days.map(function (d) {
      ci += inc[d] || 0; co += out[d] || 0;
      return { date: d, income: round(ci * 100) / 100, spent: round(co * 100) / 100 };
    });
  }
  function payRunOf(doc, tour) {
    if (isPnlBook(doc) || (isStudioDoc(doc) && studioSpan(doc))) return doc;
    var like = { shows: {}, spanStart: tour.spanStart, spanEnd: tour.spanEnd, rehearsalStart: tour.rehearsalStart };
    if (parseDay(tour.first)) like.shows.a = { date: tour.first };
    if (parseDay(tour.last)) like.shows.b = { date: tour.last };
    return like;
  }
  function payStanding(info) {
    var i = isObj(info) ? info : {};
    var like = payRunOf(i.doc, isObj(i.tour) ? i.tour : {});
    var total = isObj(i.crew) ? crewPay(like, i.crew) : 0;
    var list = Array.isArray(i.payments) ? i.payments : rows(i.payments);
    var paid = round(list.reduce(function (t, p) { return t + num(p && p.amount); }, 0) * 100) / 100;
    return { total: round(total * 100) / 100, paid: paid, owed: Math.max(0, round((total - paid) * 100) / 100), onCrew: isObj(i.crew) };
  }
  var TOUR_FILLER = /\b(the|tour|tours|a|an|of|and|with|presents|leg|part|pt|run)\b/g;
  function tourKeyLoose(name) {
    return String(name || '').toLowerCase().replace(/[\u2019'".,:;!?()\[\]\-\u2013\u2014\/&+]/g, ' ')
      .replace(TOUR_FILLER, ' ').replace(/\s+/g, ' ').trim();
  }
  var TOUR_ROLES = ['headline', 'co-headline', 'support', 'festival'];
  function tourRole(r) { r = String(r || '').toLowerCase().trim(); return TOUR_ROLES.indexOf(r) >= 0 ? r : ''; }
  function dayOrMonth(s, asEnd) {
    s = String(s || '').trim();
    if (parseDay(s)) return { d: s, exact: true };
    if (/^\d{4}-\d{2}$/.test(s)) {
      if (!asEnd) return { d: s + '-01', exact: false };
      var d = new Date(Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)), 0));
      return { d: s + '-' + String(d.getUTCDate()).padStart(2, '0'), exact: false };
    }
    return null;
  }
  function daysApart(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
  function tourDate(d) {
    var out, marks;
    if (isObj(d)) {
      if (!parseDay(d.date)) return null;
      out = { date: d.date, city: String(d.city || '').trim(), venue: String(d.venue || '').trim() };
      marks = d.marks;
    } else {
      var parts = String(d || '').split('|').map(function (x) { return x.trim(); });
      if (!parseDay(parts[0])) return null;
      out = { date: parts[0], city: parts[1] || '', venue: parts[2] || '' };
      marks = parts[3];
    }
    marks = String(marks || '').replace(/[^#*†‡§¶^~+%♦✝✞]/g, '').slice(0, 12);
    if (marks) out.marks = marks;
    return out;
  }
  function unionLines(a, b, cap) {
    var out = [], seen = {};
    [].concat(Array.isArray(a) ? a : a ? [a] : [], Array.isArray(b) ? b : b ? [b] : []).forEach(function (x) {
      var s = String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 300);
      if (!s || seen[s.toLowerCase()] || out.length >= cap) return;
      seen[s.toLowerCase()] = true; out.push(s);
    });
    return out;
  }
  function actsOf(lineup) {
    return String(lineup || '').toLowerCase().split(/,|\band\b|&|\//).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; });
  }
  function sharesAct(a, b) {
    var x = actsOf(a), y = actsOf(b);
    return x.some(function (n) { return y.indexOf(n) >= 0; });
  }
  function madeUpName(n) { return /^(spring|summer|fall|autumn|winter|early|late|\d{4}|[a-z]+ \d{4})\b/i.test(String(n || '')); }
  function mergeTourCandidates(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (c) {
      if (!isObj(c)) return;
      var name = String(c.name || '').replace(/\s+/g, ' ').trim();
      var s0 = dayOrMonth(c.start, false), e0 = dayOrMonth(c.end, true);
      if (name.length < 2 || !s0 || !e0 || e0.d < s0.d) return;
      var start = s0.d, end = e0.d;
      var key = tourKeyLoose(name);
      if (!key) return;
      var role = tourRole(c.role);
      var dates = (Array.isArray(c.dates) ? c.dates : []).map(tourDate).filter(Boolean);
      var sources = (Array.isArray(c.sources) ? c.sources : c.source ? [c.source] : [])
        .map(String).filter(function (u) { return /^https:\/\//.test(u); });
      var lineup = String(c.lineup || '').replace(/\s+/g, ' ').trim();
      var legend = unionLines(c.legend, null, 40), skipped = unionLines(c.skipped, null, 200), printed = c.printed === true;
      var hit = null;
      out.forEach(function (o) {
        if (hit) return;
        var near = o.start <= end && start <= o.end || Math.abs(daysApart(o.end, start)) <= 120 || Math.abs(daysApart(end, o.start)) <= 120;
        if (o.key === key && near) hit = o;
        else if (o.start <= end && start <= o.end && o.role === role && sharesAct(o.lineup, lineup)) hit = o;
      });
      if (!hit) {
        var fresh = { key: key, name: name, role: role, start: start, end: end, startExact: s0.exact, endExact: e0.exact,
          region: String(c.region || '').trim(), lineup: lineup, dates: dates, sources: sources };
        if (legend.length) fresh.legend = legend;
        if (skipped.length) fresh.skipped = skipped;
        if (printed) fresh.printed = true;
        out.push(fresh);
        return;
      }
      if (s0.exact && !hit.startExact) { hit.start = start; hit.startExact = true; }
      else if (s0.exact === hit.startExact && start < hit.start) hit.start = start;
      if (e0.exact && !hit.endExact) { hit.end = end; hit.endExact = true; }
      else if (e0.exact === hit.endExact && end > hit.end) hit.end = end;
      if (madeUpName(hit.name) && !madeUpName(name)) { hit.name = name; hit.key = key; delete hit.printed; }
      if (printed && hit.key === key) hit.printed = true;
      if (legend.length) hit.legend = unionLines(hit.legend, legend, 40);
      if (skipped.length) hit.skipped = unionLines(hit.skipped, skipped, 200);
      if (lineup.length > hit.lineup.length) hit.lineup = lineup;
      if (!hit.region && c.region) hit.region = String(c.region).trim();
      var have = {};
      hit.dates.forEach(function (d) { have[d.date] = d; });
      dates.forEach(function (d) {
        if (!have[d.date]) { have[d.date] = d; hit.dates.push(d); }
        else if (d.marks && !have[d.date].marks) have[d.date].marks = d.marks;
      });
      sources.forEach(function (u) { if (hit.sources.indexOf(u) < 0 && hit.sources.length < 6) hit.sources.push(u); });
    });
    var byKey = {};
    out.forEach(function (o) { byKey[o.key] = (byKey[o.key] || 0) + 1; });
    out.forEach(function (o) {
      if (byKey[o.key] > 1 && !/\b(19|20)\d{2}\b/.test(o.name)) { o.name = o.name + ' ' + o.start.slice(0, 4); o.key = tourKeyLoose(o.name); delete o.printed; }
      o.dates.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
      delete o.startExact; delete o.endExact;
    });
    return out;
  }
  function hasLegendFor(text, name) {
    var nm = String(name || '').trim().replace(/^the\s+/i, '');
    if (nm.length < 2) return false;
    var act = nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    return new RegExp('[#*\u2020\u2021\u00a7\u00b6^~+%\u2666\u271d\u271e][^\\n]*' + act + '|\\(\\s*(?:(?:no|without)\\s+)?(?:the\\s+)?' + act, 'i')
      .test(String(text || ''));
  }
  var LABEL_WORDS = new RegExp('\\b(?:the|a|an|and|of|in|on|with|tour|tours|world|mini|club|clubs|arena|arenas|theatre|theater|headline|headlining' +
    '|co-headline|co-headlining|co|support|supporting|spring|summer|fall|autumn|winter|early|late|mid|north|south|east|west' +
    '|northeast|northwest|southeast|southwest|midwest|central|eastern|western|northern|southern|coast|american|america|americas' +
    '|us|usa|uk|britain|british|england|english|scotland|scottish|ireland|irish|wales|welsh|europe|european|eu' +
    '|scandinavia|scandinavian|nordic|asia|asian|japan|japanese|australia|australian|aus|new|zealand|nz|canada|canadian|mexico' +
    '|mexican|latin|brazil|germany|german|france|french|spain|spanish|italy|italian|russia|china|korea|philippines|india|africa' +
    '|african|middle|international|national|regional|global|holiday|christmas|acoustic|intimate|part|pt|ii|iii|iv' +
    '|[0-9]+(?:st|nd|rd|th)?|first|second|third)\\b', 'g');
  function labelName(name, lineup) {
    var s = String(name || '').toLowerCase();
    if (!s.trim()) return false;
    if (madeUpName(name)) return true;
    if (/\b(?:run|runs|shows|dates|gigs|leg|legs|stint|swing|trek|one-offs?|sideshows?|appearances?)\b/.test(s)) return true;
    if (/^(?:\S+\s+){0,4}?(?:tour|touring|tours|support|supporting|opening|dates?)\s+(?:with|for|alongside|behind)\b/.test(s)) return true;
    String(lineup || '').toLowerCase().split(/\s*(?:,|;|&|\/|\+|\band\b)\s*/).forEach(function (a) {
      a = a.replace(/\(.*?\)/g, '').trim();
      if (a.length >= 2) s = s.split(a).join(' ');
    });
    return s.replace(LABEL_WORDS, ' ').replace(/[^a-z]+/g, '') === '';
  }
  function billActs(lineup) {
    return actsOf(lineup).map(function (x) { return x.replace(/[(\[][^)\]]*[)\]]?/g, '').replace(/[^a-z0-9]+/g, ''); }).filter(Boolean);
  }
  function tourKnown(name, toursList, start, end, lineup) {
    var k = tourKeyLoose(name);
    var a = parseDay(start) ? start : '', b = parseDay(end) ? end : a;
    var mine = billActs(lineup);
    return !!k && (Array.isArray(toursList) ? toursList : []).some(function (t) {
      if (tourKeyLoose(t && t.name) !== k) return false;
      var ta = parseDay(t.first) ? t.first : '', tb = parseDay(t.last) ? t.last : ta;
      if (!a || !ta) return true;
      if (ta <= b && a <= tb) return true;
      var gap = Math.min(Math.abs(daysApart(tb, a)), Math.abs(daysApart(b, ta)));
      if (gap <= 120) return true;
      if (gap > 400) return false;
      if (!labelName(name, lineup)) return true;
      var theirs = billActs(t.lineup);
      return mine.length > 0 && mine.some(function (x) { return theirs.indexOf(x) >= 0; });
    });
  }
  function paragraphsAbout(text, name) {
    var nm = String(name || '').toLowerCase().trim();
    if (!nm) return '';
    var paras = String(text || '').split(/\n+/), keep = {}, idx = [];
    paras.forEach(function (p, i) {
      if (p.toLowerCase().indexOf(nm) < 0) return;
      [i - 1, i, i + 1].forEach(function (j) { if (j >= 0 && j < paras.length && !keep[j]) { keep[j] = true; idx.push(j); } });
    });
    return idx.sort(function (a, b) { return a - b; }).map(function (i) { return paras[i].trim(); }).filter(Boolean).join('\n').slice(0, 6000);
  }
  function parseCsv(text) {
    var s = String(text || '').replace(/^﻿/, '');
    var sep = (s.split('\n')[0] || '').indexOf('\t') >= 0 ? '\t' : ',';
    var rows = [], row = [], cell = '', q = false, i, ch;
    var keep = function () { row.push(cell); cell = ''; if (row.some(function (c) { return c.trim() !== ''; })) rows.push(row); row = []; };
    for (i = 0; i < s.length; i++) {
      ch = s[i];
      if (q) {
        if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === sep) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; keep(); }
      else cell += ch;
    }
    keep();
    return rows;
  }
  var MONTH_NO = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  function readDay(s) {
    s = String(s || '').trim().replace(/^(mon|tue|wed|thu|fri|sat|sun)[a-z]*,?\s+/i, '');
    var m, y, mo, d;
    if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/.exec(s))) { mo = MONTH_NO[m[1].slice(0, 3).toLowerCase()]; d = +m[2]; y = +m[3]; }
    else if ((m = /^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})/.exec(s))) { d = +m[1]; mo = MONTH_NO[m[2].slice(0, 3).toLowerCase()]; y = +m[3]; }
    else if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(s))) { mo = +m[1]; d = +m[2]; y = +m[3]; if (y < 100) y += 2000; }
    else return '';
    if (!mo || !d || !y) return '';
    var out = y + '-' + pad(mo) + '-' + pad(d);
    return parseDay(out) ? out : '';
  }
  var CONCERT_COLS = {
    date: /^(date|day|event ?date|show ?date|concert ?date|datetime|start ?date|start)$/i,
    title: /^(concert|title|tour|tour ?title|tour ?name|concert ?title|concert ?title ?(or|\/) ?tour ?title|event|event ?name|event ?title|name)$/i,
    bands: /^(bands?|artists?|line-?up|acts|performers?|with|support(ing)?|bill|other ?bands|bands? on the bill)$/i,
    venue: /^(venue|venue ?name|place|location ?name)$/i,
    city: /^(city|town)$/i, state: /^(state|region|province|state ?(\/|or) ?province|county)$/i, country: /^(country|nation)$/i,
    location: /^(location|where|city, ?state, ?country|city ?\/ ?state ?\/ ?country|address)$/i
  };
  function concertColumns(header) {
    var cols = {}, h = (Array.isArray(header) ? header : []).map(function (c) { return String(c || '').replace(/[_\s]+/g, ' ').trim(); });
    Object.keys(CONCERT_COLS).forEach(function (k) {
      h.forEach(function (c, i) { if (cols[k] == null && CONCERT_COLS[k].test(c)) cols[k] = i; });
    });
    return cols.date != null && (cols.venue != null || cols.location != null || cols.city != null) ? cols : null;
  }
  function concertRows(rows) {
    if (!Array.isArray(rows) || rows.length < 2) return null;
    var cols = concertColumns(rows[0]);
    if (!cols) return null;
    var get = function (r, k) { return cols[k] == null ? '' : String(r[cols[k]] || '').replace(/\s+/g, ' ').trim(); };
    var out = [];
    rows.slice(1).forEach(function (r) {
      var date = readDay(get(r, 'date'));
      if (!date) return;
      var where = get(r, 'location') || [get(r, 'city'), get(r, 'state'), get(r, 'country')].filter(Boolean).join(', ');
      out.push({ date: date, title: get(r, 'title'), bands: get(r, 'bands'), venue: get(r, 'venue'), where: where });
    });
    return out;
  }
  function concertItems(list, actName) {
    var me = String(actName || '').toLowerCase().trim();
    var items = {}, order = [];
    (Array.isArray(list) ? list : []).forEach(function (r) {
      if (!parseDay(r.date)) return;
      var parts = String(r.title || '').split(/\s+\/\s+/).map(function (p) { return p.trim(); }).filter(Boolean);
      var tour = parts.length ? parts[parts.length - 1] : '';
      if (tour && String(r.bands || '').toLowerCase().indexOf(tour.toLowerCase()) >= 0 && parts.length === 1) tour = '';
      var key = (tour ? tourKeyLoose(tour) : '') + '|' + r.date.slice(0, 4);
      var it = items[key];
      if (!it) { it = items[key] = { name: tour, role: '', start: r.date, end: r.date, region: '', acts: {}, dates: [], seen: {} }; order.push(key); }
      if (r.date < it.start) it.start = r.date;
      if (r.date > it.end) it.end = r.date;
      if (!it.seen[r.date]) { it.seen[r.date] = true; it.dates.push(r.date + ' | ' + String(r.where || '').trim() + ' | ' + String(r.venue || '').trim()); }
      String(r.bands || '').split(/\s*\/\s*|\s*,\s*|\s*;\s*/).forEach(function (b) {
        b = b.trim(); if (!b || b.toLowerCase() === me) return;
        it.acts[b] = (it.acts[b] || 0) + 1;
      });
    });
    return order.map(function (k) {
      var it = items[k];
      var lineup = it.name ? Object.keys(it.acts).sort(function (a, b) { return it.acts[b] - it.acts[a] || a.localeCompare(b); }).slice(0, 6).join(', ') : '';
      it.dates.sort();
      return { name: it.name, role: '', start: it.start, end: it.end, region: '', lineup: lineup, dates: it.dates, sources: [] };
    });
  }
  function wikiText(t) {
    return String(t || '')
      .replace(/\{\{dts\|([^}|]*)[^}]*\}\}/g, '$1')
      .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
      .replace(/(?:row|col)span="?\d+"?\s*\|/g, '')
      .replace(/style="[^"]*"\s*\|?/g, '')
      .replace(/<ref[^>]*\/>|<ref[^>]*>[\s\S]*?<\/ref>/g, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/'{2,3}/g, '');
  }
  function wikiCut(wt, name) {
    var t = wikiText(wt), lo = String(name || '').toLowerCase().trim(), out = '', start = 0;
    if (!lo) return '';
    while (start < t.length && out.length < 9000) {
      var i = t.toLowerCase().indexOf(lo, start);
      if (i < 0) break;
      out += (out ? '\n…\n' : '') + t.slice(Math.max(0, i - 300), i + 4000);
      start = i + 4000;
    }
    return out.slice(0, 9000);
  }
  function etaText(sec) {
    sec = num(sec);
    if (sec <= 0) return '';
    if (sec < 90) return 'Almost done.';
    var min = Math.ceil(sec / 60);
    if (min <= 10) return 'Come back in ~' + min + ' min.';
    if (min < 60) return 'Come back in ~' + Math.ceil(min / 5) * 5 + ' min.';
    var hrs = Math.max(1, Math.round(min / 60));
    return 'Come back in ~' + (hrs === 1 ? 'an hour.' : hrs + ' hours.');
  }
  function commissionBase(rule, incomeBy) {
    var b = isObj(rule) && isObj(rule.base) ? rule.base : null;
    if (!b || !isObj(incomeBy)) return null;
    return INCOME_FIELDS.reduce(function (t, f) {
      return t + (b[f.key] ? num(incomeBy[f.key]) : 0);
    }, 0);
  }
  function commissionBaseLabel(rule) {
    var b = isObj(rule) && isObj(rule.base) ? rule.base : {};
    var on = INCOME_FIELDS.filter(function (f) { return b[f.key]; });
    if (!on.length) return 'nothing yet';
    if (on.length === INCOME_FIELDS.length) return 'all income';
    return on.map(function (f) {
      return f.key === 'guarantee' ? 'guarantees' : f.label.toLowerCase();
    }).join(' + ');
  }
  function commissionLine(line, rule, income, guarantees, incomeBy) {
    if (rule.mode !== 'pct') return num(rule.value);
    var basis = commissionBase(rule, incomeBy);
    if (basis == null) basis = line.basis === 'guarantee' ? guarantees : income;
    return (num(rule.value) / 100) * basis;
  }
  function agencyAdvance(shows) {
    return (shows || []).filter(function (s) { return s && s.guaranteePaidBy === 'agency'; }).map(function (s) {
      return { showId: s.id, city: s.city || 'Show', date: s.date || '',
        amount: round(num(isObj(s.income) ? s.income.guarantee : 0) * 100) / 100 };
    }).filter(function (x) { return x.amount > 0; });
  }
  function showCancelled(show) { return !!show && show.cancelled === true; }
  function cancelledCounts(show) {
    return !showCancelled(show) || show.guaranteePaidBy === 'agency' || show.guaranteeReceived === true;
  }
  function agentWholeTour(tour, c) {
    var all = rows(tour && tour.shows).filter(function (s) { return parseDay(s.date) && cancelledCounts(s); });
    var shows = c && Array.isArray(c.shows) ? c.shows : rows(tour && tour.shows);
    var held = agencyAdvance(shows).reduce(function (t, x) { return t + x.amount; }, 0);
    var kept = shows.reduce(function (t, s) { return t + guaranteeKept(s, 'agent'); }, 0);
    var by = {};
    INCOME_FIELDS.forEach(function (f) { by[f.key] = 0; });
    var complete = all.length > 0;
    all.forEach(function (s) {
      var inc = isObj(s.income) ? s.income : {};
      if (!(num(inc.guarantee) > 0) && s.guaranteeNone !== true) complete = false;
      INCOME_FIELDS.forEach(function (f) {
        by[f.key] += f.key === 'guarantee' ? guaranteeTotal(s) : f.key === 'buyouts' ? buyoutIncome(s)
          : f.key === 'merch' ? incomeOf(s, 'merch') : num(inc[f.key]);
      });
    });
    var income = INCOME_FIELDS.reduce(function (t, f) { return t + by[f.key]; }, 0);
    var rule = normCommission(tour && tour.commission).agent;
    var line = COMMISSION_LINES.filter(function (l) { return l.key === 'agent'; })[0];
    var whole = round(commissionLine(line, rule, income, by.guarantee, by) * 100) / 100;
    var has = round((held + kept) * 100) / 100;
    return {
      held: round(held * 100) / 100, kept: round(kept * 100) / 100, has: has, whole: whole, complete: complete,
      pct: rule.mode === 'pct' ? num(rule.value) : null,
      owesBack: complete && num(rule.value) > 0 && has > whole + 0.005 ? round((has - whole) * 100) / 100 : 0
    };
  }
  function commissionTotal(commission, income, guarantees, incomeBy) {
    var c = normCommission(commission);
    return commissionLines(c).reduce(function (t, line) {
      return t + commissionLine(line, c[line.key], income, guarantees, incomeBy);
    }, 0);
  }
  function cardDebts(tour) {
    return rows(tour && tour.debts).filter(function (d) { return d.kind === 'card'; });
  }
  function otherDebts(tour) {
    return rows(tour && tour.debts).filter(function (d) { return d.kind !== 'card'; });
  }
  function cardMoved(card, tour, upTo) {
    if (!card || !isObj(card.feed) || !parseDay(card.cutoff)) return 0;
    var inside = function (d) { return d && d <= card.cutoff && (!upTo || d <= upTo); };
    var moved = rows(tour && tour.charges).reduce(function (t, ch) {
      if (ch.accounted || !ch.category || ch.account !== card.feed.name) return t;
      return inside(ch.posted || ch.date) ? t + num(ch.amount) : t;
    }, 0);
    var away = isObj(tour && tour.cardAway) ? tour.cardAway : {};
    Object.keys(away).forEach(function (k) {
      var a = away[k];
      if (isObj(a) && a.account === card.feed.name && inside(a.posted || a.date)) moved += num(a.amount);
    });
    return moved;
  }
  function cardPaidOff(card) {
    var p = isObj(card && card.payments) ? card.payments : {};
    return round(Object.keys(p).reduce(function (t, k) { return t + num(p[k] && p[k].amount); }, 0) * 100) / 100;
  }
  function cardSummary(card, tour, upTo) {
    var bd = isObj(card.breakdown) ? card.breakdown : {};
    var accounted = cardMoved(card, tour, upTo);
    TYPED_CATEGORIES.forEach(function (c) { accounted += num(bd[c.key]); });
    var balance = num(card.amount);
    var paidOff = cardPaidOff(card);
    return {
      id: card.id, label: card.label || 'Card', balance: balance, feed: isObj(card.feed),
      accounted: Math.min(accounted, balance),
      remainder: Math.max(0, balance - accounted),
      over: Math.max(0, accounted - balance),
      paidOff: paidOff,
      owed: isObj(card.owedNow) && card.owedNow.amount != null ? Math.max(0, round(num(card.owedNow.amount) * 100) / 100)
        : Math.max(0, round((balance - paidOff) * 100) / 100)
    };
  }
  function cardPaidDetail(tour, upTo) {
    var out = {};
    cardDebts(tour).forEach(function (card) {
      var s = cardSummary(card, tour, upTo);
      var bd = isObj(card.breakdown) ? card.breakdown : {};
      TYPED_CATEGORIES.forEach(function (c) {
        var v = num(bd[c.key]);
        if (v > 0) (out[c.key] = out[c.key] || []).push({ label: s.label, amount: v });
      });
      if (s.remainder > 0 || s.feed) {
        var k = s.feed ? 'card' : 'misc';
        (out[k] = out[k] || []).push({ label: s.label, amount: s.remainder, leftover: true,
          feed: s.feed, balance: s.balance, paidOff: s.paidOff, owed: s.owed });
      }
    });
    return out;
  }
  function tourStart(tour) {
    var d = rows(tour && tour.shows).map(function (s) { return s.date; }).filter(parseDay).sort();
    if (!d.length) return null;
    return parseDay(tour.spanStart) && tour.spanStart < d[0] ? tour.spanStart : d[0];
  }
  function tourEnd(tour) {
    var d = rows(tour && tour.shows).map(function (s) { return s.date; }).filter(parseDay).sort();
    if (!d.length) return null;
    var last = d[d.length - 1];
    return parseDay(tour.spanEnd) && tour.spanEnd > last ? tour.spanEnd : last;
  }
  function tourLiveOnGreenroom(tour, today) {
    var start = tourStart(tour);
    if (!start) return false;
    var day = parseDay(today) ? today : tourToday(Date.now() + ROLLOVER_HOURS * 3600e3, 'America/Los_Angeles');
    return start <= day;
  }
  function daysLeftOnTour(tour, today) {
    var d = rows(tour && tour.shows).map(function (s) { return s.date; }).filter(parseDay).sort();
    var start = tourStart(tour);
    if (!start || !d.length) return null;
    var day = parseDay(today) ? today : tourToday();
    if (day < start) return null;
    var n = daysBetween(day, addDays(d[d.length - 1], 1));
    return n >= 1 ? n : null;
  }
  var DAY_KINDS = ['off', 'travel', 'rehearsal'];
  function keptDayKind(tour, date) {
    var off = tour && isObj(tour.offDays) && isObj(tour.offDays[date]) ? tour.offDays[date] : null;
    return off && DAY_KINDS.indexOf(off.kind) >= 0 ? off.kind : null;
  }
  function tourDaySpan(tour) {
    var d = rows(tour && tour.shows).map(function (s) { return s.date; }).filter(parseDay).sort();
    if (!d.length) return null;
    var from = d[0], to = d[d.length - 1];
    if (parseDay(tour.spanStart) && tour.spanStart < from) from = tour.spanStart;
    if (parseDay(tour.spanEnd) && tour.spanEnd > to) to = tour.spanEnd;
    if (parseDay(tour.rehearsalStart) && tour.rehearsalStart < from) from = tour.rehearsalStart;
    Object.keys(isObj(tour.offDays) ? tour.offDays : {}).forEach(function (k) {
      if (!parseDay(k) || !keptDayKind(tour, k)) return;
      if (k < from) from = k;
      if (k > to) to = k;
    });
    return { from: from, to: to };
  }
  function dayKind(tour, date) {
    if (!parseDay(date)) return null;
    var span = tourDaySpan(tour);
    if (!span || date < span.from || date > span.to) return null;
    var d = rows(tour.shows).map(function (s) { return s.date; }).filter(parseDay).sort();
    if (d.indexOf(date) >= 0) return 'show';
    var kept = keptDayKind(tour, date);
    if (kept) return kept;
    if (parseDay(tour.rehearsalStart) && parseDay(tour.rehearsalEnd) && date >= tour.rehearsalStart && date <= tour.rehearsalEnd) return 'rehearsal';
    return date < d[0] || date > d[d.length - 1] ? 'travel' : 'off';
  }
  function dayKindPatch(tour, date, kind) {
    if (DAY_KINDS.indexOf(kind) < 0 || !isObj(tour) || !parseDay(date)) return null;
    if (!tourDaySpan(tour)) return null;
    if (dayKind(tour, date) === 'show' || keptDayKind(tour, date) === kind) return null;
    var patch = { offDays: {} };
    patch.offDays[date] = { kind: kind };
    return patch;
  }
  var SHOW_DAYS_REACH = 30;
  function isShowDoc(t) { return !!(isObj(t) && t.kind === 'show'); }
  function showDocName(date) { return parseDay(date) ? 'Show \u00b7 ' + sumDay(date, true) : 'Show'; }
  function showDocDays(date, days) {
    if (!parseDay(date)) return [];
    var by = {};
    (Array.isArray(days) ? days : []).forEach(function (x) {
      if (!isObj(x) || !parseDay(x.date) || x.date === date || (x.kind !== 'travel' && x.kind !== 'rehearsal')) return;
      if (Math.abs(daysBetween(date, x.date)) > SHOW_DAYS_REACH) return;
      by[x.date] = x.kind;
    });
    return Object.keys(by).sort().map(function (d) { return { date: d, kind: by[d] }; });
  }
  function showDoc(o) {
    o = isObj(o) ? o : {};
    if (!parseDay(o.date)) return null;
    var date = o.date, now = typeof o.now === 'number' ? o.now : Date.now();
    var shows = {};
    shows[String(o.showId || 'show')] = { date: date, city: String(o.city || '').trim(), venue: String(o.venue || '').trim(),
      income: emptyIncome(), loggedAt: null, createdAt: now };
    var doc = { kind: 'show', name: showDocName(date), artist: String(o.artist || '').trim(), createdAt: now, setupDone: true,
      setupStep: 5, expenses: emptyExpenses(), commission: emptyCommission(), crew: {}, debts: {}, shows: shows, extras: {},
      charges: {}, imports: {} };
    if (o.artistId) doc.artistId = String(o.artistId);
    var days = showDocDays(date, o.days);
    if (!days.length) return doc;
    var kept = {};
    days.forEach(function (x) { kept[x.date] = x.kind; });
    var from = days[0].date < date ? days[0].date : date, to = days[days.length - 1].date > date ? days[days.length - 1].date : date;
    doc.offDays = {};
    for (var d = from, n = 0; d <= to && n <= 2 * SHOW_DAYS_REACH + 1; d = addDays(d, 1), n += 1) {
      if (d !== date) doc.offDays[d] = { kind: kept[d] || 'off' };
    }
    if (from < date) doc.spanStart = from;
    if (to > date) doc.spanEnd = to;
    var firstReh = days.filter(function (x) { return x.kind === 'rehearsal' && x.date < date; })[0];
    if (firstReh) doc.rehearsalStart = firstReh.date;
    return doc;
  }
  function showDocLogged(t) {
    var off = isObj(t) && isObj(t.offDays) ? t.offDays : {};
    return Object.keys(off).sort().map(function (d) { return { date: d, kind: keptDayKind(t, d) }; })
      .filter(function (x) { return x.kind === 'travel' || x.kind === 'rehearsal'; });
  }
  function showDaysPatch(t, days, date) {
    var s = rows(isObj(t) ? t.shows : null)[0];
    if (!s || !parseDay(s.date)) return null;
    var on = parseDay(date) ? date : s.date;
    var base = showDoc({ date: s.date, days: showDocLogged(t) }), made = showDoc({ date: on, days: days });
    var was = base.offDays || {}, want = made.offDays || {}, had = isObj(t.offDays) ? t.offDays : {};
    var listed = {};
    showDocDays(on, days).forEach(function (x) { listed[x.date] = true; });
    var theirs = function (d) {
      return (parseDay(t.spanStart) && t.spanStart !== (base.spanStart || null) && d >= t.spanStart && d < on) ||
        (parseDay(t.spanEnd) && t.spanEnd !== (base.spanEnd || null) && d > on && d <= t.spanEnd) ||
        (parseDay(t.rehearsalStart) && parseDay(t.rehearsalEnd) && d >= t.rehearsalStart && d <= t.rehearsalEnd);
    };
    var patch = {}, off = {};
    Object.keys(was).concat(Object.keys(want)).sort().forEach(function (d, i, all) {
      if (all[i - 1] === d) return;
      var b = was[d] ? was[d].kind : null, m = want[d] ? want[d].kind : null, k = keptDayKind(t, d);
      if (b === m || k === m) return;
      if (!m) {
        if (k && k === b && Object.keys(had[d]).every(function (x) { return x === 'kind'; })) off[d] = null;
      } else if (listed[d] || (k ? k === b : !theirs(d))) off[d] = { kind: m };
    });
    if (Object.keys(off).length) patch.offDays = off;
    ['spanStart', 'spanEnd'].forEach(function (key) {
      var b = base[key] || null, m = made[key] || null, cur = t[key] || null;
      if (b === m) return;
      if (cur === b) patch[key] = m;
      else if (m && (key === 'spanStart' ? m < (parseDay(cur) ? cur : on) : m > (parseDay(cur) ? cur : on))) patch[key] = m;
    });
    var r = made.rehearsalStart || null;
    if ((base.rehearsalStart || null) !== r && (t.rehearsalStart || null) === (base.rehearsalStart || null) && !parseDay(t.rehearsalEnd)) patch.rehearsalStart = r;
    return patch;
  }
  var STUDIO_MAX_DAYS = 120;
  var STUDIO_CATS = ['Mixing', 'Mastering', 'Gear rental'];
  var STUDIO_TOUR_ONLY = ['bus', 'production', 'merch', 'merchTips', 'offdebt', 'utilities', DAY_BY_DAY];
  function isStudioDay(x) { return isObj(x) && x.kind === 'studio'; }
  function isStudioDoc(t) {
    if (!isObj(t)) return false;
    if (t.kind === 'studio') return true;
    if (t.kind) return false;
    var off = isObj(t.offDays) ? t.offDays : {};
    return Object.keys(off).some(function (d) { return !!parseDay(d) && isStudioDay(off[d]); });
  }
  function studioDays(t) {
    if (!isStudioDoc(t)) return [];
    var off = isObj(t.offDays) ? t.offDays : {};
    return Object.keys(off).filter(function (d) { return !!parseDay(d) && isStudioDay(off[d]); }).sort();
  }
  function studioSpan(t) {
    var d = studioDays(t);
    return d.length ? { from: d[0], to: d[d.length - 1] } : null;
  }
  function studioInfo(t) {
    var d = studioDays(t);
    if (!d.length) return null;
    var x = t.offDays[d[0]];
    return { place: studioClip(x.place), city: studioClip(x.city), start: cleanTime(x.start), end: cleanTime(x.end),
      from: d[0], to: d[d.length - 1] };
  }
  function studioClip(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 80); }
  function studioCheck(o) {
    o = isObj(o) ? o : {};
    if (!parseDay(o.from)) return 'Pick the first day';
    var to = parseDay(o.to) ? o.to : o.from;
    if (to < o.from) return 'The last day is before the first day';
    if (daysBetween(o.from, to) + 1 > STUDIO_MAX_DAYS) return 'Keep it to ' + STUDIO_MAX_DAYS + ' days or fewer';
    return '';
  }
  function studioDayMap(o) {
    if (studioCheck(o)) return null;
    var to = parseDay(o.to) ? o.to : o.from, out = {};
    for (var d = o.from, n = 0; d <= to && n < STUDIO_MAX_DAYS; d = addDays(d, 1), n += 1) {
      out[d] = { kind: 'studio', place: studioClip(o.place), city: studioClip(o.city), start: cleanTime(o.start), end: cleanTime(o.end) };
    }
    return out;
  }
  function studioDoc(o) {
    o = isObj(o) ? o : {};
    var days = studioDayMap(o);
    if (!days) return null;
    var cats = {};
    STUDIO_CATS.forEach(function (label) { cats[slugCategory(label)] = label; });
    var doc = { kind: 'studio', name: studioClip(o.name), artist: String(o.artist || '').trim(),
      createdAt: typeof o.now === 'number' ? o.now : Date.now(), setupDone: true, setupStep: 5,
      expenses: emptyExpenses(), commission: emptyCommission(), crew: {}, debts: {}, shows: {}, extras: {}, charges: {}, imports: {},
      extraCats: cats, offDays: days };
    if (o.artistId) doc.artistId = String(o.artistId);
    return doc;
  }
  function studioEditPatch(t, o, keepLog) {
    var days = studioDayMap(o);
    if (!days || !isStudioDoc(t)) return null;
    var patch = { name: studioClip(o && o.name), offDays: {} }, had = studioSpan(t), keys = Object.keys(days).sort();
    studioDays(t).forEach(function (d) { if (!days[d]) patch.offDays[d] = null; });
    keys.forEach(function (d) { patch.offDays[d] = days[d]; });
    var log = isObj(t.cardLog) ? t.cardLog : null, move = {};
    if (log && had && !keepLog) {
      if (log.from === had.from && keys[0] !== had.from) move.from = keys[0];
      if (log.to === had.to && keys[keys.length - 1] !== had.to) move.to = keys[keys.length - 1];
    }
    if (Object.keys(move).length) patch.cardLog = move;
    return patch;
  }
  function studioBookName(t) {
    var si = studioInfo(t), n = studioClip(t && t.name) || (si && si.place) || '';
    return n ? n + ' (studio time)' : 'Studio time';
  }
  function studioSpanWords(a, b, noYear) {
    if (!parseDay(a)) return '';
    if (!parseDay(b) || b <= a) return sumDay(a, noYear);
    var sameYear = a.slice(0, 4) === b.slice(0, 4), sameMonth = sameYear && a.slice(5, 7) === b.slice(5, 7);
    var end = sameMonth ? String(Number(b.slice(8, 10))) : sumDay(b, true);
    if (noYear) return sumDay(a, true) + ' to ' + end;
    return sameYear ? sumDay(a, true) + ' to ' + end + ', ' + b.slice(0, 4) : sumDay(a) + ' to ' + sumDay(b);
  }
  function studioTimeWords(start, end) {
    var a = cleanTime(start), b = cleanTime(end);
    return a && b ? a + ' to ' + b : (a || b);
  }
  function clockMins(v) {
    var p = splitTime(v);
    if (!p.ampm || !/^\d{1,2}:\d{2}$/.test(p.main)) return null;
    var hm = p.main.split(':');
    return ((+hm[0]) % 12 + (p.ampm === 'PM' ? 12 : 0)) * 60 + (+hm[1]);
  }
  function studioHomeLines(entries, date) {
    var out = [];
    if (!parseDay(date)) return out;
    (Array.isArray(entries) ? entries : []).forEach(function (e) {
      var t = Array.isArray(e) ? e[1] : null;
      if (!isStudioDoc(t) || t.deletedAt) return;
      var x = isObj(t.offDays) ? t.offDays[date] : null;
      if (!isStudioDay(x)) return;
      var a = clockMins(x.start), b = clockMins(x.end), place = studioClip(x.place);
      out.push({ id: String(e[0]), title: 'Studio' + (place ? ' · ' + place : ''), sub: studioClip(x.city),
        time: a == null ? '' : homeTime(a), mins: a != null && b != null ? ((b - a + 1440) % 1440) : 0 });
    });
    return out;
  }
  var PNL_BOOK_NAME_MAX = 80;
  function isPnlDoc(t) { return isObj(t) && t.kind === 'pnl'; }
  function pnlBookName(v) { return pnlWord(v, PNL_BOOK_NAME_MAX); }
  function pnlBookCheck(o) {
    o = isObj(o) ? o : {};
    if (!pnlBookName(o.name)) return 'Give the P&L a name';
    var from = parseDay(o.from) ? o.from : '', to = parseDay(o.to) ? o.to : '';
    if (to && !from) return 'Pick the first day';
    if (from && to && to < from) return 'The last day is before the first day';
    return '';
  }
  function pnlBookDoc(o) {
    o = isObj(o) ? o : {};
    if (pnlBookCheck(o)) return null;
    var doc = { kind: 'pnl', name: pnlBookName(o.name), artist: String(o.artist || '').trim(),
      createdAt: typeof o.now === 'number' ? o.now : Date.now(), setupDone: true, setupStep: 5, pnl: pnlClean(o.pnl) };
    if (o.artistId) doc.artistId = String(o.artistId);
    if (parseDay(o.from)) doc.pnlFrom = o.from;
    if (parseDay(o.to)) doc.pnlTo = o.to;
    return doc;
  }
  function pnlBookPatch(was, o) {
    o = isObj(o) ? o : {};
    if (!isPnlDoc(was) || pnlBookCheck(o)) return null;
    var a = pnlClean(was.pnl), b = pnlClean(o.pnl), p = {}, out = {};
    var same = function (x, y) { return JSON.stringify(x === undefined ? null : x) === JSON.stringify(y === undefined ? null : y); };
    ['shows', 'days', 'people', 'slot', 'vehicle', 'other', 'nights', 'from'].forEach(function (k) {
      if (!same(a[k], b[k])) p[k] = pnlHas(b, k) ? b[k] : null;
    });
    ['income', 'lines'].forEach(function (k) {
      var m = {};
      Object.keys(a[k]).concat(Object.keys(b[k])).forEach(function (x) { if (!same(a[k][x], b[k][x])) m[x] = pnlHas(b[k], x) ? b[k][x] : null; });
      if (Object.keys(m).length) p[k] = m;
    });
    if (Object.keys(p).length) out.pnl = p;
    var name = pnlBookName(o.name), from = parseDay(o.from) ? o.from : null, to = parseDay(o.to) ? o.to : null;
    if (name !== pnlBookName(was.name)) out.name = name;
    if (o.pnlFor !== undefined && !String(was.artist || '').trim() && pnlForName(o.pnlFor) !== pnlFor(was)) out.pnlFor = pnlForName(o.pnlFor);
    if (from !== (parseDay(was.pnlFrom) ? was.pnlFrom : null)) out.pnlFrom = from;
    if (to !== (parseDay(was.pnlTo) ? was.pnlTo : null)) out.pnlTo = to;
    return out;
  }
  function pnlBookClash(was, now, patch) {
    if (!isPnlDoc(was) || !isPnlDoc(now) || now.deletedAt) return true;
    patch = isObj(patch) ? patch : {};
    var same = function (x, y) { return JSON.stringify(x === undefined ? null : x) === JSON.stringify(y === undefined ? null : y); };
    if ('name' in patch && pnlBookName(was.name) !== pnlBookName(now.name)) return true;
    if ('pnlFor' in patch && pnlFor(was) !== pnlFor(now)) return true;
    var day = function (v) { return parseDay(v) ? v : null; };
    if ('pnlFrom' in patch && day(was.pnlFrom) !== day(now.pnlFrom)) return true;
    if ('pnlTo' in patch && day(was.pnlTo) !== day(now.pnlTo)) return true;
    if (!isObj(patch.pnl)) return false;
    var a = pnlClean(was.pnl), b = pnlClean(now.pnl);
    return Object.keys(patch.pnl).some(function (k) {
      if (k === 'income' || k === 'lines') return Object.keys(patch.pnl[k]).some(function (x) { return !same(a[k][x], b[k][x]); });
      return !same(a[k], b[k]);
    });
  }
  function pnlEnds(t) {
    if (pnlType(t) === 'studio') { var d = pnlBookDates(t); return { from: d[0] || '', to: d[d.length - 1] || '' }; }
    return { from: isObj(t) && parseDay(t.pnlFrom) ? t.pnlFrom : '', to: isObj(t) && parseDay(t.pnlTo) ? t.pnlTo : '' };
  }
  function pnlBookYear(t) {
    if (!isPnlDoc(t)) return '';
    var e = pnlEnds(t);
    if (e.from) return e.from.slice(0, 4);
    if (e.to) return e.to.slice(0, 4);
    return typeof t.createdAt === 'number' && isFinite(t.createdAt) ? String(new Date(t.createdAt).getFullYear()) : '';
  }
  function pnlBookWhen(t) {
    var e = pnlEnds(t);
    if (!isPnlDoc(t) || !e.from) return '';
    return studioSpanWords(e.from, e.to || e.from);
  }
  function pnlBookSummary(t) {
    var x = isObj(t) ? t : {};
    if (isPnlBook(x)) {
      var bm = tourSummary(x), played = pnlBookShows(x).length, old = pnlOldTyped(x);
      bm.kind = 'pnl'; bm.kicker = 'P&L'; bm.title = pnlBookName(x.name) || 'Untitled P&L';
      bm.sub = [String(x.artist || '').trim(), pnlTypeLabel(pnlType(x)), pnlKindWhen(x), played ? sumPlural(played, 'show') : ''].filter(Boolean).join(' \u00b7 ');
      if (old) {
        var oLines = old.income.map(function (l) { return sumLine('Came in: ' + l.label, l.amount); })
          .concat(old.out.map(function (l) { return sumLine('Went out: ' + l.label, l.amount); }));
        bm.sections.push({ key: 'older', title: 'Typed on an older version of Greenroom', lines: oLines,
          total: { label: 'Net of what was typed there', amount: old.total.net }, notes: ['Not in this P&L\u2019s totals: it may be the same money typed again here.'] });
        (bm.sheets || []).push({ name: 'Typed on an older version', rows: [['Line', 'Amount']].concat(oLines.map(function (l) { return [l.label, l.amount]; }), [['NET', old.total.net]]) });
      }
      return bm;
    }
    var d = pnlClean(x.pnl), tot = pnlTotals(d), inc = d.income;
    var label = {};
    PNL_INCOME.concat(PNL_OUT, PNL_EXTRA, PNL_MORE).forEach(function (l) { if (!pnlHas(label, l[0])) label[l[0]] = l[1]; });
    var top = PNL_INCOME.slice(0, PNL_INCOME_TOP).map(function (l) {
      var v = pnlBox(d, l[0]);
      return v == null ? null : sumLine(l[1], v);
    }).filter(Boolean);
    var more = PNL_INCOME.slice(PNL_INCOME_TOP).filter(function (l) { return inc[l[0]] != null; }).map(function (l) { return sumLine(l[1], inc[l[0]]); });
    var known = PNL_OUT.concat(PNL_EXTRA, PNL_MORE), knownKeys = known.map(function (l) { return l[0]; });
    var out = known.filter(function (l) { return d.lines[l[0]] != null; }).map(function (l) { return sumLine(l[1], d.lines[l[0]]); })
      .concat(Object.keys(d.lines).filter(function (k) { return knownKeys.indexOf(k) < 0; }).sort()
        .map(function (k) { return sumLine(extraCatLabel(k), d.lines[k]); }))
      .concat(d.other.map(function (o) { return sumLine(o.label || 'Other', o.amount); }));
    var sections = [{ key: 'in', title: 'Came in', lines: top, total: { label: 'Guarantees and merch', amount: sumTotal(top) }, notes: [] }];
    if (more.length) sections.push({ key: 'more', title: 'Additional income', lines: more, total: { label: 'Additional income', amount: sumTotal(more) }, notes: [] });
    sections.push({ key: 'out', title: 'Went out', lines: out, total: { label: 'Total out', amount: tot.out }, notes: [] });
    var shows = d.shows ? sumPlural(d.shows, 'show') : '';
    var notes = [finishWords(x.finish).status, 'Typed by hand. Nothing here comes from a bank or a card.', TAX_NOTE];
    var rowsOut = [['Section', 'Line', 'Amount']];
    sections.forEach(function (s) {
      s.lines.forEach(function (l) { rowsOut.push([s.title, l.label, l.amount]); });
      rowsOut.push([s.title, 'TOTAL ' + s.total.label.toUpperCase(), s.total.amount]);
    });
    rowsOut.push(['', 'NET', tot.net]);
    return {
      kind: 'pnl', kicker: 'P&L', title: pnlBookName(x.name) || 'Untitled P&L',
      sub: [String(x.artist || '').trim(), pnlBookWhen(x), shows].filter(Boolean).join(' · '),
      stats: sumStats(tot.income, tot.out, 'Went out'),
      sections: sections, notes: notes, details: [], sheets: [{ name: 'P&L', rows: rowsOut }]
    };
  }
  var PNL_TYPES = [['show', 'Show'], ['tour', 'Tour'], ['studio', 'Studio'], ['other', 'Other']];
  var PNL_DATES_MAX = 120, PNL_LIST_MAX = 150;
  function pnlType(t) {
    if (!isPnlDoc(t) || !isObj(t.pnl)) return '';
    var k = t.pnl.type;
    return PNL_TYPES.some(function (x) { return x[0] === k; }) ? k : '';
  }
  function isPnlBook(t) { return !!pnlType(t); }
  function pnlNoMerchLog(t) { var k = pnlType(t); return k === 'studio' || k === 'other'; }
  function pnlTypeLabel(k) { var hit = PNL_TYPES.filter(function (x) { return x[0] === k; })[0]; return hit ? hit[1] : ''; }
  var PNL_GROUP_MAX = 40;
  function pnlGroupName(v) { return pnlWord(v, PNL_GROUP_MAX); }
  function pnlGroupKey(v) { return pnlGroupName(v).toLowerCase(); }
  function pnlGroup(t) { return isPnlBook(t) && typeof t.pnl.group === 'string' ? pnlGroupName(t.pnl.group) : ''; }
  function pnlOnTours(t) { return isPnlBook(t) && t.pnl.onTours === true; }
  function pnlGroupsOf(list) {
    var by = {}, out = [];
    (Array.isArray(list) ? list : []).forEach(function (x) {
      var g = pnlGroup(Array.isArray(x) ? x[1] : x), k = g.toLowerCase();
      if (!g) return;
      if (!by[k]) out.push(by[k] = { key: k, name: g, n: 0 });
      by[k].n += 1;
    });
    return out.sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) || a.name.localeCompare(b.name); });
  }
  var FINISH_PNL_FREE = ['group', 'onTours'];
  function pnlPlaceFree(p) {
    if (!isObj(p)) return false;
    return Object.keys(p).every(function (f) {
      if (FINISH_PNL_FREE.indexOf(f) < 0) return false;
      return f === 'group' ? typeof p.group === 'string' && Array.from(p.group).length <= PNL_GROUP_MAX : typeof p.onTours === 'boolean';
    });
  }
  function pnlPlacePatch(was, o) {
    if (!isPnlBook(was)) return null;
    var inner = {};
    if (isObj(o) && o.group !== undefined && pnlGroupName(o.group) !== pnlGroup(was)) inner.group = pnlGroupName(o.group);
    if (isObj(o) && typeof o.onTours === 'boolean' && o.onTours !== pnlOnTours(was)) inner.onTours = o.onTours;
    return Object.keys(inner).length ? { pnl: inner } : {};
  }
  function pnlPlaceLanded(t, patch) {
    var inner = isObj(patch) && isObj(patch.pnl) ? patch.pnl : {};
    if ('group' in inner && pnlGroup(t) !== pnlGroupName(inner.group)) return false;
    if ('onTours' in inner && pnlOnTours(t) !== (inner.onTours === true)) return false;
    return true;
  }
  var PNL_FOR_MAX = 40;
  function pnlForSame(a, b) {
    var k = function (x) { return String(x == null ? '' : x).toLowerCase().replace(/\s+/g, ''); };
    return !!k(a) && k(a) === k(b);
  }
  function pnlForName(v) {
    var n = pnlWord(v, PNL_FOR_MAX);
    return pnlForSame(n, 'No artist') || pnlForSame(n, 'No artist yet') ? '' : n;
  }
  function pnlFor(t) {
    return isPnlDoc(t) && !String(t.artist || '').trim() && typeof t.pnlFor === 'string' ? pnlForName(t.pnlFor) : '';
  }
  function pnlTabOf(x) {
    var t = Array.isArray(x) ? x[1] : x, a = isObj(t) ? String(t.artist || '').trim() : '';
    if (a) return { kind: 'artist', name: a, key: a.toLowerCase() };
    var f = pnlFor(t);
    return f ? { kind: 'for', name: f, key: f.toLowerCase() } : { kind: 'none', name: '', key: '' };
  }
  function pnlForTabs(rows, spell) {
    var list = Array.isArray(rows) ? rows : [], first = {}, by = {}, out = [];
    var at = function (t) { return isObj(t) && typeof t.createdAt === 'number' && isFinite(t.createdAt) ? t.createdAt : Infinity; };
    list.concat(Array.isArray(spell) ? spell : []).forEach(function (x) {
      var t = Array.isArray(x) ? x[1] : x, f = pnlFor(t), k = f.toLowerCase();
      if (f && (!first[k] || at(t) < first[k].at)) first[k] = { name: f, at: at(t) };
    });
    list.forEach(function (x) {
      var k = pnlFor(Array.isArray(x) ? x[1] : x).toLowerCase();
      if (!k) return;
      if (!by[k]) out.push(by[k] = { key: k, name: first[k].name, n: 0 });
      by[k].n += 1;
    });
    return out.sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) || a.name.localeCompare(b.name); });
  }
  function pnlTabsShow(rows) {
    var seen = {}, n = 0, named = false;
    (Array.isArray(rows) ? rows : []).forEach(function (x) {
      var tab = pnlTabOf(x), k = tab.kind === 'none' ? '\u0000' : tab.key;
      if (tab.kind === 'for') named = true;
      if (!seen[k]) { seen[k] = true; n += 1; }
    });
    return named && n >= 2;
  }
  function pnlForCheck(v, artists, fixed, others) {
    var name = pnlForName(v);
    if (!name) return '';
    var find = function (list) { return (Array.isArray(list) ? list : []).filter(function (a) { return pnlForSame(a, name); })[0]; };
    var hit = find(artists);
    if (hit) return String(hit).trim() + ' is one of your artists.' + (fixed ? '' : ' Pick it above.');
    hit = find(others);
    return hit ? String(hit).trim() + ' is an artist here. Use another name.' : '';
  }
  function pnlForLanded(t, patch) {
    return !(isObj(patch) && 'pnlFor' in patch) || pnlFor(t) === pnlForName(patch.pnlFor);
  }
  function pnlDatesClean(list) {
    var seen = {};
    return (Array.isArray(list) ? list : []).filter(function (d) {
      if (typeof d !== 'string' || !parseDay(d) || seen[d]) return false;
      seen[d] = true;
      return true;
    }).sort().slice(0, PNL_DATES_MAX);
  }
  function pnlListClean(list) {
    return (Array.isArray(list) ? list : []).filter(function (x) { return isObj(x) && typeof x.d === 'string' && !!parseDay(x.d); }).map(function (x) {
      var o = { d: x.d }, c = pnlWord(x.c, 50), v = pnlWord(x.v, 50);
      if (c) o.c = c;
      if (v) o.v = v;
      return o;
    }).sort(function (a, b) { return a.d.localeCompare(b.d); }).slice(0, PNL_LIST_MAX);
  }
  function pnlPlaceClean(x) {
    if (!isObj(x)) return null;
    var o = {}, c = pnlWord(x.c, 50), v = pnlWord(x.v, 50);
    if (c) o.c = c;
    if (v) o.v = v;
    return c || v ? o : null;
  }
  function pnlShowPlace(t) {
    if (pnlType(t) !== 'show') return null;
    if (isObj(t.pnl.place)) return pnlPlaceClean(t.pnl.place);
    var one = pnlListClean(t.pnl.list)[0];
    return one ? pnlPlaceClean(one) : null;
  }
  function pnlBookShows(t) {
    var type = pnlType(t);
    if (type === 'tour') return pnlListClean(t.pnl.list);
    if (type !== 'show' || !parseDay(t.pnlFrom)) return [];
    var o = { d: t.pnlFrom }, pl = pnlShowPlace(t) || {};
    if (pl.c) o.c = pl.c;
    if (pl.v) o.v = pl.v;
    return [o];
  }
  function pnlBookDates(t) { return pnlType(t) === 'studio' ? pnlDatesClean(t.pnl.dates) : []; }
  function pnlBookSpan(t) {
    var e = pnlEnds(t);
    if (!isPnlBook(t) || !e.from) return null;
    return { from: e.from, to: e.to && e.to >= e.from ? e.to : e.from };
  }
  function pnlKindCheck(o) {
    o = isObj(o) ? o : {};
    if (!pnlTypeLabel(o.type)) return 'Pick Show, Tour, Studio or Other';
    if (!pnlBookName(o.name)) return 'Give the P&L a name';
    if (o.type === 'studio') {
      return (Array.isArray(o.dates) ? o.dates : []).filter(function (d) { return !!parseDay(d); }).length > PNL_DATES_MAX
        ? 'Keep it to ' + PNL_DATES_MAX + ' days or fewer' : '';
    }
    if (o.type === 'show') return '';
    var from = parseDay(o.from) ? o.from : '', to = parseDay(o.to) ? o.to : '';
    if (o.type === 'tour' && !from && to) { var first = pnlListClean(o.list)[0]; if (first) from = first.d; }
    if (to && !from) return 'Pick the first day';
    if (from && to && to < from) return 'The last day is before the first day';
    if (o.type === 'tour') {
      var list = pnlListClean(o.list);
      if (from && list.some(function (x) { return x.d < from; })) return 'A show is before the first day';
      if (to && list.some(function (x) { return x.d > to; })) return 'A show is after the last day';
    }
    return '';
  }
  function pnlKindParts(o) {
    if (pnlKindCheck(o)) return null;
    var type = o.type, dates = type === 'studio' ? pnlDatesClean(o.dates) : [];
    var list = type === 'tour' ? pnlListClean(o.list) : [];
    var from = type === 'studio' ? (dates[0] || '') : parseDay(o.from) ? o.from : '';
    var to = type === 'studio' ? (dates[dates.length - 1] || '') : type === 'show' ? from : parseDay(o.to) ? o.to : '';
    if (type === 'tour' && list.length) {
      if (!from) from = list[0].d;
      if (!to) to = list[list.length - 1].d;
    }
    var place = type === 'show' ? pnlPlaceClean({ c: o.city, v: o.venue }) : null;
    return { type: type, name: pnlBookName(o.name), from: from, to: to, dates: dates, list: list, place: place };
  }
  function pnlKindDoc(o) {
    var p = pnlKindParts(o);
    if (!p) return null;
    var cats = {};
    var nums = pnlClean({});
    if (p.type === 'studio') {
      nums.cats = {};
      PNL_STUDIO_CATS.forEach(function (x, i) {
        var e = { at: i + 1 };
        if (x[1].indexOf('x-') === 0) cats[x[1]] = x[0];
        else if (x[0] !== pnlBuiltInLabel(x[1])) e.name = x[0];
        if (x[2]) e.people = true;
        nums.cats[x[1]] = e;
      });
    }
    if (p.type === 'other') nums.cats = {};
    nums.type = p.type;
    var group = pnlGroupName(o.group);
    if (group) nums.group = group;
    if (p.dates.length) nums.dates = p.dates;
    if (p.list.length) nums.list = p.list;
    if (p.place) nums.place = p.place;
    var doc = { kind: 'pnl', name: p.name, artist: String(o.artist || '').trim(), createdAt: typeof o.now === 'number' ? o.now : Date.now(),
      setupDone: true, setupStep: 5, pnl: nums,
      expenses: emptyExpenses(), commission: emptyCommission(), crew: {}, debts: {}, shows: {}, extras: {}, charges: {}, imports: {}, extraCats: cats };
    if (o.artistId) doc.artistId = String(o.artistId);
    var tab = doc.artist ? '' : pnlForName(o.pnlFor);
    if (tab) doc.pnlFor = tab;
    if (p.from) doc.pnlFrom = p.from;
    if (p.to) doc.pnlTo = p.to;
    return doc;
  }
  var PNL_STUDIO_CATS = [['Producer Fee', 'x-producer-fee'], ['Studio Rental', 'studio'], ['Flights', 'flights'], ['Lodging', 'hotels'],
    ['Crew', 'crew'], ['Food', 'food'], ['Uber/Lyft', 'rideshare'], ['Gear', 'x-gear'], ['Supplies', 'supplies'],
    ['Features', 'x-features', true], ['Engineer', 'x-engineer', true], ['Session Musicians', 'x-session-musicians', true],
    ['Mixing', 'x-mixing'], ['Mastering', 'x-mastering'], ['Software/plugins', 'x-software-plugins'], ['Hard Drives', 'x-hard-drives'],
    ['MISC', 'misc']];
  var PNL_CAT_NAME_MAX = 30;
  function pnlBuiltInLabel(k) {
    var hit = CHARGE_CATEGORIES.filter(function (c) { return c.key === k; })[0];
    return hit ? hit.label : '';
  }
  function pnlCatKeyOk(k) {
    return typeof k === 'string' && (k === 'commission' || TYPED_CATEGORIES.some(function (c) { return c.key === k; }) || /^x-[a-z0-9-]{1,30}$/.test(k));
  }
  function pnlCatSet(t) {
    if (!isPnlBook(t) || !isObj(t.pnl.cats)) return null;
    var src = t.pnl.cats, out = [];
    Object.keys(src).forEach(function (k) {
      var x = src[k];
      if (!isObj(x) || !pnlCatKeyOk(k)) return;
      var at = typeof x.at === 'number' && isFinite(x.at) ? x.at : 9999;
      out.push({ key: k, at: at, name: pnlWord(x.name, PNL_CAT_NAME_MAX), people: x.people === true && k.indexOf('x-') === 0 });
    });
    return out.sort(function (a, b) { return a.at - b.at || a.key.localeCompare(b.key); });
  }
  function pnlPeopleCats(t) {
    var set = pnlCatSet(t), out = {};
    if (!set) return out;
    var names = null;
    set.forEach(function (c) {
      if (!c.people) return;
      names = names || extraCatNames(t);
      out[c.key] = c.name || names[c.key] || extraCatLabel(c.key);
    });
    return out;
  }
  function pnlListOf(t, crewId) {
    var who = isPnlBook(t) && isObj(t.pnl.who) ? t.pnl.who : null, k = who && crewId ? who[crewId] : null;
    return typeof k === 'string' && k !== 'crew' && isPeopleCat(t, k) ? k : 'crew';
  }
  function personLine(tour, crewId, p) {
    var k = pnlListOf(tour, crewId);
    if (k !== 'crew') return k;
    return p && isMember(p) ? 'members' : 'crew';
  }
  function isPeopleCat(t, k) {
    if (k === 'crew') return true;
    if (typeof k !== 'string' || k.indexOf('x-') !== 0 || !pnlCatKeyOk(k) || !isPnlBook(t) || !isObj(t.pnl.cats)) return false;
    var e = t.pnl.cats[k];
    return isObj(e) && e.people === true;
  }
  function pnlCatsUsed(t) {
    var out = {};
    if (!isObj(t)) return out;
    var mark = function (k) { if (k) out[k === 'members' ? 'crew' : k] = true; };
    [t.charges, t.cashLog].forEach(function (map) {
      rows(map).forEach(function (x) {
        var parts = chargeLineParts(t, x);
        if (parts.length) parts.forEach(function (q) { mark(q.line); }); else mark(x.category);
      });
    });
    var exp = isObj(t.expenses) ? t.expenses : {};
    Object.keys(exp).forEach(function (k) { if (isObj(exp[k]) && (num(exp[k].projected) !== 0 || num(exp[k].paid) !== 0)) mark(k); });
    cardDebts(t).forEach(function (card) {
      var bd = isObj(card.breakdown) ? card.breakdown : {};
      Object.keys(bd).forEach(function (k) { if (num(bd[k]) !== 0) mark(k); });
    });
    if (rows(t.extras).length) mark(DAY_BY_DAY);
    rows(t.crew).forEach(function (p) {
      var k = pnlListOf(t, p.id);
      if (k !== 'crew' || crewPay(t, p) > 0) mark(k);
    });
    pnlOwedRows(t).forEach(function (x) { mark(chargeLine(t, x)); });
    return out;
  }
  function pnlCatsOf(t, list) {
    var set = pnlCatSet(t);
    if (!set) return list || [];
    var at = {}, name = {}, used = null;
    set.forEach(function (c, i) { at[c.key] = i; if (c.name) name[c.key] = c.name; });
    var keep = [];
    (list || []).forEach(function (c, i) {
      if (at[c.key] == null) {
        used = used || pnlCatsUsed(t);
        if (!used[c.key]) return;
      }
      keep.push({ c: name[c.key] && c.label !== 'Members & Crew' ? { key: c.key, label: name[c.key] } : c, i: i });
    });
    keep.sort(function (a, b) {
      var x = at[a.c.key], y = at[b.c.key];
      if (x != null && y != null) return x - y;
      if (x != null) return -1;
      if (y != null) return 1;
      return a.i - b.i;
    });
    return keep.map(function (k) { return k.c; });
  }
  function pnlLineShown(t, l) {
    var set = pnlCatSet(t);
    if (!set || !isObj(l)) return true;
    var k = l.key === 'members' ? 'crew' : l.key;
    if (set.some(function (c) { return c.key === k; })) return true;
    return Math.abs(num(l.paid)) > 0.004 || num(l.projected) > 0.004 || Math.abs(num(l.effective)) > 0.004 || !!pnlCatsUsed(t)[k];
  }
  function pnlCatsNow(t) {
    var base = studioCategories(t, withMemberLabel(t, TYPED_CATEGORIES.concat([{ key: 'commission', label: 'Commission' }])));
    var people = pnlPeopleCats(t);
    return pnlCatsOf(t, base.concat(extraCategories(t))).map(function (c) {
      return { key: c.key, label: c.label, people: c.key === 'crew' || !!people[c.key] };
    });
  }
  function pnlCatPlain(v) {
    var s = String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9]+/g, '');
    return s.length > 3 ? s.replace(/s$/, '') : s;
  }
  function pnlCatsBack(t) {
    if (!isPnlBook(t)) return [];
    var shown = {}, out = [], seen = {};
    pnlCatsNow(t).forEach(function (c) { shown[c.key] = true; });
    var add = function (key, label, name, people) {
      if (shown[key] || seen[key] || key === 'offdebt') return;
      seen[key] = true;
      out.push({ key: key, label: label, name: name || '', people: !!people });
    };
    if (pnlType(t) === 'studio') PNL_STUDIO_CATS.forEach(function (x) { add(x[1], x[0], x[1].indexOf('x-') === 0 ? '' : x[0] !== pnlBuiltInLabel(x[1]) ? x[0] : '', x[2]); });
    TYPED_CATEGORIES.concat([{ key: 'commission', label: 'Commission' }]).forEach(function (c) { add(c.key, c.label); });
    var names = extraCatNames(t);
    Object.keys(names).sort(function (a, b) { return names[a].localeCompare(names[b]); }).forEach(function (k) { add(k, names[k]); });
    return out;
  }
  function pnlCatBase(t) {
    var patch = { pnl: { cats: {} } };
    if (pnlCatSet(t)) return patch;
    pnlCatsNow(t).forEach(function (c, i) {
      var e = { at: i + 1 };
      if (c.key.indexOf('x-') !== 0 && c.key !== 'crew' && c.label !== pnlBuiltInLabel(c.key)) e.name = pnlWord(c.label, PNL_CAT_NAME_MAX);
      patch.pnl.cats[c.key] = e;
    });
    return patch;
  }
  function pnlCatHolds(t, key) {
    var out = { amount: 0, paid: 0, plan: 0, entries: 0, people: 0, any: false };
    if (!isPnlBook(t)) return out;
    var c = calc(t), byPeople = isPeopleCat(t, key);
    c.lines.forEach(function (l) {
      if ((l.key === 'members' ? 'crew' : l.key) !== key) return;
      out.amount += num(l.effective); out.paid += num(l.paid); if (!byPeople) out.plan += Math.max(0, num(l.projected));
    });
    [t.charges, t.cashLog].forEach(function (map) {
      rows(map).forEach(function (x) {
        var parts = chargeLineParts(t, x);
        var on = parts.length ? parts.some(function (q) { return (q.line === 'members' ? 'crew' : q.line) === key; }) : x.category === key;
        if (on) out.entries += 1;
      });
    });
    var exp = normExpenses(t.expenses)[key];
    if (exp && num(exp.projected) > 0 && key !== 'crew' && !pnlPeopleCats(t)[key]) out.plan = Math.max(out.plan, num(exp.projected));
    if (exp && num(exp.paid) !== 0 && !out.entries) out.entries += 1;
    rows(t.crew).forEach(function (p) {
      var k = pnlListOf(t, p.id);
      if (k === key && (k !== 'crew' || crewPay(t, p) > 0)) out.people += 1;
    });
    if (key === DAY_BY_DAY) out.entries += rows(t.extras).length;
    cardDebts(t).forEach(function (card) { var bd = isObj(card.breakdown) ? card.breakdown : {}; if (num(bd[key]) !== 0) out.entries += 1; });
    pnlOwedRows(t).forEach(function (x) { var k = chargeLine(t, x); if ((k === 'members' ? 'crew' : k) === key) out.entries += 1; });
    ['amount', 'paid', 'plan'].forEach(function (k) { out[k] = cents(out[k]); });
    out.any = Math.abs(out.amount) > 0.004 || Math.abs(out.paid) > 0.004 || out.plan > 0.004 || out.entries > 0 || out.people > 0;
    return out;
  }
  function pnlCatDelete(t, key) {
    if (!isPnlBook(t) || !pnlCatsNow(t).some(function (c) { return c.key === key; }) || pnlCatHolds(t, key).any) return null;
    var patch = pnlCatBase(t);
    patch.pnl.cats[key] = null;
    return patch;
  }
  function pnlCatAdd(t, label, people) {
    if (!isPnlBook(t)) return { why: 'This isn’t a P&L.' };
    var nm = pnlWord(label, PNL_CAT_NAME_MAX);
    if (!nm) return { why: 'Name it first' };
    var now = pnlCatsNow(t), plain = pnlCatPlain(nm);
    var same = now.filter(function (c) { return pnlCatPlain(c.label) === plain || (c.key.indexOf('x-') !== 0 && pnlCatPlain(pnlBuiltInLabel(c.key)) === plain); })[0];
    if (same) return { why: '“' + same.label + '” is already a category here' };
    var back = pnlCatsBack(t).filter(function (c) { return pnlCatPlain(c.label) === plain || (c.key.indexOf('x-') !== 0 && pnlCatPlain(pnlBuiltInLabel(c.key)) === plain); })[0];
    var key = back ? back.key : slugCategory(nm);
    if (!key) return { why: 'Use a letter or a number in its name' };
    if (now.some(function (c) { return c.key === key; })) return { why: 'A category with nearly that name is already here' };
    var patch = pnlCatBase(t), set = pnlCatSet(t) || [], top = 0;
    Object.keys(patch.pnl.cats).forEach(function (k) { var e = patch.pnl.cats[k]; if (isObj(e) && e.at > top) top = e.at; });
    set.forEach(function (c) { if (c.at > top && c.at < 9999) top = c.at; });
    var e = { at: top + 1 };
    if (back && back.name) e.name = back.name;
    var list = key.indexOf('x-') === 0 && ((back && back.people) || !!people);
    if (list) e.people = true;
    patch.pnl.cats[key] = e;
    var shown = back ? back.label : nm;
    if (key.indexOf('x-') === 0) { patch.extraCats = {}; patch.extraCats[key] = shown; }
    return { patch: patch, key: key, label: back && back.name ? back.name : shown, people: !!list };
  }
  function pnlCatRename(t, key, name) {
    if (!isPnlBook(t)) return { why: 'This isn’t a P&L.' };
    var now = pnlCatsNow(t), me = now.filter(function (c) { return c.key === key; })[0];
    if (!me) return { why: 'That category isn’t here anymore.' };
    if (key === 'crew' || key === 'commission') return { why: '“' + me.label + '” keeps its name.' };
    var nm = pnlWord(name, PNL_CAT_NAME_MAX), plain = pnlCatPlain(nm);
    if (!nm) return { why: 'Name it first' };
    if (!plain) return { why: 'Use a letter or a number in its name' };
    var same = now.filter(function (c) {
      return c.key !== key && (pnlCatPlain(c.label) === plain || (c.key.indexOf('x-') !== 0 && pnlCatPlain(pnlBuiltInLabel(c.key)) === plain));
    })[0];
    if (same) return { why: '“' + same.label + '” is already a category here' };
    var back = pnlCatsBack(t).filter(function (c) {
      return pnlCatPlain(c.label) === plain || (c.key.indexOf('x-') !== 0 && pnlCatPlain(pnlBuiltInLabel(c.key)) === plain);
    })[0];
    if (back) return { why: '“' + back.label + '” is one Categories + offers. Add it from there, or pick another name.' };
    if (nm === me.label) return { patch: {}, label: nm };
    var patch = pnlCatBase(t), e = isObj(patch.pnl.cats[key]) ? patch.pnl.cats[key] : (patch.pnl.cats[key] = {});
    var own = key.indexOf('x-') === 0;
    e.name = !own && nm === pnlBuiltInLabel(key) ? null : nm;
    if (own) { patch.extraCats = {}; patch.extraCats[key] = nm; }
    return { patch: patch, label: nm };
  }
  function pnlCatDeleteAll(t, key) {
    if (!isPnlBook(t)) return null;
    var me = pnlCatsNow(t).filter(function (c) { return c.key === key; })[0];
    if (!me) return null;
    var patch = pnlCatBase(t);
    patch.pnl.cats[key] = null;
    return catDeleteSteps(t, key, me.label, patch);
  }
  function catDeleteSteps(t, key, label, patch, o) {
    o = isObj(o) ? o : {};
    var book = o.book === true;
    var line = function (l) { return l === 'members' ? 'crew' : l; };
    var counts = { hand: 0, part: 0, cards: 0, whole: 0, statements: 0, owed: 0, people: 0, cardParts: 0, projection: 0 };
    var sums = { hand: 0, part: 0, cards: 0, whole: 0, statements: 0, owed: 0, cardParts: 0 };
    if (book) { counts.cash = 0; sums.cash = 0; }
    var stays = book ? { statements: { n: 0, sum: 0 }, firstFeed: { n: 0, sum: 0 }, other: { n: 0, sum: 0 }, finished: { n: 0, sum: 0, books: [] } } : null;
    var doneOn = function (cid) {
      var out = [];
      (Array.isArray(o.books) ? o.books : []).forEach(function (e) {
        var bid = Array.isArray(e) && e[0] != null ? String(e[0]) : null, d = Array.isArray(e) ? e[1] : null;
        if (!bid || !isObj(d) || d === t || bid === String(o.id) || !tourFinished(d)) return;
        if (((isObj(d.charges) && isObj(d.charges[cid])) || (isObj(d.cardAway) && d.cardAway[cid] != null)) && out.indexOf(bid) < 0) out.push(bid);
      });
      return out;
    };
    var cards = [], gone = {}, more = false;
    var raw = pnlBudsOf(t), kept = raw && isObj(raw.tags) ? raw.tags : null, tags = {};
    var untag = function (ref) { if (kept && pnlHas(kept, ref) && kept[ref] != null) tags[ref] = null; };
    var put = function (coll, id, v, quiet) { patch[coll] = patch[coll] || {}; patch[coll][id] = v; if (!quiet) more = true; };
    var people = isPeopleCat(t, key);
    if (people) {
      var paidTo = {};
      [t.charges, t.cashLog].forEach(function (map) {
        rows(map).forEach(function (x) { if (isPeopleCat(t, x.category)) crewShares(t, x).shares.forEach(function (s) { paidTo[s.crewId] = true; }); });
      });
      rows(t.crew).forEach(function (p) {
        if (pnlListOf(t, p.id) !== key) return;
        if (key === 'crew' && !(crewPay(t, p) > 0) && !paidTo[p.id]) return;
        gone[p.id] = true;
      });
    }
    var imports = isObj(t.imports) ? t.imports : {};
    var typed = function (x) {
      if (x.manual) return true;
      if (!book) return false;
      return !(x.importId && isObj(imports[x.importId])) && !(/^[py]./.test(String(x.id)) && !x.byUser);
    };
    [['charges', 'c'], ['cashLog', 'k']].forEach(function (pair) {
      var coll = pair[0], kind = pair[1];
      rows(t[coll]).forEach(function (x) {
        if (coll === 'cashLog' && CASH_MOVES[x.category]) return;
        var parts = chargeLineParts(t, x), mine = 0, here = false, elsewhere = false, filed = x.category === key;
        parts.forEach(function (q) { if (line(q.line) === key) { mine += num(q.amount); here = true; } else elsewhere = true; });
        if (!filed && !here) return;
        var ref = kind + ':' + x.id;
        if (coll === 'charges' && !typed(x)) {
          if (!here) { if (filed && key !== 'crew') put('charges', x.id, { category: 'crew' }, true); return; }
          var imp = x.importId && isObj(imports[x.importId]) ? imports[x.importId] : null, src = imp ? String(imp.source || '') : '';
          var feed = /^p/.test(String(x.id)) && (imp ? src === 'Card feed' : /^cards-/.test(String(x.importId || '')));
          if (book) {
            var done = feed ? doneOn(String(x.id)) : [];
            var st = done.length ? 'finished' : feed ? null : src === 'csv' || src === 'pdf' || src === 'image' ? 'statements'
              : /^y./.test(String(x.id)) || src === 'YNAB' ? 'firstFeed' : 'other';
            if (st) {
              stays[st].n += 1; stays[st].sum += num(x.amount);
              done.forEach(function (b) { if (stays.finished.books.indexOf(b) < 0) stays.finished.books.push(b); });
              return;
            }
          }
          if (feed) { cards.push(x.id); if (elsewhere) { counts.whole += 1; sums.whole += num(x.amount); } else { counts.cards += 1; sums.cards += num(x.amount); } }
          else { put('charges', x.id, null); counts.statements += 1; sums.statements += num(x.amount); }
          untag(ref);
          return;
        }
        if (!elsewhere) {
          put(coll, x.id, null);
          if (book && coll === 'cashLog') { counts.cash += 1; sums.cash += num(x.amount); } else { counts.hand += 1; sums.hand += num(x.amount); }
          untag(ref);
          return;
        }
        var keep = {}, sp = crewSplitOf(x), drop = {};
        if (sp) Object.keys(sp).forEach(function (cid) {
          var p = isObj(t.crew) && isObj(t.crew[cid]) ? t.crew[cid] : null;
          if (p ? line(personLine(t, cid, p)) === key : line(x.category) === key) drop[cid] = null;
        });
        if (Object.keys(drop).length) keep.crewSplit = drop;
        if (mine > 0.004) keep.amount = round((num(x.amount) - mine) * 100) / 100;
        if (filed && key !== 'crew') keep.category = 'crew';
        if (Object.keys(keep).length) put(coll, x.id, keep, !(mine > 0.004));
        if (mine > 0.004) { counts.part += 1; sums.part += mine; }
      });
    });
    pnlOwedRows(t).forEach(function (x) {
      if (line(chargeLine(t, x)) !== key && x.category !== key) return;
      put('pnlOwed', x.id, null); counts.owed += 1; sums.owed += num(x.amount); untag('o:' + x.id);
    });
    var exp = isObj(t.expenses) && isObj(t.expenses[key]) ? t.expenses[key] : null;
    if (exp) {
      var typed = num(exp.paid) !== 0, plan = !people && num(exp.projected) > 0;
      if (typed) { counts.hand += 1; sums.hand += num(exp.paid); }
      if (plan) counts.projection = cents(exp.projected);
      if (typed || exp.projected != null) put('expenses', key, null, !typed && !plan);
    }
    if (isObj(t.projLog) && t.projLog[key] != null) put('projLog', key, null, true);
    var dl = isObj(t.doneLines) ? t.doneLines : {};
    (key === 'crew' ? ['crew', 'members'] : [key]).forEach(function (k) { if (dl[k] != null) put('doneLines', k, null, true); });
    if (key === DAY_BY_DAY) rows(t.extras).forEach(function (x) { put('extras', x.id, null); counts.hand += 1; sums.hand += num(x.amount); });
    cardDebts(t).forEach(function (card) {
      var bd = isObj(card.breakdown) ? card.breakdown : {};
      if (num(bd[key]) === 0 || !isObj(t.debts) || !isObj(t.debts[card.id])) return;
      var b = {};
      b[key] = null;
      put('debts', card.id, { breakdown: b });
      counts.cardParts += 1;
      sums.cardParts += num(bd[key]);
    });
    Object.keys(gone).forEach(function (cid) {
      put('crew', cid, null);
      counts.people += 1;
      untag('p:' + cid);
      if (isObj(t.pnl.who) && t.pnl.who[cid] != null) { patch.pnl.who = patch.pnl.who || {}; patch.pnl.who[cid] = null; }
    });
    if (Object.keys(tags).length) patch.pnlBuds = { tags: tags };
    Object.keys(sums).forEach(function (k) { sums[k] = cents(sums[k]); });
    if (!book) return { patch: patch, cards: cards, counts: counts, sums: sums, label: label, empty: !more && !cards.length };
    var blocked = false;
    Object.keys(stays).forEach(function (k) { stays[k].sum = cents(stays[k].sum); if (stays[k].n > 0) blocked = true; });
    return { patch: patch, cards: cards, counts: counts, sums: sums, label: label, empty: !more && !cards.length && !blocked, stays: stays, blocked: blocked };
  }
  var CAT_KEEP = { crew: true, members: true, commission: true, offdebt: true, reimbursements: true, merchTips: true, dayByDay: true };
  function catsOffOf(t) {
    var src = isObj(t) && !isPnlDoc(t) && isObj(t.catsOff) ? t.catsOff : null, out = {};
    if (!src) return out;
    Object.keys(src).forEach(function (k) { if ((src[k] === true || isObj(src[k])) && !CAT_KEEP[k] && !isDerived(k)) out[k] = true; });
    return out;
  }
  function catsHeld(t) {
    var out = catsUsed(t);
    Object.keys(cardPaidDetail(t)).forEach(function (k) { out[k] = true; });
    return out;
  }
  function catsOffKept(t, list) {
    var off = catsOffOf(t);
    if (!Object.keys(off).length) return list || [];
    var held = catsHeld(t);
    return (list || []).filter(function (c) { return !isObj(c) || !off[c.key] || held[c.key]; });
  }
  function catSlides(t, may) {
    var out = {};
    if (!may || !isObj(t) || isPnlDoc(t) || tourFinished(t)) return out;
    var linked = cardDebts(t).some(function (d) { return isObj(d.feed); }), rest = cardPaidDetail(t);
    var miscPart = cardDebts(t).some(function (d) { return !isObj(d.feed) && isObj(d.breakdown) && num(d.breakdown.misc) !== 0; });
    typedCategoriesFor(t).forEach(function (c) {
      var k = c.key;
      if (typeof k !== 'string' || CAT_KEEP[k] || isDerived(k) || (k === 'card' && linked) || (k === 'misc' && miscPart)) return;
      if ((rest[k] || []).some(function (r) { return r.leftover; })) return;
      out[k] = { del: true, edit: k.indexOf('x-') === 0 };
    });
    return out;
  }
  function catDeleteOk(t, key) { return typeof key === 'string' && !!catSlides(t, true)[key]; }
  function catRowActs(t, key, may) { return catSlides(t, may)[key] || { del: false, edit: false }; }
  function catDeleteAll(t, key, o) {
    if (isPnlBook(t)) return pnlCatDeleteAll(t, key);
    if (!catDeleteOk(t, key)) return null;
    o = isObj(o) ? o : {};
    var me = typedCategoriesFor(t).filter(function (c) { return c.key === key; })[0];
    var patch = { catsOff: {} };
    patch.catsOff[key] = { at: typeof o.now === 'number' && isFinite(o.now) ? o.now : Date.now() };
    var r = catDeleteSteps(t, key, me.label, patch, { book: true, id: o.id, books: o.books });
    r.counts.away = 0; r.sums.away = 0;
    (Array.isArray(o.during) ? o.during : []).forEach(function (g) {
      ['charges', 'cash'].forEach(function (k) {
        (isObj(g) && Array.isArray(g[k]) ? g[k] : []).forEach(function (x) {
          if (!isObj(x) || x.category !== key) return;
          r.counts.away += 1; r.sums.away += num(x.amount);
        });
      });
    });
    r.sums.away = cents(r.sums.away);
    return r;
  }
  function catBackByName(t, label, names) {
    var off = catsOffOf(t), keys = Object.keys(off), plain = pnlCatPlain(label), slug = slugCategory(label);
    if (!keys.length || !plain) return null;
    var own = extraCatNames(t), given = isObj(names) ? names : {}, hit = null;
    keys.forEach(function (k) {
      if (hit) return;
      var added = k.indexOf('x-') === 0;
      var nm = added ? own[k] || (typeof given[k] === 'string' && given[k].trim().slice(0, 30)) || extraCatLabel(k)
        : k === 'studio' && isStudioDoc(t) ? 'Studio rental' : pnlBuiltInLabel(k);
      if (k === slug || pnlCatPlain(nm) === plain || (!added && pnlCatPlain(pnlBuiltInLabel(k)) === plain)) hit = { key: k, label: nm };
    });
    if (!hit) return null;
    var patch = { catsOff: {} };
    patch.catsOff[hit.key] = null;
    return { key: hit.key, label: hit.label, patch: patch };
  }
  function catsOffBack(t, keys) {
    var off = catsOffOf(t), out = null;
    [].concat(keys == null ? [] : keys).forEach(function (k) { if (typeof k === 'string' && off[k]) { out = out || {}; out[k] = null; } });
    return out;
  }
  function pnlRowDeleteOk(t, who) {
    var w = isObj(who) ? who : {};
    return isPnlDoc(t) && !t.deletedAt && !tourFinished(t) && w.canEdit === true && w.mayDelete === true;
  }
  function pnlMerge(a, b) {
    if (!isObj(a) || !isObj(b)) return isObj(b) ? JSON.parse(JSON.stringify(b)) : b;
    var out = {};
    Object.keys(a).forEach(function (k) { out[k] = a[k]; });
    Object.keys(b).forEach(function (k) { out[k] = isObj(b[k]) && isObj(a[k]) ? pnlMerge(a[k], b[k]) : isObj(b[k]) ? pnlMerge({}, b[k]) : b[k]; });
    return out;
  }
  var PNL_ADVANCE_FROM_MAX = 60;
  function pnlAdvance(t, c) {
    var cc = c || calc(t);
    var list = (cc.otherRows || []).filter(function (x) { return isObj(x) && x.kind === 'advance'; });
    var total = cents(list.reduce(function (n, x) { return n + num(x.amount); }, 0)), out = cents(cc.out);
    return { total: total, out: out, left: cents(total - out), over: cents(out - total) > 0 ? cents(out - total) : 0, list: list };
  }
  function pnlAdvanceWords(a) {
    return 'Advance ' + money(a.total) + ' · Spent ' + money(a.out) + ' · ' +
      (a.over > 0 ? 'Over by ' + money(a.over) : money(Math.max(0, a.left)) + ' left');
  }
  var PNL_BUD_KEY = /^b-[a-z0-9]{1,30}$/;
  var PNL_BUD_NAME_MAX = PNL_CAT_NAME_MAX;
  var PNL_BUD_SAID = ['None', 'New budget', 'Not in a budget'];
  function pnlBudsOf(t) { return isPnlBook(t) && isObj(t.pnlBuds) ? t.pnlBuds : null; }
  function pnlBudList(t) {
    var b = pnlBudsOf(t), src = b && isObj(b.list) ? b.list : null, out = [];
    if (!src) return out;
    Object.keys(src).forEach(function (k) {
      var x = src[k];
      if (!PNL_BUD_KEY.test(k) || !isObj(x) || typeof x.name !== 'string') return;
      var name = pnlWord(x.name, PNL_BUD_NAME_MAX);
      if (!name) return;
      var plan = typeof x.plan === 'number' ? cents(x.plan) : 0;
      out.push({ key: k, name: name, at: typeof x.at === 'number' && isFinite(x.at) ? x.at : 9999, plan: plan > 0 ? plan : null });
    });
    return out.sort(function (a, b) { return a.at - b.at || a.key.localeCompare(b.key); });
  }
  function pnlBudRefLive(t, ref) {
    var m = /^([ckpo]):(.+)$/.exec(typeof ref === 'string' ? ref : '');
    if (m && m[1] === 'o') return pnlOwedRows(t).some(function (x) { return x.id === m[2]; });
    var map = m && isObj(t) ? (m[1] === 'c' ? t.charges : m[1] === 'k' ? t.cashLog : t.crew) : null;
    return isObj(map) && Object.prototype.hasOwnProperty.call(map, m[2]) && isObj(map[m[2]]);
  }
  function pnlBudTags(t, list) {
    var b = pnlBudsOf(t), src = b && isObj(b.tags) ? b.tags : null, out = {}, live = {};
    if (!src) return out;
    (list || pnlBudList(t)).forEach(function (x) { live[x.key] = true; });
    Object.keys(src).forEach(function (ref) {
      var k = src[ref];
      if (typeof k === 'string' && live[k] === true && pnlBudRefLive(t, ref)) out[ref] = k;
    });
    return out;
  }
  function pnlBudTagOf(t, ref) {
    var b = pnlBudsOf(t), src = b && isObj(b.tags) ? b.tags : null;
    var k = src && typeof ref === 'string' && pnlHas(src, ref) ? src[ref] : null;
    return typeof k === 'string' && pnlBudList(t).some(function (x) { return x.key === k; }) ? k : '';
  }
  function pnlBudTagKept(t, ref) {
    var b = pnlBudsOf(t), src = b && isObj(b.tags) ? b.tags : null;
    return !!src && typeof ref === 'string' && pnlHas(src, ref) && src[ref] != null;
  }
  function pnlBudChips(list) {
    var used = Object.create(null);
    PNL_BUD_SAID.forEach(function (w) { used[w] = true; });
    return (list || []).map(function (b) {
      var name = String(b.name), label = name, n = 1;
      while (used[label]) { n += 1; label = name + ' (' + n + ')'; }
      used[label] = true;
      return { key: b.key, label: label };
    });
  }
  function pnlBudLines(t, c) {
    var shown = pnlCatSet(t) ? c.lines.filter(function (l) { return pnlLineShown(t, l); }) : c.lines, label = Object.create(null), order = Object.create(null);
    shown.forEach(function (l, i) {
      if (l.key === 'merchTips' || l.key === 'reimbursements') return;
      label[l.key] = String(l.label == null ? '' : l.label); order[l.key] = i;
    });
    if (Math.abs(num(c.dayByDay)) > 0.004) { label[DAY_BY_DAY] = 'Day by day'; order[DAY_BY_DAY] = shown.length; }
    return { label: label, order: order, shown: shown };
  }
  function pnlSpentTotal(t, c) {
    var cc = c || calc(t), L = pnlBudLines(t, cc), n = 0;
    L.shown.forEach(function (l) { n += num(l.paid); });
    var feed = cardDebts(t).filter(function (d) { return isObj(d.feed); });
    if (feed.length && !L.shown.some(function (l) { return l.key === 'card'; })) feed.forEach(function (d) { n += cardSummary(d, t).remainder; });
    if (Math.abs(num(cc.dayByDay)) > 0.004) n += num(cc.dayByDay);
    otherDebts(t).forEach(function (d) { if (Math.abs(num(d.amount)) > 0.004) n += num(d.amount); });
    return cents(n);
  }
  function pnlBuds(t, c, spent) {
    var list = pnlBudList(t), out = { list: [], total: 0, none: 0, noneShown: 0 };
    if (!list.length) return out;
    var cc = c || calc(t), L = pnlBudLines(t, cc), tags = pnlBudTags(t, list), by = Object.create(null), lists = null;
    var onLine = function (line) { return pnlHas(L.label, line); };
    var paidTo = Object.create(null);
    list.forEach(function (b) {
      by[b.key] = { key: b.key, name: b.name, at: b.at, plan: b.plan, spent: 0, planned: 0, toPay: 0, owed: 0, n: 0, people: 0, groups: [], refs: {} };
      out.list.push(by[b.key]);
    });
    var labelOf = function (line) {
      if (onLine(line)) return L.label[line];
      lists = lists || pnlPeopleCats(t);
      return pnlHas(lists, line) && lists[line] ? String(lists[line]) : line === 'members' ? 'Members' : 'Crew';
    };
    var groupOf = function (m, line) {
      var g = m.groups.filter(function (x) { return x.key === line; })[0];
      if (!g) { g = { key: line, label: labelOf(line), amount: 0, rows: [], people: [], owed: [], at: pnlHas(L.order, line) ? L.order[line] : 9999 }; m.groups.push(g); }
      return g;
    };
    var put = function (m, line, x, kind, amount, crewId) {
      var g = groupOf(m, line), ref = kind + ':' + x.id;
      g.rows.push({ ref: ref, kind: kind, id: x.id, date: parseDay(x.date) ? x.date : '', amount: cents(amount), whole: cents(x.amount), crewId: crewId || null,
        name: kind === 'k' ? String(x.note || x.label || 'Merch cash') : String(x.merchant || 'Charge'), at: num(x.createdAt) });
      g.amount += num(amount); m.spent += num(amount); m.refs[ref] = true;
    };
    [['c', t.charges], ['k', t.cashLog]].forEach(function (pair) {
      var kind = pair[0];
      rows(pair[1]).forEach(function (x) {
        if (kind === 'c' ? x.accounted : CASH_MOVES[x.category]) return;
        var shares = isPeopleCat(t, x.category) ? crewShares(t, x).shares : [];
        shares.forEach(function (s) { paidTo[s.crewId] = (pnlHas(paidTo, s.crewId) ? paidTo[s.crewId] : 0) + num(s.amount); });
        var own = tags[kind + ':' + x.id];
        if (own) {
          chargeLineParts(t, x).forEach(function (q) { if (onLine(q.line)) put(by[own], q.line, x, kind, q.amount); });
          return;
        }
        shares.forEach(function (s) {
          var b = tags['p:' + s.crewId], line = personLine(t, s.crewId, s.person);
          if (b && onLine(line)) put(by[b], line, x, kind, s.amount, s.crewId);
        });
      });
    });
    rows(t.crew).forEach(function (p) {
      var b = tags['p:' + p.id];
      if (!b) return;
      var m = by[b], line = personLine(t, p.id, p), planned = cents(crewPay(t, p)), paid = cents(pnlHas(paidTo, p.id) ? paidTo[p.id] : 0);
      var toPay = planned > 0 ? cents(Math.max(0, planned - paid)) : 0;
      if (line === 'members' && !onLine('members')) line = 'crew';
      groupOf(m, line).people.push({ id: p.id, name: String(p.name || '').trim() || 'No name', title: String(p.title || '').trim(), planned: planned, paid: paid, toPay: toPay });
      m.planned += planned; m.toPay += toPay; m.people += 1;
    });
    pnlOwedRows(t).forEach(function (x) {
      var b = tags['o:' + x.id];
      if (!b) return;
      var m = by[b], line = chargeLine(t, x);
      if (!onLine(line) && onLine(x.category)) line = x.category;
      groupOf(m, line).owed.push({ ref: 'o:' + x.id, kind: 'o', id: x.id, name: x.what || labelOf(line), amount: x.amount, at: x.at });
      m.toPay += x.amount; m.owed += x.amount; m.refs['o:' + x.id] = true;
    });
    out.total = spent && typeof spent === 'object' ? cents(num(spent.credit) + num(spent.debit) + num(spent.cash)) : pnlSpentTotal(t, cc);
    out.list.forEach(function (m) {
      m.spent = cents(m.spent); m.planned = cents(m.planned); m.toPay = cents(m.toPay); m.owed = cents(m.owed); m.n = Object.keys(m.refs).length; delete m.refs;
      m.left = m.plan != null ? cents(m.plan - m.spent - m.toPay) : null;
      m.over = m.plan != null && cents(m.spent + m.toPay - m.plan) > 0 ? cents(m.spent + m.toPay - m.plan) : 0;
      m.groups.sort(function (a, b) { return a.at - b.at || String(a.label).localeCompare(String(b.label)); });
      m.groups.forEach(function (g) {
        g.amount = cents(g.amount);
        g.rows.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || b.at - a.at; });
        g.people.sort(function (a, b) { return a.name.localeCompare(b.name); });
        g.owed.sort(function (a, b) { return b.at - a.at || a.id.localeCompare(b.id); });
      });
    });
    out.none = cents(out.total - out.list.reduce(function (n, m) { return n + m.spent; }, 0));
    var whole = footTo(out.list.map(function (m) { return m.spent; }).concat([out.none]), out.total, 0.01);
    out.list.forEach(function (m, i) {
      m.shown = whole[i];
      var gw = footTo(m.groups.map(function (g) { return g.amount; }), m.shown, 0.01);
      m.groups.forEach(function (g, j) {
        g.shown = gw[j];
        var rw = footTo(g.rows.map(function (r) { return r.amount; }), g.shown, 0.01);
        g.rows.forEach(function (r, k) { r.shown = rw[k]; });
      });
    });
    out.noneShown = whole[whole.length - 1];
    return out;
  }
  function pnlBudOne(m, key) { return ((m && m.list) || []).filter(function (b) { return b.key === key; })[0] || null; }
  function pnlBudSay(n) { return Math.abs(round(num(n))) >= 1 ? money(n) : moneyCents(n); }
  function pnlBudLeft(m) {
    var exact = cents(num(m.plan) - num(m.spent) - num(m.toPay));
    if (exact < 0) return { text: 'Over by ' + money(-exact), over: true };
    return { text: money(exact) + ' left', over: false };
  }
  function pnlBudRowWords(m) {
    var bits = [], over = false, owe = num(m.toPay) > 0.004;
    if (m.plan != null) {
      var w = pnlBudLeft(m);
      over = w.over;
      if (!over) bits.push('of ' + money(m.plan));
      if (owe) bits.push('Still to pay ' + pnlBudSay(m.toPay));
      bits.push(w.text);
    } else if (owe) bits.push('Still to pay ' + pnlBudSay(m.toPay));
    return { text: bits.join(' · '), over: over };
  }
  function pnlBudWords(m) {
    var bits = ['Spent ' + money(m.shown)], over = false;
    if (num(m.toPay) > 0.004) bits.push('Still to pay ' + pnlBudSay(m.toPay));
    if (m.plan != null) {
      var w = pnlBudLeft(m);
      over = w.over;
      bits.push('Budget ' + money(m.plan), w.text);
    }
    return { text: bits.join(' · '), over: over };
  }
  var PNL_BUD_HOW = { k: 'Merch cash', o: 'Not paid yet' };
  function pnlBudHow(t, r) {
    if (PNL_BUD_HOW[r.kind]) return PNL_BUD_HOW[r.kind];
    var x = isObj(t) && isObj(t.charges) && isObj(t.charges[r.id]) ? t.charges[r.id] : {};
    return x.cash ? 'Cash' : x.paid ? 'Debit' : 'Credit';
  }
  function pnlBudPersonWords(p) {
    var pay = p.planned > 0.004 ? ['Planned ' + money(p.planned), p.paid > p.planned + 0.004 ? 'Paid ' + pnlBudSay(p.paid - p.planned) + ' over'
      : p.toPay > 0.004 ? pnlBudSay(p.toPay) + ' left to pay' : 'Paid in full'] : ['No pay planned'];
    return [p.title].concat(pay).filter(Boolean).join(' · ');
  }
  function pnlBudLeftSaid(b) { return b.plan == null ? '' : b.left < 0 ? 'Over by ' + moneyCents(-b.left) : moneyCents(b.left) + ' left'; }
  function pnlBudSummary(t, c) {
    var m = pnlBuds(t, c || calc(t));
    if (!m.list.length) return null;
    var join = function (list) { return list.filter(Boolean).join(' · '); };
    var crew = isObj(t.crew) ? t.crew : {};
    var whoOf = function (r) { var p = r.crewId && isObj(crew[r.crewId]) ? crew[r.crewId] : null; return p ? 'for ' + (p.name || 'them') : ''; };
    var partOf = function (r) { return Math.abs(r.amount - r.whole) > 0.004 ? 'part of ' + money(r.whole) : ''; };
    var lines = m.list.map(function (b) {
      var w = pnlBudRowWords(b);
      return { label: b.name, amount: b.spent, hint: w.text, say: money(b.shown), over: w.over };
    });
    lines.push({ label: 'Not in a budget', amount: m.none, hint: '', say: money(m.noneShown) });
    var top = m.list.map(function (b) { return [b.name, b.spent, b.toPay, b.plan == null ? '' : b.plan, pnlBudLeftSaid(b)]; })
      .concat([['Not in a budget', m.none, '', '', ''], ['Total spent', m.total, '', '', '']]);
    var sections = [{ key: 'buds', title: 'Budgets', lines: lines, total: { label: 'Total spent', amount: m.total }, notes: [], cont: true,
      cols: [{ t: 'Budget', w: 176 }, { t: 'Spent', w: 80, a: 'r', money: true }, { t: 'Still to pay', w: 80, a: 'r', money: true },
        { t: 'Amount', w: 80, a: 'r', money: true }, { t: 'Left or over', w: 100, a: 'r' }], rows: top, bold: [top.length - 1] }];
    var tab = [['Budget', 'Category', 'Date', 'Expense', 'Paid', 'Amount']], tabBold = [0];
    m.list.forEach(function (b) {
      if (!b.groups.length) return;
      var own = [], pdf = [], pdfBold = [];
      var row = function (cells, bold) {
        if (bold) { pdfBold.push(pdf.length); tabBold.push(tab.length); }
        pdf.push(cells); tab.push([b.name].concat(cells));
      };
      b.groups.forEach(function (g) {
        if (!g.people.length && !g.rows.length) return;
        own.push({ label: g.label, amount: g.amount, hint: '', say: money(g.shown) });
        g.people.forEach(function (p) {
          var said = pnlBudPersonWords(p);
          own.push({ label: p.name, amount: null, hint: said, under: true });
          row([g.label, '', p.name + ' · ' + said, '', '']);
        });
        g.rows.forEach(function (r) {
          var how = pnlBudHow(t, r);
          own.push({ label: r.name, amount: r.amount, hint: join([sumDay(r.date, true), how, whoOf(r), partOf(r)]), say: money(r.shown), under: true });
          row([g.label, r.date, join([r.name, whoOf(r), partOf(r)]), how, r.amount]);
        });
        row([g.label, '', 'Total', '', g.amount], true);
      });
      row(['', '', 'Spent', '', b.spent], true);
      var owed = [], after = [];
      b.groups.forEach(function (g) { g.owed.forEach(function (x) { owed.push({ x: x, label: g.label }); }); });
      if (owed.length) {
        after.push({ label: 'Not paid yet', amount: b.owed, hint: '', say: money(b.owed) });
        owed.forEach(function (o) {
          after.push({ label: o.x.name, amount: o.x.amount, hint: o.label + ' · Not paid yet', say: money(o.x.amount), under: true });
          row([o.label, '', o.x.name, 'Not paid yet', o.x.amount]);
        });
        row(['Not paid yet', '', 'Total', '', b.owed], true);
      }
      var toPay = num(b.toPay) > 0.004;
      if (toPay) row(['', '', 'Still to pay', '', b.toPay], true);
      sections.push({ key: 'bud:' + b.key, title: b.name, sub: join(['Budget' + (b.plan != null ? ' of ' + money(b.plan) : ''), b.plan != null ? pnlBudLeft(b).text : '']),
        lines: own, total: { label: 'Spent', amount: b.spent, say: money(b.shown) }, after: after,
        more: toPay ? [{ label: 'Still to pay', amount: b.toPay, say: pnlBudSay(b.toPay) }] : [], notes: [], tab: false, cont: true,
        cols: [{ t: 'Category', w: 92 }, { t: 'Date', w: 64 }, { t: 'Expense', w: 196 }, { t: 'Paid', w: 70 }, { t: 'Amount', w: 94, a: 'r', money: true }],
        rows: pdf, bold: pdfBold });
    });
    tab.push([]);
    tabBold.push(tab.length);
    tab.push(['Budget', 'Spent', 'Still to pay', 'Amount', 'Left or over']);
    m.list.forEach(function (b) { tab.push([b.name, b.spent, b.toPay, b.plan == null ? '' : b.plan, b.left == null ? '' : b.left]); });
    tab.push(['Not in a budget', m.none, '', '', '']);
    tabBold.push(tab.length);
    tab.push(['TOTAL SPENT', m.total, '', '', '']);
    return { sections: sections, rows: tab, bold: tabBold };
  }
  function pnlBudNameWhy(t, name, key) {
    var nm = pnlWord(name, PNL_BUD_NAME_MAX), plain = pnlCatPlain(nm);
    if (!nm) return 'Name it first';
    if (!plain) return 'Use a letter or a number in its name';
    if (PNL_BUD_SAID.some(function (w) { return pnlCatPlain(w) === plain; })) return '“' + nm + '” can’t be a budget’s name';
    var same = pnlBudList(t).filter(function (b) { return b.key !== key && pnlCatPlain(b.name) === plain; })[0];
    return same ? '“' + same.name + '” is already a budget here' : '';
  }
  function pnlBudAmount(v) {
    var n = typeof v === 'number' ? cents(v) : v == null || v === '' ? 0 : cents(num(v));
    return n > 0 ? n : null;
  }
  function pnlBudNew(t, name, plan, id) {
    if (!isPnlBook(t)) return { why: 'This isn’t a P&L.' };
    var why = pnlBudNameWhy(t, name, null);
    if (why) return { why: why };
    var key = 'b-' + String(id == null ? '' : id).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 30);
    var had = pnlBudsOf(t), taken = !!had && isObj(had.list) && Object.prototype.hasOwnProperty.call(had.list, key);
    if (!PNL_BUD_KEY.test(key) || taken) return { why: 'Couldn’t make it. Try again.' };
    var top = 0;
    pnlBudList(t).forEach(function (b) { if (b.at < 9999 && b.at > top) top = b.at; });
    var e = { name: pnlWord(name, PNL_BUD_NAME_MAX), at: Math.floor(top) + 1 }, p = pnlBudAmount(plan);
    if (p != null) e.plan = p;
    var patch = { pnlBuds: { list: {} } };
    patch.pnlBuds.list[key] = e;
    return { patch: patch, key: key, name: e.name };
  }
  function pnlBudNewTag(t, name, plan, id, ref) {
    var r = pnlBudNew(t, name, plan, id);
    if (!r.patch || !pnlBudRefLive(t, ref)) return r;
    r.patch.pnlBuds.tags = {};
    r.patch.pnlBuds.tags[ref] = r.key;
    return r;
  }
  function pnlBudChange(t, key, o) {
    var was = pnlBudList(t).filter(function (b) { return b.key === key; })[0];
    if (!was) return { why: 'That budget isn’t here anymore.' };
    o = isObj(o) ? o : {};
    var e = {};
    if ('name' in o) {
      var why = pnlBudNameWhy(t, o.name, key);
      if (why) return { why: why };
      var nm = pnlWord(o.name, PNL_BUD_NAME_MAX);
      if (nm !== was.name) e.name = nm;
    }
    if ('plan' in o) { var p = pnlBudAmount(o.plan); if (p !== was.plan) e.plan = p; }
    if (!Object.keys(e).length) return { patch: {} };
    var patch = { pnlBuds: { list: {} } };
    patch.pnlBuds.list[key] = e;
    return { patch: patch };
  }
  function pnlBudTag(t, ref, key) {
    if (!isPnlBook(t) || !pnlBudRefLive(t, ref)) return null;
    var list = pnlBudList(t), now = pnlBudTags(t, list)[ref] || '';
    if (key && !list.some(function (b) { return b.key === key; })) return null;
    if ((key || '') === now) return null;
    var patch = { pnlBuds: { tags: {} } };
    patch.pnlBuds.tags[ref] = key || null;
    return { patch: patch };
  }
  function pnlBudDelete(t, key) {
    var list = pnlBudList(t), b = list.filter(function (x) { return x.key === key; })[0];
    if (!b) return null;
    var raw = pnlBudsOf(t), src = isObj(raw.tags) ? raw.tags : {}, live = pnlBudTags(t, list), n = 0, people = 0;
    var patch = { pnlBuds: { list: {} } }, tags = {};
    patch.pnlBuds.list[key] = null;
    Object.keys(src).forEach(function (ref) {
      if (src[ref] !== key) return;
      tags[ref] = null;
      if (live[ref] === key) { if (ref.charAt(0) === 'p') people += 1; else n += 1; }
    });
    if (Object.keys(tags).length) patch.pnlBuds.tags = tags;
    return { patch: patch, name: b.name, n: n, people: people };
  }
  function pnlBudEntry(t, kind, id) {
    var out = { own: '', via: [] }, list = pnlBudList(t);
    var map = kind === 'k' ? (isObj(t) ? t.cashLog : null) : kind === 'o' ? (isObj(t) ? t.pnlOwed : null) : (isObj(t) ? t.charges : null), x = isObj(map) && isObj(map[id]) ? map[id] : null;
    if (!x || !list.length) return out;
    var tags = pnlBudTags(t, list), names = {};
    list.forEach(function (b) { names[b.key] = b.name; });
    out.own = tags[kind + ':' + id] || '';
    if (out.own || kind === 'o' || !isPeopleCat(t, x.category)) return out;
    crewShares(t, Object.assign({ id: id }, x)).shares.forEach(function (s) {
      var b = tags['p:' + s.crewId], who = String(s.person.name || '').trim() || 'them';
      if (b && !out.via.some(function (v) { return v.key === b && v.who === who; })) out.via.push({ key: b, name: names[b], who: who });
    });
    return out;
  }
  var PNL_OWED_WHAT_MAX = 60;
  function pnlOwedOk(k) { return typeof k === 'string' && k !== 'commission' && pnlCatKeyOk(k); }
  function pnlOwedRows(t) {
    if (!isPnlBook(t) || !isObj(t.pnlOwed)) return [];
    var src = t.pnlOwed, out = [];
    Object.keys(src).forEach(function (id) {
      var x = src[id];
      if (!isObj(x) || !pnlOwedOk(x.category)) return;
      var amt = cents(num(x.amount));
      if (!(amt > 0)) return;
      out.push({ id: id, category: x.category, amount: amt, what: pnlWord(x.what, PNL_OWED_WHAT_MAX), at: typeof x.at === 'number' && isFinite(x.at) ? x.at : 0,
        by: pnlWord(x.by, 60), crewId: typeof x.crewId === 'string' && x.crewId ? x.crewId : null });
    });
    return out.sort(function (a, b) { return b.at - a.at || a.id.localeCompare(b.id); });
  }
  function pnlOwedOn(t, key) {
    return pnlOwedRows(t).filter(function (x) { var k = chargeLine(t, x); return (k === 'members' ? 'crew' : k) === key; });
  }
  function pnlOwedOne(t, id) { return pnlOwedRows(t).filter(function (x) { return x.id === id; })[0] || null; }
  function pnlOwedBudPatch(t, ref, key, made, madeId) {
    if (made) {
      var r = pnlBudNew(t, made, null, madeId);
      if (!r.patch) return { why: r.why };
      r.patch.pnlBuds.tags = {};
      r.patch.pnlBuds.tags[ref] = r.key;
      return { patch: r.patch };
    }
    if (!key || !pnlBudList(t).some(function (b) { return b.key === key; })) return { patch: null };
    var patch = { pnlBuds: { tags: {} } };
    patch.pnlBuds.tags[ref] = key;
    return { patch: patch };
  }
  function pnlOwedNew(t, o) {
    o = isObj(o) ? o : {};
    if (!isPnlBook(t)) return { why: 'This isn’t a P&L.' };
    var amt = cents(num(o.amount));
    if (!(amt > 0)) return { why: 'Enter how much it is' };
    if (!pnlOwedOk(o.category)) return { why: 'Pick a category' };
    if (isPeopleCat(t, o.category)) return { why: 'A list of people has no Not paid yet: what is still owed is on each person’s page.' };
    var id = String(o.id == null ? '' : o.id);
    if (!id || (isObj(t.pnlOwed) && pnlHas(t.pnlOwed, id))) return { why: 'Couldn’t save it. Try again.' };
    var e = { category: o.category, amount: amt, at: typeof o.at === 'number' && isFinite(o.at) ? o.at : Date.now() };
    var what = pnlWord(o.what, PNL_OWED_WHAT_MAX), by = pnlWord(o.by, 60);
    if (what) e.what = what;
    if (by) e.by = by;
    var patch = { pnlOwed: {} };
    patch.pnlOwed[id] = e;
    var bp = pnlOwedBudPatch(t, 'o:' + id, o.bud, o.made, o.madeId);
    if (bp.why) return { why: bp.why };
    return { patch: bp.patch ? pnlMerge(patch, bp.patch) : patch, id: id };
  }
  function pnlOwedPaid(t, id, o) {
    var x = pnlOwedOne(t, id);
    if (!x) return { why: 'That isn’t here anymore.' };
    o = isObj(o) ? o : {};
    if (['spent', 'paid', 'cash'].indexOf(o.how) < 0) return { why: 'Pick credit, debit or cash' };
    var nid = String(o.newId == null ? '' : o.newId);
    if (!nid || (isObj(t.charges) && pnlHas(t.charges, nid)) || (isObj(t.cashLog) && pnlHas(t.cashLog, nid))) return { why: 'Couldn’t save it. Try again.' };
    var now = typeof o.now === 'number' && isFinite(o.now) ? o.now : Date.now(), day = parseDay(o.date) ? o.date : '';
    var label = x.what || pnlWord(o.label, PNL_OWED_WHAT_MAX) || bookCatLabels(t)[x.category] || 'Charge';
    var toLog = o.how === 'cash' && o.merch === true && !pnlNoMerchLog(t);
    var patch = { pnlOwed: {} }, e;
    patch.pnlOwed[id] = null;
    if (toLog) {
      e = { amount: x.amount, label: label, category: x.category, createdAt: now };
      patch.cashLog = {};
      patch.cashLog[nid] = e;
    } else {
      e = { merchant: label, amount: x.amount, category: x.category, accounted: false, manual: true, paid: o.how !== 'spent', createdAt: now };
      if (o.how === 'cash') e.cash = true;
      patch.charges = {};
      patch.charges[nid] = e;
    }
    if (day) e.date = day;
    if (x.crewId) e.crewId = x.crewId;
    var tag = pnlBudTags(t)['o:' + id] || '';
    if (tag || pnlBudTagKept(t, 'o:' + id)) {
      patch.pnlBuds = { tags: {} };
      patch.pnlBuds.tags['o:' + id] = null;
      if (tag) patch.pnlBuds.tags[(toLog ? 'k:' : 'c:') + nid] = tag;
    }
    return { patch: patch, kind: toLog ? 'k' : 'c', id: nid };
  }
  function pnlOwedEdit(t, id, o) {
    var x = pnlOwedOne(t, id);
    if (!x) return { why: 'That isn’t here anymore.' };
    o = isObj(o) ? o : {};
    var amt = cents(num(o.amount));
    if (!(amt > 0)) return { why: 'Enter how much it is' };
    var what = o.what === undefined ? x.what : pnlWord(o.what, PNL_OWED_WHAT_MAX), e = {};
    if (amt !== x.amount) e.amount = amt;
    if (what !== x.what) e.what = what || null;
    if (!Object.keys(e).length) return { patch: {} };
    var patch = { pnlOwed: {} };
    patch.pnlOwed[id] = e;
    return { patch: patch };
  }
  function pnlOwedDelete(t, id) {
    if (!pnlOwedOne(t, id)) return null;
    var patch = { pnlOwed: {} };
    patch.pnlOwed[id] = null;
    if (pnlBudTagKept(t, 'o:' + id)) { patch.pnlBuds = { tags: {} }; patch.pnlBuds.tags['o:' + id] = null; }
    return { patch: patch };
  }
  function pnlOwedFromEntry(t, kind, eid, o) {
    o = isObj(o) ? o : {};
    var map = kind === 'k' ? (isObj(t) ? t.cashLog : null) : (isObj(t) ? t.charges : null), x = isObj(map) && isObj(map[eid]) ? map[eid] : null;
    if (!x) return { why: 'That entry isn’t there anymore.' };
    if (kind === 'c' && !x.manual) return { why: 'Only an entry logged by hand can be Not paid yet.' };
    var ref = kind + ':' + eid, kept = pnlBudTags(t)[ref] || '';
    var r = pnlOwedNew(t, { id: o.id, category: o.category, amount: o.amount, what: o.what, by: o.by, at: o.at,
      bud: o.bud === undefined ? kept : o.bud, made: o.made, madeId: o.madeId });
    if (!r.patch) return r;
    var patch = r.patch;
    if (kind === 'k') { patch.cashLog = {}; patch.cashLog[eid] = null; } else { patch.charges = {}; patch.charges[eid] = null; }
    if (pnlBudTagKept(t, ref)) { patch.pnlBuds = patch.pnlBuds || {}; patch.pnlBuds.tags = patch.pnlBuds.tags || {}; patch.pnlBuds.tags[ref] = null; }
    return { patch: patch, id: r.id };
  }
  var PNL_UPLOAD_MAX = 120;
  function pnlUploadCat(t, name) {
    var plain = pnlCatPlain(name);
    if (!plain) return null;
    var hit = function (c) { return pnlCatPlain(c.label) === plain || (c.key.indexOf('x-') !== 0 && pnlCatPlain(pnlBuiltInLabel(c.key)) === plain); };
    var now = pnlCatsNow(t).filter(hit)[0];
    if (now) return { key: now.key, label: now.label, isNew: false, people: now.people };
    var back = pnlCatsBack(t).filter(hit)[0];
    if (back) return { key: back.key, label: back.name || back.label, isNew: true, people: back.key === 'crew' || back.people };
    var key = slugCategory(name), label = pnlWord(name, PNL_CAT_NAME_MAX);
    return key && label ? { key: key, label: label, isNew: true, people: false } : null;
  }
  function pnlUploadList(t, name) {
    var plain = pnlCatPlain(name), lists = pnlPeopleCats(t), hit = 'crew';
    Object.keys(lists).forEach(function (k) { if (plain && pnlCatPlain(lists[k]) === plain) hit = k; });
    return hit;
  }
  function pnlUploadAfter(t, m) {
    if (!isObj(m) || !isObj(m.days) || !m.days.on || pnlCardDays(t)) return t;
    var dp = pnlKindEditPatch(t, m.days.answers, true);
    return dp && Object.keys(dp).length ? pnlMerge(t, dp) : t;
  }
  function pnlUploadDay(t, m, today) {
    var span = pnlBookSpan(pnlUploadAfter(t, m)), d = parseDay(today) ? today : tourToday();
    return span && d > span.to ? span.to : span && d < span.from ? span.from : d;
  }
  function pnlUploadPay(t, p) {
    if (!isObj(p)) return { per: 'other', rate: 0, pay: 0, planned: 0, flat: false };
    if (p.per !== 'day' && p.per !== 'week') { var f = cents(num(p.pay)); return { per: 'other', rate: 0, pay: f, planned: f, flat: false }; }
    var planned = cents(crewPay(t, { per: p.per, rate: num(p.rate), pay: 0 }));
    var want = cents(num(p.total) > 0 ? num(p.total) : num(p.days) > 0 ? num(p.rate) * num(p.days) / (p.per === 'week' ? 7 : 1) : 0);
    if (want > 0 && Math.abs(want - planned) > 0.004) return { per: 'other', rate: 0, pay: want, planned: want, flat: true };
    return { per: p.per, rate: num(p.rate), pay: 0, planned: planned, flat: false };
  }
  function pnlUploadModel(t, out) {
    var o = isObj(out) ? out : {}, type = pnlType(t), showy = type === 'show' || type === 'tour';
    var m = { mode: o.kind === 'spent' ? 'spent' : 'plan', cats: [], people: [], income: [], advance: [], days: null, left: [] };
    if (!type) return m;
    var amt = function (v) { var n = cents(num(v)); return n > 0 ? n : 0; };
    var words = function (v) { return pnlWord(v, 80); };
    var more = [];
    var arr = function (v, one, many, worth) {
      var all = (Array.isArray(v) ? v : []).filter(isObj);
      if (all.length > PNL_UPLOAD_MAX) {
        var rest = all.slice(PNL_UPLOAD_MAX);
        more.push({ words: rest.length + ' more ' + (rest.length === 1 ? one : many), more: true, why: 'Not read: too many at once. Upload the rest on its own.',
          amount: cents(rest.reduce(function (n, x) { return n + amt(worth ? worth(x) : x.amount); }, 0)) });
      }
      return all.slice(0, PNL_UPLOAD_MAX);
    };
    var exp = normExpenses(t.expenses), seq = 0, next = function (p) { seq += 1; return p + seq; };
    var byKey = {};
    arr(o.lines, 'line', 'lines').forEach(function (l) {
      var a = amt(l.amount), w = words(l.words) || words(l.category);
      var c = pnlUploadCat(t, l.category);
      if (!c) { m.left.push({ words: w || 'A line', amount: a, why: 'No category' }); return; }
      if (!a) { m.left.push({ words: w || c.label, amount: 0, why: 'No amount' }); return; }
      var row = byKey[c.key];
      if (!row) {
        row = byKey[c.key] = { id: next('c'), key: c.key, label: c.label, isNew: c.isNew, people: c.people, amount: 0, lines: [], on: true, had: '' };
        m.cats.push(row);
      }
      row.lines.push({ amount: a, words: w || c.label });
      row.amount = cents(row.amount + a);
    });
    var pool = {};
    rows(t.charges).forEach(function (ch) {
      if (ch.upload !== true || typeof ch.category !== 'string') return;
      (pool[ch.category] = pool[ch.category] || []).push({ amount: cents(num(ch.amount)), plain: pnlCatPlain(ch.merchant), used: false });
    });
    m.cats.forEach(function (row) {
      var plan = exp[row.key] && exp[row.key].projected;
      row.planHad = plan != null && num(plan) > 0 && !row.people ? cents(plan) : 0;
      row.figured = row.key === 'commission';
      var mine = pool[row.key] || [];
      row.lines.forEach(function (l) {
        var plain = pnlCatPlain(pnlWord(l.words, 60) || row.label);
        var hit = mine.filter(function (s) { return !s.used && s.amount === l.amount && s.plain === plain; })[0];
        l.had = !!hit; l.maybe = false;
        if (hit) hit.used = true;
      });
      row.lines.forEach(function (l) {
        if (l.had) return;
        var hit = mine.filter(function (s) { return !s.used && s.amount === l.amount; })[0];
        if (hit) { hit.used = true; l.maybe = true; }
      });
      row.spentHad = row.lines.every(function (l) { return l.had; });
      var maybe = row.lines.filter(function (l) { return l.maybe; });
      row.maybe = maybe.length ? { id: next('m'), on: false, n: maybe.length, amount: cents(maybe.reduce(function (n, l) { return n + l.amount; }, 0)) } : null;
    });
    var dd = isObj(o.days) ? o.days : null;
    if (dd && !pnlCardDays(t)) {
      var shows = arr(dd.shows, 'show', 'shows', function () { return 0; }).filter(function (s) { return parseDay(s.date); }).map(function (s) { return { d: s.date, c: pnlWord(s.city, 50), v: pnlWord(s.venue, 50) }; });
      var picked = (Array.isArray(dd.dates) ? dd.dates : []).filter(function (x) { return typeof x === 'string' && !!parseDay(x); });
      if (type === 'studio' && !picked.length && parseDay(dd.from)) {
        for (var day = dd.from, k = 0; day <= (parseDay(dd.to) && dd.to >= dd.from ? dd.to : dd.from) && k < PNL_DATES_MAX; day = addDays(day, 1), k += 1) picked.push(day);
      }
      var first = shows[0] || {};
      var ans = { type: type, name: pnlBookName(t.name) || 'P&L', dates: picked, list: type === 'tour' ? shows : [],
        from: parseDay(dd.from) ? dd.from : type === 'show' && first.d ? first.d : '', to: parseDay(dd.to) ? dd.to : '',
        city: pnlWord(dd.city, 50) || first.c || (pnlShowPlace(t) || {}).c || '', venue: pnlWord(dd.venue, 50) || first.v || (pnlShowPlace(t) || {}).v || '' };
      var parts = pnlKindParts(ans);
      if (parts && (parts.from || parts.dates.length)) {
        m.days = { id: next('d'), answers: ans, on: true, had: '',
          words: type === 'studio' ? sumPlural(parts.dates.length, 'day') + ' · ' + studioSpanWords(parts.from, parts.to)
            : [studioSpanWords(parts.from, parts.to), type === 'tour' && parts.list.length ? sumPlural(parts.list.length, 'show') : '',
              type === 'show' ? [ans.venue, ans.city].filter(Boolean).join(', ') : ''].filter(Boolean).join(' · ') };
      } else if (parseDay(dd.from) || picked.length || shows.length) m.left.push({ words: 'Its days', amount: 0, why: pnlKindCheck(ans) || 'They don’t fit a ' + pnlTypeLabel(type) + ' P&L' });
    }
    var lists = pnlPeopleCats(t);
    arr(o.people, 'person', 'people', function (p) { return p.total; }).forEach(function (p) {
      var name = pnlWord(p.name, 60);
      if (!name) { m.left.push({ words: words(p.role) || 'A person', amount: amt(p.total) || amt(p.rate), why: 'No name' }); return; }
      var list = pnlUploadList(t, p.list), per = p.per === 'day' || p.per === 'week' ? p.per : 'other';
      var rate = per === 'other' ? 0 : amt(p.rate), total = amt(p.total), days = Math.min(PNL_DATES_MAX, Math.max(0, Math.round(num(p.days))));
      if (per !== 'other' && !rate) { per = 'other'; }
      var same = rows(t.crew).filter(function (q) { return whoKey(q.name) === whoKey(name); })[0];
      m.people.push({ id: next('p'), name: name, role: pnlWord(p.role, 60), list: list, listLabel: list === 'crew' ? 'Crew' : lists[list],
        per: per, rate: rate, pay: per === 'other' ? total : 0, total: per === 'other' ? 0 : total, days: per === 'other' ? 0 : days, on: !same,
        had: same ? 'Already on ' + (pnlListOf(t, same.id) === 'crew' ? 'Crew' : lists[pnlListOf(t, same.id)]) : '' });
    });
    var had = rows(t.otherIncome);
    var sameDay = function (a, b) { return !parseDay(a) || !parseDay(b) || a === b; };
    var sameIncome = function (kind, a, d) {
      return had.some(function (x) { return x.kind === kind && cents(x.amount) === a && sameDay(d, x.date); });
    };
    var advs = [];
    var advRow = function (a, from, d) {
      var dup = had.some(function (y) { return y.kind === 'advance' && cents(y.amount) === a && sameDay(d, y.date) && (!from || !y.from || pnlCatPlain(y.from) === pnlCatPlain(from)); });
      var twice = !dup && advs.some(function (y) { return y.amount === a && sameDay(d, y.date); });
      var row = { id: next('a'), kind: 'advance', label: 'Advance' + (from ? ' from ' + from : ''), from: from, amount: a, date: d, on: !dup && !twice,
        had: dup ? (type === 'studio' ? 'Already there' : 'Already logged') : '', note: twice ? 'Same as the advance above' : '' };
      advs.push(row);
      (type === 'studio' ? m.advance : m.income).push(row);
    };
    var readAdvances = function () {
      arr(o.advance, 'advance', 'advances').forEach(function (x) {
        var a = amt(x.amount), from = pnlWord(x.from, PNL_ADVANCE_FROM_MAX), d = parseDay(x.date) ? x.date : '';
        if (!a) { m.left.push({ words: 'Advance' + (from ? ' from ' + from : ''), amount: 0, why: 'No amount' }); return; }
        advRow(a, from, d);
      });
    };
    if (type === 'studio') readAdvances();
    var kinds = OTHER_INCOME_KINDS.map(function (k) { return k.key; });
    arr(o.income, 'income line', 'income lines').forEach(function (x) {
      var a = amt(x.amount), kind = kinds.indexOf(x.kind) >= 0 ? x.kind : 'other', w = words(x.words);
      if (!a) { m.left.push({ words: w || otherKindLabel(kind), amount: 0, why: 'No amount' }); return; }
      if (kind === 'guarantee' && !showy) { m.left.push({ words: w || 'Guarantee', amount: a, why: 'A ' + pnlTypeLabel(type) + ' P&L has no Guarantee' }); return; }
      var d = parseDay(x.date) ? x.date : '';
      if (kind === 'advance') { advRow(a, '', d); return; }
      var dup = sameIncome(kind, a, d);
      m.income.push({ id: next('i'), kind: kind, label: kind === 'other' && otherNote(w) ? otherNote(w) : otherKindLabel(kind), words: kind === 'other' ? otherNote(w) : '',
        amount: a, date: d, on: !dup, had: dup ? 'Already logged' : '' });
    });
    if (type !== 'studio') readAdvances();
    m.left = m.left.concat(more);
    return m;
  }
  function pnlUploadPatch(t, m, o) {
    o = isObj(o) ? o : {};
    if (!isPnlBook(t) || !isObj(m)) return null;
    var mode = o.mode === 'spent' ? 'spent' : 'plan', now = typeof o.now === 'number' ? o.now : Date.now(), up = String(o.id || ('upload-' + now));
    var patch = {}, work = t, n = 0, plan = 0, spent = 0, inc = 0, seq = 0, entries = 0;
    var put = function (p) { patch = pnlMerge(patch, p); work = pnlMerge(work, p); };
    var key = function (pre) { seq += 1; return pre + up.replace(/^upload-/, '') + '-' + seq; };
    var catOf = function (row) {
      if (!row.isNew || pnlCatsNow(work).some(function (c) { return c.key === row.key; })) return row.key;
      var add = pnlCatAdd(work, row.label, row.people);
      if (!add.patch) return null;
      put(add.patch);
      return add.key;
    };
    if (m.days && m.days.on && !pnlCardDays(t)) {
      var dp = pnlKindEditPatch(t, m.days.answers, !!o.keepLog);
      if (dp && Object.keys(dp).length) { put(dp); n += 1; }
    }
    var day = parseDay(o.day) ? o.day : pnlUploadDay(work, null, o.today);
    (m.cats || []).forEach(function (row) {
      if (mode === 'plan') {
        if (!row.on || row.people || row.planHad || row.figured) return;
        var k = catOf(row);
        if (!k) return;
        var e = {}; e[k] = { projected: row.amount };
        put({ expenses: e });
        n += 1; plan = cents(plan + row.amount);
        return;
      }
      var lines = (row.lines || []).filter(function (l) { return !l.had && (l.maybe ? !!(row.maybe && row.maybe.on) : !!row.on); });
      if (!lines.length) return;
      var k2 = catOf(row);
      if (!k2) return;
      var ch = {};
      lines.forEach(function (l, i) {
        ch[key('u')] = { date: day, merchant: pnlWord(l.words, 60) || row.label, amount: l.amount, category: k2,
          accounted: false, manual: true, paid: true, upload: true, importId: up, createdAt: now + i };
        n += 1; entries += 1; spent = cents(spent + l.amount);
      });
      put({ charges: ch });
    });
    if (mode === 'spent' && spent > 0) {
      var im = {}; im[up] = { createdAt: now, count: entries, total: spent, source: 'upload' };
      put({ imports: im });
    }
    var onCrew = false;
    (m.people || []).forEach(function (p) {
      if (!p.on) return;
      var id = key('w'), pay = pnlUploadPay(work, p), row = { name: p.name, title: p.role || '', member: false, createdAt: now };
      if (pay.per === 'day' || pay.per === 'week') { row.per = pay.per; row.rate = pay.rate; row.pay = 0; }
      else { row.per = 'other'; row.pay = pay.pay; }
      var c = {}; c[id] = row;
      put({ crew: c });
      if (p.list && p.list !== 'crew' && pnlPeopleCats(work)[p.list]) { var w = {}; w[id] = p.list; put({ pnl: { who: w } }); }
      else onCrew = true;
      n += 1;
    });
    var set = onCrew ? pnlCatSet(work) : null;
    if (set && !set.some(function (c) { return c.key === 'crew'; })) {
      var top = 0;
      set.forEach(function (c) { if (c.at > top && c.at < 9999) top = c.at; });
      put({ pnl: { cats: { crew: { at: top + 1 } } } });
    }
    (m.income || []).concat(m.advance || []).forEach(function (x) {
      if (!x.on) return;
      var e = { amount: x.amount, kind: x.kind, typed: true, upload: true, at: now, date: parseDay(x.date) ? x.date : day };
      if (x.kind === 'other' && otherNote(x.words)) e.label = otherNote(x.words);
      if (x.kind === 'advance' && x.from) e.from = pnlWord(x.from, PNL_ADVANCE_FROM_MAX);
      var oi = {}; oi[key(x.kind === 'advance' ? 'adv-' : 'typed-')] = e;
      put({ otherIncome: oi });
      n += 1; inc = cents(inc + x.amount);
    });
    return n ? { patch: patch, n: n, plan: plan, spent: spent, income: inc, day: day } : null;
  }
  var PNL_INV_NOT = 'That doesn’t look like an invoice. Try a clearer photo, or type it in.';
  var PNL_INV_VENDOR_MAX = 60, PNL_INV_NUMBER_MAX = 30, PNL_INV_WHAT_MAX = 60, PNL_INV_MATCH_MAX = 5, PNL_INV_WAIT_DAYS = 7;
  var PNL_INV_LONG = /\d(?:[ -]?\d){12,}/g;
  function pnlInvWord(v, max) { return pnlWord(String(v == null ? '' : v).replace(PNL_INV_LONG, ' '), max); }
  var PNL_INV_US = /^(-)?\s*\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/;
  function pnlInvAmount(v) {
    if (typeof v === 'number') return isFinite(v) ? cents(v) : null;
    if (typeof v !== 'string') return null;
    var m = PNL_INV_US.exec(v.trim());
    if (!m) return null;
    var n = Number(m[2].replace(/,/g, '') + (m[3] ? '.' + m[3] : ''));
    return cents(m[1] ? -n : n);
  }
  var PNL_INV_NEVER = ['Members', 'Members & Crew', 'Crew', 'Commission', 'Merch tips', 'Reimbursements', 'Off Tour Debt'].map(pnlCatPlain);
  function pnlInvCat(t, name) {
    var label = pnlWord(name, PNL_CAT_NAME_MAX), plain = pnlCatPlain(label);
    if (!plain || PNL_INV_NEVER.indexOf(plain) >= 0) return { key: null, label: '' };
    var same = function (c) { return pnlCatPlain(c.label) === plain || (c.key.indexOf('x-') !== 0 && pnlCatPlain(pnlBuiltInLabel(c.key)) === plain); };
    var never = function (c) { return !!c.people || c.key === 'crew' || isDerived(c.key) || c.key === 'offdebt'; };
    var now = pnlCatsNow(t).filter(same)[0];
    if (now) return never(now) ? { key: null, label: '' } : { key: now.key, label: now.label };
    var back = pnlCatsBack(t).filter(same)[0];
    return back && never(back) ? { key: null, label: '' } : { key: null, label: label };
  }
  function pnlInvPerson(t, vendor) {
    if (!isPnlBook(t)) return null;
    var words = function (v) { return String(v == null ? '' : v).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); };
    var vw = words(vendor), hits = [];
    if (!vw.length) return null;
    rows(t.crew).forEach(function (p) {
      var pw = words(p.name);
      if (!pw.some(function (w) { return w.length >= 3; })) return;
      var fits = pw.length === 1 ? vw.length === 1 && vw[0] === pw[0]
        : vw.some(function (w, i) { return pw.every(function (x, j) { return vw[i + j] === x; }); });
      if (fits) hits.push(p);
    });
    if (hits.length !== 1) return null;
    var key = pnlListOf(t, hits[0].id), cat = pnlCatsNow(t).filter(function (c) { return c.key === key; })[0];
    return cat ? { key: key, label: cat.label, id: hits[0].id, name: pnlWord(hits[0].name, PNL_INV_VENDOR_MAX) } : null;
  }
  function pnlCurKey(v) { return String(v == null ? '' : v).trim().toUpperCase().replace(/\./g, '').replace(/\s+/g, ' '); }
  function pnlCurrencyWarn(v) {
    var cur = pnlCurKey(v);
    if (!cur || PNL_DOLLARS.test(cur)) return '';
    return pnlHas(PNL_CURRENCY, cur) ? 'This file is in ' + PNL_CURRENCY[cur] + '. Type the numbers in US dollars.' : 'This file may not be in US dollars. Type the numbers in US dollars.';
  }
  function pnlInvoiceModel(t, out) {
    if (!isPnlBook(t)) return { why: 'This isn’t a P&L.' };
    var o = isObj(out) ? out : null, kind = o ? String(o.kind == null ? '' : o.kind).trim().toLowerCase() : '';
    if (!o || (kind && kind !== 'invoice' && kind !== 'bill')) return { why: PNL_INV_NOT };
    var total = pnlInvAmount(o.total), bal = pnlInvAmount(o.balance);
    if (bal != null && bal < 0) bal = 0;
    var amount = total != null && total > 0 ? total : bal != null && bal > 0 ? bal : 0;
    if (!(amount > 0)) return { why: PNL_INV_NOT };
    var said = o.paid === true || o.paid === 'true' ? true : o.paid === false || o.paid === 'false' ? false : null;
    var day = function (v) { return typeof v === 'string' && parseDay(v) ? v : ''; };
    var cur = pnlCurrencyWarn(o.currency), ck = pnlCurKey(o.currency), sign = cur && pnlHas(PNL_CURRENCY, ck) && PNL_CURRENCY[ck].length === 1 ? PNL_CURRENCY[ck] : '';
    var vendor = pnlInvWord(o.vendor, PNL_INV_VENDOR_MAX), who = pnlInvPerson(t, vendor);
    return { vendor: vendor, number: pnlInvWord(o.number, PNL_INV_NUMBER_MAX), date: day(o.date), due: day(o.due),
      amount: amount, balance: bal, paid: bal != null && bal > 0 ? false : bal === 0 ? true : said, cur: cur, curSign: sign,
      what: pnlInvWord(o.what, PNL_INV_WHAT_MAX), cat: who ? { key: who.key, label: who.label } : pnlInvCat(t, o.category), who: who };
  }
  function pnlInvoicePart(inv) {
    var v = isObj(inv) ? inv : {}, total = cents(num(v.amount)), bal = v.balance == null ? null : cents(num(v.balance));
    return !v.cur && bal != null && bal > 0 && bal < total ? cents(total - bal) : 0;
  }
  function pnlInvoiceLogAmount(inv) {
    var v = isObj(inv) ? inv : {};
    if (v.cur) return 0;
    return pnlInvoicePart(v) > 0 ? cents(num(v.balance)) : cents(num(v.amount));
  }
  function pnlInvAmounts(inv) {
    if (!isObj(inv) || inv.cur) return [];
    var part = pnlInvoicePart(inv), out = [cents(num(inv.amount))];
    if (part > 0) out.push(cents(num(inv.balance)), part);
    return out.filter(function (a) { return a > 0; });
  }
  function pnlInvoiceWhat(inv) {
    var v = isObj(inv) ? inv : {}, vendor = pnlWord(v.vendor, PNL_INV_VENDOR_MAX), number = pnlWord(v.number, PNL_INV_NUMBER_MAX);
    return pnlWord(vendor && number ? vendor + ', invoice ' + number : vendor || v.what, PNL_OWED_WHAT_MAX);
  }
  var PNL_INV_FILLER = ['llc', 'inc', 'co', 'ltd', 'llp', 'pllc', 'corp', 'corporation', 'company', 'the', 'and', 'for', 'from', 'invoice',
    'bill', 'receipt', 'payment', 'studio', 'music', 'record', 'recording', 'sound', 'audio', 'production', 'service', 'group', 'media',
    'entertainment', 'rental', 'event'];
  function pnlInvStem(w) { return w.length > 3 ? w.replace(/s$/, '') : w; }
  function pnlInvWords(v) {
    var seen = {}, out = [];
    String(v == null ? '' : v).toLowerCase().split(/[^a-z0-9]+/).forEach(function (w) {
      var s = pnlInvStem(w);
      if (s.length < 3 || PNL_INV_FILLER.indexOf(s) >= 0 || seen[s]) return;
      seen[s] = true;
      out.push(s);
    });
    return out;
  }
  function pnlInvNameHit(words, name) {
    if (!words.length) return false;
    var mine = String(name == null ? '' : name).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(pnlInvStem);
    return words.some(function (w) { return mine.some(function (m) { return m === w || (w.length >= 4 && m.indexOf(w) === 0); }); });
  }
  function pnlInvoiceMatches(t, inv) {
    if (!isPnlBook(t) || !isObj(inv)) return [];
    var amts = pnlInvAmounts(inv), words = pnlInvWords(inv.vendor), at = parseDay(inv.date) ? inv.date : parseDay(inv.due) ? inv.due : '';
    var labels = bookCatLabels(t), out = [];
    var dayOf = function (date, made) { return typeof date === 'string' && parseDay(date) ? date : num(made) > 0 ? ymd(new Date(num(made))) : ''; };
    var look = function (ref, name, date, amount, cat, how) {
      var a = cents(num(amount));
      if (!(a > 0)) return;
      var byAmt = amts.some(function (x) { return Math.abs(a - x) < 0.005; }), byName = pnlInvNameHit(words, name);
      if (!byAmt && !byName) return;
      var catLabel = typeof cat === 'string' && pnlHas(labels, cat) ? labels[cat] : typeof cat === 'string' && cat.indexOf('x-') === 0 ? extraCatLabel(cat) : String(cat || '');
      out.push({ ref: ref, name: name, date: date, amount: a, catLabel: catLabel, how: how,
        rank: byAmt && byName ? 0 : byAmt ? 1 : 2, gap: date && at ? Math.abs(daysBetween(at, date)) : 0 });
    };
    rows(t.charges).forEach(function (x) {
      if (x.accounted) return;
      look('c:' + x.id, String(x.merchant || 'Charge'), dayOf(x.date, x.createdAt), x.amount, x.category, x.manual ? 'hand' : 'card');
    });
    rows(t.cashLog).forEach(function (x) {
      if (pnlHas(CASH_MOVES, String(x.category))) return;
      look('k:' + x.id, String(x.note || x.label || 'Merch cash'), dayOf(x.date, x.createdAt), x.amount, x.category, 'cash');
    });
    pnlOwedRows(t).forEach(function (x) { look('o:' + x.id, x.what || labels[x.category] || 'Not paid yet', dayOf('', x.at), x.amount, x.category, 'owed'); });
    out.sort(function (a, b) {
      return a.rank - b.rank || (a.date ? 0 : 1) - (b.date ? 0 : 1) || a.gap - b.gap || (a.ref < b.ref ? -1 : a.ref > b.ref ? 1 : 0);
    });
    return out.slice(0, PNL_INV_MATCH_MAX).map(function (x) { return { ref: x.ref, name: x.name, date: x.date, amount: x.amount, catLabel: x.catLabel, how: x.how }; });
  }
  function pnlInvoiceWaiting(inv, waiting) {
    var amts = pnlInvAmounts(inv), best = null;
    var days = isObj(inv) ? [inv.date, inv.due].filter(function (d) { return typeof d === 'string' && !!parseDay(d); }).sort() : [];
    if (!amts.length || !days.length) return null;
    var first = days[0], last = days[days.length - 1];
    (Array.isArray(waiting) ? waiting : []).forEach(function (it) {
      if (!isObj(it) || it.why === 'Refund' || typeof it.date !== 'string' || !parseDay(it.date)) return;
      var a = cents(num(it.amount));
      if (!amts.some(function (x) { return Math.abs(a - x) < 0.005; })) return;
      if (daysBetween(first, it.date) < -PNL_INV_WAIT_DAYS || daysBetween(last, it.date) > PNL_INV_WAIT_DAYS) return;
      var gap = Math.min.apply(null, days.map(function (d) { return Math.abs(daysBetween(d, it.date)); }));
      if (!best || gap < best.gap || (gap === best.gap && String(it.id) < String(best.it.id))) best = { it: it, gap: gap };
    });
    return best ? best.it : null;
  }
  function pnlKindEditPatch(was, o, keepLog) {
    if (!isPnlBook(was)) return null;
    var p = pnlKindParts(Object.assign({}, isObj(o) ? o : {}, { type: pnlType(was) }));
    if (!p) return null;
    var out = {}, inner = {}, same = function (x, y) { return JSON.stringify(x) === JSON.stringify(y); };
    if (p.name !== pnlBookName(was.name)) out.name = p.name;
    if (isObj(o) && o.pnlFor !== undefined && !String(was.artist || '').trim() && pnlForName(o.pnlFor) !== pnlFor(was)) out.pnlFor = pnlForName(o.pnlFor);
    var had = pnlEnds(was);
    if (p.from !== had.from) out.pnlFrom = p.from || null;
    if (p.to !== had.to) out.pnlTo = p.to || null;
    if (p.type === 'studio' && !same(p.dates, pnlBookDates(was))) inner.dates = p.dates;
    if (p.type === 'tour' && !same(p.list, pnlBookShows(was))) inner.list = p.list;
    if (p.type === 'show' && !same(p.place || null, pnlShowPlace(was))) inner.place = p.place || null;
    var place = pnlPlacePatch(was, o);
    if (place && place.pnl) Object.assign(inner, place.pnl);
    if (Object.keys(inner).length) out.pnl = inner;
    if (!keepLog && pnlCards(was).length && ('pnlFrom' in out || 'pnlTo' in out || 'dates' in inner)) out.cardLog = pnlLogFor(was, pnlPartsDays(p));
    return out;
  }
  function pnlPartsDays(p) {
    if (!isObj(p)) return null;
    if (p.type === 'studio') return p.dates.length ? { from: p.dates[0], to: p.dates[p.dates.length - 1], days: p.dates } : null;
    return p.from ? { from: p.from, to: p.type === 'show' ? p.from : (p.to && p.to >= p.from ? p.to : p.from), days: null } : null;
  }
  function pnlLogAdds(was, o) {
    if (!isPnlBook(was) || !pnlCards(was).length) return false;
    var p = pnlKindParts(Object.assign({}, isObj(o) ? o : {}, { type: pnlType(was) }));
    var now = p ? pnlPartsDays(p) : null;
    if (!now) return false;
    var had = pnlCardDays(was), log = isObj(was.cardLog) ? was.cardLog : {};
    if (now.days) {
      var linked = {};
      (Array.isArray(log.days) ? log.days : []).forEach(function (x) { if (typeof x === 'string' && parseDay(x)) linked[x] = true; });
      return now.days.some(function (x) { return !linked[x] && !(had && had.days && had.days.indexOf(x) >= 0); });
    }
    var sp = isObj(log.span) ? log.span : {}, sf = parseDay(sp.from) ? sp.from : '', sl = sf && parseDay(sp.to) && sp.to >= sf ? sp.to : sf;
    var cover = [had && !had.days ? [had.from, had.to] : null, sf ? [sf, sl] : null].filter(Boolean).sort(function (a, b) { return a[0].localeCompare(b[0]); });
    var at = now.from;
    cover.forEach(function (c) { if (c[0] <= at && c[1] >= at) at = addDays(c[1], 1); });
    return at <= now.to;
  }
  function pnlKindClash(was, now, patch) {
    if (!isPnlBook(was) || !isPnlBook(now) || now.deletedAt) return true;
    patch = isObj(patch) ? patch : {};
    var day = function (v) { return parseDay(v) ? v : null; }, same = function (x, y) { return JSON.stringify(x) === JSON.stringify(y); };
    if ('name' in patch && pnlBookName(was.name) !== pnlBookName(now.name)) return true;
    if ('pnlFor' in patch && pnlFor(was) !== pnlFor(now)) return true;
    if ('pnlFrom' in patch && day(was.pnlFrom) !== day(now.pnlFrom)) return true;
    if ('pnlTo' in patch && day(was.pnlTo) !== day(now.pnlTo)) return true;
    var inner = isObj(patch.pnl) ? patch.pnl : {};
    if ('dates' in inner && !same(pnlBookDates(was), pnlBookDates(now))) return true;
    if ('list' in inner && !same(pnlBookShows(was), pnlBookShows(now))) return true;
    if ('place' in inner && !same(pnlShowPlace(was), pnlShowPlace(now))) return true;
    if ('group' in inner && pnlGroup(was) !== pnlGroup(now)) return true;
    if ('onTours' in inner && pnlOnTours(was) !== pnlOnTours(now)) return true;
    return false;
  }
  function pnlKindEdited(was, o) {
    if (!isPnlBook(was)) return false;
    o = isObj(o) ? o : {};
    var type = pnlType(was), same = function (x, y) { return JSON.stringify(x) === JSON.stringify(y); };
    var day = function (v) { return typeof v === 'string' && parseDay(v) ? v : ''; };
    if (pnlBookName(o.name) !== pnlBookName(was.name)) return true;
    if (o.group !== undefined && pnlGroupName(o.group) !== pnlGroup(was)) return true;
    if (o.pnlFor !== undefined && !String(was.artist || '').trim() && pnlForName(o.pnlFor) !== pnlFor(was)) return true;
    if (type === 'studio') {
      var seen = {}, picked = (Array.isArray(o.dates) ? o.dates : []).filter(function (d) {
        if (!day(d) || seen[d]) return false;
        seen[d] = true;
        return true;
      }).sort();
      return !same(picked, pnlBookDates(was));
    }
    if (day(o.from) !== day(was.pnlFrom)) return true;
    if (type === 'show') return !same(pnlPlaceClean({ c: o.city, v: o.venue }), pnlShowPlace(was));
    if (day(o.to) !== day(was.pnlTo)) return true;
    if (type !== 'tour') return false;
    var a = isObj(o.adding) ? o.adding : null;
    return !same(pnlListClean(o.list), pnlBookShows(was)) || !!(a && (String(a.c || '').trim() || String(a.v || '').trim()));
  }
  var PNL_CARDS_MAX = 20;
  function pnlCards(t) {
    if (!isPnlBook(t) || !isObj(t.cardLog) || !Array.isArray(t.cardLog.cards)) return [];
    var seen = {};
    return t.cardLog.cards.filter(function (c) {
      var id = isObj(c) ? String(c.id == null ? '' : c.id).trim() : '';
      if (!id || seen[id]) return false;
      seen[id] = true;
      return true;
    }).map(function (c) { return { id: String(c.id).trim(), name: String(c.name == null ? '' : c.name).replace(/\s+/g, ' ').trim().slice(0, 80) }; })
      .slice(0, PNL_CARDS_MAX);
  }
  function pnlCardDays(t) {
    var type = pnlType(t);
    if (!type) return null;
    if (type === 'studio') {
      var d = pnlBookDates(t);
      return d.length ? { from: d[0], to: d[d.length - 1], days: d, n: d.length } : null;
    }
    var sp = pnlBookSpan(t);
    if (!sp) return null;
    if (type === 'show') return { from: sp.from, to: sp.from, days: null, n: 1 };
    return { from: sp.from, to: sp.to, days: null, n: daysBetween(sp.from, sp.to) + 1 };
  }
  function pnlLogFor(t, d) {
    var own = d === undefined ? pnlCardDays(t) : d;
    if (pnlType(t) === 'studio') return { days: own && own.days ? own.days.slice() : [] };
    return { span: own ? { from: own.from, to: own.to } : null };
  }
  function pnlLogDays(t) {
    var own = pnlCardDays(t);
    if (!own) return null;
    var log = isObj(t.cardLog) ? t.cardLog : {};
    if (own.days) {
      var linked = {};
      (Array.isArray(log.days) ? log.days : []).forEach(function (x) { if (typeof x === 'string' && parseDay(x)) linked[x] = true; });
      var d = own.days.filter(function (x) { return linked[x]; });
      return d.length ? { from: d[0], to: d[d.length - 1], days: d, n: d.length } : null;
    }
    var sp = isObj(log.span) ? log.span : {}, sf = parseDay(sp.from) ? sp.from : '', sl = sf && parseDay(sp.to) && sp.to >= sf ? sp.to : sf;
    if (!sf) return null;
    var from = own.from > sf ? own.from : sf, to = own.to < sl ? own.to : sl;
    return to >= from ? { from: from, to: to, days: null, n: daysBetween(from, to) + 1 } : null;
  }
  function pnlDaysOverlap(a, b) {
    if (!isObj(a) || !isObj(b) || !parseDay(a.from) || !parseDay(b.from)) return null;
    var inside = function (x, o) { return o.days ? o.days.indexOf(x) >= 0 : x >= o.from && x <= o.to; };
    if (a.days || b.days) {
      var list = (a.days || b.days).filter(function (x) { return inside(x, a) && inside(x, b); });
      return list.length ? { from: list[0], to: list[list.length - 1], days: list, n: list.length } : null;
    }
    var from = a.from > b.from ? a.from : b.from, to = a.to < b.to ? a.to : b.to;
    return to >= from ? { from: from, to: to, days: null, n: daysBetween(from, to) + 1 } : null;
  }
  function pnlKindWhen(t) {
    var d = pnlBookDates(t), when = pnlBookWhen(t);
    return d.length > 1 && d.length < daysBetween(d[0], d[d.length - 1]) + 1 ? sumPlural(d.length, 'day') + ' · ' + when : when;
  }
  function pnlOldTyped(t) {
    if (!isPnlBook(t)) return null;
    var d = pnlClean(t.pnl), label = {};
    PNL_INCOME.concat(PNL_OUT, PNL_EXTRA, PNL_MORE).forEach(function (l) { if (!pnlHas(label, l[0])) label[l[0]] = l[1]; });
    var inc = PNL_INCOME.map(function (l) { var v = l[0] === 'guarantee' || l[0] === 'merch' ? pnlBox(d, l[0]) : d.income[l[0]]; return v == null ? null : { label: l[1], amount: num(v) }; }).filter(Boolean);
    var out = Object.keys(d.lines).sort(function (a, b) { return (pnlHas(label, a) ? 0 : 1) - (pnlHas(label, b) ? 0 : 1) || a.localeCompare(b); })
      .map(function (k) { return { label: pnlHas(label, k) ? label[k] : extraCatLabel(k), amount: num(d.lines[k]) }; })
      .concat(d.other.map(function (o) { return { label: o.label || 'Other', amount: num(o.amount) }; }));
    if (!inc.length && !out.length) return null;
    return { income: inc, out: out, total: pnlTotals(d) };
  }
  function pnlFromFlyer(type, had, rows) {
    had = isObj(had) ? had : {};
    var got = (Array.isArray(rows) ? rows : []).filter(function (r) { return isObj(r) && typeof r.date === 'string' && !!parseDay(r.date); })
      .map(function (r) { return { d: r.date, c: pnlWord(r.city, 50), v: pnlWord(r.venue, 50) }; });
    var out = { from: had.from || '', to: had.to || '', list: pnlListClean(had.list), city: had.city || '', venue: had.venue || '', added: 0 };
    if (!got.length) return out;
    if (type === 'show') {
      var one = got[0];
      return { from: one.d, to: one.d, list: [], city: one.c, venue: one.v, added: 1 };
    }
    var key = function (x) { return x.d + '|' + String(x.c || '').toLowerCase(); }, seen = {};
    out.list.forEach(function (x) { seen[key(x)] = true; });
    got.forEach(function (x) { if (seen[key(x)]) return; seen[key(x)] = true; out.list.push(x); out.added += 1; });
    out.list = pnlListClean(out.list);
    if (out.list.length) {
      var a = out.list[0].d, b = out.list[out.list.length - 1].d;
      out.from = parseDay(had.from) && had.from < a ? had.from : a;
      out.to = parseDay(had.to) && had.to > b ? had.to : b;
    }
    return out;
  }
  function catsUsed(tour) {
    var out = {};
    if (!isObj(tour)) return out;
    [tour.charges, tour.cashLog].forEach(function (map) { rows(map).forEach(function (x) { if (x.category) out[x.category] = true; }); });
    var exp = isObj(tour.expenses) ? tour.expenses : {};
    Object.keys(exp).forEach(function (k) { if (isObj(exp[k]) && (num(exp[k].projected) !== 0 || num(exp[k].paid) !== 0)) out[k] = true; });
    cardDebts(tour).forEach(function (card) {
      var bd = isObj(card.breakdown) ? card.breakdown : {};
      Object.keys(bd).forEach(function (k) { if (num(bd[k]) !== 0) out[k] = true; });
    });
    if (rows(tour.extras).length) out[DAY_BY_DAY] = true;
    pnlOwedRows(tour).forEach(function (x) { out[x.category] = true; });
    return out;
  }
  function studioCategories(tour, list) {
    if (!isStudioDoc(tour) && pnlType(tour) !== 'studio') return list;
    if (pnlCatSet(tour)) return list;
    var used = catsUsed(tour);
    return (list || []).filter(function (c) { return STUDIO_TOUR_ONLY.indexOf(c.key) < 0 || used[c.key]; })
      .map(function (c) { return c.key === 'studio' ? { key: 'studio', label: 'Studio rental' } : c; });
  }
  function monthGrid(month) {
    var m = /^(\d{4})-(\d{2})$/.exec(String(month || ''));
    if (!m || +m[2] < 1 || +m[2] > 12) return [];
    var first = m[1] + '-' + m[2] + '-01';
    var start = addDays(first, -parseDay(first).getDay());
    var weeks = [];
    for (var d = start, w = 0; w < 6; w += 1) {
      var week = [];
      for (var i = 0; i < 7; i += 1, d = addDays(d, 1)) week.push({ date: d, out: d.slice(0, 7) !== first.slice(0, 7) });
      weeks.push(week);
      if (d.slice(0, 7) !== first.slice(0, 7)) break;
    }
    return weeks;
  }
  function monthStep(month, n) {
    var m = /^(\d{4})-(\d{2})$/.exec(String(month || ''));
    if (!m) return '';
    var k = +m[1] * 12 + (+m[2] - 1) + (n || 0);
    return Math.floor(k / 12) + '-' + ('0' + (k % 12 + 1)).slice(-2);
  }
  function monthShape(month) {
    var m = /^(\d{4})-(\d{2})$/.exec(String(month || ''));
    if (!m || +m[2] < 1 || +m[2] > 12) return null;
    var lead = parseDay(month + '-01').getDay(), days = +addDays(monthStep(month, 1) + '-01', -1).slice(8);
    return { month: month, lead: lead, days: days, weeks: Math.ceil((lead + days) / 7) };
  }
  function monthStack(from, n, row, lab) {
    var out = [], top = 0;
    for (var i = 0, m = from; i < (n || 0); i += 1, m = monthStep(m, 1)) {
      var s = monthShape(m);
      if (!s) break;
      s.top = top; s.height = lab + s.weeks * row; top += s.height;
      out.push(s);
    }
    return out;
  }
  function monthAt(stack, y) {
    if (!Array.isArray(stack) || !stack.length) return -1;
    var lo = 0, hi = stack.length - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (stack[mid].top <= y) lo = mid; else hi = mid - 1;
    }
    return lo;
  }
  function monthsInView(stack, top, height, pad) {
    var a = monthAt(stack, top - (pad || 0)), b = monthAt(stack, top + height + (pad || 0));
    return a < 0 ? { from: 0, to: -1 } : { from: a, to: b };
  }
  function monthBoxFit(top, floor, gap, min) {
    var least = Math.max(0, Math.round(+min || 0));
    if (typeof top !== 'number' || typeof floor !== 'number' || !isFinite(top) || !isFinite(floor)) return least;
    return Math.max(least, Math.floor(floor - (+gap || 0) - top));
  }
  function monthDayTop(stack, date, row, lab) {
    var d = parseDay(date);
    if (!d || !Array.isArray(stack)) return null;
    var month = String(date).slice(0, 7), s = stack.filter(function (x) { return x && x.month === month; })[0];
    return s ? s.top + lab + Math.floor((s.lead + d.getDate() - 1) / 7) * row : null;
  }
  function monthTitle(month, today) {
    var s = monthShape(month);
    if (!s) return '';
    return HOME_MONTHS[+month.slice(5) - 1] + (month.slice(0, 4) === String(today || '').slice(0, 4) ? '' : ' ' + month.slice(0, 4));
  }
  function monthShort(month) { return monthShape(month) ? HOME_MONTHS[+month.slice(5) - 1].slice(0, 3) : ''; }
  function dayMarks(entries, from, to) {
    var out = {};
    if (!parseDay(from) || !parseDay(to) || to < from) return out;
    (Array.isArray(entries) ? entries : []).forEach(function (e) {
      if (Array.isArray(e) && isStudioDoc(e[1])) {
        studioDays(e[1]).forEach(function (d) { if (d >= from && d <= to) (out[d] = out[d] || []).push({ id: e[0], kind: 'studio' }); });
        return;
      }
      var span = Array.isArray(e) && isObj(e[1]) ? tourDaySpan(e[1]) : null;
      if (!span) return;
      var a = span.from > from ? span.from : from, b = span.to < to ? span.to : to;
      for (var d = a, n = 0; d <= b && n < 400; d = addDays(d, 1), n += 1) {
        var k = dayKind(e[1], d);
        if (k) (out[d] = out[d] || []).push({ id: e[0], kind: k });
      }
    });
    return out;
  }
  function cardWindow(tour) {
    var w = tour && tour.cardLog;
    if (!w || !w.from || !w.to) return null;
    if (isPnlDoc(tour)) return null;
    var span = isStudioDoc(tour) ? studioSpan(tour) : null;
    var start = span ? span.from : tourStart(tour), end = span ? span.to : tourEnd(tour);
    var from = w.from === 'tour' ? start
      : w.from === 'rehearsals' ? (parseDay(tour.rehearsalStart) ? tour.rehearsalStart : start)
      : (parseDay(w.from) ? w.from : null);
    var to = w.to === 'tour' ? end : (parseDay(w.to) ? w.to : null);
    if (!from || !to || to < from) return null;
    return { from: from, to: to };
  }
  function preTourCutoff(tour) {
    var cards = cardDebts(tour).filter(function (c) { return !isObj(c.feed); });
    if (!cards.length) return null;
    var shows = rows(tour && tour.shows).filter(function (s) { return parseDay(s.date); })
      .map(function (s) { return s.date; }).sort();
    var start = shows.length ? shows[0] : null;
    var best = null;
    cards.forEach(function (c) {
      var cut = parseDay(c.cutoff) ? c.cutoff : start;
      if (cut && (!best || cut > best)) best = cut;
    });
    return best;
  }
  function reimbursementRows(tour, o) {
    var list = o && Array.isArray(o.reimbursements) ? o.reimbursements : null;
    if (!list) {
      var hook = root.GR && root.GR.reimbursementsOf;
      if (typeof hook === 'function') { try { list = hook(tour); } catch (e) { list = null; } }
    }
    return (Array.isArray(list) ? list : []).filter(function (r) {
      return isObj(r) && r.status !== 'withdrawn' && num(r.amount) > 0;
    });
  }
  function calc(tour, opts) {
    var o = opts || {};
    var upTo = o.upTo || null;
    var override = o.override || null;
    var allShows = rows(tour && tour.shows).map(function (s) {
      if (override && override.showId === s.id) {
        return Object.assign({}, s, { income: override.income }, override.flags || {});
      }
      return s;
    }).sort(byDate);
    var shows = upTo ? allShows.filter(function (s) { return s.date && s.date <= upTo; }) : allShows;
    var income = 0, guarantees = 0;
    var incomeBy = {}, commissionBy = {};
    INCOME_FIELDS.forEach(function (f) { incomeBy[f.key] = 0; commissionBy[f.key] = 0; });
    shows.forEach(function (s) {
      var inc = isObj(s.income) ? s.income : {};
      INCOME_FIELDS.forEach(function (f) {
        if (f.key === 'guarantee' && !guaranteeIn(s)) return;
        var v = f.key === 'buyouts' ? buyoutIncome(s)
          : f.key === 'guarantee' ? Math.max(0, num(inc.guarantee) - guaranteeOwed(s) - guaranteeLost(s) - guaranteeKept(s))
          : f.key === 'merch' ? incomeOf(s, 'merch') : num(inc[f.key]);
        incomeBy[f.key] += v;
        commissionBy[f.key] += f.key === 'guarantee' ? Math.max(0, num(inc.guarantee) + taxWithheldOf(s) - guaranteeOwed(s)) : v;
      });
    });
    var showIncome = INCOME_FIELDS.reduce(function (t, f) { return t + incomeBy[f.key]; }, 0);
    var commissionShowIncome = INCOME_FIELDS.reduce(function (t, f) { return t + commissionBy[f.key]; }, 0);
    guarantees = commissionBy.guarantee;
    var otherRows = rows(tour && tour.otherIncome).filter(function (x) {
      return !upTo || (x.date && x.date <= upTo);
    }).sort(byDate);
    var other = otherRows.reduce(function (t, x) { return t + num(x.amount); }, 0);
    income = showIncome + other;
    var charges = rows(tour && tour.charges).filter(function (ch) {
      if (ch.accounted) return false;
      return !upTo || (ch.date && ch.date <= upTo);
    });
    var chargedTo = {};
    var crewLoose = 0;
    var people = pnlPeopleCats(tour), listProj = {};
    Object.keys(people).forEach(function (k) { listProj[k] = 0; });
    rows(tour && tour.crew).forEach(function (p) { var k = pnlListOf(tour, p.id); if (k !== 'crew') listProj[k] += crewPay(tour, p); });
    var payTo = function (x) {
      var sh = crewShares(tour, x);
      sh.shares.forEach(function (p) { var l = personLine(tour, p.crewId, p.person); chargedTo[l] = (chargedTo[l] || 0) + p.amount; });
      if (x.category === 'crew') crewLoose += sh.loose;
      else chargedTo[x.category] = (chargedTo[x.category] || 0) + sh.loose;
    };
    charges.forEach(function (ch) {
      var k = chargeLine(tour, ch);
      if (!k) return;
      if (ch.category === 'crew' || people[ch.category]) { payTo(ch); return; }
      chargedTo[k] = (chargedTo[k] || 0) + num(ch.amount);
    });
    rows(tour && tour.cashLog).forEach(function (x) {
      var k = chargeLine(tour, x);
      if (!k || CASH_MOVES[k]) return;
      if (upTo && !(x.date && x.date <= upTo)) return;
      if (x.category === 'crew' || people[x.category]) { payTo(x); return; }
      chargedTo[k] = (chargedTo[k] || 0) + num(x.amount);
    });
    var cardDetail = cardPaidDetail(tour, upTo);
    var cardTo = {};
    Object.keys(cardDetail).forEach(function (k) {
      cardTo[k] = cardDetail[k].reduce(function (t, r) { return t + r.amount; }, 0);
    });
    var expenses = normExpenses(tour && tour.expenses);
    var lines = [];
    var fixed = 0;
    var doneMap = isObj(tour && tour.doneLines) ? tour.doneLines : {};
    var lineDone = function (k) { return isObj(doneMap[k]); };
    var split = crewSplit(tour);
    typedCategoriesFor(tour).forEach(function (c) {
      var rec = expenses[c.key] || { projected: null, paid: 0 };
      if (c.key === 'crew') {
        var hasMembers = (pnlOneCrew(tour) ? split.members > 0 : split.hasMembers) || (chargedTo.members || 0) > 0;
        var loose = num(rec.paid) + crewLoose + (cardTo.crew || 0);
        var cProj = split.crew || null, cNamed = chargedTo.crew || 0, cPaid = cNamed + loose;
        var cDone = lineDone('crew') && cProj != null, bDone = lineDone('members') && !!split.members;
        if (!hasMembers) {
          var cEff0 = cProj == null || cDone ? cPaid : Math.max(cProj, cPaid);
          fixed += cEff0;
          lines.push({
            key: 'crew', label: 'Crew', projected: cProj, paid: cPaid, effective: cEff0, cards: cardDetail.crew || [],
            left: cProj == null ? null : cDone ? 0 : Math.max(0, cProj - cPaid),
            over: cProj == null ? 0 : Math.max(0, cPaid - cProj), done: cDone
          });
          return;
        }
        var bProj = split.members || null, bPaid = chargedTo.members || 0;
        var bEff = bDone ? bPaid : Math.max(num(bProj), bPaid), cBase = cDone ? cNamed : Math.max(num(cProj), cNamed);
        var room = (bEff - bPaid) + (cBase - cNamed);
        var cEff = cBase + Math.max(0, loose - room);
        fixed += bEff + cEff;
        lines.push({
          key: 'members', label: 'Members', projected: bProj, paid: bPaid, effective: bEff, cards: [],
          left: bProj == null ? null : bDone ? 0 : Math.max(0, bProj - bPaid),
          over: bProj == null ? 0 : Math.max(0, bPaid - bProj), done: bDone
        });
        lines.push({
          key: 'crew', label: 'Crew', projected: cProj, paid: cPaid, effective: cEff, cards: cardDetail.crew || [], done: cDone,
          left: cProj == null ? null : cDone ? 0 : Math.max(0, cProj - cPaid),
          over: cProj == null ? 0 : Math.max(0, cEff - cProj),
          loose: round(loose * 100) / 100
        });
        return;
      }
      if (people[c.key]) {
        var lProj = listProj[c.key] || null, lPaid = num(rec.paid) + (chargedTo[c.key] || 0) + (cardTo[c.key] || 0);
        var lDone = lProj != null && lineDone(c.key), lEff = lProj == null || lDone ? lPaid : Math.max(lProj, lPaid);
        fixed += lEff;
        lines.push({
          key: c.key, label: c.label, projected: lProj, paid: lPaid, effective: lEff, cards: cardDetail[c.key] || [], people: true,
          left: lProj == null ? null : lDone ? 0 : Math.max(0, lProj - lPaid), over: lProj == null ? 0 : Math.max(0, lPaid - lProj), done: lDone
        });
        return;
      }
      var projected = rec.projected;
      var paid = num(rec.paid) + (chargedTo[c.key] || 0) + (cardTo[c.key] || 0);
      var done = projected != null && lineDone(c.key);
      var effective = projected == null || done ? paid : Math.max(projected, paid);
      fixed += effective;
      lines.push({
        key: c.key, label: c.label, projected: projected, paid: paid, effective: effective,
        cards: cardDetail[c.key] || [],
        left: projected == null ? null : done ? 0 : Math.max(0, projected - paid),
        over: projected == null ? 0 : Math.max(0, paid - projected), done: done
      });
    });
    var owedRows = pnlOwedRows(tour), owedAll = 0;
    if (owedRows.length) {
      var owedTo = {}, lineAt = {};
      lines.forEach(function (l) { lineAt[l.key] = l; });
      owedRows.forEach(function (x) {
        var k = chargeLine(tour, x);
        if (!lineAt[k]) k = k === 'members' ? 'crew' : x.category;
        if (lineAt[k]) owedTo[k] = (owedTo[k] || 0) + x.amount;
      });
      lines.forEach(function (l) {
        var o = round(num(owedTo[l.key]) * 100) / 100;
        if (!(o > 0)) return;
        var eff = l.done ? num(l.paid) + o : Math.max(num(l.effective), num(l.paid) + o);
        fixed += eff - num(l.effective);
        owedAll += o;
        l.effective = eff;
        l.owed = o;
        l.left = Math.max(0, round((eff - num(l.paid)) * 100) / 100);
        if (l.projected != null) l.over = Math.max(0, round((num(l.paid) + o - num(l.projected)) * 100) / 100);
      });
    }
    var commissionProjected = commissionTotal(tour && tour.commission, commissionShowIncome, guarantees, commissionBy);
    var agentOwed = commissionLine(COMMISSION_LINES.filter(function (l) { return l.key === 'agent'; })[0],
      normCommission(tour && tour.commission).agent, commissionShowIncome, guarantees, commissionBy);
    var agencyShows = agencyAdvance(shows);
    var advance = agencyShows.reduce(function (t, x) { return t + x.amount; }, 0);
    var kept = shows.reduce(function (t, s) { return t + guaranteeKept(s); }, 0);
    var keptAgent = shows.reduce(function (t, s) { return t + guaranteeKept(s, 'agent'); }, 0);
    var commissionCommitted = (commissionProjected - agentOwed) + Math.max(agentOwed, advance + keptAgent);
    var commissionPaid = (chargedTo.commission || 0) + advance + kept;
    var commissionEffective = Math.max(commissionCommitted, commissionPaid);
    var commissionCost = Math.max(0, round((commissionEffective - kept) * 100) / 100);
    var agentWhole = upTo ? null : agentWholeTour(tour, { shows: shows });
    lines.push({
      key: 'commission', label: 'Commission',
      projected: Math.max(0, commissionCommitted - kept), paid: round((commissionPaid - kept) * 100) / 100, effective: commissionCost,
      left: Math.max(0, commissionCommitted - commissionPaid),
      over: Math.max(0, commissionPaid - commissionCommitted),
      offTop: kept,
      owesBack: agentWhole ? agentWhole.owesBack : 0
    });
    var merchTipsDue = round(shows.reduce(function (t, s) { return t + merchTipsOwed(s); }, 0) * 100) / 100;
    if (merchTipsDue > 0) {
      lines.push({ key: 'merchTips', label: 'Merch tips', projected: merchTipsDue, paid: merchTipsDue, effective: merchTipsDue, left: 0, over: 0 });
    }
    var debt = otherDebts(tour).reduce(function (t, d) { return t + num(d.amount); }, 0);
    var extras = rows(tour && tour.extras).filter(function (x) {
      return !upTo || (x.date && x.date <= upTo);
    });
    var dayByDay = extras.reduce(function (t, x) { return t + num(x.amount); }, 0) +
      (chargedTo[DAY_BY_DAY] || 0);
    var asks = reimbursementRows(tour, o).filter(function (r) { return !upTo || (r.date && r.date <= upTo); });
    var askAll = 0, askPaid = 0, askCash = 0;
    asks.forEach(function (r) {
      var a = num(r.amount);
      askAll += a;
      if (r.status === 'paid') { askPaid += a; if (r.how === 'cash') askCash += a; }
    });
    askAll = round(askAll * 100) / 100; askPaid = round(askPaid * 100) / 100; askCash = round(askCash * 100) / 100;
    var askOwed = Math.max(0, round((askAll - askPaid) * 100) / 100);
    if (asks.length) {
      lines.push({ key: 'reimbursements', label: 'Reimbursements', projected: askAll, paid: askPaid, effective: askAll, left: askOwed, over: 0 });
    }
    var out = fixed + commissionCost + merchTipsDue + debt + dayByDay + askAll;
    return {
      shows: shows, allShows: allShows, income: income, guarantees: guarantees, incomeBy: incomeBy,
      showIncome: showIncome, otherIncome: other, otherRows: otherRows,
      lines: lines, fixed: fixed,
      commission: commissionCost, commissionAll: commissionEffective, commissionProjected: commissionProjected, merchTips: merchTipsDue,
      commissionBy: commissionBy, commissionShowIncome: commissionShowIncome,
      agencyShows: agencyShows, agencyAdvance: advance, agentOwed: agentOwed, commissionKept: kept, agentWhole: agentWhole,
      reimbursements: askAll, reimbursementsOwed: askOwed, reimbursementsPaid: askPaid, reimbursementsCash: askCash,
      owed: round(owedAll * 100) / 100,
      debt: debt, dayByDay: dayByDay, out: out, net: income - out,
      coverage: out > 0 ? income / out : (income > 0 ? 1 : 0)
    };
  }
  function stateOf(c) {
    if (c.out === 0 && c.income === 0) return 'idle';
    return cents(c.net) < 0 ? 'red' : 'green';
  }
  function caption(c) {
    var st = stateOf(c);
    if (st === 'idle') return 'Add what the tour costs to start';
    if (st === 'red') return 'to break even';
    return cents(c.net) > 0 ? 'in the green' : 'right at break even';
  }
  function spentOf(c) {
    var paid = c.lines.reduce(function (t, l) { return isDerived(l.key) ? t : t + num(l.paid); }, 0);
    return round((paid + num(c.commission) + num(c.merchTips) + num(c.reimbursements) + num(c.debt) + num(c.dayByDay)) * 100) / 100;
  }
  function balanceSeries(tour, opts) {
    var o = opts || {};
    var asks = reimbursementRows(tour, o);
    var c = calc(tour, { reimbursements: asks });
    var dated = c.allShows.filter(function (s) { return parseDay(s.date); });
    var extras = rows(tour && tour.extras).filter(function (x) { return parseDay(x.date); });
    var charges = rows(tour && tour.charges).filter(function (x) { return parseDay(x.date); });
    var cash = rows(tour && tour.cashLog).filter(function (x) { return parseDay(x.date); });
    var otherInc = rows(tour && tour.otherIncome).filter(function (x) { return parseDay(x.date); });
    var days = dated.map(function (s) { return s.date; })
      .concat(extras.map(function (x) { return x.date; }))
      .concat(charges.map(function (x) { return x.date; }))
      .concat(cash.map(function (x) { return x.date; }))
      .concat(otherInc.map(function (x) { return x.date; }))
      .concat(asks.filter(function (x) { return parseDay(x.date); }).map(function (x) { return x.date; }));
    if (!days.length) return [];
    days.sort();
    var start = days[0], end = days[days.length - 1];
    var ts = tourStart(tour);
    if (ts && ts > start) start = ts;
    if (o.from && parseDay(o.from) && o.from > start) start = o.from;
    if (end < start) end = start;
    if (o.until && parseDay(o.until) && o.until >= start && o.until < end) end = o.until;
    if (o.from && o.to && parseDay(o.from) && parseDay(o.to) && o.from < o.to) { start = o.from; end = o.to; }
    var span = daysBetween(start, end);
    if (span < 0) return [];
    if (span === 0) { start = addDays(start, -1); span = 1; }
    var whole = c, ever = calc(tour, { upTo: '9999-12-31', reimbursements: asks });
    var c2 = function (v) { return round(v * 100) / 100; };
    var und = { income: c2(num(whole.income) - num(ever.income)), out: c2(num(whole.out) - num(ever.out)), spent: c2(spentOf(whole) - spentOf(ever)) };
    var series = [];
    for (var i = 0; i <= span; i++) {
      var day = addDays(start, i);
      var snap = calc(tour, { upTo: day, reimbursements: asks });
      series.push({ date: day, net: snap.net + und.income - und.out, income: snap.income + und.income, out: snap.out + und.out,
        spent: c2(spentOf(snap) + und.spent) });
    }
    return series;
  }
  function yearByMonth(tour, year, today, opts) {
    var day = parseDay(today) ? today : tourToday();
    var y = /^\d{4}$/.test(String(year)) && +year >= 1 ? String(year) : day.slice(0, 4);
    var asks = reimbursementRows(tour, opts);
    var at = function (upTo) {
      var c = calc(tour, upTo ? { upTo: upTo, reimbursements: asks } : { reimbursements: asks });
      return { spent: Math.round(spentOf(c) * 100), income: Math.round(num(c.income) * 100) };
    };
    var less = function (a, b) { return { spent: (a.spent - b.spent) / 100, income: (a.income - b.income) / 100 }; };
    var all = at(null);
    var never = at('0000-00-00'), ever = at('9999-12-31');
    var eve = at(('000' + (+y - 1)).slice(-4) + '-12-31');
    var months = [], prev = eve;
    for (var m = 1; m <= 12; m++) {
      var key = y + '-' + pad(m);
      var end = at(key + '-31'), d = less(end, prev);
      months.push({ month: m, key: key, spent: d.spent, income: d.income, future: key > day.slice(0, 7) });
      prev = end;
    }
    var whole = less(prev, eve);
    return {
      year: y, months: months, spent: whole.spent, income: whole.income,
      undated: { spent: (never.spent + all.spent - ever.spent) / 100, income: (never.income + all.income - ever.income) / 100 },
      before: less(eve, never), after: less(ever, prev)
    };
  }
  function monthSeries(tour, year, today, opts) { return yearByMonth(tour, year, today, opts).months; }
  function latestChange(tour) {
    var events = [];
    rows(tour && tour.shows).forEach(function (s) {
      if (s.loggedAt && showIncomeTotal(s) !== 0) {
        events.push({ at: s.loggedAt, kind: 'show', showId: s.id, label: s.city || 'Show' });
      }
    });
    rows(tour && tour.extras).forEach(function (x) {
      if (x.createdAt) events.push({ at: x.createdAt, kind: 'extra', id: x.id, label: x.label || 'Cost' });
    });
    rows(tour && tour.imports).forEach(function (im) {
      var up = im.source === 'upload';
      if (im.createdAt) events.push({ at: im.createdAt, kind: up ? 'upload' : 'import', id: im.id, label: up ? 'the budget upload' : 'card charges' });
    });
    if (!events.length) return null;
    events.sort(function (a, b) { return a.at - b.at; });
    var last = events[events.length - 1];
    var same = { reimbursements: reimbursementRows(tour, null) };
    var after = calc(tour, same).net;
    var without = calc(stripEvent(tour, last), same).net;
    var delta = after - without;
    if (cents(delta) === 0) return null;
    return { delta: delta, label: last.label, kind: last.kind };
  }
  function stripEvent(tour, ev) {
    var t = JSON.parse(JSON.stringify(tour || {}));
    if (ev.kind === 'show' && t.shows && t.shows[ev.showId]) {
      t.shows[ev.showId] = Object.assign({}, t.shows[ev.showId], { income: emptyIncome(), loggedAt: null });
    } else if (ev.kind === 'extra' && t.extras) {
      delete t.extras[ev.id];
    } else if ((ev.kind === 'import' || ev.kind === 'upload') && t.charges) {
      Object.keys(t.charges).forEach(function (cid) {
        if (t.charges[cid] && t.charges[cid].importId === ev.id) delete t.charges[cid];
      });
    }
    return t;
  }
  var DS_AMENITIES = [
    ['greenrooms', 'Greenrooms'], ['showers', 'Showers'],
    ['productionOffice', 'Production office'], ['laundry', 'Laundry']
  ];
  function dsList(v) {
    if (!Array.isArray(v)) return [];
    return v.filter(function (r) { return isObj(r) && (String(r.band || '').trim() || String(r.time || '').trim()); });
  }
  function splitTime(v) {
    var t = String(v == null ? '' : v).trim();
    if (!t) return { main: '', ampm: '' };
    var m = /^(\d{1,2})(?:[:.]?(\d{2}))?\s*(?:([ap])\.?\s*m?\.?)?$/i.exec(t);
    if (!m) return { main: t, ampm: '' };
    var hr = +m[1], mins = m[2] || '00', ap = m[3] ? m[3].toUpperCase() + 'M' : '';
    if (+mins > 59 || hr > 23) return { main: t, ampm: '' };
    if (!ap && hr > 12) { ap = 'PM'; hr -= 12; }
    else if (!ap && hr === 0) { ap = 'AM'; hr = 12; }
    if (hr === 0) hr = 12;
    return { main: hr + ':' + mins, ampm: ap };
  }
  function joinTime(main, ampm) {
    var p = splitTime(main);
    if (!p.main) return '';
    if (!/^\d{1,2}:\d{2}$/.test(p.main)) return p.main;
    return p.main + (p.ampm || String(ampm || '').toUpperCase());
  }
  function cleanTime(v) { var p = splitTime(v); return joinTime(p.main, p.ampm); }
  function nightMins(v) {
    var p = splitTime(v);
    if (!p.ampm || !/^\d{1,2}:\d{2}$/.test(p.main)) return null;
    var hm = p.main.split(':');
    var mins = ((+hm[0]) % 12 + (p.ampm === 'PM' ? 12 : 0)) * 60 + (+hm[1]);
    return mins < 12 * 60 ? mins + 24 * 60 : mins;
  }
  function nightNow(now) {
    var d = now == null ? new Date() : new Date(+now);
    var at = d.getHours() * 60 + d.getMinutes();
    return d.getHours() < ROLLOVER_HOURS ? at + 24 * 60 : at;
  }
  function busCallLeft(v, now) {
    var m = nightMins(v);
    return m == null ? null : m - nightNow(now);
  }
  function timeSpan(start, end) {
    var a = cleanTime(start), b = cleanTime(end);
    return a && b ? a + ' - ' + b : (a || b);
  }
  function vipRowsOf(v) {
    if (!Array.isArray(v)) return [];
    var s = function (x) { return String(x == null ? '' : x).trim(); };
    return v.filter(function (r) { return isObj(r) && !!(s(r.band) || s(r.time) || s(r.end)); });
  }
  function vipAt(r) {
    var c = dayClock(r && r.time, 'mid');
    if (!c) return null;
    return c.start < ROLLOVER_HOURS * 60 ? c.start + 1440 : c.start;
  }
  function vipSort(rows) {
    return vipRowsOf(rows).map(function (r, i) { return { r: r, i: i, at: vipAt(r) }; })
      .sort(function (a, b) {
        if (a.at == null || b.at == null) return ((a.at == null ? 1 : 0) - (b.at == null ? 1 : 0)) || a.i - b.i;
        return a.at - b.at || a.i - b.i;
      }).map(function (x) { return x.r; });
  }
  function vipMirror(rows) {
    return vipSort(rows).map(function (r) {
      return [timeSpan(r.time, r.end), String(r.band == null ? '' : r.band).trim()].filter(Boolean).join(' ');
    }).filter(Boolean).join('; ');
  }
  function vipOld(sheet) {
    var d = isObj(sheet) ? sheet : {};
    var words = String(d.vip == null ? '' : d.vip).trim();
    if (!words) return false;
    return !Array.isArray(d.vipTimes) || words !== vipMirror(d.vipTimes);
  }
  function vipClockTime(m) {
    m = ((Math.round(m) % 1440) + 1440) % 1440;
    var hr = Math.floor(m / 60), mins = m % 60;
    return ((hr % 12) || 12) + ':' + (mins < 10 ? '0' : '') + mins + (hr < 12 ? 'AM' : 'PM');
  }
  function vipHas(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  var VIP_SHORT = { avenue: 'ave', street: 'st', saint: 'st', mount: 'mt', mountain: 'mt', brothers: 'bros', boulevard: 'blvd' };
  var VIP_CAPS = {};
  ('AM PM VIP VIPS TBA TBD GA MG ID OK NA IN ON AT TO OF OR AN AS BY IF IS IT NO SO UP US WE ME MY GO DO BE HE THE AND ' +
    'FOR ALL EST PST CST MST EDT PDT CDT MDT AL AK AZ AR CA CO CT DE FL HI IL IA KS KY LA MD MA MI MN MS MO MT NE NV NH ' +
    'NJ NM NY NC ND OH PA RI SC SD TN TX UT VT VA WA WV WI WY DC').split(' ').forEach(function (w) { VIP_CAPS[w] = 1; });
  var VIP_WORDS = {};
  ('early entry entrance meet greet sound check soundcheck line doors door show band bands stage photo photos merch ' +
    'signing after before with from then first last main package packages ticket tickets holders access only room ' +
    'lounge lobby hall house open opens time times upgrade experience pass passes until till start starts').split(' ')
    .forEach(function (w) { VIP_WORDS[w] = 1; });
  var VIP_RUN_NOT = { vip: 1, vips: 1, early: 1, entry: 1, meet: 1, greet: 1, sound: 1, check: 1, soundcheck: 1, doors: 1,
    am: 1, pm: 1, tba: 1, tbd: 1 };
  function vipKeyWord(w) {
    var k = String(w).toLowerCase();
    if (k === '&') return 'and';
    return vipHas(VIP_SHORT, k) ? VIP_SHORT[k] : k;
  }
  function vipWordsOf(text) {
    var t = String(text == null ? '' : text), re = /[A-Za-z0-9]+|&/g, out = [], m;
    while ((m = re.exec(t))) out.push({ w: m[0], k: vipKeyWord(m[0]), at: m.index, end: m.index + m[0].length });
    return out;
  }
  function vipBands(sheet) {
    var d = isObj(sheet) ? sheet : {}, seen = {}, out = [];
    [d.setTimes, d.soundchecks].forEach(function (list) {
      dsList(list).forEach(function (r) {
        var name = String(r.band == null ? '' : r.band).replace(/\s+/g, ' ').trim();
        var k = vipWordsOf(name).map(function (w) { return w.k; }).join(' ');
        if (!k || vipHas(seen, k)) return;
        var same = vipFind(name, out);
        if (same && same.from === 0 && same.to === name.length) return;
        seen[k] = 1;
        out.push(name);
      });
    });
    return out;
  }
  function vipFind(piece, bands) {
    var ws = vipWordsOf(piece);
    var list = (Array.isArray(bands) ? bands : []).map(function (name) {
      var bw = vipWordsOf(name);
      var keys = bw.map(function (w) { return w.k; });
      if (keys.length > 1 && keys[0] === 'the') keys = keys.slice(1);
      return { name: name, bw: bw, keys: keys };
    }).filter(function (b) { return b.keys.length > 0; });
    var firsts = {};
    list.forEach(function (b) { firsts[b.keys[0]] = (vipHas(firsts, b.keys[0]) ? firsts[b.keys[0]] : 0) + 1; });
    var hits = [];
    list.forEach(function (b, bi) {
      var n = b.keys.length, i, j;
      for (i = 0; i + n <= ws.length; i++) {
        for (j = 0; j < n && ws[i + j].k === b.keys[j]; j++) {   }
        if (j === n) hits.push({ b: bi, at: i, kind: 0, len: n });
      }
      var lw = b.bw.filter(function (w) { return w.w !== '&'; });
      if (lw.length >= 2 && lw.every(function (w) { return /^[A-Za-z]/.test(w.w); })) {
        var all = lw.map(function (w) { return w.w.charAt(0).toUpperCase(); }).join('');
        var caps = [all];
        if (lw[0].k === 'the' && lw.length >= 3) caps.push(all.slice(1));
        for (i = 0; i < ws.length; i++) {
          if (caps.indexOf(ws[i].w) >= 0 && !vipHas(VIP_CAPS, ws[i].w)) hits.push({ b: bi, at: i, kind: 1, len: 1 });
        }
      }
      if (b.bw.length === 1 && /^[A-Z]{3,5}$/.test(b.bw[0].w)) {
        var cap = b.bw[0].w, m = cap.length;
        for (i = 0; i + m <= ws.length; i++) {
          for (j = 0; j < m && /^[A-Z][A-Za-z]*$/.test(ws[i + j].w) && !vipHas(VIP_RUN_NOT, ws[i + j].k) &&
            ws[i + j].w.charAt(0) === cap.charAt(j); j++) {   }
          if (j === m) hits.push({ b: bi, at: i, kind: 1, len: m });
        }
      }
      var f0 = b.keys[0];
      if (n >= 2 && f0.length >= 4 && /^[a-z]+$/.test(f0) && !vipHas(VIP_WORDS, f0) && firsts[f0] === 1) {
        for (i = 0; i < ws.length; i++) if (ws[i].k === f0) hits.push({ b: bi, at: i, kind: 2, len: 1 });
      }
    });
    if (!hits.length) return null;
    hits.sort(function (x, y) { return x.at - y.at || x.kind - y.kind || y.len - x.len || x.b - y.b; });
    var h0 = hits[0];
    return { band: list[h0.b].name, from: ws[h0.at].at, to: ws[h0.at + h0.len - 1].end };
  }
  function vipTimeCount(v) {
    var t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(), n = 0, m;
    var re = /(\d{1,2})(?:[:.](\d{2}))?(?!\d)(?:\s?([ap])\.?\s?m?\.?(?![a-z]))?/gi;
    while ((m = re.exec(t))) {
      var prev = m.index > 0 ? t.charAt(m.index - 1) : '';
      if (/[\d:.$]/.test(prev)) continue;
      var hr = +m[1], mins = m[2] != null ? +m[2] : 0, ap = m[3] ? m[3].toLowerCase() : '';
      if (hr > 23 || mins > 59) continue;
      if (ap && (hr === 0 || hr > 12)) continue;
      if (m[2] != null || ap) n += 1;
    }
    return n;
  }
  function vipRead(words, sheet) {
    var out = { rows: [], early: '', earlyWords: '', rest: [] };
    var bands = vipBands(sheet);
    String(words == null ? '' : words).split(/[;\n]+/).forEach(function (raw) {
      var p = raw.replace(/\s+/g, ' ').trim();
      if (!vipWordsOf(p).filter(function (w) { return w.k !== 'vip' && w.k !== 'vips'; }).length) return;
      var hit = vipFind(p, bands);
      var band = hit ? hit.band : '';
      if (/\bearly\b/i.test(p) && /\b(?:entry|entrance|access|admission|doors?)\b/i.test(p)) {
        var ce = dayClock(p, 'mid');
        if (ce && !out.early) {
          out.early = vipClockTime(ce.start);
          out.earlyWords = p;
          if (vipTimeCount(p) > 1) out.rest.push({ words: p, band: band });
        } else out.rest.push({ words: p, band: band });
        return;
      }
      var left = hit ? p.slice(0, hit.from) + ' ' + p.slice(hit.to) : p;
      var c = dayClock(left, 'mid');
      if (!c) { out.rest.push({ words: p, band: band }); return; }
      out.rows.push({ band: band, time: vipClockTime(c.start), end: c.end != null ? vipClockTime(c.end) : '' });
      if (vipTimeCount(left) > (c.end != null ? 2 : 1)) out.rest.push({ words: p, band: band });
    });
    return out;
  }
  function vipList(sheet) {
    var d = isObj(sheet) ? sheet : {};
    return vipOld(d) ? vipSort(vipRead(d.vip, d).rows) : vipSort(d.vipTimes);
  }
  function vipLines(rest, extras) {
    var have = dsExtras(extras).map(function (r) {
      var lab = dsTokens(r.label), val = dsTokens(r.value);
      return { lab: lab, val: val, all: lab.concat(val) };
    });
    var out = [];
    (Array.isArray(rest) ? rest : []).forEach(function (x) {
      var p = String(x && x.words != null ? x.words : '').replace(/\s+/g, ' ').trim();
      var band = String(x && x.band != null ? x.band : '');
      var toks = dsTokens(p);
      if (!toks.length) return;
      var e = { lab: [], val: toks, all: toks };
      if (have.some(function (s) { return dsRepeatOf(e, s); })) return;
      while (p.length > 80) {
        var cut = p.lastIndexOf(' ', 80);
        if (cut < 20) cut = 80;
        out.push({ label: 'VIP', value: p.slice(0, cut).trim(), band: band });
        p = p.slice(cut).trim();
      }
      if (p) out.push({ label: 'VIP', value: p, band: band });
    });
    return out;
  }
  function vipView(sheet) {
    var d = isObj(sheet) ? sheet : {};
    var box = String(d.vipEarly == null ? '' : d.vipEarly).trim();
    if (!vipOld(d)) return { old: false, rows: vipSort(d.vipTimes), early: box, lines: [] };
    var r = vipRead(d.vip, d);
    var rest = r.rest.slice();
    if (box && r.early) {
      var a = dayClock(box, 'mid'), b = dayClock(r.early, 'mid');
      if (!a || a.start !== b.start) rest.push({ words: r.earlyWords, band: '' });
    }
    return { old: true, rows: vipSort(r.rows), early: box || r.early, lines: vipLines(rest, d.extras) };
  }
  function vipPack(lines, room) {
    var list = Array.isArray(lines) ? lines.slice() : [];
    if (room == null || list.length <= Math.max(0, room)) return list;
    var packed = [];
    list.forEach(function (l, i) {
      var last = packed.length ? packed[packed.length - 1] : null;
      if (last && packed.length + (list.length - i) > room && last.value.length + 2 + l.value.length <= 80) {
        packed[packed.length - 1] = { label: 'VIP', value: last.value + '; ' + l.value, band: last.band === l.band ? last.band : '' };
      } else packed.push(l);
    });
    return packed;
  }
  function vipAlertRow(sheet, band) {
    var b = vipBandKey(band);
    if (!b) return null;
    var timed = vipList(sheet).filter(function (r) { return vipAt(r) != null; });
    return timed.filter(function (r) { return vipBandKey(r.band) === b; })[0] || (vipNoBand(sheet) ? timed[0] || null : null);
  }
  function vipBandKey(v) {
    var k = String(v == null ? '' : v).replace(/\s+/g, ' ').trim().toLowerCase();
    return /^tb[ad]\.?$/.test(k) ? '' : k;
  }
  var VIP_PLAIN = { vip: 1, vips: 1, tba: 1, tbd: 1, am: 1, pm: 1, a: 1, p: 1, m: 1, g: 1, q: 1, n: 1, and: 1, at: 1, to: 1,
    til: 1, till: 1, until: 1, 'in': 1, on: 1, the: 1, of: 1, 'for': 1, all: 1, set: 1, acoustic: 1, sharp: 1, approx: 1,
    approximately: 1, ish: 1, around: 1, local: 1, hr: 1, hrs: 1, hour: 1, hours: 1, min: 1, mins: 1, minutes: 1,
    est: 1, cst: 1, mst: 1, pst: 1, edt: 1, cdt: 1, mdt: 1, pdt: 1, et: 1, ct: 1, mt: 1, pt: 1 };
  function vipNoBand(sheet) {
    var d = isObj(sheet) ? sheet : {};
    if (!vipList(d).every(function (r) { return !vipBandKey(r.band); })) return false;
    if (!vipOld(d)) return true;
    return String(d.vip).split(/[;\n]+/).every(function (p) {
      return vipWordsOf(p).every(function (w) { return /^\d+(?:[ap]m?)?$/i.test(w.w) || vipHas(VIP_PLAIN, w.k) || vipHas(VIP_WORDS, w.k); });
    });
  }
  function vipAlertName(band, artist) {
    var b = String(band == null ? '' : band).trim(), a = String(artist == null ? '' : artist).trim();
    return a && a.toLowerCase() === b.toLowerCase() ? a : b;
  }
  function vipAlert(sheet, band, artist) {
    var row = vipAlertRow(sheet, band);
    return row ? { at: vipAt(row), name: vipAlertName(band, artist) } : null;
  }
  function dsExtras(v) {
    return (Array.isArray(v) ? v : []).map(function (r) {
      return isObj(r) ? {
        label: String(r.label == null ? '' : r.label).trim().slice(0, 40),
        value: String(r.value == null ? '' : r.value).trim().slice(0, 80)
      } : null;
    }).filter(function (r) { return r && (r.label || r.value); }).slice(0, 12);
  }
  var DS_FIXED = ['Date', 'City', 'Venue', 'Venue address', 'Venue phone', 'Wifi', 'Wifi password', 'Parking'];
  var DS_SECTIONS = [
    { key: 'lobbyCall', label: 'Lobby call', add: '+ Add lobby call', name: 'lobby call', keys: ['lobbyCall'], head: 'Schedule' },
    { key: 'loadIn', label: 'Load in', add: '+ Add load in', name: 'load in', keys: ['loadIn', 'loadInEnd'], head: 'Schedule' },
    { key: 'soundchecks', label: 'Soundchecks', add: '+ Add a band\u2019s soundcheck', name: 'soundchecks', keys: ['soundchecks'], head: 'Schedule', list: true },
    { key: 'vip', label: 'VIP', add: '+ Add a band\u2019s VIP', name: 'VIP', keys: ['vipTimes', 'vip'], head: 'Schedule', list: true },
    { key: 'vipEarly', label: 'Early VIP entry', add: '+ Add early VIP entry', name: 'early VIP entry', keys: ['vipEarly'], head: 'Schedule' },
    { key: 'lastCall', label: 'Last call for guest list', add: '+ Add last call', name: 'last call', keys: ['lastCall'], head: 'Schedule' },
    { key: 'doors', label: 'Doors', add: '+ Add doors', name: 'doors', keys: ['doors'], head: 'Schedule' },
    { key: 'setTimes', label: 'Set times', add: '+ Add a band\u2019s set time', name: 'set times', keys: ['setTimes'], head: 'Schedule', list: true },
    { key: 'loadOut', label: 'Load out', add: '+ Add load out', name: 'load out', keys: ['loadOut'], head: 'Schedule' },
    { key: 'driveNext', label: 'Drive time to next venue', add: '+ Add drive time', name: 'drive time', keys: ['driveNext'], head: 'Schedule' },
    { key: 'busCall', label: 'Bus call', add: '+ Add bus call', name: 'bus call', keys: ['busCall'], head: 'Bus Check' },
    { key: 'amenities', label: 'Amenities', add: '+ Add amenities', name: 'amenities',
      keys: DS_AMENITIES.map(function (a) { return a[0]; }), head: 'Amenities' },
    { key: 'extras', label: 'More from the sheet', add: '+ Add a line', name: 'more from the sheet', keys: ['extras'], head: 'More from the sheet', list: true }
  ];
  var DS_SEC = {};
  DS_SECTIONS.forEach(function (s) { DS_SEC[s.key] = s; });
  var DS_TPL_NAME_MAX = 40, DS_TPL_MAX = 20;
  function dsBlank(v) { return !String(v == null ? '' : v).trim(); }
  function dsRowsHold(v) {
    return (Array.isArray(v) ? v : []).some(function (r) {
      return isObj(r) && (!dsBlank(r.band) || !dsBlank(r.time) || !dsBlank(r.end));
    });
  }
  function dsSecHolds(key, sheet) {
    var sec = DS_SEC[key], d = isObj(sheet) ? sheet : {};
    if (!sec) return false;
    if (key === 'soundchecks' || key === 'setTimes') return dsRowsHold(d[key]);
    if (key === 'vip') return dsRowsHold(d.vipTimes) || (vipOld(d) && !dsBlank(d.vip));
    if (key === 'amenities') return DS_AMENITIES.some(function (a) { return d[a[0]] === 'yes' || d[a[0]] === 'no'; });
    if (key === 'extras') return dsExtras(d.extras).length > 0;
    return sec.keys.some(function (k) { return !dsBlank(d[k]); });
  }
  function dsTplKeyOk(k) { return typeof k === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(k); }
  function dsTplClean(t) {
    if (!isObj(t)) return null;
    var name = typeof t.name === 'string' ? t.name.trim() : '';
    if (!name || name.length > DS_TPL_NAME_MAX) return null;
    var want = {};
    (Array.isArray(t.sections) ? t.sections : []).forEach(function (k) { if (typeof k === 'string' && DS_SEC[k]) want[k] = true; });
    var at = Number(t.at);
    return { name: name, sections: DS_SECTIONS.filter(function (s) { return want[s.key]; }).map(function (s) { return s.key; }),
      at: isFinite(at) && at > 0 ? Math.round(at) : 0 };
  }
  function dsTemplates(doc) {
    var list = isObj(doc) && isObj(doc.list) ? doc.list : {}, out = [];
    Object.keys(list).forEach(function (k) {
      var t = dsTplKeyOk(k) ? dsTplClean(list[k]) : null;
      if (t) out.push({ key: k, name: t.name, sections: t.sections, at: t.at });
    });
    out.sort(function (a, b) { return a.at - b.at || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0); });
    return out.slice(0, DS_TPL_MAX);
  }
  function dsTplPut(doc, key, tpl) {
    var src = isObj(doc) && isObj(doc.list) ? doc.list : {}, list = {};
    Object.keys(src).forEach(function (k) { list[k] = src[k]; });
    var t = tpl === null ? null : dsTplClean(tpl);
    if (tpl === null) delete list[key];
    else if (t && dsTplKeyOk(key)) {
      var was = isObj(src[key]) ? src[key] : null;
      var others = Object.keys(src).filter(function (k) { return k !== key && dsTplKeyOk(k) && dsTplClean(src[k]); }).length;
      if ((was && dsTplClean(was)) || others < DS_TPL_MAX) {
        var unknown = (was && Array.isArray(was.sections) ? was.sections : []).filter(function (k, i, a) {
          return typeof k === 'string' && !DS_SEC[k] && a.indexOf(k) === i;
        });
        list[key] = Object.assign({}, was || {}, { name: t.name, sections: t.sections.concat(unknown), at: t.at });
      }
    }
    return Object.assign({}, isObj(doc) ? doc : {}, { kind: 'dsTemplates', list: list });
  }
  function dsSheetTpl(sheet, templates) {
    var k = isObj(sheet) && typeof sheet.template === 'string' ? sheet.template : '';
    return (k && (Array.isArray(templates) ? templates : []).filter(function (t) { return t && t.key === k; })[0]) || null;
  }
  function dsSecsShown(sheet, tplSections, more, holds) {
    var has = typeof holds === 'function' ? holds : function (k) { return dsSecHolds(k, sheet); };
    if (!Array.isArray(tplSections)) return DS_SECTIONS.map(function (s) { return s.key; });
    var inTpl = {};
    tplSections.forEach(function (k) { inTpl[k] = true; });
    return DS_SECTIONS.filter(function (s) { return inTpl[s.key] || !!(isObj(more) && more[s.key]) || !!has(s.key); })
      .map(function (s) { return s.key; });
  }
  function dsAnnounced(sheet) {
    var d = isObj(sheet) ? sheet : {};
    return Object.keys(d).some(function (k) {
      if (k === 'postedAt' || k === 'tz' || k === 'template') return false;
      var v = d[k];
      if (Array.isArray(v)) return v.some(function (r) { return isObj(r) && (!dsBlank(r.band) || !dsBlank(r.time)); });
      return !dsBlank(v);
    });
  }
  var DS_FILLER = {};
  ['the', 'a', 'an', 'of', 'at', 'to', 'and', 'or', 'for', 'on', 'is', 'are', 'be', 'will', 'with', 'from', 'by',
    'time', 'times', 'open', 'opens', 'info', 'information', 'number']
    .forEach(function (w) { DS_FILLER[w] = true; });
  var DS_SHORT = { street: 'st', avenue: 'ave', boulevard: 'blvd', road: 'rd', highway: 'hwy', lane: 'ln', court: 'ct', parkway: 'pkwy' };
  var DS_NO = {};
  ['no', 'not', 'never', 'cannot', 'cant', 'dont', 'wont', 'isnt', 'arent', 'doesnt', 'didnt', 'wasnt', 'without', 'none', 'nothing']
    .forEach(function (w) { DS_NO[w] = true; });
  function dsTokens(text) {
    var s = String(text == null ? '' : text).toLowerCase();
    if (s.normalize) { try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {   } }
    s = s.replace(/&/g, ' and ').replace(/['\u2019]/g, '');
    var re = /\b(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?\s*m\b\.?|\b(\d{1,2}):(\d{2})\b|\b(1[0-2]|[1-9])(?=\s*(?:[-\u2013\u2014~]|to)\s*\d{1,2}(?:[:.]\d{2})?\s*[ap]\.?\s*m\b)/g;
    var pieces = [], last = 0, prev = null, m;
    var clock = function (t) { return (t.h % 12) * 60 + (t.ap === 'p' ? 720 : 0) + (+t.m); };
    while ((m = re.exec(s))) {
      var hr = +(m[1] || m[4] || m[6]), mins = m[2] || m[5] || '00', ap = m[3] || '';
      if (hr > 23 || +mins > 59) continue;
      if (!ap && hr > 12) { ap = 'p'; hr -= 12; } else if (!ap && hr === 0) { ap = 'a'; hr = 12; }
      if (ap && hr === 0) hr = 12;
      var gap = s.slice(last, m.index);
      var t = { h: hr, m: mins, ap: ap };
      if (prev && !prev.ap && ap && /^\s*(?:[-\u2013\u2014~]|to|until|thru|through)\s*$/.test(gap)) {
        prev.ap = ap;
        if (clock(prev) > clock(t)) prev.ap = ap === 'p' ? 'a' : 'p';
      }
      pieces.push({ words: gap }, { time: t });
      prev = t;
      last = m.index + m[0].length;
    }
    pieces.push({ words: s.slice(last) });
    var out = [];
    pieces.forEach(function (p) {
      if (p.time) { out.push('T' + p.time.h + ':' + p.time.m + p.time.ap); return; }
      var ws = p.words.replace(/[^a-z0-9]+/g, ' ').trim();
      if (!ws) return;
      ws = ws.split(' ');
      for (var i = 0; i < ws.length; i++) {
        var w = ws[i];
        if ((w === 'sound' || w === 'line') && /^checks?$/.test(ws[i + 1] || '')) { w = 'soundcheck'; i += 1; }
        if (DS_SHORT[w]) w = DS_SHORT[w];
        if (!DS_FILLER[w]) out.push(w);
      }
    });
    return out;
  }
  function dsOneLetter(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0;
    while (i < a.length && i < b.length && a.charAt(i) === b.charAt(i)) i += 1;
    if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
    var s = a.length < b.length ? a : b, l = a.length < b.length ? b : a;
    return s.slice(i) === l.slice(i + 1);
  }
  function dsSame(a, b) {
    if (a === b) return true;
    var ta = /^T\d/.test(a), tb = /^T\d/.test(b);
    if (ta || tb) {
      if (!(ta && tb)) return false;
      var pa = /^T(\d{1,2}:\d{2})([ap]?)$/.exec(a), pb = /^T(\d{1,2}:\d{2})([ap]?)$/.exec(b);
      return !!(pa && pb && pa[1] === pb[1] && (!pa[2] || !pb[2] || pa[2] === pb[2]));
    }
    if (/\d/.test(a) || /\d/.test(b)) return false;
    var sa = a.length > 3 && /[^s]s$/.test(a) ? a.slice(0, -1) : a;
    var sb = b.length > 3 && /[^s]s$/.test(b) ? b.slice(0, -1) : b;
    if (sa === sb) return true;
    return sa.length >= 7 && sb.length >= 7 && sa.charAt(0) === sb.charAt(0) && dsOneLetter(sa, sb);
  }
  function dsSaid(src, toks) {
    return toks.every(function (t) { return src.some(function (u) { return dsSame(t, u); }); });
  }
  function dsSources(d, show) {
    var out = [], sh = isObj(show) ? show : {};
    var str = function (v) { return String(v == null ? '' : v).trim(); };
    var add = function (label, value) {
      var lab = dsTokens(label), val = dsTokens(value);
      if (val.length) out.push({ lab: lab, val: val, all: lab.concat(val) });
    };
    add('venue address', [sh.venue, sh.city, d.venueAddress].map(str).join(' '));
    add('venue phone', d.venuePhone);
    add(str(d.wifiPass) ? 'wifi password' : 'wifi', str(d.wifi) + ' ' + str(d.wifiPass));
    add('parking', d.parking);
    add('lobby call', d.lobbyCall);
    add('load in', str(d.loadIn) + ' ' + str(d.loadInEnd));
    dsList(d.soundchecks).forEach(function (r) { add('soundcheck', [r.band, r.time, r.end].map(str).join(' ')); });
    var vr = vipOld(d) ? vipRead(d.vip, d) : null;
    if (vr) add('vip', d.vip);
    vipSort(vr ? vr.rows : d.vipTimes).forEach(function (r) { add('vip', [r.band, r.time, r.end].map(str).join(' ')); });
    add('early vip entry', str(d.vipEarly) || (vr ? vr.early : ''));
    add('last call for guest list', d.lastCall);
    add('doors', d.doors);
    dsList(d.setTimes).forEach(function (r) { add('set time', [r.band, r.time, r.end].map(str).join(' ')); });
    add('load out', d.loadOut);
    add('bus call', d.busCall);
    add('drive next venue', d.driveNext);
    DS_AMENITIES.forEach(function (a) {
      if (d[a[0]] === 'yes' || d[a[0]] === 'no') add(a[1], d[a[0]]);
    });
    return out;
  }
  function dsRepeatOf(e, s) {
    if (e.all.length < 2 || !e.all.some(function (t) { return !/^T\d/.test(t); }) || !dsSaid(s.all, e.all)) return false;
    return !s.all.some(function (t) { return DS_NO[t] && e.all.indexOf(t) < 0; });
  }
  function dsExtrasDistinct(sheet, show, list) {
    var d = isObj(sheet) ? sheet : {};
    var rows = dsExtras(list === undefined ? d.extras : list);
    if (!rows.length) return rows;
    var src = dsSources(d, show);
    var ex = rows.map(function (r) {
      var lab = dsTokens(r.label).filter(function (t) { return t !== 'after'; });
      var val = dsTokens(r.value);
      return { lab: lab, val: val, all: lab.concat(val) };
    });
    return rows.filter(function (r, i) {
      var e = ex[i];
      if (!e.all.length) return true;
      if (src.some(function (s) { return dsRepeatOf(e, s); })) return false;
      return !ex.some(function (o, j) {
        return j !== i && o.all.length && dsRepeatOf(e, o) && (j < i || !dsRepeatOf(o, e));
      });
    });
  }
  function dsMoreLines(sheet, show) {
    return dsExtrasDistinct(sheet, show).concat(vipView(sheet).lines.map(function (r) {
      return { label: r.label, value: r.value };
    }));
  }
  function daySheetSections(show) {
    var d = show && isObj(show.daySheet) ? show.daySheet : {};
    var out = [];
    var sec = function (key, title) { var x = { key: key, title: title, lines: [] }; out.push(x); return x; };
    var put = function (x, label, v) {
      v = String(v == null ? '' : v).trim();
      if (v) x.lines.push(label + ': ' + v);
    };
    var venue = sec('venue', 'Venue');
    put(venue, 'Address', d.venueAddress);
    put(venue, 'Venue phone', d.venuePhone);
    put(venue, 'Wifi', d.wifi);
    put(venue, 'Wifi password', d.wifiPass);
    put(venue, 'Parking', d.parking);
    var day = sec('schedule', 'Schedule');
    put(day, 'Lobby call', cleanTime(d.lobbyCall));
    put(day, 'Load in', timeSpan(d.loadIn, d.loadInEnd));
    dsList(d.soundchecks).forEach(function (r) {
      day.lines.push('Soundcheck — ' + (String(r.band || '').trim() || 'TBA') + ': ' + (timeSpan(r.time, r.end) || 'TBA'));
    });
    var vip = vipView(d);
    vip.rows.forEach(function (r) {
      day.lines.push('VIP — ' + (String(r.band || '').trim() || 'TBA') + ': ' + (timeSpan(r.time, r.end) || 'TBA'));
    });
    put(day, 'Early VIP entry', cleanTime(vip.early));
    put(day, 'Last call for guest list', cleanTime(d.lastCall));
    put(day, 'Doors', cleanTime(d.doors));
    dsList(d.setTimes).forEach(function (r) {
      day.lines.push((String(r.band || '').trim() || 'TBA') + ': ' + (timeSpan(r.time, r.end) || 'TBA'));
    });
    put(day, 'Load out', cleanTime(d.loadOut));
    put(day, 'Bus call', cleanTime(d.busCall));
    put(day, 'Drive to next venue', d.driveNext);
    var amen = [];
    DS_AMENITIES.forEach(function (a) {
      var v = d[a[0]];
      if (v === 'yes') amen.push(a[1] + ' yes');
      else if (v === 'no') amen.push('no ' + a[1].toLowerCase());
    });
    var am = sec('amenities', 'Amenities');
    if (amen.length) am.lines.push(amen.join(' · '));
    var more = sec('extras', 'More from the sheet');
    dsMoreLines(d, show).forEach(function (r) {
      more.lines.push(r.label && r.value ? r.label + ': ' + r.value : (r.label || r.value));
    });
    put(sec('notes', 'Notes'), 'Notes', d.notes);
    return out.filter(function (x) { return x.lines.length; });
  }
  function daySheetLines(show) {
    return daySheetSections(show).reduce(function (all, x) { return all.concat(x.lines); }, []);
  }
  function daySheetText(show) {
    var head = [];
    if (show) {
      var city = String(show.city || '').trim();
      var venue = String(show.venue || '').trim();
      head.push([city, venue].filter(Boolean).join(' — ') || 'Day sheet');
      if (parseDay(show.date)) {
        head[0] = head[0] + ' · ' + new Intl.DateTimeFormat('en-US',
          { weekday: 'short', month: 'short', day: 'numeric' }).format(parseDay(show.date));
      }
    }
    var parts = daySheetSections(show).map(function (x) {
      return [x.title.toUpperCase()].concat(x.lines).join('\n');
    });
    return head.concat(parts).join('\n\n');
  }
  var DAY_BAR_GRACE = 15 * 60e3;
  function dbMins(hr, mins, ap) {
    return ((hr % 12) + (ap === 'p' ? 12 : 0)) * 60 + mins;
  }
  function dbBareAp(hr, kind) {
    if (kind === 'early') return hr >= 7 && hr <= 11 ? 'a' : 'p';
    if (kind === 'late') return hr === 12 || hr <= 5 ? 'a' : 'p';
    if (kind === 'set') return hr === 12 ? 'a' : 'p';
    return 'p';
  }
  function dayClock(v, kind) {
    var t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    if (!t) return null;
    var re = /(\d{1,2})(?:[:.](\d{2}))?(?!\d)(?:\s?([ap])\.?\s?m?\.?(?![a-z]))?/gi;
    var all = [], m;
    while ((m = re.exec(t))) {
      var prev = m.index > 0 ? t.charAt(m.index - 1) : '';
      if (/[\d:.$]/.test(prev)) continue;
      var hr = +m[1], mins = m[2] != null ? +m[2] : 0, ap = m[3] ? m[3].toLowerCase() : '';
      if (hr > 23 || mins > 59) continue;
      if (ap && (hr === 0 || hr > 12)) continue;
      all.push({ hr: hr, mins: mins, ap: ap, full: m[2] != null || !!ap, at: m.index, end: m.index + m[0].length });
    }
    var joined = function (x, y) {
      return !!(x && y) && /^\s*(?:-|–|—|to|until|till)\s*$/i.test(t.slice(x.end, y.at));
    };
    var i = -1;
    for (var k = 0; k < all.length && i < 0; k++) {
      if (all[k].full || t.replace(/\.$/, '') === String(all[k].hr) ||
          (joined(all[k], all[k + 1]) && all[k + 1].full)) i = k;
    }
    if (i < 0) return null;
    var a = all[i], b = joined(a, all[i + 1]) ? all[i + 1] : null;
    var is24 = function (x) { return !x.ap && (x.hr === 0 || x.hr >= 13); };
    var start, end = null;
    if (a.ap) start = dbMins(a.hr, a.mins, a.ap);
    else if (is24(a)) start = a.hr * 60 + a.mins;
    else if (b && (b.ap || is24(b))) {
      var bap = b.ap || (b.hr >= 13 ? 'p' : 'a');
      var h1 = a.hr % 12, h2 = b.hr % 12;
      var same = h1 < h2 || (h1 === h2 && a.mins <= b.mins);
      start = dbMins(a.hr, a.mins, same ? bap : (bap === 'a' ? 'p' : 'a'));
    } else start = dbMins(a.hr, a.mins, dbBareAp(a.hr, kind));
    if (b) {
      if (b.ap) end = dbMins(b.hr, b.mins, b.ap);
      else if (is24(b)) end = b.hr * 60 + b.mins;
      else {
        end = dbMins(b.hr, b.mins, start >= 720 ? 'p' : 'a');
        if (end < start) end = (end + 720) % 1440;
      }
    }
    return { start: start, end: end };
  }
  function dayChangeOver(v) {
    var t = String(v == null ? '' : v);
    return /^[^a-z0-9]*change[\s-]*overs?(?![a-z])/i.test(t) || /^[^a-z0-9]*c\s*\/\s*o\s*(?:$|[:\-–—(]|\d)/i.test(t);
  }
  function dayTimeline(show, opts) {
    var o = isObj(opts) ? opts : {};
    var d = show && isObj(show.daySheet) ? show.daySheet : {};
    var ours = String(o.ourBand || '').trim().toLowerCase();
    var str = function (v) { return String(v == null ? '' : v).trim(); };
    var raw = [];
    var add = function (key, label, v, kind, band) {
      var c = dayClock(v, kind);
      if (c) raw.push({ key: key, label: label, band: band || '', c: c });
    };
    var co = function (v, quiet) {
      var c = dayClock(v, 'set');
      if (c) raw.push({ key: 'changeover', label: 'Change Over', band: '', c: c, quiet: quiet });
      return !!c;
    };
    add('lobby', 'Lobby Call', d.lobbyCall, 'early');
    add('loadin', 'Load In', d.loadIn, 'early');
    dsList(d.soundchecks).forEach(function (r) {
      if (dayChangeOver(r.band)) co(r.time, true);
      else add('soundcheck', 'Sound Check', r.time, 'early', str(r.band));
    });
    vipList(d).forEach(function (r) { add('vip', 'VIP', r.time, 'mid', str(r.band)); });
    add('lastcall', 'Last Call For Guest List', d.lastCall, 'mid');
    add('doors', 'Doors', d.doors, 'mid');
    var setIdx = [];
    dsList(d.setTimes).forEach(function (r) {
      if (dayChangeOver(r.band)) { co(r.time, false); return; }
      var c = dayClock(r.time, 'set');
      if (!c) return;
      var e = dayClock(r.end, 'late');
      setIdx.push(raw.length);
      raw.push({ key: 'set', label: str(r.band) || 'Set', band: str(r.band), c: { start: c.start, end: e ? e.start : c.end } });
    });
    dsExtras(d.extras).forEach(function (x) {
      var named = dayChangeOver(x.label), found = false;
      x.value.split(/[;,\n]+/).forEach(function (p) {
        if ((named || dayChangeOver(p)) && co(p, true)) found = true;
      });
      if (named && !found) co(x.label, true);
    });
    add('loadout', 'Load Out', d.loadOut, 'late');
    add('buscall', 'Bus Call', d.busCall, 'late');
    var latest = -1;
    var place = function (m, bus, quiet) {
      var at = m < ROLLOVER_HOURS * 60 || (bus && m < 720) ? m + 1440 : (m < 720 && latest >= 18 * 60 ? m + 1440 : m);
      if (!quiet && at > latest) latest = at;
      return at;
    };
    var steps = [];
    raw.forEach(function (r, i) {
      r.at = place(r.c.start, r.key === 'buscall', r.quiet);
      r.order = i;
      if (r.key === 'set') {
        if (r.c.end != null) {
          var e = r.c.end < ROLLOVER_HOURS * 60 ? r.c.end + 1440 : r.c.end;
          if (e < r.at) e += 1440;
          r.endAt = e - r.at <= 12 * 60 ? e : null;
        }
      }
    });
    var last = null;
    setIdx.forEach(function (i) { if (!last || raw[i].at >= last.at) last = raw[i]; });
    if (last && last.endAt != null) raw.push({ key: 'showend', label: 'Show Is Over', band: '', at: last.endAt, order: last.order + 0.5 });
    var sets = setIdx.map(function (i) { return raw[i]; }).sort(function (a, b) { return a.at - b.at || a.order - b.order; });
    var listed = raw.filter(function (r) { return r.key === 'changeover'; });
    var free = null;
    for (var k = 1; k < sets.length; k++) {
      var a = sets[k - 1], b = sets[k];
      if (a.endAt != null && (free == null || a.endAt > free)) free = a.endAt;
      var mid = listed.filter(function (r) { return r.at > a.at && r.at < b.at; });
      mid.forEach(function (r) { r.keep = true; });
      if (!mid.length && a.endAt != null && free < b.at) {
        raw.push({ key: 'changeover', label: 'Change Over', band: '', at: free, order: a.order + 0.5, keep: true });
      }
    }
    raw.forEach(function (r) {
      if (r.key === 'changeover' && !r.keep) return;
      var mine = r.key === 'set' && !!ours && r.band.toLowerCase() === ours;
      var named = r.key === 'soundcheck' || r.key === 'vip';
      var sub = named ? r.band : (mine ? 'Your set' : '');
      steps.push({ key: r.key, label: r.label, sub: sub,
        name: named && r.band ? r.label + ' · ' + r.band : r.label,
        band: r.band, mine: mine, at: r.at, order: r.order });
    });
    steps.sort(function (a, b) { return a.at - b.at || a.order - b.order; });
    steps = steps.filter(function (s, i, all) { return !(s.key === 'changeover' && i > 0 && all[i - 1].key === 'changeover'); });
    var bus = null;
    steps.forEach(function (s) { if (s.key === 'buscall') bus = s; });
    if (bus) steps = steps.filter(function (s) { return s.at <= bus.at && (s.key !== 'buscall' || s === bus); });
    var day = parseDay(show && show.date);
    var tz = typeof o.tz === 'string' ? o.tz : '';
    steps.forEach(function (s) {
      delete s.order;
      var z = day && tz ? zoneMoment(show.date, s.at, tz) : null;
      s.ts = z != null ? z : day ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, s.at).getTime() : null;
    });
    return {
      date: day ? show.date : null,
      steps: steps,
      start: steps.length ? steps[0].ts : null,
      end: steps.length ? steps[steps.length - 1].ts : null
    };
  }
  function dayHold(steps) {
    for (var a = 0; a < steps.length; a++) if (steps[a] && steps[a].key === 'awake' && steps[a].label === HOME_AWAKE_WORD && steps[a].ts != null) break;
    if (a >= steps.length) return null;
    var mark = steps[a].ts + HOME_AWAKE_WAIT * 60e3;
    for (var r = a + 1; r < steps.length; r++) if (steps[r].key !== 'awake' && steps[r].ts != null && steps[r].ts >= mark) break;
    return r < steps.length ? { a: a, rel: r, end: steps[r].ts } : { a: a, rel: -1, end: mark };
  }
  var DAY_STEP_MOST = 240;
  function dayStepHold(s) {
    var n = s && typeof s.mins === 'number' && isFinite(s.mins) ? Math.round(s.mins) : 0;
    return n > 0 && n <= 1440 ? Math.max(DAY_BAR_GRACE, Math.min(n, DAY_STEP_MOST) * 60e3) : DAY_BAR_GRACE;
  }
  function dayAt(tl, now) {
    var steps = tl && Array.isArray(tl.steps) ? tl.steps : [];
    var t = now == null ? Date.now() : +now;
    var i = -1;
    for (var k = 0; k < steps.length; k++) if (steps[k].ts != null && steps[k].ts <= t) i = k;
    var lastStep = steps[steps.length - 1];
    var hold = dayHold(steps);
    var lastEnd = lastStep ? lastStep.ts + dayStepHold(lastStep) : null;
    var at = {
      index: i, before: i < 0 && steps.length > 0,
      current: i >= 0 ? steps[i] : null,
      next: steps[i + 1] || null,
      then: steps[i + 2] || null,
      over: !!lastStep && i === steps.length - 1 && t >= (hold && hold.rel < 0 ? Math.max(lastEnd, hold.end) : lastEnd)
    };
    if (!hold || t >= hold.end) return at;
    var shows = function (s) { return s.key === 'awake' || s.key === 'event' || s.ts >= hold.end; };
    if (i < hold.a) {
      if (i + 1 === hold.a) {
        var after = steps[hold.a + 1] || null;
        at.next = after && !shows(after) ? Object.assign({}, after, { label: steps[hold.a].label, sub: steps[hold.a].sub, key: steps[hold.a].key }) : after;
        at.then = steps[hold.a + 2] || null;
      } else if (i + 2 === hold.a) at.then = steps[hold.a + 1] || null;
      return at;
    }
    var j = hold.a;
    for (k = hold.a; k <= i; k++) if (shows(steps[k])) j = k;
    at.current = Object.assign({}, steps[j], { ts: steps[i].ts });
    if (at.next && !shows(at.next)) at.next = Object.assign({}, at.next, { label: steps[j].label, sub: steps[j].sub, key: steps[j].key });
    at.held = hold.a;
    return at;
  }
  function dayBarEnd(tl) {
    if (!tl || tl.end == null) return null;
    var steps = Array.isArray(tl.steps) ? tl.steps : [], last = steps[steps.length - 1];
    var end = tl.end + (last && last.ts === tl.end ? dayStepHold(last) : DAY_BAR_GRACE);
    var hold = dayHold(steps);
    return hold && hold.rel < 0 ? Math.max(end, hold.end) : end;
  }
  function dayBarState(tl, now) {
    var t = now == null ? Date.now() : +now;
    var at = dayAt(tl, t);
    if (!at.current) return null;
    if (at.over) return null;
    var sec = function (ms) { return ms == null ? 0 : Math.floor(ms / 1000); };
    var cur = at.current;
    return {
      now: cur.label,
      nowSub: cur.sub,
      mine: !!cur.mine,
      since: sec(cur.ts),
      next: at.next ? at.next.name : '',
      nextAt: at.next ? sec(at.next.ts) : 0,
      nextLabel: at.next ? at.next.label : '',
      nextSub: at.next ? at.next.sub : '',
      then: at.then ? at.then.name : '',
      thenAt: at.then ? sec(at.then.ts) : 0,
      nowKey: cur.key,
      nextKey: at.next ? at.next.key : ''
    };
  }
  var ALARM_STAGE_LEAD = 30;
  var ALARM_LASTCALL_LEAD = 15;
  var ALARM_BUS20_LEAD = 20;
  function zoneMoment(day, minutes, tz) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day == null ? '' : day));
    if (!m || !tz) return null;
    try {
      var fmt = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit',
        day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      var wall = function (ms) {
        var p = {};
        fmt.formatToParts(new Date(ms)).forEach(function (x) { if (x.type !== 'literal') p[x.type] = Number(x.value); });
        return Date.UTC(p.year, p.month - 1, p.day, p.hour === 24 ? 0 : p.hour, p.minute, p.second);
      };
      var want = Date.UTC(+m[1], +m[2] - 1, +m[3], 0, minutes);
      var t = want;
      for (var i = 0; i < 3; i++) {
        var seen = wall(t);
        if (seen === want) break;
        t += want - seen;
      }
      return t;
    } catch (e) { return null; }
  }
  function showAlarms(show, opts) {
    var o = isObj(opts) ? opts : {};
    var tl = dayTimeline(show, { ourBand: o.ourBand });
    var out = { stage: null, bus: null, lastcall: null, bus20: null };
    var day = parseDay(tl.date);
    if (!day) return out;
    var tz = typeof o.tz === 'string' ? o.tz : '';
    var when = function (mins) {
      var z = tz ? zoneMoment(tl.date, mins, tz) : null;
      return z != null ? z : new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, mins).getTime();
    };
    tl.steps.forEach(function (s) {
      if (s.key === 'set' && s.mine && !out.stage) out.stage = { at: when(s.at - ALARM_STAGE_LEAD), band: s.band };
      if (s.key === 'buscall') out.bus = { at: when(s.at) };
      if (s.key === 'buscall') out.bus20 = { at: out.bus.at - ALARM_BUS20_LEAD * 60e3 };
      if (s.key === 'lastcall' && !out.lastcall) out.lastcall = { at: when(s.at - ALARM_LASTCALL_LEAD) };
    });
    return out;
  }
  var STEP_KIND = { lobby: 'early', loadin: 'early', soundcheck: 'early', vip: 'mid', vipearly: 'mid', lastcall: 'mid',
    doors: 'mid', set: 'set', changeover: 'set', loadout: 'late', buscall: 'late' };
  function dayStepDone(tl, row, now, opts) {
    var steps = tl && Array.isArray(tl.steps) ? tl.steps : [];
    var r = isObj(row) ? row : {};
    var kind = STEP_KIND[r.key];
    var c = kind ? dayClock(r.time, kind) : null;
    var day = parseDay(tl && tl.date);
    if (!c || !day || !steps.length) return false;
    var tz = isObj(opts) && typeof opts.tz === 'string' ? opts.tz : '';
    var when = function (mins) {
      var z = tz ? zoneMoment(tl.date, mins, tz) : null;
      return z != null ? z : new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, mins).getTime();
    };
    var t = now == null ? Date.now() : +now;
    var lastAt = steps[steps.length - 1].at;
    if (t < when(ROLLOVER_HOURS * 60) || t >= Math.max(when(1440 + ROLLOVER_HOURS * 60), when(lastAt) + DAY_BAR_GRACE)) return false;
    var named = r.key === 'soundcheck' || r.key === 'vip' || r.key === 'set';
    var band = named ? String(r.band == null ? '' : r.band).trim().toLowerCase() : '';
    var own = steps.filter(function (s) {
      return s.key === r.key && s.at % 1440 === c.start && (!named || String(s.band || '').trim().toLowerCase() === band);
    })[0];
    var at = own ? own.at : (c.start < ROLLOVER_HOURS * 60 || (r.key === 'buscall' && c.start < 720) ? c.start + 1440 : c.start);
    var hasEnd = String(r.end == null ? '' : r.end).trim();
    var e = hasEnd ? dayClock(r.end, r.key === 'set' || r.key === 'changeover' ? 'late' : kind) : null;
    var end = e ? e.start : c.end;
    if (end != null) {
      if (end < ROLLOVER_HOURS * 60) end += 1440;
      if (end < at) end += 1440;
      if (end - at <= 12 * 60) return t >= when(end);
    }
    if (r.key === 'buscall') return t >= when(at);
    var next = steps.filter(function (s) { return s.at > at; })[0];
    return !!next && t >= when(next.at);
  }
  var LAST_CALL_BEFORE = [30, 60, 90];
  var LAST_CALL_MAX = 720;
  function lastCallRule(tour) {
    var r = tour && isObj(tour.lastCallRule) ? tour.lastCallRule : null;
    if (!r) return null;
    if (r.mode === 'time') {
      var t = cleanTime(r.time);
      return /^\d{1,2}:\d{2}[AP]M$/.test(t) ? { mode: 'time', time: t, before: 0 } : null;
    }
    if (r.mode === 'doors') {
      var n = Number(r.before);
      return isFinite(n) && Math.floor(n) === n && n >= 1 && n <= LAST_CALL_MAX ? { mode: 'doors', time: '', before: n } : null;
    }
    return null;
  }
  function dayFirstSet(show) {
    var first = dayTimeline(show).steps.filter(function (s) { return s.key === 'set'; })[0];
    return first ? first.at : null;
  }
  function showLastCall(show, tour) {
    var d = show && isObj(show.daySheet) ? show.daySheet : {};
    var own = dayClock(d.lastCall, 'mid');
    if (own) return { time: String(d.lastCall).trim(), at: own.start, tour: false };
    var r = lastCallRule(tour);
    if (!r) return null;
    var at;
    if (r.mode === 'time') at = dayClock(r.time, 'mid').start;
    else {
      var doors = dayClock(d.doors, 'mid');
      var from = doors ? doors.start : dayFirstSet(show);
      if (from == null) return null;
      at = ((from - r.before) % 1440 + 1440) % 1440;
    }
    return { time: vipClockTime(at), at: at, tour: true };
  }
  function withLastCall(show, tour) {
    var lc = isObj(show) ? showLastCall(show, tour) : null;
    if (!lc || !lc.tour) return show;
    return Object.assign({}, show, { daySheet: Object.assign({}, isObj(show.daySheet) ? show.daySheet : {}, { lastCall: lc.time }) });
  }
  function lastCallWords(tour) {
    var r = lastCallRule(tour);
    if (!r) return '';
    return r.mode === 'time' ? r.time + ' every show day' : r.before + ' min before doors';
  }
  function budgetFrom(tour) {
    var exp = normExpenses(tour && tour.expenses);
    var out = {};
    var total = 0;
    TYPED_CATEGORIES.forEach(function (c) {
      var projected = c.key === 'crew' ? null : exp[c.key].projected;
      out[c.key] = { projected: projected, paid: 0 };
      if (projected != null) total += projected;
    });
    var comm = normCommission(tour && tour.commission);
    var commBits = [];
    commissionLines(comm).forEach(function (line) {
      var r = comm[line.key];
      if (r.mode === 'pct' && r.value > 0) commBits.push(line.label + ' ' + r.value + '%');
      else if (r.mode === 'flat' && r.value > 0) commBits.push(line.label + ' ' + money(r.value));
    });
    return { expenses: out, commission: comm, total: total, commissionSummary: commBits.join(' · ') };
  }
  function hasBudget(tour) {
    var b = budgetFrom(tour);
    return b.total > 0 || !!b.commissionSummary;
  }
  function crewKey(name) {
    return 'crew:' + String(name == null ? '' : name).toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  var CITY_ACCENTS = 'áàâäãåāçćčďéèêëēęěíìîïīłñńňóòôöõōøřśšťúùûüūůýÿźżž';
  var CITY_PLAIN = 'aaaaaaacccdeeeeeeeiiiiilnnnooooooorsstuuuuuuyyzzz';
  function roadCityKey(city) {
    var s = String(city == null ? '' : city)
      .replace(/\s*\(.*\)\s*/g, ' ').replace(/\s*\(.*$/, '')
      .toLowerCase()
      .replace(/[^\x00-\x7f]/g, function (ch) {
        var i = CITY_ACCENTS.indexOf(ch);
        return i >= 0 ? CITY_PLAIN[i] : ch;
      })
      .replace(/[.'’]/g, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
    return s.replace(/^saint /, 'st ').replace(/^mount /, 'mt ').replace(/^fort /, 'ft ')
      .replace(/^n /, 'north ').replace(/^s /, 'south ').replace(/^e /, 'east ').replace(/^w /, 'west ')
      .replace(/^new york city$/, 'new york').replace(/^nyc$/, 'new york').replace(/^washington dc$/, 'washington');
  }
  function geoMeters(aLat, aLon, bLat, bLon) {
    var r = Math.PI / 180;
    var dLat = (bLat - aLat) * r, dLon = (bLon - aLon) * r;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 6371008.8 * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }
  function usesMiles(lang) {
    var parts = String(lang || '').trim().split(/[-_]/);
    var region = parts.slice(1).filter(function (x) { return /^[a-z]{2}$/i.test(x); })[0];
    if (!region) return !parts[0] || /^en$/i.test(parts[0]);
    return ['US', 'GB', 'LR', 'MM'].indexOf(region.toUpperCase()) >= 0;
  }
  function distanceText(m, miles) {
    m = Number(m);
    if (!isFinite(m) || m < 0) return '';
    if (miles) {
      var mi = m / 1609.344;
      return (mi < 9.95 ? Math.max(0.1, Math.round(mi * 10) / 10).toFixed(1) : String(Math.round(mi))) + ' mi';
    }
    if (m < 950) return Math.max(50, Math.round(m / 50) * 50) + ' m';
    var km = m / 1000;
    return (km < 9.95 ? (Math.round(km * 10) / 10).toFixed(1) : String(Math.round(km))) + ' km';
  }
  function walkMinutes(m) {
    m = Number(m);
    if (!isFinite(m) || m < 0) return 0;
    return Math.max(1, Math.round(m * 1.25 / (5000 / 60)));
  }
  function walkText(m) {
    var n = walkMinutes(m);
    return n && n <= 90 ? 'about ' + n + ' min walk' : '';
  }
  var OH_DAYS = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];
  var OH_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var OH_D = '(?:mo|tu|we|th|fr|sa|su)';
  var OH_DR = OH_D + '(?:\\s*-\\s*' + OH_D + ')?';
  var OH_RULE = new RegExp('^(' + OH_DR + '(?:\\s*,\\s*' + OH_DR + ')*)(?:\\s+(.+))?$', 'i');
  function ohDays(spec) {
    var out = [];
    spec.split(',').forEach(function (part) {
      var m = /^\s*(mo|tu|we|th|fr|sa|su)\s*(?:-\s*(mo|tu|we|th|fr|sa|su))?\s*$/i.exec(part);
      if (!m) return;
      var a = OH_DAYS.indexOf(m[1].toLowerCase()), b = m[2] ? OH_DAYS.indexOf(m[2].toLowerCase()) : a;
      for (var i = a, n = 0; n < 7; i = (i + 1) % 7, n++) {
        if (out.indexOf(i) < 0) out.push(i);
        if (i === b) break;
      }
    });
    return out;
  }
  function ohTimes(spec) {
    var s = String(spec).trim().toLowerCase();
    if (s === 'off' || s === 'closed') return [];
    if (s === '24/7') return [[0, 1440]];
    var out = [];
    var ok = s.split(',').every(function (part) {
      var m = /^\s*(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})\s*$/.exec(part);
      if (!m || +m[2] > 59 || +m[4] > 59) return false;
      var a = +m[1] * 60 + +m[2], b = +m[3] * 60 + +m[4];
      if (a >= 1440 || b > 2880) return false;
      out.push([a, b > 1440 ? b - 1440 : b]);
      return true;
    });
    return ok ? out : null;
  }
  function openingHours(text) {
    var s = String(text == null ? '' : text).trim();
    if (!s || s.length > 255) return null;
    s = s.replace(/(\d)\s*,\s*(?=(?:mo|tu|we|th|fr|sa|su|ph|sh)\b)/gi, '$1;');
    var week = [[], [], [], [], [], [], []];
    var rules = s.split(';');
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i].trim();
      if (!r || /^(ph|sh)\b/i.test(r)) continue;
      var m = OH_RULE.exec(r);
      var days = m ? ohDays(m[1]) : [0, 1, 2, 3, 4, 5, 6];
      var times = m ? (m[2] == null ? [[0, 1440]] : ohTimes(m[2])) : ohTimes(r);
      if (!times || !days.length) return null;
      days.forEach(function (d) { week[d] = times.slice(); });
    }
    return week;
  }
  function hoursOpenAt(week, day, min) {
    return week[day].some(function (iv) { return iv[1] > iv[0] ? min >= iv[0] && min < iv[1] : min >= iv[0]; }) ||
      week[(day + 6) % 7].some(function (iv) { return iv[1] <= iv[0] && min < iv[1]; });
  }
  function clockWords(min) {
    min = ((min % 1440) + 1440) % 1440;
    if (min === 0) return 'midnight';
    if (min === 720) return 'noon';
    var hr = Math.floor(min / 60), mn = min % 60;
    return (hr % 12 || 12) + (mn ? ':' + pad(mn) : '') + (hr < 12 ? ' AM' : ' PM');
  }
  function hoursSpan(list) {
    if (!list.length) return 'Closed';
    if (list.length === 1 && list[0][0] === 0 && (list[0][1] === 1440 || list[0][1] === 0)) return 'Open all day';
    return list.map(function (iv) { return clockWords(iv[0]) + ' to ' + clockWords(iv[1]); }).join(', ');
  }
  function hoursNow(text, now) {
    var week = openingHours(text);
    if (!week) return null;
    var d = now instanceof Date ? now : new Date();
    var day = (d.getDay() + 6) % 7, min = d.getHours() * 60 + d.getMinutes();
    return { open: hoursOpenAt(week, day, min), today: hoursSpan(week[day]) };
  }
  function hoursNext(text, now) {
    var week = openingHours(text);
    if (!week) return null;
    var d = now instanceof Date ? now : new Date();
    var day = (d.getDay() + 6) % 7, W = 10080;
    var t = W + day * 1440 + d.getHours() * 60 + d.getMinutes();
    var spans = [];
    for (var k = 0; k < 3; k++) {
      week.forEach(function (list, i) {
        list.forEach(function (iv) {
          var s = k * W + i * 1440 + iv[0];
          spans.push([s, iv[1] > iv[0] ? k * W + i * 1440 + iv[1] : k * W + (i + 1) * 1440 + iv[1]]);
        });
      });
    }
    spans.sort(function (a, b) { return a[0] - b[0]; });
    var joined = [];
    spans.forEach(function (s) {
      var last = joined[joined.length - 1];
      if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]); else joined.push(s.slice());
    });
    var at = function (m) { return OH_NAMES[Math.floor(m / 1440) % 7] + ' ' + clockWords(m); };
    var run = joined.filter(function (s) { return s[0] <= t && t < s[1]; })[0];
    if (run) {
      var allDay = week[day].length === 1 && week[day][0][0] === 0 && (week[day][0][1] === 1440 || week[day][0][1] === 0);
      if (run[1] - run[0] >= W || allDay) return { open: true, next: '24 hours' };
      return { open: true, next: run[1] - t <= 1440 ? 'Closes ' + clockWords(run[1]) : 'Closes ' + at(run[1]) };
    }
    var nx = joined.filter(function (s) { return s[0] > t; })[0];
    if (!nx) return { open: false, next: '' };
    return { open: false, next: Math.floor(nx[0] / 1440) === Math.floor(t / 1440) ? 'Opens ' + clockWords(nx[0]) : 'Opens ' + at(nx[0]) };
  }
  function hoursWeek(text) {
    var week = openingHours(text);
    if (!week) return [];
    var out = [], same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
    for (var i = 0; i < 7;) {
      var j = i;
      while (j + 1 < 7 && same(week[j + 1], week[i])) j++;
      out.push({ days: i === 0 && j === 6 ? 'Every day' : j === i ? OH_NAMES[i]
        : j === i + 1 ? OH_NAMES[i] + ' and ' + OH_NAMES[j] : OH_NAMES[i] + ' to ' + OH_NAMES[j],
        hours: hoursSpan(week[i]) });
      i = j + 1;
    }
    return out;
  }
  var GUEST_PASSES = ['GA', 'VIP', 'All Access', 'Photo Pass'];
  function parseGuestList(text) {
    var out = [];
    String(text == null ? '' : text).split(/\r?\n|;/).forEach(function (raw) {
      var line = String(raw).replace(/^[\s\u2022*\u2013\u2014-]+/, '')
        .replace(/^\d{1,3}[.)]\s+/, '').trim();
      if (!line) return;
      var email = (line.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/) || [''])[0];
      if (email) line = line.replace(email, ' ');
      var phone = (line.match(/\+?\d[\d\s().-]{6,}\d/) || [''])[0];
      if (phone) line = line.replace(phone, ' ');
      var qty = 1;
      var plus = line.match(/\+\s*(\d{1,2})\b/);
      var times = line.match(/\bx\s*(\d{1,2})\b/i);
      if (plus) { qty = Math.min(20, 1 + num(plus[1])); line = line.replace(plus[0], ' '); }
      else if (times) { qty = Math.max(1, Math.min(20, num(times[1]))); line = line.replace(times[0], ' '); }
      var affiliation = '';
      var par = line.match(/\(([^)]*)\)/);
      if (par) { affiliation = par[1].trim(); line = line.replace(par[0], ' '); }
      var parts = line.split(/,| \u2013 | \u2014 | - /);
      var name = String(parts[0] || '').replace(/\s+/g, ' ').trim()
        .replace(/[\u2013\u2014-]+$/, '').trim();
      if (!affiliation) affiliation = parts.slice(1).join(', ').replace(/\s+/g, ' ').trim();
      var words = name ? name.split(' ') : [];
      var row = {
        firstName: words[0] || '', lastName: words.slice(1).join(' '),
        affiliation: affiliation.slice(0, 80), email: email, phone: phone.trim(), qty: qty
      };
      if (row.firstName || row.email) out.push(row);
    });
    return out.slice(0, 100);
  }
  function guestSummary(list) {
    var names = 0, tickets = 0;
    (list || []).forEach(function (g) {
      if (!isObj(g)) return;
      names += 1;
      tickets += Math.max(1, Math.min(20, num(g.qty) || 1));
    });
    return { names: names, tickets: tickets };
  }
  function guestListText(show, list) {
    var head = [];
    if (show) {
      var city = String(show.city || '').trim();
      var venue = String(show.venue || '').trim();
      var top = 'Guest list \u2014 ' + ([city, venue].filter(Boolean).join(', ') || 'show');
      if (parseDay(show.date)) {
        top += ' \u00b7 ' + new Intl.DateTimeFormat('en-US',
          { weekday: 'short', month: 'short', day: 'numeric' }).format(parseDay(show.date));
      }
      head.push(top);
    }
    var rows = (list || []).filter(isObj).slice().sort(function (a, b) {
      return String(a.lastName || '').localeCompare(String(b.lastName || '')) ||
        String(a.firstName || '').localeCompare(String(b.firstName || ''));
    }).map(function (g) {
      var name = [String(g.firstName || '').trim(), String(g.lastName || '').trim()]
        .filter(Boolean).join(' ') || 'Guest';
      var qty = Math.max(1, Math.min(20, num(g.qty) || 1));
      var line = name + (qty > 1 ? ' +' + (qty - 1) : '');
      if (g.passType) line += ' - ' + g.passType;
      if (String(g.affiliation || '').trim()) line += ' (' + String(g.affiliation).trim() + ')';
      return line;
    });
    var sum = guestSummary(list);
    if (rows.length) rows.push(sum.names + (sum.names === 1 ? ' name' : ' names') + ' \u00b7 ' + sum.tickets + (sum.tickets === 1 ? ' ticket' : ' tickets'));
    return head.concat(rows).join('\n');
  }
  function cleanStr(v, cap) { return String(v == null ? '' : v).trim().slice(0, cap || 90); }
  function cleanPairList(v) {
    if (!Array.isArray(v)) return [];
    return v.slice(0, 12).map(function (r) {
      return isObj(r) ? { band: cleanStr(r.band, 60), time: cleanStr(r.time, 20) } : null;
    }).filter(function (r) { return r && (r.band || r.time); });
  }
  function cleanRowList(v) {
    if (!Array.isArray(v)) return [];
    return v.slice(0, 12).map(function (r) {
      return isObj(r) ? { band: cleanStr(r.band, 60), time: cleanStr(r.time, 20), end: cleanStr(r.end, 20) } : null;
    }).filter(function (r) { return r && (r.band || r.time || r.end); });
  }
  function cleanYesNo(v) {
    var t = String(v == null ? '' : v).toLowerCase();
    return t === 'yes' ? 'yes' : t === 'no' ? 'no' : '';
  }
  function normalizeTourImport(out) {
    var src = isObj(out) ? out : {};
    var raw = Array.isArray(src.days) ? src.days : (Array.isArray(out) ? out : []);
    var days = [];
    raw.slice(0, 90).forEach(function (r) {
      if (!isObj(r)) return;
      var date = cleanStr(r.date, 10);
      if (!parseDay(date)) return;
      var vipRows = cleanRowList(r.vipTimes);
      var sheet = {
        loadIn: cleanStr(r.loadIn, 40), vip: vipRows.length ? '' : cleanStr(r.vip, 90), vipTimes: vipRows,
        vipEarly: cleanStr(r.vipEarly, 40), doors: cleanStr(r.doors, 40),
        loadOut: cleanStr(r.loadOut, 40), lobbyCall: cleanStr(r.lobbyCall, 40), busCall: cleanStr(r.busCall, 40),
        wifi: cleanStr(r.wifi, 90), wifiPass: cleanStr(r.wifiPass, 90), parking: cleanStr(r.parking, 160),
        driveNext: cleanStr(r.driveNext, 60), notes: cleanStr(r.notes, 200),
        soundchecks: cleanPairList(r.soundchecks), setTimes: cleanPairList(r.setTimes)
      };
      DS_AMENITIES.forEach(function (a) { sheet[a[0]] = cleanYesNo(r[a[0]]); });
      var any = daySheetLines({ daySheet: sheet }).length > 0;
      if (!any) return;
      days.push({ date: date, city: cleanStr(r.city, 80), venue: cleanStr(r.venue, 80), sheet: sheet });
    });
    return { days: days, found: days.length };
  }
  function mergeDaySheet(existing, incoming) {
    var out = {};
    var ex = isObj(existing) ? existing : {};
    ['loadIn', 'vipEarly', 'doors', 'loadOut', 'lobbyCall', 'busCall', 'wifi', 'wifiPass', 'parking', 'driveNext', 'notes']
      .forEach(function (k) { out[k] = incoming[k] || cleanStr(ex[k], 200); });
    var vipIn = cleanRowList(incoming.vipTimes);
    if (vipIn.length) { out.vipTimes = vipIn; out.vip = vipMirror(vipIn); }
    else if (cleanStr(incoming.vip, 200)) out.vip = cleanStr(incoming.vip, 200);
    out.soundchecks = incoming.soundchecks.length ? incoming.soundchecks : cleanPairList(ex.soundchecks);
    out.setTimes = incoming.setTimes.length ? incoming.setTimes : cleanPairList(ex.setTimes);
    DS_AMENITIES.forEach(function (a) { out[a[0]] = incoming[a[0]] || cleanYesNo(ex[a[0]]); });
    return out;
  }
  function offDayLines(off) {
    var d = isObj(off) ? off : {};
    var lines = [];
    var put = function (label, v) {
      v = String(v == null ? '' : v).trim();
      if (v) lines.push(label + ': ' + v);
    };
    put('Hotel', d.hotel);
    put('Hotel address', d.hotelAddress);
    put('Flight', d.flight);
    put('Activities', d.activities);
    put('Bus call', cleanTime(d.busCall));
    return lines;
  }
  function offDayText(date, off) {
    var head = 'OFF DAY';
    var city = String(off && off.city || '').trim();
    if (city) head += ' \u2014 ' + city;
    if (parseDay(date)) {
      head += ' \u00b7 ' + new Intl.DateTimeFormat('en-US',
        { weekday: 'short', month: 'short', day: 'numeric' }).format(parseDay(date));
    }
    return [head].concat(offDayLines(off)).join('\n');
  }
  var OFF_FILL_ACTS = 1000;
  function offDayFromPhoto(cur, out, ampm) {
    var c = isObj(cur) ? cur : {}, o = isObj(out) ? out : {};
    var one = function (v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); };
    var whole = function (v) { return one(v, OFF_FILL_ACTS + 1); };
    var lines = function (v) {
      return (Array.isArray(v) ? v : String(v == null ? '' : v).split(/\r?\n/))
        .map(whole).filter(Boolean);
    };
    var fill = {};
    ['city', 'hotel', 'hotelAddress', 'busCall', 'flight', 'activities'].forEach(function (k) {
      fill[k] = String(c[k] == null ? '' : c[k]);
    });
    var rows = [];
    [['city', 'City'], ['hotel', 'Hotel'], ['hotelAddress', 'Hotel address']].forEach(function (b) {
      var v = whole(o[b[0]]);
      if (!v) return;
      fill[b[0]] = v.slice(0, 120).trim();
      if (v.length > 120) rows.push({ label: b[1], value: v });
    });
    var bus = whole(o.busCall), busWords = null;
    if (bus) {
      var busBox = joinTime(bus, ampm || '');
      if (!/^\d{1,2}:\d{2}(?:AM|PM)?$/.test(busBox)) {
        var busTimes = dsTokens(bus).filter(function (t) { return /^T\d/.test(t); });
        var bt = busTimes.length === 1 ? /^T(\d{1,2}:\d{2})([ap]?)$/.exec(busTimes[0]) : null;
        busBox = bt ? joinTime(bt[1] + (bt[2] ? bt[2] + 'm' : ''), ampm || '') : bus.slice(0, 40).trim();
        busWords = { label: /^bus\s*call\b/i.test(bus) ? '' : 'Bus call', value: bus };
      }
      fill.busCall = busBox;
    }
    var fit = function (list, n, base) {
      var text = base || '', past = [];
      list.forEach(function (l) {
        var next = text.trim() ? text.replace(/\s+$/, '') + '\n' + l : l;
        if (next.length <= n) text = next; else past.push(l);
      });
      return { text: text, past: past };
    };
    var cut = 0;
    var flights = lines(o.flight), flightPast = [];
    if (flights.length) { var fl = fit(flights, 500, ''); fill.flight = fl.text; flightPast = fl.past; }
    var acts = lines(o.activities);
    if (acts.length) { var ac = fit(acts, OFF_FILL_ACTS, ''); fill.activities = ac.text; cut += ac.past.length; }
    var lobby = whole(o.lobbyCall);
    if (lobby) rows.push({ label: 'Lobby call', value: cleanTime(lobby) });
    if (busWords) rows.push(busWords);
    lines(o.travel).concat(flightPast).forEach(function (l) { rows.push({ label: '', value: l }); });
    (Array.isArray(o.extras) ? o.extras : []).forEach(function (r) {
      if (!isObj(r)) return;
      var label = whole(r.label).replace(/[\s:]+$/, ''), value = whole(r.value);
      if (label || value) rows.push({ label: label, value: value });
    });
    lines(o.notes).forEach(function (l) { rows.push({ label: '', value: l }); });
    var said = function (r) { return r.label && r.value ? r.label + ': ' + r.value : (r.label || r.value); };
    var key = function (s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); };
    var toks = function (label, value) {
      var lab = dsTokens(label), val = dsTokens(value);
      return { lab: lab, val: val, all: lab.concat(val) };
    };
    var had = String(fill.activities).split(/\r?\n/).filter(function (l) { return l.trim(); });
    var src = [toks('city', fill.city), toks('hotel', [fill.hotel, fill.hotelAddress, fill.city].join(' ')),
      toks('hotel address', fill.hotelAddress), toks('bus call', fill.busCall), toks('flight', fill.flight)]
      .concat(had.map(function (l) { return toks('', l); }))
      .filter(function (s) { return s.val.length; });
    var ex = rows.map(function (r) { return toks(r.label, r.value); });
    var seen = {};
    had.concat(String(fill.flight).split(/\r?\n/), [fill.city, fill.hotel, fill.hotelAddress])
      .forEach(function (l) { if (String(l).trim()) seen[key(l)] = true; });
    var keep = rows.filter(function (r, i) {
      var e = ex[i], k = key(said(r));
      if (seen[k]) return false;
      if (e.all.length && src.some(function (s) { return dsRepeatOf(e, s); })) return false;
      if (e.all.length && ex.some(function (x, j) { return j !== i && x.all.length && dsRepeatOf(e, x) && (j < i || !dsRepeatOf(x, e)); })) return false;
      seen[k] = true;
      return true;
    }).map(said);
    if (keep.length) { var add = fit(keep, OFF_FILL_ACTS, fill.activities); fill.activities = add.text; cut += add.past.length; }
    var got = Object.keys(fill).filter(function (k) { return fill[k] && String(c[k] == null ? '' : c[k]) !== fill[k]; }).length;
    return { fill: fill, got: got, cut: cut };
  }
  function pickBandNumber(out) {
    var o = isObj(out) ? JSON.parse(JSON.stringify(out)) : {};
    var n = function (v) { var m = String(v == null ? '' : v).replace(/[^0-9.\-]/g, ''); return m && m !== '-' ? Number(m) : NaN; };
    var tt = isObj(o.totals) ? o.totals : {};
    var due = n(tt.dueArtist), adj = n(tt.adjusted), venue = n(tt.dueVenue);
    o.income = isObj(o.income) ? o.income : {};
    var had = n(o.income.merch);
    if (due > 0) o.income.merch = round(due * 100) / 100;
    else if (adj > 0 && (venue === 0 || !(had > 0))) o.income.merch = round(adj * 100) / 100;
    var cash = n(o.cash);
    if (cash < 0) {
      o.cash = 0;
      o.notes = (Array.isArray(o.notes) ? o.notes : []).concat([{ label: 'Cash from show',
        value: '\u2212$' + (round(-cash * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' (cash paid out)' }]);
    }
    return o;
  }
  function normalizeSettlement(out) {
    var src = isObj(out) ? out : {};
    var incSrc = isObj(src.income) ? src.income : src;
    var income = {};
    var found = 0;
    INCOME_FIELDS.forEach(function (f) {
      var v = incSrc[f.key];
      if (v == null || v === '') return;
      var n = num(v);
      if (n > 0) { income[f.key] = round(n * 100) / 100; found += 1; }
    });
    var miscLabel = String(incSrc.miscLabel == null ? '' : incSrc.miscLabel).trim().slice(0, 60);
    var notes = [];
    var rawNotes = Array.isArray(src.notes) ? src.notes : [];
    rawNotes.slice(0, 12).forEach(function (n) {
      if (!isObj(n)) return;
      var label = String(n.label == null ? '' : n.label).trim().slice(0, 40);
      var value = String(n.value == null ? '' : n.value).trim().slice(0, 120);
      if (label && value) notes.push({ label: label, value: value });
    });
    var cashRaw = src.cash != null ? src.cash : incSrc.cash;
    var cash = cashRaw == null || cashRaw === '' ? null : round(num(cashRaw) * 100) / 100;
    if (cash != null && !(cash >= 0)) cash = null;
    var cards = isObj(src.cards) ? src.cards : {};
    var receipts = cards.receipts == null || cards.receipts === '' ? null : round(num(cards.receipts) * 100) / 100;
    var fee = cards.fee == null || cards.fee === '' ? null : round(Math.abs(num(cards.fee)) * 100) / 100;
    var cardsBy = /venue/i.test(String(src.cardsBy || '')) ? 'venue' : (/artist/i.test(String(src.cardsBy || '')) ? 'artist' : null);
    var cardDeposit = receipts != null && receipts >= 0 && cardsBy !== 'venue'
      ? round((receipts - (fee || 0)) * 100) / 100 : null;
    var type = String(src.reportType || '').toLowerCase();
    var reportType = /progress|tour/.test(type) ? 'tour_progress' : (/settle/.test(type) ? 'settlement' : (type ? 'other' : null));
    return { income: income, miscLabel: miscLabel, notes: notes, found: found, cash: cash,
      cardReceipts: receipts, cardFee: fee, cardDeposit: cardDeposit, cardsBy: cardsBy, reportType: reportType };
  }
  function csvCell(v) {
    var t = String(v == null ? '' : v);
    return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }
  function toCSV(rows) {
    return rows.map(function (r) { return r.map(csvCell).join(','); }).join('\n') + '\n';
  }
  function settlementNoteText(show) {
    return (Array.isArray(show.settlementNotes) ? show.settlementNotes : [])
      .map(function (n) { return n.label + ': ' + n.value; }).join('; ');
  }
  function showCounted(s) {
    var inc = isObj(s && s.income) ? s.income : {};
    var by = {};
    INCOME_FIELDS.forEach(function (f) {
      var v = f.key === 'guarantee'
        ? (guaranteeIn(s) ? Math.max(0, num(inc.guarantee) - guaranteeOwed(s) - guaranteeLost(s) - guaranteeKept(s)) : 0)
        : f.key === 'buyouts' ? buyoutIncome(s) : f.key === 'merch' ? incomeOf(s, 'merch') : num(inc[f.key]);
      by[f.key] = round(v * 100) / 100;
    });
    var total = round(INCOME_FIELDS.reduce(function (t, f) { return t + by[f.key]; }, 0) * 100) / 100;
    var has = num(inc.guarantee) > 0, gTotal = guaranteeTotal(s), gNet = guaranteeNet(s), owed = guaranteeOwed(s);
    var tips = merchTips(s);
    return {
      by: by, total: total,
      guarantee: {
        total: gTotal, offTop: has ? Math.max(0, round((gTotal - gNet) * 100) / 100) : 0, net: gNet, counted: by.guarantee,
        waiting: has && !guaranteeIn(s) ? gNet : 0, owed: owed,
        received: !has ? '' : s.guaranteePaidBy === 'agency' ? 'agency deposit' : !guaranteeIn(s) ? 'not yet' : owed > 0 ? 'part' : 'yes'
      },
      buyoutsAll: round(num(inc.buyouts) * 100) / 100,
      tips: tips.amount > 0 ? tips : null
    };
  }
  function crewPaidBy(tour) {
    var by = {}, loose = 0;
    var add = function (x) {
      var sh = crewShares(tour, x);
      sh.shares.forEach(function (p) { by[p.crewId] = round(((by[p.crewId] || 0) + p.amount) * 100) / 100; });
      if (x.category === 'crew') loose += sh.loose;
    };
    rows(tour && tour.charges).forEach(function (ch) { if (!ch.accounted && isPeopleCat(tour, ch.category)) add(ch); });
    rows(tour && tour.cashLog).forEach(function (x) { if (isPeopleCat(tour, x.category)) add(x); });
    return { by: by, loose: round(loose * 100) / 100 };
  }
  function payPlanWords(tour, p) {
    var per = { week: 'a week', day: 'a day', month: 'a month' }[p && p.per];
    if (!per || p.payTyped || !(num(p.rate) > 0)) return 'Typed total';
    var r = personRun(tour, p), own = parseDay(p.from) || parseDay(p.to);
    return money(num(p.rate)) + ' ' + per + (r && own ? ', ' + r.from + ' to ' + r.to : '') + ' (part weeks by the day)';
  }
  function closeoutCSVs(tour) {
    var out = {};
    closeoutSheets(tour).forEach(function (s) { out[s.file] = toCSV(s.rows); });
    return out;
  }
  function closeoutSheets(tour, budsRead) {
    var c = calc(tour);
    var shows = c.allShows;
    var r2 = function (n) { return round(num(n) * 100) / 100; };
    var blank = function (v) { return v ? r2(v) : ''; };
    var head = ['Date', 'City', 'Venue', 'Sold out'];
    INCOME_FIELDS.forEach(function (f) {
      if (f.key === 'guarantee') head.push('Guarantee total', 'Taken off the top', 'Guarantee', 'Guarantee received');
      else if (f.key === 'merch') head.push('Merch', 'Merch tips');
      else if (f.key === 'buyouts') head.push('Buyouts (Members’ part)', 'Buyouts collected');
      else head.push(f.label);
    });
    head.push('Show total', 'Notes');
    var showRows = [head];
    shows.forEach(function (s) {
      var k = showCounted(s), g = k.guarantee, row = [s.date || '', s.city || '', s.venue || '', s.soldOut ? 'yes' : ''];
      INCOME_FIELDS.forEach(function (f) {
        if (f.key === 'guarantee') row.push(blank(g.total), blank(g.offTop), blank(g.counted), g.received);
        else if (f.key === 'merch') row.push(blank(k.by.merch), k.tips ? r2(k.tips.amount) : '');
        else if (f.key === 'buyouts') row.push(blank(k.by.buyouts), blank(k.buyoutsAll));
        else row.push(blank(k.by[f.key]));
      });
      var notes = [];
      if (g.waiting > 0) notes.push('guarantee not received yet: ' + money(g.waiting) + ' counts when it lands');
      if (g.owed > 0) notes.push('still owed by the promoter: ' + money(g.owed));
      if (k.tips) notes.push('tips ' + (k.tips.how === 'deposited' ? 'deposited with the merch' : k.tips.paid ? 'in cash, handed over' : 'in cash, still to hand over'));
      var sett = settlementNoteText(s);
      if (sett) notes.push(sett);
      row.push(blank(k.total), notes.join('; '));
      showRows.push(row);
    });
    c.otherRows.forEach(function (x) {
      var pt = pnlTypedOf(tour, x);
      var row = pt ? [x.date || '', pt.city || 'Typed by hand', pt.venue ? pt.venue + ' \u00b7 ' + pt.what : pt.what, '']
        : [x.date || '', 'Other income', otherEntryLabel(x), ''];
      while (row.length < head.length - 2) row.push('');
      row.push(num(x.amount), x.unsorted ? 'a guarantee not placed on a show yet' : '');
      showRows.push(row);
    });
    var expRows = [['Category', 'Projected', 'Actual paid', 'Variance', 'Counted', 'Note']];
    c.lines.forEach(function (l) {
      if (!pnlLineShown(tour, l)) return;
      var note = [];
      if (l.done) note.push('Done paying: counts what was paid');
      if (num(l.loose) > 0.004) note.push(money(l.loose) + ' with no name on it');
      if (l.key === 'commission' && num(l.offTop) > 0) note.push(money(l.offTop) + ' taken out of guarantees before deposit');
      if (l.key === 'commission' && num(l.owesBack) > 0) note.push('the booking agent owes ' + money(l.owesBack) + ' back');
      if (l.key === 'reimbursements' && num(l.left) > 0.004) note.push(money(l.left) + ' still to pay back');
      if (l.key === 'merchTips') note.push('owed to the merch person');
      if (num(l.owed) > 0.004) note.push(money(l.owed) + ' not paid yet');
      expRows.push([l.label,
        l.projected == null ? '' : r2(l.projected),
        r2(l.paid),
        l.projected == null || l.key === 'reimbursements' ? '' : r2(l.paid - l.projected),
        r2(l.effective), note.join('; ')]);
    });
    otherDebts(tour).forEach(function (d) {
      expRows.push(['Owed: ' + (d.label || 'Debt'), '', num(d.amount), '', num(d.amount), '']);
    });
    expRows.push(['Day by day', '', r2(c.dayByDay), '', r2(c.dayByDay), '']);
    expRows.push(['TOTAL OUT', '', '', '', r2(c.out), '']);
    expRows.push(['TOTAL INCOME', '', '', '', r2(c.income), '']);
    expRows.push(['NET', '', '', '', r2(r2(c.income) - r2(c.out)), '']);
    var catLabel = bookCatLabels(tour);
    var nameOf = function (id) { var p = tour && isObj(tour.crew) && isObj(tour.crew[id]) ? tour.crew[id] : null; return p ? String(p.name || 'No name') : 'someone no longer listed'; };
    var chargeRows = [['Date', 'Merchant', 'Amount', 'Category', 'For', 'Counted']];
    var inOrder = isPnlBook(tour) ? byDateUndatedLast : byDate;
    rows(tour && tour.charges).sort(inOrder).forEach(function (ch) {
      var lines = chargeLineParts(tour, ch).map(function (q) { return q.line; }), ln = chargeLine(tour, ch);
      var lineName = function (l) { return l === 'members' ? 'Members' : catLabel[l] || l; };
      var label = isPeopleCat(tour, ch.category) && lines.length > 1
        ? (lines.every(function (l) { return l === 'members' || l === 'crew'; }) ? 'Members & Crew' : lines.map(lineName).join(' & '))
        : ln === 'members' ? 'Members' : catLabel[ln] || catLabel[ch.category] || ch.category || '';
      var sp = ch.category === 'crew' ? crewSplitOf(ch) : null;
      var who = sp ? Object.keys(sp).map(function (k) { return nameOf(k) + ' ' + r2(sp[k]); }).join('; ')
        : ch.category === 'crew' && ch.crewId ? nameOf(ch.crewId) : '';
      chargeRows.push([ch.date || '', ch.merchant || '', num(ch.amount), label, who, ch.accounted ? 'no (already accounted for)' : 'yes']);
    });
    var dayRows = [['Date', 'Label', 'Amount', 'Source', 'Meals flag']];
    rows(tour && tour.extras).sort(byDate).forEach(function (x) {
      dayRows.push([x.date || '', x.label || '', num(x.amount), 'Logged',
        /food|meal|catering/i.test(String(x.label)) ? 'MEAL (50% rule)' : '']);
    });
    rows(tour && tour.charges).sort(inOrder).forEach(function (ch) {
      if (ch.category !== DAY_BY_DAY) return;
      dayRows.push([ch.date || '', ch.merchant || '', num(ch.amount), 'Card', '']);
    });
    var comm = normCommission(tour && tour.commission);
    var commRows = [['Line', 'Deal', 'Base', 'Amount']];
    var commFoot = footTo(commissionLines(comm).map(function (line) {
      return commissionLine(line, comm[line.key], c.commissionShowIncome, c.guarantees, c.commissionBy);
    }), c.commissionProjected, 0.01);
    commissionLines(comm).forEach(function (line, li) {
      var r = comm[line.key];
      commRows.push([line.label,
        r.mode === 'pct' ? r.value + '%' : 'Flat ' + money(r.value),
        r.mode === 'pct' ? (function () {
          var lbl = commissionBaseLabel(r);
          return lbl.charAt(0).toUpperCase() + lbl.slice(1) + ' ' +
            money(commissionBase(r, c.commissionBy) || 0);
        })() : '',
        commFoot[li]]);
    });
    commRows.push(['Earned so far, all lines', '', 'Guarantees in full, ' + money(c.guarantees), r2(c.commissionProjected)]);
    if (num(c.commissionKept) > 0) commRows.push(['Taken out of guarantees before deposit (already paid)', '', '', r2(c.commissionKept)]);
    if (num(c.agencyAdvance) > 0) {
      commRows.push(['Held by the booking agent (advance)', '',
        c.agencyShows.map(function (x) { return String(x.city).split(',')[0] + ' ' + x.date; }).join('; '), r2(c.agencyAdvance)]);
    }
    var aw = c.agentWhole;
    if (aw && num(comm.agent && comm.agent.value) > 0) {
      commRows.push(['Booking agent’s share of the whole tour', comm.agent.mode === 'pct' ? comm.agent.value + '%' : 'Flat',
        (aw.complete ? 'Every night' : 'The nights with a guarantee typed') + ', guarantees in full', r2(aw.whole)]);
      commRows.push(['Booking agent holds', '', 'Advance and what they took off the top', r2(aw.has)]);
      if (aw.owesBack > 0) commRows.push(['The booking agent owes back', '', '', r2(aw.owesBack)]);
    }
    commRows.push(['TOTAL', '', 'Counted on the books (the Commission line)', r2(c.commission)]);
    var pp = payPeople(tour);
    var payRows = [['Name', 'Group', 'Title', 'Pay plan', 'Projected', 'Paid', 'Left to pay']];
    pp.people.forEach(function (p) {
      payRows.push([p.name, p.group, p.title, p.plan, p.projected || '', p.paid, p.left == null ? '' : p.left]);
    });
    if (pp.loose != null) payRows.push(['Pay with no name on it', 'Crew', '', '', '', pp.loose, '']);
    pp.listLoose.forEach(function (x) { payRows.push(['Pay with no name on it', x.label, '', '', '', x.amount, '']); });
    c.lines.filter(function (l) { return l.key === 'members' || l.key === 'crew' || l.people === true; }).forEach(function (l) {
      payRows.push(['TOTAL ' + l.label.toUpperCase(), '', '', l.done ? 'Done paying: counts what was paid' : 'Counts ' + money(l.effective),
        l.projected == null ? '' : r2(l.projected), r2(l.paid), l.projected == null ? '' : Math.max(0, r2(l.left))]);
    });
    var askRows = [['Date', 'Who', 'What', 'Amount', 'Paid back', 'How', 'Paid back on']];
    reimbursementRows(tour).slice().sort(byDate).forEach(function (r) {
      askRows.push([r.date || '', r.name || '', r.what || '', r2(r.amount), r.status === 'paid' ? 'yes' : 'not yet',
        r.status === 'paid' ? (r.how || '') : '', r.status === 'paid' && r.paidAt ? String(r.paidAt).slice(0, 10) : '']);
    });
    var out = [
      { name: 'Shows', file: 'shows.csv', rows: showRows },
      { name: 'Budget vs actual', file: 'expenses-budget-vs-actual.csv', rows: expRows },
      { name: 'Members and Crew pay', file: 'pay-members-and-crew.csv', rows: payRows },
      { name: 'Reimbursements', file: 'reimbursements.csv', rows: askRows },
      { name: 'Card charges', file: 'card-charges.csv', rows: chargeRows },
      { name: 'Day by day', file: 'day-by-day.csv', rows: dayRows },
      { name: 'Commissions', file: 'commissions.csv', rows: commRows }
    ];
    var owedList = pnlOwedRows(tour);
    if (owedList.length) {
      var owedRows = [['Category', 'What', 'Amount']];
      owedList.slice().sort(function (a, b) { return a.at - b.at || a.id.localeCompare(b.id); }).forEach(function (x) {
        var ln = chargeLine(tour, x);
        owedRows.push([ln === 'members' ? 'Members' : catLabel[ln] || catLabel[x.category] || x.category, x.what || '', x.amount]);
      });
      owedRows.push(['TOTAL NOT PAID YET', '', r2(c.owed)]);
      out.push({ name: 'Not paid yet', file: 'not-paid-yet.csv', rows: owedRows });
    }
    var buds = budsRead !== undefined ? budsRead : pnlBudSummary(tour, c);
    if (buds) out.push({ name: 'Budgets', file: 'budgets.csv', rows: buds.rows, bold: buds.bold });
    return out;
  }
  var SUM_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function cents(n) { return Math.round(num(n) * 100) / 100; }
  function sumDay(d, noYear) {
    if (!parseDay(d)) return '';
    var s = SUM_MON[Number(d.slice(5, 7)) - 1] + ' ' + Number(d.slice(8, 10));
    return noYear ? s : s + ', ' + d.slice(0, 4);
  }
  function sumSpan(a, b) {
    if (!parseDay(a)) return '';
    if (!parseDay(b) || b === a) return sumDay(a);
    return sumDay(a, a.slice(0, 4) === b.slice(0, 4)) + ' – ' + sumDay(b);
  }
  function sumPlural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function sumLine(label, amount, hint) { return { label: String(label || ''), amount: cents(amount), hint: hint || '' }; }
  function sumGroup(list, nameOf) {
    var out = [], at = {};
    (list || []).forEach(function (x) {
      var k = nameOf(x), a = num(x && x.amount);
      if (!(k in at)) { at[k] = out.length; out.push({ label: k, amount: 0, n: 0 }); }
      out[at[k]].amount += a; out[at[k]].n += 1;
    });
    out.forEach(function (g) { g.amount = cents(g.amount); });
    return out;
  }
  function sumTotal(lines) { return cents((lines || []).reduce(function (n, l) { return n + num(l.amount); }, 0)); }
  function footTo(values, total, unit) {
    var k = Math.max(1, Math.round((num(unit) > 0 ? num(unit) : 0.01) * 100));
    var list = (values || []).map(num);
    var units = list.map(function (v) { return Math.round(v * 100 * 1e4) / 1e4 / k; });
    var sum = list.reduce(function (n, v) { return n + v; }, 0);
    var want = Math.round(Math.round((total == null ? sum : num(total)) * 100) / k);
    var floors = units.map(function (x) { return Math.floor(x + 1e-9); });
    var short = want - floors.reduce(function (n, v) { return n + v; }, 0);
    var back = function (x) { return x * k / 100; };
    if (short < 0 || short > list.length) return units.map(function (x) { return back(Math.round(x)); });
    var order = units.map(function (x, i) { return i; }).sort(function (a, b) { return (units[b] - floors[b]) - (units[a] - floors[a]) || a - b; });
    var out = floors.slice();
    for (var i = 0; i < short; i++) out[order[i]] += 1;
    return out.map(back);
  }
  function exFitClass(cells, totals) {
    var most = function (list) { return (list || []).reduce(function (n, s) { return Math.max(n, String(s == null ? '' : s).trim().length); }, 0); };
    var step = function (n, fits) { return n <= fits ? '' : String(Math.min(14, n)); };
    var c = step(most(cells), 8), t = step(most(totals), 9);
    return (c ? ' ex-n' + c : '') + (t ? ' ex-t' + t : '');
  }
  function sumStats(inn, out, outLabel) {
    return [{ k: 'Came in', v: cents(inn) }, { k: outLabel || 'Went out', v: cents(out) }, { k: 'Net', v: cents(cents(inn) - cents(out)), net: true }];
  }
  function paidSoFar(c) {
    var paid = (c.lines || []).reduce(function (n, l) {
      return l.key === 'merchTips' ? n : n + (l.key === 'commission' ? Math.max(0, num(l.paid)) : num(l.paid));
    }, 0);
    return cents(paid + num(c.dayByDay));
  }
  function otherIncomeLabel(x) {
    var nm = otherEntryLabel(x);
    return 'Other income' + (x && x.kind === 'other' && nm === otherKindLabel('other') ? '' : ' · ' + nm);
  }
  function pnlTypedOf(tour, x) {
    if (!isPnlBook(tour) || !isObj(x) || x.typed !== true) return null;
    var night = parseDay(x.on) ? pnlBookShows(tour).filter(function (s) { return s.d === x.on; })[0] : null;
    var from = x.kind === 'advance' ? pnlWord(x.from, PNL_ADVANCE_FROM_MAX) : '';
    return { what: otherEntryLabel(x) + (from ? ' from ' + from : ''), night: night ? night.d : '', city: night ? night.c || '' : '', venue: night ? night.v || '' : '' };
  }
  function bookIncomeLabel(tour, x) {
    var p = pnlTypedOf(tour, x);
    if (!p) return otherIncomeLabel(x);
    var where = [p.city, p.venue].filter(Boolean).join(' · ');
    return p.what + (where ? ' · ' + where : '');
  }
  function payPeople(tour) {
    var paid = crewPaidBy(tour);
    var people = rows(tour && tour.crew).filter(function (p) { return String(p.name || '').trim(); });
    var lists = pnlPeopleCats(tour), order = { Member: 0, Crew: 1, 'Not on the tour': 99 };
    Object.keys(lists).forEach(function (k, i) { if (order[lists[k]] == null) order[lists[k]] = 2 + i; });
    var group = function (p) {
      var k = pnlListOf(tour, p.id);
      return k !== 'crew' ? lists[k] : isHelper(p) ? 'Not on the tour' : isMember(p) ? 'Member' : 'Crew';
    };
    people.sort(function (a, b) { return order[group(a)] - order[group(b)] || String(a.name).localeCompare(String(b.name)); });
    var list = people.map(function (p) {
      var proj = isHelper(p) ? 0 : cents(crewPay(tour, p)), got = cents(paid.by[p.id] || 0);
      return { name: String(p.name).trim(), group: group(p), title: p.title || '', plan: isHelper(p) ? '' : payPlanWords(tour, p),
        projected: proj, paid: got, left: proj ? Math.max(0, cents(proj - got)) : null };
    });
    var typedPaid = cents(normExpenses(tour && tour.expenses).crew.paid);
    var looseAll = cents(paid.loose + typedPaid);
    var listLoose = Object.keys(lists).map(function (k) {
      var n = num(normExpenses(tour && tour.expenses)[k] && normExpenses(tour && tour.expenses)[k].paid);
      [tour && tour.charges, tour && tour.cashLog].forEach(function (map, i) {
        rows(map).forEach(function (x) { if (x.category === k && !(i === 0 && x.accounted)) n += crewShares(tour, x).loose; });
      });
      return { key: k, label: lists[k], amount: cents(n) };
    }).filter(function (x) { return Math.abs(x.amount) > 0.004; });
    return { people: list, loose: Math.abs(paid.loose) > 0.004 || Math.abs(typedPaid) > 0.004 ? looseAll : null, listLoose: listLoose };
  }
  var TAX_NOTE = 'Categories are the tour’s own, not Schedule C lines — mapping is yours. ' +
    'Day-by-day food entries are flagged as meals in the spreadsheet (50% limit generally applies). ' +
    'Receipts are kept outside this app. Card charges carry dates and merchant names for your audit trail.';
  function tourSummary(tour) {
    var t = isObj(tour) ? tour : {};
    var c = calc(t), shows = c.allShows;
    var dated = shows.map(function (s) { return s.date; }).filter(parseDay).sort();
    var artist = String(t.artist || '').trim();
    var counted = shows.map(showCounted);
    var by = function (key) { return counted.reduce(function (n, k) { return n + k.by[key]; }, 0); };
    var NAMES = { guarantee: 'Guarantees', buyouts: 'Buyouts (Members’ part)' };
    var cameIn = [];
    INCOME_FIELDS.forEach(function (f) { var v = by(f.key); if (Math.abs(v) > 0.004) cameIn.push(sumLine(NAMES[f.key] || f.label, v)); });
    sumGroup(c.otherRows, function (x) { return bookIncomeLabel(t, x); }).forEach(function (g) { cameIn.push(sumLine(g.label, g.amount)); });
    var cityOf = function (s) { return String(s.city || 'Show').split(',')[0] + ' ' + sumDay(s.date, true); };
    var waiting = [], owedBy = [], tipNights = [], offTop = 0, crewBuyouts = 0;
    shows.forEach(function (s, i) {
      var k = counted[i];
      if (k.guarantee.waiting > 0) waiting.push(cityOf(s) + ' ' + money(k.guarantee.waiting));
      if (k.guarantee.owed > 0) owedBy.push(cityOf(s) + ' ' + money(k.guarantee.owed));
      offTop += k.guarantee.offTop;
      crewBuyouts += Math.max(0, k.buyoutsAll - k.by.buyouts);
      if (k.tips) tipNights.push(cityOf(s) + ' ' + money(k.tips.amount) + (k.tips.how === 'deposited' ? ' deposited' : k.tips.paid ? ' cash, handed over' : ' cash, still to hand over'));
    });
    var inNotes = [
      offTop > 0.004 ? 'Guarantees are counted net of what came off the top before the deposit (taxes, commission, venue deductions, bank fees): ' + money(offTop) + ' across the tour. Commission is figured on the full contracted guarantees.' : '',
      waiting.length ? 'Not received yet (not counted): ' + waiting.join(', ') + '.' : '',
      owedBy.length ? 'Still owed by the promoter (not counted): ' + owedBy.join(', ') + '.' : '',
      crewBuyouts > 0.004 ? 'Buyouts: the Members’ part counts as income; the crew’s ' + money(crewBuyouts) + ' passed through to them.' : '',
      tipNights.length ? 'Merch tips (the merch person’s): ' + tipNights.join(', ') + '.' : ''].filter(Boolean);
    var wentOut = [];
    c.lines.forEach(function (l) {
      if (!(Math.abs(num(l.effective)) > 0.004)) return;
      var owed = num(l.owed) > 0.004 ? money(l.owed) + ' not paid yet' : '';
      var hint = l.done ? ['Done paying', owed].filter(Boolean).join(' · ')
        : l.key === 'reimbursements' ? (num(l.left) > 0.004 ? money(l.left) + ' still to pay back' : 'All paid back')
        : isDerived(l.key) || num(l.paid) + 0.004 >= num(l.effective) ? ''
        : owed ? [num(l.paid) > 0.004 ? money(l.paid) + ' paid so far' : '', owed].filter(Boolean).join(' · ')
        : num(l.paid) > 0.004 ? money(l.paid) + ' paid so far' : 'Nothing paid yet';
      wentOut.push(sumLine(l.label, l.effective, hint));
    });
    otherDebts(t).forEach(function (d) { if (Math.abs(num(d.amount)) > 0.004) wentOut.push(sumLine('Owed: ' + (d.label || 'Debt'), d.amount)); });
    if (Math.abs(c.dayByDay) > 0.004) wentOut.push(sumLine('Day by day', c.dayByDay));
    var pp = payPeople(t);
    var payLines = pp.people.filter(function (p) { return p.group !== 'Not on the tour' || p.paid > 0; }).map(function (p) {
      var bits = [p.group + (p.title ? ' · ' + p.title : '')];
      if (p.left != null && p.left > 0.004) bits.push(money(p.left) + ' left to pay');
      return sumLine(p.name, p.paid, bits.join(' · '));
    });
    if (pp.loose != null) payLines.push(sumLine('Pay with no name on it', pp.loose));
    pp.listLoose.forEach(function (x) { payLines.push(sumLine('Pay with no name on it', x.amount, x.label)); });
    var comm = normCommission(t.commission), commLines = [];
    var commAll = commissionLines(comm).map(function (line) {
      var r = comm[line.key];
      return { line: line, r: r, amt: commissionLine(line, r, c.commissionShowIncome, c.guarantees, c.commissionBy) };
    });
    var commCents = footTo(commAll.map(function (x) { return x.amt; }), c.commissionProjected, 0.01);
    commAll.forEach(function (x, i) {
      if (num(x.r.value) > 0 || x.amt > 0.004) commLines.push(sumLine(x.line.label, commCents[i], x.r.mode === 'pct' ? x.r.value + '%' : 'Flat'));
    });
    var aw = c.agentWhole;
    var commNotes = [
      num(c.commissionKept) > 0 ? money(c.commissionKept) + ' was taken out of guarantees before deposit (already paid).' : '',
      num(c.agencyAdvance) > 0 ? 'Held by the booking agent as an advance: ' + money(c.agencyAdvance) + '.' : '',
      aw && aw.owesBack > 0 ? 'The booking agent owes ' + money(aw.owesBack) + ' back.' : '',
      Math.abs(cents(c.commission) - cents(c.commissionProjected)) > 0.004 ? 'Counted under What went out: ' + money(c.commission) + '.' : ''].filter(Boolean);
    var paid = paidSoFar(c);
    var outNotes = [
      paid + 0.004 < cents(c.out) ? 'Counted as the Budget counts it: a line not paid yet counts its projection. Paid so far: ' + money(paid) + '.' : '',
      num(c.owed) > 0.004 ? 'Marked not paid yet: ' + money(c.owed) + ', counted in Total out.' : '',
      num(c.out) > 0 ? 'Costs covered: ' + Math.floor(c.coverage * 100) + '%.' : ''].filter(Boolean);
    var sections = [
      { key: 'in', title: 'What came in', lines: cameIn, total: { label: 'Total in', amount: cents(c.income) }, notes: inNotes },
      { key: 'out', title: 'What went out', lines: wentOut, total: { label: 'Total out', amount: cents(c.out) }, notes: outNotes }];
    var buds = pnlBudSummary(t, c);
    if (buds) sections = sections.concat(buds.sections);
    if (payLines.length) sections.push({ key: 'pay', title: 'Members & Crew pay', lines: payLines, total: { label: 'Paid', amount: sumTotal(payLines) }, notes: [] });
    if (commLines.length) sections.push({ key: 'comm', title: 'Commissions', lines: commLines, total: { label: 'Earned so far', amount: cents(c.commissionProjected) }, notes: commNotes });
    var sheets = closeoutSheets(t, buds);
    var sheet = function (name) { return sheets.filter(function (s) { return s.name === name; })[0].rows; };
    var used = INCOME_FIELDS.filter(function (f) { return by(f.key) > 0.004; });
    var gigRows = shows.map(function (s, i) {
      var k = counted[i];
      return [s.date || '', (s.city || '') + (s.venue ? ' · ' + s.venue : '') + (s.soldOut ? ' (sold out)' : '')]
        .concat(used.map(function (f) { return k.by[f.key] || ''; }), [k.total]);
    });
    c.otherRows.forEach(function (x) {
      gigRows.push([x.date || '', bookIncomeLabel(t, x)].concat(used.map(function () { return ''; }), [num(x.amount)]));
    });
    gigRows.push(['', 'Total'].concat(used.map(function (f) { return cents(by(f.key)); }), [cents(c.income)]));
    var details = [
      { title: 'Income by show', cols: [{ t: 'Date', w: 62 }, { t: 'City · venue', w: 150 }].concat(used.map(function (f) {
        return { t: f.key === 'buyouts' ? 'Buyouts (Members)' : f.label, w: 70, a: 'r', money: true };
      }), [{ t: 'Total', w: 74, a: 'r', money: true }]), rows: gigRows, bold: [gigRows.length - 1] },
      tableOf('Budget vs actual', sheet('Budget vs actual').filter(function (r, i) { return i === 0 || /^(TOTAL|NET)\b/.test(String(r[0])) || [1, 2, 3, 4].some(function (k) { return typeof r[k] === 'number' && Math.abs(r[k]) > 0.004; }); }), [110, 66, 66, 66, 66, 130], [1, 2, 3, 4]),
      tableOf('Members & Crew pay', sheet('Members and Crew pay').map(function (r) { return [r[0], r[1], r[4], r[5], r[6]]; }), [150, 80, 80, 80, 80], [2, 3, 4]),
      tableOf('Commissions', sheet('Commissions'), [170, 60, 170, 70], [3])];
    var asks = sheet('Reimbursements');
    if (asks.length > 1) details.push(tableOf('Reimbursements', asks.map(function (r) { return [r[0], r[1], r[2], r[3], r[4]]; }), [66, 100, 160, 70, 70], [3]));
    var owedTab = sheets.filter(function (s) { return s.name === 'Not paid yet'; })[0];
    if (owedTab) details.push(tableOf('Not paid yet', owedTab.rows, [130, 230, 80], [2]));
    var cardNotes = cardDebts(t).map(function (card) {
      var sm = cardSummary(card, t);
      var bd = isObj(card.breakdown) ? card.breakdown : {};
      var bits = TYPED_CATEGORIES.filter(function (x) { return num(bd[x.key]) > 0; }).map(function (x) { return x.label + ' ' + moneyCents(num(bd[x.key])); });
      if (sm.accounted > 0 && sm.feed) bits.push('filed into categories ' + moneyCents(sm.accounted));
      if (sm.remainder > 0) bits.push((sm.feed ? 'Credit card ' : 'Misc ') + moneyCents(sm.remainder));
      if (sm.feed && sm.paidOff > 0) bits.push('paid off ' + moneyCents(sm.paidOff));
      return sm.label + ': ' + moneyCents(sm.balance) + ' carried in. ' + (bits.length ? 'Broken down: ' + bits.join(', ') + '.' : 'Not broken down.');
    });
    if (cardNotes.length) details.push({ title: 'Carried in on cards', notes: cardNotes });
    var settle = shows.filter(function (s) { return Array.isArray(s.settlementNotes) && s.settlementNotes.length; }).map(function (s) {
      return cityOf(s) + ': ' + settlementNoteText(s);
    });
    if (settle.length) details.push({ title: 'Settlement notes', notes: settle });
    return {
      kind: 'tour', kicker: 'Tour summary', title: String(t.name || 'Untitled tour'),
      sub: [artist, dated.length ? sumSpan(dated[0], dated[dated.length - 1]) : '', sumPlural(shows.length, 'show')].filter(Boolean).join(' · '),
      stats: sumStats(c.income, c.out, 'Total out'), sections: sections, notes: [TAX_NOTE], details: details,
      sheets: sheets.map(function (s) { return s.bold ? { name: s.name, rows: s.rows, bold: s.bold } : { name: s.name, rows: s.rows }; })
    };
  }
  function tableOf(title, list, widths, moneyCols) {
    var head = list[0] || [];
    var cols = head.map(function (h, i) { return { t: String(h), w: widths[i] || 70, a: moneyCols.indexOf(i) >= 0 ? 'r' : 'l', money: moneyCols.indexOf(i) >= 0 }; });
    var body = list.slice(1);
    var bold = [];
    body.forEach(function (r, i) { if (/^(TOTAL|NET)\b/.test(String(r[0])) || String(r[1]) === 'Total') bold.push(i); });
    return { title: title, cols: cols, rows: body, bold: bold };
  }
  var OFF_LEFT_OUT = ['offdebt', 'merchTips', 'reimbursements'];
  function offSummary(book, year, artist, tours) {
    var y = String(year), t = isObj(book) ? book : {};
    var slice = yearSlice(t, y);
    slice.crew = t.crew;
    var split = offDuring(slice, tours), kept = split.kept, during = split.during, home = split.home;
    var c = calc(kept);
    var name = String(artist || t.artist || '').trim();
    var income = c.otherRows || [];
    var lines = c.lines.filter(function (l) { return OFF_LEFT_OUT.indexOf(l.key) < 0; });
    var cameIn = sumGroup(income, otherEntryLabel).map(function (g) { return sumLine(g.label, g.amount, g.n > 1 ? sumPlural(g.n, 'deposit') : ''); });
    var wentOut = lines.filter(function (l) { return Math.abs(num(l.paid)) > 0.004; }).map(function (l) { return sumLine(l.label, l.paid); });
    if (Math.abs(num(c.dayByDay)) > 0.004) wentOut.push(sumLine('Day by day', c.dayByDay));
    var inTotal = sumTotal(income), outTotal = sumTotal(wentOut);
    var catLabel = offCatLabels(t);
    var duringOf = { charges: Object.create(null), income: Object.create(null), cash: Object.create(null) };
    during.forEach(function (g) { ['charges', 'income', 'cash'].forEach(function (k) { g[k].forEach(function (x) { duringOf[k][x.id] = g.tour.name; }); }); });
    var duringWord = function (k, x) { return duringOf[k][x.id] != null ? 'no (during ' + duringOf[k][x.id] + ')' : ''; };
    var counted = {};
    lines.forEach(function (l) { counted[l.key] = true; });
    counted[DAY_BY_DAY] = true;
    var countedWord = function (ch) {
      if (ch.accounted) return 'no (already accounted for)';
      var k = chargeLine(slice, ch);
      if (!k) return 'no (no category yet)';
      return duringWord('charges', ch) || (counted[k] ? 'yes' : 'no (filed under ' + (catLabel[ch.category] || ch.category) + ', not counted off tour)');
    };
    var incAll = rows(slice.otherIncome).sort(byDate), cashAll = rows(slice.cashLog).sort(byDate);
    var incSay = incAll.some(function (x) { return !!duringWord('income', x); });
    var cashSay = cashAll.some(function (x) { return !!duringWord('cash', x); });
    var incRows = [['Date', 'What', 'Amount'].concat(incSay ? ['Counted'] : [])].concat(incAll.map(function (x) {
      return [x.date || '', otherEntryLabel(x), cents(x.amount)].concat(incSay ? [duringWord('income', x) || 'yes'] : []);
    }));
    var chRows = [['Date', 'Merchant', 'Category', 'Amount', 'Counted']].concat(rows(slice.charges).sort(byDate).map(function (ch) {
      return [ch.date || '', ch.merchant || '', catLabel[ch.category] || ch.category || '', cents(ch.amount), countedWord(ch)];
    }));
    var cashWord = function (x) {
      var k = chargeLine(slice, x);
      return duringWord('cash', x) || (!k || CASH_MOVES[k] || !counted[k] ? 'no' : 'yes');
    };
    var cashRows = [['Date', 'Category', 'Note', 'Amount'].concat(cashSay ? ['Counted'] : [])].concat(cashAll.map(function (x) {
      return [x.date || '', catLabel[x.category] || x.category || '', x.note || x.label || '', cents(x.amount)].concat(cashSay ? [cashWord(x)] : []);
    }));
    var sheets = [{ name: 'Income', rows: incRows }, { name: 'Card charges', rows: chRows }];
    if (cashRows.length > 1) sheets.push({ name: 'Cash', rows: cashRows });
    var details = [tableOf('Income', incRows, incSay ? [72, 250, 90, 92] : [80, 330, 94], [2]),
      tableOf('Card charges', chRows, [66, 196, 110, 70, 62], [3])];
    if (cashRows.length > 1) details.push(tableOf('Cash', cashRows, cashSay ? [66, 100, 190, 80, 70] : [70, 120, 220, 94], [3]));
    var who = name || 'the artist';
    return {
      kind: 'off', kicker: 'Off Tour summary', title: 'Off Tour · ' + y, sub: name,
      stats: sumStats(inTotal, outTotal),
      sections: [
        { key: 'in', title: 'What came in', lines: cameIn, total: { label: 'Total in', amount: inTotal }, notes: [] },
        { key: 'out', title: 'What went out', lines: wentOut, total: { label: 'Total out', amount: outTotal }, notes: [] }]
        .concat(duringSections(t, during)),
      notes: ['What ' + who + ' took in and spent off the road in ' + y + ', by the date on each entry. ' +
        (during.length ? 'Anything dated during a tour of ' + who + ' (from its first show to its last, days at home between shows included) ' +
          'belongs to that tour: it is listed under During a tour and not counted here. ' : '') +
        (home.some(function (x) { return x.kind !== 'otherIncome'; }) ? 'Monthly utilities and CPA bills are home bills: they count here even when dated during a tour. ' : '') +
        (home.some(function (x) { return x.kind === 'otherIncome'; }) ? 'Royalties are not tour money: they count here even when dated during a tour. ' : '') +
        'The plan, and card balances or loans carried in, belong to no one year and are left out.',
        TAX_NOTE.replace('the tour’s own', 'the book’s own').replace(' Day-by-day food entries are flagged as meals in the spreadsheet (50% limit generally applies).', '')],
      details: details, sheets: sheets
    };
  }
  function offCatLabels(book) { return bookCatLabels(book); }
  function bookCatLabels(book) {
    var out = {};
    CHARGE_CATEGORIES.forEach(function (x) { out[x.key] = x.label; });
    extraCategories(book).forEach(function (x) { out[x.key] = x.label; });
    (pnlCatSet(book) || []).forEach(function (c) { if (c.name) out[c.key] = c.name; });
    return out;
  }
  function offTourSpans(own, past) {
    var mine = (own || []).filter(isObj).map(function (t) {
      var d = (Array.isArray(t.days) ? t.days : []).map(String).filter(function (x) { return !!parseDay(x); }).sort();
      return d.length ? { name: String(t.name || '').trim() || 'Untitled tour', first: d[0], last: d[d.length - 1], shows: d.length, days: d } : null;
    }).filter(Boolean);
    var out = [];
    tourTimeline(mine, (past || []).filter(isObj), '').forEach(function (r) {
      var kind = r.tour && r.tour.kind;
      if (!r.own && (kind === 'festival' || kind === 'shows')) return;
      var a = String(r.first || ''), b = String(r.last || r.first || '');
      if (!parseDay(a) || !parseDay(b) || b < a) return;
      out.push({ name: String(r.name || '').trim() || 'Untitled tour', first: a, last: b, own: !!r.own, src: r.own ? null : r.tour });
    });
    return out.sort(function (x, y) { return x.first.localeCompare(y.first) || x.last.localeCompare(y.last) || x.name.localeCompare(y.name); });
  }
  var HOME_BILL_WORDS = /\b(?:cpas?|accountants?|accounting|bookkeep(?:er|ers|ing)|tax prep(?:arer|arers|aration)?)\b/i;
  function homeBillWords(key, label) {
    return HOME_BILL_WORDS.test(String(label || '') + ' ' + String(key || '').replace(/^x-/, '').replace(/[^a-z0-9]+/gi, ' '));
  }
  function homeBillCats(book) {
    var out = { utilities: true };
    extraCategories(book).forEach(function (c) { if (homeBillWords(c.key, c.label)) out[c.key] = true; });
    return out;
  }
  function homeBill(book, x) {
    var cat = isObj(x) && typeof x.category === 'string' ? x.category : '';
    if (cat === 'utilities') return true;
    return cat.indexOf('x-') === 0 && homeBillWords(cat, extraCatNames(book)[cat]);
  }
  function royaltyIncome(x) {
    return isObj(x) && x.kind === 'royalties';
  }
  var DURING_KINDS = [['charges', 'charges'], ['otherIncome', 'income'], ['cashLog', 'cash'], ['extras', 'extras']];
  function offDuring(book, tours) {
    var t = isObj(book) ? book : {};
    var list = (tours || []).filter(function (x) { return isObj(x) && !!parseDay(String(x.first || '')); });
    var kept = {}, groups = [], home = [];
    Object.keys(t).forEach(function (k) { kept[k] = t[k]; });
    if (!list.length) return { kept: kept, during: groups, home: home };
    var homeCats = homeBillCats(t);
    var counts = function (k, x) {
      if (k !== 'charges' && k !== 'cashLog') return true;
      if (k === 'charges' && x.accounted) return false;
      var line = chargeLine(t, x);
      return !!line && line !== 'offdebt' && !CASH_MOVES[line];
    };
    var groupOf = function (tour) {
      var g = groups.filter(function (x) { return x.tour === tour; })[0];
      if (!g) groups.push(g = { tour: tour, charges: [], income: [], cash: [], extras: [] });
      return g;
    };
    DURING_KINDS.forEach(function (p) {
      if (!isObj(t[p[0]])) return;
      var src = t[p[0]], keep = {};
      Object.keys(src).forEach(function (id) {
        var x = src[id], d = isObj(x) ? String(x.date || '').slice(0, 10) : '';
        var hit = isObj(x) && parseDay(d) && counts(p[0], x) ? list.filter(function (tr) { return d >= tr.first && d <= String(tr.last || tr.first); })[0] : null;
        var isHome = !!hit && ((p[0] === 'charges' || p[0] === 'cashLog') && typeof x.category === 'string' && homeCats[x.category] === true ||
          p[0] === 'otherIncome' && royaltyIncome(x));
        if (isHome) home.push({ kind: p[0], id: id, date: d, tour: hit });
        if (hit && !isHome) groupOf(hit)[p[1]].push(Object.assign({ id: id }, x));
        else keep[id] = x;
      });
      kept[p[0]] = keep;
    });
    groups.sort(function (a, b) { return list.indexOf(a.tour) - list.indexOf(b.tour); });
    groups.forEach(function (g) { ['charges', 'income', 'cash', 'extras'].forEach(function (k) { g[k].sort(byDate); }); });
    home.sort(byDate);
    return { kept: kept, during: groups, home: home };
  }
  function duringSections(book, during) {
    var catLabel = offCatLabels(book);
    return (during || []).map(function (g) {
      var tour = g.tour, name = tour.name;
      var day = function (x) { return sumDay(String(x.date || '').slice(0, 10), true); };
      var hint = function (x, what) { return [day(x), what].filter(Boolean).join(' · '); };
      var out = [];
      g.charges.forEach(function (ch) { out.push({ date: ch.date, line: sumLine(String(ch.merchant || '').trim() || catLabel[ch.category] || 'Charge', ch.amount, hint(ch, catLabel[ch.category] || ch.category)) }); });
      g.cash.forEach(function (x) { out.push({ date: x.date, line: sumLine(String(x.note || x.label || '').trim() || 'Cash', x.amount, hint(x, (catLabel[x.category] || x.category || '') + ' (cash)')) }); });
      g.extras.forEach(function (x) { out.push({ date: x.date, line: sumLine(String(x.label || '').trim() || 'Day by day', x.amount, hint(x, 'Day by day')) }); });
      out.sort(byDate);
      var spent = out.map(function (x) { return x.line; });
      var came = g.income.map(function (x) { return sumLine(otherEntryLabel(x), x.amount, hint(x, 'came in')); });
      var totals = [];
      if (spent.length) totals.push({ label: 'Went out during it', amount: sumTotal(spent) });
      if (came.length) totals.push({ label: 'Came in during it', amount: sumTotal(came) });
      var n = spent.length + came.length;
      return { key: 'during', title: 'During a tour', sub: name + ' · ' + sumSpan(tour.first, tour.last),
        lines: spent.concat(came), total: totals[0], more: totals.slice(1),
        notes: [tour.own === false
          ? (n === 1 ? 'This happened during ' : 'These happened during ') + name + '. That tour comes from the tour history and has no book on Greenroom, so ' +
            (n === 1 ? 'this line is' : 'these lines are') + ' counted with that tour and left out of Off Tour.'
          : (n === 1 ? 'This happened during ' + name + '; it belongs to that tour. Move it' : 'These happened during ' + name + '; they belong to that tour. Move them') +
            ' from the Off Tour book’s Cards/Links.'] };
    });
  }
  function paySummary(o) {
    o = isObj(o) ? o : {};
    var info = isObj(o.info) ? o.info : {}, book = isObj(o.book) ? o.book : {}, meta = isObj(o.tour) ? o.tour : {};
    var pays = Array.isArray(info.payments) ? info.payments : rows(info.payments);
    var inc = payIncome(book, pays), bk = payBook(book, { names: o.names }), st = payStanding(info);
    var cameIn = inc.lines.filter(function (l) { return Math.abs(l.total) > 0.004; }).map(function (l) {
      return sumLine(l.label, l.total, l.key === 'tour' ? sumPlural(l.n, 'payment') + ' logged by the tour manager' : sumPlural(l.n, 'entry'));
    });
    var wentOut = bk.lines.filter(function (l) { return Math.abs(l.total) > 0.004; }).map(function (l) {
      var bits = [['credit', 'Credit'], ['debit', 'Debit'], ['cash', 'Cash']].filter(function (p) { return Math.abs(l[p[0]]) > 0.004; })
        .map(function (p) { return p[1] + ' ' + money(l[p[0]]); });
      return sumLine(l.label, l.total, bits.join(' · '));
    });
    var incName = {}, catName = {};
    MY_PAY_INCOME.forEach(function (x) { incName[x.key] = x.label; });
    bk.lines.forEach(function (x) { catName[x.key] = x.label; });
    var payRows = [['Date', 'What', 'How', 'Amount']].concat(pays.slice().sort(byDateUndatedLast).map(function (p) { return [p.date || '', p.label || 'Pay', p.how || '', cents(p.amount)]; }));
    var incRows = [['Date', 'Kind', 'Note', 'Amount']].concat(rows(book.income).sort(byDate).map(function (e) {
      return [e.date || '', incName[e.category] || 'Other', e.note || '', cents(e.amount)];
    }));
    var expRows = [['Date', 'Category', 'How', 'Note', 'Amount']].concat(rows(book.entries).sort(byDate).filter(function (e) { return !!num(e.amount); }).map(function (e) {
      return [e.date || '', catName[payCatOf(e.category)] || 'Misc', e.how === 'cash' ? 'Cash' : e.how === 'debit' ? 'Debit' : 'Credit', e.note || '', cents(e.amount)];
    }));
    return {
      kind: 'pay', kicker: 'Your pay', title: String(meta.name || 'Untitled tour'),
      sub: [String(meta.artist || '').trim(), parseDay(meta.first) ? sumSpan(meta.first, meta.last) : ''].filter(Boolean).join(' · '),
      stats: sumStats(inc.gross, bk.spent),
      sections: [
        { key: 'in', title: 'What came in', lines: cameIn, total: { label: 'Total in', amount: inc.gross },
          notes: [st.onCrew ? 'Pay plan: ' + money(st.total) + ' for the tour · ' + money(st.paid) + ' logged as paid · ' + money(st.owed) + ' still owed' : ''].filter(Boolean) },
        { key: 'out', title: 'What went out', lines: wentOut, total: { label: 'Total out', amount: bk.spent }, notes: [] }],
      notes: ['Your own MY PAY for this tour: the pay the tour manager logged to you, what you logged yourself, and what you spent. Only you see it.'],
      details: [tableOf('Pay from the tour', payRows, [70, 230, 110, 94], [3]), tableOf('Income you logged', incRows, [70, 110, 230, 94], [3]),
        tableOf('What you spent', expRows, [66, 100, 60, 190, 88], [4])],
      sheets: [{ name: 'Pay from the tour', rows: payRows }, { name: 'Income you logged', rows: incRows }, { name: 'What you spent', rows: expRows }]
    };
  }
  function summaryRows(m) {
    if (m.summaryTab) return m.summaryTab.rows;
    var out = [[m.title], [m.sub || ''], []];
    (m.stats || []).forEach(function (s) { out.push([s.k, s.v]); });
    (m.sections || []).forEach(function (sec) {
      if (sec.tab === false) return;
      out.push([], [sec.title, 'Amount', 'Note']);
      if (sec.sub) out.push([sec.sub]);
      sec.lines.forEach(function (l) { out.push([l.label, l.amount, l.hint || '']); });
      if (sec.total) out.push([sec.total.label, sec.total.amount, '']);
      (sec.more || []).forEach(function (x) { out.push([x.label, x.amount, '']); });
      (sec.notes || []).forEach(function (n) { out.push(['', '', n]); });
    });
    (m.notes || []).forEach(function (n) { out.push([], [n]); });
    return out;
  }
  var PDF_W = {
    r: [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
      278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667,
      611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833,
      556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584],
    b: [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
      333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667,
      611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889,
      611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584]
  };
  var PDF_EXTRA = { 0x85: [1000, 1000], 0x91: [222, 278], 0x92: [222, 278], 0x93: [333, 500], 0x94: [333, 500], 0x95: [350, 350],
    0x96: [556, 556], 0x97: [1000, 1000], 0xB7: [278, 278] };
  var PDF_MAP = { '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96,
    '—': 0x97, ' ': 0x20, '−': 0x2D, '×': 0xD7 };
  function pdfEnc(s) {
    var out = '';
    Array.from(String(s == null ? '' : s)).forEach(function (ch) {
      var c = ch.charCodeAt(0);
      if (ch.length === 1 && c >= 0x20 && c <= 0x7E) out += ch;
      else if (PDF_MAP[ch] != null) out += String.fromCharCode(PDF_MAP[ch]);
      else if (ch.length === 1 && c >= 0xA0 && c <= 0xFF) out += ch;
      else if (ch === '\n' || ch === '\t') out += ' ';
      else out += '?';
    });
    return out;
  }
  function pdfWidth(enc, bold, size) {
    var w = 0;
    for (var i = 0; i < enc.length; i++) {
      var c = enc.charCodeAt(i);
      w += c >= 32 && c <= 126 ? PDF_W[bold ? 'b' : 'r'][c - 32] : PDF_EXTRA[c] ? PDF_EXTRA[c][bold ? 1 : 0] : (bold ? 611 : 556);
    }
    return w * size / 1000;
  }
  function pdfWrap(enc, bold, size, width) {
    var words = enc.split(' '), lines = [], cur = '';
    words.forEach(function (wd) {
      var next = cur ? cur + ' ' + wd : wd;
      if (pdfWidth(next, bold, size) <= width || !cur) {
        cur = next;
        while (pdfWidth(cur, bold, size) > width && cur.length > 1) {
          var k = cur.length - 1;
          while (k > 1 && pdfWidth(cur.slice(0, k), bold, size) > width) k -= 1;
          lines.push(cur.slice(0, k)); cur = cur.slice(k);
        }
      } else { lines.push(cur); cur = wd; }
    });
    lines.push(cur);
    return lines;
  }
  function pdfStr(enc) { return '(' + enc.replace(/[\\()]/g, function (m) { return '\\' + m; }) + ')'; }
  function pdfNum(n) { return String(Math.round(n * 100) / 100); }
  function pdfFooter(f, room) {
    var line = function (parts) { return pdfEnc(parts.filter(Boolean).join(' · ')); }, fits = function (e) { return pdfWidth(e, false, 7.5) <= room; };
    var all = line([f.band, f.tour, f.rest]);
    if (fits(all)) return all;
    var tour = String(f.tour || ''), cut = line([tour, f.rest]);
    while (!fits(cut) && tour.length > 1) { tour = tour.slice(0, -1); cut = line([tour.trim() + '…', f.rest]); }
    return cut;
  }
  function summaryPdf(m, made) {
    var PW = 612, PH = 792, L = 48, R = 48, TOP = 54, BOTTOM = 58, CW = PW - L - R;
    var pages = [], ops = null, y = 0;
    var INK = '0.09 0.1 0.12', GREY = '0.42 0.45 0.5', RED = '0.76 0.12 0.08', GREEN = '0.1 0.45 0.2';
    function page() { ops = []; pages.push(ops); y = PH - TOP; }
    function text(x, yy, enc, bold, size, color) {
      ops.push('BT /' + (bold ? 'F2' : 'F1') + ' ' + pdfNum(size) + ' Tf ' + (color || INK) + ' rg ' + pdfNum(x) + ' ' + pdfNum(yy) + ' Td ' + pdfStr(enc) + ' Tj ET');
    }
    function rule(yy, gray, w) { ops.push(pdfNum(gray) + ' G ' + pdfNum(w || 0.5) + ' w ' + L + ' ' + pdfNum(yy) + ' m ' + (PW - R) + ' ' + pdfNum(yy) + ' l S'); }
    function room(h) { if (y - h < BOTTOM) page(); }
    function para(s, size, color, bold) {
      var lh = size * 1.32;
      pdfWrap(pdfEnc(s), !!bold, size, CW).forEach(function (ln) { room(lh); y -= lh; text(L, y + 2, ln, !!bold, size, color); });
    }
    function heading(s, need) {
      room(need || 96);
      y -= 22; text(L, y, pdfEnc(s), true, 12);
      y -= 6; rule(y, 0.2, 0.8);
    }
    function cell(v, col) {
      if (typeof v === 'number') return col && col.money ? moneyCents(v) : String(v);
      return String(v == null ? '' : v);
    }
    function table(tb) {
      var sum = tb.cols.reduce(function (n, c) { return n + (c.w || 60); }, 0);
      var ws = tb.cols.map(function (c) { return (c.w || 60) * CW / sum; });
      var size = 8.5, lh = size * 1.3, pad = 4, first = true;
      var head = function () {
        if (tb.cont && !first) { para(tb.cont, 9, GREY, true); y -= 2; }
        first = false;
        var hl = tb.cols.map(function (c, i) { return pdfWrap(pdfEnc(c.t), true, size, ws[i] - pad * 2); });
        var hh = Math.max.apply(null, hl.map(function (l) { return l.length; })) * lh + 6;
        room(hh + lh + 6);
        var x = L;
        hl.forEach(function (lines, i) {
          lines.forEach(function (ln, j) {
            var tx = tb.cols[i].a === 'r' ? x + ws[i] - pad - pdfWidth(ln, true, size) : x + pad;
            text(tx, y - (j + 1) * lh, ln, true, size, GREY);
          });
          x += ws[i];
        });
        y -= hh; rule(y, 0.55, 0.6);
      };
      head();
      (tb.rows || []).forEach(function (r, ri) {
        var bold = (tb.bold || []).indexOf(ri) >= 0;
        var cl = tb.cols.map(function (c, i) { return pdfWrap(pdfEnc(cell(r[i], c)), bold, size, ws[i] - pad * 2); });
        var rh = Math.max.apply(null, cl.map(function (l) { return l.length; })) * lh + 6;
        if (y - rh < BOTTOM) { page(); head(); }
        var x = L;
        cl.forEach(function (lines, i) {
          lines.forEach(function (ln, j) {
            var neg = bold && typeof r[i] === 'number' && r[i] < 0 && tb.cols[i].money;
            var tx = tb.cols[i].a === 'r' ? x + ws[i] - pad - pdfWidth(ln, bold, size) : x + pad;
            text(tx, y - 3 - (j + 1) * lh + 2, ln, bold, size, neg ? RED : INK);
          });
          x += ws[i];
        });
        y -= rh; rule(y, bold ? 0.55 : 0.88, bold ? 0.6 : 0.4);
      });
      (tb.notes || []).forEach(function (n) { y -= 4; para(n, 8.5, GREY); });
    }
    page();
    if (m.mark) { var mark = pdfEnc(m.mark); text(PW - R - pdfWidth(mark, true, 13), y - 10, mark, true, 13); }
    if (m.kicker) { text(L, y - 9, pdfEnc(String(m.kicker).toUpperCase()), true, 8.5, GREY); y -= 14; }
    pdfWrap(pdfEnc(m.title), true, 22, CW).forEach(function (ln) { y -= 26; text(L, y, ln, true, 22); });
    if (m.sub) { y -= 4; para(m.sub, 10, GREY); }
    var st = m.stats || [];
    if (st.length) {
      y -= 14;
      var gap = 10, bw = (CW - gap * (st.length - 1)) / st.length, bh = 50;
      st.forEach(function (s, i) {
        var x = L + i * (bw + gap);
        ops.push('0.95 g ' + pdfNum(x) + ' ' + pdfNum(y - bh) + ' ' + pdfNum(bw) + ' ' + pdfNum(bh) + ' re f');
        text(x + 10, y - 16, pdfEnc(s.k), false, 9, GREY);
        var v = s.net ? (s.v < 0 ? '-' : s.v > 0 ? '+' : '') + moneyCents(Math.abs(s.v)) : moneyCents(s.v);
        text(x + 10, y - 38, pdfEnc(v), true, 16, s.net ? (s.v < 0 ? RED : GREEN) : INK);
      });
      y -= bh + 4;
    }
    (m.sections || []).forEach(function (sec) {
      heading(sec.title);
      if (sec.sub) { y -= 2; para(sec.sub, 9.5, GREY, true); }
      if (sec.cols) { table({ cols: sec.cols, rows: sec.rows, notes: sec.notes, bold: sec.bold, cont: sec.cont ? sec.title + ', continued' : '' }); return; }
      var body = sec.lines.length ? sec.lines.map(function (l) { return [l.label, l.hint || '', l.amount]; }) : [['Nothing yet', '', '']];
      var bold = [];
      if (sec.total) { body.push([sec.total.label, '', sec.total.amount]); bold.push(body.length - 1); }
      (sec.more || []).forEach(function (x) { body.push([x.label, '', x.amount]); bold.push(body.length - 1); });
      table({ cols: [{ t: 'Item', w: 190 }, { t: 'Note', w: 210 }, { t: 'Amount', w: 104, a: 'r', money: true }], rows: body, bold: bold, notes: sec.notes });
    });
    (m.details || []).forEach(function (tb) {
      if (tb.newPage && ops.length) page();
      heading(tb.title);
      if (tb.sub) { y -= 2; para(tb.sub, 9.5, GREY, true); }
      if (tb.cols) table(tb);
      else (tb.notes || []).forEach(function (n) { y -= 4; para(n, 9, INK); });
    });
    (m.notes || []).forEach(function (n, i) { if (i === 0) heading('Notes', 60); y -= 4; para(n, 9, INK); });
    var day = made || '';
    pages.forEach(function (p, i) {
      ops = p;
      var left = pdfEnc('Prepared with Greenroom' + (day ? ' · ' + day : '')), right = pdfEnc('Page ' + (i + 1) + ' of ' + pages.length);
      if (m.footer) left = pdfFooter(m.footer, CW - pdfWidth(right, false, 7.5) - 12);
      text(L, 30, left, false, 7.5, GREY);
      text(PW - R - pdfWidth(right, false, 7.5), 30, right, false, 7.5, GREY);
    });
    var objs = [];
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[2] = '<< /Type /Pages /Kids [' + pages.map(function (p, i) { return (6 + i * 2) + ' 0 R'; }).join(' ') + '] /Count ' + pages.length + ' >>';
    objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    pages.forEach(function (p, i) {
      var stream = p.join('\n');
      objs[5 + i * 2] = '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream';
      objs[6 + i * 2] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (5 + i * 2) + ' 0 R >>';
    });
    var info = objs.length;
    objs[info] = '<< /Title ' + pdfStr(pdfEnc(m.title)) + ' /Producer (Greenroom) >>';
    var out = '%PDF-1.4\n%âãÏÓ\n', at = [];
    for (var n = 1; n < objs.length; n++) { at[n] = out.length; out += n + ' 0 obj\n' + objs[n] + '\nendobj\n'; }
    var xref = out.length;
    out += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
    for (n = 1; n < objs.length; n++) out += String(1e10 + at[n]).slice(1) + ' 00000 n \n';
    out += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    var bytes = new Uint8Array(out.length);
    for (n = 0; n < out.length; n++) bytes[n] = out.charCodeAt(n) & 0xFF;
    return bytes;
  }
  function utf8(s) {
    var out = [];
    s = String(s == null ? '' : s);
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) {
        var d = s.charCodeAt(i + 1);
        if (d >= 0xDC00 && d <= 0xDFFF) { c = 0x10000 + ((c - 0xD800) << 10) + (d - 0xDC00); i += 1; }
      }
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  var CRC_TABLE = null;
  function crc32(bytes) {
    if (!CRC_TABLE) {
      CRC_TABLE = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
        CRC_TABLE[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function bytesBase64(bytes) {
    var b = bytes || [], out = [], i = 0, n = b.length;
    for (; i + 2 < n; i += 3) {
      var v = (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
      out.push(B64[v >> 18 & 63] + B64[v >> 12 & 63] + B64[v >> 6 & 63] + B64[v & 63]);
    }
    if (n - i === 1) { var one = b[i] << 16; out.push(B64[one >> 18 & 63] + B64[one >> 12 & 63] + '=='); }
    else if (n - i === 2) { var two = (b[i] << 16) | (b[i + 1] << 8); out.push(B64[two >> 18 & 63] + B64[two >> 12 & 63] + B64[two >> 6 & 63] + '='); }
    return out.join('');
  }
  function zipBytes(files) {
    var parts = [], central = [], offset = 0;
    var u16 = function (v) { return [v & 0xFF, (v >>> 8) & 0xFF]; };
    var u32 = function (v) { return [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF]; };
    files.forEach(function (f) {
      var name = utf8(f.name), data = utf8(f.text), crc = crc32(data);
      var head = [].concat(u32(0x04034b50), u16(20), u16(0), u16(0), u16(0), u16(33), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), name);
      central.push([].concat(u32(0x02014b50), u16(20), u16(20), u16(0), u16(0), u16(0), u16(33), u32(crc), u32(data.length), u32(data.length),
        u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), name));
      parts.push(head, data);
      offset += head.length + data.length;
    });
    var cdSize = central.reduce(function (n, c) { return n + c.length; }, 0);
    var end = [].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cdSize), u32(offset), u16(0));
    var all = parts.concat(central, [end]);
    var total = all.reduce(function (n, p) { return n + p.length; }, 0);
    var bytes = new Uint8Array(total), at = 0;
    all.forEach(function (p) { for (var i = 0; i < p.length; i++) bytes[at++] = p[i]; });
    return bytes;
  }
  function xmlEsc(s) {
    return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function colName(i) { var s = ''; i += 1; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function sheetName(s, used) {
    var base = String(s || 'Sheet').replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 31) || 'Sheet', name = base, n = 2;
    while (used.some(function (u) { return u.toLowerCase() === name.toLowerCase(); })) { name = base.slice(0, 27) + ' (' + n + ')'; n += 1; }
    used.push(name);
    return name;
  }
  function xlsxBytes(sheets) {
    var NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', RNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    var PNS = 'http://schemas.openxmlformats.org/package/2006/relationships', XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    var used = [], files = [];
    var names = sheets.map(function (s) { return sheetName(s.name, used); });
    files.push({ name: '[Content_Types].xml', text: XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') +
      '</Types>' });
    files.push({ name: '_rels/.rels', text: XML + '<Relationships xmlns="' + PNS + '"><Relationship Id="rId1" Type="' + RNS + '/officeDocument" Target="xl/workbook.xml"/></Relationships>' });
    files.push({ name: 'xl/workbook.xml', text: XML + '<workbook xmlns="' + NS + '" xmlns:r="' + RNS + '"><sheets>' +
      names.map(function (nm, i) { return '<sheet name="' + xmlEsc(nm) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>' });
    files.push({ name: 'xl/_rels/workbook.xml.rels', text: XML + '<Relationships xmlns="' + PNS + '">' +
      sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + RNS + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
      '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + RNS + '/styles" Target="styles.xml"/></Relationships>' });
    files.push({ name: 'xl/styles.xml', text: XML + '<styleSheet xmlns="' + NS + '"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts>' +
      '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
      '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
      '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/></cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' });
    sheets.forEach(function (s, si) {
      var list = Array.isArray(s.rows) ? s.rows : [];
      var widths = [];
      list.forEach(function (r) { (r || []).forEach(function (v, i) {
        var len = typeof v === 'number' ? 12 : Math.min(60, String(v == null ? '' : v).length + 2);
        widths[i] = Math.max(widths[i] || 10, len);
      }); });
      var bold = Array.isArray(s.bold) ? s.bold : [0];
      var body = list.map(function (r, ri) {
        var b = bold.indexOf(ri) >= 0 || /^(TOTAL|NET)\b/.test(String((r || [])[0] || ''));
        var cells = (r || []).map(function (v, ci) {
          var ref = colName(ci) + (ri + 1);
          if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '" s="' + (s.plain && s.plain(ri, ci) ? (b ? 1 : 0) : b ? 3 : 2) + '"><v>' + v + '</v></c>';
          var t = String(v == null ? '' : v);
          if (!t) return '';
          return '<c r="' + ref + '" t="inlineStr"' + (b ? ' s="1"' : '') + '><is><t xml:space="preserve">' + xmlEsc(t) + '</t></is></c>';
        }).join('');
        return '<row r="' + (ri + 1) + '">' + cells + '</row>';
      }).join('');
      var cols = widths.length ? '<cols>' + widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>' : '';
      files.push({ name: 'xl/worksheets/sheet' + (si + 1) + '.xml', text: XML + '<worksheet xmlns="' + NS + '">' + cols + '<sheetData>' + body + '</sheetData></worksheet>' });
    });
    return zipBytes(files);
  }
  function summaryXlsx(m) {
    var sum = summaryRows(m), bold = [0];
    sum.forEach(function (r, i) { if (r.length === 3 && r[1] === 'Amount') bold.push(i); });
    if (m.summaryTab) bold = m.summaryTab.bold;
    return xlsxBytes([{ name: 'Summary', rows: sum, bold: bold }].concat((m.sheets || []).map(function (s) { return { name: s.name, rows: s.rows, bold: s.bold, plain: s.plain }; })));
  }
  function dailyUpdate(tour, now) {
    var today = tourToday(now);
    var c = calc(tour);
    var shows = c.allShows;
    var tonight = shows.filter(function (s) { return s.date === today; })[0] || null;
    var next = shows.filter(function (s) { return s.date > today; })[0] || null;
    var fmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    var dayName = function (d) { var p = parseDay(d); return p ? fmt.format(p) : d; };
    var lines = [(tour.name || 'Tour') + ' — ' + dayName(today)];
    if (tonight) {
      lines.push(tonight.loggedAt
        ? 'Tonight: ' + (tonight.city || 'Show') + ', ' + money(showIncomeTotal(tonight)) + ' in'
        : 'Tonight: ' + (tonight.city || 'Show') + ' (income not logged yet)');
    }
    var todayCosts = rows(tour && tour.extras).filter(function (x) { return x.date === today; })
      .reduce(function (t, x) { return t + num(x.amount); }, 0);
    if (todayCosts > 0) lines.push("Today's costs: " + money(todayCosts));
    var r = cents(c.net);
    lines.push(r < 0 ? 'Balance: ' + money(-r) + ' in the red'
      : r > 0 ? 'Balance: ' + money(r) + ' in the green' : 'Balance: right at break even');
    if (c.out > 0) {
      lines.push(money(c.income) + ' in, ' + money(c.out) + ' out — ' +
        Math.floor(c.coverage * 100) + '% of costs covered');
    }
    if (shows.length) {
      var logged = shows.filter(function (s) { return s.loggedAt; }).length;
      lines.push(logged + ' of ' + shows.length + ' show' + (shows.length === 1 ? '' : 's') + ' logged');
    }
    if (next) lines.push('Next: ' + dayName(next.date) + ', ' + (next.city || 'TBA'));
    return lines.join('\n');
  }
  var CONTACT_EMAIL = 'greenroom.tourbook@gmail.com';
  var REPORT_REASONS = [['spam', 'Spam'], ['harassment', 'Harassment or bullying'],
    ['inappropriate', 'Inappropriate or offensive'], ['other', 'Something else']];
  var REPORT_THANKS = 'Thanks. Devin will look at this within 24 hours.';
  var REPORT_KINDS = { dm: 'Message', conversation: 'Conversation', chat: 'Chat line', flower: 'Flower note', guest: 'Guest name', profile: 'Profile',
    artist: 'Artist page', list: 'List' };
  function reportReasonWord(code) {
    var hit = REPORT_REASONS.filter(function (r) { return r[0] === code; })[0];
    return hit ? hit[1] : 'Something else';
  }
  function firstNameOf(name) { return String(name == null ? '' : name).trim().split(/\s+/)[0] || 'them'; }
  function refusalWords(code) {
    if (code === 'cant-send') return 'You can\u2019t send to this person.';
    if (code === 'ended') return 'Your account can\u2019t send right now. Write to ' + CONTACT_EMAIL + '.';
    if (code === 'filtered') return 'That can\u2019t be sent.';
    if (code === 'tour-finished') return FINISH_REFUSAL;
    return '';
  }
  var FINISH_REFUSAL = 'This tour is finished, so its book is closed.';
  function reportRemoveWord(kind) {
    return kind === 'profile' || kind === 'artist' ? 'Clear bio and photo' : kind === 'guest' ? 'Remove name' : kind === 'flower' || kind === 'list' ? 'Remove words' : 'Remove message';
  }
  function reportHasPhoto(r) {
    return !!(r && (r.kind === 'profile' || r.kind === 'artist') && r.snapshot && typeof r.snapshot === 'object' && r.snapshot.hasPhoto === true);
  }
  function reportCanRename(r) { return !!(r && r.kind === 'profile'); }
  function hideBlocked(rows, blocked, field) {
    var set = {};
    (Array.isArray(blocked) ? blocked : []).forEach(function (b) {
      var id = b && typeof b === 'object' ? b.userId : b;
      if (id) set[id] = true;
    });
    return (Array.isArray(rows) ? rows : []).filter(function (r) { return !(r && r[field] && set[r[field]]); });
  }
  function maskBlocked(rows, blocked, field, say) {
    var set = {};
    (Array.isArray(blocked) ? blocked : []).forEach(function (b) {
      var id = b && typeof b === 'object' ? b.userId : b;
      if (id) set[id] = true;
    });
    return (Array.isArray(rows) ? rows : []).map(function (r) {
      if (!(r && r[field] && set[r[field]])) return r;
      var out = {};
      Object.keys(r).forEach(function (k) { out[k] = r[k]; });
      out.body = String(say(r));
      out.hidden = true;
      return out;
    });
  }
  function reportLines(r) {
    var s = r && r.snapshot && typeof r.snapshot === 'object' ? r.snapshot : {};
    var q = function (t) { return '\u201c' + String(t == null ? '' : t) + '\u201d'; };
    var thread = function (list) {
      return (Array.isArray(list) ? list : []).map(function (x) { return (x.from === 'reporter' ? r.reporterName : r.reportedName) + ': ' + x.text; });
    };
    if (r.kind === 'dm') return { said: q(s.text), context: thread(s.thread).slice(0, -1), about: '' };
    if (r.kind === 'conversation') return { said: '', context: thread(s.thread), about: '' };
    if (r.kind === 'chat') {
      return { said: q(s.text), about: s.tour ? 'In the chat of ' + s.tour : '',
        context: (Array.isArray(s.context) ? s.context : []).map(function (x) { return x.author + ': ' + x.text; }) };
    }
    if (r.kind === 'flower') {
      return { said: s.text ? q(s.text) : '(no words)', context: [],
        about: 'A flower for ' + (s.to || 'someone') + (s.tour ? ' on ' + s.tour : '') };
    }
    if (r.kind === 'guest') {
      return { said: [s.first, s.last].filter(Boolean).join(' ') + (s.affiliation ? ' \u00b7 ' + s.affiliation : ''), context: [],
        about: s.tour ? 'On the guest list of ' + s.tour : '' };
    }
    if (r.kind === 'list') {
      var changed = (Array.isArray(s.changed) ? s.changed : []).filter(Boolean);
      return { said: q(s.text), about: [s.about, s.list].filter(Boolean).join(': '),
        context: [s.wrote && changed.length ? 'Written by ' + s.wrote + ', changed by ' + changed.join(', ') : ''].filter(Boolean)
          .concat((Array.isArray(s.subs) ? s.subs : []).map(function (x) { return String(x); })) };
    }
    if (r.kind === 'artist') {
      return { said: [s.name, s.handle ? '@' + s.handle : ''].filter(Boolean).join(' '),
        about: s.unclaimed ? 'A page nobody runs' : 'A page someone runs',
        context: [s.bio ? q(s.bio) : '', s.about ? 'About: ' + s.about : '', s.hasPhoto ? '(has a photo)' : ''].filter(Boolean) };
    }
    return { said: [s.name, s.handle ? '@' + s.handle : ''].filter(Boolean).join(' '), about: '',
      context: [s.tourRole, (s.roles || []).join(', '), s.bio ? q(s.bio) : '', s.hasPhoto ? '(has a photo)' : ''].filter(Boolean) };
  }
  var CPA_PAY_HOW = [
    { key: 'bank', label: 'Bank', nec: true },
    { key: 'zelle', label: 'Zelle', nec: true },
    { key: 'check', label: 'Check', nec: true },
    { key: 'cash', label: 'Cash', nec: true },
    { key: 'card', label: 'Card', nec: false },
    { key: 'paypal', label: 'PayPal', nec: false },
    { key: 'venmo', label: 'Venmo', nec: false },
    { key: 'cashapp', label: 'Cash App', nec: false }
  ];
  var CPA_HOW_WORDS = [
    [/zelle/i, 'zelle'], [/venmo/i, 'venmo'], [/paypal/i, 'paypal'], [/cash ?app|square cash/i, 'cashapp'],
    [/\bcheck\b|\bcheque\b/i, 'check'], [/wire|\bach\b|transfer|direct dep/i, 'bank']
  ];
  var CPA_TAX_TYPES = [
    { key: 'partnership', label: 'Partnership (Form 1065)' },
    { key: 'scorp', label: 'S corporation (Form 1120-S)' },
    { key: 'sole', label: 'Sole proprietor (Schedule C)' },
    { key: '', label: 'Not sure yet' }
  ];
  var CPA_1099_FORMS = [
    { key: 'NEC', label: '1099-NEC' }, { key: 'MISC', label: '1099-MISC' }, { key: 'K', label: '1099-K' }, { key: 'other', label: 'Other' }
  ];
  var CPA_NAME_MAX = 80, CPA_PAYER_MAX = 60, CPA_STATE_MAX = 20;
  var CPA_STATE_NAMES = {
    'ALABAMA': 'AL', 'ALASKA': 'AK', 'ARIZONA': 'AZ', 'ARKANSAS': 'AR', 'CALIFORNIA': 'CA', 'COLORADO': 'CO', 'CONNECTICUT': 'CT',
    'DELAWARE': 'DE', 'DISTRICT OF COLUMBIA': 'DC', 'WASHINGTON DC': 'DC', 'FLORIDA': 'FL', 'GEORGIA': 'GA', 'HAWAII': 'HI',
    'IDAHO': 'ID', 'ILLINOIS': 'IL', 'INDIANA': 'IN', 'IOWA': 'IA', 'KANSAS': 'KS', 'KENTUCKY': 'KY', 'LOUISIANA': 'LA',
    'MAINE': 'ME', 'MARYLAND': 'MD', 'MASSACHUSETTS': 'MA', 'MICHIGAN': 'MI', 'MINNESOTA': 'MN', 'MISSISSIPPI': 'MS',
    'MISSOURI': 'MO', 'MONTANA': 'MT', 'NEBRASKA': 'NE', 'NEVADA': 'NV', 'NEW HAMPSHIRE': 'NH', 'NEW JERSEY': 'NJ',
    'NEW MEXICO': 'NM', 'NEW YORK': 'NY', 'NORTH CAROLINA': 'NC', 'NORTH DAKOTA': 'ND', 'OHIO': 'OH', 'OKLAHOMA': 'OK',
    'OREGON': 'OR', 'PENNSYLVANIA': 'PA', 'RHODE ISLAND': 'RI', 'SOUTH CAROLINA': 'SC', 'SOUTH DAKOTA': 'SD', 'TENNESSEE': 'TN',
    'TEXAS': 'TX', 'UTAH': 'UT', 'VERMONT': 'VT', 'VIRGINIA': 'VA', 'WASHINGTON': 'WA', 'WEST VIRGINIA': 'WV', 'WISCONSIN': 'WI',
    'WYOMING': 'WY', 'PUERTO RICO': 'PR'
  };
  var CPA_HOME_COUNTRY = { 'USA': true, 'US': true, 'UNITED STATES': true, 'UNITED STATES OF AMERICA': true, 'CANADA': true };
  function cpaStateClean(v) {
    var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    if (!s) return '';
    var up = s.toUpperCase().replace(/\./g, '').trim();
    if (STATE_TZ[up]) return up;
    if (CPA_STATE_NAMES[up]) return CPA_STATE_NAMES[up];
    return s.slice(0, CPA_STATE_MAX).trim();
  }
  function cpaCityState(city) {
    var parts = String(city == null ? '' : city).split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    var tailOf = function (p) { return String(p || '').toUpperCase().replace(/\./g, '').replace(/\s+\d{5}(-\d{4})?$/, '').replace(/\s+/g, ' ').trim(); };
    if (parts.length < 2) return '';
    var tail = tailOf(parts[parts.length - 1]);
    if (CPA_HOME_COUNTRY[tail] && parts.length > 2) tail = tailOf(parts[parts.length - 2]);
    if (STATE_TZ[tail]) return tail;
    if (CPA_STATE_NAMES[tail]) return CPA_STATE_NAMES[tail];
    return '';
  }
  function cpaStateOf(show) {
    if (!isObj(show)) return '';
    return cpaStateClean(show.state) || cpaCityState(show.city);
  }
  function cpaPayHowGuess(x, doc) {
    if (!isObj(x)) return '';
    var words = [x.merchant, x.label, x.note].filter(function (w) { return typeof w === 'string' && w; }).join(' ');
    for (var i = 0; i < CPA_HOW_WORDS.length; i++) if (CPA_HOW_WORDS[i][0].test(words)) return CPA_HOW_WORDS[i][1];
    var acct = String(x.account == null ? '' : x.account).trim();
    var cards = isObj(doc) && isObj(doc.feedCards) ? doc.feedCards : {};
    var credit = !!acct && Object.keys(cards).some(function (k) {
      var c = cards[k];
      return isObj(c) && c.kind === 'credit' && String(c.name == null ? '' : c.name).trim() === acct;
    });
    return credit ? 'card' : '';
  }
  function cpaHowLabel(key) {
    var hit = CPA_PAY_HOW.filter(function (h) { return h.key === key; })[0];
    return hit ? hit.label : '';
  }
  function cpaMarkValue(field, v) {
    if (field === 'use') return v === 'business' || v === 'personal' ? v : undefined;
    if (field === 'how') return CPA_PAY_HOW.some(function (h) { return h.key === v; }) ? v : undefined;
    if (field === 'keep') return typeof v === 'boolean' ? v : undefined;
    return undefined;
  }
  var CPA_MARK_FIELDS = ['use', 'how', 'keep'];
  function cpaMarksOf(books) {
    var out = {}, when = {};
    (Array.isArray(books) ? books : []).forEach(function (b) {
      var d = isObj(b) && isObj(b.doc) ? b.doc : b;
      var marks = isObj(d) && isObj(d.cpaMarks) ? d.cpaMarks : null;
      if (!marks) return;
      Object.keys(marks).forEach(function (k) {
        var m = marks[k];
        if (!isObj(m) || !/^(charges|cashLog):./.test(k)) return;
        var at = num(m.at);
        CPA_MARK_FIELDS.forEach(function (f) {
          var v = cpaMarkValue(f, m[f]);
          if (v === undefined) return;
          var w = when[k] || (when[k] = {});
          if (w[f] != null && w[f] >= at) return;
          w[f] = at;
          (out[k] || (out[k] = {}))[f] = v;
        });
      });
    });
    return out;
  }
  function cpaMarkFields(doc, coll, x) {
    var out = { use: false, how: false, keep: false, any: false };
    if (!isObj(x) || (coll !== 'charges' && coll !== 'cashLog')) return out;
    var cat = x.category;
    if (cat === 'offdebt' || cat === 'card' || cat === 'loan') return out;
    if (coll === 'cashLog' && CASH_MOVES[cat]) return out;
    if (coll === 'charges' && x.accounted) return out;
    out.use = !!(isObj(doc) && doc.kind === 'offtour');
    out.how = coll === 'charges' && cat === 'crew';
    out.keep = !!cat && cat !== 'crew' && cat !== 'merch';
    out.any = out.use || out.how || out.keep;
    return out;
  }
  function cpaMarkWords(mark, fields) {
    if (!isObj(mark) || !isObj(fields)) return [];
    return [
      fields.use && mark.use === 'personal' ? 'Personal' : fields.use && mark.use === 'business' ? 'Business' : '',
      fields.how && mark.how ? cpaHowLabel(mark.how) : '',
      fields.keep && mark.keep === true ? 'Keeping' : ''
    ].filter(Boolean);
  }
  function cpaBusinessOf(doc) {
    var b = isObj(doc) && isObj(doc.cpa) && isObj(doc.cpa.business) ? doc.cpa.business : {};
    var type = typeof b.type === 'string' && CPA_TAX_TYPES.some(function (t) { return t.key && t.key === b.type; }) ? b.type : '';
    return { name: String(b.name == null ? '' : b.name).replace(/\s+/g, ' ').trim().slice(0, CPA_NAME_MAX), type: type, at: num(b.at) };
  }
  function cpaTaxTypeLabel(key) {
    var hit = CPA_TAX_TYPES.filter(function (t) { return t.key === key; })[0];
    return hit ? hit.label : 'Not sure yet';
  }
  function cpa1099Label(key) {
    var hit = CPA_1099_FORMS.filter(function (f) { return f.key === key; })[0];
    return hit ? hit.label : 'Other';
  }
  function cpaYearOf(doc, year) {
    var all = isObj(doc) && isObj(doc.cpa) && isObj(doc.cpa.years) ? doc.cpa.years : {};
    var y = isObj(all[String(year)]) ? all[String(year)] : {};
    var stock = function (v) { return typeof v === 'number' && isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null; };
    var got = rows(y.got1099).filter(function (x) { return num(x.amount) > 0; }).map(function (x) {
      var form = CPA_1099_FORMS.some(function (f) { return f.key === x.form; }) ? x.form : 'other';
      return { id: x.id, payer: String(x.payer == null ? '' : x.payer).replace(/\s+/g, ' ').trim().slice(0, CPA_PAYER_MAX),
        form: form, amount: Math.round(num(x.amount) * 100) / 100, at: num(x.at) };
    }).sort(function (a, b) { return a.payer.localeCompare(b.payer) || a.at - b.at; });
    return { stockStart: stock(y.stockStart), stockEnd: stock(y.stockEnd), stockAt: num(y.stockAt), got1099: got };
  }
  var CPA_LINES = [
    ['1a', '1a', 'Gross receipts'],
    ['2', '2', 'Cost of goods sold (Form 1125-A)'],
    ['7', '7', 'Other income', true],
    ['10', '10', 'Guaranteed payments to partners', true],
    ['11', '11', 'Repairs and maintenance'],
    ['13', '13', 'Rent', true],
    ['14', '14', 'Taxes and licenses'],
    ['15', '15', 'Interest', true],
    ['16a', '16a', 'Depreciation (Form 4562), or expensed at $2,500 or less per item', true],
    ['21-labor', '21', 'Other deductions: contract labor'],
    ['21-travel', '21', 'Other deductions: travel'],
    ['21-meals', '21', 'Other deductions: meals (full price; the CPA applies 50% or 80%)', true],
    ['21-fees', '21', 'Other deductions: commissions and fees'],
    ['21-legal', '21', 'Other deductions: legal and professional'],
    ['21-supplies', '21', 'Other deductions: supplies'],
    ['21-ads', '21', 'Other deductions: advertising'],
    ['21-shipping', '21', 'Other deductions: shipping and postage'],
    ['21-insurance', '21', 'Other deductions: insurance'],
    ['21-other', '21', 'Other deductions: other (by category, for the attached statement)', true],
    ['k13a', 'Sch. K 13a', 'Charitable contributions (separately stated)', true],
    ['partner', '', 'A partner’s own return (not a partnership line by default)', true],
    ['royalty', '', 'Royalties: CPA decides', true],
    ['advance', '', 'Advance: income or a loan, CPA decides', true],
    ['state-credit', '', 'State tax held back: a credit on that state’s return'],
    ['none', '', 'Not counted'],
    ['unsorted', '', 'Not sorted yet (no category)']
  ];
  var CPA_LINE_AT = {};
  CPA_LINES.forEach(function (l) { CPA_LINE_AT[l[0]] = l; });
  var CPA_ACCOUNT_MAP = [
    ['Guarantee', '4010', 'Performance Income: Guarantees', '1', '1a', '1a', false, 'Gross, before anything came off'],
    ['Back end', '4020', 'Performance Income: Back End', '1', '1a', '1a', false, ''],
    ['VIPs', '4030', 'VIP Income', '1', '1a', '1a', false, ''],
    ['Buyouts, Catering budget', '4040', 'Promoter Buyouts', '1', '1a', '1a', false, 'Crew’s part passes through'],
    ['Merch', '4100', 'Merchandise Sales', '1', '1a', '1a', false, 'Gross. Venue cut is 6110'],
    ['Misc income, other income', '4900', 'Other Tour Income', '6', '7', '5', true, ''],
    ['Royalties', '4950', 'Royalty Income', 'CPA', 'CPA', 'CPA', true, 'Not tour income'],
    ['Advance', '2100', 'Advances Received', 'CPA', 'CPA', 'CPA', true, 'Income or a loan'],
    ['Merch bill', '5010', 'Merchandise Purchases', '36, to 4', '2', '2', false, 'Forms carry Form 1125-A'],
    ['Venue merch cut', '6110', 'Venue Merch Fees', '10', '21', '20', false, ''],
    ['Card fees, Fees, Wire charges', '6120', 'Card and Bank Fees', '10', '21', '20', false, ''],
    ['Bus', '6210', 'Bus and Van Lease', '20a', '13', '11', true, 'A coach with driver may be travel'],
    ['Gas', '6220', 'Fuel, Tolls and Parking', '24a', '21', '20', false, 'Sch C line 9 on a band-owned vehicle'],
    ['Flights', '6230', 'Airfare', '24a', '21', '20', false, ''],
    ['Uber/Lyft', '6240', 'Rideshare and Taxis', '24a', '21', '20', false, ''],
    ['Transportation', '6250', 'Other Ground Transportation', '24a', '21', '20', false, ''],
    ['Hotels', '6310', 'Lodging', '24a', '21', '20', false, 'Receipt needed at any amount'],
    ['Food', '6410', 'Meals', '24b', '21', '20', true, 'Full price here. Your CPA applies any limit'],
    ['Crew', '6510', 'Crew Contract Labor', '11', '21', '20', false, 'If W-2: 26, 9, 8'],
    ['Per diems, inside Crew', '6520', 'Per Diems', 'CPA', 'CPA', 'CPA', true, 'Not split yet'],
    ['Members', '6600', 'Member Pay', 'See note', '10, or distribution', '7, or distribution', true, 'Sch C: a hired player is 11, an owner’s draw is no expense'],
    ['Production', '6710', 'Production and Backline Rental', '20a', '13', '11', true, ''],
    ['Supplies', '6720', 'Tour Supplies', '22', '21', '20', false, ''],
    ['Gear', '6730', 'Gear and Instruments', '22, or 13', '21, or 16a', '20, or 14', true, 'Big items: Gear and big buys'],
    ['Commission: Management', '6810', 'Commissions: Management', '10', '21', '20', false, ''],
    ['Commission: Booking agent', '6820', 'Commissions: Booking Agent', '10', '21', '20', false, ''],
    ['Commission: Lawyer', '6830', 'Legal Fees', '17', '21', '20', false, ''],
    ['Misc', '6900', 'Other Tour Expenses', '27b', '21', '20', true, ''],
    ['Marketing, added', '6910', 'Advertising and Marketing', '8', '21', '16', false, ''],
    ['Insurance, added', '6920', 'Insurance', '15', '21', '20', false, ''],
    ['Visas and permits, added', '6930', 'Licenses and Permits', '23', '14', '12', false, ''],
    ['Accounting, added', '6940', 'Legal and Professional', '17', '21', '20', false, ''],
    ['Shipping, added', '6950', 'Freight and Shipping', '27b', '21', '20', false, ''],
    ['Charity, added', '6960', 'Charitable Contributions', 'CPA', 'Sch K 13a', 'Sch K 12a', true, ''],
    ['Studio', '7100', 'Studio and Recording', '27b', '21', '20', true, 'Not a tour cost'],
    ['Monthly utilities', '7200', 'Off Tour Utilities', 'CPA', 'CPA', 'CPA', true, 'Not a tour cost'],
    ['Interest charges', '7300', 'Interest Expense', '16b', '15', '13', true, ''],
    ['Loan', '2500', 'Loans Payable', 'None', 'None', 'None', false, 'Principal is no cost'],
    ['Credit card', '2400', 'Credit Cards Payable', 'None', 'None', 'None', false, 'The charges are the cost, the bill is not'],
    ['Merch tips', '2200', 'Tips Payable', 'None', 'None', 'None', false, 'Passes through'],
    ['Sales tax', '2300', 'Sales Tax Payable', 'None', 'None', 'None', false, 'Memo today'],
    ['Tax withheld', '1300', 'Nonresident Tax Withheld', 'None', 'None', 'None', false, 'A prepayment, a credit on the return where it was held back'],
    ['Off Tour Debt', 'None', 'Not counted', 'None', 'None', 'None', false, 'A copy of a line counted elsewhere'],
    ['Reimbursements, Day by day', 'By word', 'Read from the words', '', '', '', false, '']
  ];
  var CPA_ACCOUNT_AT = {};
  CPA_ACCOUNT_MAP.forEach(function (a) { CPA_ACCOUNT_AT[a[1]] = a; });
  var CPA_IN_ACCOUNT = { guarantee: '4010', 'income:guarantee': '4010', backend: '4020', vip: '4030', buyouts: '4040', catering: '4040', merch: '4100', 'income:merch': '4100',
    'income:royalties': '4950', 'income:advance': '2100' };
  var CPA_OUT_ACCOUNT = { merch: '5010', merchCut: '6110', 'x-venue-merch': '6110', merchFees: '6120', 'offTop:fee': '6120', 'x-fees': '6120', 'x-card-fees': '6120', 'x-wire-charges': '6120',
    bus: '6210', gas: '6220', flights: '6230', rideshare: '6240', transport: '6250', hotels: '6310', food: '6410', crew: '6510', members: '6600', production: '6710', supplies: '6720',
    'x-gear': '6730', 'offTop:mgmt': '6810', 'offTop:agent': '6820', misc: '6900', 'x-marketing': '6910', 'x-insurance': '6920', 'x-visas-and-permits': '6930', 'x-accounting': '6940',
    'x-shipping': '6950', 'x-charity': '6960', studio: '7100', utilities: '7200', interest: '7300', loan: '2500', card: '2400', merchTips: '2200', salesTax: '2300', buyouts: '4040', taxWithheld: '1300' };
  var CPA_LINE_ACCOUNT = { '2': '5010', '7': '4900', '10': '6600', '13': '6710', '14': '6930', '15': '7300', '16a': '6730', '21-labor': '6510', '21-meals': '6410', '21-fees': '6120',
    '21-legal': '6940', '21-supplies': '6720', '21-ads': '6910', '21-shipping': '6950', '21-insurance': '6920', '21-other': '6900', k13a: '6960', royalty: '4950', advance: '2100', 'state-credit': '1300' };
  var CPA_TRAVEL_WORDS = [[/\b(parking|tolls?|fuel|gas)\b/i, '6220'], [/\bflights?\b/i, '6230'], [/\b(uber|lyft|taxi)\b/i, '6240'], [/\b(hotel|airbnb)\b/i, '6310']];
  var CPA_COMMISSION_WORDS = [[/\b(lawyers?|attorneys?|legal)\b/i, '6830'], [/\b(agents?|agency|booking)\b/i, '6820'], [/\b(managers?|management|mgmt)\b/i, '6810']];
  function cpaAccountOf(r) {
    var x = isObj(r) ? r : {}, cat = String(x.catKey || ''), words = [x.category, x.who, x.what].filter(Boolean).join(' ');
    var byWords = function (list) { for (var i = 0; i < list.length; i++) if (list[i][0].test(words)) return list[i][1]; return ''; };
    var has = function (m, k) { return Object.prototype.hasOwnProperty.call(m, k); };
    var no = '';
    if (x.kind === 'income') no = has(CPA_IN_ACCOUNT, cat) ? CPA_IN_ACCOUNT[cat] : '4900';
    else if (x.kind === 'tax held back') no = '1300';
    else if (x.line === '10') no = '6600';
    else if (x.line === '16a') no = '6730';
    else if (cat === 'commission' || /^offTop:(agent|mgmt)$/.test(cat)) no = has(CPA_OUT_ACCOUNT, cat) ? CPA_OUT_ACCOUNT[cat] : byWords(CPA_COMMISSION_WORDS);
    else if (has(CPA_OUT_ACCOUNT, cat)) no = CPA_OUT_ACCOUNT[cat];
    else if (x.kind === 'not counted' || x.kind === 'personal') no = 'None';
    else if (x.line === '21-travel') no = byWords(CPA_TRAVEL_WORDS);
    else if (has(CPA_LINE_ACCOUNT, String(x.line))) no = CPA_LINE_ACCOUNT[x.line];
    var fell = !no, a = CPA_ACCOUNT_AT[no || '6900'];
    return { no: a[1], name: a[2], cpa: fell || !!a[6] };
  }
  var CPA_CATEGORY_LINES = {
    bus: '13', food: '21-meals', gas: '21-travel', hotels: '21-travel', flights: '21-travel', rideshare: '21-travel',
    transport: '21-travel', production: '13', studio: '21-other', supplies: '21-supplies', interest: '15', merch: '2',
    commission: '21-fees', misc: '21-other', utilities: 'partner', crew: '21-labor', members: '10',
    card: 'none', offdebt: 'none', loan: 'none', merchTips: 'none', reimbursements: '', dayByDay: ''
  };
  var CPA_WORD_LINES = [
    [/\b(cpas?|accountants?|accounting|bookkeep\w*|tax prep\w*|lawyers?|attorneys?|legal)\b/i, '21-legal'],
    [/venue.?merch|merch.?cut/i, '21-fees'],
    [/\b(fees?|wire|bank charge|processing|commission|agent|management)\b/i, '21-fees'],
    [/\b(food|meals?|lunch|dinner|breakfast|catering|per ?diem|groceries)\b/i, '21-meals'],
    [/\b(parking|tolls?|laundry|fuel|gas|uber|lyft|taxi|hotel|airbnb|flights?)\b/i, '21-travel'],
    [/\b(repairs?|maintenance)\b/i, '11'],
    [/\b(rent|rental|lease|backline|storage)\b/i, '13'],
    [/\b(licen[cs]es?|permits?|registration|visas?|carnet)\b/i, '14'],
    [/\binsurance\b/i, '21-insurance'],
    [/\b(ship\w*|postage|freight|fedex|ups|usps)\b/i, '21-shipping'],
    [/\b(marketing|advert\w*|promo\w*|media|ads?|publicity)\b/i, '21-ads'],
    [/\b(charit\w*|donations?)\b/i, 'k13a'],
    [/\b(gear|instruments?|equipment|strings|drums?|guitars?|cables?)\b/i, '21-supplies'],
    [/\bmerch\b/i, '2'],
    [/\b(gym|fitness|wardrobe|clothing|grooming)\b/i, '21-other']
  ];
  var CPA_OFTEN_PERSONAL = /\b(gym|fitness|wardrobe|clothing|grooming)\b/i;
  var CPA_NEC_MIN = { '2025': 600, 'default': 2000 };
  var CPA_BIG_BUY = 250000;
  var CPA_LATE_START = 30;
  var CPA_NOT_GEAR = { crew: true, members: true, bus: true, hotels: true, flights: true, merch: true, commission: true,
    utilities: true, offdebt: true, card: true, loan: true };
  function cpaCents(v) { return Math.round(num(v) * 100); }
  function cpaDollars(c) { return Math.round(num(c)) / 100; }
  function cpaLineInfo(key) {
    var l = CPA_LINE_AT[key] || CPA_LINE_AT['21-other'];
    return { key: l[0], line: l[1], label: l[2], cpa: !!l[3] };
  }
  function cpaWordsLine(text) {
    var t = String(text == null ? '' : text);
    if (!t.trim()) return '';
    for (var i = 0; i < CPA_WORD_LINES.length; i++) if (CPA_WORD_LINES[i][0].test(t)) return CPA_WORD_LINES[i][1];
    return '';
  }
  function cpaTaxLine(catKey, label, x) {
    var k = typeof catKey === 'string' ? catKey : '';
    var fixed = Object.prototype.hasOwnProperty.call(CPA_CATEGORY_LINES, k) ? CPA_CATEGORY_LINES[k] : '';
    var words = String(label == null ? '' : label);
    var keyWords = k.indexOf('x-') === 0 ? k.slice(2).replace(/[^a-z0-9]+/gi, ' ') : '';
    var out = cpaLineInfo(fixed || cpaWordsLine(words) || cpaWordsLine(keyWords) || '21-other');
    out.note = '';
    if (!fixed && CPA_OFTEN_PERSONAL.test(words + ' ' + keyWords)) { out.cpa = true; out.note = 'CPA decides: often personal'; }
    return out;
  }
  function cpaPage1(key) {
    var l = CPA_LINE_AT[key];
    return !!l && /^\d/.test(l[1]);
  }
  function cpaLineText(key) {
    var l = cpaLineInfo(key);
    return (l.line ? (/^\d/.test(l.line) ? 'Line ' + l.line : l.line) + ' ' : '') + l.label;
  }
  function cpaDay(v) {
    if (typeof v === 'number') return isFinite(v) && v > 0 ? ymd(new Date(v)) : '';
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return parseDay(s) ? s : '';
    var t = Date.parse(s.replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1'));
    if (isFinite(t)) return ymd(new Date(t));
    return parseDay(s.slice(0, 10)) ? s.slice(0, 10) : '';
  }
  function cpaSettleDollars(v) {
    var m = /\$\s?([0-9][0-9,]*(?:\.[0-9]+)?)/.exec(String(v == null ? '' : v));
    if (!m) return null;
    var n = parseFloat(m[1].replace(/,/g, ''));
    return isFinite(n) ? Math.round(n * 100) / 100 : null;
  }
  function cpaSettlement(show) {
    var out = { gross: null, cut: null, fees: null, tax: null };
    (show && Array.isArray(show.settlementNotes) ? show.settlementNotes : []).forEach(function (n) {
      if (!isObj(n)) return;
      var lab = String(n.label == null ? '' : n.label).trim().toLowerCase();
      var k = /^gross merch\b/.test(lab) ? 'gross' : /^venue merch cut\b/.test(lab) ? 'cut' : /^card fees?\b/.test(lab) ? 'fees' : /^sales tax\b/.test(lab) ? 'tax' : '';
      var v = k ? cpaSettleDollars(n.value) : null;
      if (k && v != null && out[k] == null) out[k] = v;
    });
    return out;
  }
  function cpaYears(books, today, moneyOnly) {
    var seen = {};
    var add = function (v) { var d = cpaDay(v); if (d) seen[d.slice(0, 4)] = true; };
    (Array.isArray(books) ? books : []).forEach(function (b) {
      var d = isObj(b) && isObj(b.doc) ? b.doc : b;
      if (!isObj(d) || d.deletedAt) return;
      ['charges', 'cashLog', 'extras', 'otherIncome', 'merchToSort'].forEach(function (k) { rows(d[k]).forEach(function (x) { add(x.date); }); });
      rows(d.shows).forEach(function (s) { add(s.date); add(s.guaranteeReceivedAt); add(s.merchReceivedAt); });
      rows(d.debts).forEach(function (x) { add(x.cutoff); });
    });
    if (!moneyOnly) seen[(parseDay(today) ? today : ymd(new Date())).slice(0, 4)] = true;
    return Object.keys(seen).filter(function (y) { return /^\d{4}$/.test(y); }).sort().reverse();
  }
  function cpaPersonKey(p) {
    var e = String(p && p.email || '').trim().toLowerCase();
    return e ? 'e:' + e : crewKey(p && p.name);
  }
  function cpaPeopleKeys(rowsOf, listed) {
    var par = {}, mails = {};
    var find = function (k) {
      if (!(k in par)) par[k] = k;
      while (par[k] !== k) { par[k] = par[par[k]]; k = par[k]; }
      return k;
    };
    var mailOf = function (r) { return String(r.personKey || '').indexOf('e:') === 0 ? r.personKey : ''; };
    rowsOf.concat(listed || []).forEach(function (r) {
      if (r.personKey === 'noname' || !r.nameKey) return;
      var m = mails[r.nameKey] || (mails[r.nameKey] = {});
      if (mailOf(r)) m[mailOf(r)] = true;
    });
    rowsOf.forEach(function (r) {
      if (r.personKey === 'noname' || !r.nameKey) return;
      var e = mailOf(r), n = find(r.nameKey);
      if (e && Object.keys(mails[r.nameKey]).length === 1) { var a = find(e); if (a !== n) par[n] = a; }
    });
    var keyOf = function (r) {
      if (r.personKey === 'noname') return 'noname';
      var e = mailOf(r);
      return find(e || r.nameKey || r.personKey || 'noname');
    };
    keyOf.shared = function (r) {
      return r.personKey !== 'noname' && !mailOf(r) && !!r.nameKey && Object.keys(mails[r.nameKey] || {}).length > 1;
    };
    return keyOf;
  }
  function cpaNeedsReceipt(r) {
    return (r.kind === 'expense' || r.kind === 'merch cost') && !r.e2 && r.line !== '10' && r.line !== '21-labor' && (r.catKey === 'hotels' || -r.cents >= 7500);
  }
  function cpaPayersOf(rows) {
    var payers = [], payerAt = {};
    var payerOf = function (r) {
      var name = String(r.payer || r.who || 'Other'), city = r.coll === 'shows' && name !== 'Booking agency' ? String(r.city || '').trim() : '';
      var k = name.toLowerCase() + '|' + city.toLowerCase();
      if (!(k in payerAt)) { payerAt[k] = payers.length; payers.push({ payer: name, city: city, gross: 0, off: 0, n: 0, got: [] }); }
      return payers[payerAt[k]];
    };
    rows.forEach(function (r) {
      if (r.kind === 'income') { var p = payerOf(r); p.gross += r.cents; p.n += 1; }
    });
    rows.forEach(function (r) {
      if ((r.e2 || r.kind === 'tax held back') && r.payer) payerOf(r).off += -r.cents;
    });
    return payers;
  }
  function cpaAccountsOf(rows) {
    var accounts = [], acctAt = {};
    rows.forEach(function (r) {
      var k = r.account || 'No account (show money, typed totals)';
      if (!(k in acctAt)) { acctAt[k] = accounts.length; accounts.push({ account: k, inc: 0, outc: 0, n: 0, first: '', last: '' }); }
      var a = accounts[acctAt[k]];
      if (r.kind === 'not counted' && r.cents > 0) { a.inc += r.cents; a.outc += r.cents; }
      else if (r.cents >= 0) a.inc += r.cents; else a.outc -= r.cents;
      a.n += 1;
      if (!a.first || r.date < a.first) a.first = r.date;
      if (!a.last || r.date > a.last) a.last = r.date;
    });
    return accounts.sort(function (a, b) { return a.account.localeCompare(b.account); });
  }
  function cpaLedger(input) {
    var inp = isObj(input) ? input : {};
    var Y = /^\d{4}$/.test(String(inp.year == null ? '' : inp.year)) ? String(inp.year) : '';
    var artist = String(inp.artist == null ? '' : inp.artist).replace(/\s+/g, ' ').trim();
    var today = parseDay(inp.today) ? inp.today : ymd(new Date());
    var inY = function (d) { return !!Y && !!d && !!parseDay(d) && d.slice(0, 4) === Y; };
    var C = cpaCents;
    var bookStart = function (doc) { return tourStart(doc) || studioDays(doc)[0] || (isPnlBook(doc) ? pnlEnds(doc).from : '') || ''; };
    var tours = (Array.isArray(inp.tours) ? inp.tours : []).filter(function (b) {
      return isObj(b) && isObj(b.doc) && !b.doc.deletedAt && b.doc.kind !== 'offtour' && (!isPnlDoc(b.doc) || isPnlBook(b.doc));
    }).map(function (b) {
      return { id: String(b.id == null ? '' : b.id), doc: b.doc, kind: 'tour',
        name: isStudioDoc(b.doc) ? studioBookName(b.doc) : isPnlBook(b.doc) ? (pnlBookName(b.doc.name) || 'Untitled') + ' (P&L)'
          : String(b.doc.name || '').replace(/\s+/g, ' ').trim() || 'Untitled tour',
        first: bookStart(b.doc) };
    }).sort(function (a, b) { return (a.first || '9999').localeCompare(b.first || '9999') || a.id.localeCompare(b.id); });
    var off = isObj(inp.off) && isObj(inp.off.doc) && !inp.off.doc.deletedAt
      ? { id: String(inp.off.id == null ? 'off' : inp.off.id), doc: inp.off.doc, kind: 'off', name: 'Off Tour' } : null;
    var books = tours.concat(off ? [off] : []);
    var spans = (Array.isArray(inp.spans) ? inp.spans : []).filter(function (s) { return isObj(s) && !!parseDay(String(s.first || '')); });
    var marks = cpaMarksOf(books);
    var biz = cpaBusinessOf(off ? off.doc : null), yr = cpaYearOf(off ? off.doc : null, Y);
    var out = [], nc = [], open = [], counted = {}, usedOrig = {}, catNames = {};
    var rec = { A: 0, B: 0, C: 0, D: 0, E2: 0, I: 0, N: 0, P: 0, Q: 0, R: 0 }, dWhy = {};
    var gChecks = [], netOnly = [], showList = [], parked = [], skipped = [];
    var tally = function (d, o) { if (!inY(d)) return; Object.keys(o).forEach(function (k) { rec[k] += o[k]; }); };
    var ROW = { date: '', who: '', what: '', cents: 0, bankId: '', account: '', category: '', catKey: '', line: '', kind: '', book: '',
      showDate: '', city: '', state: '', person: '', group: '', how: '', howSaved: false, hint: '', receipt: 'no', note: '', src: '',
      lineSrc: '', payer: '', bookId: '', coll: '', personKey: '', nameKey: '', title: '', e2: false, keep: false, reason: '', where: '', order: 'D',
      reimb: false, use: '', during: null };
    function cpaPut(p) {
      if (!inY(p.date)) return null;
      if (p.at === 'open') {
        open.push({ what: p.what, date: p.date, cents: p.cents, book: p.book || '', todo: p.todo || '', src: p.src || '', only: !!p.only });
        return null;
      }
      var r = {};
      Object.keys(ROW).forEach(function (k) { r[k] = p[k] !== undefined ? p[k] : ROW[k]; });
      if (!r.lineSrc) r.lineSrc = r.src;
      if (p.at === 'personal') { r.kind = 'personal'; r.line = 'none'; }
      else if (p.at === 'move' || p.at === 'record') { r.kind = 'not counted'; r.line = 'none'; }
      var li = cpaLineInfo(r.line || 'none');
      r.lineNo = li.line; r.lineLabel = li.label; r.lineCpa = li.cpa;
      if (p.at !== 'record') out.push(r);
      if (p.at !== 'row') nc.push(r);
      return r;
    }
    function cpaCatName(book, key) {
      var m = catNames[book.id] || (catNames[book.id] = offCatLabels(book.doc));
      if (!key) return 'No category yet';
      return m[key] || (key.indexOf('x-') === 0 ? extraCatLabel(key) : key);
    }
    function cpaLabelFor(book, coll, x) {
      var line = coll === 'charges' || coll === 'cashLog';
      if (book.kind === 'tour') {
        if (line && off && homeBill(book.doc, x)) return { book: 'Off Tour', note: 'a home bill filed on ' + book.name };
        return { book: book.name };
      }
      if (royaltyIncome(x) || (line && homeBill(book.doc, x))) return { book: 'Off Tour' };
      var d = cpaDay(x && x.date);
      var hit = spans.filter(function (s) { return d >= s.first && d <= String(s.last || s.first); })[0];
      if (!hit) return { book: 'Off Tour' };
      var nm = String(hit.name || '').trim() || 'Untitled tour';
      return { book: hit.own ? nm : nm + ' (from tour history)', note: 'on the Off Tour book, dated during ' + nm, during: { name: nm, own: !!hit.own } };
    }
    function cpaShowOf(book, d) {
      if (book.kind !== 'tour') return {};
      var s = showsNear(book.doc, d, 0)[0];
      return s ? { showDate: s.date, city: String(s.city || '').trim(), state: cpaStateOf(s) } : {};
    }
    function cpaOriginalOf(x, k) {
      if (!off) return null;
      var oc = isObj(off.doc.charges) ? off.doc.charges : {};
      if (isObj(oc[k]) && oc[k].category !== 'offdebt') return oc[k];
      var day = cpaDay(x.date), amt = C(x.amount), imp = String(x.importId || ''), mer = String(x.merchant || '');
      if (!imp) return null;
      var hit = Object.keys(oc).sort().filter(function (j) {
        var o = oc[j];
        return isObj(o) && !usedOrig[j] && o.category !== 'offdebt' && String(o.importId || '') === imp && cpaDay(o.date) === day &&
          C(o.amount) === amt && String(o.merchant || '') === mer;
      })[0];
      if (!hit) return null;
      usedOrig[hit] = true;
      return oc[hit];
    }
    var firstDayOf = function (book) {
      if (book.kind === 'tour') {
        var a = bookStart(book.doc), r = parseDay(book.doc.rehearsalStart) ? book.doc.rehearsalStart : '';
        return a && r ? (r < a ? r : a) : a || r || cpaDay(book.doc.createdAt);
      }
      var y0 = bookYears(book.doc)[0] || '';
      var from = book.doc.offFrom == null ? cpaDay(book.doc.createdAt) : book.doc.offFrom;
      return parseDay(from) && String(from).slice(0, 4) === y0 ? from : y0 ? y0 + '-01-01' : '';
    };
    books.forEach(function (book) {
      ['charges', 'cashLog'].forEach(function (coll) {
        var map = isObj(book.doc[coll]) ? book.doc[coll] : {};
        Object.keys(map).sort().forEach(function (k) {
          var x = map[k];
          if (!isObj(x)) return;
          var d = cpaDay(x.date);
          var noDay = !d && isPnlBook(book.doc) && (coll === 'cashLog' || x.manual === true);
          if (noDay) d = firstDayOf(book);
          if (!inY(d)) return;
          var amt = C(x.amount), m = marks[coll + ':' + k] || {}, cat = typeof x.category === 'string' ? x.category : '';
          var bank = coll === 'charges' && k.charAt(0) === 'p' && !x.manual && /^(review|cards)-/.test(String(x.importId || '')) ? k.slice(1) : '';
          var lab = cpaLabelFor(book, coll, x), nm = cpaCatName(book, cat);
          var who = String(x.merchant || x.label || x.note || '').replace(/\s+/g, ' ').trim();
          var note = String(x.note || '').replace(/\s+/g, ' ').trim();
          var base = Object.assign({ date: d, who: who || nm, what: coll === 'cashLog' ? 'Merch cash' + (note && note !== who ? ': ' + note : '') : note !== who ? note : '',
            bankId: bank, account: coll === 'cashLog' ? 'Merch cash' : String(x.account || '').trim() || (x.cash ? 'Cash' : 'Logged by hand'),
            catKey: cat, category: nm, book: lab.book, note: noDay ? 'logged with no date' : lab.note || '', during: lab.during || null, src: book.id + ':' + coll + ':' + k,
            bookId: book.id, coll: coll, use: m.use || '' }, cpaShowOf(book, d));
          var as = function (o) { return Object.assign({}, base, o); };
          if (noDay) cpaPut({ at: 'open', what: 'an expense logged with no date (' + nm + ')', date: d, cents: amt, book: lab.book,
            todo: 'Tell your CPA when it was paid, or give it its day in Greenroom', src: base.src });
          if (cat === 'offdebt') {
            var orig = cpaOriginalOf(x, k);
            tally(d, { A: amt, B: amt });
            cpaPut(as({ at: 'record', cents: -amt, order: 'B', reason: 'Off Tour Debt copy',
              where: orig ? 'paid on ' + (String(x.account || '').trim() || 'the ' + book.name + ' card') + ', counted under ' + cpaLabelFor(off, 'charges', orig).book
                : 'not counted anywhere: no line for it on the Off Tour book' }));
            if (!orig) cpaPut({ at: 'open', what: 'Off Tour Debt copy with no line on the Off Tour book', date: d, cents: amt, book: book.name,
              todo: 'Find the charge on the Off Tour book, or tell your CPA it was a cost', src: base.src });
            return;
          }
          if (coll === 'charges' && x.accounted) {
            tally(d, { A: amt, D: amt }); dWhy['already accounted for'] = (dWhy['already accounted for'] || 0) + (inY(d) ? amt : 0);
            cpaPut(as({ at: 'record', cents: -amt, reason: 'already accounted for', where: 'its money is already in the books another way' }));
            return;
          }
          if (coll === 'cashLog' && CASH_MOVES[cat]) {
            tally(d, { A: amt, D: amt }); dWhy['merch cash moved'] = (dWhy['merch cash moved'] || 0) + amt;
            cpaPut(as({ at: 'move', cents: -amt, reason: cat === 'deposit' ? 'merch cash put in the bank' : 'merch cash handed off',
              where: 'the band’s own money moving, not a cost' }));
            return;
          }
          if (bank && counted[bank]) {
            tally(d, { A: amt, D: amt }); dWhy['the same bank line twice'] = (dWhy['the same bank line twice'] || 0) + amt;
            cpaPut(as({ at: 'record', cents: -amt, reason: 'the same bank line is also on ' + counted[bank], where: 'counted once, on ' + counted[bank] }));
            cpaPut({ at: 'open', what: 'the same bank line is on two books', date: d, cents: amt, book: lab.book, todo: 'Take it off one of the two books', src: base.src });
            return;
          }
          if (bank) counted[bank] = lab.book;
          if (cat === 'card') {
            tally(d, { A: amt, C: amt });
            cpaPut(as({ at: 'move', cents: -amt, order: 'C', reason: 'card bill payment', where: 'money moved to pay a card; its charges are counted one by one' }));
            return;
          }
          if (cat === 'loan') {
            tally(d, { A: amt, D: amt }); dWhy['loan payments (principal)'] = (dWhy['loan payments (principal)'] || 0) + amt;
            cpaPut(as({ at: 'move', cents: -amt, reason: 'loan payment (principal)', where: 'paying back money borrowed is not a cost' }));
            cpaPut({ at: 'open', what: 'a loan payment: tell your CPA how much of it was interest', date: d, cents: amt, book: lab.book,
              todo: 'The interest part goes on line 15', src: base.src });
            return;
          }
          if (cat === 'merchTips') {
            tally(d, { A: amt, D: amt }); dWhy['merch tips paid out'] = (dWhy['merch tips paid out'] || 0) + amt;
            cpaPut(as({ at: 'move', cents: -amt, reason: 'merch tips paid out: the merch person’s', where: 'tips were never the band’s income' }));
            return;
          }
          if (book.kind === 'off' && m.use === 'personal') {
            tally(d, { A: amt, D: amt }); dWhy['marked Personal'] = (dWhy['marked Personal'] || 0) + amt;
            cpaPut(as({ at: 'personal', cents: -amt, reason: 'marked Personal', where: 'a personal cost, kept off the business’s books' }));
            return;
          }
          tally(d, { A: amt });
          if (!cat) {
            cpaPut(as({ at: 'row', kind: 'expense', cents: -amt, line: 'unsorted' }));
            cpaPut({ at: 'open', what: 'a line with no category yet', date: d, cents: amt, book: lab.book, todo: 'Pick its category in Greenroom', src: base.src });
            return;
          }
          if (cat === 'crew' || pnlPeopleCats(book.doc)[cat]) {
            var sh = crewShares(book.doc, x), sum = 0, list = [];
            sh.shares.forEach(function (s) { var c = C(s.amount); list.push({ id: s.crewId, p: s.person, c: c }); sum += c; });
            if (sum > amt && list.length) { list[list.length - 1].c -= sum - amt; sum = amt; }
            var how = coll === 'cashLog' ? 'cash' : cpaMarkValue('how', m.how) || '';
            var hint = coll === 'cashLog' ? '' : cpaPayHowGuess(x, book.doc);
            list.forEach(function (q) {
              var p = q.p, name = String(p.name || '').replace(/\s+/g, ' ').trim() || 'No name yet', lk = pnlListOf(book.doc, q.id);
              var mem = lk === 'crew' && isMember(p);
              cpaPut(as({ at: 'row', kind: 'expense', cents: -q.c, line: mem ? '10' : '21-labor', src: base.src + ':' + q.id, lineSrc: base.src,
                what: 'Pay to ' + name, category: lk !== 'crew' ? cpaCatName(book, lk) : mem ? 'Members' : 'Crew', person: name, personKey: cpaPersonKey(p), nameKey: crewKey(name),
                title: String(p.title || '').trim(), group: isHelper(p) ? 'Not on the tour' : mem ? 'Partner' : 'Crew',
                how: how, howSaved: !!how, hint: hint }));
            });
            var loose = amt - sum, onList = cat !== 'crew';
            if (loose !== 0 || !list.length) {
              cpaPut(as({ at: 'row', kind: 'expense', cents: -loose, line: '21-labor', src: base.src + ':loose', lineSrc: base.src,
                what: 'Pay with no name on it', category: onList ? nm : 'Crew', person: 'No name yet', personKey: 'noname', group: 'Crew',
                how: how, howSaved: !!how, hint: hint }));
              if (loose > 0) cpaPut({ at: 'open', what: (onList ? nm + ' pay' : 'crew pay') + ' with no name on it', date: d, cents: loose, book: lab.book,
                todo: onList ? 'Tell your CPA who it paid' : 'Say who it paid in Greenroom (swipe it, Who)', src: base.src });
            }
            return;
          }
          cpaPut(as({ at: 'row', kind: cat === 'merch' ? 'merch cost' : 'expense', cents: -amt, keep: m.keep === true && cat !== 'merch',
            line: cat === 'merch' ? '2' : m.keep === true ? '16a' : cpaTaxLine(cat, nm).key }));
        });
      });
    });
    books.forEach(function (book) {
      var map = isObj(book.doc.extras) ? book.doc.extras : {};
      Object.keys(map).sort().forEach(function (k) {
        var x = map[k];
        if (!isObj(x)) return;
        var d = cpaDay(x.date);
        if (!inY(d)) return;
        var amt = C(x.amount), lab = cpaLabelFor(book, 'extras', x), label = String(x.label || '').replace(/\s+/g, ' ').trim();
        tally(d, { A: amt });
        cpaPut(Object.assign({ at: 'row', kind: 'expense', date: d, cents: -amt, who: label || 'Day by day', what: 'Day by day', account: 'Logged by hand',
          catKey: 'dayByDay', category: 'Day by day', line: cpaTaxLine('dayByDay', label).key, book: lab.book, note: lab.note || '',
          during: lab.during || null, src: book.id + ':extras:' + k, bookId: book.id, coll: 'extras' }, cpaShowOf(book, d)));
      });
    });
    books.forEach(function (book) {
      var exp = isObj(book.doc.expenses) ? book.doc.expenses : {};
      var first = firstDayOf(book);
      if (!inY(first)) return;
      Object.keys(exp).sort().forEach(function (k) {
        var paid = C(isObj(exp[k]) ? exp[k].paid : 0);
        if (!(paid > 0)) return;
        var nm = cpaCatName(book, k);
        var base = { date: first, who: 'Typed total', what: nm + ': a total typed in with no date', account: 'Typed in', catKey: k, category: nm,
          book: book.kind === 'tour' ? book.name : 'Off Tour', src: book.id + ':expenses:' + k, bookId: book.id, coll: 'expenses' };
        if (k === 'card') {
          tally(first, { A: paid, C: paid });
          cpaPut(Object.assign({}, base, { at: 'record', cents: -paid, order: 'C', reason: 'card balance typed in', where: 'its charges are counted one by one, where they were filed' }));
          return;
        }
        if (CPA_CATEGORY_LINES[k] === 'none' || k === 'loan') {
          var why = k === 'loan' ? 'loan payments (principal)' : 'typed totals that are not a cost';
          tally(first, { A: paid, D: paid }); dWhy[why] = (dWhy[why] || 0) + paid;
          cpaPut(Object.assign({}, base, { at: 'move', cents: -paid, reason: k === 'loan' ? 'loan payment (principal)' : 'not a cost', where: 'not a cost of the business' }));
          return;
        }
        tally(first, { A: paid });
        var payLine = k === 'crew' || !!pnlPeopleCats(book.doc)[k];
        cpaPut(Object.assign({}, base, { at: 'row', kind: k === 'merch' ? 'merch cost' : 'expense', cents: -paid, note: 'a total typed in with no date',
          line: payLine ? '21-labor' : cpaTaxLine(k, nm).key, person: payLine ? 'No name yet' : '', personKey: payLine ? 'noname' : '',
          group: payLine ? 'Crew' : '' }));
        cpaPut({ at: 'open', what: 'a total typed in with no date (' + nm + ')', date: first, cents: paid, book: base.book,
          todo: 'Tell your CPA when it was paid', src: base.src });
      });
    });
    books.forEach(function (book) {
      var first = book.kind === 'tour' ? book.first || cpaDay(book.doc.createdAt) : cpaDay(book.doc.offFrom) || cpaDay(book.doc.createdAt);
      cardDebts(book.doc).forEach(function (card) {
        var cut = cpaDay(card.cutoff) || first;
        var nmCard = String(card.label || (isObj(card.feed) && card.feed.name) || 'Card').trim();
        var srcC = book.id + ':debts:' + card.id;
        if (book.kind !== 'tour') {
          cpaPut({ at: 'open', what: 'a card balance carried into the Off Tour book (' + nmCard + '): not counted', date: cut, cents: C(card.amount), book: 'Off Tour',
            todo: 'Its charges count one by one where they were filed', src: srcC, only: true });
          return;
        }
        var base = { date: cut, who: nmCard, account: isObj(card.feed) && card.feed.name ? String(card.feed.name) : nmCard, book: book.name, bookId: book.id, coll: 'debts' };
        if (inY(cut)) {
          var s = cardSummary(card, book.doc), bd = isObj(card.breakdown) ? card.breakdown : {};
          TYPED_CATEGORIES.forEach(function (c) {
            var v = C(bd[c.key]);
            if (!(v > 0)) return;
            tally(cut, { A: v });
            cpaPut(Object.assign({}, base, { at: 'row', kind: c.key === 'merch' ? 'merch cost' : 'expense', cents: -v, what: 'Typed into a card balance carried in',
              catKey: c.key, category: cpaCatName(book, c.key), line: c.key === 'crew' ? '21-labor' : cpaTaxLine(c.key, c.label).key,
              note: 'typed into a card balance carried in', src: srcC + ':' + c.key, person: c.key === 'crew' ? 'No name yet' : '',
              personKey: c.key === 'crew' ? 'noname' : '', group: c.key === 'crew' ? 'Crew' : '' }));
          });
          var rem = C(s.remainder);
          if (rem > 0) {
            tally(cut, { A: rem, C: rem });
            cpaPut(Object.assign({}, base, { at: 'record', cents: -rem, order: 'C', what: 'Card balance carried in', catKey: 'card', category: 'Credit card',
              reason: 'card balance carried in', where: 'counted on the Credit card line; its charges are counted one by one where they were filed', src: srcC + ':remainder' }));
            cpaPut({ at: 'open', what: 'a card balance carried into ' + book.name + ' not matched to its charges (' + nmCard + ')', date: cut, cents: rem, book: book.name,
              todo: 'Tell your CPA what it paid for', src: srcC + ':remainder' });
          }
        }
        var pays = isObj(card.payments) ? card.payments : {};
        Object.keys(pays).sort().forEach(function (pid) {
          var p = pays[pid], pd = cpaDay(p && p.date), v = C(p && p.amount);
          if (!isObj(p) || !inY(pd)) return;
          tally(pd, { A: v, C: v });
          cpaPut(Object.assign({}, base, { at: 'move', date: pd, cents: -v, what: 'Card bill payment', catKey: 'card', category: 'Credit card', order: 'C',
            reason: 'card bill payment', where: 'money moved to pay a card; its charges are counted one by one', src: srcC + ':pay:' + pid }));
        });
      });
      otherDebts(book.doc).forEach(function (dd) {
        var v = C(dd.amount);
        if (!(v > 0)) return;
        cpaPut({ at: 'open', what: 'owed, carried in (' + (String(dd.label || '').trim() || 'a debt') + '): not money that moved', date: cpaDay(dd.cutoff) || first || cpaDay(book.doc.createdAt),
          cents: v, book: book.name, todo: 'Tell your CPA about it', src: book.id + ':debts:' + dd.id, only: true });
      });
    });
    var reimb = isObj(inp.reimb) ? inp.reimb : null;
    tours.forEach(function (book) {
      (reimb && Array.isArray(reimb[book.id]) ? reimb[book.id] : []).forEach(function (r, i) {
        if (!isObj(r) || r.status === 'withdrawn') return;
        var amt = C(r.amount);
        if (!(amt > 0)) return;
        var name = String(r.requester_name || r.name || '').replace(/\s+/g, ' ').trim() || 'Someone on the tour';
        var what = String(r.what || '').replace(/\s+/g, ' ').trim(), spent = cpaDay(r.spent_on || r.date);
        var src = book.id + ':reimb:' + String(r.id == null ? i : r.id);
        if (r.status === 'paid') {
          var pd = cpaDay(r.paid_at || r.paidAt) || spent;
          if (!inY(pd)) return;
          var how = String(r.paid_how || r.how || '');
          tally(pd, { A: amt });
          cpaPut({ at: 'row', kind: 'expense', date: pd, cents: -amt, who: name, what: what || 'Paid back', book: book.name, bookId: book.id, coll: 'reimb',
            account: how === 'cash' ? 'Cash' : how === 'card' ? 'Card' : how ? 'Other' : '', catKey: 'reimbursements', category: 'Reimbursements',
            line: cpaTaxLine('reimbursements', what).key, person: name, personKey: crewKey(name), nameKey: crewKey(name), reimb: true, src: src,
            note: 'paid back' + (spent && spent !== pd ? ', spent ' + spent : '') });
        } else if (r.status === 'open' || !r.status) {
          cpaPut({ at: 'open', what: 'owed to ' + name + ', not paid back yet' + (what ? ' (' + what + ')' : ''), date: spent, cents: amt, book: book.name,
            todo: 'Counts when it is paid back', src: src, only: true });
        }
      });
    });
    var wt0 = isObj(inp.waiting) ? inp.waiting : null;
    var matchedIn = wt0 && Array.isArray(wt0.matched) ? wt0.matched : null;
    var landed = [], landedAt = {}, tourAt = {};
    tours.forEach(function (t) { tourAt[t.id] = t; });
    (matchedIn || []).forEach(function (dp) {
      if (!isObj(dp)) return;
      var dd = cpaDay(dp.date), amt = C(dp.amount), t = tourAt[String(dp.tour == null ? '' : dp.tour)];
      if (!inY(dd) || !(amt > 0) || !t) return;
      var all = isObj(t.doc.shows) ? t.doc.shows : {};
      var nights = (Array.isArray(dp.shows) ? dp.shows : []).filter(function (id) { return isObj(all[id]); })
        .map(function (id) { return Object.assign({}, all[id], { id: String(id) }); });
      var gOf = function (s) { return C(guaranteeTotal(s)); }, mOf = function (s) { return C(isObj(s.income) ? s.income.merch : 0); };
      var mSum = nights.reduce(function (n, s) { return n + C(s.merchDeposit); }, 0);
      var gSum = nights.reduce(function (n, s) { return n + gOf(s); }, 0);
      var isMerch = (mSum > 0 && amt <= mSum) || nights.some(function (s) { return mOf(s) === amt || C(merchDue(s)) === amt; });
      var box = isMerch ? 'merch' : gSum > 0 && gSum === amt ? 'guarantee' : '';
      var unticked = nights.filter(function (s) {
        return box === 'merch' ? mOf(s) > 0 && s.merchReceived !== true : box === 'guarantee' ? gOf(s) > 0 && s.guaranteeReceived !== true
          : (gOf(s) > 0 && s.guaranteeReceived !== true) || (mOf(s) > 0 && s.merchReceived !== true);
      });
      if (!unticked.length) return;
      unticked.forEach(function (s) { landedAt[t.id + ':' + s.id + ':' + box] = true; });
      landed.push({ date: dd, cents: amt, book: t.name, box: box, nights: unticked.map(function (s) {
        return sumDay(cpaDay(s.date), true) + ', ' + (String(s.venue || '').replace(/\s+/g, ' ').trim() || String(s.city || '').split(',')[0].trim() || 'a show');
      }) });
    });
    var agentAsked = {};
    tours.forEach(function (book) {
      var doc = book.doc;
      rows(doc.shows).sort(byDate).forEach(function (s) {
        var inc = isObj(s.income) ? s.income : {};
        var any = INCOME_FIELDS.some(function (f) { return num(inc[f.key]) !== 0; });
        if (!s.loggedAt && !any) return;
        var sd = cpaDay(s.date);
        if (!cancelledCounts(s)) { if (any && inY(sd)) skipped.push({ book: book.name, date: sd }); return; }
        var venue = String(s.venue || '').replace(/\s+/g, ' ').trim() || String(s.city || '').split(',')[0].trim() || 'Show';
        var place = { showDate: sd, city: String(s.city || '').trim(), state: cpaStateOf(s), book: book.name, bookId: book.id, coll: 'shows' };
        var srcS = book.id + ':shows:' + s.id;
        var piece = function (o) { return Object.assign({}, place, o); };
        var one = { date: sd, city: place.city, state: place.state, venue: String(s.venue || '').trim(), book: book.name, bookId: book.id, showId: s.id, guarantee: 0, vip: 0,
          buyouts: 0, merchGross: 0, cut: 0, fees: 0, salesTax: 0, merchBand: 0, merchDue: 0, tips: 0, tax: 0, expected: 0, paid: '', received: '',
          atNet: false };
        var g = C(guaranteeTotal(s)), tax = C(taxWithheldOf(s)), logged = g - tax;
        var gIn = s.guaranteeReceived === true;
        if (g > 0) {
          var gd = cpaDay(s.guaranteeReceivedAt) || sd;
          if (gIn && s.guaranteePaidBy === 'agency') {
            one.received = 'agency'; one.paid = gd;
            if (inY(gd)) { one.guarantee = g; one.tax = tax; }
            tally(gd, { I: g, E2: logged });
            cpaPut(piece({ at: 'row', kind: 'income', date: gd, cents: g, who: 'Booking agency', what: 'Guarantee (paid to the booking agent)', line: '1a',
              catKey: 'guarantee', category: 'Guarantee', payer: 'Booking agency', account: 'Held by the booking agent', src: srcS + ':guarantee' }));
            cpaPut(piece({ at: 'row', kind: 'expense', e2: true, date: gd, cents: -logged, who: 'Booking agency', what: 'Booking agent: held the guarantee against commission',
              line: '21-fees', catKey: 'commission', category: 'Commission', payer: 'Booking agency', account: 'Held by the booking agent', src: srcS + ':agency' }));
            if (tax > 0) cpaPut(piece({ at: 'row', kind: 'tax held back', date: gd, cents: -tax, who: venue, what: 'State tax held back by the venue', line: 'state-credit',
              catKey: 'taxWithheld', category: 'Tax held back', payer: 'Booking agency', src: srcS + ':tax' }));
            if (inY(gd) && !agentAsked[book.id]) {
              agentAsked[book.id] = true;
              var aw = calc(doc).agentWhole;
              if (aw && aw.owesBack > 0) cpaPut({ at: 'open', what: 'the booking agent holds more than their share of ' + book.name, date: gd, cents: C(aw.owesBack),
                book: book.name, todo: 'Ask the agent for it back, or tell your CPA', src: book.id + ':agent' });
            }
          } else if (gIn) {
            var owed = C(guaranteeOwed(s)), L = C(guaranteeLost(s)), w = guaranteeWhy(s);
            var vd = Math.min(L, C(w.venue)), fee = Math.min(L - vd, C(w.fee)), oth = L - vd - fee;
            var ag = C(guaranteeKept(s, 'agent')), mg = C(guaranteeKept(s, 'mgmt'));
            one.received = owed > 0 ? 'part' : 'yes'; one.paid = gd;
            if (inY(gd)) { one.guarantee = g - owed; one.tax = tax; one.expected = owed; }
            tally(gd, { I: g, N: owed, E2: ag + mg + vd + fee + oth });
            cpaPut(piece({ at: 'row', kind: 'income', date: gd, cents: g - owed, who: venue, what: 'Guarantee before anything came off', line: '1a',
              catKey: 'guarantee', category: 'Guarantee', payer: venue, src: srcS + ':guarantee',
              note: [w.advance ? 'includes ' + moneyCents(w.advance) + ' paid earlier' : '', w.cash ? moneyCents(w.cash) + ' of it in cash at the show' : '',
                owed > 0 ? moneyCents(cpaDollars(owed)) + ' still owed, not counted' : ''].filter(Boolean).join('; ') }));
            [[ag, 'Booking agent commission, taken off the top', '21-fees', 'agent', 'Commission'],
              [mg, 'Management commission, taken off the top', '21-fees', 'mgmt', 'Commission'],
              [vd, 'Venue deduction', '21-other', 'venue', 'Venue deduction'],
              [fee, 'Bank or wire fee', '21-fees', 'fee', 'Bank or wire fee'],
              [oth, 'Taken off the top (other)', '21-other', 'other', 'Taken off the top']].forEach(function (q) {
              if (q[0] > 0) cpaPut(piece({ at: 'row', kind: 'expense', e2: true, date: gd, cents: -q[0], who: venue, what: q[1], line: q[2],
                catKey: 'offTop:' + q[3], category: q[4], payer: venue, src: srcS + ':' + q[3] }));
            });
            if (tax > 0) cpaPut(piece({ at: 'row', kind: 'tax held back', date: gd, cents: -tax, who: venue, what: 'State tax held back by the venue',
              line: 'state-credit', catKey: 'taxWithheld', category: 'Tax held back', payer: venue, src: srcS + ':tax' }));
            if (owed > 0) cpaPut({ at: 'open', what: 'the promoter still owes part of the guarantee at ' + venue, date: gd, cents: owed, book: book.name,
              todo: 'Counts when it lands', src: srcS + ':owed', only: true });
            if (num(w.advance) > 0) cpaPut({ at: 'open', what: 'part of the guarantee at ' + venue + ' was paid earlier (' + moneyCents(w.advance) +
              '): dated here with the rest', date: gd, cents: C(w.advance), book: book.name, todo: 'Tell your CPA the day it landed', src: srcS + ':advance' });
            if (inY(gd)) gChecks.push({ book: book.name, date: sd, venue: venue, pieces: g - owed - ag - mg - vd - fee - oth - tax,
              counted: C(showCounted(s).guarantee.counted) });
          } else {
            one.received = 'not yet';
            if (inY(sd)) one.expected = g;
            tally(sd, { I: g, N: g });
            var early = !('guaranteeReceived' in s), agency = s.guaranteePaidBy === 'agency';
            cpaPut({ at: 'open', what: (agency ? 'guarantee paid to the booking agent at ' + venue + ', not ticked Received yet: '
                : early ? 'guarantee at ' + venue + ' logged before the Received boxes, not ticked Received: '
                : 'guarantee not received yet at ' + venue + ': ') + moneyCents(cpaDollars(g)) + ' expected' +
              (!agency && num(s.guaranteeDeposit) > 0 ? ' (Deposit Amount ' + moneyCents(s.guaranteeDeposit) + ')' : ''), date: sd, cents: g, book: book.name,
              todo: landedAt[book.id + ':' + s.id + ':guarantee'] ? 'A deposit landed for it: tick Received in Greenroom'
                : agency || early ? 'Tick Received in Greenroom once it has landed' : 'Counts when it lands', src: srcS + ':guarantee', only: true });
          }
        }
        [['backend', 'Back end'], ['vip', 'VIPs'], ['catering', 'Catering budget'],
          ['misc', String(inc.miscLabel || '').trim() ? 'Misc: ' + String(inc.miscLabel).replace(/\s+/g, ' ').trim().slice(0, 40) : 'Misc']].forEach(function (q) {
          var v = C(inc[q[0]]);
          if (!v) return;
          if (q[0] === 'vip' && inY(sd)) one.vip = v;
          tally(sd, { I: v });
          cpaPut(piece({ at: 'row', kind: 'income', date: sd, cents: v, who: venue, what: q[1], line: '1a', catKey: q[0], category: q[1], payer: venue, src: srcS + ':' + q[0] }));
        });
        var ball = C(inc.buyouts), bmine = Math.max(0, Math.min(ball, C(buyoutIncome(s))));
        if (ball > 0) {
          if (inY(sd)) one.buyouts = bmine;
          tally(sd, { I: ball, Q: ball - bmine });
          if (bmine > 0) cpaPut(piece({ at: 'row', kind: 'income', date: sd, cents: bmine, who: venue, what: 'Buyouts (Members’ part)', line: '1a',
            catKey: 'buyouts', category: 'Buyouts', payer: venue, src: srcS + ':buyouts' }));
          if (ball - bmine > 0) cpaPut(piece({ at: 'move', date: sd, cents: ball - bmine, who: venue, what: 'Buyouts', catKey: 'buyouts', category: 'Buyouts',
            reason: buyoutSplitOf(s) ? 'buyouts handed to crew' : 'buyouts not counted: who got them is not saved on the night',
            where: 'passed on to the people they were for', src: srcS + ':buyouts-crew' }));
        }
        var net = C(inc.merch);
        if (net > 0) {
          var tips = Math.min(C(merchTips(s).amount), net), cash = Math.max(0, C(s.merchCash)), mv = 'Merch at ' + venue;
          var got = s.merchReceived === true;
          if (got) {
            var md = cpaDay(s.merchReceivedAt) || sd;
            var st = cpaSettlement(s), cut = st.cut != null ? C(st.cut) : 0, fees = st.fees != null ? C(st.fees) : 0, stax = st.tax != null ? C(st.tax) : 0;
            var gap = st.gross != null ? C(st.gross) - cut - fees - stax - net : null;
            if (inY(md)) { one.merchBand = net - tips; one.tips = tips; }
            if (gap != null && Math.abs(gap) <= 100) {
              if (inY(md)) { one.merchGross = net - tips + cut + fees; one.cut = cut; one.fees = fees; one.salesTax = stax; }
              tally(md, { I: net, Q: tips, R: cut + fees, E2: cut + fees });
              cpaPut(piece({ at: 'row', kind: 'income', date: md, cents: net - tips + cut + fees, who: mv, what: 'Merch sales (gross)', line: '1a', catKey: 'merch',
                category: 'Merch', payer: mv, src: srcS + ':merch',
                note: gap ? 'the settlement prints ' + moneyCents(st.gross) + ' gross; the ' + moneyCents(cpaDollars(Math.abs(gap))) + ' between it and what was logged is left here' : '' }));
              if (cut > 0) cpaPut(piece({ at: 'row', kind: 'expense', e2: true, date: md, cents: -cut, who: mv, what: 'Venue merch cut', line: '21-fees',
                catKey: 'merchCut', category: 'Venue merch cut', payer: mv, src: srcS + ':merch-cut' }));
              if (fees > 0) cpaPut(piece({ at: 'row', kind: 'expense', e2: true, date: md, cents: -fees, who: mv, what: 'Card fees', line: '21-fees',
                catKey: 'merchFees', category: 'Card fees', payer: mv, src: srcS + ':merch-fees' }));
              if (stax > 0) cpaPut(piece({ at: 'move', date: md, cents: stax, who: venue, what: 'Sales tax on merch', catKey: 'salesTax', category: 'Sales tax',
                reason: 'sales tax the venue collected', where: 'the venue’s to pay, never the band’s', src: srcS + ':sales-tax' }));
            } else {
              if (inY(md)) { one.merchGross = net - tips; one.atNet = true; }
              tally(md, { I: net, Q: tips });
              if (net - tips > 0) cpaPut(piece({ at: 'row', kind: 'income', date: md, cents: net - tips, who: mv, what: 'Merch (what the band received)', line: '1a',
                catKey: 'merch', category: 'Merch', payer: mv, src: srcS + ':merch',
                note: st.gross != null ? 'the settlement’s gross could not be matched to the cent' : '' }));
              if (inY(md)) netOnly.push({ book: book.name, cents: net - tips });
            }
            if (tips > 0) cpaPut(piece({ at: 'move', date: md, cents: tips, who: mv, what: 'Merch tips', catKey: 'merchTips', category: 'Merch tips',
              reason: 'merch tips: the merch person’s', where: 'passed on to the merch person', src: srcS + ':tips' }));
          } else {
            var left = net - tips, cc = Math.min(cash, left);
            var mEarly = !('merchReceived' in s) && !('merchNone' in s), mLanded = landedAt[book.id + ':' + s.id + ':merch'];
            if (inY(sd)) { one.tips = tips; one.merchDue = left; }
            tally(sd, { I: net, Q: tips, N: left });
            if (left > 0) cpaPut({ at: 'open', what: (mEarly ? 'merch at ' + venue + ' logged before the Received boxes, not ticked Received' : 'merch not received yet at ' + venue) +
                (cc > 0 ? ' (' + moneyCents(cpaDollars(cc)) + ' of it cash at the table)' : ''),
              date: sd, cents: left, book: book.name, todo: mLanded ? 'A deposit landed for it: tick Received in Greenroom'
                : cc > 0 ? 'Tick Received once it’s in' : mEarly ? 'Tick Received in Greenroom once it has landed' : 'Counts when it lands',
              src: srcS + ':merch-due', only: true });
            if (tips > 0) cpaPut(piece({ at: 'move', date: sd, cents: tips, who: mv, what: 'Merch tips', catKey: 'merchTips', category: 'Merch tips',
              reason: 'merch tips: the merch person’s', where: 'passed on to the merch person', src: srcS + ':tips' }));
          }
        }
        if (inY(sd) || one.guarantee || one.vip || one.buyouts || one.merchGross || one.tips || one.tax || one.expected || one.merchDue) showList.push(one);
      });
    });
    var pnlNights = {};
    var pnlNightOf = function (book, sh) {
      var nk = book.id + '|' + sh.d;
      return pnlNights[nk] || (pnlNights[nk] = { date: sh.d, city: sh.c || '', state: cpaStateOf({ city: sh.c || '' }), venue: sh.v || '', book: book.name, bookId: book.id,
        showId: 'pnl:' + sh.d, guarantee: 0, vip: 0, buyouts: 0, merchGross: 0, cut: 0, fees: 0, salesTax: 0, merchBand: 0, merchDue: 0, tips: 0, tax: 0,
        expected: 0, paid: '', received: '', atNet: false });
    };
    books.forEach(function (book) {
      pnlBookShows(book.doc).forEach(function (sh) { if (inY(sh.d) && sh.d <= today) pnlNightOf(book, sh); });
    });
    books.forEach(function (book) {
      var map = isObj(book.doc.otherIncome) ? book.doc.otherIncome : {};
      Object.keys(map).sort().forEach(function (k) {
        var x = map[k];
        if (!isObj(x)) return;
        var d = cpaDay(x.date);
        var noDay = !d && x.typed === true;
        if (noDay) d = firstDayOf(book);
        if (!inY(d)) return;
        var amt = C(x.amount), lab = cpaLabelFor(book, 'otherIncome', x), kind = String(x.kind || '');
        var word = otherEntryLabel(x), typedOn = pnlTypedOf(book.doc, x);
        var night = typedOn && typedOn.night && (kind === 'guarantee' || kind === 'merch') ? { showDate: typedOn.night, city: typedOn.city, state: cpaStateOf({ city: typedOn.city }) } : null;
        var dep = isObj(inp.deposits) && isObj(inp.deposits[k]) ? String(inp.deposits[k].payer || '').replace(/\s+/g, ' ').trim() : '';
        tally(d, { I: amt });
        cpaPut({ at: 'row', kind: 'income', date: d, cents: amt, who: dep || word, what: x.typed === true ? bookIncomeLabel(book.doc, x) : otherIncomeLabel(x), bankId: x.typed === true ? '' : k, account: x.typed === true ? 'Typed by hand' : 'Bank deposit',
          catKey: 'income:' + (kind || 'other'), category: otherKindLabel(kind), book: lab.book, note: noDay ? 'typed in with no date' : lab.note || '', during: lab.during || null,
          showDate: night ? night.showDate : '', city: night ? night.city : '', state: night ? night.state : '',
          line: kind === 'guarantee' || kind === 'merch' ? '1a' : kind === 'royalties' ? 'royalty' : kind === 'advance' ? 'advance' : '7',
          payer: dep || (x.typed === true ? 'Typed by hand: ' : 'Bank deposits: ') + word, src: book.id + ':otherIncome:' + k, bookId: book.id, coll: 'otherIncome' });
        if (noDay) cpaPut({ at: 'open', what: 'income typed in with no date (' + (x.typed === true ? bookIncomeLabel(book.doc, x) : word) + ')', date: d, cents: amt,
          book: lab.book, todo: 'Tell your CPA when it came in', src: book.id + ':otherIncome:' + k });
        if (night) {
          var one = pnlNightOf(book, { d: night.showDate, c: night.city, v: typedOn.venue });
          one.received = 'typed by hand';
          if (kind === 'guarantee') one.guarantee += amt; else { one.merchGross += amt; one.merchBand += amt; }
          if (!one.paid || d > one.paid) one.paid = d;
        }
        if (x.unsorted && kind === 'guarantee') cpaPut({ at: 'open', what: 'a guarantee to sort: counted as income, not on a show yet', date: d, cents: amt,
          book: lab.book, todo: 'Put it on its show in Greenroom', src: book.id + ':otherIncome:' + k });
      });
    });
    Object.keys(pnlNights).sort().forEach(function (k) { showList.push(pnlNights[k]); });
    books.forEach(function (book) {
      var map = isObj(book.doc.merchToSort) ? book.doc.merchToSort : {};
      Object.keys(map).sort().forEach(function (k) {
        var x = map[k], d = cpaDay(x && x.date);
        if (!isObj(x) || !inY(d)) return;
        var amt = C(x.amount);
        tally(d, { I: amt, P: amt });
        parked.push({ date: d, cents: amt, book: book.name });
        cpaPut({ at: 'open', what: 'merch in the bank, not on a show yet: not counted until it is', date: d, cents: amt, book: book.name,
          todo: 'Put it on its show in Greenroom', src: book.id + ':merchToSort:' + k, only: true });
      });
    });
    var feedPays = Array.isArray(inp.cardPayments) ? inp.cardPayments : null;
    (feedPays || []).forEach(function (f, i) {
      if (!isObj(f)) return;
      var d = cpaDay(f.date), id = String(f.id == null ? i : f.id);
      if (!inY(d) || counted[id]) return;
      counted[id] = 'the bank feed';
      var amt = Math.abs(C(f.amount));
      tally(d, { A: amt, C: amt });
      cpaPut({ at: 'move', date: d, cents: -amt, who: String(f.merchant || f.name || 'Card payment').replace(/\s+/g, ' ').trim(), what: 'Card bill payment',
        bankId: id, account: String(f.account || '').trim(), catKey: 'card', category: 'Credit card', book: 'Not on a book', order: 'C',
        reason: 'card bill payment (the bank feed left it out)', where: 'money moved to pay a card; its charges are counted one by one', src: 'feed:' + id });
    });
    var bySrc = function (a, b) { return a.date.localeCompare(b.date) || a.book.localeCompare(b.book) || a.src.localeCompare(b.src); };
    out.sort(bySrc);
    nc.sort(function (a, b) { return a.order.localeCompare(b.order) || bySrc(a, b); });
    open.sort(function (a, b) { return a.date.localeCompare(b.date) || a.book.localeCompare(b.book) || a.src.localeCompare(b.src); });
    var income = 0, expenses = 0, taxHeld = 0, byLine = {}, p1in = 0, p1out = 0;
    out.forEach(function (r) {
      var v, p1 = cpaPage1(r.line);
      if (r.kind === 'income') { income += r.cents; v = r.cents; if (p1) p1in += r.cents; }
      else if (r.kind === 'expense' || r.kind === 'merch cost') { expenses -= r.cents; v = -r.cents; if (p1) p1out -= r.cents; }
      else if (r.kind === 'tax held back') { taxHeld -= r.cents; v = -r.cents; }
      else return;
      var b = byLine[r.line] || (byLine[r.line] = { key: r.line, line: r.lineNo, label: r.lineLabel, cpa: r.lineCpa, cents: 0, n: 0, cats: [], income: r.kind === 'income',
        byCat: {}, page1: p1 });
      b.cents += v; b.n += 1;
      if (b.cats.indexOf(r.category) < 0) b.cats.push(r.category);
      var bc = b.byCat[r.category] || (b.byCat[r.category] = { cents: 0, n: 0 });
      bc.cents += v; bc.n += 1;
    });
    var E1 = rec.A - rec.B - rec.C - rec.D;
    var reconcile = { A: rec.A, B: rec.B, C: rec.C, D: rec.D, E1: E1, E2: rec.E2, E: E1 + rec.E2, Ea: expenses - p1out, Ep: p1out,
      I: rec.I, N: rec.N, P: rec.P, Q: rec.Q, R: rec.R, J: rec.I - rec.N - rec.P - rec.Q + rec.R, Ja: income - p1in, Jp: p1in, H: taxHeld, dWhy: dWhy,
      holds: E1 + rec.E2 === expenses && rec.I - rec.N - rec.P - rec.Q + rec.R === income };
    var people = {};
    var isPay = function (r) { return r.kind === 'expense' && !r.e2 && !r.reimb && (r.line === '10' || r.line === '21-labor') && !!r.person; };
    var listed = [];
    books.forEach(function (bk) {
      rows(bk.doc.crew).forEach(function (cp) { if (String(cp.name || '').trim()) listed.push({ personKey: cpaPersonKey(cp), nameKey: crewKey(String(cp.name).replace(/\s+/g, ' ').trim()) }); });
    });
    var personOf = cpaPeopleKeys(out.filter(isPay), listed);
    out.forEach(function (r) {
      if (!isPay(r)) return;
      var key = personOf(r);
      var p = people[key] || (people[key] = { key: key, name: r.person, title: '', partner: false, crew: false, cents: 0, n: 0, how: {}, notset: 0,
        guess: {}, reimb: 0, noname: key === 'noname' });
      p.cents += -r.cents; p.n += 1;
      if (r.line === '10') p.partner = true; else p.crew = true;
      if (!p.title && r.title) p.title = r.title;
      if (r.line === '21-labor') {
        if (r.how) p.how[r.how] = (p.how[r.how] || 0) - r.cents;
        else { p.notset -= r.cents; if (r.hint) p.guess[r.hint] = (p.guess[r.hint] || 0) - r.cents; }
      }
    });
    out.forEach(function (r) {
      if (!r.reimb) return;
      var key = personOf(r);
      var p = people[key] || (people[key] = { key: key, name: r.person, title: '', partner: false, crew: true, cents: 0, n: 0, how: {}, notset: 0,
        guess: {}, reimb: 0, noname: false });
      p.reimb -= r.cents;
    });
    var necMin = (CPA_NEC_MIN[Y] != null ? CPA_NEC_MIN[Y] : CPA_NEC_MIN['default']) * 100;
    var necHow = {};
    CPA_PAY_HOW.forEach(function (h) { necHow[h.key] = h.nec; });
    var plist = Object.keys(people).map(function (k) {
      var p = people[k], known = 0;
      Object.keys(p.how).forEach(function (h) { if (necHow[h]) known += p.how[h]; });
      p.nec = known + p.notset;
      p.due = p.partner || p.noname ? '' : known >= necMin ? 'yes' : p.nec >= necMin ? 'confirm' : 'no';
      var g = Object.keys(p.guess).sort(function (a, b) { return p.guess[b] - p.guess[a]; })[0];
      p.looks = g ? cpaHowLabel(g) : '';
      return p;
    }).sort(function (a, b) { return (a.noname - b.noname) || a.name.localeCompare(b.name); });
    var gear = [];
    out.forEach(function (r) {
      if (r.kind !== 'expense' || r.e2) return;
      if (r.line === '16a') gear.push({ row: r, kept: 'yes' });
      else if (-r.cents >= CPA_BIG_BUY && !CPA_NOT_GEAR[r.catKey] && r.line !== '10' && r.line !== '21-labor' && (r.coll === 'charges' || r.coll === 'cashLog' || r.coll === 'extras')) gear.push({ row: r, kept: 'check' });
    });
    var payers = cpaPayersOf(out);
    var unmatched = [];
    yr.got1099.forEach(function (g) {
      var low = g.payer.toLowerCase();
      var hit = low ? payers.filter(function (p) { var pl = p.payer.toLowerCase(); return pl.indexOf(low) >= 0 || low.indexOf(pl) >= 0; })[0] : null;
      if (hit) hit.got.push(g); else unmatched.push(g);
    });
    payers.sort(function (a, b) { return b.gross - a.gross || a.payer.localeCompare(b.payer); });
    var accounts = cpaAccountsOf(out);
    var span = { first: '', last: '' };
    out.forEach(function (r) {
      if (!span.first || r.date < span.first) span.first = r.date;
      if (!span.last || r.date > span.last) span.last = r.date;
    });
    var bills = out.reduce(function (n, r) { return r.kind === 'merch cost' ? n - r.cents : n; }, 0);
    var stockStart = yr.stockStart == null ? null : C(yr.stockStart), stockEnd = yr.stockEnd == null ? null : C(yr.stockEnd);
    var merch = { stockStart: stockStart, stockEnd: stockEnd, bills: bills, cogs: stockStart != null && stockEnd != null ? stockStart + bills - stockEnd : null,
      shows: showList.filter(function (s) { return s.merchGross > 0 || s.merchBand > 0 || s.tips > 0 || s.merchDue > 0; }), parked: parked };
    var checks = [];
    var check = function (what, n, cents, todo, list) {
      if (n > 0) checks.push({ what: what, n: n, cents: cents || 0, todo: todo || '', list: Array.isArray(list) ? list : [] });
    };
    var lines = function (list) { var seen = {}; list.forEach(function (r) { seen[r.lineSrc] = (seen[r.lineSrc] || 0) - r.cents; }); return seen; };
    var sumOf = function (o) { return Object.keys(o).reduce(function (n, k) { return n + o[k]; }, 0); };
    var m$ = function (c) { return moneyCents(cpaDollars(c)); };
    var unmarked = lines(out.filter(function (r) {
      return off && r.bookId === off.id && (r.coll === 'charges' || r.coll === 'cashLog') && (r.kind === 'expense' || r.kind === 'merch cost') && !r.use;
    }));
    check('Off Tour lines not marked Business or Personal (counted as Business)', Object.keys(unmarked).length, sumOf(unmarked),
      'Swipe a line on the Off Tour book, For CPA, to mark it');
    var noHow = lines(out.filter(function (r) { return r.line === '21-labor' && r.coll === 'charges' && !r.howSaved; }));
    check('Crew payments with no "how it was paid" (counted toward the 1099-NEC total)', Object.keys(noHow).length, sumOf(noHow),
      'Swipe the payment, For CPA, How it was paid');
    var noState = showList.filter(function (s) { return !s.state; });
    check('Shows with no state', noState.length, 0, 'Edit the show and type its state');
    var stateOff = showList.filter(function (s) { var cs = cpaCityState(s.city); return !!s.state && !!cs && cs !== s.state; });
    check('Shows whose saved state differs from the state their city names (filed under the saved state)', stateOff.length, 0,
      'Edit the show: fix the City or the State', stateOff.map(function (s) {
        return sumDay(s.date, true) + ', ' + (s.venue || s.city) + ': saved ' + s.state + ', the city says ' + cpaCityState(s.city);
      }));
    var pnlBookIds = {};
    tours.forEach(function (b) { if (isPnlBook(b.doc)) pnlBookIds[b.id] = true; });
    var noPlace = {}, noPlaceApart = 0, noPlaceTyped = {}, noPlaceOnPnl = {};
    out.forEach(function (r) {
      if (r.kind !== 'income' || r.state) return;
      noPlace[r.lineSrc] = (noPlace[r.lineSrc] || 0) + r.cents;
      if (r.coll === 'otherIncome' && r.account === 'Typed by hand') noPlaceTyped[r.lineSrc] = true;
      else if (r.coll === 'otherIncome' && pnlBookIds[r.bookId]) noPlaceOnPnl[r.lineSrc] = true;
      if (!cpaPage1(r.line)) noPlaceApart += r.cents;
    });
    var noPlaceTypedN = Object.keys(noPlaceTyped).length, noPlacePnlN = Object.keys(noPlaceOnPnl).length;
    var noPlaceDeps = Object.keys(noPlace).filter(function (k) { return /:otherIncome:/.test(k) && !noPlaceTyped[k] && !noPlaceOnPnl[k]; }).length;
    var noPlaceRest = Object.keys(noPlace).length - noPlaceDeps - noPlaceTypedN - noPlacePnlN;
    check('Income tied to no show or state: ' + m$(sumOf(noPlace)) + ' (' + [noPlaceDeps ? sumPlural(noPlaceDeps, 'bank deposit') + ' logged on a book' : '',
      noPlacePnlN ? sumPlural(noPlacePnlN, 'bank deposit') + ' logged on a P&L' : '',
      noPlaceTypedN ? (noPlaceTypedN === 1 ? '1 entry' : noPlaceTypedN + ' entries') + ' typed by hand on a P&L' : '',
      noPlaceRest ? sumPlural(noPlaceRest, 'line') + ' from a night with no state' : '',
      noPlaceApart ? m$(noPlaceApart) + ' of it listed apart' : ''].filter(Boolean).join(', ') +
      '). The state returns are built from Shows by state, so this money is in none of them',
      Object.keys(noPlace).length, sumOf(noPlace), noPlaceDeps || noPlaceRest
        ? 'Put each deposit on its show in Greenroom, or tell your CPA where the money was earned' + (noPlacePnlN || noPlaceTypedN ? ' (money on a P&L has no show to be put on: tell your CPA)' : '')
        : 'Tell your CPA where the money was earned (on a P&L, a guarantee or merch typed from one of its shows is placed on that show)');
    var receipts = lines(out.filter(cpaNeedsReceipt));
    check('Lines that need a receipt kept (lodging, or $75 or more): Greenroom keeps no receipts', Object.keys(receipts).length, sumOf(receipts),
      'Keep the receipts where your CPA can see them');
    var lineAt = {}, alike = {};
    out.forEach(function (r) {
      if (r.coll !== 'charges' && r.coll !== 'cashLog' && r.coll !== 'otherIncome') return;
      if (r.note === 'logged with no date') return;
      var t = lineAt[r.lineSrc] || (lineAt[r.lineSrc] = { r: r, cents: 0 });
      t.cents += r.cents;
    });
    Object.keys(lineAt).sort().forEach(function (src) {
      var t = lineAt[src], k = [t.r.account, t.r.date, t.cents, String(t.r.who || '').toLowerCase()].join('|');
      (alike[k] || (alike[k] = [])).push(t);
    });
    var alikeGroups = Object.keys(alike).filter(function (k) { return alike[k].length > 1; }).map(function (k) { return alike[k]; })
      .sort(function (a, b) { return a[0].r.date.localeCompare(b[0].r.date) || String(a[0].r.account).localeCompare(String(b[0].r.account)) || a[0].cents - b[0].cents; });
    var alikeN = alikeGroups.reduce(function (n, g) { return n + g.length; }, 0);
    check('Look-alike lines: the same account, day, amount and merchant (' + sumPlural(alikeGroups.length, 'group') + '). Each is counted on its own, never merged or dropped',
      alikeN, alikeGroups.reduce(function (n, g) { return n + Math.abs(g[0].cents) * g.length; }, 0),
      'If one is the same money twice, take it off in Greenroom',
      alikeGroups.map(function (g) {
        var r = g[0].r;
        return sumDay(r.date) + ' · ' + (r.account || 'no account') + ' · ' + (r.who || 'no merchant') + ': ' + g.length + ' lines of ' + m$(Math.abs(g[0].cents)) +
          ' (' + g.map(function (x) { return x.r.book; }).filter(function (b, i, a) { return a.indexOf(b) === i; }).join(', ') + ')';
      }));
    var during = lines(out.filter(function (r) { return r.during && r.during.own && (r.kind === 'expense' || r.kind === 'merch cost' || r.kind === 'income'); }));
    check('Lines on the Off Tour book dated during a Greenroom tour (labelled with the tour)', Object.keys(during).length, sumOf(during),
      'Move them to that tour’s book if they are its');
    plist.filter(function (p) { return p.partner && p.crew; }).forEach(function (p) {
      check(p.name + ' is paid as a Member on one book and as crew on another (listed with the partners)', 1, p.cents, 'Ask your CPA which they are');
    });
    var sharedPay = lines(out.filter(function (r) { return isPay(r) && personOf.shared(r); }));
    var sharedRow = {};
    out.forEach(function (r) { if (sharedPay[r.lineSrc] != null && !sharedRow[r.lineSrc]) sharedRow[r.lineSrc] = r; });
    check('Pay to a name two people share: say whose', Object.keys(sharedPay).length, sumOf(sharedPay),
      'Swipe the payment in Greenroom, Who, and pick the person it paid',
      Object.keys(sharedPay).sort().map(function (k) {
        var r = sharedRow[k];
        return sumDay(r.date) + ' · ' + r.person + ' · ' + (r.who || 'no merchant') + ': ' + m$(sharedPay[k]) + ' (' + r.book + ')';
      }));
    gear.filter(function (gr) { return gr.kept === 'check'; }).forEach(function (gr) {
      check('A big buy: kept more than a year? (' + gr.row.who + ', ' + gr.row.date + ')', 1, -gr.row.cents, 'Mark it Gear we’re keeping if so');
    });
    unmatched.forEach(function (g) {
      check('A 1099 from ' + (g.payer || 'a payer') + ' matches no payer in the books', 1, C(g.amount), 'Check the payer’s name');
    });
    out.forEach(function (r) {
      if (!r.reimb) return;
      var twin = out.filter(function (q) {
        return q !== r && q.line === '21-labor' && !q.reimb && q.cents === r.cents && crewKey(q.person) === crewKey(r.person) &&
          Math.abs(daysBetween(q.date, r.date)) <= 7;
      })[0];
      if (twin) check('A paid-back ask and a Crew payment to ' + r.person + ' of the same amount within a week: could be counted twice', 1, -r.cents,
        'If they are the same money, mark the Crew payment already accounted for');
    });
    if (merch.shows.length || bills > 0) {
      if (stockStart == null || stockEnd == null) check('Merch on hand not counted for January 1 and December 31', 1, 0, 'Add both counts on the CPA page');
    }
    if (netOnly.length) check('Nights whose merch is counted at what the band received (the settlement’s gross could not be matched)', netOnly.length,
      netOnly.reduce(function (n, x) { return n + x.cents; }, 0), 'Fine for most CPAs: fees and cuts are already out of it');
    if (!biz.name || !biz.type) check('Business details not set (the business name and tax type)', 1, 0, 'Settings › Business details');
    if (skipped.length) check('Cancelled nights left out (no guarantee came in)', skipped.length, 0, '');
    var gBad = gChecks.filter(function (x) { return x.pieces !== x.counted; });
    if (gBad.length) check('Guarantees whose pieces do not add up to what the books count', gBad.length, 0, 'Tell Greenroom');
    if (!reconcile.holds) check('The year’s money does not add up line by line', 1, 0, 'Tell Greenroom');
    books.forEach(function (bk) {
      var y0 = Y + '-01-01', y1 = Y + '-12-31', s0;
      if (bk.kind === 'off') s0 = cpaDay(bk.doc.offFrom == null ? bk.doc.createdAt : bk.doc.offFrom) || y0;
      else {
        var a = bookStart(bk.doc), rh = parseDay(bk.doc.rehearsalStart) ? bk.doc.rehearsalStart : '';
        s0 = a && rh ? (rh < a ? rh : a) : a || rh || y0;
      }
      if (s0 < y0) s0 = y0;
      if (s0 > y1 || s0 > today) return;
      var first = '';
      out.concat(nc).forEach(function (r) { if (r.bookId === bk.id && (!first || r.date < first)) first = r.date; });
      if (first && daysBetween(s0, first) > CPA_LATE_START) {
        check(bk.name + ': its first line in ' + Y + ' is ' + sumDay(first) + ', though the book starts ' + sumDay(s0) +
          '. Money that moved before then may not be in Greenroom', 1, 0, 'Add what moved before then in Greenroom, or give your CPA those statements');
      }
    });
    var wt = isObj(inp.waiting) ? inp.waiting : null;
    var wIn = function (list) { return Array.isArray(list) ? list.filter(function (x) { return isObj(x) && inY(cpaDay(x.date)); }) : null; };
    var wSum = function (list) { return list.reduce(function (n, x) { return n + C(x.amount); }, 0); };
    var wCh = wt ? wIn(wt.charges) : null, wDp = wt ? wIn(wt.deposits) : null;
    var waiting = { charges: null, loose: null, deposits: null, depositsCut: !!(wt && wt.depositsCut) };
    if (wCh) {
      var onBook = wCh.filter(function (x) { return !!String(x.book || '').trim(); }), noBook = wCh.filter(function (x) { return !String(x.book || '').trim(); });
      waiting.charges = { n: onBook.length, cents: wSum(onBook) };
      waiting.loose = { n: noBook.length, cents: wSum(noBook) };
      check('Bank charges waiting in New charges for this band’s books: not in the books yet, so not in this pack', onBook.length, wSum(onBook),
        'Sort them in Greenroom; until then the accounts above fall short of their statements by them');
      check('Bank charges waiting in New charges with no book picked yet (they may be another artist’s)', noBook.length, wSum(noBook), 'Sort them in Greenroom');
    }
    if (wDp) {
      waiting.deposits = { n: wDp.length, cents: wSum(wDp) };
      check('Bank deposits waiting in New income, not logged on any book, so not in this pack (they may be another artist’s' +
        (waiting.depositsCut ? '; only the newest 200 were read' : '') + ')', wDp.length, wSum(wDp), 'Log them in Greenroom if any is this band’s money');
    }
    landed.sort(function (a, b) { return a.date.localeCompare(b.date) || a.cents - b.cents; });
    var landedSum = landed.reduce(function (n, x) { return n + x.cents; }, 0);
    var landedOut = matchedIn ? { n: landed.length, cents: landedSum, list: landed } : null;
    check('Deposits that landed for a night whose Received box isn’t ticked: not counted, as only the tick counts a night’s money', landed.length, landedSum,
      'Tick Received on each night in Greenroom', landed.map(function (x) {
        var these = x.nights.length > 1 ? 'these nights' : 'this night';
        return x.box ? x.nights.join('; ') + ': a deposit landed for ' + these + ' (' + m$(x.cents) + ' on ' + sumDay(x.date, true) + ', the ' + x.box + '), but Received isn’t ticked: tick it'
          : x.nights.join('; ') + ': a deposit landed for ' + these + ' (' + m$(x.cents) + ' on ' + sumDay(x.date, true) + '), and a Received box isn’t ticked: tick the one it paid';
      }));
    var pnlsIn = (Array.isArray(inp.pnls) ? inp.pnls : []).filter(function (b) {
      return isObj(b) && isPnlDoc(b.doc) && (!isPnlBook(b.doc) || !!pnlOldTyped(b.doc)) && !b.doc.deletedAt && !!Y && pnlBookYear(b.doc) === Y;
    }).map(function (b) {
      var t = pnlTotals(pnlClean(b.doc.pnl)), nm = String(b.doc.name || '').replace(/\s+/g, ' ').trim() || 'Untitled P&L', when = pnlBookWhen(b.doc);
      return nm + (when ? ' (' + when + ')' : '') + (isPnlBook(b.doc) ? ', typed on an older version of Greenroom' : '') + ': came in ' + moneyCents(t.income) + ', went out ' + moneyCents(t.out) + ', net ' + moneyCents(t.net);
    }).sort();
    check('P&Ls typed by hand in Greenroom for ' + Y + ': totals with no dates, so not in this pack', pnlsIn.length, 0,
      'Give your CPA each one’s PDF from Greenroom (its page, PDF)', pnlsIn);
    var labels = [];
    out.concat(nc).forEach(function (r) { if (r.book && labels.indexOf(r.book) < 0) labels.push(r.book); });
    var bookNames = tours.map(function (t) { return t.name; }).concat(off ? ['Off Tour'] : []);
    labels.forEach(function (l) { if (bookNames.indexOf(l) < 0) bookNames.push(l); });
    var delAt = {}, delNames = [], delKey = function (n) { return n.replace(/\s+/g, ' ').trim().toLowerCase(); };
    (Array.isArray(inp.deleted) ? inp.deleted : []).forEach(function (d) {
      var n = String(d && d.name || 'Untitled tour');
      if (!(delKey(n) in delAt)) { delAt[delKey(n)] = 0; delNames.push(n); }
      delAt[delKey(n)] += 1;
    });
    return {
      year: Y, artist: artist, business: biz, made: String(inp.made || ''), today: today, soFar: Y === today.slice(0, 4),
      rows: out, notCounted: nc, open: open, checks: checks,
      totals: { income: income, expenses: expenses, taxHeld: taxHeld, net: p1in - p1out, byLine: byLine,
        page1: { income: p1in, deductions: p1out, net: p1in - p1out }, apart: { income: income - p1in, expenses: expenses - p1out } },
      reconcile: reconcile, people: plist, personOf: personOf, necMin: necMin, shows: showList, payers: payers, unmatched1099: unmatched, merch: merch, gear: gear,
      accounts: accounts, books: bookNames,
      deleted: delNames.map(function (n) { var c = delAt[delKey(n)]; return c > 1 ? n + ' (' + c + ' deleted books by that name)' : n; }),
      guaranteeChecks: gChecks, waiting: waiting, landed: landedOut, span: span,
      missing: { reimb: !reimb && tours.length > 0, cardPayments: !feedPays, deposits: !isObj(inp.deposits), history: !!inp.historyPartial,
        waiting: !wt, waitingCharges: !!wt && !wCh, waitingDeposits: !!wt && !wDp, matched: !!wt && !matchedIn }
    };
  }
  function cpaBuds(input, pack) {
    var inp = isObj(input) ? input : {}, p = isObj(pack) ? pack : {}, Y = String(p.year == null ? '' : p.year), C = cpaCents;
    if (!/^\d{4}$/.test(Y)) return [];
    var counted = Array.isArray(p.rows) ? p.rows : [], held = counted.concat(Array.isArray(p.notCounted) ? p.notCounted : []), out = [];
    (Array.isArray(inp.tours) ? inp.tours : []).forEach(function (b) {
      if (!isObj(b) || !isObj(b.doc) || b.doc.deletedAt || !isPnlBook(b.doc)) return;
      var t = b.doc, id = String(b.id == null ? '' : b.id), list = pnlBudList(t), e = pnlEnds(t);
      if (!list.length) return;
      var touches = e.from ? e.from <= Y + '-12-31' && (e.to || e.from) >= Y + '-01-01' : pnlBookYear(t) === Y;
      if (!touches && !held.some(function (r) { return r.bookId === id; })) return;
      var c = calc(t), m = pnlBuds(t, c), L = pnlBudLines(t, c), tags = pnlBudTags(t, list), crew = isObj(t.crew) ? t.crew : {};
      var year = Object.create(null), none = 0, offTour = 0, name = (pnlBookName(t.name) || 'Untitled') + ' (P&L)';
      list.forEach(function (x) { year[x.key] = 0; });
      var budOf = function (r) {
        var head = id + ':' + r.coll + ':', src = String(r.lineSrc || '');
        if ((r.coll !== 'charges' && r.coll !== 'cashLog') || src.indexOf(head) !== 0) return '';
        var k = src.slice(head.length), x = isObj(t[r.coll]) && pnlHas(t[r.coll], k) ? t[r.coll][k] : null;
        if (!isObj(x)) return '';
        var crewId = r.personKey !== 'noname' && String(r.src || '').indexOf(src + ':') === 0 ? String(r.src).slice(src.length + 1) : '';
        if (!crewId && isPeopleCat(t, x.category) && !(r.cents < 0)) return '';
        var line = crewId ? personLine(t, crewId, crew[crewId]) : x.category;
        if (typeof line !== 'string' || !pnlHas(L.label, line)) return '';
        return tags[(r.coll === 'charges' ? 'c:' : 'k:') + k] || (crewId && tags['p:' + crewId]) || '';
      };
      counted.forEach(function (r) {
        if (r.bookId !== id || (r.kind !== 'expense' && r.kind !== 'merch cost')) return;
        var k = budOf(r);
        if (k && k in year) year[k] -= r.cents; else none -= r.cents;
        if (r.book !== name) offTour -= r.cents;
      });
      var rows = m.list.map(function (x) {
        return { key: x.key, name: x.name, plan: x.plan == null ? null : C(x.plan), year: year[x.key] || 0, whole: C(x.spent),
          left: x.left == null ? null : C(x.left), said: pnlBudLeftSaid(x), toPay: C(x.toPay) };
      });
      out.push({ id: id, first: tourStart(t) || studioDays(t)[0] || e.from || '', name: name, when: pnlBookWhen(t),
        rows: rows, none: { year: none, whole: C(m.none) },
        total: { year: rows.reduce(function (n, x) { return n + x.year; }, none), whole: C(m.total) }, offTour: offTour });
    });
    return out.sort(function (a, b) { return (a.first || '9999').localeCompare(b.first || '9999') || a.id.localeCompare(b.id); });
  }
  function cpaBudsOf(pack) {
    return isObj(pack) && Array.isArray(pack.buds) ? pack.buds.filter(function (b) { return isObj(b) && Array.isArray(b.rows); }) : [];
  }
  var CPA_BUD_WHAT = 'Budgets are planning groups made inside a P&L in Greenroom, like everything for one song. They change no total in this package: ' +
    'each expense is still counted once, on its own tax line.';
  function cpaBudNotes(year, buds) {
    var home = (Array.isArray(buds) ? buds : []).some(function (b) { return isObj(b) && !!b.offTour; });
    return [CPA_BUD_WHAT, 'Spent in ' + year + ' is what this package counts for the P&L in ' + year + ', on the day the money moved: each line in its ' +
      'budget, the rest in Not in a budget, so the Total row is the P&L’s expenses in this package.' + (home ? ' A home bill filed on a P&L is in its ' +
      'table and its Total, though Every transaction lists it under Off Tour, with a note naming the P&L.' : '') + ' Spent on the whole P&L and Left are from the ' +
      'P&L’s own Summary, across all its dates. Left also takes off what is still to pay.'];
  }
  function cpaBudOwed(b) {
    var owe = b.rows.filter(function (r) { return r.plan != null && r.toPay > 0; });
    return owe.length ? 'Still to pay, taken off Left and in neither Spent column: ' +
      owe.map(function (r) { return r.name + ' ' + moneyCents(cpaDollars(r.toPay)); }).join('; ') + '.' : '';
  }
  var CPA_TX_HEAD = ['Date money moved', 'Payee or payer', 'Description', 'Amount', 'Bank line ID', 'Account', 'Category', 'Tax line', 'Kind',
    'Book', 'Show date', 'City', 'State', 'Person', 'Receipt', 'Note'];
  function cpaRowNote(r) {
    var how = '';
    if (r.line === '21-labor' && (r.coll === 'charges' || r.coll === 'cashLog')) {
      how = r.howSaved ? 'paid by ' + (cpaHowLabel(r.how) || r.how) + (r.coll === 'cashLog' ? ' (merch cash)' : '')
        : 'how it was paid: not set' + (r.hint ? ' (looks like ' + cpaHowLabel(r.hint) + ')' : '');
    }
    return [r.note, r.reason ? 'not counted: ' + r.reason : '', how, r.keep ? 'marked Gear we’re keeping' : '',
      r.lineCpa && r.kind !== 'not counted' && r.kind !== 'personal' ? 'CPA decides' : ''].filter(Boolean).join('; ');
  }
  function cpaTxRows(pack) {
    var p = isObj(pack) ? pack : { rows: [] };
    return [CPA_TX_HEAD.slice()].concat((p.rows || []).map(function (r) {
      return [r.date, r.who, r.what, cpaDollars(r.cents), r.bankId, r.account, r.category, r.kind === 'not counted' || r.kind === 'personal' ? 'Not counted' : cpaLineText(r.line),
        r.kind, r.book, r.showDate, r.city, r.state, r.person, r.receipt, cpaRowNote(r)];
    }));
  }
  function cpaTypeWords(pack) {
    var t = pack.business && pack.business.type;
    return t ? cpaTaxTypeLabel(t) : 'Tax type not set: Form 1065 assumed';
  }
  function cpaYearWords(pack) {
    return pack.soFar ? pack.year + ' so far (to ' + sumDay(pack.today, true) + ')' : pack.year;
  }
  function cpaSpanWords(pack) {
    var s = isObj(pack.span) ? pack.span : {};
    return s.first ? 'Lines on the books run ' + sumSpan(s.first, s.last) : 'No lines on the books in ' + pack.year;
  }
  var CPA_RULES = [
    'Every bank line once: matched by its bank line ID, counted on the book it is filed on.',
    'Off Tour Debt copies never count: they are on the Not counted tab, saying where the original counts.',
    'The year’s totals are added up from Every transaction, never from tour or Off Tour totals.',
    'Only money received is income, a night’s guarantee or merch once ticked Received: never an expected Deposit Amount; what has not come in yet is an open item.',
    'Each line is dated by when its money moved, so a tour that runs past December 31 is split at that date.'
  ];
  function cpaReconcileLines(pack, short) {
    var r = pack.reconcile;
    var all = [
      ['Money out on every book, line by line', r.A, true], ['less Off Tour Debt copies', -r.B], ['less card bill payments and card balances carried in', -r.C],
      ['less other lines not counted', -r.D], ['= money out counted from the books’ lines', r.E1, true],
      ['plus taken off the top of guarantees and settlements', r.E2], ['= expenses, every line counted', r.E, true],
      ['less listed apart for your CPA (partners’ own costs, charitable gifts, not sorted yet)', -r.Ea], ['= deductions, Form 1065 page 1', r.Ep, true],
      ['Money in, as logged', r.I, true], ['less not received yet', -r.N], ['less merch parked in the bank', -r.P], ['less passed on (tips, crew buyouts)', -r.Q],
      ['plus venue merch cuts and card fees added back from settlements', r.R], ['= income, every line counted', r.J, true],
      ['less listed apart for your CPA (royalties, advances)', -r.Ja], ['= income, Form 1065 page 1', r.Jp, true],
      ['State tax held back (a credit, not an expense)', r.H, true]
    ];
    if (!short) return all;
    var npq = -(r.N + r.P + r.Q);
    return all.filter(function (x) { return x[1] !== 0 || / Form 1065 page 1$/.test(x[0]); }).filter(function (x) { return x[0].indexOf('= money out counted') !== 0; })
      .reduce(function (o, x) {
        if (/^less (not received yet|merch parked|passed on)/.test(x[0])) {
          if (!o.npq) { o.npq = true; o.list.push(['less not received yet, parked in the bank or passed on', npq]); }
        } else o.list.push(x);
        return o;
      }, { list: [], npq: false }).list;
  }
  function cpaReconcileText(pack) {
    var r = pack.reconcile, m = function (c) { return moneyCents(cpaDollars(c)); };
    return 'Money out on every book, line by line ' + m(r.A) + ' − Off Tour Debt copies ' + m(r.B) + ' − card bill payments and card balances carried in ' +
      m(r.C) + ' − other lines not counted ' + m(r.D) + ' = ' + m(r.E1) + ', plus taken off the top of guarantees and settlements ' + m(r.E2) +
      ' = expenses ' + m(r.E) + ', less ' + m(r.Ea) + ' listed apart for your CPA = deductions on Form 1065 page 1 ' + m(r.Ep) +
      '. Money in as logged ' + m(r.I) + ' − not received yet ' + m(r.N) + ' − merch parked ' + m(r.P) + ' − passed on ' + m(r.Q) +
      ' + cuts and fees added back ' + m(r.R) + ' = income ' + m(r.J) + ', less ' + m(r.Ja) + ' listed apart = income on Form 1065 page 1 ' + m(r.Jp) +
      '. This is the books added up line by line (what was paid), not the Budget tab, which counts plans for lines not paid yet.';
  }
  function cpaLinesInOrder(pack) {
    var by = pack.totals.byLine;
    return CPA_LINES.filter(function (l) { return by[l[0]]; }).map(function (l) { return by[l[0]]; });
  }
  function cpaWorkbook(pack) {
    var p = pack, D = cpaDollars, tabs = [], buds = cpaBudsOf(pack);
    var tab = function (name, list, bold) { tabs.push({ name: name, rows: list, bold: bold || [0] }); };
    var t = p.totals, open = p.open.length;
    var missing = [
      p.missing.reimb ? 'Asks to be paid back could not be read: paid-back money is not in this pack.' : '',
      p.missing.cardPayments ? 'Card bill payments the bank feed left out of the books are not listed (they are never a cost).' : '',
      p.missing.deposits ? 'Who sent each bank deposit is not named: deposits go by what they were logged as.' : '',
      p.missing.history ? 'The tour history could not be read: lines dated during a tour may say Off Tour.' : '',
      p.missing.waiting ? 'Bank lines still waiting to be sorted (New charges, New income) are not listed: only the account that linked the cards can read them.' : '',
      p.missing.waitingCharges ? 'Bank charges waiting in New charges could not be read.' : '',
      p.missing.waitingDeposits ? 'Bank deposits waiting in New income could not be read.' : '',
      p.missing.waiting ? 'Deposits that landed for a night whose Received box isn’t ticked are not pointed out: only the account that linked the cards can read them.'
        : p.missing.matched ? 'The deposits matched to nights could not be read, so one that landed for a night whose Received box isn’t ticked is not pointed out.' : '']
      .filter(Boolean);
    var w = p.waiting || {}, wm = function (x) { return moneyCents(D(x.cents)); };
    var wParts = [w.charges && w.charges.n ? sumPlural(w.charges.n, 'bank charge') + ' (' + wm(w.charges) + ') wait in New charges for this band’s books' : '',
      w.loose && w.loose.n ? sumPlural(w.loose.n, 'bank charge') + ' (' + wm(w.loose) + ') wait in New charges with no book picked' : '',
      w.deposits && w.deposits.n ? sumPlural(w.deposits.n, 'bank deposit') + ' (' + wm(w.deposits) + ') wait in New income' : ''].filter(Boolean);
    var readme = [['What', 'Value'],
      ['Business name', p.business.name || p.artist],
      ['Tax type', cpaTypeWords(p) + (p.business.type === 'scorp' || p.business.type === 'sole' ? ' (lines shown are Form 1065’s; your CPA maps them)' : '')],
      ['Artist', p.artist], ['Year', cpaYearWords(p)], ['Lines on the books', cpaSpanWords(p) + (p.span && p.span.first ? ': the first and last day money moved in this package' : '')],
      ['Prepared on', p.made],
      ['Money counted when it moved', 'Yes. Each line is dated by the day its money moved: a charge by its date, a guarantee by the day it landed, a reimbursement by the day it was paid back.'],
      ['Books included', p.books.join(', ') || 'None']];
    if (p.deleted.length) readme.push(['Deleted tours left out', p.deleted.join(', ')]);
    readme.push(['Accounts included', p.accounts.map(function (a) { return a.account; }).join(', ') || 'None']);
    CPA_RULES.forEach(function (r, i) { readme.push([i === 0 ? 'How duplicates were removed' : '', (i + 1) + '. ' + r]); });
    readme.push(['Reconciliation', cpaReconcileText(p)]);
    readme.push(['Totals', 'Form 1065 page 1: income ' + moneyCents(D(t.page1.income)) + ' · deductions ' + moneyCents(D(t.page1.deductions)) + ' · net ' +
      moneyCents(D(t.page1.net)) + '. Listed apart for your CPA (not in those): income ' + moneyCents(D(t.apart.income)) + ', expenses ' +
      moneyCents(D(t.apart.expenses)) + '. State tax held back ' + moneyCents(D(t.taxHeld)) + ': a credit, not in the net.']);
    readme.push(['Open items', open + (open === 1 ? ' item' : ' items') + ' and ' + p.checks.length + ' checks (Checks and open items tab)']);
    if (wParts.length) readme.push(['Not in the books yet', wParts.join('; ') + ', dated in ' + p.year + '. None of it is in this pack: it counts only once someone sorts it in Greenroom, so until then each account’s totals fall short of its statement by these lines.']);
    if (p.landed && p.landed.n) readme.push(['Landed, not ticked Received', sumPlural(p.landed.n, 'deposit') + ' (' + moneyCents(D(p.landed.cents)) +
      ') landed for nights whose Received box isn’t ticked. None of it is counted here: only the tick counts a night’s money. Each is on the Checks and open items tab.']);
    missing.forEach(function (m, i) { readme.push([i === 0 ? 'Could not be read' : '', m]); });
    readme.push(['Not tax advice', 'Your CPA decides every item marked CPA decides.']);
    if (buds.length) readme.push(['Budgets', 'Planning groups made inside a P&L in Greenroom, like everything for one song (Budgets tab). They change no total in ' +
      'this package: each expense is still counted once, on its own tax line.']);
    tab('Read me', readme);
    var tot = [['Form 1065 line', 'Tax line', 'Greenroom categories', 'Amount', 'Lines', 'Note']], bold2 = [0];
    var lineRow = function (b) { return [b.line || '', b.label, b.cats.join(', '), D(b.cents), b.n, b.cpa ? 'CPA decides' : '']; };
    cpaLinesInOrder(p).filter(function (b) { return b.page1; }).forEach(function (b) { tot.push(lineRow(b)); });
    var apart = cpaLinesInOrder(p).filter(function (b) { return !b.page1; });
    if (apart.length) {
      tot.push([]);
      bold2.push(tot.length); tot.push(['Listed apart: not page 1 lines, so in none of the totals below']);
      apart.forEach(function (b) { tot.push(lineRow(b)); });
    }
    tot.push([]);
    bold2.push(tot.length); tot.push(['Other deductions statement']);
    bold2.push(tot.length); tot.push(['Type', 'Amount', 'Lines']);
    cpaLinesInOrder(p).forEach(function (b) {
      if (b.key.indexOf('21-') !== 0) return;
      if (b.key !== '21-other') { tot.push([b.label.replace(/^Other deductions: /, ''), D(b.cents), b.n]); return; }
      Object.keys(b.byCat).sort().forEach(function (c) { tot.push(['Other: ' + c, D(b.byCat[c].cents), b.byCat[c].n]); });
    });
    tot.push([]);
    tot.push(['TOTAL INCOME', '', 'Lines 1a and 7', D(t.page1.income)]);
    tot.push(['TOTAL DEDUCTIONS', '', 'Lines 2 to 21', D(t.page1.deductions)]);
    tot.push(['NET', '', 'Form 1065 page 1', D(t.page1.net), '', 'before what is listed apart and the state tax held back']);
    tot.push([]);
    bold2.push(tot.length); tot.push(['LISTED APART: INCOME', '', 'Royalties, advances', D(t.apart.income), '', 'the CPA decides']);
    bold2.push(tot.length); tot.push(['LISTED APART: EXPENSES', '', 'A partner’s own costs, charitable gifts, not sorted yet', D(t.apart.expenses), '', 'the CPA decides']);
    bold2.push(tot.length); tot.push(['STATE TAX HELD BACK', '', '', D(t.taxHeld), '', 'a credit on that state’s return, not an expense']);
    tab('Totals by tax line', tot, bold2);
    tab('Every transaction', cpaTxRows(p));
    var sh = [['Date', 'City', 'State', 'Venue', 'Guarantee before anything came off', 'VIP', 'Buyouts', 'Merch gross', 'Venue merch cut', 'Card fees',
      'Tax held back', 'Date paid', 'Received', 'Expected, not received (not in the totals)']], bold4 = [0];
    var states = {};
    p.shows.forEach(function (s) { (states[s.state || ''] = states[s.state || ''] || []).push(s); });
    Object.keys(states).sort(function (a, b) { return (a === '') - (b === '') || a.localeCompare(b); }).forEach(function (st) {
      var sum = [0, 0, 0, 0, 0, 0, 0];
      states[st].sort(byDate).forEach(function (s) {
        var v = [s.guarantee, s.vip, s.buyouts, s.merchGross, s.cut, s.fees, s.tax];
        v.forEach(function (x, i) { sum[i] += x; });
        var due = (s.expected || 0) + (s.merchDue || 0);
        sh.push([s.date, s.city, s.state, s.venue].concat(v.map(D), [s.paid, s.received, due ? D(due) : '']));
      });
      bold4.push(sh.length);
      sh.push(['TOTAL ' + (st || 'NO STATE'), '', '', sumPlural(states[st].length, 'show')].concat(sum.map(D), ['', '', '']));
    });
    cpaStateRules(p).forEach(function (n, i) { if (i === 0) sh.push([]); sh.push([n]); });
    tab('Shows by state', sh, bold4);
    var py = [['Payer', 'Gross', 'Came off the top', 'Net', '1099 received (form)', '1099 amount', 'Difference']];
    p.payers.forEach(function (x) {
      var got = x.got.reduce(function (n, g) { return n + cpaCents(g.amount); }, 0);
      py.push([x.payer + (x.city ? ' (' + x.city + ')' : ''), D(x.gross), D(x.off), D(x.gross - x.off), x.got.map(function (g) { return cpa1099Label(g.form); }).join(', '),
        x.got.length ? D(got) : '', x.got.length ? D(got - x.gross) : '']);
    });
    p.unmatched1099.forEach(function (g) { py.push([g.payer, '', '', '', cpa1099Label(g.form), g.amount, 'no payer in the books by this name']); });
    tab('Income by payer', py);
    var m = p.merch, cnt = function (c) { return c == null ? 'not counted yet' : D(c); };
    var mr = [['Merch on hand Jan 1', 'Merch bills this year', 'Merch on hand Dec 31', 'Cost of merch sold'],
      [cnt(m.stockStart), D(m.bills), cnt(m.stockEnd), m.cogs == null ? 'needs both counts' : D(m.cogs)], []];
    var bold6 = [0, mr.length];
    mr.push(['Date', 'City', 'Venue', m.shows.some(function (s) { return s.atNet; }) ? 'Sales (gross, or what the band received)' : 'Sales (gross)',
      'Venue cut', 'Card fees', 'Sales tax', 'Band received', 'Tips set apart', 'Not received yet (not counted)']);
    m.shows.slice().sort(byDate).forEach(function (s) {
      mr.push([s.date, s.city, s.venue, D(s.merchGross), D(s.cut), D(s.fees), D(s.salesTax), D(s.merchBand), D(s.tips), s.merchDue ? D(s.merchDue) : '']);
    });
    if (m.parked.length) {
      mr.push([]);
      bold6.push(mr.length); mr.push(['Merch in the bank, not on a show yet (not counted)', 'Amount', 'Book']);
      m.parked.forEach(function (x) { mr.push([x.date, D(x.cents), x.book]); });
    }
    tab('Merch', mr, bold6);
    var pp = [['Partners (guaranteed payments)'], ['Name', 'Paid', 'Payments']], bold7 = [0, 1];
    p.people.filter(function (x) { return x.partner; }).forEach(function (x) { pp.push([x.name, D(x.cents), x.n]); });
    pp.push([]);
    bold7.push(pp.length); pp.push(['Crew']);
    bold7.push(pp.length);
    pp.push(['Name', 'Title', 'Paid', 'Bank', 'Zelle', 'Check', 'Cash', 'Card', 'PayPal', 'Venmo', 'Cash App', 'Not set', 'Counts toward 1099-NEC',
      'Reimbursed (not counted)', '1099-NEC due', 'W-9 on file']);
    p.people.filter(function (x) { return !x.partner; }).forEach(function (x) {
      pp.push([x.name, x.title, D(x.cents)].concat(CPA_PAY_HOW.map(function (h) { return D(x.how[h.key] || 0); }),
        [D(x.notset), D(x.nec), D(x.reimb), x.due === 'confirm' ? cpaConfirmWords(x) : x.due,
          x.noname ? '' : 'not in Greenroom yet (a later build)']));
    });
    pp.push([]);
    pp.push(['A 1099-NEC is due at ' + moneyCents(D(p.necMin)) + ' or more paid in ' + p.year + ' by bank, Zelle, check or cash. Card, PayPal, Venmo and Cash App report it themselves.']);
    tab('People paid', pp, bold7);
    var gr = [['Date', 'Item', 'Cost', 'Account', 'Book', 'Kept more than a year', '$2,500 or less', 'Note']];
    p.gear.forEach(function (x) {
      var r = x.row;
      gr.push([r.date, r.who, D(-r.cents), r.account, r.book, x.kept, -r.cents <= CPA_BIG_BUY ? 'yes' : 'no',
        x.kept === 'check' ? 'a big buy: is it kept more than a year?' : 'marked Gear we’re keeping']);
    });
    tab('Gear and big buys', gr);
    var nr = [['Date', 'Payee or payer', 'Description', 'Amount', 'Reason', 'Where it is counted', 'Book', 'Bank line ID']];
    p.notCounted.forEach(function (r) { nr.push([r.date, r.who, r.what, D(r.cents), r.reason, r.where, r.book, r.bankId]); });
    tab('Not counted', nr);
    var ck = [['Account', 'Money in', 'Money out', 'Lines', 'First line', 'Last line']], bold10 = [0];
    p.accounts.forEach(function (a) { ck.push([a.account, D(a.inc), D(a.outc), a.n, a.first || '', a.last || '']); });
    ck.push([]);
    bold10.push(ck.length); ck.push(['What', 'Date', 'Amount', 'Book', 'What to do']);
    p.open.forEach(function (o) { ck.push([cpaCap(o.what), o.date, D(o.cents), o.book, o.todo]); });
    ck.push([]);
    bold10.push(ck.length); ck.push(['Check', 'Lines', 'Amount', 'What to do']);
    p.checks.forEach(function (c) {
      ck.push([c.what, c.n, c.cents ? D(c.cents) : '', c.todo]);
      (c.list || []).forEach(function (x) { ck.push(['    • ' + x]); });
    });
    tab('Checks and open items', ck, bold10);
    if (buds.length) {
      var bt = [], bold11 = [];
      buds.forEach(function (b, i) {
        if (i) bt.push([]);
        bold11.push(bt.length); bt.push([b.name + (b.when ? ', ' + b.when : '')]);
        bold11.push(bt.length); bt.push(['Budget', 'Plan', 'Spent in ' + p.year, 'Spent on the whole P&L', 'Left']);
        b.rows.forEach(function (r) { bt.push([r.name, r.plan == null ? '' : D(r.plan), D(r.year), D(r.whole), r.left == null ? '' : D(r.left)]); });
        bt.push(['Not in a budget', '', D(b.none.year), D(b.none.whole), '']);
        bt.push(['TOTAL', '', D(b.total.year), D(b.total.whole), '']);
        var owe = cpaBudOwed(b);
        if (owe) bt.push([owe]);
      });
      bt.push([]);
      cpaBudNotes(p.year, buds).forEach(function (n) { bt.push([n]); });
      tab('Budgets', bt, bold11);
    }
    return tabs;
  }
  function cpaPdfModel(pack, made, openMax, caps) {
    var p = pack, D = cpaDollars, t = p.totals, r = p.reconcile, cap = openMax > 0 ? openMax : 12, m$ = function (c) { return moneyCents(D(c)); };
    var lim = isObj(caps) ? caps : {};
    var capped = function (list, n, size, where) {
      if (!(n > 0) || list.length <= n) return { rows: list, more: [] };
      var keep = list.slice().sort(function (a, b) { return size(b) - size(a); }).slice(0, n);
      return { rows: list.filter(function (x) { return keep.indexOf(x) >= 0; }), more: ['…and ' + (list.length - n) + ' more on the workbook’s ' + where + ' tab.'] };
    };
    var lineOf = function (b) { return sumLine(cpaShortLine(b.key), D(b.cents), sumPlural(b.n, 'line') + (b.cpa ? ' · CPA decides' : '')); };
    var taxLines = cpaLinesInOrder(p).filter(function (b) { return b.page1; }).map(lineOf);
    var apart = cpaLinesInOrder(p).filter(function (b) { return !b.page1; }).map(function (b) {
      return [cpaShortLine(b.key), b.key === 'state-credit' ? 'a credit on that state’s return' : sumPlural(b.n, 'line') + (b.cpa ? ' · CPA decides' : ''), D(b.cents)];
    });
    var adds = cpaReconcileLines(p, true).map(function (x) { return sumLine(x[0], D(x[1]), ''); });
    var math = 'How the year adds up: money out on every book, line by line ' + m$(r.A) + ' − Off Tour Debt copies ' + m$(r.B) +
      ' − card bill payments and card balances carried in ' + m$(r.C) + ' − other lines not counted ' + m$(r.D) + ' + taken off the top of guarantees and settlements ' +
      m$(r.E2) + ' = expenses ' + m$(r.E) + (r.Ea ? ', ' + m$(r.Ea) + ' of it listed apart' : '') + '. Money in as logged ' + m$(r.I) +
      ' − not received yet, parked or passed on ' + m$(r.N + r.P + r.Q) + (r.R ? ' + venue cuts and card fees added back ' + m$(r.R) : '') + ' = income ' + m$(r.J) +
      (r.Ja ? ', ' + m$(r.Ja) + ' of it listed apart' : '') + '.';
    var rules = 'Every bank line once; Off Tour Debt copies never count; only money received is income; each line dated by when its money moved. The workbook’s Read me has every step.';
    var states = {};
    var stateAt = function (k) { return states[k || 'No state'] || (states[k || 'No state'] = { gross: 0, tax: 0, shows: {} }); };
    (p.shows || []).forEach(function (s) { if (String(s.date).slice(0, 4) === p.year) stateAt(s.state).shows[s.book + '|' + s.date + '|' + s.city] = true; });
    p.rows.forEach(function (r) {
      var pnlNight = r.coll === 'otherIncome' && r.account === 'Typed by hand' && !!r.state && r.kind === 'income';
      if (!pnlNight && (r.coll !== 'shows' || (r.kind !== 'income' && r.kind !== 'tax held back'))) return;
      var s = stateAt(r.state);
      if (r.kind === 'income') s.gross += r.cents; else s.tax -= r.cents;
      s.shows[r.book + '|' + r.showDate + '|' + r.city] = true;
    });
    var stAll = Object.keys(states).sort(function (a, b) { return (a === 'No state') - (b === 'No state') || a.localeCompare(b); }).map(function (k) {
      var s = states[k];
      return { k: k, gross: s.gross, row: [k, Object.keys(s.shows).length, D(s.gross), s.tax ? D(s.tax) : ''] };
    });
    var stCut = capped(stAll, lim.states, function (x) { return x.gross * 1000 + x.row[1]; }, 'Shows by state');
    var st = stCut.rows.map(function (x) { return x.row; });
    var per = stAll.length > 16 ? 3 : 2, tall = Math.ceil(st.length / per), stRows = [];
    for (var i = 0; i < tall; i++) {
      var stRow = [];
      for (var j = 0; j < per; j++) stRow = stRow.concat(j ? [''] : [], st[i + j * tall] || ['', '', '', '']);
      stRows.push(stRow);
    }
    var stCols = per === 3
      ? [{ t: 'State', w: 29 }, { t: 'Shows', w: 36, a: 'r' }, { t: 'Money', w: 56, a: 'r', money: true }, { t: 'Tax held', w: 47, a: 'r', money: true }]
      : [{ t: 'State', w: 44 }, { t: 'Shows', w: 38, a: 'r' }, { t: 'Show money', w: 86, a: 'r', money: true }, { t: 'Tax held back', w: 76, a: 'r', money: true }];
    var stGap = [{ t: '', w: per === 3 ? 6 : 12 }];
    var crewAll = p.people.filter(function (x) { return !x.partner && (x.due === 'yes' || x.due === 'confirm'); });
    var crewCut = capped(crewAll, lim.crew, function (x) { return x.nec; }, 'People paid');
    var crew = crewCut.rows.map(function (x) {
      var hows = CPA_PAY_HOW.filter(function (h) { return h.nec && x.how[h.key]; }).map(function (h) { return h.label; });
      return [x.name, [x.title, x.due === 'confirm' ? cpaConfirmWords(x) : hows.join(', ')].filter(Boolean).join(' · '), D(x.nec)];
    });
    var partnersAll = p.people.filter(function (x) { return x.partner; });
    var partnersCut = capped(partnersAll, lim.partners, function (x) { return x.cents; }, 'People paid');
    var partners = partnersCut.rows.map(function (x) { return [x.name, sumPlural(x.n, 'payment'), D(x.cents)]; });
    var groups = [], gAt = {};
    p.open.forEach(function (o) {
      var g = cpaOpenGroup(o.what);
      if (!(g in gAt)) { gAt[g] = groups.length; groups.push({ what: g, n: 0, cents: 0 }); }
      groups[gAt[g]].n += 1; groups[gAt[g]].cents += o.cents;
    });
    groups.sort(function (a, b) { return b.cents - a.cents || b.n - a.n || a.what.localeCompare(b.what); });
    var shown = groups.slice(0, cap);
    var more = groups.length > cap ? '…and ' + sumPlural(groups.length - cap, 'more kind') + ' of item. ' : '';
    var w = p.waiting || {};
    var wn = (w.charges ? w.charges.n : 0) + (w.loose ? w.loose.n : 0), wc = (w.charges ? w.charges.cents : 0) + (w.loose ? w.loose.cents : 0);
    var waitWords = [wn ? sumPlural(wn, 'bank charge') + ' (' + m$(wc) + ')' : '', w.deposits && w.deposits.n ? sumPlural(w.deposits.n, 'bank deposit') + ' (' + m$(w.deposits.cents) + ')' : '']
      .filter(Boolean).join(' and ');
    var waitNote = waitWords ? ['Not in the books yet: ' + waitWords + ' wait to be sorted in Greenroom; none of it is in this package.'] : [];
    var eachNote = p.open.length ? 'Each item, and ' + sumPlural(p.checks.length, 'more thing') + ' to check, on the workbook’s last tab.'
      : sumPlural(p.checks.length, 'thing') + ' to check on the workbook’s last tab.';
    var openNotes = waitNote.concat([more + eachNote + ' Not tax advice: your CPA decides every item marked CPA decides.']);
    var lines = { key: 'lines', title: 'Totals by tax line', lines: taxLines, total: { label: 'Total income (lines 1a and 7)', amount: D(t.page1.income) },
      more: [{ label: 'Total deductions (lines 2 to 21)', amount: D(t.page1.deductions) }, { label: 'Net (Form 1065 page 1)', amount: D(t.page1.net) }],
      notes: [math, rules] };
    var details = [];
    if (apart.length) details.push({ title: 'Listed apart: in none of the totals above', cols: [{ t: 'Item', w: 190 }, { t: 'Note', w: 210 }, { t: 'Amount', w: 104, a: 'r', money: true }],
      rows: apart, notes: [] });
    if (stRows.length) details.push({ title: 'States played (show money on the day it landed; $0 if none yet)',
      cols: per === 3 ? stCols.concat(stGap, stCols, stGap, stCols) : stCols.concat(stGap, stCols), rows: stRows, notes: stCut.more.concat(cpaStateRules(p)) });
    details.push({ title: 'Crew who need a 1099-NEC', cols: [{ t: 'Crew', w: 120 }, { t: 'How it was paid', w: 300 }, { t: 'Toward the 1099-NEC', w: 84, a: 'r', money: true }],
      rows: crew.length ? crew : [['No one', '', '']],
      notes: crewCut.more.concat([(crew.length ? 'Paid ' : 'No one was paid ') + m$(p.necMin) + ' or more by bank, Zelle, check or cash' +
        (crew.length ? '; "to confirm" where payments with no method set decide it.' : '.')]) });
    if (partners.length) details.push({ title: 'Partners’ guaranteed payments (or distributions: the CPA decides)',
      cols: [{ t: 'Partner', w: 190 }, { t: 'Payments', w: 210 }, { t: 'Paid', w: 104, a: 'r', money: true }], rows: partners, notes: partnersCut.more });
    details.push({ title: 'Open items', cols: [{ t: 'Open item', w: 260 }, { t: 'How many', w: 140 }, { t: 'Amount', w: 104, a: 'r', money: true }],
      rows: shown.length ? shown.map(function (g) { return [g.what, sumPlural(g.n, 'item'), D(g.cents)]; }) : [['None', '', '']], notes: openNotes });
    cpaBudsOf(p).forEach(function (b, i) {
      if (!i) details.push({ title: 'Budgets', newPage: true, notes: cpaBudNotes(p.year, cpaBudsOf(p)) });
      var rows = b.rows.map(function (r) { return [r.name, r.plan == null ? '' : D(r.plan), D(r.year), D(r.whole), r.said]; })
        .concat([['Not in a budget', '', D(b.none.year), D(b.none.whole), ''], ['Total', '', D(b.total.year), D(b.total.whole), '']]);
      var owe = cpaBudOwed(b), tb = { title: b.name, cols: [{ t: 'Budget', w: 150 }, { t: 'Plan', w: 78, a: 'r', money: true },
        { t: 'Spent in ' + p.year, w: 84, a: 'r', money: true }, { t: 'Spent on the whole P&L', w: 92, a: 'r', money: true }, { t: 'Left', w: 100, a: 'r' }],
        rows: rows, bold: [rows.length - 1], notes: owe ? [owe] : [], cont: b.name + ', continued' };
      if (b.when) tb.sub = b.when;
      details.push(tb);
    });
    return {
      kind: 'cpa', kicker: 'Year-End CPA Package', title: p.business.name || p.artist || 'CPA package',
      sub: [p.business.name && p.business.name !== p.artist ? p.artist : '', cpaTypeWords(p), cpaYearWords(p), 'money counted when it moved'].filter(Boolean).join(' · ') +
        '. ' + cpaSpanWords(p) + '.',
      stats: [{ k: 'Income', v: D(t.page1.income) }, { k: 'Deductions', v: D(t.page1.deductions) }, { k: 'Net', v: D(t.page1.net), net: true }],
      sections: [lines], details: details, notes: [], made: made || p.made,
      adds: { key: 'adds', title: 'How the year adds up', lines: adds, notes: ['The books added up line by line (what was paid), not the Budget tab.'] },
      apartList: { key: 'apart', title: 'Listed apart for your CPA', lines: apart.map(function (a) { return sumLine(a[0], a[2], a[1]); }),
        notes: ['In none of the totals above: the CPA decides each.'] },
      openList: { key: 'open', title: 'Open items', lines: groups.map(function (g) { return sumLine(g.what, D(g.cents), sumPlural(g.n, 'item')); }),
        notes: waitNote.concat([eachNote]).map(function (n) { return n.replace('on the workbook’s last tab', 'in the workbook (Checks and open items)'); }) }
    };
  }
  var CPA_OPEN_GROUPS = [
    [/^Off Tour Debt copy with no line/, 'Off Tour Debt copies with no line on the Off Tour book'],
    [/^the same bank line is on two books/, 'The same bank line on two books'],
    [/^a loan payment/, 'Loan payments: the interest part'],
    [/^a line with no category yet/, 'Lines with no category yet (counted)'],
    [/^crew pay with no name/, 'Crew pay with no name on it (counted)'],
    [/^a total typed in with no date/, 'Totals typed in with no date (counted)'],
    [/^income typed in with no date/, 'Income typed in with no date (counted)'],
    [/^a card balance carried into/, 'Card balances carried in, not matched to charges'],
    [/^owed, carried in/, 'Owed going in (not money that moved)'],
    [/^owed to /, 'Asks to be paid back, not paid back yet'],
    [/^the booking agent holds more/, 'The booking agent holds more than their share'],
    [/^the promoter still owes/, 'Guarantee parts the promoter still owes'],
    [/^part of the guarantee .* paid earlier/, 'Guarantee parts paid earlier (dated with the rest)'],
    [/^a guarantee to sort/, 'Guarantees to sort (counted)'],
    [/^guarantee /, 'Guarantees not received yet'],
    [/^merch in the bank/, 'Merch in the bank, not on a show yet'],
    [/^merch /, 'Merch not received yet']
  ];
  function cpaOpenGroup(what) {
    var w = String(what == null ? '' : what);
    for (var i = 0; i < CPA_OPEN_GROUPS.length; i++) if (CPA_OPEN_GROUPS[i][0].test(w)) return CPA_OPEN_GROUPS[i][1];
    return cpaCap(w);
  }
  var CPA_SHORT = { '2': 'Cost of goods sold (Form 1125-A)', '16a': 'Depreciation, or small items expensed', '21-meals': 'Meals (full price)',
    '21-other': 'Other (by category in the workbook)', 'k13a': 'Charitable contributions', 'partner': 'A partner’s own return', 'royalty': 'Royalties',
    'advance': 'Advance (income or a loan)', 'state-credit': 'State tax held back', 'unsorted': 'Not sorted yet (no category)' };
  function cpaShortLine(key) {
    var l = cpaLineInfo(key), lab = cpaCap(CPA_SHORT[key] || l.label.replace(/^Other deductions: /, ''));
    return (l.line ? (/^\d/.test(l.line) ? 'Line ' + l.line : l.line) + ' ' : '') + lab;
  }
  function cpaPdfPages(bytes) {
    var s = '', n = Math.min(bytes ? bytes.length : 0, 6000);
    for (var i = 0; i < n; i++) s += String.fromCharCode(bytes[i]);
    var m = /\/Type \/Pages [^>]*\/Count (\d+)/.exec(s);
    return m ? +m[1] : 0;
  }
  var CPA_PDF_STEPS = [[12], [10], [8], [6], [5], [4], [3], [3, { crew: 12 }], [3, { crew: 8, partners: 8 }],
    [3, { crew: 8, partners: 8, states: 24 }], [3, { crew: 6, partners: 6, states: 18 }], [3, { crew: 4, partners: 4, states: 12 }],
    [3, { crew: 3, partners: 3, states: 6 }]];
  function cpaPdfBytes(pack, made) {
    var bare = cpaBudsOf(pack).length ? Object.assign({}, pack, { buds: [] }) : pack;
    var out = null, step = CPA_PDF_STEPS[CPA_PDF_STEPS.length - 1];
    for (var i = 0; i < CPA_PDF_STEPS.length; i++) {
      out = summaryPdf(cpaPlain(cpaPdfModel(bare, made, CPA_PDF_STEPS[i][0], CPA_PDF_STEPS[i][1])), made || pack.made);
      if (cpaPdfPages(out) <= 2) { step = CPA_PDF_STEPS[i]; break; }
    }
    return bare === pack ? out : summaryPdf(cpaPlain(cpaPdfModel(pack, made, step[0], step[1])), made || pack.made);
  }
  function cpaPlain(v) {
    if (typeof v === 'string') return v.replace(/[‘’]/g, '\'').replace(/[“”]/g, '"');
    if (Array.isArray(v)) return v.map(cpaPlain);
    if (isObj(v)) { var o = {}; Object.keys(v).forEach(function (k) { o[k] = cpaPlain(v[k]); }); return o; }
    return v;
  }
  function cpaConfirmWords(x) {
    return 'to confirm: ' + moneyCents(cpaDollars(x.notset)) + ' with no method set' + (x.looks ? ' (looks like ' + x.looks + ')' : '');
  }
  var CPA_STATE_RULES = { CA: 'California holds back 7% from nonresident performers paid over $1,500 a year (Form 592-B): a credit on its return.' };
  function cpaStateRules(pack) {
    var seen = {};
    (pack.shows || []).forEach(function (s) { if (String(s.date).slice(0, 4) === pack.year) seen[s.state] = true; });
    (pack.rows || []).forEach(function (r) { if (r.coll === 'shows') seen[r.state] = true; });
    return Object.keys(CPA_STATE_RULES).filter(function (k) { return seen[k]; }).map(function (k) { return CPA_STATE_RULES[k]; });
  }
  function cpaCap(s) { s = String(s == null ? '' : s); return s.charAt(0).toUpperCase() + s.slice(1); }
  function cpaCsvCell(v) {
    if (typeof v === 'number') return isFinite(v) ? v.toFixed(2) : '';
    var t = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(t)) t = '\'' + t;
    return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }
  function cpaCsvText(pack) {
    return cpaTxRows(pack).map(function (r) { return r.map(cpaCsvCell).join(','); }).join('\r\n') + '\r\n';
  }
  function cpaCsvBytes(pack) {
    var b = [0xEF, 0xBB, 0xBF].concat(utf8(cpaCsvText(pack)));
    var out = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) out[i] = b[i];
    return out;
  }
  function cpaFileName(year, artist, which) {
    var a = String(artist == null ? '' : artist).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'Artist';
    var end = which === 'workbook' ? '_CPA-Workbook.xlsx' : which === 'ledger' ? '_Ledger.csv' : '_CPA-Summary.pdf';
    return String(year || '') + '_' + a + end;
  }
  var HOME_DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var HOME_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  var HOME_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function homeMins(t) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(t == null ? '' : t).trim());
    if (!m) return null;
    var h = +m[1], mi = +m[2];
    return h > 23 || mi > 59 ? null : h * 60 + mi;
  }
  function homeTime(mins) {
    var m = ((Math.round(num(mins)) % 1440) + 1440) % 1440;
    return pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  }
  function homeHour12(mins) {
    var h = Math.floor(mins / 60) % 24;
    return { h: h % 12 === 0 ? 12 : h % 12, mi: mins % 60, pm: h >= 12 };
  }
  function homeClock(t) {
    var m = typeof t === 'number' ? t : homeMins(t);
    if (m == null) return '';
    var x = homeHour12(((m % 1440) + 1440) % 1440);
    return x.h + ':' + pad(x.mi) + ' ' + (x.pm ? 'PM' : 'AM');
  }
  function homeSpan(time, mins) {
    var a = homeMins(time);
    if (a == null) return '';
    var len = Math.round(num(mins));
    if (!(len > 0)) return homeClock(a);
    var b = (a + len) % 1440, x = homeHour12(a), y = homeHour12(b);
    return x.pm === y.pm && len < 720 ? x.h + ':' + pad(x.mi) + ' - ' + homeClock(b) : homeClock(a) + ' - ' + homeClock(b);
  }
  function whose(name) {
    var n = String(name == null ? '' : name).trim();
    return n + (/s$/i.test(n) ? '’' : '’s');
  }
  var TEAM_LEVELS = [['todo', 'To Do only'], ['crew', 'Crew access'], ['view', 'View only'], ['manager', 'Manager access']];
  var TEAM_TITLES = [{ title: 'Manager', level: 'manager' }, { title: 'Booking agent', level: 'crew' }, { title: 'Business manager', level: 'view' },
    { title: 'Publicist', level: 'todo' }, { title: 'Label', level: 'todo' }, { title: 'Lawyer', level: 'todo' }, { title: 'Assistant', level: 'crew' },
    { title: 'Other', level: 'todo' }];
  function teamLevelName(level) {
    var hit = TEAM_LEVELS.filter(function (l) { return l[0] === level; })[0];
    return hit ? hit[1] : 'To Do only';
  }
  function teamTitleLevel(title) {
    var hit = TEAM_TITLES.filter(function (t) { return t.title === title; })[0];
    return hit ? hit.level : 'todo';
  }
  function teamLevelHeld(level, held) { return level === held || level === 'todo' || held === 'manager'; }
  function teamLevelWords(level, name, artist, said, noBooks) {
    var n = String(name == null ? '' : name).trim(), who = n || 'They', a = whose(artist), s = n ? 's' : '';
    var yes = said ? '' : ' ' + who + ' say' + s + ' yes first.';
    if (level === 'manager') {
      return who + ' can also edit every current and future tour on ' + a + ' page and see its budget, ' + (noBooks ? '' : 'and read past tours\u2019 budgets, ') + 'including logged charges and which card each was on, ' +
        'but can\u2019t delete a tour. ' + who + ' can\u2019t link or sort bank cards, and see' + s + ' no Off Tour book and nobody\u2019s MY PAY.' + yes;
    }
    if (level === 'view') {
      return who + ' also see' + s + ' every tour on ' + a + ' page, past ones too: its budget, what each person was paid, P&Ls, summaries and the business manager sheet, with logged charges and which card each was on. ' +
        who + ' can\u2019t change any of it, and see' + s + ' no Off Tour book and nobody\u2019s MY PAY.' + yes;
    }
    if (level === 'crew') {
      return who + ' also see' + s + ' every current and future tour on ' + a + ' page the way Crew do: day sheets, guest list, crew list and chat. No money.' + yes;
    }
    return who + ' see' + s + ' ' + a + ' To Do List and who is on the team. No tours and no money.';
  }
  function teamRowWords(v) {
    var x = v || {}, title = String(x.title || x.role || '').trim(), out = [], yes = x.yes && x.yes !== 'todo';
    if (x.waiting) out.push([title, 'Waiting on their yes'].filter(Boolean).join(' \u00b7 '));
    else out.push([title, yes ? teamLevelName(x.yes) : ''].filter(Boolean).join(' \u00b7 '));
    if (yes && x.by) out.push('Given by ' + x.by + (x.byLeft ? ', who left' : ''));
    return out.filter(Boolean);
  }
  function teamPlanLines(plan, level) {
    var p = plan || {}, seat = function (x) { return x.level === 'editor' ? 'Manager' : x.level === 'viewer' ? 'Crew' : ''; };
    var rows = function (k) { return Array.isArray(p[k]) ? p[k] : []; }, out = [];
    rows('team').forEach(function (x) { out.push(level === 'view' ? 'Comes off ' + x.name : 'On ' + x.name + ' as ' + (seat(x) || 'Crew')); });
    rows('on').forEach(function (x) { out.push('Already on ' + x.name + (seat(x) ? ' as ' + seat(x) : '')); });
    if (level && level !== 'todo' && level !== 'view') rows('give').forEach(function (x) { out.push('Joins ' + x.name + ' as ' + (seat(x) || 'Crew') + ' when they say yes'); });
    rows('left').forEach(function (x) { out.push('Left ' + x.name + ': only an invite they Join puts them back'); });
    rows('back').forEach(function (x) { out.push('Taken off ' + x.name + ': only an invite they Join puts them back'); });
    rows('off').forEach(function (x) { out.push('Not on ' + x.name); });
    return out;
  }
  function teamAskWords(x) {
    var a = whose(String(x && x.artist || '').trim() || 'this artist'), by = String(x && x.by || '').trim() || 'Someone';
    var lvl = teamLevelName(x && x.level), title = String(x && x.title || '').trim();
    if (x && x.kind === 'given') return by + ' asked ' + (x.name || 'someone') + ' onto ' + a + ' team with ' + lvl + '.';
    if (x && x.kind === 'taken') {
      return x.level ? by + ' lowered ' + (x.name || 'someone') + ' to ' + lvl + ' on ' + a + ' team.' : by + ' took ' + (x.name || 'someone') + ' off ' + a + ' team.';
    }
    if (x && x.kind === 'road') return 'You\u2019re asked to work ' + (x.tour || 'this tour') + '.';
    return by + ' asks you onto ' + a + ' team' + (title ? ' as ' + title : '') + ', with ' + lvl + '.';
  }
  function teamJoinWords(level, artist, noBooks) {
    var a = whose(String(artist || '').trim() || 'this artist');
    if (level === 'manager') {
      return 'Say yes and you can edit every current and future tour on ' + a + ' page and see its budget, ' + (noBooks ? '' : 'and read past tours\u2019 budgets, ') + 'including logged charges and which card each was on, ' +
        'but you can\u2019t delete a tour. You can\u2019t link or sort bank cards, and you see no Off Tour book and nobody\u2019s MY PAY. ' +
        'Those tours\u2019 people see your name and can reach you. Leave any time.';
    }
    if (level === 'view') {
      return 'Say yes and you can see every tour on ' + a + ' page, past ones too: its budget, what each person was paid, P&Ls, summaries and the business manager sheet, with logged charges and which card each was on. ' +
        'You can\u2019t change any of it, and you see no Off Tour book and nobody\u2019s MY PAY. You\u2019re on no tour, so its people don\u2019t see your name. Leave any time.';
    }
    return 'Say yes and you\u2019re on every current and future tour on ' + a + ' page. Those tours\u2019 people see your name and can reach you, ' +
      'and you see the day sheets, guest list, crew list and chat. No money. Leave any time.';
  }
  function teamWhyWords(why, noView) {
    if (why === 'member') return 'They\u2019re in the band, so they don\u2019t need a team seat. Add them to a tour from its crew list.';
    if (why === 'leaving') return 'You can\u2019t change anyone\u2019s access while the band is deciding on you.';
    if (why === 'runner_only') return 'On this page only the person who runs it gives Manager access' + (noView ? '.' : ' or View only.');
    if (why === 'runner') return 'They run this page.';
    if (why === 'soon') return 'You asked them today. Try again tomorrow.';
    if (why === 'wait') return 'They said no this week. Try again next week.';
    if (why === 'many') return 'You\u2019ve asked a lot of people this month. Try again later.';
    if (why === 'unconfirmed') return 'Until Greenroom has confirmed this page, you can ask people on its tours.';
    return 'That didn\u2019t go through. Try again.';
  }
  function listMine(t, me) { return !!t && !!me && (t.assignedTo ? t.assignedTo === me : t.createdBy === me); }
  function listPatch(before, after) {
    var a = before || {}, b = after || {}, out = {};
    ['body', 'date', 'time', 'mins', 'repeat'].forEach(function (k) {
      if (k in b && String(a[k] == null ? '' : a[k]) !== String(b[k] == null ? '' : b[k])) out[k] = b[k];
    });
    if ('assignedTo' in b && (a.assignedTo || null) !== (b.assignedTo || null)) out.assignedTo = b.assignedTo || null;
    if (Array.isArray(b.subs)) {
      var was = Array.isArray(a.subs) ? a.subs : [], put = [], drop = [];
      b.subs.forEach(function (s) {
        var old = was.filter(function (x) { return x.id === s.id; })[0];
        if (!old) put.push({ id: s.id, body: s.body, done: !!s.done });
        else if (String(old.body) !== String(s.body)) put.push({ id: s.id, body: s.body });
      });
      was.forEach(function (s) { if (!b.subs.some(function (x) { return x.id === s.id; })) drop.push(s.id); });
      if (put.length || drop.length) out.subs = { put: put, drop: drop };
    }
    return out;
  }
  function listReportee(t, me) {
    var ed = (t && Array.isArray(t.editedBy) ? t.editedBy : []).filter(function (u) { return u && u !== me; });
    if (ed.length) return ed[ed.length - 1];
    return t && t.createdBy && t.createdBy !== me ? t.createdBy : '';
  }
  var TODO_CAT_MAX = 30;
  function todoCatClean(s) {
    var t = Array.from(String(s == null ? '' : s)).map(function (ch) {
      var c = ch.codePointAt(0);
      var hidden = c < 32 || (c >= 127 && c <= 159) || c === 173 || (c >= 8203 && c <= 8207) || (c >= 8232 && c <= 8238) ||
        (c >= 8288 && c <= 8292) || c === 65279;
      return hidden ? ' ' : ch;
    }).join('').replace(/\s+/g, ' ').trim();
    return t && Array.from(t).length <= TODO_CAT_MAX ? t : '';
  }
  function todoCatBuiltin(name, builtins) {
    var low = String(name == null ? '' : name).toLowerCase();
    return (Array.isArray(builtins) ? builtins : []).filter(function (c) {
      return Array.isArray(c) && (String(c[0]).toLowerCase() === low || String(c[1]).toLowerCase() === low);
    })[0] || null;
  }
  function todoCatPick(name, builtins, customs) {
    var n = todoCatClean(name), low = n.toLowerCase();
    if (!n) return null;
    var b = todoCatBuiltin(n, builtins);
    if (b) return { cat: b[0], name: '' };
    var c = (Array.isArray(customs) ? customs : []).filter(function (x) { return String(x == null ? '' : x).toLowerCase() === low; })[0];
    if (c) return { cat: 'other', name: String(c) };
    return { cat: 'other', name: n, fresh: true };
  }
  function todoCatList(builtins, customs, items) {
    var own = [], seen = {};
    var put = function (name) {
      var n = todoCatClean(name), low = n.toLowerCase();
      if (!n || seen[low] || todoCatBuiltin(n, builtins)) return;
      seen[low] = true;
      own.push({ cat: 'other', name: n, label: n });
    };
    (Array.isArray(customs) ? customs : []).forEach(put);
    (Array.isArray(items) ? items : []).forEach(function (x) { if (x && x.cat === 'other' && x.catName) put(x.catName); });
    var b = (Array.isArray(builtins) ? builtins : []).filter(Array.isArray).map(function (c) { return { cat: String(c[0]), name: '', label: String(c[1]) }; });
    return b.filter(function (c) { return c.cat !== 'other'; }).concat(own, b.filter(function (c) { return c.cat === 'other'; }));
  }
  function todoCatHas(c, x) {
    if (!isObj(c) || !isObj(x)) return false;
    if (c.cat !== 'other') return x.cat === c.cat;
    if (x.cat !== 'other') return false;
    var n = todoCatClean(x.catName).toLowerCase();
    return c.name ? n === String(c.name).toLowerCase() : !n;
  }
  var NUDGE_HOURS = 12;
  function nudgeLeft(at, now) {
    var t = typeof at === 'number' ? at : Date.parse(String(at == null ? '' : at));
    if (!isFinite(t)) return 0;
    return Math.max(0, t + NUDGE_HOURS * 3600e3 - num(now));
  }
  function nudgeAgainWords(at, now) {
    var left = nudgeLeft(at, now);
    if (!(left > 0)) return 'now';
    var mins = Math.ceil(left / 60e3);
    if (mins < 60) return 'in ' + mins + (mins === 1 ? ' minute' : ' minutes');
    var hrs = Math.ceil(mins / 60);
    return 'in ' + hrs + (hrs === 1 ? ' hour' : ' hours');
  }
  function nudgeWords(why, first) {
    var named = String(first == null ? '' : first).trim(), who = named || 'them';
    if (why === 'soon') return 'You nudged ' + who + ' about this one already. You can nudge again in a while.';
    if (why === 'too_many') return 'That’s a lot of nudges for ' + who + ' today. Try again tomorrow.';
    if (why === 'done') return 'That task is done.';
    if (why === 'nobody') return 'That task isn’t handed to anyone.';
    if (why === 'self') return 'That task is yours.';
    if (why === 'moved') return 'That task was handed to someone else.';
    if (why === 'not_on') return 'A nudge can’t reach ' + who + ' from this list.';
    if (why === 'documents') return 'Agree to Greenroom’s documents first.';
    return 'That task isn’t there any more.';
  }
  function listWords(why) {
    if (why === 'no_thanks') return 'They said no for now.';
    if (why === 'many') return 'You\u2019ve sent a lot of invites today. Try tomorrow.';
    if (why === 'many_lists') return 'You\u2019re on as many lists as Greenroom allows. Leave one first.';
    if (why === 'full') return 'This list has room for 20 people.';
    if (why === 'long') return 'That\u2019s more than a shared list can hold.';
    if (why === 'hands_full') return 'They have a lot on this list already.';
    if (why === 'removed') return 'Greenroom took these words off.';
    if (why === 'already') return 'That task is already on this list.';
    if (why === 'others') return 'Someone else is on this list, so it stays with them. You can leave it.';
    if (why === 'not_yours') return 'Only the person who wrote it, or whoever owns the list, can do that.';
    if (why === 'documents') return 'Agree to Greenroom\u2019s documents first.';
    return 'That list isn\u2019t there any more.';
  }
  function homeMinsWords(mins) {
    var m = Math.round(num(mins));
    if (!(m > 0)) return '';
    if (m < 60) return m + ' min';
    if (m % 60 === 0) return (m / 60) + (m === 60 ? ' hour' : ' hours');
    if (m % 30 === 0) return (m / 60) + ' hours';
    return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  }
  function homeDow(date) { var d = parseDay(date); return d ? d.getDay() : -1; }
  function homeDateWords(date, today) {
    var d = parseDay(date);
    if (!d) return '';
    var t = parseDay(today) ? today : tourToday(), n = daysBetween(t, date);
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n === -1) return 'Yesterday';
    if (n > 1 && n < 7) return HOME_DOW[d.getDay()];
    var md = HOME_DOW[d.getDay()].slice(0, 3) + ', ' + HOME_MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate();
    return String(date).slice(0, 4) === String(t).slice(0, 4) ? md : HOME_MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate() + ', ' + d.getFullYear();
  }
  function homeSmallHours(time) {
    var m = homeMins(time);
    return m != null && m < ROLLOVER_HOURS * 60;
  }
  function homeClockDay(date, time, today) {
    return parseDay(date) && date !== today && homeSmallHours(time) ? addDays(date, 1) : date;
  }
  function homeNightDay(day, time, today) {
    return parseDay(day) && day !== today && homeSmallHours(time) ? addDays(day, -1) : day;
  }
  function homeWhen(date, time, today) {
    var t = parseDay(today) ? today : tourToday();
    var day = date === t && homeSmallHours(time) ? 'Tonight' : homeDateWords(homeClockDay(date, time, t), t);
    return [day, homeClock(time)].filter(Boolean).join(' · ');
  }
  function homeRepeatWords(rep) {
    var r = String(rep || '');
    if (r === 'day') return 'Every day';
    if (r === 'weekdays') return 'Weekdays';
    if (r === 'week') return 'Every week';
    if (r === 'month') return 'Every month';
    var i = HOME_KEYS.indexOf(r);
    return i >= 0 ? 'Every ' + HOME_DOW[i] : '';
  }
  function homeDaysWords(days) {
    var set = {};
    (Array.isArray(days) ? days : []).forEach(function (d) { d = +d; if (d >= 0 && d <= 6 && d === Math.floor(d)) set[d] = true; });
    var on = [0, 1, 2, 3, 4, 5, 6].filter(function (d) { return set[d]; });
    if (!on.length) return 'Not scheduled';
    if (on.length === 7) return 'Every day';
    if (on.join() === '1,2,3,4,5') return 'Weekdays';
    if (on.join() === '0,6') return 'Weekends';
    return on.map(function (d) { return HOME_DOW[d].slice(0, 3); }).join(' ');
  }
  var HOME_MON_RE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  var HOME_WD_FULL = '(sunday|monday|tuesday|wednesday|thursday|friday|saturday)';
  var HOME_WD_ABBR = '(sun|mon|tues?|weds?|thu(?:rs?)?|fri|sat)';
  var HOME_TMRW = '(?:tomm?orr?ow|tmrw|tmw|tmr|2moro)', HOME_TONIGHT = '(?:tonight|tonite|2nite)';
  var HOME_PART = '(\\s+(?:in\\s+the\\s+)?(?:morning|afternoon|evening|night))?';
  var HOME_SAYS_WHEN = new RegExp('^\\s+(?:' + HOME_WD_FULL + '\\b|' + HOME_MON_RE + '\\.?\\s+\\d|today\\b|' + HOME_TONIGHT + '\\b|' + HOME_TMRW + '\\b|at\\b|on\\b|by\\b)', 'i');
  var HOME_GOES_ON = new RegExp('^\\s+(?:about|after|also|and|backstage|before|behind|but|down|downstairs|downtown|every|for|from|here|if|in|inside|into|near|next|off|or|out|outside|over|please|pls|re|sharp|so|the|then|there|this|till|to|under|until|up|upstairs|via|with|' + HOME_WD_ABBR + ')\\b', 'i');
  var HOME_NIGHT = new RegExp('\\b' + HOME_TONIGHT + '\\b|\\bat\\s+night\\b|\\b(?:' + HOME_TMRW + '|' + HOME_WD_FULL + '|' + HOME_WD_ABBR + ')\\s+night\\b');
  var HOME_DAY_WORD = new RegExp('\\b(?:' + HOME_TMRW + '|' + HOME_WD_FULL + '|' + HOME_WD_ABBR + ')\\b', 'gi');
  var HOME_WD_ANY = '(?:' + HOME_WD_FULL + '|' + HOME_WD_ABBR + ')s?';
  var HOME_DAY_ANY = '(?:' + HOME_WD_ANY + '|today|' + HOME_TONIGHT + '|' + HOME_TMRW + ')';
  var HOME_WD_NEXT = new RegExp('^\\s*,?\\s*(?:(?:and|or)\\s+|&\\s*)?' + HOME_DAY_ANY + '\\b', 'i');
  var HOME_WD_BEFORE = new RegExp('\\b' + HOME_DAY_ANY + '\\s*,?\\s*(?:(?:and|or)\\s+|&\\s*)?$', 'i');
  var HOME_METER = /^(?:[1-4]\/2|[1-7]\/4|[135679]\/8|12\/8|[13579]\/16|7\/11)$/;
  var HOME_NOT_DATE = /(?:^\s*(?:invoice|inv|po|sold(?:\s+out)?|size|part|take|score|rank|song|quantize|snake|toms?)|\b(?:is|rated|cord|wire|cable|toms))\s*$/i;
  var HOME_SLASH_DAYS = 92;
  var HOME_DAY_NAME = /\b(?:manic|blue|stormy|ruby|black|cyber|bloody|good|lazy)\s*$/i;
  var HOME_TITLE_END = '\\s+(?:covers?|remix|mashup|lyrics|chords|tabs)\\s*$';
  var HOME_TITLE_TAIL = new RegExp("^(?:\\s+(?:[A-Z][\\w'’]*|on|in|of|the|and|my|a))*" + HOME_TITLE_END);
  var HOME_TITLE_TAIL_ANY = new RegExp("^(?:\\s+[\\w'’]+)*" + HOME_TITLE_END, 'i');
  var HOME_BAND_BEFORE = /\b(?:open(?:ing)?\s+for|support(?:ing)?(?:\s+for)?)\s*$/i;
  var HOME_NOT_HOUR = /^\s*(?:set\s+(?:the\s+)?)?(?:capo|gain|volume|vol|mids?|treble|reverb|delay|tempo|knob|pedal|tips?|tax|rate|cap|limit|reorder|restock|shirts?|tees?|hoodies?|hats?|beanies|stickers?|buttons?|posters?|patches?|cds?|vinyl|tapes?)\s*$/i;
  var HOME_LENGTH = /\b(?:length|run\s*time|runtime|runs?|is|gets?|mesa|boogie)\s*$/i;
  var HOME_SET = /\b(?:set|intro|outro|encore|headliner|opener|support|track|changeover)\s*$/i;
  var HOME_MON_NAME = /^(?:jan|apr(?:il)?|may|jun(?:e)?|aug(?:ust)?)$/i;
  var HOME_GIVE = /\b(?:comp|give|pay|owe|tell|text)\s*$/i;
  var HOME_DAY_ONLY = new RegExp('^\\s*(?:(?:on|next|this)\\s+)?(?:' + HOME_DAY_ANY + '|' + HOME_MON_RE + '\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?)\\s*$', 'i');
  var HOME_BY_VERB = /\b(?:stop|swing|drop|come|pop|go|stand|walk|pass|drive|get|run)\s+by\s*$/i;
  var HOME_IN_VERB = /\b(?:load|check|sign|turn|log|move|clock|hand|fill|pull|call)\s*$/i;
  var HOME_IN_PHRASE = /\b(?:load|check|sign|turn|log|move|clock|hand|fill|pull|call)\s+in\s*$/i;
  function homeWeekdayIndex(w) {
    w = String(w).toLowerCase().slice(0, 3);
    return HOME_KEYS.indexOf(w);
  }
  function homeMonthIndex(m) { return ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(String(m).toLowerCase().slice(0, 3)); }
  function homeNextWeekday(today, dow, inclusive) {
    var n = ((dow - homeDow(today)) + 7) % 7;
    if (n === 0 && !inclusive) n = 7;
    return addDays(today, n);
  }
  function homeWeekStart(date) { return addDays(date, -homeDow(date)); }
  function homeSpanOf(m) {
    var a = +m[1], b = +m[4], pm = /p/i.test(m[6]);
    if (a < 1 || a > 12 || b < 1 || b > 12 || +(m[2] || 0) > 59 || +(m[5] || 0) > 59) return null;
    var start = (a % 12) * 60 + +(m[2] || 0) + (m[3] ? (/p/i.test(m[3]) ? 720 : 0) : (pm ? 720 : 0));
    var end = (b % 12) * 60 + +(m[5] || 0) + (pm ? 720 : 0);
    if (start === end) return null;
    if (!m[3] && start > end) start -= 720;
    if (start < 0) start += 1440;
    if (end <= start) end += 1440;
    return { start: start, mins: end - start };
  }
  function parseTaskWords(text, now, dayIfNone, only, keep) {
    var raw = String(text == null ? '' : text);
    var n = now instanceof Date ? now.getTime() : (now == null ? Date.now() : +now);
    if (!isFinite(n)) n = Date.now();
    var today = tourToday(n), noDay = parseDay(dayIfNone) ? dayIfNone : today, thisYear = +today.slice(0, 4);
    var s = raw, left = raw, date = '', time = '', repeat = '', spanMins = 0, found = false;
    var cased = /[a-z]/.test(raw);
    var asIs = { body: raw.trim(), date: '', time: '', repeat: '' };
    var songVerb = /^\s*(?:learn(?:ing)?|cover(?:ing)?)\s+/i.exec(raw);
    var songAt = songVerb && (!cased || /^[A-Z\d]/.test(raw.slice(songVerb[0].length))) ? songVerb[0].length : -1;
    var inSong = function (m) {
      if (songAt < 0 || m.index < songAt) return false;
      var low = function (x) { return cased ? x : x.toLowerCase(); };
      if (/^(?:at|on|by|next|this)\s/.test(low(m[0])) || /\b(?:at|on|by|due|until|till|before|after|from)\s*$/.test(low(s.slice(0, m.index)))) return false;
      return /^[A-Z]/.test(m[0]) || /[AP]M\b/.test(m[0]) || (/^\d/.test(m[0]) && !s.slice(songAt, m.index).trim());
    };
    var nameGoesOn = function (end) {
      var after = s.slice(end);
      return cased && /^\s[A-Z]/.test(after) && !HOME_SAYS_WHEN.test(after);
    };
    var titled = function (m, end) {
      var before = s.slice(0, m.index), after = s.slice(end);
      return /^['’]s\b/i.test(after) || /\b(?:the|an?|my|our|called|named|titled)\s*$/i.test(before) || HOME_WD_NEXT.test(after) || HOME_WD_BEFORE.test(before) ||
        HOME_DAY_NAME.test(before) || (cased ? HOME_TITLE_TAIL : HOME_TITLE_TAIL_ANY).test(after) || /^\s+night\s+(?:lights|football|live|fever)\b/i.test(after) ||
        /^\s*(?:learn|cover)\s*$/i.test(before) || /\bevery\s+(?:other|second|2nd|third|3rd)\s*$/i.test(before) ||
        (cased && /^[A-Z]/.test(m[0]) && (HOME_BAND_BEFORE.test(before) || /\b(?:After|Before)\s*$/.test(before)));
    };
    var wordNext = function (after) {
      return (cased ? /^\s+[a-z]/ : /^\s+[a-z]/i).test(after) && !HOME_SAYS_WHEN.test(after) && !HOME_GOES_ON.test(after);
    };
    var isLed = function (m) { return /\b(?:at|by|before|after|until|till|from)\s*$/i.test(s.slice(0, m.index)); };
    var lastOf = function (res, skip) {
      var best = null, hits = [];
      res.forEach(function (r) {
        var re = new RegExp(r.re, 'gi'), m;
        while ((m = re.exec(s))) {
          if (m[0] === '') { re.lastIndex++; continue; }
          if (only && (m.index >= only[1] || m.index + m[0].length <= only[0])) continue;
          var stop = m.index + m[0].length, end = stop - (r.word ? (m[r.word] || '').length : 0);
          if (inSong(m) || (skip && skip(m))) continue;
          if (r.name && nameGoesOn(end)) continue;
          if (r.title && titled(m, end)) continue;
          if (r.ok && !r.ok(m)) continue;
          if (r.v && !r.v(m)) continue;
          var hit = { m: m, r: r, at: m.index };
          hits.push(hit);
          var bestEnd = best ? best.m.index + best.m[0].length : 0;
          var holds = best && m.index <= best.m.index && stop >= bestEnd, held = best && m.index >= best.m.index && stop <= bestEnd;
          if (!best || holds || (!held && m.index > best.m.index)) best = hit;
        }
      });
      if (best) best.hits = hits;
      return best;
    };
    var cutOut = function (hit, kind) {
      var from = hit.m.index, to = from + hit.m[0].length, head = s.slice(0, from);
      found = true;
      if ((hit === span ? /\b(?:before|after)\s*$/i : /\b(?:before|after|until|till|from)\s*$/i).test(head)) return;
      if (hit.r.inN && HOME_IN_VERB.test(head)) from += 2;
      else if (!/^(?:at|on|by)\b/i.test(hit.m[0])) {
        var lead = /(?:^|\s)(at|by|until|till|from|for|(?:on|by)\s+the)\s*$/i.exec(head);
        if (lead && !(/^by$/i.test(lead[1]) && HOME_BY_VERB.test(head)) && !(/^for$/i.test(lead[1]) && /\S/.test(s.slice(to)))) from = lead.index;
      }
      var blank = new Array(to - from + 1).join(' ');
      s = s.slice(0, from) + blank + s.slice(to);
      if (!(keep && keep[kind])) left = left.slice(0, from) + blank + left.slice(to);
    };
    var said = cased ? raw.trim().replace(/^[A-Z]/, function (c) { return c.toLowerCase(); }) : raw.toLowerCase();
    var hint = new RegExp('\\b(?:' + HOME_TONIGHT + '|evening|afternoon|night)\\b').test(said) ? 'pm' : /\bmorning\b/.test(said) ? 'am' : '';
    var nightWord = HOME_NIGHT.test(said.replace(HOME_DAY_WORD, function (w) { return w.toLowerCase(); }));
    var plainWord = function (m) { return /^every\s/i.test(m[0]) || !wordNext(s.slice(m.index + m[0].length)); };
    var rep = lastOf([
      { re: '\\bevery\\s*day\\b|\\bdaily\\b', name: true, title: true, ok: plainWord, v: function () { return 'day'; } },
      { re: '\\bevery\\s+week\\s*days?\\b|\\bweek\\s*days\\b', name: true, title: true, ok: plainWord, v: function () { return 'weekdays'; } },
      { re: '\\bevery\\s+(?:' + HOME_WD_FULL + '|' + HOME_WD_ABBR + ')s?\\b' + HOME_PART, name: true, word: 3, title: true, v: function (m) { return HOME_KEYS[homeWeekdayIndex(m[1] || m[2])]; } },
      { re: '\\bevery\\s+week\\b|\\bweekly\\b', name: true, title: true, ok: plainWord, v: function () { return 'week'; } },
      { re: '\\bevery\\s+month\\b|\\bmonthly\\b', name: true, title: true, ok: plainWord, v: function () { return 'month'; } }
    ]);
    if (rep) { repeat = rep.r.v(rep.m); cutOut(rep, 'repeat'); }
    var chord = function (m) { return cased && /\s[AP]\.?m\.?$/.test(m[0]); };
    var noonOk = function (m) {
      var before = s.slice(0, m.index);
      if (wordNext(s.slice(m.index + m[0].length)) || /\b(?:round|high)\s*$/i.test(before)) return false;
      if (cased && m[0] !== m[0].toLowerCase() && /\b(?:After|Before|Till|Until)\s*$/.test(before)) return false;
      return !cased || m[0] === m[0].toLowerCase() || isLed(m);
    };
    var span = lastOf([{ re: '\\b(\\d{1,2})(?::(\\d{2}))?\\s*(?:([ap])\\.?m\\.?)?\\s*(?:-|–|—|to)\\s*(\\d{1,2})(?::(\\d{2}))?\\s*([ap])\\.?m\\.?(?![a-z])',
      ok: function (m) { return !chord(m) && !!homeSpanOf(m) && !new RegExp('\\b' + HOME_MON_RE + '\\.?\\s*$', 'i').test(s.slice(0, m.index)); } }]);
    var apOk = function (m) { return !chord(m) && +m[1] >= 1 && +m[1] <= 12 && +(m[2] || 0) <= 59 && !/\d\s*(?:[-–—]|to)\s*$/.test(s.slice(0, m.index)); };
    var tm = span ? null : lastOf([
      { re: '\\b(?:at\\s+)?(\\d{1,2})(?:[:.](\\d{2}))?\\s*([ap])\\.?m\\.?(?![a-z])', kind: 'ap', ok: apOk },
      { re: '\\b(?:at\\s+)?(\\d{1,2}):(\\d{2})([ap])(?![a-z\\d])', kind: 'ap', ok: apOk },
      { re: '\\b(\\d{1,2}):(\\d{2})(?![\\d:])(?!\\s*[ap]\\.?m)', kind: 'colon', ok: function (m) {
        var before = s.slice(0, m.index), after = s.slice(m.index + m[0].length), led = isLed(m);
        if (+m[1] > 23 || +m[2] > 59 || /\b(?:to|the|an?|of)\s*$/i.test(before)) return false;
        if (/[-–—]\s*$/.test(before) || /^\s*(?:[-–—]|to)\s*\d/.test(after)) return false;
        if (/[\d:/]$/.test(before) || /^\//.test(after)) return false;
        if (/^\s+club\b/i.test(after) || /^\s+to\s+[A-Z]/.test(after)) return false;
        if (!led && (m[1] === '0' || HOME_LENGTH.test(before) || (+m[1] <= 2 && HOME_SET.test(before)))) return false;
        return !wordNext(after) || !before.trim() || led; } },
      { re: "\\bat\\s+(\\d{1,2})(?::(\\d{2}))?(?:\\s*o['’]?clock\\b)?(?![\\d:/a-z])(?!\\s*[-–—]\\s*\\d)(?!\\s*[ap]\\.?m)", kind: 'at', name: true, ok: function (m) {
        var before = s.slice(0, m.index), after = s.slice(m.index + m[0].length);
        if (m[2] != null ? +m[1] > 23 || +m[2] > 59 : +m[1] < 1 || +m[1] > 12) return false;
        if (/^(?:%|[.,]\d|[-–—][a-z])/i.test(after) || (wordNext(after) && before.trim() && !HOME_DAY_ONLY.test(before))) return false;
        return m[2] != null || !(HOME_NOT_HOUR.test(before) || /\b(?:sell(?:ing)?|sold|priced?)\b/i.test(before)); } },
      { re: '\\bnoon\\b', kind: 'noon', name: true, title: true, ok: noonOk },
      { re: '\\bmidnight\\b', kind: 'mid', name: true, title: true, ok: noonOk }
    ]);
    if (span) {
      var sp = homeSpanOf(span.m);
      time = homeTime(sp.start); spanMins = sp.mins;
    } else if (tm) {
      var mins, k = tm.r.kind, hr = +tm.m[1], mi = tm.m[2] != null ? +tm.m[2] : 0;
      if (k === 'noon') mins = 720;
      else if (k === 'mid') mins = 0;
      else if (k === 'ap') mins = (hr % 12) * 60 + mi + (/p/i.test(tm.m[3]) ? 720 : 0);
      else if (hr === 0 || hr >= 13) mins = hr * 60 + mi;
      else if (nightWord && hr === 12) mins = mi;
      else if (nightWord && hr <= 4) mins = hr * 60 + mi;
      else if (hr === 12) mins = hint === 'am' ? mi : 720 + mi;
      else if (hint === 'pm') mins = (hr + 12) * 60 + mi;
      else if (hint === 'am') mins = hr * 60 + mi;
      else mins = (hr <= 6 ? hr + 12 : hr) * 60 + mi;
      time = homeTime(mins);
    }
    var clock = span || tm;
    if (clock) {
      var part = /^\s+(?:in\s+the\s+(?:morning|afternoon|evening)|at\s+night)\b/i.exec(s.slice(clock.m.index + clock.m[0].length));
      if (part) clock.m[0] += part[0];
      cutOut(clock, 'time');
    }
    var yearOf = function (mo, d, y) {
      var yr = y ? (y.length === 2 ? 2000 + +y : +y) : thisYear;
      if (y && (yr < thisYear || yr > thisYear + 5)) return '';
      if (y) { var one = yr + '-' + pad(mo) + '-' + pad(d); return parseDay(one) ? one : ''; }
      for (var k = 0; k < 5; k++) {
        var c = (yr + k) + '-' + pad(mo) + '-' + pad(d);
        if (parseDay(c) && c >= today) return c;
      }
      return '';
    };
    var weekday = function (m) {
      var c = homeNextWeekday(today, homeWeekdayIndex(m[2]), /^this$/i.test(m[1] || ''));
      if (/^next$/i.test(m[1] || '') && homeWeekStart(c) === homeWeekStart(today)) c = addDays(c, 7);
      return c;
    };
    var yearRe = '(' + [0, 1, 2, 3, 4, 5].map(function (k) { return thisYear + k; }).join('|') + ')';
    var noRange = '(?!\\s*(?:[-–—&+]|to\\b|thru\\b|through\\b)\\s*\\d)';
    var monthOk = function (m, mon) {
      var before = s.slice(0, m.index);
      if (/^,\s*\d{4}\b/.test(s.slice(m.index + m[0].length))) return false;
      return !(HOME_MON_NAME.test(mon) && !/^on\s/i.test(m[0]) && HOME_GIVE.test(before));
    };
    var nearClock = function (m) {
      if (!clock) return false;
      var at = clock.m.index, end = at + clock.m[0].length, stop = m.index + m[0].length;
      return !s.slice(0, m.index).trim() || (stop <= at && !s.slice(stop, at).trim()) || (end <= m.index && !s.slice(end, m.index).trim());
    };
    var dt = lastOf([
      { re: '\\b' + HOME_TONIGHT + '\\b|\\btoday\\b|\\bthis\\s+(?:morning|afternoon|evening)\\b', name: true, title: true, same: true, roll: 1, v: function () { return today; } },
      { re: '\\b(?:the\\s+)?day\\s+after\\s+' + HOME_TMRW + '\\b', ok: function (m) { return !cased || !/[A-Z]/.test(m[0].slice(1)); }, v: function () { return addDays(today, 2); } },
      { re: '\\b' + HOME_TMRW + '\\b' + HOME_PART, name: true, word: 1, title: true, roll: 1, v: function () { return addDays(today, 1); } },
      { re: '^\\s*tom\\b', ok: function (m) { return !!clock && /^\s*tom$/.test(m[0]); }, roll: 1, v: function () { return addDays(today, 1); } },
      { re: '\\bin\\s+(\\d{1,3})\\s+(day|days|week|weeks)\\b', inN: true, v: function (m) { return addDays(today, +m[1] * (/^w/i.test(m[2]) ? 7 : 1)); } },
      { re: '\\b(?:on\\s+)?(?:(next|this)\\s+)?' + HOME_WD_FULL + '\\b' + HOME_PART, name: true, word: 3, title: true, wd: true, roll: 7, v: weekday },
      { re: '\\b(?:on|(next|this))\\s+' + HOME_WD_ABBR + '\\b' + HOME_PART, name: true, word: 3, title: true, wd: true, roll: 7,
        ok: function (m) { var after = s.slice(m.index + m[0].length); return !wordNext(after) && !/^\s+\d/.test(after); }, v: weekday },
      { re: '\\b()' + HOME_WD_ABBR + '\\b' + HOME_PART, name: true, word: 3, title: true, wd: true, roll: 7, v: weekday,
        ok: function (m) { return nearClock(m) || new RegExp('^,?\\s+(?:' + HOME_MON_RE + '\\.?\\s+\\d|\\d{1,2}/\\d)', 'i').test(s.slice(m.index + m[0].length)); } },
      { re: '\\b(?:on\\s+)?' + HOME_MON_RE + '\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?![\\d/])' + noRange + '(?:,?\\s+' + yearRe + ')?\\b',
        ok: function (m) { return monthOk(m, m[1]); }, v: function (m) { return yearOf(homeMonthIndex(m[1]) + 1, +m[2], m[3]); } },
      { re: '\\b(?:on\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?' + HOME_MON_RE + '\\b(?:,?\\s+' + yearRe + ')?', name: true,
        ok: function (m) { return !/[\d/\-–—]$/.test(s.slice(0, m.index)) && monthOk(m, m[2]); }, v: function (m) { return yearOf(homeMonthIndex(m[2]) + 1, +m[1], m[3]); } },
      { re: '\\b(?:on\\s+)?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?(?![\\d/])', ok: function (m) {
        var before = s.slice(0, m.index), after = s.slice(m.index + m[0].length);
        if (/[\d/#]$/.test(before) || /[-–—]\s*$/.test(before) || /^\s*[-–—]\s*\d/.test(after)) return false;
        if (m[3] || /^on\s/i.test(m[0]) || (/\b(?:by|due|for)\s*$/i.test(before) && !HOME_BY_VERB.test(before))) return true;
        if (HOME_METER.test(m[1] + '/' + m[2]) || HOME_NOT_DATE.test(before) || /\/\S*\s*$/.test(before)) return false;
        if ((before.match(/\b\d{1,2}\/\d{1,2}\b/g) || []).some(function (x) { return !HOME_METER.test(x); })) return false;
        if (/\b(?:in|at)\s*$/i.test(before) && !HOME_IN_PHRASE.test(before)) return false;
        var day = yearOf(+m[1], +m[2]);
        if (clock) return !!day;
        return /^[\s,;:.!?)]*$/.test(after) && !!day && day <= addDays(today, HOME_SLASH_DAYS); },
        v: function (m) { return yearOf(+m[1], +m[2], m[3]); } }
    ].concat(repeat !== 'month' ? [] : [
      { re: '\\b(?:on\\s+the\\s+|the\\s+|on\\s+)(\\d{1,2})(?:st|nd|rd|th)\\b(?:\\s+of\\b)?', name: true, ok: function (m) { return !wordNext(s.slice(m.index + m[0].length)); }, v: function (m) {
        var d0 = parseDay(today);
        for (var k = 0; k < 12; k++) {
          var c = ymd(new Date(d0.getFullYear(), d0.getMonth() + k, +m[1]));
          if (c >= today && +c.slice(8) === +m[1]) return c;
        }
        return ''; } }
    ]), function (m) { return /\b(?:about|re|regarding)\s*$/i.test(s.slice(0, m.index)); });
    if (dt) {
      var days = dt.hits.filter(function (x) { return x === dt || x.m.index + x.m[0].length <= dt.m.index || x.m.index >= dt.m.index + dt.m[0].length; });
      var led = days.filter(function (x) { return /^on\s/i.test(x.m[0]) || /\b(?:by|on|due)\s*$/i.test(s.slice(0, x.m.index)); });
      var dates = days.filter(function (x) { return !x.r.wd; });
      if (dates.length) dt = dates[dates.length - 1];
      date = dt.r.v(dt.m);
      var oneDay = days.every(function (x) { return x.r.v(x.m) === date || (x.r.wd && homeWeekdayIndex(x.m[2]) === homeDow(date)); });
      if (!oneDay && led.length === 1 && days.every(function (x) { return x === led[0] || wordNext(s.slice(x.m.index + x.m[0].length)); })) {
        dt = led[0]; days = led; date = dt.r.v(dt.m); oneDay = true;
      }
      if (!oneDay || (repeat && /\b(?:until|till|thru|through)\s*$/i.test(s.slice(0, dt.m.index)))) return asIs;
      days.forEach(function (x) { cutOut(x, 'date'); });
    }
    var named = !!date && !dt.r.same, small = homeSmallHours(time);
    if (small && named && !repeat && !nightWord && !(tm && tm.r.kind === 'mid') && addDays(date, -1) >= today) date = addDays(date, -1);
    if (repeat && !date) {
      var wi = HOME_KEYS.indexOf(repeat);
      date = wi >= 0 ? homeNextWeekday(today, small ? (wi + 6) % 7 : wi, true) : noDay;
    }
    if (time && !date) date = homeNightDay(noDay, time, today);
    var clockDay = ymd(new Date(n)), soFar = new Date(n).getHours() * 60 + new Date(n).getMinutes();
    if (time && !small && !named && date === today && clockDay !== today) date = addDays(today, 1);
    var twoTurns = !!tm && (tm.r.kind === 'at' || tm.r.kind === 'colon') && !hint && !small && homeMins(time) < 720 && tm.m[1].charAt(0) !== '0';
    if (twoTurns && !repeat && date === today && clockDay === today && homeMins(time) < soFar && homeMins(time) + 720 >= soFar) time = homeTime(homeMins(time) + 720);
    var lastTurn = time && !small ? homeMins(time) + spanMins + (twoTurns ? 720 : 0) : 0;
    if (time && !small && !dt && !repeat && !only && date === today && clockDay === today && lastTurn < soFar) date = addDays(today, 1);
    if (small && !repeat && (dt ? dt.r.roll : !only) && date === today && clockDay !== today && homeMins(time) < soFar) date = addDays(date, dt ? dt.r.roll : 1);
    if (!found) return asIs;
    var body = left.replace(/\s+/g, ' ').trim();
    var edge = /^[\s,;:.\-–—]+/;
    var tail = /(?:[\s,;:.\-–—]+|\s?\bat)$/i;
    for (var i = 0; i < 6; i++) {
      var b2 = body.replace(edge, '').replace(tail, '').trim();
      if (b2 === body) break;
      body = b2;
    }
    var out = { body: body, date: date, time: time, repeat: repeat };
    if (spanMins) out.mins = spanMins;
    return out;
  }
  function homeTaskRead(typed, o) {
    o = isObj(o) ? o : {};
    var raw = String(typed == null ? '' : typed), text = raw.trim();
    var was = o.saved == null ? null : String(o.saved), only = null;
    if (was !== null) {
      if (text === was.trim()) return { body: text, date: '', time: '', repeat: '' };
      var max = Math.min(raw.length, was.length), a = 0, z = 0;
      while (a < max && raw[a] === was[a]) a++;
      while (z < max - a && raw[raw.length - 1 - z] === was[was.length - 1 - z]) z++;
      only = [a, raw.length - z];
    }
    var hand = o.hand === true ? { date: true, time: true, repeat: true } : o.hand;
    var p = parseTaskWords(raw, o.now, o.day, only, hand);
    if (o.hand === true) p.body = text;
    return p;
  }
  var HOME_LIST_MAX = 100;
  function splitPastedList(text) {
    var out = [];
    String(text == null ? '' : text).split(/\r\n|\r|\n|\u2028|\u2029/).forEach(function (line) {
      var s = line.replace(/[\t ]+/g, ' ').trim();
      for (var i = 0; i < 4 && s; i++) {
        var b = s.replace(/^(?:\[[ xX✓✔]?\]|\([ xX✓✔]?\)|[•·▪▫◦‣⁃●○■□☐☑☒✓✔✗✘])\s*/, '')
          .replace(/^(?:[-*+–—]+|\d{1,3}[.)\]:]|\(\d{1,3}\))(?:\s+|$)/, '').trim();
        if (b === s) break;
        s = b;
      }
      if (s) out.push(s);
    });
    return out.slice(0, HOME_LIST_MAX);
  }
  function routineOn(r, date) {
    if (!r || !parseDay(date)) return false;
    var days = Array.isArray(r.days) ? r.days : [];
    if (days.map(Number).indexOf(homeDow(date)) < 0) return false;
    var from = parseDay(r.from) ? r.from : (r.createdAt ? tourToday(+r.createdAt) : '');
    return !from || date >= from;
  }
  function homeMonthDay(start, date) {
    var s = parseDay(start), d = parseDay(date);
    if (!s || !d) return false;
    var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return d.getDate() === Math.min(s.getDate(), last);
  }
  function taskOn(t, date) {
    if (!t || !parseDay(date) || !parseDay(t.date)) return false;
    var rep = String(t.repeat || '');
    if (!rep) return t.date === date;
    if (date < t.date) return false;
    var dow = homeDow(homeSmallHours(t.time) ? addDays(date, 1) : date);
    if (rep === 'day') return true;
    if (rep === 'weekdays') return dow >= 1 && dow <= 5;
    if (rep === 'week') return homeDow(date) === homeDow(t.date);
    if (rep === 'month') return homeMonthDay(t.date, date);
    var i = HOME_KEYS.indexOf(rep);
    return i >= 0 && dow === i;
  }
  function taskDone(t, date) {
    if (!t) return false;
    return t.repeat ? (Array.isArray(t.doneDays) && t.doneDays.indexOf(date) >= 0) : !!t.doneAt;
  }
  function taskLate(t, today) {
    return !!t && !t.repeat && !t.doneAt && parseDay(t.date) && parseDay(today) ? t.date < today : false;
  }
  function taskLateDone(t, today) {
    return !!t && !t.repeat && !!t.doneAt && parseDay(t.date) && parseDay(today) ? t.date < today && tourToday(Date.parse(t.doneAt)) === today : false;
  }
  function taskNext(t, from) {
    if (!t || !parseDay(t.date) || !parseDay(from)) return '';
    if (!t.repeat) return t.date >= from ? t.date : '';
    var d = t.date > from ? t.date : from;
    for (var i = 0; i < 400; i++, d = addDays(d, 1)) if (taskOn(t, d)) return d;
    return '';
  }
  function taskBucket(t, today) {
    if (!t) return 'someday';
    if (t.repeat) {
      if (!parseDay(t.date)) return 'someday';
      if (taskOn(t, today)) return taskDone(t, today) ? 'done' : 'today';
      return taskNext(t, today) ? 'upcoming' : 'done';
    }
    if (t.doneAt) return 'done';
    if (!parseDay(t.date)) return 'someday';
    return t.date <= today ? 'today' : 'upcoming';
  }
  function homeTimeKey(time) {
    var m = homeMins(time);
    return m == null ? 9999 : m < ROLLOVER_HOURS * 60 ? m + 1440 : m;
  }
  function homeGroups(tasks, today) {
    var g = { today: [], upcoming: [], someday: [], done: [] };
    (Array.isArray(tasks) ? tasks : []).forEach(function (t) { if (t) g[taskBucket(t, today)].push(t); });
    var day = function (t) { return t.repeat ? (taskNext(t, today) || t.date || '') : (t.date || ''); };
    var byDay = function (a, b) {
      return String(day(a)).localeCompare(String(day(b))) || homeTimeKey(a.time) - homeTimeKey(b.time) || num(a.createdAt) - num(b.createdAt);
    };
    g.today.sort(byDay); g.upcoming.sort(byDay);
    g.someday.sort(function (a, b) { return num(a.createdAt) - num(b.createdAt); });
    g.done.sort(function (a, b) { return String(b.doneAt || '').localeCompare(String(a.doneAt || '')) || num(b.createdAt) - num(a.createdAt); });
    return g;
  }
  var HOME_ORDER = { awake: -1, event: 0, studio: 0.5, routine: 1, task: 2, extra: 3 };
  function homeDay(o) {
    o = isObj(o) ? o : {};
    var date = o.date, day = isObj(o.day) ? o.day : {};
    var hide = {};
    (Array.isArray(day.hide) ? day.hide : []).forEach(function (id) { hide[id] = true; });
    var doneR = {};
    (Array.isArray(day.doneRoutines) ? day.doneRoutines : []).forEach(function (id) { doneR[id] = true; });
    var items = [];
    var ROLL = ROLLOVER_HOURS * 60;
    var add = function (kind, id, title, sub, time, mins, done, due) {
      if (hide[id]) return;
      var start = homeMins(time), len = Math.round(num(mins));
      var item = { id: id, key: id, kind: kind, title: String(title == null ? '' : title).trim(), sub: sub || '',
        start: start, at: start == null ? null : (start < ROLL ? start + 1440 : start),
        end: start != null && len > 0 ? (start < ROLL ? start + 1440 : start) + len : null, mins: len > 0 ? len : 0, done: !!done, _o: items.length };
      if (due) item.due = due;
      items.push(item);
    };
    (Array.isArray(o.events) ? o.events : []).forEach(function (e) {
      if (!isObj(e)) return;
      add('event', 'event:' + e.id, e.title, e.place || 'Calendar', e.allDay ? '' : e.time, e.mins, false);
    });
    (Array.isArray(o.studio) ? o.studio : []).forEach(function (s) {
      if (isObj(s) && s.id) add('studio', 'studio:' + s.id, s.title, s.sub || '', s.time, s.mins, false);
    });
    (Array.isArray(o.routines) ? o.routines : []).forEach(function (r) {
      if (isObj(r) && routineOn(r, date)) add('routine', 'routine:' + r.id, r.title, 'Routine', r.time, r.mins, doneR[r.id]);
    });
    (Array.isArray(o.tasks) ? o.tasks : []).forEach(function (t) {
      if (!isObj(t)) return;
      var late = parseDay(o.today) && date === o.today && (taskLate(t, o.today) || (o.keepDone && taskLateDone(t, o.today)));
      if (!taskOn(t, date) && !late) return;
      var sub = t.artist || t.listName || (late ? 'Late' : 'Task');
      add('task', t.key || 'task:' + t.id, t.body, sub, late ? '' : t.time, t.mins, taskDone(t, late ? o.today : date), late && !t.artist ? t.date : '');
    });
    (Array.isArray(day.extra) ? day.extra : []).forEach(function (x) {
      if (isObj(x)) add('extra', 'extra:' + x.id, x.title, 'Added for today', x.time, x.mins, x.done);
    });
    var order = HOME_ORDER;
    var timed = items.filter(function (x) { return x.at != null; })
      .sort(function (a, b) { return a.at - b.at || order[a.kind] - order[b.kind] || a._o - b._o; });
    var open = items.filter(function (x) { return x.at == null; })
      .sort(function (a, b) { return order[a.kind] - order[b.kind] || a._o - b._o; });
    timed.concat(open).forEach(function (x) { delete x._o; });
    return { date: parseDay(date) ? date : null, timed: timed, open: open };
  }
  function homeRowOver(hd, item, now) {
    var d = isObj(hd) ? hd : {}, day = parseDay(d.date);
    if (!day || !isObj(item) || item.at == null) return false;
    var when = function (mins) { return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, mins).getTime(); };
    var t = now == null ? Date.now() : +now;
    if (t < when(ROLLOVER_HOURS * 60) || t >= when(1440 + ROLLOVER_HOURS * 60)) return false;
    if (item.end != null) return t >= when(item.end);
    var next = (Array.isArray(d.timed) ? d.timed : []).filter(function (x) { return x && x.at > item.at; })[0];
    return t >= when(next ? next.at : item.at);
  }
  var HOME_AWAKE_WORD = 'AWAKE', HOME_AWAKE_SUB = 'Tap when you’re up', HOME_MORNING_WORD = 'Good morning';
  var HOME_AWAKE_WAIT = 240;
  var HOME_FIT_MINS = 30;
  var HOME_FIT_MAX = 3;
  var HOME_FIT_AFTER = 30;
  var HOME_WAKE_FIRST = 300, HOME_WAKE_LAST = 960;
  function homePlanOff() {
    return { on: false, wake: '', awake: false, up: '', waiting: false, until: null, bed: null, steps: [], fits: {} };
  }
  function homePlan(hd, o) {
    var d = isObj(hd) ? hd : {}, w = isObj(o) ? o : {};
    if (isObj(d.plan)) return d;
    var date = parseDay(d.date) ? d.date : null;
    var copy = function (x) { return Object.assign({}, x); };
    var timed = (Array.isArray(d.timed) ? d.timed : []).filter(isObj).map(copy);
    var open = (Array.isArray(d.open) ? d.open : []).filter(isObj).map(copy);
    var plan = homePlanOff();
    var wake = homeMins(w.wake);
    if (!date || w.fit === false || w.road === true || w.fan === true || wake == null) return { date: date, timed: timed, open: open, plan: plan };
    var ROLL = ROLLOVER_HOURS * 60;
    var onDay = function (m) { return m < ROLL ? m + 1440 : m; };
    var W = onDay(wake);
    var bed = homeMins(w.bed), B = bed == null ? 1440 : onDay(bed);
    if (B <= W) B = 1440 + ROLL;
    plan.on = true; plan.wake = homeTime(wake); plan.bed = B;
    plan.awake = date === w.today && wake >= HOME_WAKE_FIRST && wake <= HOME_WAKE_LAST;
    var up = plan.awake ? homeMins(w.up) : null, A = up == null ? null : Math.max(up, ROLL);
    if (A != null) plan.up = homeTime(up);
    plan.waiting = plan.awake && A == null;
    var room = function (x) { var n = Math.round(num(x.mins)); return n > 0 ? n : HOME_FIT_MINS; };
    var clash = function (a, n, list) { return list.some(function (s) { return s.a < a + n && a < s.b; }); };
    var free = function (from, n, list) {
      for (var s = from, again = true; again;) {
        again = false;
        for (var k = 0; k < list.length; k++) if (list[k].a < s + n && s < list[k].b) { s = list[k].b; again = true; }
      }
      return s;
    };
    var move = function (x, s) {
      if (x.ideal == null && x.start != null) x.ideal = x.start;
      var n = x.end != null && x.at != null ? x.end - x.at : null;
      x.at = s; x.start = s % 1440; x.end = n != null ? s + n : null;
    };
    var cut = function (x) { x.noRoom = true; x.start = null; x.at = null; x.end = null; };
    var idx = function (list) { return function (x) { return list.indexOf(x); }; };
    var events = [], busy = [], moved = [], slept = [], routines = [];
    var mine = timed.some(function (x) { return x.kind !== 'event' && x.kind !== 'studio'; });
    timed.forEach(function (x) {
      if (x.kind === 'studio') return;
      var span = { a: x.at, b: x.at + room(x) };
      if (x.kind === 'event') { events.push(span); busy.push(span); }
      else if (x.kind === 'routine') routines.push(x);
      else if (A != null && x.at < A) slept.push(x);
      else busy.push(span);
    });
    var ti = idx(timed), floor = -Infinity;
    routines.sort(function (a, b) { return a.at - b.at || ti(a) - ti(b); }).forEach(function (r) {
      var n = room(r), e = A != null ? Math.max(r.at, A) : r.at;
      if (e === r.at && !clash(r.at, n, events) && !clash(r.at, n, moved)) { busy.push({ a: r.at, b: r.at + n }); return; }
      var s = free(Math.max(e, floor), n, busy);
      if (s + n > B) { cut(r); return; }
      move(r, s); moved.push({ a: s, b: s + n }); busy.push({ a: s, b: s + n }); floor = s + n;
    });
    slept.sort(function (a, b) { return a.at - b.at || ti(a) - ti(b); }).forEach(function (x) {
      var n = room(x), s = free(A, n, busy);
      if (s + n > B) { cut(x); return; }
      move(x, s); busy.push({ a: s, b: s + n });
    });
    if (plan.awake) {
      var ranks = {};
      (Array.isArray(w.assigned) ? w.assigned : []).forEach(function (t, i) {
        if (isObj(t) && t.key && !(t.key in ranks)) ranks[t.key] = { i: i, due: parseDay(t.due) ? t.due : parseDay(t.date) ? t.date : '' };
      });
      var seen = {}, cands = [];
      open.concat((Array.isArray(w.extra) ? w.extra : []).filter(isObj).map(copy)).forEach(function (x, i) {
        if (x.kind !== 'task' || x.start != null || !x.id || seen[x.id]) return;
        seen[x.id] = true;
        var r = ranks[x.id], artist = x.id.indexOf('todo:') === 0;
        cands.push({ x: x, line: i < open.length, due: (r && r.due) || x.due || date, g: artist ? 1 : 0, i: artist && r ? r.i : i });
      });
      cands.sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : a.g - b.g || a.i - b.i; });
      var from = A != null ? A + HOME_FIT_AFTER : W + HOME_AWAKE_WAIT;
      cands.slice(0, HOME_FIT_MAX).forEach(function (c) {
        var n = room(c.x), s = free(from, n, busy);
        if (s + n > B) { if (c.line) c.x.noRoom = true; return; }
        busy.push({ a: s, b: s + n });
        plan.fits[c.x.id] = s;
        if (!c.line) return;
        c.x.fit = true; c.x.at = s; c.x.start = s % 1440; c.x.end = s + n;
      });
      if (!mine && !Object.keys(plan.fits).length) { plan.awake = false; plan.waiting = false; plan.up = ''; A = null; }
    }
    var lines = timed.concat(open);
    timed = lines.filter(function (x) { return x.at != null; });
    open = lines.filter(function (x) { return x.at == null; });
    var li = idx(lines);
    timed.sort(function (a, b) { return a.at - b.at || HOME_ORDER[a.kind] - HOME_ORDER[b.kind] || li(a) - li(b); });
    open.sort(function (a, b) { return HOME_ORDER[a.kind] - HOME_ORDER[b.kind] || li(a) - li(b); });
    if (plan.awake && A != null) plan.steps.push({ at: A, title: HOME_MORNING_WORD, sub: '' });
    if (plan.waiting) {
      var mark = W + HOME_AWAKE_WAIT, then = timed.filter(function (x) { return x.at >= mark && x.at < 1440; })[0];
      plan.until = then ? then.at : mark;
      plan.steps.push({ at: W, title: HOME_AWAKE_WORD, sub: HOME_AWAKE_SUB });
      var spans = timed.filter(function (x) { return x.kind === 'event'; }).map(function (x) { return { a: x.at, b: x.at + room(x) }; });
      var backs = {};
      spans.forEach(function (e) {
        if (e.a < W || e.b <= W || e.b >= plan.until || backs[e.b]) return;
        if (spans.some(function (f) { return f.a <= e.b && e.b < f.b; })) return;
        backs[e.b] = true;
        plan.steps.push({ at: e.b, title: HOME_AWAKE_WORD, sub: HOME_AWAKE_SUB, back: true });
      });
      plan.steps.sort(function (a, b) { return a.at - b.at; });
    }
    return { date: date, timed: timed, open: open, plan: plan };
  }
  function homeDayPlan(day, p) {
    var o = isObj(day) ? day : {}, w = Object.assign({}, isObj(p) ? p : {}, { today: o.today });
    var off = w.fit === false || w.road === true || w.fan === true || homeMins(w.wake) == null;
    if (off || !parseDay(o.date) || o.date !== o.today) return homePlan(homeDay(o), w);
    var hd = homeDay(Object.assign({}, o, { keepDone: true })), have = {};
    hd.timed.concat(hd.open).forEach(function (x) { have[x.id] = true; });
    var rest = (Array.isArray(w.assigned) ? w.assigned : []).filter(function (t) { return isObj(t) && t.key && !have[t.key]; });
    var hide = isObj(o.day) && Array.isArray(o.day.hide) ? o.day.hide : [];
    var extra = rest.length ? homeDay({ date: o.date, today: o.today, tasks: rest, day: { hide: hide }, keepDone: true }).open : [];
    var out = homePlan(hd, Object.assign({}, w, { extra: extra }));
    if (o.keepDone) return out;
    var kept = {}, base = homeDay(o);
    base.timed.concat(base.open).forEach(function (x) { kept[x.id] = true; });
    out.timed = out.timed.filter(function (x) { return kept[x.id] || x.fit; });
    out.open = out.open.filter(function (x) { return kept[x.id]; });
    return out;
  }
  function homeUpAt(ms) {
    var at = ms == null ? Date.now() : +ms, d = new Date(at);
    if (!isFinite(at) || isNaN(d.getTime())) return { date: '', time: '' };
    return { date: tourToday(at), time: pad(d.getHours()) + ':' + pad(d.getMinutes()) };
  }
  function homeAwakeUp(tl, now, early) {
    var steps = isObj(tl) && Array.isArray(tl.steps) ? tl.steps : [];
    var t = now == null ? Date.now() : +now, hold = dayHold(steps);
    if (!hold || !(t < hold.end)) return false;
    if (early !== true) return dayAt({ steps: steps }, t).held != null;
    var at = new Date(t);
    return tourToday(t) === tl.date && at.getHours() * 60 + at.getMinutes() >= ROLLOVER_HOURS * 60;
  }
  function homeUpCap(date, time, now) {
    var at = homeUpAt(now), m = homeMins(time), n = homeMins(at.time), R = ROLLOVER_HOURS * 60;
    if (m == null || n == null || at.date !== date) return time;
    var on = function (x) { return x < R ? x + 1440 : x; };
    return on(m) > on(n) ? at.time : time;
  }
  function modeSplash(last, now, had) {
    if (last === now) return '';
    if (!last && !(now === 'off' && had)) return '';
    return now === 'off' ? 'OFF TOUR MODE' : 'ON TOUR MODE';
  }
  function homeTimeline(hd, opts) {
    var o = isObj(opts) ? opts : {};
    var d = isObj(hd) ? hd : {};
    var day = parseDay(d.date), tz = typeof o.tz === 'string' ? o.tz : '';
    var items = (Array.isArray(d.timed) ? d.timed : []).filter(function (x) { return x && x.at != null; });
    var wake = isObj(d.plan) && Array.isArray(d.plan.steps) ? d.plan.steps.filter(function (x) { return isObj(x) && x.at != null; }) : [];
    if (wake.length) {
      items = wake.map(function (x) {
        return { kind: 'awake', title: x.title, sub: x.sub || '', at: x.at, id: 'awake:' + x.at, done: false, back: !!x.back };
      }).concat(items).map(function (x, i) { return { x: x, i: i }; })
        .sort(function (a, b) { return a.x.at - b.x.at || (a.x.kind === 'awake' ? 0 : 1) - (b.x.kind === 'awake' ? 0 : 1) || a.i - b.i; })
        .map(function (y) { return y.x; });
    }
    var steps = items.map(function (x) {
      var z = day && tz ? zoneMoment(d.date, x.at, tz) : null;
      var s = { key: x.kind, label: x.title, sub: x.sub || '', name: x.title, band: '', mine: false, at: x.at, id: x.id, done: !!x.done,
        ts: z != null ? z : day ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, x.at).getTime() : null };
      if (x.back) s.back = true;
      var len = x.kind !== 'event' && typeof x.mins === 'number' && isFinite(x.mins) ? Math.round(x.mins) : 0;
      if (len > 0 && len <= 1440) s.mins = len;
      return s;
    });
    return { date: day ? d.date : null, steps: steps, start: steps.length ? steps[0].ts : null, end: steps.length ? steps[steps.length - 1].ts : null };
  }
  function homeCalEvents(raw, from, to) {
    var list = [];
    var inside = function (date) { return !!parseDay(date) && date >= from && date <= to; };
    var push = function (e, date, time, mins, allDay) {
      list.push({ id: String(e.id || ''), title: String(e.title == null ? '' : e.title).trim() || 'Calendar event', date: date, time: time,
        mins: mins, allDay: allDay, place: String(e.place == null ? '' : e.place).trim(), canEdit: !!e.canEdit });
    };
    (Array.isArray(raw) ? raw : []).forEach(function (e) {
      if (!isObj(e) || !e.id || !isFinite(e.start)) return;
      var start = new Date(+e.start * 1000);
      var end = isFinite(e.end) ? new Date(+e.end * 1000) : start;
      if (isNaN(start.getTime()) || isNaN(end.getTime())) return;
      var d, date;
      if (e.allDay) {
        var last = ymd(new Date(Math.max(end.getTime() - 1000, start.getTime())));
        for (date = ymd(start); date <= last && date <= to; date = addDays(date, 1)) if (inside(date)) push(e, date, '', 0, true);
        return;
      }
      var first = tourToday(start.getTime());
      var mins = Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
      if (inside(first)) push(e, first, pad(start.getHours()) + ':' + pad(start.getMinutes()), mins, false);
      if (start.getHours() < ROLLOVER_HOURS && mins <= 120) return;
      for (date = addDays(first, 1); date <= to; date = addDays(date, 1)) {
        d = parseDay(date);
        if (!d || new Date(d.getFullYear(), d.getMonth(), d.getDate(), ROLLOVER_HOURS).getTime() >= end.getTime()) break;
        if (inside(date)) push(e, date, '', 0, true);
      }
    });
    return list.sort(function (a, b) {
      return a.date.localeCompare(b.date) || (a.allDay ? 1 : 0) - (b.allDay ? 1 : 0) || homeTimeKey(a.time) - homeTimeKey(b.time) || a.title.localeCompare(b.title);
    });
  }
  function homeEventAt(date, time, mins) {
    var d = parseDay(date);
    if (!d) return null;
    var y = d.getFullYear(), m = d.getMonth(), n = d.getDate();
    if (time == null || time === '') {
      return { start: new Date(y, m, n).getTime() / 1000, end: new Date(y, m, n, 23, 59, 59).getTime() / 1000, allDay: true };
    }
    var at = homeMins(time);
    if (at == null) return null;
    var start = new Date(y, m, n, 0, at < ROLLOVER_HOURS * 60 ? at + 1440 : at).getTime() / 1000, len = Math.round(num(mins));
    return { start: start, end: start + (len > 0 ? len : 60) * 60, allDay: false };
  }
  function homeEventDay(date, time, now) {
    var at = now == null ? Date.now() : now;
    return date === tourToday(at) && ymd(new Date(at)) !== date && !homeSmallHours(time) ? addDays(date, 1) : date;
  }
  var HOME_BAR_NAMES_DEFAULT = true;
  var HOME_BAR_WORD = { event: 'Event', routine: 'Routine', task: 'Task', extra: 'Plan', awake: 'AWAKE', studio: 'Studio' };
  function homeBarText(s, max) {
    var t = String(s == null ? '' : s).replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]|[\u0000-\u001F\u007F\u2028\u2029]/g,
      function (m) { return m.length === 2 ? m : ' '; }).replace(/\s+/g, ' ').trim();
    return Array.from(t).slice(0, max).join('').trim();
  }
  function homeBarLine(tl, o) {
    var w = isObj(o) ? o : {}, t = isObj(tl) ? tl : {};
    var steps = (Array.isArray(t.steps) ? t.steps : []).filter(function (s) {
      return s && s.ts != null && s.ts < w.until && (w.events === true || (s.key !== 'event' && !(s.key === 'awake' && s.back))) && !(s.done && s.ts > w.now)
        && !(s.key === 'awake' && s.label === HOME_MORNING_WORD && s.ts > w.now);
    }).map(function (s) {
      if (s.key === 'awake') {
        var morning = s.label === HOME_MORNING_WORD;
        return Object.assign({}, s, { label: morning ? HOME_MORNING_WORD : HOME_AWAKE_WORD, name: morning ? HOME_MORNING_WORD : HOME_AWAKE_WORD, sub: morning ? '' : HOME_AWAKE_SUB });
      }
      var word = HOME_BAR_WORD[s.key] || 'Event';
      var label = w.names === true ? homeBarText(s.label, 60) || word : word;
      var sub = s.key === 'event' ? 'Calendar' : w.names === true ? homeBarText(s.sub, 30) : '';
      return Object.assign({}, s, { label: label, name: label, sub: sub });
    });
    var live = steps.filter(function (s) { return !s.done; }), hold = dayHold(live);
    if (hold) steps = steps.filter(function (s) { return !s.done || s.ts < live[hold.a].ts || s.ts >= hold.end; });
    return { date: t.date || null, steps: steps, start: steps.length ? steps[0].ts : null, end: steps.length ? steps[steps.length - 1].ts : null };
  }
  function homeBarSteps(tl, now) {
    var steps = isObj(tl) && Array.isArray(tl.steps) ? tl.steps : [];
    var at = dayAt({ steps: steps }, now);
    if (!steps.length || at.over) return [];
    var from = Math.max(at.held != null ? at.held : at.index, 0);
    return steps.slice(from, from + 40).map(function (s) {
      var out = { ts: Math.floor(s.ts / 1000), key: s.key === 'studio' ? 'extra' : s.key, label: s.label, sub: s.sub };
      if (s.mins > 0) out.mins = s.mins;
      return out;
    });
  }
  function homeCountdown(today, start, first) {
    var out = { left: null, right: null };
    if (!parseDay(today) || !parseDay(start) || start < today) return out;
    var chip = function (day, what) {
      var n = daysBetween(today, day);
      return { n: n, words: (n === 1 ? 'day until ' : 'days until ') + what, said: n + (n === 1 ? ' day until ' : ' days until ') + what };
    };
    var f = parseDay(first) && first >= start ? first : '';
    if (!f || f === start) { out.left = chip(start, f ? 'first show' : 'tour'); return out; }
    out.left = chip(start, 'tour');
    out.right = chip(f, 'first show');
    return out;
  }
  function homeMonthShift(date, n) {
    var d = parseDay(date) || new Date();
    return ymd(new Date(d.getFullYear(), d.getMonth() + (n || 0), 1));
  }
  function homeMonth(date) {
    var d = parseDay(date);
    if (!d) return { year: 0, month: 0, title: '', weeks: [] };
    var first = new Date(d.getFullYear(), d.getMonth(), 1), last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    var cur = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay()), weeks = [];
    while (cur <= last) {
      var wk = [];
      for (var i = 0; i < 7; i++) {
        wk.push({ date: ymd(cur), day: cur.getDate(), inMonth: cur.getMonth() === first.getMonth() });
        cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1);
      }
      weeks.push(wk);
    }
    return { year: first.getFullYear(), month: first.getMonth() + 1, title: HOME_MONTHS[first.getMonth()] + ' ' + first.getFullYear(), weeks: weeks };
  }
  var PNL = { minTours: 3, maxTours: 6, pct: 0.25, floor: 250, share: 0.01, top: 3, oldYears: 5, madeLines: 5, nightsMax: 120 };
  var PNL_APART = ['card', 'offdebt', 'loan', 'interest', 'utilities', 'studio'];
  var PNL_NO_FLAG = ['members', 'commission'];
  var PNL_UNIT = { bus: 'day', hotels: 'day', crew: 'day', gas: 'day', food: 'pd', rideshare: 'pd' };
  var PNL_SLOTS = ['Headline', 'Support', 'Other'], PNL_VEHICLES = ['Bus', 'Van', 'Fly', 'Other'];
  var PNL_INCOME = [['guarantee', 'Guarantees, before tax and commission'], ['merch', 'Merch, after the venue’s cut'],
    ['vip', 'VIPs'], ['advance', 'Advances'], ['backend', 'Back end'], ['buyouts', 'Buyouts'], ['other', 'Anything else that came in']];
  var PNL_INCOME_TOP = 2;
  var PNL_OUT = [['bus', 'Bus'], ['crew', 'Crew, with per diems'], ['flights', 'Flights'], ['food', 'Food'], ['hotels', 'Hotels'], ['supplies', 'Supplies'],
    ['transport', 'Transportation'], ['commission', 'Commission'], ['rideshare', 'Uber/Lyft'], ['x-gear', 'Gear'], ['gas', 'Gas'], ['production', 'Production'],
    ['members', 'Members'], ['merch', 'Merch bill'], ['misc', 'Misc']];
  var PNL_EXTRA = [['x-marketing', 'Marketing'], ['x-insurance', 'Insurance'], ['x-visas-and-permits', 'Visas and permits'], ['x-accounting', 'Accounting'], ['x-shipping', 'Shipping']];
  var PNL_MORE = [['studio', 'Studio'], ['card', 'Credit card'], ['offdebt', 'Off Tour Debt'], ['loan', 'Loan'], ['interest', 'Interest charges'], ['utilities', 'Monthly utilities']];
  var PNL_ROWS = [['crew', 'Crew'], ['members', 'Members'], ['bus', 'Bus'], ['gas', 'Gas'], ['hotels', 'Hotels'], ['flights', 'Flights'], ['rideshare', 'Uber/Lyft'],
    ['transport', 'Transportation'], ['food', 'Food'], ['production', 'Production'], ['supplies', 'Supplies'], ['x-gear', 'Gear'], ['merch', 'Merch bill'], ['commission', 'Commission'], ['misc', 'Misc and other']];
  var PNL_APART_ROWS = [['offdebt', 'Off Tour Debt'], ['card', 'Credit card'], ['loan', 'Loan'], ['interest', 'Interest charges'], ['utilities', 'Monthly utilities'], ['studio', 'Studio']];
  var PNL_LINE_KEYS = {};
  PNL_OUT.concat(PNL_EXTRA, PNL_MORE).forEach(function (l) { PNL_LINE_KEYS[l[0]] = true; });
  function pnlHas(m, k) { return Object.prototype.hasOwnProperty.call(m, k); }
  function median(list) {
    var l = (Array.isArray(list) ? list : []).filter(function (v) { return typeof v === 'number' && isFinite(v); }).sort(function (a, b) { return a - b; });
    if (!l.length) return null;
    var m = Math.floor(l.length / 2);
    return l.length % 2 ? l[m] : (l[m - 1] + l[m]) / 2;
  }
  function pnlMoney(v) {
    if (v == null) return null;
    if (typeof v === 'string' && !/[0-9]/.test(v)) return null;
    if (typeof v !== 'number' && typeof v !== 'string') return null;
    var n = num(v);
    return n >= 0 ? cents(n) : null;
  }
  function pnlCount(v) {
    var n = pnlMoney(v);
    return n != null && n > 0 && n <= 9999 ? Math.round(n) : null;
  }
  function pnlLineKey(k) { return pnlHas(PNL_LINE_KEYS, k) || /^x-[a-z0-9-]{1,30}$/.test(String(k)); }
  function pnlWord(v, max) {
    var t = String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
    return Array.from(t).filter(function (ch) { return !/^[\uD800-\uDFFF]$/.test(ch); }).slice(0, max).join('').trim();
  }
  function pnlNight(n) {
    if (!isObj(n) || !parseDay(n.d)) return null;
    var out = { d: n.d }, c = pnlWord(n.c, 50), st = pnlWord(n.st, 20), ct = String(n.ct == null ? '' : n.ct).trim().toUpperCase(), v = pnlWord(n.v, 50), g = pnlMoney(n.g), m = pnlMoney(n.m);
    if (g == null && m == null) return null;
    if (c) out.c = c;
    if (st) out.st = st;
    if (/^[A-Z]{2}$/.test(ct)) out.ct = ct;
    if (v) out.v = v;
    if (g != null) out.g = g;
    if (m != null) out.m = m;
    return out;
  }
  function pnlClean(raw) {
    var r = isObj(raw) ? raw : {}, inc = isObj(r.income) ? r.income : {}, ls = isObj(r.lines) ? r.lines : {};
    var out = { v: 1 };
    ['shows', 'days', 'people'].forEach(function (k) { var n = pnlCount(r[k]); if (n != null) out[k] = n; });
    if (PNL_SLOTS.indexOf(r.slot) >= 0) out.slot = r.slot;
    if (PNL_VEHICLES.indexOf(r.vehicle) >= 0) out.vehicle = r.vehicle;
    out.income = {};
    PNL_INCOME.forEach(function (f) { var n = pnlMoney(inc[f[0]]); if (n != null) out.income[f[0]] = n; });
    out.lines = {};
    Object.keys(ls).forEach(function (k) { var n = pnlMoney(ls[k]); if (n != null && pnlLineKey(k)) out.lines[k] = n; });
    out.other = (Array.isArray(r.other) ? r.other : []).filter(isObj).map(function (x) {
      return { label: otherNote(x.label) || 'Other', amount: pnlMoney(x.amount) };
    }).filter(function (x) { return x.amount != null; }).slice(0, 30);
    var nights = (Array.isArray(r.nights) ? r.nights : []).map(pnlNight).filter(Boolean).slice(0, PNL.nightsMax);
    if (nights.length) out.nights = nights;
    out.from = r.from === 'read' ? 'read' : 'typed';
    if (pnlTypeLabel(r.type)) out.type = r.type;
    var picked = pnlDatesClean(r.dates), played = pnlListClean(r.list), place = out.type === 'show' ? pnlPlaceClean(r.place) : null;
    if (picked.length) out.dates = picked;
    if (played.length) out.list = played;
    if (place) out.place = place;
    return out;
  }
  var PNL_NIGHT_FIELD = { guarantee: 'g', merch: 'm' };
  function pnlNightSum(doc, kind) {
    var f = PNL_NIGHT_FIELD[kind], sum = 0, filled = 0;
    (isObj(doc) && Array.isArray(doc.nights) ? doc.nights : []).forEach(function (n) {
      if (!isObj(n) || n[f] == null) return;
      sum += num(n[f]); filled += 1;
    });
    return { sum: cents(sum), filled: filled };
  }
  function pnlBox(doc, kind) {
    var inc = isObj(doc) && isObj(doc.income) ? doc.income : {};
    if (inc[kind] != null) return num(inc[kind]);
    var n = pnlNightSum(doc, kind);
    return n.filled ? n.sum : null;
  }
  function pnlNightCheck(total, sum, filled) {
    if (!filled) return 'none';
    if (total == null) return 'nototal';
    return cents(num(total) - num(sum)) !== 0 ? 'gap' : 'match';
  }
  function rateHint(total, shows) {
    var t = pnlMoney(total), n = pnlCount(shows);
    return t != null && n ? money(t / n) + ' a show, from ' + sumPlural(n, 'show') : '';
  }
  function pnlNightMatch(fileNights, tourNights) {
    var list = (Array.isArray(tourNights) ? tourNights : []).filter(isObj), taken = [], nights = [], left = [];
    var cityOf = function (c) { return roadCityKey(String(c == null ? '' : c).split(',')[0]); };
    var open = function (f) { return list.filter(function (n) { return taken.indexOf(n) < 0 && f(n); }); };
    (Array.isArray(fileNights) ? fileNights : []).filter(isObj).forEach(function (f) {
      var g = pnlMoney(f.guarantee), m = pnlMoney(f.merch);
      if (g == null && m == null) return;
      var day = parseDay(f.date) ? f.date : '', city = cityOf(f.city), hit = null;
      if (day) {
        var same = open(function (n) { return n.d === day; });
        hit = same.filter(function (n) { return (city && cityOf(n.c) === city) || (!!f.venue && pnlWord(f.venue, 50).toLowerCase() === String(n.v || '').toLowerCase()); })[0] || same[0] || null;
      } else if (city) {
        var fits = open(function (n) { return cityOf(n.c) === city; });
        if (fits.length === 1) hit = fits[0];
      }
      if (!hit) { left.push({ date: day, city: pnlWord(String(f.city == null ? '' : f.city).split(',')[0], 40), g: g, m: m }); return; }
      taken.push(hit);
      nights.push(Object.assign({}, hit, g != null ? { g: g } : {}, m != null ? { m: m } : {}));
    });
    return { nights: nights, left: left };
  }
  function pnlTotals(doc) {
    var d = isObj(doc) ? doc : {}, sum = function (m) { return Object.keys(m).reduce(function (n, k) { return n + num(m[k]); }, 0); };
    var box = Object.assign({}, isObj(d.income) ? d.income : {});
    ['guarantee', 'merch'].forEach(function (k) { var v = pnlBox(d, k); if (v != null) box[k] = v; });
    var inn = sum(box);
    var out = sum(isObj(d.lines) ? d.lines : {}) + (Array.isArray(d.other) ? d.other : []).reduce(function (n, x) { return n + num(x && x.amount); }, 0);
    return { income: cents(inn), out: cents(out), net: cents(cents(inn) - cents(out)) };
  }
  var PNL_DOLLARS = /^(USD|US ?\$|\$|(US |UNITED STATES )?DOLLARS?)$/;
  var PNL_CURRENCY = { GBP: '£', '£': '£', POUND: '£', POUNDS: '£', 'BRITISH POUNDS': '£', 'POUNDS STERLING': '£', STERLING: '£', EUR: '€', '€': '€', EURO: '€', EUROS: '€',
    AUD: 'Australian dollars', 'AUSTRALIAN DOLLARS': 'Australian dollars', 'A$': 'Australian dollars', CAD: 'Canadian dollars', 'CANADIAN DOLLARS': 'Canadian dollars', 'C$': 'Canadian dollars',
    NZD: 'New Zealand dollars', 'NEW ZEALAND DOLLARS': 'New Zealand dollars', 'NZ$': 'New Zealand dollars', JPY: '¥', '¥': '¥', YEN: '¥' };
  function pnlFromRead(out) {
    var o = isObj(out) ? out : {}, inc = isObj(o.income) ? o.income : {}, ls = isObj(o.lines) ? o.lines : {};
    var raw = { shows: o.shows, income: inc, lines: {}, other: [], from: 'read' };
    Object.keys(ls).forEach(function (k) {
      if (k === 'gear') raw.lines['x-gear'] = ls[k];
      else if (pnlHas(PNL_LINE_KEYS, k)) raw.lines[k] = ls[k];
      else if (pnlMoney(ls[k]) != null) raw.other.push({ label: k, amount: ls[k] });
    });
    (Array.isArray(o.other) ? o.other : []).forEach(function (x) { raw.other.push(x); });
    var doc = pnlClean(raw), warn = [], gap = 0;
    var printed = isObj(o.printedTotals) ? pnlMoney(o.printedTotals.out) : null, sum = pnlTotals(doc).out;
    if (printed != null && cents(printed - sum) !== 0) {
      warn.push('The file says ' + money(printed) + ' went out. These lines add up to ' + money(sum) + '.');
      if (cents(printed - sum) > 0) gap = cents(printed - sum);
    }
    var cur = pnlCurrencyWarn(o.currency);
    if (cur) warn.push(cur);
    var gross = pnlMoney(inc.merchGross);
    if (gross != null && doc.income.merch == null) warn.push('The file only shows gross merch: ' + money(gross) + '. Type what the band kept.');
    return { doc: doc, warn: warn, gap: gap };
  }
  function pnlAdd(m, k, v) { m[k] = (m[k] || 0) + num(v); }
  function pnlSum(m) { return Object.keys(m).reduce(function (n, k) { return n + num(m[k]); }, 0); }
  function pnlTags(raw) {
    var r = isObj(raw) ? raw : {}, out = {};
    if (PNL_SLOTS.indexOf(r.slot) >= 0) out.slot = r.slot;
    if (PNL_VEHICLES.indexOf(r.vehicle) >= 0) out.vehicle = r.vehicle;
    var n = pnlCount(r.people);
    if (n != null) out.people = n;
    return out;
  }
  function pnlAllTicked(t) {
    var shows = {};
    Object.keys(isObj(t.shows) ? t.shows : {}).forEach(function (k) {
      var s = t.shows[k];
      shows[k] = isObj(s) && !guaranteeIn(s) && cancelledCounts(s) ? Object.assign({}, s, { guaranteeReceived: true }) : s;
    });
    return Object.assign({}, t, { shows: shows });
  }
  function pnlFacts(x, o) {
    var opt = isObj(o) ? o : {};
    if (isObj(x) && x.gk != null) return pnlFactsSaved(x, opt);
    var t = isObj(x) && isObj(x.doc) ? x.doc : isObj(x) ? x : {};
    var id = isObj(x) && isObj(x.doc) ? x.id : opt.id;
    var c = calc(t), shows = c.allShows, live = shows.filter(cancelledCounts), counted = live.map(showCounted);
    var cost = {}, apart = {}, names = {}, members = null;
    c.lines.forEach(function (l) {
      if (l.key === 'members') { members = num(l.effective); return; }
      if (PNL_APART.indexOf(l.key) >= 0) { pnlAdd(apart, l.key, l.effective); return; }
      pnlAdd(cost, l.key === 'merchTips' || l.key === 'reimbursements' ? 'misc' : l.key, l.effective);
    });
    pnlAdd(cost, 'misc', c.dayByDay);
    otherDebts(t).forEach(function (d) {
      var nm = String(d.label || 'Debt').trim() || 'Debt', k = 'owed:' + nm.toLowerCase();
      pnlAdd(apart, k, d.amount); names[k] = 'Owed: ' + nm;
    });
    [cost, apart].forEach(function (m) { Object.keys(m).forEach(function (k) { if (Math.abs(m[k]) < 0.005) delete m[k]; }); });
    if (members != null && Math.abs(members) < 0.005) members = null;
    var running = pnlSum(cost), first = tourStart(t) || '', last = tourEnd(t) || '';
    var kinds = function (k) { return c.otherRows.reduce(function (n, r) { return r.kind === k ? n + num(r.amount) : n; }, 0); };
    var waiting = counted.reduce(function (n, k) { return n + k.guarantee.waiting; }, 0);
    var owed = counted.reduce(function (n, k) { return n + k.guarantee.owed; }, 0);
    var tax = live.reduce(function (n, s) { return n + taxWithheldOf(s); }, 0);
    var left = Math.max(0, waiting - kinds('guarantee'));
    var whole = waiting > 0 ? calc(pnlAllTicked(t)) : c;
    var moved = c.income > 0 || c.dayByDay > 0.004 || c.lines.some(function (l) {
      if (l.key === 'members' || PNL_APART.indexOf(l.key) >= 0) return false;
      return num(l.key === 'reimbursements' ? l.effective : l.paid) > 0.004;
    });
    var tags = pnlTags(t.pnlTags), crewN = rows(t.crew).filter(function (p) { return String(p.name || '').trim() && !isHelper(p); }).length;
    var cats = {};
    extraCategories(t).forEach(function (e) { cats[e.key] = e.label; });
    return {
      key: String(id == null ? '' : id), artist: String(t.artist || opt.artist || '').trim(), artistId: String(t.artistId || ''), name: String(t.name || 'Untitled tour'), first: first, last: last,
      shows: shows.length, days: first && last ? daysBetween(first, last) + 1 : null, people: tags.people || crewN || null, peopleSet: !!tags.people,
      slot: tags.slot || '', vehicle: tags.vehicle || '', own: true, money: moved, cats: cats, names: names, cost: cost, members: members, apart: apart, other: [],
      commWhole: whole.commissionAll > 0.004 ? cents(whole.commissionAll) : null,
      inc: {
        guarantee: cents(live.reduce(function (n, s) { return n + guaranteeTotal(s); }, 0)),
        guarShows: live.filter(function (s) { return guaranteeTotal(s) > 0; }).length,
        merch: cents(c.incomeBy.merch), merchShows: shows.filter(function (s) { return incomeOf(s, 'merch') > 0; }).length,
        merchOther: cents(kinds('merch')), received: cents(c.incomeBy.guarantee + kinds('guarantee')), backend: cents(c.incomeBy.backend)
      },
      running: running, waitingLeft: cents(left), waitingNights: counted.filter(function (k) { return k.guarantee.waiting > 0; }).length,
      made: cents(c.income - kinds('royalties') - kinds('advance') + left + owed + tax - running - (whole.commission - c.commission))
    };
  }
  function pnlFactsSaved(r, opt) {
    var d = pnlClean(r.doc), inc = d.income, ls = d.lines;
    var other = d.other.map(function (x) { return { key: slugCategory(x.label), label: String(x.label || ''), amount: num(x.amount) }; });
    var cost = {}, apart = {}, cats = {}, members = null, lines = 0;
    Object.keys(ls).forEach(function (k) {
      if (k === 'members') members = num(ls[k]);
      else if (PNL_APART.indexOf(k) >= 0) apart[k] = num(ls[k]);
      else {
        cost[k] = num(ls[k]); lines += 1;
        if (k.indexOf('x-') === 0) cats[k] = extraCatLabel(k);
      }
    });
    var first = parseDay(r.first_day) ? r.first_day : '', last = parseDay(r.last_day) ? r.last_day : '';
    var shows = pnlCount(d.shows), days = pnlCount(d.days) || (first && last ? daysBetween(first, last) + 1 : null);
    var running = pnlSum(cost) + other.reduce(function (n, x) { return n + x.amount; }, 0);
    var box = function (k) { return pnlBox(d, k); };
    var every = function (k) { return shows > 0 && pnlNightSum(d, k).filled === shows; };
    var over = function (k) {
      var n = pnlNightSum(d, k), check = pnlNightCheck(inc[k] != null ? inc[k] : null, n.sum, n.filled);
      return check === 'nototal' || (check === 'match' && every(k)) ? n.filled : shows;
    };
    var whole = (inc.guarantee != null || every('guarantee')) && (inc.merch != null || every('merch')) && ls.commission != null && lines + other.length >= PNL.madeLines;
    return {
      key: String(r.gk), artist: String(opt.artist || r.artist || '').trim(), name: String(r.name || 'Untitled tour'), first: first, last: last,
      shows: shows, days: days, people: pnlCount(d.people), slot: PNL_SLOTS.indexOf(d.slot) >= 0 ? d.slot : '', vehicle: PNL_VEHICLES.indexOf(d.vehicle) >= 0 ? d.vehicle : '',
      own: false, money: Object.keys(inc).length + Object.keys(ls).length + other.length + (d.nights ? d.nights.length : 0) > 0, cats: cats, names: {}, cost: cost, members: members, apart: apart, other: other,
      inc: { guarantee: box('guarantee'), guarShows: over('guarantee'), merch: box('merch'), merchShows: over('merch') },
      running: running, made: whole ? cents(pnlTotals(d).income - num(inc.advance) - running) : null, row: r
    };
  }
  function pnlOverlap(a, b) {
    return !!a.first && !!b.first && a.first <= (b.last || b.first) && (a.last || a.first) >= b.first;
  }
  function pnlSameRun(a, b) {
    if (!pnlOverlap(a, b)) return false;
    var end = function (f) { return f.last || f.first; }, span = function (f) { return daysBetween(f.first, end(f)) + 1; };
    var from = a.first > b.first ? a.first : b.first, to = end(a) < end(b) ? end(a) : end(b);
    return (daysBetween(from, to) + 1) * 2 >= Math.max(span(a), span(b));
  }
  var PNL_SLOT_WORD = { Headline: 'Headline tours', Support: 'Support tours', Other: 'Tours like this one' };
  var PNL_RIDE_WORD = { Bus: ' on a bus', Van: ' in a van', Fly: ' flying in', Other: '' };
  function pnlPool(me, candidates, today, twoPages) {
    var low = function (s) { return String(s == null ? '' : s).trim().toLowerCase(); };
    var who = low(me && me.artist), day = parseDay(today) ? today : ymd(new Date());
    var whose = function (f) {
      if (!f.own) return true;
      return me.artistId && f.artistId ? String(me.artistId) === String(f.artistId) : !twoPages;
    };
    var mine = !me || !who ? [] : (Array.isArray(candidates) ? candidates : []).filter(function (f) {
      return isObj(f) && low(f.artist) === who && whose(f) && f.key !== me.key && f.key !== 'app:' + me.key && !!f.money && (f.own ? !!f.last && f.last < day : !f.last || f.last < day);
    });
    var books = mine.filter(function (f) { return f.own; });
    var saved = mine.filter(function (f) { return !f.own; }).sort(function (a, b) {
      return String(b.row && b.row.updated_at || '').localeCompare(String(a.row && a.row.updated_at || ''));
    }).reduce(function (kept, f) { return kept.some(function (g) { return pnlSameRun(f, g); }) ? kept : kept.concat([f]); }, []);
    var all = mine.filter(function (f) { return f.own || (saved.indexOf(f) >= 0 && !books.some(function (b) { return pnlOverlap(f, b); }) && !pnlOverlap(f, me)); });
    var kind = me && me.slot && me.vehicle ? all.filter(function (f) { return f.slot === me.slot && f.vehicle === me.vehicle; }) : [];
    var same = kind.length >= PNL.minTours;
    var tours = (same ? kind : all).slice().sort(function (a, b) {
      return (a.last ? 0 : 1) - (b.last ? 0 : 1) || String(b.last).localeCompare(String(a.last));
    }).slice(0, PNL.maxTours);
    var yr = function (f) { return f && f.last ? Number(f.last.slice(0, 4)) : 0; };
    var oldest = tours.filter(function (f) { return f.last; }).map(yr).sort()[0];
    var old = oldest && yr(me) && yr(me) - oldest >= PNL.oldYears;
    return { tours: tours, same: same, all: all.length, state: !tours.length ? 'none' : tours.length < PNL.minTours ? 'few' : 'usual',
      note: old ? 'Your usual includes tours from ' + oldest + '. Prices have moved since, so old gas and hotels read low.' : '',
      kindWords: same ? (PNL_SLOT_WORD[me.slot] || 'Tours like this one') + (PNL_RIDE_WORD[me.vehicle] || '') : 'All past tours' };
  }
  function pnlUnitWords(unit) { return unit === 'day' ? ' a day' : unit === 'pd' ? ' a person a day' : ' a show'; }
  function tourCompare(me, pool) {
    var p = isObj(pool) ? pool : { tours: [], state: 'none' }, tours = p.tours || [], usual = p.state === 'usual';
    var names = { 'x-gear': 'Gear' };
    tours.concat([me]).forEach(function (f) { Object.keys(f.cats || {}).forEach(function (k) { names[k] = f.cats[k]; }); });
    var costOf = function (f) {
      var out = Object.assign({}, f.cost);
      (f.other || []).forEach(function (r) { pnlAdd(out, r.key && names[r.key] ? r.key : 'misc', r.amount); });
      return out;
    };
    var mine = costOf(me), past = tours.map(costOf);
    var named = Object.create(null);
    PNL_ROWS.forEach(function (r) { named[r[0]] = r[1]; });
    var unitsOf = function (f, unit) { return unit === 'show' ? num(f.shows) : unit === 'day' ? num(f.days) : num(f.days) * num(f.people); };
    var rateWords = function (v, unit) { return money(v) + pnlUnitWords(unit); };
    var line = function (key, label, value, base, unitsFor, shown) {
      var vals = tours.map(function (f, i) { return value(f, past[i]); });
      var unit = base;
      if (base === 'pd' && !(num(me.people) > 0 && tours.every(function (f, i) { return vals[i] == null || num(f.people) > 0; }))) unit = 'day';
      var over = unitsFor || function (f) { return unitsOf(f, unit); };
      var rates = tours.map(function (f, i) {
        var u = over(f);
        return { name: f.name, rate: vals[i] != null && u > 0 ? vals[i] / u : null };
      }).filter(function (x) { return x.rate != null; });
      var v = value(me, mine), u = over(me);
      var r = { key: key, label: label, amount: shown != null ? num(shown) : num(v), unit: unit, units: u, rate: v != null && u > 0 ? v / u : null, n: rates.length,
        usual: usual && rates.length >= PNL.minTours ? median(rates.map(function (x) { return x.rate; })) : null, past: rates, gap: 0 };
      if (r.usual != null && r.rate != null) r.gap = (r.rate - r.usual) * u;
      var head = r.rate != null && num(v) > 0 ? rateWords(r.rate, unit) + (shown != null && Math.abs(num(shown) - num(v)) > 0.004 ? ' on the whole tour' : '') : '';
      var tail = !tours.length ? ''
        : usual ? (r.usual == null ? 'Usual: Not yet'
          : (r.n < tours.length ? 'Usual from ' + r.n + ' of ' + tours.length + ' tours: ' : 'Usual ') + rateWords(r.usual, unit))
        : !rates.length ? '' : rates.length === 1 ? rates[0].name + ' ' + rateWords(rates[0].rate, unit)
        : 'Past tours ' + rates.map(function (x) { return money(x.rate); }).join(', ');
      r.hint = [head, tail].filter(Boolean).join('. ');
      return r;
    };
    var seen = Object.create(null), rowsOut = [];
    var keysOf = function () {
      var out = PNL_ROWS.map(function (r) { return r[0]; });
      [mine].concat(past).forEach(function (m) { Object.keys(m).forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); }); });
      return out;
    };
    keysOf().forEach(function (key) {
      if (seen[key]) return;
      seen[key] = true;
      var val = key === 'members' ? function (f) { return f.members; } : function (f, c) { return c[key] != null ? c[key] : null; };
      var wholeComm = key === 'commission' ? function (f, c) { return f.commWhole != null ? f.commWhole : val(f, c); } : null;
      var r = line(key, named[key] || names[key] || extraCatLabel(key), wholeComm || val, pnlHas(PNL_UNIT, key) ? PNL_UNIT[key] : 'show', null, wholeComm ? num(mine.commission) : null);
      if (Math.abs(r.amount) > 0.004 || r.past.length) rowsOut.push(r);
    });
    var both = function (f, c) { return c.bus == null && c.hotels == null ? null : num(c.bus) + num(c.hotels); };
    var bh = line('bh', 'Bus and hotels', both, 'day');
    var guar = line('guarantee', 'Guarantees', function (f) { return f.inc.guarantee; }, 'show', function (f) { return num(f.inc.guarShows); });
    var merch = line('merchIn', 'Merch', function (f) { return f.inc.merch; }, 'show', function (f) { return num(f.inc.merchShows); });
    var made = line('made', 'What the tour made', function (f) { return f.made; }, 'show');
    var floor = Math.max(PNL.floor, PNL.share * num(me.running));
    var flagOf = function (r, income) {
      if (!usual || r.usual == null || r.rate == null || !(r.amount > 0)) return null;
      var diff = r.rate - r.usual, gap = r.gap;
      if (r.usual > 0 && Math.abs(diff) / r.usual + 1e-9 < PNL.pct) return null;
      if (!diff || Math.abs(gap) + 1e-9 < floor) return null;
      return { key: r.key, label: r.label, rate: r.rate, usual: r.usual, unit: r.unit, gap: gap, income: !!income, worse: income ? gap < 0 : gap > 0 };
    };
    var sameRide = !!me.vehicle && tours.length > 0 && tours.every(function (f) { return f.vehicle === me.vehicle; });
    var flags = [];
    rowsOut.forEach(function (r) {
      if (PNL_NO_FLAG.indexOf(r.key) >= 0 || (!sameRide && (r.key === 'bus' || r.key === 'hotels'))) return;
      var f = flagOf(r);
      if (f) flags.push(f);
    });
    if (!sameRide) { var fb = flagOf(bh); if (fb) flags.push(fb); }
    [[guar, true], [merch, true]].forEach(function (x) { var f = flagOf(x[0], x[1]); if (f) flags.push(f); });
    var pick = function (worse) {
      return flags.filter(function (f) { return f.worse === worse; }).sort(function (a, b) { return Math.abs(b.gap) - Math.abs(a.gap); }).slice(0, PNL.top);
    };
    var apartKeys = PNL_APART_ROWS.map(function (r) { return r[0]; });
    [me].concat(tours).forEach(function (f) { Object.keys(f.apart || {}).forEach(function (k) { if (apartKeys.indexOf(k) < 0) apartKeys.push(k); }); });
    var apartNames = {};
    PNL_APART_ROWS.forEach(function (r) { apartNames[r[0]] = r[1]; });
    [me].concat(tours).forEach(function (f) { Object.keys(f.names || {}).forEach(function (k) { apartNames[k] = f.names[k]; }); });
    var differs = (!!me.slot || !!me.vehicle) && tours.some(function (f) { return (me.slot && f.slot !== me.slot) || (me.vehicle && f.vehicle !== me.vehicle); });
    var apart = apartKeys.map(function (k) {
      var vals = tours.map(function (f) { return f.apart ? f.apart[k] : null; }).filter(function (v) { return v != null; });
      var u = usual && vals.length >= PNL.minTours ? median(vals) : null;
      return { key: k, label: apartNames[k] || k, amount: num(me.apart && me.apart[k]), usual: u, hint: u != null ? 'Usual ' + money(u) + ' a tour' : '' };
    }).filter(function (r) { return Math.abs(r.amount) > 0.004 || r.usual != null; });
    return {
      rows: rowsOut, bh: bh, guar: guar, merch: merch, made: made, apart: apart, floor: floor, worse: pick(true), better: pick(false), state: p.state || 'none', pastN: tours.length,
      words: { compared: 'Compared to ' + sumPlural(tours.length, 'past tour'), kind: p.kindWords || 'All past tours',
        mixed: differs && !p.same ? 'These tours are not all this kind, so Guarantees and Merch can read high or low.' : '', old: p.note || '' }
    };
  }
  function pnlWords(f) {
    return f.label + (f.income ? ' came in ' : ' ran ') + money(f.rate) + pnlUnitWords(f.unit) + '. You usually ' + (f.income ? 'do ' : 'spend ') + money(f.usual) + '. ' +
      money(Math.abs(f.gap)) + (f.gap < 0 ? ' less' : ' more') + ' over the tour.';
  }
  function pnlBlocks(me, cmp) {
    var perShow = function (r) {
      if (r.usual != null) return { label: 'Your usual per show', amount: cents(r.usual), hint: r.n < cmp.pastN ? 'Usual from ' + r.n + ' of ' + cmp.pastN + ' tours' : cmp.words.kind };
      if (cmp.state === 'few' && r.past.length === 1) return { label: 'Past tours per show', amount: cents(r.past[0].rate), hint: r.past[0].name };
      if (cmp.state === 'few' && r.past.length) return { label: 'Past tours per show', amount: null, hint: 'Past tours ' + r.past.map(function (x) { return money(x.rate); }).join(', ') };
      return { label: 'Your usual per show: Not yet', amount: null, hint: '' };
    };
    var g = cmp.guar, m = cmp.merch, inc = me.inc;
    var guarLines = [{ label: 'Total', amount: inc.guarantee, hint: '' }, { label: 'Received so far', amount: inc.received, hint: '' }];
    if (num(inc.backend) > 0.004) guarLines.push({ label: 'Back end', amount: inc.backend, hint: '' });
    guarLines.push({ label: 'Average per show', amount: cents(num(g.rate)), hint: sumPlural(num(inc.guarShows), 'show') }, perShow(g));
    var mTotal = cents(num(inc.merch) + num(inc.merchOther));
    var merchLines = [{ label: 'Total', amount: mTotal, hint: num(inc.merchOther) > 0.004 ? money(inc.merchOther) + ' of it has no night' : '' },
      { label: 'Average per show', amount: cents(num(m.rate)), hint: sumPlural(num(inc.merchShows), 'night') + ' logged' }, perShow(m)];
    var costLines = cmp.rows.map(function (r) { return { label: r.label, amount: cents(r.amount), hint: r.hint, key: r.key }; });
    var tourCosts = num(me.running) + num(me.members);
    var bh = cmp.bh;
    var bhNote = bh.amount > 0.004 && me.cost.bus != null && me.cost.hotels != null
      ? 'Bus and hotels together ' + money(bh.amount) + (bh.rate != null ? ', ' + money(bh.rate) + ' a day' : '') + '.' + (bh.usual != null ? ' Usual ' + money(bh.usual) + ' a day.' : '') : '';
    var apartLines = cmp.apart.map(function (r) { return { label: r.label, amount: cents(r.amount), hint: r.hint }; });
    var out = [{ key: 'guar', title: 'Guarantees', lines: guarLines, notes: [] }, { key: 'merch', title: 'Merch', lines: merchLines, notes: [] },
      { key: 'exp', title: 'Expenses', lines: costLines, total: { label: 'Tour costs', amount: cents(tourCosts) }, notes: bhNote ? [bhNote] : [] }];
    if (apartLines.length) out.push({ key: 'apart', title: 'Not tour costs', lines: apartLines, total: { label: 'On the book', amount: cents(pnlSum(me.apart)) },
      notes: ['These count in Total out, so Net matches the Budget. They never flag.'] });
    return out;
  }
  function pnlFlagLines(t, key, amount) {
    var out = [], shows = rows(t && t.shows).sort(byDate);
    if (key === 'guarantee' || key === 'merchIn') {
      shows.forEach(function (s) {
        var v = key === 'guarantee' ? (cancelledCounts(s) ? guaranteeTotal(s) : 0) : showCounted(s).by.merch;
        if (v > 0.004) out.push({ date: s.date || '', label: String(s.city || s.venue || 'Show').split(',')[0], amount: cents(v) });
      });
    } else {
      var keys = key === 'bh' ? ['bus', 'hotels'] : [key];
      ['charges', 'cashLog'].forEach(function (coll) {
        rows(t && t[coll]).forEach(function (x) {
          if (coll === 'charges' && x.accounted) return;
          if (coll === 'cashLog' && CASH_MOVES[x.category]) return;
          (x.category === 'crew' ? chargeLineParts(t, x) : [{ line: x.category, amount: num(x.amount) }]).forEach(function (q) {
            var misc = key === 'misc' && q.line === DAY_BY_DAY;
            if (keys.indexOf(q.line) >= 0 || misc) out.push({ date: x.date || '', label: String(x.merchant || x.label || x.note || 'Charge').replace(/\s+/g, ' ').trim(), amount: cents(q.amount) });
          });
        });
      });
      if (key === 'misc') {
        rows(t && t.extras).forEach(function (x) { out.push({ date: x.date || '', label: String(x.label || 'Day by day'), amount: cents(x.amount) }); });
        shows.forEach(function (s) {
          var v = merchTipsOwed(s);
          if (v > 0.004) out.push({ date: s.date || '', label: 'Merch tips', amount: cents(v) });
        });
        reimbursementRows(t).forEach(function (r) { out.push({ date: r.date || '', label: 'Paid back: ' + String(r.name || r.what || 'someone on the tour'), amount: cents(r.amount) }); });
      }
    }
    out.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var sum = out.reduce(function (n, r) { return n + r.amount; }, 0), want = cents(amount);
    if (want - sum > 0.004) out.push({ date: '', label: 'Not itemized', amount: cents(want - sum) });
    return out;
  }
  function pnlMatchRow(saved, key, first, last, keysNow, isFestival) {
    var list = Array.isArray(saved) ? saved : [];
    var hit = list.filter(function (r) { return r && r.gk === key; })[0];
    if (hit) return hit;
    if (isFestival || !first) return null;
    var live = Array.isArray(keysNow) ? keysNow : [];
    return list.filter(function (r) {
      return r && live.indexOf(r.gk) < 0 && parseDay(r.first_day) && r.first_day <= (last || first) && (parseDay(r.last_day) ? r.last_day : r.first_day) >= first;
    })[0] || null;
  }
  function pnlAttendance(show) {
    var hit = (show && Array.isArray(show.settlementNotes) ? show.settlementNotes : []).filter(function (n) {
      return isObj(n) && /^attendance\b/i.test(String(n.label == null ? '' : n.label).trim());
    })[0];
    var m = hit ? /[0-9][0-9,]*/.exec(String(hit.value == null ? '' : hit.value)) : null;
    if (!m) return null;
    var n = parseInt(m[0].replace(/,/g, ''), 10);
    return isFinite(n) && n > 0 ? n : null;
  }
  var PLACE_CANADA = ['ON', 'QC', 'BC', 'AB', 'MB', 'SK', 'NS', 'NB', 'PE', 'YT', 'NT', 'NU', 'NL'];
  var PLACE_PROVINCES = { 'ONTARIO': 'ON', 'QUEBEC': 'QC', 'QU\u00C9BEC': 'QC', 'BRITISH COLUMBIA': 'BC', 'ALBERTA': 'AB', 'MANITOBA': 'MB', 'SASKATCHEWAN': 'SK', 'NOVA SCOTIA': 'NS', 'NEW BRUNSWICK': 'NB',
    'PRINCE EDWARD ISLAND': 'PE', 'YUKON': 'YT', 'NORTHWEST TERRITORIES': 'NT', 'NUNAVUT': 'NU', 'NEWFOUNDLAND': 'NL', 'NEWFOUNDLAND AND LABRADOR': 'NL' };
  function placeRegion(show) {
    var s = isObj(show) ? show : {}, at = cpaStateOf(s);
    if (at) return at;
    var parts = String(s.city == null ? '' : s.city).split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    return parts.length > 1 ? parts[parts.length - 1].slice(0, CPA_STATE_MAX).trim() : '';
  }
  function placeCountry(night) {
    var n = isObj(night) ? night : {}, filed = String(n.country != null ? n.country : n.ct != null ? n.ct : '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(filed)) return filed;
    var region = cpaStateOf({ state: n.state != null ? n.state : n.st, city: n.city != null ? n.city : n.c }).toUpperCase();
    if (PLACE_CANADA.indexOf(region) >= 0) return 'CA';
    return STATE_TZ[region] ? 'US' : '';
  }
  function cityNights(tours, saved, today) {
    var day = parseDay(today) ? today : ymd(new Date()), out = [], onBook = {}, whose = {}, only = [];
    var books = (Array.isArray(tours) ? tours : []).filter(isObj).map(function (b, i) {
      return { id: String(b.id != null ? b.id : i), doc: isObj(b.doc) ? b.doc : b };
    }).filter(function (b) { return !b.doc.deletedAt && b.doc.kind !== 'offtour'; });
    books.forEach(function (b) {
      rows(b.doc.shows).forEach(function (s) {
        if (!parseDay(s.date) || s.date >= day || !cancelledCounts(s)) return;
        var gt = guaranteeTotal(s), mt = incomeOf(s, 'merch');
        if (!(gt > 0) && !(mt > 0)) return;
        onBook[s.date] = true;
        var state = placeRegion(s);
        out.push({ date: s.date, city: pnlWord(String(s.city == null ? '' : s.city).split(',')[0], 50), state: state, country: placeCountry({ city: s.city, state: state }), venue: pnlWord(s.venue, 50),
          tour: String(b.doc.name || 'Untitled tour'), g: gt > 0 ? gt : null, m: mt > 0 ? mt : null, book: true, from: b.id });
      });
    });
    (Array.isArray(saved) ? saved : []).filter(isObj).slice().sort(function (a, b) {
      return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
    }).forEach(function (r) {
      var d = pnlClean(r.doc), key = String(r.gk), name = String(r.name || 'Untitled tour');
      (d.nights || []).forEach(function (n) {
        if (n.d >= day || onBook[n.d] || (whose[n.d] != null && whose[n.d] !== key)) return;
        whose[n.d] = key;
        var state = placeRegion({ state: n.st, city: n.c });
        out.push({ date: n.d, city: n.c || '', state: state, country: placeCountry({ country: n.ct, city: n.c, state: state }), venue: n.v || '', tour: name,
          g: n.g != null ? n.g : null, m: n.m != null ? n.m : null, book: false, from: key });
      });
      if (!(d.nights || []).length && (d.income.guarantee != null || d.income.merch != null)) only.push(r);
    });
    var moneyBooks = only.length ? books.map(function (b) { return pnlFacts(b); }).filter(function (f) { return f.money; }) : [];
    only = only.filter(function (r) { var f = pnlFactsSaved(r, {}); return !moneyBooks.some(function (b) { return pnlOverlap(f, b); }); });
    out.totalOnly = only.map(function (r) { return String(r.name || 'Untitled tour'); });
    out.totalRows = only;
    return out;
  }
  function cityPlace(n) {
    var raw = cpaStateOf(n), up = raw.toUpperCase(), ctry = placeCountry(n);
    if (CPA_HOME_COUNTRY[up]) { ctry = ctry || (up === 'CANADA' ? 'CA' : 'US'); raw = up = ''; }
    var code = PLACE_PROVINCES[up] || up;
    if (PLACE_CANADA.indexOf(code) >= 0) return { ctry: 'CA', region: code, word: code };
    if (ctry === 'US' || ctry === 'CA') return { ctry: ctry, region: up, word: up };
    return ctry ? { ctry: ctry, region: '', word: ctry } : { ctry: '', region: up, word: raw };
  }
  function cityRows(nights, folds) {
    var fs = (Array.isArray(folds) ? folds : []).filter(isObj), groups = {}, list = [];
    var nameOf = function (n) { return String(n.city == null ? '' : n.city).split(',')[0].trim(); };
    (Array.isArray(nights) ? nights : []).filter(isObj).forEach(function (n) {
      var key = roadCityKey(nameOf(n));
      if (!key) return;
      var at = cityPlace(n), region = at.region, ctry = at.ctry;
      var into = fs.filter(function (f) { return f.c === ctry && f.k === key && (f.r === region || region === ''); }).map(function (f) { return String(f.to); }).sort()[0] || '';
      var k = ctry + '|' + region + '|' + (into || key);
      var g = groups[k] || (groups[k] = { ctry: ctry, region: region, word: at.word, city: into || key, nights: [], own: [] });
      if (list.indexOf(g) < 0) list.push(g);
      g.nights.push(n);
      if (!into) g.own.push(nameOf(n));
    });
    var joinInto = function (loose, fits) {
      var hits = list.filter(function (g) { return g !== loose && g.city === loose.city && fits(g); });
      if (hits.length !== 1) return;
      hits[0].nights = hits[0].nights.concat(loose.nights); hits[0].own = hits[0].own.concat(loose.own);
      list.splice(list.indexOf(loose), 1);
    };
    list.filter(function (g) { return !g.region && !!g.ctry; }).forEach(function (g) { joinInto(g, function (x) { return x.ctry === g.ctry && !!x.region; }); });
    list.filter(function (g) { return !g.ctry && !!COUNTRY_TZ[g.region]; }).forEach(function (g) { joinInto(g, function (x) { return !!x.ctry && x.ctry !== 'US' && x.ctry !== 'CA'; }); });
    list.filter(function (g) { return !g.ctry && !g.region; }).forEach(function (g) { joinInto(g, function (x) { return !!x.ctry || !!x.region; }); });
    var title = function (s) { return String(s).replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); };
    var spelled = function (g) {
      var at = {};
      g.own.forEach(function (w) { at[w] = (at[w] || 0) + 1; });
      return Object.keys(at).sort(function (a, b) { return at[b] - at[a] || a.localeCompare(b); })[0] || title(g.city);
    };
    return list.map(function (g) {
      var known = function (f) { return g.nights.map(function (n) { return n[f]; }).filter(function (v) { return v != null; }); };
      var gs = known('g'), ms = known('m');
      var name = spelled(g), word = String(g.word).toLowerCase() === name.toLowerCase() ? '' : g.word;
      return { key: g.ctry + '|' + g.region + '|' + g.city, label: name + (word ? ', ' + word : ''), n: g.nights.length, gUsual: median(gs), gN: gs.length, mUsual: median(ms), mN: ms.length,
        nights: g.nights.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }) };
    }).sort(function (a, b) { return b.n - a.n || a.label.localeCompare(b.label); });
  }
  function xmlText(bytes) {
    var out = [], i = 0, n = bytes.length;
    while (i < n) {
      var c = bytes[i++];
      if (c < 0x80) out.push(c);
      else if (c < 0xE0) out.push(((c & 31) << 6) | (bytes[i++] & 63));
      else if (c < 0xF0) { out.push(((c & 15) << 12) | ((bytes[i] & 63) << 6) | (bytes[i + 1] & 63)); i += 2; }
      else {
        var u = (((c & 7) << 18) | ((bytes[i] & 63) << 12) | ((bytes[i + 1] & 63) << 6) | (bytes[i + 2] & 63)) - 0x10000; i += 3;
        out.push(0xD800 + (u >> 10), 0xDC00 + (u & 1023));
      }
    }
    var s = '';
    for (var k = 0; k < out.length; k += 8192) s += String.fromCharCode.apply(null, out.slice(k, k + 8192));
    return s;
  }
  function xmlDecode(s) {
    return String(s).replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos);/gi, function (m, e) {
      var k = e.toLowerCase();
      if (k === 'amp') return '&'; if (k === 'lt') return '<'; if (k === 'gt') return '>'; if (k === 'quot') return '"'; if (k === 'apos') return '\'';
      var c = k.charAt(1) === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      return isFinite(c) && c > 0 && c <= 0x10FFFF ? String.fromCodePoint(c) : '';
    });
  }
  function xmlTexts(s) {
    var out = '', re = /<t\b[^>]*>([\s\S]*?)<\/t>/g, m;
    var plain = String(s).replace(/<rPh\b[\s\S]*?<\/rPh>/g, '');
    while ((m = re.exec(plain))) out += xmlDecode(m[1]);
    return out;
  }
  function xmlAttr(s, name) {
    var m = new RegExp('(?:^|\\s)' + name + '="([^"]*)"').exec(s) || new RegExp('(?:^|\\s)' + name + '=\'([^\']*)\'').exec(s);
    return m ? xmlDecode(m[1]) : '';
  }
  function zipEntries(b) {
    var u16 = function (at) { return b[at] | (b[at + 1] << 8); };
    var u32 = function (at) { return (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24)) >>> 0; };
    var end = -1;
    for (var i = b.length - 22; i >= 0 && i >= b.length - 66000; i--) { if (u32(i) === 0x06054b50) { end = i; break; } }
    if (end < 0) throw new Error('not_a_workbook');
    var n = u16(end + 10), at = u32(end + 16), out = {};
    for (var k = 0; k < n && at + 46 <= b.length; k++) {
      if (u32(at) !== 0x02014b50) throw new Error('not_a_workbook');
      var nameLen = u16(at + 28), extra = u16(at + 30), note = u16(at + 32);
      var name = xmlText(b.subarray(at + 46, at + 46 + nameLen));
      out[name] = { method: u16(at + 10), size: u32(at + 20), full: u32(at + 24), local: u32(at + 42) };
      at += 46 + nameLen + extra + note;
    }
    return out;
  }
  function xlsxRows(bytes, inflate) {
    return new Promise(function (resolve, reject) {
      var b = bytes, list;
      try { list = zipEntries(b); } catch (e) { reject(e); return; }
      var read = function (name) {
        var e = list[name];
        if (!e) return Promise.resolve('');
        var at = e.local, start = at + 30 + (b[at + 26] | (b[at + 27] << 8)) + (b[at + 28] | (b[at + 29] << 8));
        var data = b.subarray(start, start + e.size);
        if (e.method === 0) return Promise.resolve(xmlText(data));
        if (e.method !== 8 || typeof inflate !== 'function') return Promise.reject(new Error('no_inflate'));
        if (e.full > 64 * 1024 * 1024) return Promise.reject(new Error('too_big'));
        return Promise.resolve(inflate(data)).then(xmlText);
      };
      var bare = function (x) { return String(x).replace(/<(\/?)[a-zA-Z0-9]+:/g, '<$1'); };
      Promise.all([read('xl/workbook.xml'), read('xl/_rels/workbook.xml.rels'), read('xl/sharedStrings.xml')]).then(function (got) {
        var wb = bare(got[0]), rels = {}, shared = [], m;
        if (!wb) throw new Error('not_a_workbook');
        var relRe = /<Relationship\b([^>]*)>/g;
        while ((m = relRe.exec(bare(got[1])))) rels[xmlAttr(m[1], 'Id')] = xmlAttr(m[1], 'Target');
        var siRe = /<si\b[^>]*>([\s\S]*?)<\/si>|<si\s*\/>/g;
        while ((m = siRe.exec(bare(got[2])))) shared.push(m[1] ? xmlTexts(m[1]) : '');
        var sheets = [], shRe = /<sheet\b([^>]*)>/g;
        while ((m = shRe.exec(wb))) {
          var target = rels[xmlAttr(m[1], 'r:id') || xmlAttr(m[1], 'id')] || '';
          sheets.push({ name: xmlAttr(m[1], 'name'), path: target.charAt(0) === '/' ? target.slice(1) : 'xl/' + target });
        }
        return Promise.all(sheets.map(function (s) { return read(s.path); })).then(function (bodies) {
          return sheets.map(function (s, i) { return { name: s.name, rows: xlsxSheetRows(bare(bodies[i]), shared) }; });
        });
      }).then(resolve, reject);
    });
  }
  function xlsxSheetRows(xml, shared) {
    var out = [], rowRe = /<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g, m;
    var colOf = function (ref) {
      var letters = /^[A-Z]+/.exec(String(ref).toUpperCase()), n = 0;
      if (!letters) return -1;
      for (var i = 0; i < letters[0].length; i++) n = n * 26 + letters[0].charCodeAt(i) - 64;
      return n - 1;
    };
    while ((m = rowRe.exec(xml))) {
      var row = [], body = m[1] || '', cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, c;
      while ((c = cellRe.exec(body))) {
        var t = xmlAttr(c[1], 't'), inner = c[2] || '', at = colOf(xmlAttr(c[1], 'r'));
        var v = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(inner), val = '';
        if (t === 's') val = v ? (shared[Number(v[1])] || '') : '';
        else if (t === 'inlineStr') val = xmlTexts(inner);
        else if (t === 'str' || t === 'e') val = v ? xmlDecode(v[1]) : '';
        else if (t === 'b') val = v ? (v[1] === '1' ? 'TRUE' : 'FALSE') : '';
        else if (v) { var n = Number(v[1]); val = v[1] !== '' && isFinite(n) ? n : xmlDecode(v[1]); }
        if (at < 0) at = row.length;
        while (row.length < at) row.push('');
        row[at] = val;
      }
      out.push(row);
    }
    return out;
  }
  var PNL_NR = 'Not recorded', PNL_NN = 'Not needed';
  function pnlFill(list, noteCols) {
    return list.map(function (r, ri) {
      return r.length < 2 || ri === 0 ? r : r.map(function (v, i) {
        return v === '' || v == null ? ((noteCols || []).indexOf(i) >= 0 ? PNL_NN : PNL_NR) : v;
      });
    });
  }
  function pnlInCalc(t, id, r) {
    var at = String(id) + ':' + r.coll + ':', key = String(r.src).indexOf(at) === 0 ? String(r.src).slice(at.length) : '';
    if (r.coll === 'expenses') return true;
    if (r.coll === 'debts') return /:remainder$/.test(String(r.src));
    if (r.coll !== 'charges' && r.coll !== 'cashLog') return false;
    var x = isObj(t[r.coll]) ? t[r.coll][key] : null;
    if (!isObj(x) || !x.category || x.category === 'merchTips') return false;
    if (r.coll === 'charges' && x.accounted) return false;
    return !(r.coll === 'cashLog' && CASH_MOVES[x.category]);
  }
  function pnlTies(t, id, c, ledger, notCounted) {
    var C = cpaCents, cost = function (r) { return r.kind === 'expense' || r.kind === 'merch cost'; };
    var sumRows = function (list, f) { return list.reduce(function (n, r) { return n + (f ? f(r) : -r.cents); }, 0); };
    var homes = {};
    c.lines.forEach(function (l) { homes[l.key] = true; });
    homes.members = homes.crew = homes[DAY_BY_DAY] = true;
    var notPaid = C(c.lines.reduce(function (n, l) { return isDerived(l.key) ? n : n + num(l.effective) - num(l.paid); }, 0));
    var noDate = [], undated = function (what, amount) { noDate.push({ what: String(what || '').replace(/\s+/g, ' ').trim() || 'A line', cents: C(amount) }); };
    var charged = 0, noHome = 0;
    ['charges', 'cashLog'].forEach(function (coll) {
      rows(t[coll]).forEach(function (x) {
        if (coll === 'charges' && x.accounted) return;
        if (coll === 'cashLog' && CASH_MOVES[x.category]) return;
        if (x.category !== 'merchTips' && homes[chargeLine(t, x)] && !cpaDay(x.date)) undated(x.merchant || x.label || x.note, x.amount);
        if (x.category === 'commission') charged += C(x.amount);
        else if (x.category !== 'merchTips' && x.category !== 'offdebt' && x.category !== 'card' && x.category !== 'loan' && !homes[chargeLine(t, x)] && cpaDay(x.date)) noHome += C(x.amount);
      });
    });
    rows(t.extras).forEach(function (x) { if (!cpaDay(x.date)) undated(x.label || 'Day by day', x.amount); });
    reimbursementRows(t).forEach(function (r) { if (r.status === 'paid' && !cpaDay(r.paid_at || r.paidAt) && !cpaDay(r.spent_on || r.date)) undated(r.what || 'Paid back', r.amount); });
    var noDateOut = noDate.reduce(function (n, x) { return n + x.cents; }, 0);
    var nc = notCounted.filter(function (r) { return pnlInCalc(t, id, r); });
    var byCat = function (k) { return sumRows(nc.filter(function (r) { return r.catKey === k; })); };
    var ncOther = sumRows(nc.filter(function (r) { return ['offdebt', 'card', 'loan'].indexOf(r.catKey) < 0; }));
    var offTop = sumRows(ledger.filter(function (r) { return r.e2; }));
    var ledgerOut = sumRows(ledger.filter(cost));
    var total = C(c.out), commNot = C(c.commission) - charged;
    var outRows = [['Total out, as the Budget counts it', total], ['less not paid yet', -notPaid], ['less commission not charged', -commNot],
      ['less merch tips still due', -C(c.merchTips)], ['less reimbursements still open', -C(c.reimbursementsOwed)], ['less owed, carried in', -C(c.debt)],
      ['less Off Tour Debt copies', -byCat('offdebt')], ['less card bills and balances', -byCat('card')], ['less loans', -byCat('loan')],
      ['less other lines the ledger does not count', -ncOther], ['plus what came off the top', offTop]];
    if (noHome) outRows.push(['plus lines with no category yet', noHome]);
    if (noDateOut) outRows.push(['less money out with no date', -noDateOut]);
    var outWalk = outRows.reduce(function (n, x) { return n + x[1]; }, 0);
    var notTicked = 0, noTick = 0, tips = 0, cancelled = 0, noDateIn = 0;
    var inUndated = function (what, amount) { undated(what, amount); noDateIn += C(amount); };
    rows(t.shows).forEach(function (s) {
      var inc = isObj(s.income) ? s.income : {}, k = showCounted(s);
      var any = INCOME_FIELDS.some(function (f) { return num(inc[f.key]) !== 0; });
      if (!s.loggedAt && !any) return;
      if (!cancelledCounts(s)) { cancelled += C(k.total); return; }
      var sd = cpaDay(s.date), where = String(s.venue || s.city || 'A show');
      if (guaranteeTotal(s) > 0 && guaranteeIn(s)) {
        if (s.guaranteeReceived !== true) noTick += C(k.by.guarantee);
        else if (!sd && !cpaDay(s.guaranteeReceivedAt)) inUndated(where + ', guarantee', k.by.guarantee);
      }
      if (!sd) INCOME_FIELDS.forEach(function (f) { if (f.key !== 'guarantee' && f.key !== 'merch' && k.by[f.key]) inUndated(where + ', ' + f.label, k.by[f.key]); });
      var net = C(inc.merch);
      if (!(net > 0)) return;
      if (s.merchReceived !== true) notTicked += C(k.by.merch);
      else if (!sd && !cpaDay(s.merchReceivedAt)) inUndated(where + ', merch', k.by.merch);
      else tips += Math.min(C(merchTips(s).amount), net) - Math.min(C(merchTipsPaidCash(s)), net);
    });
    rows(t.otherIncome).forEach(function (x) { if (!cpaDay(x.date)) inUndated(otherIncomeLabel(x), x.amount); });
    var held = sumRows(ledger.filter(function (r) { return r.kind === 'tax held back' || (r.e2 && /^offTop:/.test(r.catKey)); }));
    var cuts = sumRows(ledger.filter(function (r) { return r.e2 && (r.catKey === 'merchCut' || r.catKey === 'merchFees'); }));
    var ledgerIn = ledger.reduce(function (n, r) { return r.kind === 'income' ? n + r.cents : n; }, 0);
    var inRows = [['Total in, as the Budget counts it', C(c.income)], ['less merch logged and not ticked', -notTicked],
      ['less guarantees counted with no tick', -noTick], ['less tips passed on', -tips], ['plus tax held and what came off the top', held],
      ['plus venue cuts and card fees added back', cuts]];
    if (cancelled) inRows.push(['less cancelled nights the ledger leaves out', -cancelled]);
    if (noDateIn) inRows.push(['less money in with no date', -noDateIn]);
    var inWalk = inRows.reduce(function (n, x) { return n + x[1]; }, 0);
    return { outRows: outRows, ledgerOut: ledgerOut, diffOut: ledgerOut - outWalk, inRows: inRows, ledgerIn: ledgerIn, diffIn: ledgerIn - inWalk, noDate: noDate, notPaid: notPaid };
  }
  function pnlPlain(s) { return String(s).replace(/\s*—\s*/g, ': '); }
  function finishWords(f) {
    var x = isObj(f) ? f : {}, who = String(x.name || '').trim() || 'someone', at = cpaDay(x.at);
    if (x.state === 'final') {
      return { state: 'final', line: 'Finished ' + sumDay(at) + ' by ' + who + '. The book is locked.', status: 'Final. Finished ' + sumDay(at) + ' by ' + who + '.',
        short: 'Finished ' + sumDay(at, true) + ' by ' + who + '. The book is locked.' };
    }
    if (x.state === 'open' && cpaDay(x.reAt)) {
      var back = sumDay(cpaDay(x.reAt)), byWho = String(x.reName || '').trim() || 'someone';
      return { state: 'draft', line: 'Reopened ' + back + ' by ' + byWho + '. It was finished ' + sumDay(at) + '.', status: 'Draft. Reopened ' + back + ' by ' + byWho + '. It was Final on ' + sumDay(at) + '.', short: '' };
    }
    return { state: 'draft', line: '', status: 'Draft. Still open, numbers can change.', short: '' };
  }
  function tourFinished(t) { return isObj(t) && isObj(t.finish) && t.finish.state === 'final'; }
  function atvenuOff(t) { return isObj(t) && (tourFinished(t) ? t.finish.atvenu === false : t.atvenuSync === false); }
  var FINISH_FREE = ['name', 'artist', 'artistId', 'bands', 'ourBand', 'deletedAt', 'setupDone', 'setupStep', 'offDays', 'dayNotes', 'updateSentOn', 'lastCallRule'];
  function finishFree(patch, place) {
    if (!isObj(patch)) return false;
    return Object.keys(patch).every(function (k) {
      if (FINISH_FREE.indexOf(k) >= 0) return true;
      if (k === 'pnl' && place === true) return pnlPlaceFree(patch.pnl);
      if (k !== 'shows' || !isObj(patch.shows)) return false;
      return Object.keys(patch.shows).every(function (s) {
        var x = patch.shows[s];
        return isObj(x) && Object.keys(x).every(function (f) { return f === 'daySheet'; });
      });
    });
  }
  function finishOpen(t, reimb) {
    var left = calc(t).allShows.filter(cancelledCounts).map(showCounted).filter(function (k) { return k.guarantee.waiting > 0; });
    var out = [], put = function (key, n, amount, one, many) { if (n > 0) out.push({ key: key, n: n, amount: amount, words: n + ' ' + (n === 1 ? one : many) }); };
    put('guarantees', left.length, left.reduce(function (n, k) { return n + num(k.guarantee.waiting); }, 0), 'guarantee not received yet', 'guarantees not received yet');
    var sort = rows(t && t.merchToSort);
    put('merch', sort.length, sort.reduce(function (n, x) { return n + num(x && x.amount); }, 0), 'night of merch to sort', 'nights of merch to sort');
    var asks = (Array.isArray(reimb) ? reimb : []).filter(function (r) { return isObj(r) && r.status === 'open'; });
    put('reimbursements', asks.length, asks.reduce(function (n, r) { return n + num(r.amount); }, 0), 'reimbursement not paid back', 'reimbursements not paid back');
    return out;
  }
  function reportStem(o) {
    var x = isObj(o) ? o : {}, slug = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
    var tour = slug(x.tour), year = /^\d{4}$/.test(String(x.year)) ? String(x.year) : '';
    var held = !!year && new RegExp('(^|-)' + year + '(-|$)').test(tour);
    var status = x.status === 'final' ? 'final' + (num(x.v) > 1 ? '-v' + Math.round(num(x.v)) : '') : 'draft';
    return [slug(x.band), tour, held ? '' : year, 'tour-report', status, String(x.date || '')].filter(Boolean).join('-');
  }
  var PNL_SEE_IN = { guarantee: 'Show by show', backend: 'Show by show', merch: 'Merch', vip: 'Show by show', buyouts: 'Show by show', catering: 'Show by show', misc: 'Show by show' };
  var PNL_SEE = { crew: 'Members and Crew pay', members: 'Members and Crew pay', commission: 'Commissions', merchTips: 'Merch', reimbursements: 'Reimbursements', dayByDay: 'Day by day',
    offdebt: 'Not counted', card: 'Not counted', loan: 'Not counted' };
  var PNL_BASIS = 'Modified cash basis. This is not GAAP and not a tax return. On the P&L, a guarantee counts when received and merch when logged. A cost counts what was paid, or its plan if not paid yet, and Not paid yet on page 1 shows how much. The Ledger is plain cash: only money that moved, on the day it moved.';
  function tourPack(o) {
    var t = isObj(o && o.tour) ? o.tour : {}, id = String(o && o.id), packs = Array.isArray(o && o.packs) ? o.packs.filter(isObj) : [];
    var whole = !o || o.whole !== false, made = String(o && o.made || ''), maker = String(o && o.by || '').trim();
    var base = tourSummary(t), c = calc(t), shows = c.allShows, D = cpaDollars, me = pnlFacts(t, { id: id, artist: packs[0] && packs[0].artist });
    var nShows = shows.length, first = me.first, last = me.last, tags = pnlTags(t.pnlTags);
    var sheetOf = function (name) { return base.sheets.filter(function (s) { return s.name === name; })[0].rows; };
    var mine = function (r) { return r.bookId === id; };
    var ledger = [], nc = [], open = [], packShows = [];
    packs.forEach(function (p) {
      ledger = ledger.concat((p.rows || []).filter(mine));
      nc = nc.concat((p.notCounted || []).filter(mine));
      open = open.concat((p.open || []).filter(function (x) { return String(x.src).indexOf(id + ':') === 0; }));
      packShows = packShows.concat((p.shows || []).filter(mine));
    });
    if (!whole) {
      nc = nc.map(function (r) { return r.reason === 'Off Tour Debt copy' ? Object.assign({}, r, { where: 'The Off Tour book should hold it. This account can’t open that book.' }) : r; });
      open = open.filter(function (x) { return !/^Off Tour Debt copy with no line/.test(x.what); });
    }
    ledger.sort(function (a, b) { return a.date.localeCompare(b.date) || a.src.localeCompare(b.src); });
    var nights = {};
    packShows.forEach(function (s) {
      var k = String(s.showId), n = nights[k] || (nights[k] = { gross: 0, cut: 0, fees: 0, salesTax: 0, band: 0, tips: 0, due: 0, atNet: false, state: s.state });
      n.gross += s.merchGross; n.cut += s.cut; n.fees += s.fees; n.salesTax += s.salesTax; n.band += s.merchBand; n.tips += s.tips; n.due += s.merchDue;
      if (s.atNet) n.atNet = true;
    });
    var nightOf = function (s) { return nights[String(s.id)] || null; };
    var grossOf = function (s) {
      var n = nightOf(s), st = cpaSettlement(s);
      if (n && n.atNet) return null;
      if (n && n.gross > 0) return D(n.gross);
      if (st.gross == null) return null;
      var C = cpaCents, net = C(isObj(s.income) ? s.income.merch : 0), tips = Math.min(C(merchTips(s).amount), net), cut = st.cut != null ? C(st.cut) : 0, fees = st.fees != null ? C(st.fees) : 0, stax = st.tax != null ? C(st.tax) : 0;
      return Math.abs(C(st.gross) - cut - fees - stax - net) <= 100 ? D(net - tips + cut + fees) : null;
    };
    var hasNotes = function (s) { return Array.isArray(s.settlementNotes) && s.settlementNotes.length > 0; };
    var noSettlement = tags.slot === 'Support' ? PNL_NN : 'No';
    var PLACE_US_WORDS = ['USA', 'US', 'UNITED STATES', 'UNITED STATES OF AMERICA', 'PR', 'PUERTO RICO', 'GU', 'GUAM', 'VI', 'AS', 'MP'];
    var regionOf = function (s) { return placeRegion(s).toUpperCase().replace(/\./g, '').trim(); };
    var abroadOf = function (s) {
      var w = placeCountry(s), r = regionOf(s);
      return w ? w !== 'US' : !!r && !STATE_TZ[r] && PLACE_US_WORDS.indexOf(r) < 0;
    };
    var countryWord = function (s) {
      var w = placeCountry(s);
      return w === 'CA' || PLACE_PROVINCES[regionOf(s)] ? 'Canada' : w && w !== 'US' ? w : '';
    };
    var abroad = shows.filter(function (s) { return cancelledCounts(s) && abroadOf(s); });
    var abroadPlaces = abroad.map(function (s) { return placeRegion(s) || placeCountry(s); }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).sort();
    var lineOf = {};
    c.lines.forEach(function (l) { lineOf[l.key] = l; });
    var per = function (v) { return nShows ? cents(num(v) / nShows) : PNL_NR; };
    var counted = shows.map(showCounted), by = function (k) { return counted.reduce(function (n, x) { return n + x.by[k]; }, 0); };
    var plRow = function (label, plan, actual, perShow, see, note) {
      return [label, plan, actual, typeof plan === 'number' && typeof actual === 'number' ? cents(actual - plan) : plan, perShow, see || 'Ledger', note || PNL_NN];
    };
    var costRow = function (label, key, note) {
      var l = lineOf[key], v = l ? num(l.effective) : 0;
      return plRow(label, l && l.projected != null ? cents(l.projected) : PNL_NR, cents(v), per(v), PNL_SEE[key], note);
    };
    var memo = function (label, k) {
      var hits = shows.map(function (s) { return k === 'gross' ? grossOf(s) : cpaSettlement(s)[k]; }).filter(function (v) { return v != null; });
      var v = hits.reduce(function (n, x) { return n + x; }, 0);
      return plRow(label + ' (memo)', PNL_NN, hits.length ? cents(v) : PNL_NR, PNL_NN, 'Merch', 'Not added in. ' + hits.length + ' of ' + sumPlural(nShows, 'night') + ' print it');
    };
    var comm = normCommission(t.commission);
    var commWords = commissionLines(comm).filter(function (line) { return num(comm[line.key].value) > 0; }).map(function (line) {
      var r = comm[line.key];
      return line.label + ' ' + (r.mode === 'pct' ? r.value + '% of ' + money(commissionBase(r, c.commissionBy) || 0) : 'flat ' + money(r.value));
    }).join('; ');
    var liveShows = shows.filter(cancelledCounts), liveCounted = liveShows.map(showCounted);
    var gOwed = liveCounted.reduce(function (n, k) { return n + k.guarantee.owed; }, 0), gWait = liveCounted.reduce(function (n, k) { return n + k.guarantee.waiting; }, 0);
    var gBank = c.otherRows.reduce(function (n, r) { return r.kind === 'guarantee' ? n + num(r.amount) : n; }, 0), gHeld = Math.min(gWait, gBank);
    var gCalled = shows.filter(function (s) { return !cancelledCounts(s); }).reduce(function (n, s) { return n + showCounted(s).by.guarantee; }, 0), gBudget = cents(me.inc.guarantee + gCalled);
    var gTax = liveShows.reduce(function (n, s) { return n + taxWithheldOf(s); }, 0), gGap = cents(gBudget - by('guarantee')), gRest = cents(gGap - gTax - gOwed - gWait);
    var guarWalk = 'Guarantees: ' + moneyCents(gBudget) + ' contracted, ' + moneyCents(by('guarantee')) + ' counted. The ' + moneyCents(gGap) + ' between them is not a miss: ' +
      [gWait - gHeld > 0.004 ? moneyCents(gWait - gHeld) + ' not received yet' : '', gHeld > 0.004 ? moneyCents(gHeld) + ' in the bank, not on a show yet' : '',
        gOwed > 0.004 ? moneyCents(gOwed) + ' short paid and still owed' : '', gTax > 0.004 ? moneyCents(gTax) + ' tax held back' : '',
        Math.abs(gRest) > 0.004 ? moneyCents(gRest) + ' taken off the top' : ''].filter(Boolean).join(', ') + '.';
    var pl = [['Line', 'Budget', 'Actual', 'Over or under', 'Per show', 'See', 'Note'], ['INCOME']];
    [['Guarantees', 'guarantee'], ['Back end', 'backend'], ['Merch', 'merch'], ['VIPs', 'vip'], ['Buyouts (Members’ part)', 'buyouts'], ['Catering budget', 'catering'], ['Misc', 'misc']].forEach(function (x) {
      var v = by(x[1]);
      if (Math.abs(v) > 0.004 || x[1] === 'guarantee' || x[1] === 'merch') {
        pl.push(plRow(x[0], x[1] === 'guarantee' ? gBudget : PNL_NR, cents(v), per(v), PNL_SEE_IN[x[1]], x[1] === 'guarantee' ? (Math.abs(gGap) > 0.004 ? guarWalk : 'Budget is the contracted total. Actual is what is ticked Received') : x[1] === 'merch' ? 'The band’s number' : ''));
      }
      if (x[1] === 'merch') pl.push(memo('Merch gross', 'gross'), memo('Venue cut', 'cut'), memo('Card fees', 'fees'), memo('Sales tax', 'tax'));
    });
    sumGroup(c.otherRows, otherIncomeLabel).forEach(function (g) { pl.push(plRow(g.label, PNL_NR, g.amount, per(g.amount), 'Show by show')); });
    pl.push(plRow('TOTAL INCOME', PNL_NN, cents(c.income), per(c.income), 'How it ties'),
      plRow('Tax withheld (memo)', PNL_NN, gTax > 0.004 ? cents(gTax) : PNL_NR, PNL_NN, 'Tax', gTax > 0.004 ? 'Already out of guarantees. A prepayment, not a cost' : 'None typed on this tour'), ['MERCH COSTS'], costRow('Merch bill', 'merch'));
    if (lineOf.merchTips) pl.push(costRow('Merch tips', 'merchTips', 'Owed to the merch person'));
    pl.push(['PEOPLE'], costRow('Crew', 'crew'), ['TRAVEL'], costRow('Bus', 'bus'), costRow('Gas', 'gas'), costRow('Flights', 'flights'), costRow('Uber/Lyft', 'rideshare'), costRow('Transportation', 'transport'),
      ['SLEEP'], costRow('Hotels', 'hotels'), ['FOOD'], costRow('Food', 'food'), ['PRODUCTION'], costRow('Production', 'production'), costRow('Supplies', 'supplies'));
    var gearLine = lineOf['x-gear'], gearOn = !!gearLine && Math.abs(num(gearLine.effective)) > 0.004;
    if (gearOn) pl.push(costRow('Gear', 'x-gear'));
    pl.push(['COMMISSIONS'], costRow('Commission', 'commission', commWords), ['OVERHEAD'], costRow('Misc', 'misc'));
    extraCategories(t).forEach(function (e) { if (e.key !== 'x-gear' && lineOf[e.key] && Math.abs(num(lineOf[e.key].effective)) > 0.004) pl.push(costRow(e.label, e.key)); });
    if (lineOf.reimbursements) pl.push(costRow('Reimbursements', 'reimbursements'));
    if (Math.abs(c.dayByDay) > 0.004) pl.push(plRow('Day by day', PNL_NR, cents(c.dayByDay), per(c.dayByDay), PNL_SEE.dayByDay));
    var before = c.income - c.lines.reduce(function (n, l) {
      return l.key === 'members' || PNL_APART.indexOf(l.key) >= 0 ? n : n + num(l.effective);
    }, 0) - c.dayByDay;
    pl.push(plRow('NET BEFORE MEMBERS', PNL_NN, cents(before), per(before), 'How it ties'), lineOf.members ? costRow('Members', 'members') : plRow('Members', PNL_NR, 0, per(0), PNL_SEE.members), ['NOT TOUR COSTS']);
    PNL_APART_ROWS.forEach(function (x) { if (lineOf[x[0]] && Math.abs(num(lineOf[x[0]].effective)) > 0.004) pl.push(costRow(x[1], x[0])); });
    otherDebts(t).forEach(function (d) { if (Math.abs(num(d.amount)) > 0.004) pl.push(plRow('Owed: ' + (d.label || 'Debt'), PNL_NR, cents(d.amount), per(d.amount), 'Open items')); });
    pl.push(plRow('NET (THE BUDGET’S)', PNL_NN, cents(cents(c.income) - cents(c.out)), per(c.net), 'How it ties'));
    var isMemo = function (r) { return / \(memo\)$/.test(String(r[0])); };
    var plPdf = pl.filter(function (r) { return !isMemo(r); }).map(function (r) {
      var row = r.slice(0, 6);
      return row[5] === 'Show by show' && !/^Guarantees/.test(String(row[0])) ? row.slice(0, 5).concat(['Show by show tab']) : row;
    });
    var plMemo = (Math.abs(gGap) > 0.004 ? [guarWalk] : []).concat(pl.filter(isMemo).sort(function (a, b) { return (/^Tax/.test(String(b[0])) ? 1 : 0) - (/^Tax/.test(String(a[0])) ? 1 : 0); }).map(function (r) {
      return String(r[0]).replace(/ \(memo\)$/, '') + ': ' + (typeof r[2] === 'number' ? moneyCents(r[2]) : r[2]) + '. ' + r[6] + '.';
    }));
    var src = sheetOf('Shows'), head = src[0], at = function (name) { return head.indexOf(name); };
    var sbsHead = ['Date', 'City', 'Venue', 'Sold out', 'Attendance', 'Guarantee total', 'Taken off the top', 'Guarantee', 'Guarantee received', 'Back end', 'Merch gross', 'Merch', 'Merch tips',
      'Tax withheld', 'VIPs', 'Buyouts (Members’ part)', 'Buyouts collected', 'Catering budget', 'Misc', 'Show total', 'Settlement', 'Notes'];
    var sbsRows = [sbsHead], pdfShows = [];
    shows.forEach(function (s, i) {
      var r = src[i + 1], g = grossOf(s), a = pnlAttendance(s), tw = taxWithheldOf(s), settle = hasNotes(s) ? 'Yes' : noSettlement;
      var cell = function (name) { var v = r[at(name)]; return v === '' || v == null ? '' : v; };
      sbsRows.push(sbsHead.map(function (name) {
        if (name === 'Attendance') return a != null ? a : '';
        if (name === 'Merch gross') return g != null ? g : '';
        if (name === 'Tax withheld') return tw > 0 ? tw : '';
        if (name === 'Settlement') return settle;
        return cell(name);
      }));
      pdfShows.push([s.date || '', [s.city, s.venue].filter(Boolean).join(' · ') || PNL_NR, a != null ? String(a) : PNL_NR, cell('Guarantee total') === '' ? PNL_NR : cell('Guarantee total'),
        g != null ? g : PNL_NR, cell('Merch') === '' ? PNL_NR : cell('Merch'), tw > 0 ? tw : PNL_NR, settle]);
    });
    c.otherRows.forEach(function (x) {
      sbsRows.push(sbsHead.map(function (name) {
        return name === 'Date' ? x.date || '' : name === 'City' ? 'Other income' : name === 'Venue' ? otherEntryLabel(x) : name === 'Show total' ? num(x.amount)
          : name === 'Notes' ? (x.unsorted ? 'a guarantee not placed on a show yet' : '') : PNL_NN;
      }));
    });
    var showById = isObj(t.shows) ? t.shows : {};
    var fromOf = function (r) {
      if (r.bankId) return 'Bank';
      if (r.coll === 'shows') {
        var sid = String(r.src).slice((id + ':shows:').length).split(':')[0], sh = showById[sid];
        return sh && hasNotes(sh) ? 'Settlement' : 'Typed';
      }
      return 'Typed';
    };
    var txRaw = cpaTxRows({ rows: ledger }).slice(1);
    var tx = [['Date', 'Description', 'Amount', 'Payee or payer', 'Account name', 'Category', 'Suggested tax line', 'Kind', 'Tour', 'Show date', 'City', 'State', 'Person', 'Paid from', 'From',
      'Bank line ID', 'Receipt', 'Note']].concat(ledger.map(function (r, i) {
      var x = txRaw[i], a = cpaAccountOf(r), note = x[15], words = x[2] || x[1], taxLine = x[7];
      if (a.cpa && !/CPA decides/.test(note) && r.kind !== 'not counted' && r.kind !== 'personal') note = [note, 'CPA decides'].filter(Boolean).join('; ');
      if (r.kind === 'tax held back' && abroadOf(showById[String(r.src).slice((id + ':shows:').length).split(':')[0]])) {
        words = 'Tax held back abroad by the venue'; taxLine = 'Tax held back: a credit on the return where it was held back';
      }
      return [x[0], words, x[3], x[1], a.name, x[6], taxLine, x[8], x[9], x[10], x[11], x[12], x[13], x[5], fromOf(r), x[4], x[14], note];
    }));
    var acctAt = {}, ledgerCents = 0;
    ledger.forEach(function (r) {
      var a = cpaAccountOf(r), k = a.no + '|' + a.name, e = acctAt[k] || (acctAt[k] = { no: a.no, name: a.name, cpa: false, n: 0, inc: 0, out: 0, lines: [] });
      var lt = r.kind === 'not counted' || r.kind === 'personal' ? 'Not counted' : cpaLineText(r.line);
      e.n += 1; e.cpa = e.cpa || a.cpa; ledgerCents += r.cents;
      if (r.cents >= 0) e.inc += r.cents; else e.out -= r.cents;
      if (e.lines.indexOf(lt) < 0) e.lines.push(lt);
    });
    var acctList = Object.keys(acctAt).map(function (k) { return acctAt[k]; }).sort(function (a, b) {
      return (/^\d/.test(a.no) ? 0 : 1) - (/^\d/.test(b.no) ? 0 : 1) || a.no.localeCompare(b.no) || a.name.localeCompare(b.name);
    });
    var acctTax = function (e) {
      var w = e.lines.join('; ');
      if (abroad.length) w = w.replace('State tax held back: a credit on that state’s return', 'Tax held back: a credit on the return where it was held back');
      return w + (e.cpa && !/CPA decides/.test(w) ? ' · CPA decides' : '');
    };
    var acctRows = [['Account no.', 'Account name', 'Suggested tax line', 'Lines', 'Money in', 'Money out']].concat(acctList.map(function (e) { return [e.no, e.name, acctTax(e), e.n, D(e.inc), D(e.out)]; }));
    var acctIn = acctList.reduce(function (n, e) { return n + e.inc; }, 0), acctOut = acctList.reduce(function (n, e) { return n + e.out; }, 0);
    var acctPdf = [['Account no.', 'Account name', 'Suggested tax line', 'Money in', 'Money out']].concat(acctList.map(function (e) { return [e.no, e.name, acctTax(e), D(e.inc), D(e.out)]; }),
      [['TOTAL', 'Equal to the Ledger tab', PNL_NN, D(acctIn), D(acctOut)]]);
    var payRows = [['Name', 'Role', 'Year', 'On this tour', whole ? 'This calendar year' : 'This calendar year (only the books you can open)', 'How paid', '1099-NEC due', 'W-9']];
    var isPay = function (r) { return r.kind === 'expense' && !r.e2 && !r.reimb && (r.line === '10' || r.line === '21-labor') && !!r.person; };
    packs.forEach(function (p) {
      var at = {}, keyOf = typeof p.personOf === 'function' ? p.personOf : function (r) { return r.personKey; };
      (p.rows || []).filter(function (r) { return mine(r) && isPay(r); }).forEach(function (r) {
        var k = keyOf(r), e = at[k] || (at[k] = { name: r.person, cents: 0 });
        e.cents -= r.cents;
      });
      Object.keys(at).forEach(function (k) {
        var e = at[k], w = (p.people || []).filter(function (x) { return x.key === k; })[0] || {};
        var how = Object.keys(w.how || {}).map(cpaHowLabel).filter(Boolean).join(', ') || (w.looks ? 'Looks like ' + w.looks : '');
        var due = !whole ? PNL_NR : w.noname || !w.key ? PNL_NR : w.partner ? PNL_NN : w.due === 'yes' ? 'Yes' : w.due === 'no' ? 'No' : w.due === 'confirm' ? cpaCap(cpaConfirmWords(w)) : PNL_NR;
        payRows.push([e.name, w.title || (w.partner ? 'Member' : w.crew ? 'Crew' : ''), p.year, D(e.cents), w.key ? D(w.cents) : '', how, due, PNL_NR]);
      });
    });
    var merchHead = ['Date', 'City', 'Venue', 'Attendance', 'Merch gross', 'Venue cut', 'Card fees', 'Sales tax', 'Merch the band’s', 'Tips', 'Per head', 'Settlement gross'];
    var merchRows = [merchHead];
    shows.forEach(function (s) {
      var n = nightOf(s), a = pnlAttendance(s), g = grossOf(s), band = num(isObj(s.income) ? s.income.merch : 0);
      if (!(band > 0) && !n) return;
      if (!(band > 0) && !(n.gross > 0 || n.band > 0 || n.tips > 0 || n.due > 0)) return;
      var st = cpaSettlement(s);
      merchRows.push([s.date || '', s.city || '', s.venue || '', a != null ? a : '', g != null ? g : '', st.cut != null ? st.cut : '', st.fees != null ? st.fees : '', st.tax != null ? st.tax : '',
        cents(incomeOf(s, 'merch')), merchTips(s).amount > 0 ? merchTips(s).amount : '', a && g != null ? cents(g / a) : '', st.gross != null ? st.gross : '']);
    });
    packs.forEach(function (p) {
      var m = isObj(p.merch) ? p.merch : {};
      [['Merch on hand, January 1 ', m.stockStart], ['Merch on hand, December 31 ', m.stockEnd]].forEach(function (x) {
        merchRows.push([x[0] + p.year, x[1] != null ? D(x[1]) : PNL_NR]);
      });
    });
    var places = {}, order = [];
    shows.forEach(function (s) {
      if (!cancelledCounts(s)) return;
      var where = cpaStateOf(s) || (String(s.city || '').indexOf(',') > 0 ? String(s.city).split(',').pop().trim() : '') || PNL_NR;
      if (abroadOf(s) && where !== PNL_NR && countryWord(s) && countryWord(s) !== where) where += ' (' + countryWord(s) + ')';
      var e = places[where];
      if (!e) { e = places[where] = { n: 0, g: 0, other: 0, gross: 0, grossN: 0, sales: 0, salesN: 0, tax: 0 }; order.push(where); }
      var gr = grossOf(s), st = cpaSettlement(s), k = showCounted(s);
      e.n += 1; e.g += guaranteeTotal(s); e.tax += taxWithheldOf(s);
      INCOME_FIELDS.forEach(function (f) { if (f.key !== 'guarantee' && f.key !== 'merch') e.other += num(k.by[f.key]); });
      if (gr != null) { e.gross += gr; e.grossN += 1; }
      if (st.tax != null) { e.sales += st.tax; e.salesN += 1; }
    });
    var taxRows = [['State or country', 'Shows', 'Guarantees', 'Other show income', 'Merch gross', 'Sales tax', 'Tax withheld', 'Certificate']].concat(order.sort().map(function (k) {
      var e = places[k];
      return [k, e.n, cents(e.g), cents(e.other), e.grossN ? cents(e.gross) : PNL_NR, e.salesN ? cents(e.sales) : PNL_NR, e.tax > 0.004 ? cents(e.tax) : PNL_NR, PNL_NR];
    }));
    var openRows = [['Kind', 'What', 'Date', 'Amount', 'To do']];
    var groups = {}, gOrder = [];
    var bump = function (g, cts) { if (!groups[g]) { groups[g] = { group: g, n: 0, cents: 0 }; gOrder.push(g); } groups[g].n += 1; groups[g].cents += cts; };
    var openGroup = function (what) {
      var w = String(what);
      return /^guarantee paid to the booking agent/.test(w) ? 'Guarantees paid to the booking agent, not ticked Received' : /^guarantee at .* logged before the Received boxes/.test(w) ? 'Guarantees logged before the Received boxes, not ticked Received' : cpaOpenGroup(what);
    };
    open.forEach(function (x) {
      var g = openGroup(x.what);
      bump(g, x.cents);
      openRows.push([g, x.what, x.date, D(x.cents), x.todo || '']);
    });
    var outside = function (x) { return !!first && !!parseDay(x.date) && (x.date < first ? 'before' : x.date > last ? 'after' : ''); };
    rows(t.charges).sort(byDate).forEach(function (x) {
      var o2 = x.accounted ? '' : outside(x);
      if (!o2) return;
      var g = o2 === 'before' ? 'Charges dated before the first show' : 'Charges dated after the last show';
      bump(g, cpaCents(x.amount));
      openRows.push([g, String(x.merchant || 'Charge'), x.date, num(x.amount), 'Check it belongs on this tour']);
    });
    var ties = pnlTies(t, id, c, ledger, nc), dol = function (x) { return [x[0], D(x[1])]; };
    ties.noDate.forEach(function (x) {
      bump('Money with no date', x.cents);
      openRows.push(['Money with no date', x.what, '', D(x.cents), 'Date it in Greenroom, or it stays off the ledger']);
    });
    var EYE_WORDS = { 'Guarantees not received yet': ['guarantee not received yet', 'guarantees not received yet'],
      'Guarantees paid to the booking agent, not ticked Received': ['guarantee paid to the booking agent, not ticked Received', 'guarantees paid to the booking agent, not ticked Received'],
      'Guarantees logged before the Received boxes, not ticked Received': ['guarantee logged before the Received boxes, not ticked Received', 'guarantees logged before the Received boxes, not ticked Received'],
      'Money with no date': ['line with no date', 'lines with no date'],
      'Merch not received yet': ['night of merch not received yet', 'nights of merch not received yet'],
      'Merch in the bank, not on a show yet': ['merch deposit not on a show yet', 'merch deposits not on a show yet'],
      'Asks to be paid back, not paid back yet': ['reimbursement not paid back yet', 'reimbursements not paid back yet'],
      'Charges dated before the first show': ['charge dated before the first show', 'charges dated before the first show'],
      'Charges dated after the last show': ['charge dated after the last show', 'charges dated after the last show'] };
    var routine = function (g) { return /^Charges dated /.test(g.group) ? 1 : 0; };
    var eye = gOrder.map(function (g) { return groups[g]; }).sort(function (a, b) { return routine(a) - routine(b) || b.cents - a.cents; }).map(function (g) {
      var w = EYE_WORDS[g.group];
      return { label: w ? g.n + ' ' + w[g.n === 1 ? 0 : 1] : g.group + (g.n > 1 ? ' (' + g.n + ')' : ''), amount: D(g.cents), n: g.n };
    });
    var tiesToAccount = acctIn - acctOut - tx.slice(1).reduce(function (n, r) { return n + cpaCents(r[2]); }, 0);
    var isIn = function (r) { return r.kind === 'income'; }, isCost = function (r) { return r.kind === 'expense' || r.kind === 'merch cost'; }, isTax = function (r) { return r.kind === 'tax held back'; };
    var isApart = function (r) { return !isIn(r) && !isCost(r) && !isTax(r); };
    var sumIf = function (f, sign) { return ledger.reduce(function (n, r) { return f(r) && r.cents * sign > 0 ? n + Math.abs(r.cents) : n; }, 0); };
    var costBack = sumIf(isCost, 1), inBack = sumIf(isIn, -1);
    var acctWalk = function (head, start, sign, end, endCents) {
      var steps = [[head, start], ['less lines the ledger does not count', -sumIf(isApart, sign)]];
      if (sumIf(isTax, sign)) steps.push(['less tax held back', -sumIf(isTax, sign)]);
      if (costBack) steps.push(['less money back on costs', -costBack]);
      if (inBack) steps.push(['less money in taken back', -inBack]);
      var walked = steps.reduce(function (n, x) { return n + x[1]; }, 0);
      return { rows: steps.map(dol).concat([[end, D(endCents)], ['Difference', D(endCents - walked)]]), diff: endCents - walked };
    };
    var walkOut = acctWalk('By account, money out', acctOut, -1, 'Ledger expenses', ties.ledgerOut), walkIn = acctWalk('By account, money in', acctIn, 1, 'Ledger income', ties.ledgerIn);
    var tieRows = [['Step', 'Amount'], ['MONEY OUT']].concat(ties.outRows.map(dol), [['Ledger expenses', D(ties.ledgerOut)], ['Difference', D(ties.diffOut)], ['MONEY IN']],
      ties.inRows.map(dol), [['Ledger income', D(ties.ledgerIn)], ['Difference', D(ties.diffIn)], ['BY ACCOUNT']], walkOut.rows, walkIn.rows, [['By account total less Ledger total', D(tiesToAccount)]]);
    if (ties.diffOut) eye.unshift({ label: 'Money out does not tie to the ledger', amount: D(ties.diffOut), n: 1 });
    if (ties.diffIn) eye.unshift({ label: 'Money in does not tie to the ledger', amount: D(ties.diffIn), n: 1 });
    if (tiesToAccount || walkOut.diff || walkIn.diff) eye.unshift({ label: 'By account does not tie to the ledger', amount: D(tiesToAccount || walkOut.diff || walkIn.diff), n: 1 });
    var openN = eye.reduce(function (n, e) { return n + e.n; }, 0);
    var eyeOpen = eye.slice();
    var receipts = {};
    ledger.filter(cpaNeedsReceipt).forEach(function (r) { receipts[r.lineSrc] = (receipts[r.lineSrc] || 0) - r.cents; });
    var receiptN = Object.keys(receipts).length, withheld = shows.filter(function (s) { return taxWithheldOf(s) > 0; });
    if (receiptN) {
      eye.push({ label: receiptN + (receiptN === 1 ? ' line needs' : ' lines need') + ' a receipt kept (lodging, or $75 or more). Greenroom keeps no receipts.',
        amount: D(Object.keys(receipts).reduce(function (n, k) { return n + receipts[k]; }, 0)), n: receiptN });
    }
    if (withheld.length) {
      eye.push({ label: withheld.length + (withheld.length === 1 ? ' night had' : ' nights had') + ' tax withheld and no certificate recorded.',
        amount: cents(withheld.reduce(function (n, s) { return n + taxWithheldOf(s); }, 0)), n: withheld.length });
    }
    if (abroad.length) {
      eye.push({ label: abroad.length + (abroad.length === 1 ? ' night' : ' nights') + ' outside the US (' + abroadPlaces.join(', ') + '). Amounts read as typed. Greenroom keeps no original currency or exchange rate.',
        amount: PNL_NN, n: 0 });
    }
    var fromRows = [['From', 'Lines', 'Money in', 'Money out']].concat(cpaAccountsOf(ledger.map(function (r) { return Object.assign({}, r, { account: fromOf(r) }); })).map(function (a) { return [a.account, a.n, D(a.inc), D(a.outc)]; }));
    var paidRows = [['Paid from', 'Lines', 'Money in', 'Money out', 'First', 'Last']].concat(cpaAccountsOf(ledger).map(function (a) { return [a.account, a.n, D(a.inc), D(a.outc), a.first || PNL_NR, a.last || PNL_NR]; }));
    var noBalances = 'Greenroom has not seen statement balances. Tie these to the statements.';
    var passed = ledger.reduce(function (n, r) { return r.kind === 'not counted' && r.cents > 0 ? n + r.cents : n; }, 0);
    var passWords = passed ? 'Money passed straight on counts as in and out on these two tables, so their money out runs ' + moneyCents(D(passed)) + ' over By account.' : '';
    var tieTab = tieRows.concat([[]], fromRows, [[]], paidRows, [[], [noBalances]], passWords ? [[passWords]] : []);
    var tieBold = [0, tieRows.length + 1, tieRows.length + fromRows.length + 2];
    var payerRows = [['Payer', 'Gross', 'Came off the top', 'Net', '1099 received (form)', '1099 amount', 'Difference']];
    cpaPayersOf(ledger).sort(function (a, b) { return b.gross - a.gross || a.payer.localeCompare(b.payer); }).forEach(function (x) {
      var got = [];
      packs.forEach(function (p) { (p.payers || []).forEach(function (y) { if (y.payer === x.payer && y.city === x.city) got = got.concat(y.got || []); }); });
      payerRows.push([x.payer + (x.city ? ' (' + x.city + ')' : ''), D(x.gross), D(x.off), D(x.gross - x.off), got.length ? got.map(function (g) { return cpa1099Label(g.form); }).join(', ') : PNL_NR,
        got.length ? D(got.reduce(function (n, g) { return n + cpaCents(g.amount); }, 0)) : PNL_NR, PNL_NN]);
    });
    var ncRows = [['Date', 'Payee or payer', 'Description', 'Amount', 'Reason', 'Where it is counted', 'Tour', 'Bank line ID']].concat(nc.map(function (r) {
      return [r.date, r.who, r.what, D(r.cents), r.reason, r.reason === 'sales tax the venue collected' ? 'The venue held it. Not in the band’s income here.' : r.where, r.book, r.bankId];
    }));
    var gearRows = [['Date', 'Item', 'Cost', 'Paid from', 'Tour', 'Kept more than a year', '$2,500 or less', 'Note']];
    packs.forEach(function (p) {
      (p.gear || []).filter(function (x) { return x.row.bookId === id; }).forEach(function (x) {
        var r = x.row;
        gearRows.push([r.date, r.who, D(-r.cents), r.account, r.book, x.kept, -r.cents <= CPA_BIG_BUY ? 'yes' : 'no', x.kept === 'check' ? 'a big buy: is it kept more than a year?' : 'marked Gear we’re keeping']);
      });
    });
    var mapRows = [['Greenroom line', 'Account no.', 'Account name', 'Schedule C', 'Form 1065', 'Form 1120-S', 'CPA decides', 'Note']].concat(CPA_ACCOUNT_MAP.map(function (a) {
      return [a[0], a[1], a[2], a[3], a[4], a[5], a[6] ? 'Yes' : 'No', a[7]];
    }));
    var words = finishWords(t.finish), mark = words.state === 'final' ? 'FINAL' : 'DRAFT', band = me.artist;
    var status = words.status + (words.state === 'final' && openN ? ' ' + (openN === 1 ? '1 item was' : openN + ' items were') + ' still open.' : '');
    var spanOf = ledger.length ? sumSpan(ledger[0].date, ledger[ledger.length - 1].date) : PNL_NR;
    var block = [['Prepared for', band ? whose(band) + ' business manager' : PNL_NR],
      ['Prepared by', (maker ? maker + ', from' : 'From') + ' Greenroom records'], ['Prepared on', made || PNL_NR],
      ['Business', whole && packs[0] ? cpaTypeWords(packs[0]) : PNL_NR],
      ['Shows', [first ? sumSpan(first, last) : PNL_NR, sumPlural(nShows, 'show'), me.days != null ? sumPlural(me.days, 'day') : PNL_NR + ' days', me.people != null ? (me.people === 1 ? '1 person' : me.people + ' people') : PNL_NR + ' people'].join(' · ')],
      ['Money moved', spanOf], ['Basis', 'Modified cash, see Notes'], ['Currency', abroad.length ? 'US dollars as typed, see Notes for nights abroad' : 'US dollars'], ['Status', status]];
    var numbers = [['Total in', cents(c.income)], ['Total out', cents(c.out)], ['Net', cents(cents(c.income) - cents(c.out))], ['Net before Members', cents(before)],
      ['Still to come in', cents(Math.max(0, gWait + gOwed - gBank))], ['Not paid yet', D(ties.notPaid)]];
    var tiesLine = 'Ties to the ledger: money out difference ' + moneyCents(D(ties.diffOut)) + ', money in difference ' + moneyCents(D(ties.diffIn));
    var sumTab = [['Tour report', mark], [base.title], [base.sub], [], ['What', 'Value']].concat(block, numbers, [['Ties to the ledger', tiesLine.replace('Ties to the ledger: ', '')], []]);
    var eyeAt = sumTab.length;
    sumTab.push(['Needs your eye', 'Amount']);
    (eye.length ? eye : [{ label: 'Nothing open on this tour', amount: PNL_NN }]).forEach(function (e) { sumTab.push([e.label, e.amount]); });
    sumTab.push([], ['Not audited. Not a tax document.']);
    var noteRows = [['Column or word', 'What it means'],
      ['Basis', PNL_BASIS],
      ['Budget', 'What was planned. "Not recorded" when no plan was typed, so a gap is not a zero.'],
      ['Actual', 'What the Budget counts: what was paid, or its plan if not paid yet.'],
      ['Over or under', 'Actual less Budget. "Not recorded" when no plan was typed.'],
      ['Per show', 'Actual over every show on the tour.'],
      ['See', 'The tab that holds the lines behind this one.'],
      ['Guarantee total', 'The contracted amount, tax withheld included.'],
      ['Guarantee', 'What is counted: only once ticked Received, less anything taken off the top and anything still owed.'],
      ['Merch', 'The band’s number, after the venue’s cut. Merch counts when logged.'],
      ['Merch gross', 'What was sold, less sales tax and tips, worked from the night’s settlement. It is the same on every tab and is what the ledger counts. Settlement gross on the Merch tab is the figure printed on the settlement itself, for tying to the paper. "Not recorded" when a settlement’s gross could not be matched.'],
      ['Merch bill', 'Merch bills are purchases. Cost of goods sold needs a stock count, so it is not worked out here.'],
      ['Net', 'Total in less Total out, the Budget’s own number. It counts what is not tour cost too, so it matches the Budget.'],
      ['Net before Members', 'Total in less every running cost, before Members are paid and before anything that is not a tour cost.'],
      ['Commission', 'Each line on the base its deal names, shown beside it. Guarantees count in full, before tax and anything taken off the top.'],
      ['Per diems', 'Per diems sit inside Crew and Members and are not split out. How they are reported depends on who paid them.'],
      ['Ledger', 'One row for each piece of money. It counts only what was ticked Received and shows merch at gross, as the CPA Package does. How it ties walks from one to the other.'],
      ['From', 'Bank: a bank line. Settlement: a night with a settlement on it. Typed: typed in by a person.'],
      ['Account no., Account name', 'A suggested chart of accounts, not yours. Account map shows every line.'],
      ['Suggested tax line', 'A suggestion, on Form 1065 lines. Your CPA decides. Account map shows Schedule C and Form 1120-S.'],
      ['Agent', 'A deposit held by an agent is dated here when it reached the band. For tax it may count when the agent received it.'],
      ['1099', 'A 1099 covers the whole year, not one tour.'],
      ['W-9, certificates, stock counts', 'Only a person has these. They read "Not recorded" until a person says otherwise.'],
      ['Not recorded', 'Nobody has told Greenroom. It is never a zero.'], ['Not needed', 'The line has nothing to say here.'],
      ['Still to come in', 'What the Budget still expects from guarantees, short payments included, after tax held back and any deposit not on a show yet. Needs your eye lists each guarantee at its contracted amount, so the two can differ.'],
      ['Currency', 'US dollars, as typed. Greenroom keeps no original currency or exchange rate, so a night abroad reads as the person logging it typed it.'],
      ['Categories', 'Categories are the tour’s own, not tax lines. Account map suggests where each one lands, and your CPA decides. Food is at full price; your CPA applies any limit.']];
    var budSecs = base.sections.filter(function (s) { return s.key === 'buds' || /^bud:/.test(s.key); });
    var budTab = base.sheets.filter(function (s) { return s.name === 'Budgets'; })[0] || null;
    var budFill = function (rows, kind) {
      var gap = kind === 'tab' ? rows.map(function (r) { return r.length; }).indexOf(0) : -1;
      return rows.map(function (r, i) {
        if (r.length < 2) return r;
        var top = kind === 'buds' || (kind === 'tab' && gap >= 0 && i > gap), how = top ? '' : r[kind === 'tab' ? 4 : 3];
        var typed = top ? i < rows.length - 2 : !!how && how !== 'Not paid yet';
        return r.map(function (v) { return v === '' || v == null ? (typed ? PNL_NR : PNL_NN) : v; });
      });
    };
    var budPdf = budSecs.map(function (s, i) {
      var d = { title: s.title, cols: s.cols, rows: budFill(s.rows, s.key === 'buds' ? 'buds' : 'bud'), bold: s.bold, notes: s.notes || [], cont: s.cont ? s.title + ', continued' : '' };
      if (s.sub) d.sub = s.sub;
      if (!i) d.newPage = true;
      return d;
    });
    if (budSecs.length) {
      noteRows.push(['Budgets', 'A P&L’s own groups of expenses, like everything for one song. Each expense keeps its category, so no other number here moves. Each budget’s Spent and Not in a budget add up to Total spent, which is what was paid: the Actual paid column of Budget vs actual, added up. Still to pay and Not paid yet are never in it.']);
    }
    var pdfOf = function (name) { return base.details.filter(function (d) { return d.title === name; })[0] || null; };
    var commTidy = function (list) {
      return list.filter(function (r) { return !(/^Flat \$0$/.test(String(r[1])) && !num(r[3])); }).map(function (r) { return r.map(function (v) { return typeof v === 'string' ? v.replace(/\bvips\b/gi, 'VIPs') : v; }); });
    };
    var commPdf = commTidy(pdfOf('Commissions').rows);
    var filled = function (list, noteCols) {
      return pnlFill(list, noteCols).map(function (r, i) { return i && /^(TOTAL|NET)\b/.test(String(r[0])) ? r.map(function (v) { return v === PNL_NR ? PNL_NN : v; }) : r; });
    };
    var askRows = pnlFill(sheetOf('Reimbursements')).map(function (r, i) { return i && r[4] !== 'yes' ? r.map(function (v, j) { return j >= 5 ? PNL_NN : v; }) : r; });
    var fillPdf = function (d, noteCols) { return d && d.rows ? Object.assign({}, d, { rows: filled([d.cols.map(function (c) { return c.t; })].concat(d.rows), noteCols).slice(1) }) : d; };
    var PDF_NOTE_COLS = { 'Budget vs actual': [5], Reimbursements: [] };
    var colPlain = function (col) { return function (ri, ci) { return ci === col; }; };
    var pack = {
      kind: 'tour', kicker: 'Tour report', mark: mark, title: base.title, sub: base.sub, stats: [],
      footer: { band: band, tour: base.title, rest: mark + ' · Prepared with Greenroom ' + made + ' · Not audited · Not a tax document' },
      summaryTab: { rows: sumTab, bold: [0, 4, eyeAt] },
      sections: [
        { key: 'tour', title: 'The tour', lines: [], cols: [{ t: 'What', w: 130 }, { t: 'Value', w: 386 }], rows: block },
        { key: 'money', title: 'The numbers', lines: [], cols: [{ t: 'What', w: 400 }, { t: 'Amount', w: 116, a: 'r', money: true }], rows: numbers, notes: [tiesLine] },
        { key: 'eye', title: 'Needs your eye', lines: [], cols: [{ t: 'What', w: 416 }, { t: 'Amount', w: 100, a: 'r', money: true }],
          rows: eye.length ? eye.map(function (e) { return [e.label, e.amount]; }) : [['Nothing open on this tour', PNL_NN]] }],
      notes: [],
      details: [
        Object.assign(tableOf('Tour P&L, modified cash basis', plPdf, [138, 68, 68, 68, 62, 112], [1, 2, 3, 4]), { newPage: true, notes: plMemo }),
        { title: 'How it ties', cols: [{ t: 'Step', w: 400 }, { t: 'Amount', w: 116, a: 'r', money: true }], rows: tieRows.slice(1).map(function (r) { return r.length > 1 ? r : [r[0], '']; }),
          bold: tieRows.slice(1).map(function (r, i) { return /^(Ledger|Difference|MONEY|BY ACCOUNT)/.test(String(r[0])) ? i : -1; }).filter(function (i) { return i >= 0; }) },
        tableOf('Lines by source', fromRows, [200, 60, 128, 128], [2, 3]),
        Object.assign(tableOf('Lines by account', paidRows, [190, 40, 86, 86, 57, 57], [2, 3]), { notes: [noBalances].concat(passWords ? [passWords] : []) }),
        Object.assign(tableOf('By account', acctPdf, [52, 176, 148, 70, 70], [3, 4]), { newPage: true, notes: ['Every line on the Ledger tab, not-counted lines and tax held back too. How it ties walks these totals to Ledger income and Ledger expenses.'] }),
        { title: 'Show by show', newPage: true, cols: [{ t: 'Date', w: 52 }, { t: 'City and venue', w: 94 }, { t: 'Attendance', w: 62, a: 'r' }, { t: 'Guarantee total', w: 60, a: 'r', money: true }, { t: 'Merch gross', w: 62, a: 'r', money: true },
          { t: 'Merch', w: 62, a: 'r', money: true }, { t: 'Tax withheld', w: 62, a: 'r', money: true }, { t: 'Settlement', w: 62 }], rows: pdfShows },
        Object.assign(tableOf('Merch', merchRows.filter(function (r) { return r.length > 2; }).map(function (r) { return [r[0], r[1], r[3], r[4], r[5], r[6], r[8], r[10]]; }).map(function (r, i) { return i ? r.map(function (v) { return v === '' ? PNL_NR : v; }) : r; }),
          [52, 94, 62, 62, 62, 62, 56, 62], [3, 4, 5, 6, 7]), { newPage: true, notes: merchRows.filter(function (r) { return r.length === 2; }).map(function (r) { return r[0] + ': ' + (typeof r[1] === 'number' ? moneyCents(r[1]) : r[1]); }) }),
        Object.assign({}, fillPdf(Object.assign({}, pdfOf('Commissions'), { rows: commPdf, bold: commPdf.map(function (r, i) { return /^(TOTAL|NET)\b/.test(String(r[0])) ? i : -1; }).filter(function (i) { return i >= 0; }) }), [1, 2]), { newPage: true }),
        Object.assign(tableOf('People paid', pnlFill(payRows), [88, 62, 32, 58, 62, 72, 80, 62], [3, 4]), { newPage: true }),
        Object.assign(tableOf('Income by payer', [payerRows[0].map(function (h) { return h.replace(' (form)', ''); })].concat(payerRows.slice(1)), [126, 66, 66, 66, 64, 64, 64], [1, 2, 3, 5]), { newPage: true }),
        Object.assign(tableOf('Tax', taxRows, [80, 38, 66, 62, 66, 58, 66, 80], [2, 3, 4, 5, 6]), { newPage: true })
      ].concat((function () {
        var rest = ['Reimbursements', 'Budget vs actual', 'Carried in on cards', 'Settlement notes'].map(function (n) { return fillPdf(pdfOf(n), PDF_NOTE_COLS[n]); }).filter(Boolean);
        return rest.map(function (d, i) { return i ? d : Object.assign({}, d, { newPage: true }); });
      })(), budPdf, [{ title: 'Notes', newPage: true, cols: [{ t: 'Column or word', w: 130 }, { t: 'What it means', w: 386 }], rows: noteRows.slice(1) }]),
      sheets: [
        { name: 'P&L', rows: pl }, { name: 'How it ties', rows: tieTab, bold: tieBold, plain: function (ri, ci) { return ri > tieRows.length && ci === 1; } }, { name: 'By account', rows: acctRows, plain: colPlain(3) }, { name: 'Ledger', rows: pnlFill(tx, [9, 10, 11, 12, 15, 16, 17]) },
        { name: 'Show by show', rows: pnlFill(sbsRows, [21]), plain: colPlain(sbsHead.indexOf('Attendance')) }, { name: 'Merch', rows: pnlFill(merchRows), plain: colPlain(3) }, { name: 'Commissions', rows: filled(commTidy(sheetOf('Commissions')), [1, 2]) },
        { name: 'People paid', rows: pnlFill(payRows) }, { name: 'Income by payer', rows: payerRows }, { name: 'Tax', rows: taxRows, plain: colPlain(1) }, { name: 'Reimbursements', rows: askRows },
        { name: 'Budget vs actual', rows: filled(sheetOf('Budget vs actual'), [5]) }
      ].concat(budTab ? [{ name: 'Budgets', rows: budFill(budTab.rows, 'tab'), bold: budTab.bold }] : [], gearRows.length > 1 ? [{ name: 'Gear and big buys', rows: gearRows }] : [], [
        { name: 'Day by day', rows: pnlFill(sheetOf('Day by day').map(function (r) { return r.map(function (v) { return v === 'MEAL (50% rule)' ? 'Meal' : v; }); }), [4]) }, { name: 'Members and Crew pay', rows: filled(sheetOf('Members and Crew pay')) }, { name: 'Card charges', rows: pnlFill(sheetOf('Card charges'), [4]) },
        { name: 'Open items', rows: openRows.length > 1 ? pnlFill(openRows, [4]) : openRows.concat([['Nothing open', PNL_NN, PNL_NN, PNL_NN, PNL_NN]]) },
        { name: 'Not counted', rows: pnlFill(ncRows, [2, 7]) }, { name: 'Account map', rows: pnlFill(mapRows, [3, 4, 5, 7]) }, { name: 'Notes', rows: noteRows }]),
      eye: eye, eyeOpen: eyeOpen, ties: ties, status: status, state: words.state
    };
    return pack;
  }
  root.GR = {
    CATEGORIES: CATEGORIES,
    TYPED_CATEGORIES: TYPED_CATEGORIES,
    COMMISSION_LINES: COMMISSION_LINES, commissionLines: commissionLines,
    INCOME_FIELDS: INCOME_FIELDS, buyoutIncome: buyoutIncome, incomeOf: incomeOf,
    BUYOUT_FROM: BUYOUT_FROM, buyoutShows: buyoutShows, tourManagerTitle: tourManagerTitle,
    buyoutTrackers: buyoutTrackers, buyoutOwedTo: buyoutOwedTo,
    buyoutDays: buyoutDays, buyoutDocGot: buyoutDocGot, buyoutBumpLine: buyoutBumpLine,
    supplyFresh: supplyFresh, supplySeen: supplySeen, supplySplash: supplySplash,
    noBuyoutsNight: noBuyoutsNight, buyoutSettingsOf: buyoutSettingsOf, buyoutRoster: buyoutRoster, buyoutSince: buyoutSince,
    buyoutSplitNew: buyoutSplitNew, buyoutSplitOf: buyoutSplitOf, buyoutOwed: buyoutOwed,
    mutedSpansOf: mutedSpansOf, mutedOn: mutedOn, muteHeld: muteHeld, muteTap: muteTap,
    yearSlice: yearSlice, bookYears: bookYears,
    OTHER_INCOME_KINDS: OTHER_INCOME_KINDS, otherKindLabel: otherKindLabel,
    OTHER_NOTE_MAX: OTHER_NOTE_MAX, otherNote: otherNote, otherEntryLabel: otherEntryLabel,
    HISTORY_TIERS: HISTORY_TIERS, LEGACY_BAR: LEGACY_BAR, historyTier: historyTier,
    BAND_ROLES: BAND_ROLES, ARTIST_CREW_ROLES: ARTIST_CREW_ROLES, CREW_ROLES: CREW_ROLES,
    creditGroupName: creditGroupName, creditTally: creditTally, creditClaim: creditClaim,
    creditSelection: creditSelection, tourTimeline: tourTimeline,
    ONE_OFF_SHOW: ONE_OFF_SHOW, isShowRow: isShowRow, showRowWords: showRowWords, tourTally: tourTally,
    CHARGE_CATEGORIES: CHARGE_CATEGORIES,
    extraCategories: extraCategories, typedCategoriesFor: typedCategoriesFor,
    chargeCategoriesFor: chargeCategoriesFor, slugCategory: slugCategory, catAZKey: catAZKey, catsAZ: catsAZ,
    extraCatNames: extraCatNames, unnamedExtraCats: unnamedExtraCats, extraCatLabel: extraCatLabel,
    CREW_TITLES: CREW_TITLES,
    DEBT_CHIPS: DEBT_CHIPS,
    DAILY_CHIPS: DAILY_CHIPS,
    DAY_BY_DAY: DAY_BY_DAY,
    ROLLOVER_HOURS: ROLLOVER_HOURS,
    num: num, optNum: optNum, money: money, moneyCents: moneyCents, round: round, cents: cents,
    pad: pad, ymd: ymd, parseDay: parseDay, tourToday: tourToday,
    addDays: addDays, daysBetween: daysBetween, tzForCity: tzForCity, zonedTime: zonedTime,
    isObj: isObj, rows: rows, byDate: byDate, showsNear: showsNear,
    emptyExpenses: emptyExpenses, emptyCommission: emptyCommission, emptyIncome: emptyIncome,
    normExpenses: normExpenses, normCommission: normCommission,
    vendorNorm: vendorNorm, vendorOf: vendorOf, vendorGroups: vendorGroups,
    showCounted: showCounted, crewPaidBy: crewPaidBy, payPlanWords: payPlanWords,
    crewSplitOf: crewSplitOf, crewShares: crewShares, crewShareOf: crewShareOf, chargeLineParts: chargeLineParts,
    showIncomeTotal: showIncomeTotal, taxWithheldOf: taxWithheldOf, guaranteeNet: guaranteeNet, merchTips: merchTips, merchTipsOwed: merchTipsOwed, merchTipsPaidCash: merchTipsPaidCash, isDerived: isDerived, DERIVED: DERIVED, crewProjection: crewProjection, isMember: isMember, crewSplit: crewSplit, chargeLine: chargeLine, crewOf: crewOf, isHelper: isHelper, whoKey: whoKey, whoParts: whoParts, whoCard: whoCard, whoFit: whoFit, whoHistory: whoHistory, whoLearn: whoLearn, whoIndex: whoIndex, whoSuggest: whoSuggest, looksLikePay: looksLikePay, newestFirst: newestFirst, spentOf: spentOf, crewPay: crewPay, payPeriods: payPeriods, payBook: payBook, payStanding: payStanding, MY_PAY_CATS: MY_PAY_CATS, MY_PAY_WAS: MY_PAY_WAS, payCategories: payCategories, payCatOf: payCatOf, payFileKey: payFileKey, payFileKept: payFileKept, payLearnable: payLearnable, payHintCat: payHintCat, payIncome: payIncome, MY_PAY_INCOME: MY_PAY_INCOME, payBalanceSeries: payBalanceSeries, tourKeyLoose: tourKeyLoose, mergeTourCandidates: mergeTourCandidates, tourKnown: tourKnown, tourDate: tourDate, hasLegendFor: hasLegendFor, paragraphsAbout: paragraphsAbout, etaText: etaText, wikiCut: wikiCut, parseCsv: parseCsv, readDay: readDay, concertRows: concertRows, concertItems: concertItems, tourDays: tourDays, tourRun: tourRun, personRun: personRun, personDays: personDays, agencyAdvance: agencyAdvance, agentWholeTour: agentWholeTour, showCancelled: showCancelled, cancelledCounts: cancelledCounts,
    commissionLine: commissionLine, commissionTotal: commissionTotal,
    commissionBase: commissionBase, commissionBaseLabel: commissionBaseLabel,
    cardDebts: cardDebts, otherDebts: otherDebts, cardSummary: cardSummary,
    guaranteeIn: guaranteeIn, merchDue: merchDue, merchTen: merchTen, merchNightlyAvg: merchNightlyAvg,
    DEPOSIT_HOW: DEPOSIT_HOW, depositHowWord: depositHowWord, paidByWords: paidByWords, depositFit: depositFit,
    depositHitOrder: depositHitOrder, depositTies: depositTies, depositLead: depositLead, depositTieLead: depositTieLead, depositFitSay: depositFitSay,
    DEPOSIT_PAYER: DEPOSIT_PAYER, depositPayerWord: depositPayerWord, depositPayerHint: depositPayerHint,
    depositPayerFit: depositPayerFit, depositHead: depositHead,
    showReviewScores: showReviewScores,
    showMoneyState: showMoneyState, showReceived: showReceived,
    GUARANTEE_REASONS: GUARANTEE_REASONS, guaranteeWhy: guaranteeWhy, guaranteeTotal: guaranteeTotal,
    guaranteeGap: guaranteeGap, guaranteeOwed: guaranteeOwed, guaranteeKept: guaranteeKept, guaranteeLost: guaranteeLost,
    CASH_MOVES: CASH_MOVES, cashSummary: cashSummary, cashByShow: cashByShow,
    cardPaidDetail: cardPaidDetail, preTourCutoff: preTourCutoff,
    tourStart: tourStart, tourEnd: tourEnd, tourLiveOnGreenroom: tourLiveOnGreenroom, daysLeftOnTour: daysLeftOnTour, cardWindow: cardWindow, cardMoved: cardMoved, cardPaidOff: cardPaidOff,
    DAY_KINDS: DAY_KINDS, keptDayKind: keptDayKind, tourDaySpan: tourDaySpan, dayKind: dayKind, dayKindPatch: dayKindPatch,
    STUDIO_MAX_DAYS: STUDIO_MAX_DAYS, STUDIO_CATS: STUDIO_CATS, STUDIO_TOUR_ONLY: STUDIO_TOUR_ONLY, isStudioDoc: isStudioDoc, studioDays: studioDays,
    studioSpan: studioSpan, studioInfo: studioInfo, studioCheck: studioCheck, studioDoc: studioDoc, studioEditPatch: studioEditPatch, studioBookName: studioBookName,
    studioSpanWords: studioSpanWords, studioTimeWords: studioTimeWords, clockMins: clockMins, studioHomeLines: studioHomeLines,
    catsUsed: catsUsed, studioCategories: studioCategories,
    PNL_BOOK_NAME_MAX: PNL_BOOK_NAME_MAX, isPnlDoc: isPnlDoc, pnlBookCheck: pnlBookCheck, pnlBookDoc: pnlBookDoc, pnlBookPatch: pnlBookPatch, pnlBookClash: pnlBookClash,
    PNL_TYPES: PNL_TYPES, PNL_DATES_MAX: PNL_DATES_MAX, PNL_LIST_MAX: PNL_LIST_MAX, PNL_CARDS_MAX: PNL_CARDS_MAX, pnlType: pnlType, isPnlBook: isPnlBook,
    pnlTypeLabel: pnlTypeLabel, pnlDatesClean: pnlDatesClean, pnlListClean: pnlListClean, pnlBookShows: pnlBookShows, pnlBookDates: pnlBookDates,
    pnlBookSpan: pnlBookSpan, pnlKindCheck: pnlKindCheck, pnlKindParts: pnlKindParts, pnlKindDoc: pnlKindDoc, pnlKindEditPatch: pnlKindEditPatch, pnlKindClash: pnlKindClash, pnlKindEdited: pnlKindEdited, pnlLogAdds: pnlLogAdds, pnlPartsDays: pnlPartsDays, pnlEnds: pnlEnds,
    PNL_GROUP_MAX: PNL_GROUP_MAX, pnlGroupName: pnlGroupName, pnlGroupKey: pnlGroupKey, pnlGroup: pnlGroup, pnlOnTours: pnlOnTours, pnlGroupsOf: pnlGroupsOf,
    FINISH_PNL_FREE: FINISH_PNL_FREE, pnlPlaceFree: pnlPlaceFree, pnlPlacePatch: pnlPlacePatch, pnlPlaceLanded: pnlPlaceLanded,
    PNL_FOR_MAX: PNL_FOR_MAX, pnlForSame: pnlForSame, pnlForName: pnlForName, pnlFor: pnlFor, pnlTabOf: pnlTabOf, pnlForTabs: pnlForTabs,
    pnlTabsShow: pnlTabsShow, pnlForCheck: pnlForCheck, pnlForLanded: pnlForLanded,
    pnlKindWhen: pnlKindWhen, pnlFromFlyer: pnlFromFlyer, pnlCards: pnlCards, pnlCardDays: pnlCardDays, pnlLogFor: pnlLogFor, pnlLogDays: pnlLogDays, pnlDaysOverlap: pnlDaysOverlap, pnlPlaceClean: pnlPlaceClean, pnlShowPlace: pnlShowPlace,
    pnlOldTyped: pnlOldTyped, pnlTypedOf: pnlTypedOf, bookIncomeLabel: bookIncomeLabel, payRunOf: payRunOf,
    pnlBookYear: pnlBookYear, pnlBookWhen: pnlBookWhen, pnlBookSummary: pnlBookSummary,
    PNL_STUDIO_CATS: PNL_STUDIO_CATS, PNL_CAT_NAME_MAX: PNL_CAT_NAME_MAX, pnlBuiltInLabel: pnlBuiltInLabel, pnlCatKeyOk: pnlCatKeyOk, pnlCatSet: pnlCatSet,
    pnlPeopleCats: pnlPeopleCats, pnlListOf: pnlListOf, personLine: personLine, isPeopleCat: isPeopleCat, pnlCatsUsed: pnlCatsUsed, pnlCatsOf: pnlCatsOf,
    pnlLineShown: pnlLineShown, pnlCatsNow: pnlCatsNow, pnlCatPlain: pnlCatPlain, pnlCatsBack: pnlCatsBack, pnlCatBase: pnlCatBase, pnlCatHolds: pnlCatHolds,
    pnlCatDelete: pnlCatDelete, pnlCatAdd: pnlCatAdd, pnlMerge: pnlMerge, bookCatLabels: bookCatLabels,
    PNL_ADVANCE_FROM_MAX: PNL_ADVANCE_FROM_MAX, pnlAdvance: pnlAdvance, pnlAdvanceWords: pnlAdvanceWords,
    PNL_BUD_KEY: PNL_BUD_KEY, PNL_BUD_NAME_MAX: PNL_BUD_NAME_MAX, PNL_BUD_SAID: PNL_BUD_SAID, pnlBudList: pnlBudList, pnlBudRefLive: pnlBudRefLive,
    pnlBudTags: pnlBudTags, pnlBudLines: pnlBudLines, pnlSpentTotal: pnlSpentTotal, pnlBuds: pnlBuds, pnlBudOne: pnlBudOne, pnlBudRowWords: pnlBudRowWords,
    pnlBudWords: pnlBudWords, pnlBudNameWhy: pnlBudNameWhy, pnlBudAmount: pnlBudAmount, pnlBudNew: pnlBudNew, pnlBudNewTag: pnlBudNewTag,
    pnlBudSummary: pnlBudSummary, pnlBudHow: pnlBudHow, pnlBudPersonWords: pnlBudPersonWords, pnlBudLeftSaid: pnlBudLeftSaid,
    pnlBudChange: pnlBudChange, pnlBudTag: pnlBudTag, pnlBudDelete: pnlBudDelete, pnlBudEntry: pnlBudEntry,
    pnlBudTagOf: pnlBudTagOf, pnlBudTagKept: pnlBudTagKept, pnlBudChips: pnlBudChips, pnlBudLeft: pnlBudLeft, pnlBudSay: pnlBudSay,
    pnlCatRename: pnlCatRename, pnlCatDeleteAll: pnlCatDeleteAll, pnlNoMerchLog: pnlNoMerchLog,
    CAT_KEEP: CAT_KEEP, catDeleteSteps: catDeleteSteps, catsOffOf: catsOffOf, catsHeld: catsHeld, catsOffKept: catsOffKept,
    catSlides: catSlides, catDeleteOk: catDeleteOk, catRowActs: catRowActs, catDeleteAll: catDeleteAll, catBackByName: catBackByName, pnlRowDeleteOk: pnlRowDeleteOk,
    catsOffBack: catsOffBack,
    PNL_OWED_WHAT_MAX: PNL_OWED_WHAT_MAX, pnlOwedOk: pnlOwedOk, pnlOwedRows: pnlOwedRows, pnlOwedOn: pnlOwedOn, pnlOwedOne: pnlOwedOne,
    pnlOwedNew: pnlOwedNew, pnlOwedPaid: pnlOwedPaid, pnlOwedDelete: pnlOwedDelete, pnlOwedEdit: pnlOwedEdit, pnlOwedFromEntry: pnlOwedFromEntry,
    PNL_UPLOAD_MAX: PNL_UPLOAD_MAX, pnlUploadCat: pnlUploadCat, pnlUploadList: pnlUploadList, pnlUploadModel: pnlUploadModel, pnlUploadPatch: pnlUploadPatch,
    pnlUploadAfter: pnlUploadAfter, pnlUploadDay: pnlUploadDay, pnlUploadPay: pnlUploadPay, crewTwoLines: crewTwoLines, pnlOneCrew: pnlOneCrew,
    PNL_INV_NOT: PNL_INV_NOT, PNL_INV_MATCH_MAX: PNL_INV_MATCH_MAX, PNL_INV_WAIT_DAYS: PNL_INV_WAIT_DAYS, PNL_INV_FILLER: PNL_INV_FILLER,
    pnlInvoiceModel: pnlInvoiceModel, pnlInvoiceWhat: pnlInvoiceWhat, pnlInvoiceMatches: pnlInvoiceMatches, pnlInvoiceWaiting: pnlInvoiceWaiting,
    pnlInvWords: pnlInvWords, pnlInvNameHit: pnlInvNameHit, pnlInvCat: pnlInvCat,
    pnlInvAmount: pnlInvAmount, pnlInvPerson: pnlInvPerson, pnlCurrencyWarn: pnlCurrencyWarn, pnlInvoicePart: pnlInvoicePart,
    pnlInvoiceLogAmount: pnlInvoiceLogAmount, pnlInvAmounts: pnlInvAmounts, PNL_INV_NEVER: PNL_INV_NEVER,
    SHOW_DAYS_REACH: SHOW_DAYS_REACH, isShowDoc: isShowDoc, showDocName: showDocName, showDocDays: showDocDays, showDoc: showDoc, showDocLogged: showDocLogged, showDaysPatch: showDaysPatch,
    monthGrid: monthGrid, monthStep: monthStep, dayMarks: dayMarks,
    monthShape: monthShape, monthStack: monthStack, monthAt: monthAt, monthsInView: monthsInView, monthBoxFit: monthBoxFit, monthDayTop: monthDayTop, monthTitle: monthTitle, monthShort: monthShort,
    calc: calc, stateOf: stateOf, caption: caption,
    reimbursementsOf: null,
    balanceSeries: balanceSeries, latestChange: latestChange,
    yearByMonth: yearByMonth, monthSeries: monthSeries,
    normalizeSettlement: normalizeSettlement, pickBandNumber: pickBandNumber,
    DS_AMENITIES: DS_AMENITIES, daySheetSections: daySheetSections, daySheetLines: daySheetLines, daySheetText: daySheetText,
    splitTime: splitTime, joinTime: joinTime, cleanTime: cleanTime, timeSpan: timeSpan, dsExtras: dsExtras, dsExtrasDistinct: dsExtrasDistinct, dsMoreLines: dsMoreLines,
    DS_FIXED: DS_FIXED, DS_SECTIONS: DS_SECTIONS, DS_TPL_NAME_MAX: DS_TPL_NAME_MAX, DS_TPL_MAX: DS_TPL_MAX, dsSecHolds: dsSecHolds,
    dsTplKeyOk: dsTplKeyOk, dsTplClean: dsTplClean, dsTemplates: dsTemplates, dsTplPut: dsTplPut, dsSheetTpl: dsSheetTpl,
    dsSecsShown: dsSecsShown, dsAnnounced: dsAnnounced,
    nightMins: nightMins, nightNow: nightNow, busCallLeft: busCallLeft,
    DAY_BAR_GRACE: DAY_BAR_GRACE, dayClock: dayClock, dayChangeOver: dayChangeOver, dayTimeline: dayTimeline, dayAt: dayAt, dayHold: dayHold, DAY_STEP_MOST: DAY_STEP_MOST, dayStepHold: dayStepHold, dayBarEnd: dayBarEnd, dayBarState: dayBarState,
    ALARM_STAGE_LEAD: ALARM_STAGE_LEAD, ALARM_LASTCALL_LEAD: ALARM_LASTCALL_LEAD, showAlarms: showAlarms, dayStepDone: dayStepDone,
    ALARM_BUS20_LEAD: ALARM_BUS20_LEAD,
    LAST_CALL_BEFORE: LAST_CALL_BEFORE, LAST_CALL_MAX: LAST_CALL_MAX, lastCallRule: lastCallRule, dayFirstSet: dayFirstSet,
    showLastCall: showLastCall,
    withLastCall: withLastCall, lastCallWords: lastCallWords,
    toCSV: toCSV, closeoutCSVs: closeoutCSVs, closeoutSheets: closeoutSheets,
    tourSummary: tourSummary, offSummary: offSummary, paySummary: paySummary, summaryRows: summaryRows, footTo: footTo, exFitClass: exFitClass,
    offTourSpans: offTourSpans, offDuring: offDuring, duringSections: duringSections,
    homeBillCats: homeBillCats, homeBill: homeBill, royaltyIncome: royaltyIncome,
    summaryPdf: summaryPdf, summaryXlsx: summaryXlsx, xlsxBytes: xlsxBytes, zipBytes: zipBytes, crc32: crc32, bytesBase64: bytesBase64,
    pdfEnc: pdfEnc, pdfWidth: pdfWidth, pdfWrap: pdfWrap, sumSpan: sumSpan, paidSoFar: paidSoFar, otherIncomeLabel: otherIncomeLabel,
    offDayLines: offDayLines, offDayText: offDayText, offDayFromPhoto: offDayFromPhoto,
    GUEST_PASSES: GUEST_PASSES, guestSummary: guestSummary, guestListText: guestListText,
    parseGuestList: parseGuestList,
    normalizeTourImport: normalizeTourImport, mergeDaySheet: mergeDaySheet,
    vipOld: vipOld, vipList: vipList, vipSort: vipSort, vipMirror: vipMirror, vipAt: vipAt, vipClockTime: vipClockTime,
    vipBands: vipBands, vipFind: vipFind, vipRead: vipRead, vipLines: vipLines, vipView: vipView, vipPack: vipPack,
    vipAlertRow: vipAlertRow, vipAlertName: vipAlertName, vipAlert: vipAlert, vipBandKey: vipBandKey, vipNoBand: vipNoBand,
    budgetFrom: budgetFrom, hasBudget: hasBudget, crewKey: crewKey, roadCityKey: roadCityKey,
    geoMeters: geoMeters, usesMiles: usesMiles, distanceText: distanceText, walkMinutes: walkMinutes, walkText: walkText,
    openingHours: openingHours, hoursNow: hoursNow, hoursNext: hoursNext, hoursWeek: hoursWeek,
    dailyUpdate: dailyUpdate,
    CONTACT_EMAIL: CONTACT_EMAIL, REPORT_REASONS: REPORT_REASONS, REPORT_THANKS: REPORT_THANKS, REPORT_KINDS: REPORT_KINDS,
    reportReasonWord: reportReasonWord, firstNameOf: firstNameOf, refusalWords: refusalWords,
    reportRemoveWord: reportRemoveWord, hideBlocked: hideBlocked, maskBlocked: maskBlocked, reportLines: reportLines,
    reportHasPhoto: reportHasPhoto, reportCanRename: reportCanRename,
    CPA_PAY_HOW: CPA_PAY_HOW, CPA_TAX_TYPES: CPA_TAX_TYPES, CPA_1099_FORMS: CPA_1099_FORMS, CPA_STATE_NAMES: CPA_STATE_NAMES,
    CPA_NAME_MAX: CPA_NAME_MAX, CPA_PAYER_MAX: CPA_PAYER_MAX, CPA_STATE_MAX: CPA_STATE_MAX,
    cpaStateClean: cpaStateClean, cpaCityState: cpaCityState, cpaStateOf: cpaStateOf, cpaPayHowGuess: cpaPayHowGuess,
    cpaHowLabel: cpaHowLabel, cpaMarkValue: cpaMarkValue, cpaMarksOf: cpaMarksOf, cpaMarkFields: cpaMarkFields, cpaMarkWords: cpaMarkWords,
    cpaBusinessOf: cpaBusinessOf, cpaTaxTypeLabel: cpaTaxTypeLabel, cpa1099Label: cpa1099Label, cpaYearOf: cpaYearOf,
    CPA_LINES: CPA_LINES, CPA_CATEGORY_LINES: CPA_CATEGORY_LINES, CPA_WORD_LINES: CPA_WORD_LINES, CPA_NEC_MIN: CPA_NEC_MIN, CPA_TX_HEAD: CPA_TX_HEAD,
    cpaTaxLine: cpaTaxLine, cpaLineText: cpaLineText, cpaDay: cpaDay, cpaSettlement: cpaSettlement, cpaYears: cpaYears, cpaLedger: cpaLedger,
    cpaTxRows: cpaTxRows, cpaWorkbook: cpaWorkbook, cpaPdfModel: cpaPdfModel, cpaReconcileLines: cpaReconcileLines, cpaCsvCell: cpaCsvCell,
    cpaCsvText: cpaCsvText, cpaCsvBytes: cpaCsvBytes, cpaFileName: cpaFileName,
    cpaPage1: cpaPage1, cpaPdfBytes: cpaPdfBytes, cpaPdfPages: cpaPdfPages,
    cpaBuds: cpaBuds, cpaBudsOf: cpaBudsOf, cpaBudNotes: cpaBudNotes, cpaBudOwed: cpaBudOwed, CPA_BUD_WHAT: CPA_BUD_WHAT,
    cpaSpanWords: cpaSpanWords, cpaPlain: cpaPlain, cpaConfirmWords: cpaConfirmWords, cpaStateRules: cpaStateRules, CPA_PDF_STEPS: CPA_PDF_STEPS,
    parseTaskWords: parseTaskWords, homeTaskRead: homeTaskRead, homeClockDay: homeClockDay, homeNightDay: homeNightDay, splitPastedList: splitPastedList, HOME_LIST_MAX: HOME_LIST_MAX, routineOn: routineOn, taskOn: taskOn, taskDone: taskDone,
    taskLate: taskLate, taskNext: taskNext, taskBucket: taskBucket, homeTimeKey: homeTimeKey, homeGroups: homeGroups, homeDay: homeDay, homeRowOver: homeRowOver, homeTimeline: homeTimeline, homeCalEvents: homeCalEvents, homeEventAt: homeEventAt, homeEventDay: homeEventDay, HOME_BAR_NAMES_DEFAULT: HOME_BAR_NAMES_DEFAULT, homeBarText: homeBarText, homeBarLine: homeBarLine, homeBarSteps: homeBarSteps,
    homePlan: homePlan, homeDayPlan: homeDayPlan, homeUpAt: homeUpAt, homeUpCap: homeUpCap, homeAwakeUp: homeAwakeUp, HOME_ORDER: HOME_ORDER, HOME_AWAKE_WORD: HOME_AWAKE_WORD,
    HOME_AWAKE_SUB: HOME_AWAKE_SUB, HOME_MORNING_WORD: HOME_MORNING_WORD, HOME_AWAKE_WAIT: HOME_AWAKE_WAIT, HOME_FIT_MINS: HOME_FIT_MINS, HOME_FIT_MAX: HOME_FIT_MAX,
    HOME_FIT_AFTER: HOME_FIT_AFTER, HOME_WAKE_FIRST: HOME_WAKE_FIRST, HOME_WAKE_LAST: HOME_WAKE_LAST,
    modeSplash: modeSplash, homeCountdown: homeCountdown, homeMonth: homeMonth, homeMonthShift: homeMonthShift, homeMins: homeMins, homeTime: homeTime, homeClock: homeClock,
    homeSpan: homeSpan, whose: whose, homeMinsWords: homeMinsWords, homeDateWords: homeDateWords, homeWhen: homeWhen, homeRepeatWords: homeRepeatWords,
    homeDaysWords: homeDaysWords, homeDow: homeDow, HOME_DOW: HOME_DOW, HOME_KEYS: HOME_KEYS, HOME_MONTHS: HOME_MONTHS,
    TEAM_LEVELS: TEAM_LEVELS, TEAM_TITLES: TEAM_TITLES, teamLevelName: teamLevelName, teamTitleLevel: teamTitleLevel, teamLevelWords: teamLevelWords,
    teamRowWords: teamRowWords, teamPlanLines: teamPlanLines, teamAskWords: teamAskWords, teamJoinWords: teamJoinWords,
    teamWhyWords: teamWhyWords, listMine: listMine, listPatch: listPatch, listReportee: listReportee, listWords: listWords,
    TODO_CAT_MAX: TODO_CAT_MAX, todoCatClean: todoCatClean, todoCatBuiltin: todoCatBuiltin, todoCatPick: todoCatPick, todoCatList: todoCatList,
    todoCatHas: todoCatHas, NUDGE_HOURS: NUDGE_HOURS, nudgeLeft: nudgeLeft, nudgeAgainWords: nudgeAgainWords, nudgeWords: nudgeWords,
    PNL: PNL, PNL_INCOME: PNL_INCOME, PNL_INCOME_TOP: PNL_INCOME_TOP, PNL_OUT: PNL_OUT, PNL_EXTRA: PNL_EXTRA, PNL_MORE: PNL_MORE, PNL_SLOTS: PNL_SLOTS, PNL_VEHICLES: PNL_VEHICLES, median: median, pnlClean: pnlClean, pnlWord: pnlWord, pnlSameRun: pnlSameRun, pnlFromRead: pnlFromRead, pnlTotals: pnlTotals, pnlTags: pnlTags, pnlFacts: pnlFacts,
    pnlPool: pnlPool, tourCompare: tourCompare, pnlPlain: pnlPlain, pnlWords: pnlWords, pnlBlocks: pnlBlocks, pnlFlagLines: pnlFlagLines, pnlMatchRow: pnlMatchRow, pnlAttendance: pnlAttendance, xlsxRows: xlsxRows, tourPack: tourPack,
    pnlBox: pnlBox, pnlNightSum: pnlNightSum, pnlNightCheck: pnlNightCheck, pnlNightMatch: pnlNightMatch, rateHint: rateHint, cityNights: cityNights, cityRows: cityRows, placeCountry: placeCountry, placeRegion: placeRegion,
    finishWords: finishWords, tourFinished: tourFinished, atvenuOff: atvenuOff, finishFree: finishFree, FINISH_FREE: FINISH_FREE, finishOpen: finishOpen, FINISH_REFUSAL: FINISH_REFUSAL, teamLevelHeld: teamLevelHeld, reportStem: reportStem, CPA_ACCOUNT_MAP: CPA_ACCOUNT_MAP, cpaAccountOf: cpaAccountOf, cpaAccountsOf: cpaAccountsOf, cpaPayersOf: cpaPayersOf, cpaNeedsReceipt: cpaNeedsReceipt
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
