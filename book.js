/* Course booking (S26 Tectra, ICAM): dates and seats from SkillReady Live; payment by PayPal, made and taken on Live's server. */
(function () {
  var API = 'https://live.skillready.com.au/api/public';
  var $ = function (id) { return document.getElementById(id); };
  var TZ = 'Australia/Perth';
  var fmt = function (d, o) { return new Intl.DateTimeFormat('en-AU', Object.assign({ timeZone: TZ }, o)).format(new Date(d)); };
  var ymd = function (d) { return fmt(d, { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-'); };
  var aud = function (c) { return 'A$' + (c / 100).toLocaleString('en-AU', { minimumFractionDigits: 2 }); };
  var COURSE = document.body.getAttribute('data-course') || 'tectra_s26', ENQ = document.body.getAttribute('data-enquire') || './schedule-26-statutory-supervisor.html#enquire';
  var courses = [], byDay = {}, month = null, pick = null, details = null, paypalLoaded = null;

  // Two-day courses (ICAM): "Thursday 7 and Friday 8 January 2027".
  function twoDay(c) { return c.endsAt && ymd(c.startsAt) !== ymd(c.endsAt); }
  function when(c, w) {
    var o = { weekday: w, day: 'numeric', month: w, year: 'numeric' };
    if (!twoDay(c)) return fmt(c.startsAt, o);
    return fmt(c.startsAt, { weekday: w }) + ' ' + fmt(c.startsAt, { day: 'numeric' }) + ' and ' + fmt(c.endsAt, { weekday: w }) + ' ' + fmt(c.endsAt, { day: 'numeric', month: w, year: 'numeric' });
  }
  function err(id, msg) { var e = $(id); e.textContent = msg || ''; e.hidden = !msg; }
  function show(step) { ['stepDate', 'stepDetails', 'stepPay', 'stepDone'].forEach(function (s) { $(s).hidden = s !== step && !(s === 'stepDate' && step !== 'stepDone'); }); }

  function call(method, path, body) {
    return fetch(API + path, { method: method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.message || 'Something went wrong. Please try again.'); return j; }); });
  }

  function drawCal() {
    var cal = $('cal');
    if (!courses.length) { cal.innerHTML = '<p class="bk__muted">No dates are open for online booking right now. Please <a href="' + ENQ + '">send us an enquiry</a>.</p>'; return; }
    var first = new Date(month + '-01T00:00:00Z'), y = first.getUTCFullYear(), m = first.getUTCMonth();
    var days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), lead = (first.getUTCDay() + 6) % 7; // weeks start Monday
    var months = Object.keys(byDay).map(function (k) { return k.slice(0, 7); }).sort();
    var h = '<div class="cal__head"><button type="button" class="cal__nav" data-go="-1" aria-label="Previous month"' + (month <= months[0] ? ' disabled' : '') + '>&#8249;</button><b>' + new Intl.DateTimeFormat('en-AU', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first) + '</b><button type="button" class="cal__nav" data-go="1" aria-label="Next month"' + (month >= months[months.length - 1] ? ' disabled' : '') + '>&#8250;</button></div>';
    h += '<div class="cal__grid" role="grid">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) { return '<span class="cal__dow">' + d + '</span>'; }).join('');
    for (var i = 0; i < lead; i++) h += '<span></span>';
    for (var d = 1; d <= days; d++) {
      var key = month + '-' + String(d).padStart(2, '0'), c = byDay[key];
      if (!c) { h += '<span class="cal__day cal__day--off">' + d + '</span>'; continue; }
      var full = c.seatsLeft <= 0, sel = pick && pick.id === c.id;
      h += '<button type="button" class="cal__day cal__day--open' + (full ? ' cal__day--full' : '') + (sel ? ' is-sel' : '') + '" data-id="' + c.id + '"' + (full ? ' disabled' : '') + ' aria-label="' + fmt(c.startsAt, { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + (full ? 'full' : 'available') + '"><b>' + d + '</b>' + (full ? '<small>Full</small>' : '') + '</button>';
    }
    cal.innerHTML = h + '</div>';
  }

  $('cal').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.go) { var t = new Date(month + '-01T00:00:00Z'); t.setUTCMonth(t.getUTCMonth() + Number(b.dataset.go)); month = t.toISOString().slice(0, 7); drawCal(); return; }
    pick = courses.filter(function (c) { return c.id === b.dataset.id; })[0];
    drawCal();
    var hm = { hour: 'numeric', minute: '2-digit' };
    // Two-day courses with different finish times (ICAM): "Day 1 8:30 am to 5:00 pm, Day 2 8:30 am to 4:30 pm".
    var times = pick.dayTimes && pick.dayTimes.length > 1
      ? pick.dayTimes.map(function (d, i) { return 'Day ' + (i + 1) + ' ' + fmt(d.startsAt, hm) + ' to ' + fmt(d.endsAt, hm); }).join(', ')
      : fmt(pick.startsAt, hm) + (pick.endsAt ? ' to ' + fmt(pick.endsAt, hm) : '') + (twoDay(pick) ? ' each day' : '');
    $('picked').innerHTML = '<b>' + when(pick, 'long') + '</b>, ' + times;
    document.querySelectorAll('#modes input').forEach(function (r) { var ok = pick.modes.indexOf(r.value) >= 0; r.disabled = !ok; r.closest('label').hidden = !ok; if (!ok) r.checked = false; });
    if (pick.modes.length === 1) document.querySelector('#modes input[value="' + pick.modes[0] + '"]').checked = true;
    if (pick.venue) $('venueText').textContent = pick.venue;
    err('bkErr'); show('stepDetails');
    $('stepDetails').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('bkForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, mode = f.querySelector('input[name="mode"]:checked');
    details = { classId: pick.id, name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), employer: f.employer.value.trim(), mode: mode ? mode.value : '' };
    if (details.name.length < 2) return err('bkErr', 'Please add your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email)) return err('bkErr', 'Please add a valid email. Your joining details go here.');
    if (!details.mode) return err('bkErr', 'Please choose in the room or online.');
    err('bkErr');
    $('sum').innerHTML = '<div><dt>Course</dt><dd>' + pick.course + (pick.units && pick.course.indexOf(pick.units) < 0 ? ' (' + pick.units.replace(/ · /g, ', ') + ')' : '') + '</dd></div>' +
      '<div><dt>Date</dt><dd>' + when(pick, 'short') + ', ' + (details.mode === 'room' ? 'in the room' : 'online') + '</dd></div>' +
      '<div><dt>Name</dt><dd>' + details.name.replace(/</g, '&lt;') + '</dd></div>' +
      '<div><dt>Course fee</dt><dd>' + aud(pick.priceCents) + '</dd></div><div><dt>GST</dt><dd>' + aud(pick.gstCents) + '</dd></div>' +
      '<div class="bk__total"><dt>Total</dt><dd>' + aud(pick.totalCents) + '</dd></div>';
    show('stepPay'); err('payErr');
    $('stepPay').scrollIntoView({ behavior: 'smooth', block: 'start' });
    loadPayPal().then(renderButtons).catch(function (x) { err('payErr', x.message); });
  });
  $('back').addEventListener('click', function () { show('stepDetails'); });

  function loadPayPal() {
    if (paypalLoaded) return paypalLoaded;
    paypalLoaded = call('GET', '/paypal').then(function (cfg) {
      if (!cfg.ready) throw new Error('Online payment is not switched on yet. Please send us an enquiry to book.');
      return new Promise(function (ok, bad) {
        var s = document.createElement('script');
        s.src = 'https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(cfg.clientId) + '&currency=AUD&intent=capture&components=buttons&locale=en_AU';
        s.onload = ok; s.onerror = function () { paypalLoaded = null; bad(new Error('PayPal did not load. Please refresh the page and try again.')); };
        document.head.appendChild(s);
      });
    });
    return paypalLoaded;
  }

  var buttons = null;
  function renderButtons() {
    if (buttons) return;
    buttons = window.paypal.Buttons({
      style: { layout: 'vertical', color: 'gold', shape: 'pill', label: 'pay' },
      createOrder: function () { err('payErr'); return call('POST', '/bookings', details).then(function (r) { return r.orderId; }).catch(function (x) { err('payErr', x.message); throw x; }); },
      onApprove: function (data) {
        return call('POST', '/bookings/' + encodeURIComponent(data.orderID) + '/capture').then(function (r) {
          $('doneText').innerHTML = 'Thanks ' + details.name.split(' ')[0].replace(/</g, '&lt;') + '. You are booked on the ' + r.course + ' on <b>' + when(pick, 'long') + '</b> at ' + fmt(r.startsAt, { hour: 'numeric', minute: '2-digit' }) + '. Paid ' + aud(r.totalCents) + ' incl. GST.';
          show('stepDone'); $('stepDone').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }).catch(function (x) { err('payErr', x.message); });
      },
      onCancel: function () { err('payErr', 'Payment cancelled. Nothing was charged. You can try again.'); },
      onError: function () { err('payErr', 'PayPal had a problem. Nothing was charged. Please try again.'); },
    });
    buttons.render('#paypal-buttons'); // not id="paypal": that becomes window.paypal and breaks PayPal's script
  }

  call('GET', '/courses').then(function (r) {
    courses = (r.courses || []).filter(function (c) { return c.courseType === COURSE; });
    courses.forEach(function (c) { byDay[ymd(c.startsAt)] = c; });
    var open = courses.filter(function (c) { return c.seatsLeft > 0; })[0] || courses[0];
    month = open ? ymd(open.startsAt).slice(0, 7) : null;
    drawCal();
  }).catch(function () { $('cal').innerHTML = '<p class="bk__muted">Dates could not be loaded. Please refresh, or <a href="' + ENQ + '">send us an enquiry</a>.</p>'; });
})();
