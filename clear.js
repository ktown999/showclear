/* ShowClear — the permission record, the credit wording, the register's date maths
   and the client page. Loaded by index.html, app.html and share.html.
   No dependencies, no network calls. */
(function () {
  "use strict";

  var MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return MAP[c]; }); }
  function uid() { return Math.random().toString(36).slice(2, 9); }
  function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
  function clamp(n, lo, hi) { n = num(n, lo); return Math.max(lo, Math.min(hi, n)); }

  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(String(iso).slice(0, 10) + 'T00:00:00Z');
    if (isNaN(d)) return '';
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
  }
  function fmtDateTime(iso) {
    if (!iso) return '';
    var d = new Date(iso); if (isNaN(d)) return '';
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ', ' +
      d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }
  function toDay(iso) {
    if (!iso) return null;
    var d = new Date(String(iso).slice(0, 10) + 'T00:00:00Z');
    return isNaN(d) ? null : Math.floor(d.getTime() / 864e5);
  }
  function addDays(iso, n) {
    var t = toDay(iso); if (t == null) return '';
    return new Date((t + n) * 864e5).toISOString().slice(0, 10);
  }
  function daysBetween(a, b) { var x = toDay(a), y = toDay(b); return (x == null || y == null) ? null : y - x; }
  /* The register counts in the reader's own calendar, not in UTC: a studio in Seoul
     should not see yesterday's date until nine in the morning. */
  function today(now) {
    if (now) return String(now).slice(0, 10);
    var d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  /* ---------------- what may be shown ----------------
     Ten things a studio actually puts in front of a client. Everything is printed on
     the client page, ticked or blank, because a blank line is an answer too. */
  var ASSETS = [
    { k: 'name', name: 'The client name, in text', short: 'Your name, written out' },
    { k: 'logo', name: 'The client logo', short: 'Your logo', logo: true },
    { k: 'shots', name: 'Screenshots and interface', short: 'Screenshots of what we built' },
    { k: 'photo', name: 'Photography and imagery we made', short: 'The photography we made for it' },
    { k: 'case', name: 'A written case study', short: 'A written case study' },
    { k: 'metrics', name: 'Results and numbers', short: 'The numbers it moved', numbers: true },
    { k: 'quote', name: 'A quote from your team', short: 'A quote from someone on your team', quote: true },
    { k: 'video', name: 'Video and motion', short: 'The video we made' },
    { k: 'people', name: 'Names and titles of your people', short: 'Names and job titles of your team' },
    { k: 'other', name: 'Something else, described below', short: 'Something else we describe below' }
  ];

  /* Where the work may appear. Eight places, because a client who says yes to a
     portfolio page has not said yes to a paid ad. */
  var CHANNELS = [
    { k: 'web', name: 'Our website and portfolio', short: 'Website and portfolio' },
    { k: 'social', name: 'LinkedIn and social posts', short: 'LinkedIn and social' },
    { k: 'pdf', name: 'A case study PDF sent to prospects', short: 'Case study PDF' },
    { k: 'deck', name: 'Pitch decks and proposals', short: 'Pitch decks' },
    { k: 'ads', name: 'Paid ads and retargeting', short: 'Paid ads' },
    { k: 'awards', name: 'Award submissions', short: 'Awards' },
    { k: 'talk', name: 'Talks, teaching and podcasts', short: 'Talks and teaching' },
    { k: 'print', name: 'Print, a book or a portfolio mailer', short: 'Print' }
  ];

  /* ---------------- the four credit levels ----------------
     From fullest to smallest. Each writes the line that goes under the image, the
     line in the case study, the line in a deck and the answer when a prospect asks
     who it was — one position, said the same way in four places. */
  var CREDITS = [
    {
      k: 'quote', name: 'Name, logo and a quote',
      short: 'Their logo, their name, and words from their team.',
      allowsLogo: true,
      tradeoff: 'The version that wins the next client. Ask for it in the same email as the delivery, not three months later.',
      credit: function (r) {
        var who = r.contact ? r.contact : 'their team';
        return (r.client || 'The client') + ' · logo and name, with a quote from ' + who + '.';
      },
      caseLine: function (r) {
        var tag = r.contact ? r.contact + (r.role ? ', ' + r.role : '') : 'their team';
        return 'Client: ' + (r.client || '—') + '. Quote from ' + tag + ', approved on ' + (fmtDate(r.granted) || 'the date on this record') + '.';
      },
      deckLine: function (r) { return 'We built this for ' + (r.client || 'a client') + ', and they are happy to be named.'; },
      answer: function (r) {
        return '"' + (r.client || 'That one') + '. Their logo is on it and the quote is theirs — they approved both on the page you are looking at."';
      }
    },
    {
      k: 'logoname', name: 'Name and logo',
      short: 'They are named and their logo sits with the work. No quote, no numbers.',
      allowsLogo: true,
      tradeoff: 'What a brand team approves when a quote needs legal sign-off. Take it, and ask for the quote next year.',
      credit: function (r) { return (r.client || 'The client') + ' · logo and name.'; },
      caseLine: function (r) { return 'Client: ' + (r.client || '—') + '. Named, with their logo. No quote and no figures.'; },
      deckLine: function (r) { return 'Built for ' + (r.client || 'a client') + '.'; },
      answer: function (r) {
        return '"' + (r.client || 'That one') + '. They let us use the name and the logo; the numbers stay theirs."';
      }
    },
    {
      k: 'sector', name: 'Sector only',
      short: 'What they are, not who they are. No name, no logo.',
      allowsLogo: false,
      tradeoff: 'Converts worse than a name and far better than nothing. This is the level for work legal will not let you name.',
      credit: function (r) { return sentence(r.descriptor || 'A client in the same industry'); },
      caseLine: function (r) {
        return 'Client: ' + sentence(r.descriptor || 'a client in the same industry') + ' Name and logo withheld at their request.';
      },
      deckLine: function (r) {
        return 'A ' + lower(sentence(r.descriptor || 'a client in the same industry')) + ' — the numbers are real and they have seen this page.';
      },
      answer: function (r) {
        return '"Can\'t name that one — ' + lower(sentence(r.descriptor || 'a client in the same industry')) +
          '. What I can tell you is what we did and what moved."';
      }
    },
    {
      k: 'anon', name: 'Anonymous',
      short: 'No name, no logo, not even the industry.',
      allowsLogo: false,
      tradeoff: 'The weakest credit there is, and still proof the work is yours to show. Use it when the number of clients in the sector would give them away.',
      credit: function () { return 'A client who asked not to be named.'; },
      caseLine: function () { return 'Client: unnamed at their request. The scope and the result below are theirs.'; },
      deckLine: function () { return 'A client who asked not to be named.'; },
      answer: function () { return '"They asked me not to say. What is on that page is what I can give you."'; }
    }
  ];

  function sentence(s) {
    s = String(s || '').trim();
    if (!s) return '';
    s = s.charAt(0).toUpperCase() + s.slice(1);
    return /[.!?]$/.test(s) ? s : s + '.';
  }
  function lower(s) { s = String(s || ''); return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; }

  function credit(k) {
    for (var i = 0; i < CREDITS.length; i++) if (CREDITS[i].k === k) return CREDITS[i];
    return CREDITS[1];
  }
  function assetKeys() { return ASSETS.map(function (a) { return a.k; }); }
  function channelKeys() { return CHANNELS.map(function (c) { return c.k; }); }
  function tickedAssets(r) { var a = (r && r.assets) || {}; return ASSETS.filter(function (x) { return !!a[x.k]; }); }
  function tickedChannels(r) { var c = (r && r.channels) || {}; return CHANNELS.filter(function (x) { return !!c[x.k]; }); }

  /* ---------------- term and status ----------------
     The register's whole job is this function. Everything else is a form. */
  function endDate(r) {
    if (!r || !r.term) return '';
    var t = r.term;
    if (t.kind === 'date') return t.until || '';
    if (t.kind === 'years') {
      var y = Math.round(clamp(t.years, 1, 10));
      var base = String(r.granted || today()).slice(0, 10);
      var d = new Date(base + 'T00:00:00Z');
      d.setUTCFullYear(d.getUTCFullYear() + y);
      return d.toISOString().slice(0, 10);
    }
    return '';
  }
  if (!Date.prototype.toISOString) { /* nothing: every browser this runs in has it */ }

  function status(r, now) {
    var t = today(now);
    if (!r) return { k: 'draft', label: 'No record', next: '', days: null, tone: 'draft' };
    if (r.withdrawnAt) {
      var dd = num(r.takedown, 10);
      var dl = addDays(r.withdrawnAt, dd);
      var left = daysBetween(t, dl);
      if (left < 0) {
        return { k: 'late', label: 'Takedown late', tone: 'bad', days: left, deadline: dl,
          next: 'Was due ' + fmtDate(dl) + ' — ' + (-left) + ' day' + (left === -1 ? '' : 's') + ' late' };
      }
      return { k: 'withdrawn', label: 'Withdrawn', tone: 'off', days: left, deadline: dl,
        next: left === 0 ? 'Off by today' : 'Off by ' + fmtDate(dl) };
    }
    if (!r.granted) {
      return { k: 'draft', label: 'Not confirmed', tone: 'draft', days: null, next: 'Send the link, then record their yes' };
    }
    var e = endDate(r);
    var left2 = e ? daysBetween(t, e) : null;
    var last = r.reconfirmed || r.granted;
    if (left2 != null && left2 < 0) {
      return { k: 'ended', label: 'Ended', tone: 'bad', days: left2, ends: e,
        next: 'Ended ' + fmtDate(e) + ' — stop showing it or ask again' };
    }
    if (r.reconfirm !== false) {
      var since = daysBetween(last, t);
      if (since != null && since > 335) {
        return { k: 'reconfirm', label: 'Ask again', tone: 'warn', days: since, ends: e, last: last,
          next: 'Last confirmed ' + fmtDate(last) };
      }
    }
    if (left2 != null && left2 <= 45) {
      return { k: 'expiring', label: 'Ending', tone: 'warn', days: left2, ends: e,
        next: 'Ends in ' + left2 + ' day' + (left2 === 1 ? '' : 's') };
    }
    var check = addDays(last, 335);
    var nextOn = (e && e < check) ? e : check;
    return { k: 'active', label: 'Active', tone: 'ok', days: left2, ends: e, last: last,
      next: r.reconfirm === false
        ? (e ? 'The term decides' : 'Nothing due')
        : 'Nothing until ' + fmtDate(nextOn) };
  }

  function needsAttention(r, now) {
    var k = status(r, now).k;
    return k === 'expiring' || k === 'ended' || k === 'reconfirm' || k === 'late';
  }

  function scopeLine(r) {
    var a = tickedAssets(r).length, c = tickedChannels(r).length, C = credit(r && r.credit);
    var e = endDate(r);
    var parts = [a + ' of ' + ASSETS.length + ' things', c + ' of ' + CHANNELS.length + ' places', C.name.toLowerCase()];
    parts.push(e ? 'until ' + fmtDate(e) : 'no end date');
    return parts.join(' · ');
  }

  function summary(r) {
    var st = status(r);
    return {
      assets: tickedAssets(r).length, channels: tickedChannels(r).length,
      credit: credit(r && r.credit).name, end: endDate(r), status: st
    };
  }

  /* ---------------- what the client is asked to confirm ----------------
     Five sentences, printed ticked or blank on the client page. The takedown one
     carries the number from the record, so it cannot drift from the promise. */
  function statements(r) {
    var d = num(r && r.takedown, 10);
    var rew = r && r.review;
    var reviewShort = (rew && rew.on)
      ? ('We send you the page first, and hold ' + clamp(rew.days, 1, 30) + ' days for your answer.')
      : 'We send you this page before anything goes live, and we do not publish until you answer.';
    return [
      { k: 's1', short: 'The list above is the whole of what we would show.',
        long: 'Nothing outside it. No extra screenshots, no client list, no quiet line in a proposal.' },
      { k: 's2', short: 'Your name and logo appear only in the places ticked above.',
        long: 'Not in a paid ad, a pitch deck, an award entry or a talk unless that box is ticked on this page.' },
      { k: 's3', short: 'Pulled within ' + d + ' days of you asking.',
        long: 'One message is enough. No reason needed, and no argument about the contract afterwards.' },
      { k: 's4', short: 'The numbers are the ones you have seen.',
        long: 'If a figure changes, we ask before we print the new one. We do not round it up in our favour.' },
      { k: 's5', short: 'Your own contract wins where it is stricter.',
        long: 'An NDA or an MSA that limits this page limits it. This page cannot widen a permission your contract took away.' },
      { k: 's6', short: reviewShort,
        long: (rew && rew.on && rew.silence === 'publish')
          ? 'If nothing comes back inside the review window, we publish what is on this page and say when we did.'
          : 'If nothing comes back, we wait. Publishing without an answer is not an answer.' }
    ];
  }

  /* What the app says before a record goes out. Blunt on purpose. */
  function warnings(r, now) {
    var out = [];
    if (!r) return out;
    var a = tickedAssets(r), c = tickedChannels(r), C = credit(r.credit), st = status(r, now);
    if (!String(r.client || '').trim()) out.push('No client name. A permission record the client cannot recognise is not a permission record.');
    if (!String(r.project || '').trim()) out.push('No project name.');
    if (!String(r.deliverable || '').trim()) out.push('No line saying what you delivered. The client page opens with an empty shelf otherwise.');
    if (!a.length) out.push('Nothing is ticked under what you may show. A permission to show nothing is a strange thing to send.');
    if (!c.length) out.push('No place is ticked. Say at least one — a portfolio page is enough to start.');
    if (!C.allowsLogo && r.assets && r.assets.logo) out.push('The logo is ticked, but the credit level carries no logo. Untick one of them.');
    if (C.k === 'anon' && r.assets && r.assets.name) out.push('The client name is ticked, but the credit is anonymous. Untick one of them.');
    if (C.k === 'quote' && !(r.assets && r.assets.quote)) out.push('The credit promises a quote and no quote is ticked.');
    if (C.k === 'sector' && !String(r.descriptor || '').trim()) out.push('Sector-only credit has no descriptor. Write the line you will print, such as “a specialty coffee roaster in Malmö”.');
    if (r.term && r.term.kind === 'date' && !r.term.until) out.push('The term ends on a date that has not been set.');
    var e = endDate(r);
    if (r.term && r.term.kind === 'date' && r.term.until && r.granted && daysBetween(r.granted, r.term.until) < 0)
      out.push('The end date falls before the day the permission started.');
    if (r.term && r.term.kind === 'years' && !(num(r.term.years, 0) > 0)) out.push('A term in years needs a number of years.');
    if (!r.granted) out.push('No date recorded for their yes. Until you record it, the register calls this a draft.');
    if (r.granted && !String(r.contact || '').trim()) out.push('No named person. A permission from “the client” is hard to lean on in two years.');
    if (r.review && r.review.on && !(num(r.review.days, 0) > 0)) out.push('Pre-publish review is on, but the review window is not set.');
    if (num(r.takedown, 10) > 30) out.push('A takedown window longer than 30 days is more than most clients will accept, and it weakens the promise on the page.');
    if (st.k === 'ended') out.push('The term ended on ' + fmtDate(e) + '. Take it down, or ask again and record the new yes.');
    if (st.k === 'late') out.push('A withdrawal is past its takedown date. Take the work down and write it in the log.');
    return out;
  }

  function warningList(r, now) { return warnings(r, now); }

  /* ---------------- share-link codec ----------------
     The record travels inside the link fragment: no server, no account.
     'z' + base64url(deflate-raw(JSON)) when CompressionStream exists,
     'p' + base64url(JSON) otherwise. */
  function b64urlEncode(bytes) {
    var s = '', CH = 0x8000;
    for (var i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(str) {
    var s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function encode(obj) {
    var bytes = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream === 'function') {
      return new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw')))
        .arrayBuffer()
        .then(function (buf) { return 'z' + b64urlEncode(new Uint8Array(buf)); })
        .catch(function () { return 'p' + b64urlEncode(bytes); });
    }
    return Promise.resolve('p' + b64urlEncode(bytes));
  }
  function decode(payload) {
    payload = String(payload || '');
    if (payload.length < 3) return Promise.reject(new Error('empty payload'));
    var tag = payload[0], bytes = b64urlDecode(payload.slice(1));
    if (tag === 'z') {
      if (typeof DecompressionStream !== 'function') return Promise.reject(new Error('no DecompressionStream'));
      return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')))
        .arrayBuffer()
        .then(function (buf) { return JSON.parse(new TextDecoder().decode(buf)); });
    }
    if (tag !== 'p') return Promise.reject(new Error('unknown payload'));
    return Promise.resolve(JSON.parse(new TextDecoder().decode(bytes)));
  }

  /* ---------------- the client page ---------------- */
  function tick(on, cls) { return '<span class="r-tick ' + (cls || '') + '" aria-hidden="true">' + (on ? '✓' : '') + '</span>'; }

  function renderRecord(r) {
    r = r || {};
    var C = credit(r.credit), st = status(r);
    var a = r.assets || {}, c = r.channels || {};
    var end = endDate(r), td = num(r.takedown, 10), rew = r.review || {};
    var h = '';

    h += '<header class="r-head">';
    h += '<div class="r-eyebrow">Permission to show this work</div>';
    h += '<h1 class="r-title">' + esc(r.project || 'Untitled project') + '</h1>';
    var meta = [];
    if (r.client) meta.push(esc(r.client));
    if (r.deliverable) meta.push(esc(r.deliverable));
    if (r.by) meta.push('prepared by ' + esc(r.by));
    if (meta.length) h += '<div class="r-meta">' + meta.join('<span class="dot">·</span>') + '</div>';
    h += '<div class="r-snap">' + (r.at ? 'Snapshot of this record: ' + esc(fmtDateTime(r.at)) + '. This link keeps showing that version.' :
      'This record was made with ShowClear.') + '</div>';
    h += '</header>';

    h += '<section class="r-hero">';
    h += '<div class="r-herotop"><div class="r-what">What we are asking for</div>' +
      '<div class="r-stat"><b>' + tickedAssets(r).length + '</b><span>of ' + ASSETS.length + ' things</span></div>' +
      '<div class="r-stat"><b>' + tickedChannels(r).length + '</b><span>of ' + CHANNELS.length + ' places</span></div>' +
      '<div class="r-stat wide"><b>' + esc(C.name) + '</b><span>how you are credited</span></div></div>';
    h += '<p class="r-scope">' + esc(scopeLine(r)) + '</p>';
    h += '<p class="r-fine">' + (r.granted
      ? 'Recorded as agreed on ' + esc(fmtDate(r.granted)) + (r.reconfirmed ? ', asked again on ' + esc(fmtDate(r.reconfirmed)) : '') + '.'
      : 'Not confirmed yet. This page is what we would like to agree.') + '</p>';
    h += '</section>';

    h += '<section class="r-sec"><h2>What we would show</h2><div class="r-cols">';
    h += '<ul class="r-list">' + ASSETS.map(function (x) {
      var on = !!a[x.k];
      return '<li class="' + (on ? 'on' : 'off') + '">' + tick(on) + '<span>' + esc(on ? x.name : x.short) + '</span></li>';
    }).join('') + '</ul>';
    if (a.other && String(r.other || '').trim()) {
      h += '<p class="r-note-line"><b>Described as:</b> ' + esc(r.other) + '</p>';
    }
    h += '</div></section>';

    h += '<section class="r-sec"><h2>Where it would appear</h2><div class="r-cols">';
    h += '<ul class="r-list two">' + CHANNELS.map(function (x) {
      var on = !!c[x.k];
      return '<li class="' + (on ? 'on' : 'off') + '">' + tick(on) + '<span>' + esc(x.name) + '</span></li>';
    }).join('') + '</ul></div></section>';

    h += '<section class="r-sec"><h2>How you are credited</h2>';
    h += '<div class="r-credit"><div class="r-clab">The line that goes under the image</div><div class="r-ctext">' + esc(C.credit(r)) + '</div></div>';
    h += '<div class="r-two">';
    h += '<div class="r-cell"><div class="r-lab">In a case study</div><div class="r-val">' + esc(C.caseLine(r)) + '</div></div>';
    h += '<div class="r-cell"><div class="r-lab">In a pitch or a proposal</div><div class="r-val">' + esc(C.deckLine(r)) + '</div></div>';
    h += '</div>';
    h += '<p class="r-fine">' + esc(C.k === 'anon' || C.k === 'sector'
      ? 'No name and no logo at this level. If you would rather be named, say so in your reply and we will write a new record.'
      : 'The credit is the one on this page. We do not add a logo, a slogan or a job title you have not approved here.') + '</p>';
    h += '</section>';

    h += '<section class="r-sec"><h2>How long, and how it ends</h2><div class="r-time">';
    h += '<div class="r-cell"><div class="r-lab">From</div><div class="r-val">' + esc(fmtDate(r.granted) || 'the day you agree') + '</div></div>';
    h += '<div class="r-cell"><div class="r-lab">Until</div><div class="r-val">' + esc(end ? fmtDate(end) : 'no end date') + '</div></div>';
    h += '<div class="r-cell"><div class="r-lab">Asked again</div><div class="r-val">' + (r.reconfirm === false ? 'we do not ask again' : 'every 12 months') + '</div></div>';
    h += '<div class="r-cell"><div class="r-lab">If you withdraw</div><div class="r-val">off within ' + td + ' days</div></div>';
    h += '</div>';
    h += '<p class="r-fine">' + (end
      ? 'When the date passes, we stop showing it until we have asked you again and written the answer down.'
      : 'There is no end date, so the yearly check is what keeps this honest: we come back to you, and if you say stop, it stops.') + '</p>';
    h += '</section>';

    h += '<section class="r-sec"><h2>Before anything goes live</h2><p class="r-policy">' + esc(
      rew.on
        ? 'You see the page before it is published. We hold ' + clamp(rew.days, 1, 30) + ' days for your answer; ' +
          (rew.silence === 'publish'
            ? 'if nothing comes back in that window we publish what is on this page and tell you the date.'
            : 'if nothing comes back, we wait rather than publish on silence.')
        : 'You see this record before we publish, and nothing goes up until you answer. There is no automatic publishing here.'
    ) + '</p></section>';

    if (r.nda) {
      h += '<section class="r-sec r-nda"><h2>If your contract says more</h2><p class="r-policy">' +
        'You have told us this client is under an NDA or a contract that covers what may be shown. ' +
        'Where that document is stricter than this page, the document wins, and we do not treat this page as permission to go further.</p></section>';
    }

    var stats = String(r.stats || '111111');
    var S = statements(r);
    h += '<section class="r-sec"><h2>What we are asking you to confirm</h2><ul class="r-claims">';
    S.forEach(function (s, i) {
      var on = stats.charAt(i) === '1';
      h += '<li class="' + (on ? 'on' : 'off') + '">' + tick(on) + '<span><b>' + esc(s.short) + '</b>' +
        (on ? '<span class="r-adet">' + esc(s.long) + '</span>'
          : '<span class="r-adet blank">Not part of this record. Ask us about it before you reply.</span>') + '</span></li>';
    });
    h += '</ul></section>';

    if (r.note) {
      h += '<section class="r-sec r-note"><h2>A note from us</h2><p>' + esc(r.note).replace(/\n/g, '<br>') + '</p></section>';
    }

    if ((r.log || []).length) {
      h += '<section class="r-sec r-history"><h2>What happened so far <span class="r-n">' + r.log.length + '</span></h2><ul class="r-log">';
      r.log.forEach(function (g) {
        h += '<li><span class="d">' + esc(fmtDate(g[0]) || '—') + '</span><span class="t">' + esc(g[1] || '') + '</span></li>';
      });
      h += '</ul><p class="r-fine">Kept by us as the work went out, so this page can be checked against what actually happened.</p></section>';
    }

    h += '<section class="r-sec r-not"><h2>What this page is not</h2><ul class="r-notlist">' +
      '<li>Not a contract and not legal advice. It records a permission; your agreement is the agreement.</li>' +
      '<li>Not an e-signature. It is a written confirmation with a date, and we keep it next to the project.</li>' +
      '<li>Not copyright. It says where the work may be shown; it does not move any rights in it.</li>' +
      '<li>Not a notification. There is no server behind this page, so nothing reaches us until you send the line back yourself.</li>' +
      '</ul></section>';

    h += '<footer class="r-foot"><span>' + (r.by ? 'Prepared by ' + esc(r.by) : 'Prepared with ShowClear') + '</span>' +
      '<span>' + (r.bf ? 'Made with ShowClear · free plan' : 'ShowClear') + '</span>' +
      ((r.log || []).length ? '<span class="r-histnote">Dated history: ' + r.log.length + ' line' +
        (r.log.length === 1 ? '' : 's') + ', in the link and on request. The sheet carries the permission.</span>' : '') +
      '</footer>';
    if (r.bf) h += '<div class="r-wm" aria-hidden="true">SHOWCLEAR · FREE PLAN</div>';
    return h;
  }

  window.SC = {
    esc: esc, uid: uid, num: num, clamp: clamp,
    fmtDate: fmtDate, fmtDateTime: fmtDateTime, today: today, addDays: addDays, daysBetween: daysBetween,
    ASSETS: ASSETS, CHANNELS: CHANNELS, CREDITS: CREDITS, credit: credit,
    assetKeys: assetKeys, channelKeys: channelKeys, tickedAssets: tickedAssets, tickedChannels: tickedChannels,
    endDate: endDate, status: status, needsAttention: needsAttention, scopeLine: scopeLine, summary: summary,
    statements: statements, warnings: warnings, warningList: warningList,
    encode: encode, decode: decode, renderRecord: renderRecord
  };
})();
