dash.calc('summary', {
  inputs: ['weekly'],
  title: 'Last 4 weeks vs first 4',
  description: 'Averages and totals for the last 4 weeks of the pilot, and their change from the first 4 weeks.',
  fn: (weekly) => {
    const first = weekly.slice(0, 4), last = weekly.slice(-4);
    const mean = (rs, f) => rs.reduce((s, r) => s + Number(r[f]), 0) / rs.length;
    const sum = (rs, f) => rs.reduce((s, r) => s + Number(r[f]), 0);
    const share = rs => sum(rs, 'breaks_taken') / sum(rs, 'breaks_prompted');
    const away = rs => sum(rs, 'breaks_away') / sum(rs, 'breaks_prompted');
    const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
    return [{
      mood_last4: r2(mean(last, 'avg_mood')),
      mood_change: r2(mean(last, 'avg_mood') - mean(first, 'avg_mood')),
      breaks_last4: r3(share(last)),
      breaks_change_pts: Math.round((share(last) - share(first)) * 1000) / 10,
      away_last4: r3(away(last)),
      away_change_pts: Math.round((away(last) - away(first)) * 1000) / 10,
      calls_last4: Math.round(mean(last, 'call_hours_per_person') * 10) / 10,
      calls_change: r3(mean(last, 'call_hours_per_person') / mean(first, 'call_hours_per_person') - 1),
      late_last4: r3(mean(last, 'late_night_share')),
      late_change_pts: Math.round((mean(last, 'late_night_share') - mean(first, 'late_night_share')) * 1000) / 10,
      worry_last4: sum(last, 'worry_chats'),
      worry_change: r3(sum(last, 'worry_chats') / sum(first, 'worry_chats') - 1),
      support_last4: sum(last, 'support_shown'),
      support_first4: sum(first, 'support_shown')
    }];
  }
});

dash.calc('habits', {
  inputs: ['weekly'],
  title: 'Weekly habits',
  description: 'Share of break reminders people clicked Done on, share where the keyboard and mouse really went quiet afterwards, and share of active people online after bedtime, each week.',
  fn: (weekly) => weekly.map(r => ({
    week: r.week,
    breaks_taken_share: Math.round(Number(r.breaks_taken) / Number(r.breaks_prompted) * 1000) / 1000,
    breaks_away_share: Math.round(Number(r.breaks_away) / Number(r.breaks_prompted) * 1000) / 1000,
    late_night_share: Number(r.late_night_share)
  }))
});

dash.calc('privacy', {
  inputs: ['teams_all'],
  title: 'Hidden teams',
  description: 'Teams left out because fewer than 8 people use Mochi there.',
  fn: (teams) => [{ hidden_teams: teams.filter(t => t.hidden === true || t.hidden === 'true').length }]
});

dash.calc('issues', {
  inputs: ['teams', 'themes', 'summary'],
  title: 'Flagged issues',
  description: 'Rules Mochi Pulse applies to groups of 8 or more, each with a suggested initiative.',
  fn: (teams, themes, summary) => {
    const pct = v => Math.round(v * 100) + '%';
    const out = [];
    for (const t of teams.filter(t => !(t.hidden === true || t.hidden === 'true'))) {
      const late = Number(t.late_night_share), mood = Number(t.mood_change), skip = Number(t.breaks_skipped);
      if (late >= 0.2 && mood <= -0.3) out.push({ id: t.team + '-late', level: 'high', area: t.team,
        issue: 'Late nights and falling mood',
        evidence: pct(late) + ' active after bedtime and mood down ' + Math.abs(mood).toFixed(2) + ' points. Top worry: ' + t.top_theme.toLowerCase() + '.',
        initiative: 'Review release workload with team leads, agree no-message hours after 9 pm, and give a recovery day after the release.' });
      if (skip >= 0.55) out.push({ id: t.team + '-breaks', level: 'watch', area: t.team,
        issue: 'Breaks are being skipped',
        evidence: pct(skip) + ' of break reminders ignored. Top worry: ' + t.top_theme.toLowerCase() + '.',
        initiative: 'Build a 5-minute break into the call roster every 2 hours and run a short team stretch each afternoon.' });
      if (t.top_theme === 'Money') out.push({ id: t.team + '-money', level: 'watch', area: t.team,
        issue: 'Money is the top worry',
        evidence: 'Money leads worry chats in this team, while its mood is steady (' + (mood >= 0 ? '+' : '') + mood.toFixed(2) + ').',
        initiative: 'Offer a financial wellness session through your EAP and explain how incentives and payouts work.' });
      if (mood >= 0.1) out.push({ id: t.team + '-good', level: 'good', area: t.team,
        issue: 'Mood is improving',
        evidence: 'Mood up ' + mood.toFixed(2) + ' points with only ' + pct(late) + ' after bedtime.',
        initiative: 'Ask the team what helped and share it with other managers.' });
    }
    const rise = themes.map(t => ({ ...t, d: Number(t.last_month) - Number(t.first_month) })).sort((a, b) => b.d - a.d)[0];
    if (rise && rise.d >= 0.05) out.push({ id: 'theme-rise', level: 'high', area: window.PULSE_SCOPE === 'All teams' ? 'Whole company' : window.PULSE_SCOPE,
      issue: rise.theme + ' worries are rising',
      evidence: 'Now ' + pct(Number(rise.last_month)) + ' of worry chats, up from ' + pct(Number(rise.first_month)) + ' in the first month.',
      initiative: 'Raise workload at the next leadership meeting and remind everyone how to reach the EAP counsellors.' });
    const s = summary[0];
    if (s && s.support_last4 > s.support_first4) out.push({ id: 'support', level: 'watch', area: window.PULSE_SCOPE === 'All teams' ? 'Whole company' : window.PULSE_SCOPE,
      issue: 'More people needed support contacts',
      evidence: 'Mochi showed helpline and EAP details about ' + s.support_last4 + ' times in the last 4 weeks, against about ' + s.support_first4 + ' in the first 4.',
      initiative: 'Share the EAP and Tele-MANAS (14416) again, and train two mental health first aiders per floor.' });
    if (s && s.calls_change >= 0.2) out.push({ id: 'calls', level: 'watch', area: window.PULSE_SCOPE === 'All teams' ? 'Whole company' : window.PULSE_SCOPE,
      issue: 'Meeting load is up',
      evidence: 'About ' + s.calls_last4 + ' hours a week on calls per person, ' + pct(s.calls_change) + ' more than in the first month.',
      initiative: 'Try 25 and 50 minute default meetings, and one meeting-free afternoon a week.' });
    if (s && s.away_last4 < s.breaks_last4 * 0.6) out.push({ id: 'fake-breaks', level: 'watch', area: window.PULSE_SCOPE === 'All teams' ? 'Whole company' : window.PULSE_SCOPE,
      issue: 'Breaks are accepted but not taken',
      evidence: pct(s.breaks_last4) + ' of reminders get a Done, but only ' + pct(s.away_last4) + ' are followed by real time away from the keyboard.',
      initiative: 'Ask managers to take visible breaks themselves, and leave 5 minutes between back-to-back meetings.' });
    const rank = { high: 0, watch: 1, good: 2 };
    return out.sort((a, b) => rank[a.level] - rank[b.level]);
  }
});

dash.calc('issue_count', {
  inputs: ['issues'],
  title: 'Issues needing action',
  description: 'Flagged issues that are high or to watch, leaving out what is going well.',
  fn: (issues) => [{ needs_action: issues.filter(i => i.level !== 'good').length }]
});

(function () {
  const f1 = d3.format('.1%'), f0 = d3.format('.0%'), fc = d3.format(','), wk = d3.utcFormat('%b %-d');
  const sgn = (v, f) => (v > 0 ? '+' : v < 0 ? '−' : '±') + f(Math.abs(v));
  const OK = 'ok';

  function gate(el, id) {
    const st = dash.data(id).status;
    if (st === OK) { el.classList.remove('dash-skeleton'); return true; }
    el.replaceChildren();
    if (st === 'loading') { el.classList.add('dash-skeleton'); return false; }
    el.classList.remove('dash-skeleton');
    if (st === 'error') { const d = document.createElement('div'); d.className = 'mp-fail'; d.textContent = 'Failed to load'; el.appendChild(d); }
    return false;
  }
  function fill(el, txt, cls) { el.classList.remove('dash-skeleton'); el.textContent = txt; if (cls !== undefined) el.className = cls; }
  function svgIn(el, h) {
    el.replaceChildren();
    const w = Math.max(240, el.clientWidth);
    const svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${w} ${h}`).attr('height', h);
    return { svg, w };
  }
  function textW(svg, strs, cls) {
    const t = svg.append('text').attr('class', cls || 'mp-tick');
    let m = 0; for (const s of strs) { t.text(s); m = Math.max(m, t.node().getComputedTextLength()); }
    t.remove(); return m;
  }
  function tipFor(el) { const t = document.createElement('div'); t.className = 'mp-tip'; t.hidden = true; el.appendChild(t); return t; }
  function showTip(el, t, head, lines, x, y) {
    t.replaceChildren();
    const h = document.createElement('div'); h.className = 'h'; h.textContent = head; t.appendChild(h);
    for (const l of lines) {
      const d = document.createElement('div');
      if (l.color) { const s = document.createElement('span'); s.className = 'mp-sw'; s.style.background = l.color; if (l.op) s.style.opacity = l.op; d.appendChild(s); }
      d.appendChild(document.createTextNode(l.text)); t.appendChild(d);
    }
    t.hidden = false;
    const left = Math.max(0, Math.min(x + 12, el.clientWidth - t.offsetWidth));
    t.style.left = left + 'px'; t.style.top = Math.max(0, y - t.offsetHeight - 10) + 'px';
  }
  function legend(id, items) {
    const el = document.getElementById(id); el.replaceChildren();
    for (const it of items) { const s = document.createElement('span'); const sw = document.createElement('i'); sw.className = 'mp-sw'; sw.style.background = it.color; sw.style.opacity = it.op || 1; s.append(sw, it.name); el.appendChild(s); }
  }

  const MOODS = [
    { key: 'very_low', name: 'Very low', color: 'var(--color-bad)', op: 1 },
    { key: 'low', name: 'Low', color: 'var(--color-bad)', op: .5 },
    { key: 'okay', name: 'Okay', color: 'var(--pulse-chart-muted)', op: 1 },
    { key: 'good', name: 'Good', color: 'var(--color-ok)', op: .5 },
    { key: 'great', name: 'Great', color: 'var(--color-ok)', op: 1 }
  ];
  legend('mood-legend', MOODS.slice().reverse());

  function moodChart() {
    const el = document.getElementById('c-mood');
    if (!gate(el, 'emotions')) return;
    const rows = dash.data('emotions').data.map(r => { const o = { week: new Date(r.week) }; MOODS.forEach(m => o[m.key] = Number(r[m.key])); return o; });
    const H = 240, { svg, w } = svgIn(el, H);
    const m = { t: 8, r: 4, b: 26, l: textW(svg, ['100%']) + 8 };
    const x = d3.scaleBand(rows.map(r => r.week), [m.l, w - m.r]).padding(.28);
    const y = d3.scaleLinear([0, 1], [H - m.b, m.t]);
    svg.append('g').selectAll('line').data([0, .5, 1]).join('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y).attr('y2', y).style('stroke', 'var(--pulse-chart-grid)');
    svg.append('g').selectAll('text').data([0, .5, 1]).join('text').attr('class', 'mp-tick').attr('x', m.l - 6).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(f0);
    const series = d3.stack().keys(MOODS.map(m => m.key))(rows);
    const tip = tipFor(el);
    series.forEach((s, i) => {
      svg.append('g').selectAll('rect').data(s).join('rect')
        .attr('x', d => x(d.data.week)).attr('width', x.bandwidth())
        .attr('y', d => y(d[1])).attr('height', d => Math.max(0, y(d[0]) - y(d[1])))
        .style('fill', MOODS[i].color).attr('fill-opacity', MOODS[i].op);
    });
    const step = w < 520 ? 3 : 2;
    svg.append('g').selectAll('text').data(rows.filter((_, i) => i % step === 0)).join('text').attr('class', 'mp-tick')
      .attr('x', d => x(d.week) + x.bandwidth() / 2).attr('y', H - 8).attr('text-anchor', 'middle').text(d => wk(d.week));
    svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', d => x(d.week) - x.step() * x.paddingInner() / 2).attr('width', x.step())
      .attr('y', m.t).attr('height', H - m.t - m.b).style('fill', 'transparent')
      .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); showTip(el, tip, 'Week of ' + wk(d.week), MOODS.slice().reverse().map(mm => ({ color: mm.color, op: mm.op, text: mm.name + '  ' + f0(d[mm.key]) })), px, py); })
      .on('mouseleave', () => { tip.hidden = true; });
  }

  // series: [{ key, label, color }]; the first gets a soft area under its line.
  // ref: optional { value, label } drawn as a dashed alert line.
  function lineChart(id, src, series, fmt, tickFmt, ref) {
    const el = document.getElementById(id);
    if (!gate(el, src)) return;
    const rows = dash.data(src).data.map(r => { const o = { week: new Date(r.week) }; series.forEach(s => o[s.key] = Number(r[s.key])); return o; });
    const H = 220, { svg, w } = svgIn(el, H);
    const max = Math.max(d3.max(rows, r => d3.max(series, s => r[s.key])), ref ? ref.value : 0);
    const ticks = d3.ticks(0, max * 1.1, 4), top = Math.max(max * 1.1, ticks[ticks.length - 1]);
    const last = rows[rows.length - 1];
    const ends = series.map(s => ({ s, txt: s.label + ' ' + fmt(last[s.key]) }));
    const m = { t: 12, r: textW(svg, ends.map(e => series.length > 1 ? e.txt : fmt(last[e.s.key])), 'mp-lab') + 10, b: 26, l: textW(svg, ticks.map(tickFmt)) + 8 };
    const x = d3.scaleUtc(d3.extent(rows, r => r.week), [m.l, w - m.r]);
    const y = d3.scaleLinear([0, top], [H - m.b, m.t]);
    svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y).attr('y2', y).style('stroke', 'var(--pulse-chart-grid)');
    svg.append('g').selectAll('text').data(ticks).join('text').attr('class', 'mp-tick').attr('x', m.l - 6).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(tickFmt);
    const xt = [rows[0].week, rows[Math.floor(rows.length / 2)].week, last.week];
    svg.append('g').selectAll('text').data(xt).join('text').attr('class', 'mp-tick').attr('x', x).attr('y', H - 8)
      .attr('text-anchor', (d, i) => i === 0 ? 'start' : i === 2 ? 'end' : 'middle').text(wk);
    if (ref) {
      svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(ref.value)).attr('y2', y(ref.value)).style('stroke', 'var(--color-bad)').attr('stroke-opacity', .55).attr('stroke-dasharray', '4 4');
      svg.append('text').attr('class', 'mp-tick').attr('x', m.l + 4).attr('y', y(ref.value) - 5).text(ref.label);
    }
    const s0 = series[0], gid = 'g-' + id;
    const grad = svg.append('defs').append('linearGradient').attr('id', gid).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
    [[0, .26], [.25, .16], [.5, .08], [.75, .03], [1, 0]].forEach(([o, a]) => grad.append('stop').attr('offset', o).attr('style', `stop-color:${s0.color};stop-opacity:${a}`));
    svg.append('path').datum(rows).style('fill', `url(#${gid})`).attr('d', d3.area().x(r => x(r.week)).y0(y(0)).y1(r => y(r[s0.key])));
    // End labels, nudged apart so two never overlap.
    const ly = ends.map(e => y(last[e.s.key])).map((v, i, a) => v);
    if (ly.length === 2 && Math.abs(ly[0] - ly[1]) < 16) { const mid = (ly[0] + ly[1]) / 2, up = ly[0] <= ly[1] ? -8 : 8; ly[0] = mid + up; ly[1] = mid - up; }
    series.forEach((s, i) => {
      svg.append('path').datum(rows).style('fill', 'none').style('stroke', s.color).attr('stroke-width', 2).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round').attr('d', d3.line().x(r => x(r.week)).y(r => y(r[s.key])));
      svg.append('circle').attr('cx', x(last.week)).attr('cy', y(last[s.key])).attr('r', 3.5).style('fill', s.color);
      svg.append('text').attr('class', 'mp-lab').attr('x', x(last.week) + 6).attr('y', ly[i]).attr('dy', '0.32em').text(series.length > 1 ? ends[i].txt : fmt(last[s.key]));
    });
    const tip = tipFor(el), dots = series.map(s => svg.append('circle').attr('r', 4).style('fill', s.color).attr('visibility', 'hidden'));
    const bis = d3.bisector(r => r.week).center;
    svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', w - m.l - m.r).attr('height', H - m.t - m.b).style('fill', 'transparent')
      .on('mousemove', ev => { const [px] = d3.pointer(ev); const r = rows[bis(rows, x.invert(px))]; series.forEach((s, i) => dots[i].attr('cx', x(r.week)).attr('cy', y(r[s.key])).attr('visibility', 'visible')); const [ex, ey] = d3.pointer(ev, el); showTip(el, tip, 'Week of ' + wk(r.week), series.map(s => ({ color: series.length > 1 ? s.color : null, text: s.label + '  ' + fmt(r[s.key]) })), ex, ey); })
      .on('mouseleave', () => { tip.hidden = true; dots.forEach(d => d.attr('visibility', 'hidden')); });
  }

  // The pulse band: weekly average mood for the group picked, drawn once on
  // load, with the first and last 4 weeks' averages marked.
  let pulseDrawn = false;
  function pulseHero() {
    const sc = document.getElementById('hero-scope');
    if (sc) { sc.hidden = window.PULSE_SCOPE === 'All teams'; sc.textContent = window.PULSE_SCOPE; }
    const el = document.getElementById('c-pulse');
    if (!el || !gate(el, 'weekly')) return;
    const rows = dash.data('weekly').data.map(r => ({ week: new Date(r.week), v: Number(r.avg_mood) }));
    if (rows.length < 2) return;
    const H = 200, { svg, w } = svgIn(el, H);
    const [lo, hi] = d3.extent(rows, r => r.v), pad = Math.max(.12, (hi - lo) * .35);
    const y = d3.scaleLinear([lo - pad, hi + pad], [H - 24, 10]);
    const yt = y.ticks(4);
    const m = { l: textW(svg, yt.map(d3.format('.1f'))) + 10, r: 56 };
    const x = d3.scaleUtc(d3.extent(rows, r => r.week), [m.l, w - m.r]);
    svg.append('g').selectAll('line').data(yt).join('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y).attr('y2', y).style('stroke', 'rgba(255,255,255,.07)');
    svg.append('g').selectAll('text').data(yt).join('text').attr('class', 'mp-tick').attr('x', m.l - 8).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(d3.format('.1f'));
    const last = rows[rows.length - 1];
    const xt = [rows[0].week, rows[Math.floor(rows.length / 2)].week, last.week];
    svg.append('g').selectAll('text').data(xt).join('text').attr('class', 'mp-tick').attr('x', x).attr('y', H - 4)
      .attr('text-anchor', (d, i) => i === 0 ? 'start' : i === 2 ? 'end' : 'middle').text(wk);
    if (rows.length >= 8) {
      const avg = (rs) => d3.mean(rs, r => r.v);
      const keys = [];
      for (const [rs, label] of [[rows.slice(0, 4), 'first 4 weeks'], [rows.slice(-4), 'last 4 weeks']]) {
        const v = avg(rs), x1 = x(rs[0].week), x2 = x(rs[rs.length - 1].week);
        svg.append('line').attr('x1', x1).attr('x2', x2).attr('y1', y(v)).attr('y2', y(v)).style('stroke', '#aab0c8').attr('stroke-dasharray', '3 4').attr('stroke-opacity', .8);
        keys.push(label + ' ' + v.toFixed(2));
      }
      const key = document.getElementById('pulse-key');
      key.replaceChildren(document.createElement('i'), 'Averages: ' + keys.join(', '));
    }
    const grad = svg.append('defs').append('linearGradient').attr('id', 'g-pulse').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
    grad.append('stop').attr('offset', 0).attr('style', 'stop-color:#ff9f5a;stop-opacity:.32');
    grad.append('stop').attr('offset', 1).attr('style', 'stop-color:#ff9f5a;stop-opacity:0');
    const curve = d3.curveMonotoneX;
    svg.append('path').datum(rows).style('fill', 'url(#g-pulse)').attr('d', d3.area().curve(curve).x(r => x(r.week)).y0(H - 24).y1(r => y(r.v)));
    const line = svg.append('path').datum(rows).style('fill', 'none').style('stroke', '#ff9f5a').attr('stroke-width', 2.75).attr('stroke-linecap', 'round')
      .attr('d', d3.line().curve(curve).x(r => x(r.week)).y(r => y(r.v)));
    if (!pulseDrawn) { const len = line.node().getTotalLength(); line.attr('class', 'pulse-draw').attr('style', `fill:none;stroke:#ff9f5a;--len:${len}`); pulseDrawn = true; }
    svg.append('circle').attr('cx', x(last.week)).attr('cy', y(last.v)).attr('r', 9).style('fill', '#ff9f5a').attr('fill-opacity', .22);
    svg.append('circle').attr('cx', x(last.week)).attr('cy', y(last.v)).attr('r', 4.5).style('fill', '#ff9f5a');
    svg.append('text').attr('class', 'mp-lab').attr('x', x(last.week) + 14).attr('y', y(last.v)).attr('dy', '0.32em').style('font-size', '15px').style('font-weight', 700).text(last.v.toFixed(2));
    const tip = tipFor(el), dot = svg.append('circle').attr('r', 4).style('fill', '#fff').attr('visibility', 'hidden');
    const bis = d3.bisector(r => r.week).center;
    svg.append('rect').attr('x', m.l).attr('y', 0).attr('width', w - m.l - m.r).attr('height', H - 24).style('fill', 'transparent')
      .on('mousemove', ev => { const [px] = d3.pointer(ev); const r = rows[bis(rows, x.invert(px))]; dot.attr('cx', x(r.week)).attr('cy', y(r.v)).attr('visibility', 'visible'); const [ex, ey] = d3.pointer(ev, el); showTip(el, tip, 'Week of ' + wk(r.week), [{ text: 'Average mood  ' + r.v.toFixed(2) }], ex, ey); })
      .on('mouseleave', () => { tip.hidden = true; dot.attr('visibility', 'hidden'); });
  }

  // Marks the sidebar link for the section in view. A clicked link stays
  // marked at the foot of the page, where the last sections can't reach the top.
  (function spy() {
    const links = [...document.querySelectorAll('.mp-links a')];
    const secs = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    let pinned = null, raf = 0;
    const update = () => {
      raf = 0;
      const bottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      if (!bottom) pinned = null;
      let on = secs[0];
      for (const sec of secs) if (sec.offsetParent && sec.getBoundingClientRect().top <= 140) on = sec;
      if (pinned) on = pinned;
      links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + on.id));
    };
    links.forEach(a => a.addEventListener('click', () => { pinned = document.querySelector(a.getAttribute('href')); setTimeout(update, 400); }));
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    update();
  })();

  // "What do these numbers mean?" opens the guide it jumps to.
  document.querySelectorAll('a[href="#guide"]').forEach(a => a.addEventListener('click', () => { document.getElementById('guide').open = true; }));

  // The safeguards in force for this account, in figures.
  (function facts() {
    const S = window.PULSE_SAMPLE, el = document.getElementById('privacy-facts');
    if (!el) return;
    const hidden = (S.teams || []).filter(t => t.hidden).length;
    const rows = [
      [String(S.minGroup || 8), 'people is the smallest group Pulse will show'],
      [String(hidden), hidden === 1 ? 'team is hidden right now because it is too small' : 'teams are hidden right now because they are too small'],
      ['5', 'is what every team count is rounded to'],
      ['None', 'of what people type to Mochi ever reaches Pulse'],
    ];
    el.replaceChildren(...rows.map(([v, k]) => { const d = document.createElement('div'); d.className = 'fact'; const b = document.createElement('b'); b.textContent = v; const sp = document.createElement('span'); sp.textContent = k; d.append(b, sp); return d; }));
  })();

  function activeChart() {
    const el = document.getElementById('c-active');
    if (!gate(el, 'weekly')) return;
    const rows = dash.data('weekly').data.map(r => ({ week: new Date(r.week), v: Number(r.active), e: Number(r.enrolled) }));
    const H = 220, { svg, w } = svgIn(el, H);
    const enrolled = rows[rows.length - 1].e;
    const ticks = d3.ticks(0, enrolled, 4);
    const refTxt = fc(enrolled) + ' enrolled';
    const m = { t: 22, r: 4, b: 26, l: textW(svg, ticks.map(fc)) + 8 };
    const x = d3.scaleBand(rows.map(r => r.week), [m.l, w - m.r]).padding(.3);
    const y = d3.scaleLinear([0, enrolled], [H - m.b, m.t]);
    svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y).attr('y2', y).style('stroke', 'var(--pulse-chart-grid)');
    svg.append('g').selectAll('text').data(ticks).join('text').attr('class', 'mp-tick').attr('x', m.l - 6).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(fc);
    svg.append('line').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(enrolled)).attr('y2', y(enrolled)).style('stroke', 'var(--pulse-chart-reference)').attr('stroke-dasharray', '4 4');
    svg.append('text').attr('class', 'mp-tick').attr('x', w - m.r).attr('y', y(enrolled) - 6).attr('text-anchor', 'end').text(refTxt);
    const tip = tipFor(el);
    svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', d => x(d.week) + Math.max(0, (x.bandwidth() - 32) / 2)).attr('width', Math.min(32, x.bandwidth()))
      .attr('y', d => y(d.v)).attr('height', d => y(0) - y(d.v)).attr('rx', 4).style('fill', dash.colors[0])
      .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); showTip(el, tip, 'Week of ' + wk(d.week), [{ text: fc(d.v) + ' active, ' + f0(d.v / d.e) + ' of enrolled' }], px, py); })
      .on('mouseleave', () => { tip.hidden = true; });
    const step = w < 520 ? 3 : 2;
    svg.append('g').selectAll('text').data(rows.filter((_, i) => i % step === 0)).join('text').attr('class', 'mp-tick')
      .attr('x', d => x(d.week) + x.bandwidth() / 2).attr('y', H - 8).attr('text-anchor', 'middle').text(d => wk(d.week));
  }

  function hbars(id, src, labelKey, series, fmt) {
    const el = document.getElementById(id);
    if (!gate(el, src)) return;
    const rows = dash.data(src).data.map(r => { const o = { label: r[labelKey] }; series.forEach(s => o[s.key] = Number(r[s.key])); return o; })
      .sort((a, b) => b[series[series.length - 1].key] - a[series[series.length - 1].key]);
    const bh = 10, gap = series.length > 1 ? 8 : 3, lab = 20, rowH = lab + series.length * (bh + gap) + 10;
    const H = rows.length * rowH + 4, { svg, w } = svgIn(el, H);
    const max = d3.max(rows, r => d3.max(series, s => r[s.key]));
    const right = textW(svg, rows.flatMap(r => series.map(s => fmt(r[s.key])))) + 10;
    const x = d3.scaleLinear([0, max], [0, w - right]);
    const tip = tipFor(el);
    const g = svg.selectAll('g.row').data(rows).join('g').attr('transform', (d, i) => `translate(0,${i * rowH})`);
    g.append('text').attr('class', 'mp-lab').attr('x', 0).attr('y', 13).text(d => d.label);
    series.forEach((s, j) => {
      const yy = lab + j * (bh + gap);
      g.append('rect').attr('x', 0).attr('y', yy).attr('height', bh).attr('rx', 4).attr('width', d => Math.max(2, x(d[s.key]))).style('fill', s.color).attr('fill-opacity', s.op || 1);
      g.append('text').attr('class', 'mp-tick').attr('x', d => x(d[s.key]) + 6).attr('y', yy + bh / 2).attr('dy', '0.32em').text(d => fmt(d[s.key]));
    });
    g.append('rect').attr('x', 0).attr('y', 0).attr('width', w).attr('height', rowH).style('fill', 'transparent')
      .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el); showTip(el, tip, d.label, series.map(s => ({ color: s.color, op: s.op, text: (series.length > 1 ? s.name + '  ' : '') + fmt(d[s.key]) })), px, py); })
      .on('mouseleave', () => { tip.hidden = true; });
  }

  const THEME_SERIES = [
    { key: 'first_month', name: 'First month', color: 'var(--pulse-chart-muted)' },
    { key: 'last_month', name: 'Last month', color: dash.colors[1] }
  ];
  legend('theme-legend', THEME_SERIES);

  // A small trend line under each headline figure over the whole pilot, with
  // a dotted line at the first 4 weeks' average.
  function sparks(series, tones) {
    const COL = { good: 'var(--color-ok)', bad: 'var(--color-bad)', flat: 'var(--pulse-chart-reference)' };
    document.querySelectorAll('.mp-spark').forEach(el => {
      const vals = series[el.dataset.spark];
      const svg = d3.select(el); svg.selectAll('*').remove();
      if (!vals || vals.length < 2 || vals.some(v => !Number.isFinite(v))) return;
      const w = Math.max(120, el.clientWidth || 160), h = 34, n = vals.length;
      svg.attr('viewBox', `0 0 ${w} ${h}`).attr('preserveAspectRatio', 'none');
      const x = d3.scaleLinear([0, n - 1], [2, w - 4]);
      const [lo, hi] = d3.extent(vals), pad = (hi - lo) * .15 || Math.abs(hi) * .05 || 1;
      const y = d3.scaleLinear([lo - pad, hi + pad], [h - 3, 3]);
      // A faint line at the first 4 weeks' average: what the tile compares against.
      if (n >= 8) { const b = d3.mean(vals.slice(0, 4)); svg.append('line').attr('x1', 0).attr('x2', w).attr('y1', y(b)).attr('y2', y(b)).style('stroke', 'var(--pulse-chart-muted)').attr('stroke-dasharray', '2 3').attr('vector-effect', 'non-scaling-stroke'); }
      const c = COL[tones[el.dataset.spark]] || COL.flat;
      svg.append('path').datum(vals).style('fill', 'none').style('stroke', c).attr('stroke-width', 1.75).attr('stroke-linejoin', 'round').attr('vector-effect', 'non-scaling-stroke')
        .attr('d', d3.line().x((_, i) => x(i)).y(v => y(v)));
      svg.append('circle').attr('cx', x(n - 1)).attr('cy', y(vals[n - 1])).attr('r', 2.5).style('fill', c);
    });
  }

  function tiles() {
    const st = dash.data('summary');
    const set = (sel, txt) => document.querySelectorAll(sel).forEach(e => fill(e, txt));
    const wst = dash.data('weekly');
    if (wst.status === OK) {
      const last = wst.data[wst.data.length - 1];
      document.querySelectorAll('[data-source="weekly"][data-field="active"]').forEach(e => fill(e, fc(Number(last.active))));
      document.querySelectorAll('[data-source="weekly"][data-field="enrolled"]').forEach(e => fill(e, fc(Number(last.enrolled))));
    }
    if (st.status !== OK) return;
    const s = st.data[0];
    set('[data-source="summary"][data-field="mood_last4"]', s.mood_last4.toFixed(2));
    set('[data-source="summary"][data-field="mood_change"]', sgn(s.mood_change, v => v.toFixed(2)));
    set('[data-source="summary"][data-field="breaks_last4"]', f0(s.breaks_last4));
    set('[data-source="summary"][data-field="away_last4"]', f0(s.away_last4));
    set('[data-source="summary"][data-field="away_change_pts"]', sgn(s.away_change_pts, v => v.toFixed(1)));
    set('[data-source="summary"][data-field="calls_last4"]', s.calls_last4.toFixed(1) + ' h');
    set('[data-source="summary"][data-field="calls_change"]', sgn(s.calls_change, f0));
    set('[data-source="summary"][data-field="late_last4"]', f0(s.late_last4));
    set('[data-source="summary"][data-field="late_change_pts"]', sgn(s.late_change_pts, v => v.toFixed(1)));
    set('[data-source="summary"][data-field="worry_last4"]', fc(s.worry_last4));
    set('[data-source="summary"][data-field="worry_change"]', sgn(s.worry_change, f0));
    const V = window.PulseView;
    const tone = (id, t) => { document.getElementById(id).className = 'd ' + t; };
    tone('d-mood', V.tone(s.mood_change, 'mood', true));
    tone('d-breaks', V.tone(s.away_change_pts, 'pts', true));
    tone('d-calls', V.tone(s.calls_change, 'ratio', false));
    tone('d-late', V.tone(s.late_change_pts, 'pts', false));
    tone('d-worry', V.tone(s.worry_change, 'count', false));
    if (wst.status === OK) sparks(V.tileSeries(wst.data), {
      active: 'flat', mood: V.tone(s.mood_change, 'mood', true), away: V.tone(s.away_change_pts, 'pts', true),
      late: V.tone(s.late_change_pts, 'pts', false), worry: V.tone(s.worry_change, 'count', false), calls: V.tone(s.calls_change, 'ratio', false)
    });
    const ic = dash.data('issue_count');
    if (ic.status === OK) document.querySelectorAll('[data-source="issue_count"]').forEach(e => fill(e, String(ic.data[0].needs_action)));
    document.querySelectorAll('.mp-links .count').forEach(e => { e.hidden = e.textContent === '0'; });
    const mp = document.getElementById('mood-plain');
    if (mp) mp.textContent = V.moodLabel(s.mood_last4) + '. ' + V.moodPhrase(s.mood_change) + '.';
  }

  function areaChip(area) {
    const teams = (window.PULSE_SAMPLE.teams || []).filter(t => !t.hidden).map(t => t.team);
    if (!teams.includes(area) || area === window.PULSE_SCOPE) { const a = document.createElement('span'); a.className = 'mp-area'; a.textContent = area; return a; }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mp-area link'; b.textContent = area;
    b.title = 'Show ' + area + ' only'; b.addEventListener('click', () => window.pulseSetScope(area));
    return b;
  }

  function issues() {
    const el = document.getElementById('issue-list'), goodEl = document.getElementById('good-list');
    goodEl.replaceChildren();
    if (!gate(el, 'issues')) return;
    el.replaceChildren();
    const LV = { high: 'Act now', watch: 'Watch', good: 'Working well' };
    const { needs, good } = window.PulseView.groupIssues(dash.data('issues').data);
    if (!needs.length) { const p = document.createElement('p'); p.className = 'mp-note mp-clear'; p.textContent = 'Nothing needs action for this group right now.'; el.appendChild(p); }
    for (const it of needs) {
      const c = document.createElement('article'); c.className = 'mp-card mp-issue mp-in ' + it.level;
      const top = document.createElement('div'); top.className = 'top';
      const lv = document.createElement('span'); lv.className = 'mp-level ' + it.level; lv.textContent = LV[it.level] || it.level;
      top.append(lv, areaChip(it.area));
      const h = document.createElement('h3'); h.textContent = it.issue;
      const ev = document.createElement('p'); ev.className = 'ev'; ev.textContent = it.evidence;
      ev.setAttribute('data-source', 'issues'); ev.setAttribute('data-field', 'evidence'); ev.setAttribute('data-where', 'id=' + encodeURIComponent(it.id));
      const act = document.createElement('div'); act.className = 'act';
      const b = document.createElement('b'); b.textContent = 'Suggested initiative';
      const p = document.createElement('p'); p.textContent = it.initiative;
      act.append(b, p);
      c.append(top, h, ev, act); el.appendChild(c);
    }
    // What is going well: one card per headline, a line per team.
    for (const g of good) {
      const c = document.createElement('article'); c.className = 'mp-card mp-good mp-in';
      const top = document.createElement('div'); top.className = 'top';
      const lv = document.createElement('span'); lv.className = 'mp-level good'; lv.textContent = LV.good;
      const h = document.createElement('h3'); h.textContent = g.issue + (g.items.length > 1 ? ' in ' + g.items.length + ' teams' : '');
      top.append(lv, h);
      const ul = document.createElement('ul');
      for (const i of g.items) { const li = document.createElement('li'); li.append(areaChip(i.area), document.createTextNode(' ' + i.evidence)); ul.appendChild(li); }
      const p = document.createElement('p'); p.className = 'mp-note'; p.textContent = 'Suggested: ' + g.initiative;
      c.append(top, ul, p); goodEl.appendChild(c);
    }
  }

  const sortBy = { key: null, dir: 'desc' };
  const ths = document.querySelectorAll('#t-teams th[data-field]');
  ths.forEach(th => {
    th.tabIndex = 0; th.classList.add('sort');
    const go = () => {
      const k = th.dataset.field;
      sortBy.dir = sortBy.key === k ? (sortBy.dir === 'asc' ? 'desc' : 'asc') : window.PulseView.firstDir(k);
      sortBy.key = k; teamTable();
    };
    th.addEventListener('click', go);
    th.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  function teamTable() {
    const tb = document.querySelector('#t-teams tbody');
    tb.replaceChildren();
    ths.forEach(th => th.setAttribute('aria-sort', th.dataset.field === sortBy.key ? (sortBy.dir === 'asc' ? 'ascending' : 'descending') : 'none'));
    const st = dash.data('teams_all');
    if (st.status !== OK) return;
    let rows = st.data.filter(t => !(t.hidden === true || t.hidden === 'true'));
    if (sortBy.key) rows = window.PulseView.sortRows(rows, sortBy.key, sortBy.dir);
    for (const t of rows) {
      const tr = document.createElement('tr');
      if (t.team === window.PULSE_SCOPE) tr.className = 'sel';
      tr.tabIndex = 0; tr.title = t.team === window.PULSE_SCOPE ? 'Click to show all teams' : 'Click to show ' + t.team + ' only';
      const pick = () => window.pulseSetScope(t.team === window.PULSE_SCOPE ? 'All teams' : t.team);
      tr.addEventListener('click', pick);
      tr.addEventListener('keydown', e => { if (e.key === 'Enter') pick(); });
      const mood = Number(t.mood_change), late = Number(t.late_night_share), skip = Number(t.breaks_skipped);
      const cells = [
        [t.team], [fc(Number(t.people))], [f0(Number(t.active_share))], [Number(t.avg_mood).toFixed(2)],
        [sgn(mood, v => v.toFixed(2)), mood <= -0.3], [f0(late), late >= 0.2], [f0(skip), skip >= 0.5], [t.top_theme]
      ];
      for (const [txt, flag] of cells) { const td = document.createElement('td'); td.textContent = txt; if (flag) td.className = 'flag'; tr.appendChild(td); }
      tb.appendChild(tr);
    }
    const pv = dash.data('privacy');
    if (pv.status === OK) document.querySelectorAll('[data-source="privacy"]').forEach(e => fill(e, String(pv.data[0].hidden_teams)));
  }

  dash.onData(() => {
    tiles();
    pulseHero();
    issues();
    teamTable();
    moodChart();
    hbars('c-themes', 'themes', 'theme', THEME_SERIES, f0);
    lineChart('c-late', 'habits', [{ key: 'late_night_share', label: 'After bedtime', color: dash.colors[2] }], f0, f0, { value: 0.2, label: 'Alert line 20%' });
    activeChart();
    lineChart('c-breaks', 'habits', [{ key: 'breaks_taken_share', label: 'Clicked Done', color: 'var(--pulse-chart-muted)' }, { key: 'breaks_away_share', label: 'Really stepped away', color: dash.colors[0] }], f0, f0);
    lineChart('c-calls', 'weekly', [{ key: 'call_hours_per_person', label: 'Hours on calls', color: dash.colors[3] }], v => d3.format('.1f')(v) + ' h', d3.format('d'));
    hbars('c-features', 'features', 'feature', [{ key: 'users', name: 'People', color: dash.colors[0] }], f0);
  });
})();
