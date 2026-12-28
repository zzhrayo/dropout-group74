// Data axes: training size (budgets only), drop rate, seed, [checkpoint], [train, test].
(() => {
  'use strict';
  const rates = [0, 0.2, 0.5, 0.8];
  const counts = [150, 300, 1200, 3000];
  const average = values => values.reduce((s, v) => s + v, 0) / values.length;
  const deviation = values => {
    const m = average(values);
    return Math.sqrt(values.reduce((s, v) => s + (v - m) ** 2, 0) / (values.length - 1));
  };
  const comma = n => n.toLocaleString('en-US');
  const fmt = n => n.toFixed(2);
  const signed = n => (n < 0 ? '−' : n > 0 ? '+' : '') + fmt(Math.abs(n));
  const pct = n => fmt(n) + '%';
  const delta = (v, b) => Math.round((v - b) * 1000) / 1000;
  const rateLabel = r => r ? rates[r].toFixed(1) : '0';
  const budgetLabels = ['1,000 updates', '100 epochs'];
  const budgetData = [sizes, fixedEpochs].map(source => {
    const output = {};
    for (const n of counts) {
      output[n] = source[n].map(group => {
        const tests = group.map(pair => pair[1]);
        const gains = tests.map((v, i) => delta(v, source[n][0][i][1]));
        return {
          test: average(tests), gains, gain: average(gains),
          wins: gains.filter(g => g > 0).length
        };
      });
    }
    return output;
  });

  function setupBudgets(root) {
    let activeRate = 3, activeCount = 3000;
    root.innerHTML = `
      <div class="st-panel">
        <div class="st-tools">
          <h3>Test accuracy change vs. no dropout</h3>
          <div class="st-rate-control">
            <span id="st-rate-label">Dropout rate</span>
            <div class="st-switch" role="group" aria-labelledby="st-rate-label">
              ${rates.slice(1).map((p,i) => `<button type="button" data-rate="${i+1}" aria-pressed="false">${p}</button>`).join('')}
            </div>
          </div>
        </div>
        <div class="st-duo">
          <div class="st-graph">
            <div class="st-legend">
              <span><i class="st-key st-updates"></i>1,000 updates</span>
              <span><i class="st-key st-epochs"></i>100 epochs</span>
              <span><i class="st-key st-dot-key"></i>One seed</span>
            </div>
            <div class="st-scale">
              <span>Images</span>
              <span class="st-track">
                <span style="left:12.5%">−1</span><span style="left:37.5%">0</span>
                <span style="left:62.5%">+1</span><span style="left:87.5%">+2</span>
              </span>
              <span>Mean</span>
            </div>
            <div class="st-bars" role="group" aria-label="Choose a training set size to inspect">
              ${counts.map(n => `<button type="button" data-n="${n}" class="st-pair">
                <span class="st-number">${comma(n)}</span><span class="st-band"></span>
                <span class="st-labels"></span></button>`).join('')}
            </div>
            <p class="st-note">Bars show the mean change in percentage points (pp). Dots show paired differences for five seeds. Select a row to inspect its scores.</p>
          </div>
          <div class="st-inspect">
            <div class="st-inspect-body" aria-live="polite" aria-atomic="true"></div>
            <details class="st-detail">
              <summary>Inspect the five paired changes</summary>
              <table class="st-table st-seeds">
                <thead><tr><th scope="col">Seed</th><th scope="col">1,000 updates</th><th scope="col">100 epochs</th></tr></thead>
                <tbody></tbody>
              </table>
            </details>
          </div>
        </div>
      </div>`;
    const picks = root.querySelectorAll('[data-rate]');
    const rows = root.querySelectorAll('[data-n]');
    const inspect = root.querySelector('.st-inspect-body');
    const seeds = root.querySelector('.st-seeds tbody');

    // Keep the same horizontal scale for all 120 paired differences.
    // Stagger dots vertically when the pairwise values overlap or coincide.
    function strip(item, budget) {
      const pos = value => 37.5 + value * 25;
      const from = pos(Math.min(0, item.gain));
      const length = Math.abs(item.gain) * 25;
      const placed = [];
      const dots = item.gains.map((gain, i) => {
        const occupied = placed.filter(d => Math.abs(d.gain - gain) < 0.23).map(d => d.y);
        const y = [0, 7, -7, 14, -14].find(v => !occupied.includes(v));
        placed.push({gain, y});
        return `<i class="st-dot" style="left:${pos(gain)}%;top:calc(50% + ${y}px)"
          title="${budgetLabels[budget]}, seed ${i}, ${signed(gain)} pp"></i>`;
      });
      return `<span class="st-track ${budget ? 'st-epochs' : 'st-updates'}">
        <i class="st-bar" style="left:${from}%;width:${length}%"></i>${dots.join('')}</span>`;
    }

    function inspectCount(n) {
      activeCount = n;
      for (const row of rows) row.setAttribute('aria-pressed', Number(row.dataset.n) === n);
      const [a,b] = budgetData.map(data => data[n][activeRate]);
      const oldEpochs = 30000 / n;
      const newSteps = n * 100 / 30;
      const p = rateLabel(activeRate);
      let finding;
      if (n === 300) {
        finding = `Both budgets reach the same checkpoint. At p = ${p}, the mean change is ${signed(a.gain)} pp.`;
      } else {
        const [first,last] = oldEpochs < 100 ? [a,b] : [b,a];
        finding = `At p = ${p}, the mean change shifts from <strong>${signed(first.gain)} pp</strong> after ${Math.min(oldEpochs,100)} epochs to <strong>${signed(last.gain)} pp</strong> after ${Math.max(oldEpochs,100)} epochs.`;
      }
      inspect.innerHTML = `
        <h3>${comma(n)} training images</h3>
        <p class="st-finding">${finding}</p>
        <table class="st-table st-budget-table">
          <thead><tr><th scope="col">Budget</th>
            <th class="st-updates" scope="col">1,000 updates</th>
            <th class="st-epochs" scope="col">100 epochs</th></tr></thead>
          <tbody>
            <tr><th scope="row">Epochs</th><td>${oldEpochs}</td><td>100</td></tr>
            <tr><th scope="row">Updates</th><td>1,000</td><td>${comma(newSteps)}</td></tr>
            ${rates.map((_,i) => `<tr class="${i === activeRate ? 'st-selected' : ''}">
              <th scope="row">${i ? 'p = ' + rateLabel(i) : 'No dropout'}</th>
              ${budgetData.map(data => `<td>${pct(data[n][i].test)}</td>`).join('')}</tr>`).join('')}
            <tr><th scope="row">Wins at ${p}</th><td>${a.wins} / 5</td><td>${b.wins} / 5</td></tr>
          </tbody>
        </table>
        <p class="st-note">Scores are mean test accuracies. A win means the model beat the no-dropout baseline for the same seed and budget.</p>`;
      seeds.innerHTML = a.gains.map((g,i) => `<tr><th scope="row">${i}</th>
        <td>${signed(g)} pp</td><td>${signed(b.gains[i])} pp</td></tr>`).join('');
    }

    function drawBudget(r) {
      activeRate = r;
      for (const btn of picks) btn.setAttribute('aria-pressed', Number(btn.dataset.rate) === r);
      for (const row of rows) {
        const n = Number(row.dataset.n);
        const pair = budgetData.map(data => data[n][r]);
        row.querySelector('.st-band').innerHTML = pair.map(strip).join('');
        row.querySelector('.st-labels').innerHTML = `<span class="st-updates">${signed(pair[0].gain)}</span>
          <span class="st-epochs">${signed(pair[1].gain)}</span>`;
        row.setAttribute('aria-label', `${comma(n)} training images, drop rate ${rateLabel(r)}, ${signed(pair[0].gain)} percentage points after 1,000 updates, ${signed(pair[1].gain)} after 100 epochs`);
      }
      inspectCount(activeCount);
    }
    for (const btn of picks) btn.addEventListener('click', () => drawBudget(Number(btn.dataset.rate)));
    for (const row of rows) row.addEventListener('click', () => inspectCount(Number(row.dataset.n)));
    window.setStudyRate = p => {
      const r = rates.indexOf(Number(p));
      if (r > 0) drawBudget(r);
    };
    drawBudget(activeRate);
  }

  function setupCurves(root) {
    const colors = ['#52636c','#b65a1d','#7153b0','#007763'];
    const patterns = ['6 4', '11 3 2 3', '2 4', ''];
    const epochs = Array.from({length:runs[0][0].length}, (_,i) => (i + 1) * 10);
    root.innerHTML = `
      <div class="st-panel">
        <div class="st-tools">
          <div class="st-switch st-metric" role="group" aria-label="Learning curve metric">
            <button type="button" data-metric="test" aria-pressed="true">Test accuracy</button>
            <button type="button" data-metric="gap" aria-pressed="false">Generalization gap</button>
          </div>
          <select class="st-seed" aria-label="Learning curve seed">
            <option value="-1">Five-seed mean</option>
            ${runs[0].map((_,s) => `<option value="${s}">Seed ${s}</option>`).join('')}
          </select>
        </div>
        <div class="st-duo">
          <div class="st-graph">
            <div class="st-legend st-series">
              ${rates.map((_,r) => `<span><svg width="24" height="10" viewBox="0 0 24 10" aria-hidden="true">
                <path d="M1,5 H23" stroke="${colors[r]}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="${patterns[r]}"/></svg>p = ${rateLabel(r)}</span>`).join('')}
            </div>
            <div class="st-plot"><svg role="img"></svg></div>
            <label class="st-slider">
              <span>Epoch <output for="st-epoch"></output></span>
              <input type="range" id="st-epoch" aria-label="Training epoch" min="10" max="100" step="10" value="100">
            </label>
          </div>
          <div class="st-inspect">
            <div class="st-inspect-body" aria-live="polite" aria-atomic="true"></div>
            <p class="st-note">Gap is training accuracy minus test accuracy. SD is the sample standard deviation of test accuracy across all five seeds, even in a single-seed view. Both use percentage points.</p>
          </div>
        </div>
      </div>`;
    const switchers = root.querySelectorAll('[data-metric]');
    const picker = root.querySelector('.st-seed');
    const range = root.querySelector('#st-epoch');
    const epochLabel = root.querySelector('output');
    const inspector = root.querySelector('.st-inspect-body');
    const chart = root.querySelector('.st-plot');
    const svg = chart.querySelector('svg');
    let metric = 'test', values, project, indexFromX, selected = -1;

    function calculate() {
      const seed = Number(picker.value);
      values = runs.map(group => epochs.map((_,t) => {
        const train = group.map(series => series[t][0]);
        const test = group.map(series => series[t][1]);
        const training = seed < 0 ? average(train) : train[seed];
        const testing = seed < 0 ? average(test) : test[seed];
        return {train:training, test:testing, sd:deviation(test), gap:training-testing};
      }));
    }

    function inspect(t, force = false) {
      if (t === selected && !force) return;
      selected = t;
      range.value = epochs[t];
      epochLabel.textContent = epochs[t];
      const {x, y, top, bottom} = project;
      const records = values.map(series => series[t]);
      const cursor = svg.querySelector('.st-cursor');
      cursor.innerHTML = `<path d="M${x(t)},${top} V${bottom}" stroke="#78948e" stroke-dasharray="3 4"/>` +
        records.map((record,r) => `<circle cx="${x(t)}" cy="${y(record[metric])}" r="4.5" fill="${colors[r]}" stroke="white" stroke-width="1.5"/>`).join('');
      const best = Math.max(...records.map(v => v.test));
      const winners = records.map((v,r) => Math.abs(v.test-best)<1e-8 ? rateLabel(r) : '').filter(Boolean);
      const low = Math.min(...records.map(v => v.gap));
      const narrow = records.map((v,r) => Math.abs(v.gap-low)<1e-8 ? rateLabel(r) : '').filter(Boolean);
      const onTest = metric === 'test';
      const leaders = onTest ? winners : narrow;
      const bestScore = onTest ? pct(best) : fmt(low)+' pp';
      const measure = onTest ? 'highest test accuracy' : 'smallest gap';
      const verdict = `The ${measure} is <strong>${bestScore}</strong> at p = ${leaders.join(' and ')}.`;
      const comparisonRate = leaders.includes('0') ? 3 : 0;
      const comparison = comparisonRate ? 'At p = 0.8' : 'Without dropout';
      const other = records[comparisonRate];
      const note = onTest
        ? `${comparison}, test accuracy is ${pct(other.test)}.`
        : `${comparison}, the gap is ${fmt(other.gap)} pp.`;
      inspector.innerHTML = `
        <h3>Epoch ${epochs[t]} <span class="st-subtle">/ ${picker.selectedOptions[0].text}</span></h3>
        <table class="st-table st-results">
          <thead><tr><th scope="col">Rate</th><th scope="col">Train %</th><th scope="col">Test %</th>
            <th scope="col">Gap</th><th scope="col">SD</th></tr></thead>
          <tbody>${records.map((v,r) => `<tr><th scope="row"><i style="background:${colors[r]}"></i>${rateLabel(r)}</th>
            <td>${fmt(v.train)}</td><td class="${metric==='test'?'st-selected':''}">${fmt(v.test)}</td>
            <td class="${metric==='gap'?'st-selected':''}">${fmt(v.gap)}</td><td>${fmt(v.sd)}</td></tr>`).join('')}</tbody>
        </table>
        <p class="st-finding">${verdict} ${note}</p>`;
    }

    function draw() {
      const width = Math.floor(chart.clientWidth);
      if (!width) return;
      const compact = width < 400;
      const h = compact ? 224 : 248;
      const left = compact ? 36 : 43, right = width - 16, top = 16, bottom = h - 31;
      const [min,max] = metric === 'test' ? [86,94] : [2,10];
      const x = i => left + i * (right-left) / (epochs.length-1);
      const y = v => bottom - (v-min) * (bottom-top) / (max-min);
      project = {x,y,top,bottom};
      indexFromX = px => Math.max(0,Math.min(epochs.length-1,Math.round((px-left) / (right-left) * (epochs.length-1))));
      svg.setAttribute('width', '100%');
      svg.setAttribute('height', h);
      svg.setAttribute('viewBox', `0 0 ${width} ${h}`);
      svg.setAttribute('aria-label', `${metric==='test'?'Test accuracy in percent':'Generalization gap in percentage points'} from epoch 10 to 100 for four dropout rates. Use the epoch slider to read the values.`);
      let markup = '';
      for (let tick=min; tick<=max; tick+=2) {
        markup += `<line x1="${left}" y1="${y(tick)}" x2="${right}" y2="${y(tick)}" stroke="#dce4e1"/>
          <text x="${left-8}" y="${y(tick)+4}" text-anchor="end">${tick}${metric==='test'?'%':' pp'}</text>`;
      }
      for (let i=0;i<epochs.length;i++) {
        if (compact && i > 0 && i % 2 === 0) continue;
        markup += `<text x="${x(i)}" y="${h-7}" text-anchor="middle">${epochs[i]}</text>`;
      }
      markup += values.map((series,r) => `<polyline fill="none" stroke="${colors[r]}" stroke-width="${r===3?3:2.35}" stroke-dasharray="${patterns[r]}" stroke-linecap="round" stroke-linejoin="round"
        points="${series.map((v,i) => x(i) + ',' + y(v[metric])).join(' ')}"/>`).join('');
      svg.innerHTML = markup + '<g class="st-cursor"></g>';
      inspect(epochs.indexOf(Number(range.value)),true);
    }

    for (const button of switchers) button.addEventListener('click', () => {
      metric = button.dataset.metric;
      for (const other of switchers) other.setAttribute('aria-pressed', other===button);
      draw();
    });
    picker.addEventListener('change', () => { calculate(); draw(); });
    range.addEventListener('input', () => inspect(epochs.indexOf(Number(range.value))));
    const point = e => inspect(indexFromX(e.clientX - svg.getBoundingClientRect().left));
    svg.addEventListener('pointermove', e => { if (e.pointerType==='mouse') point(e); });
    svg.addEventListener('click', point);
    calculate();
    draw();
    if (typeof ResizeObserver === 'function') new ResizeObserver(draw).observe(chart);
    else window.addEventListener('resize',draw);
  }
  const budgetRoot = document.getElementById('budgets-app');
  const curvesRoot = document.getElementById('curves-app');
  if (budgetRoot) setupBudgets(budgetRoot);
  if (curvesRoot) setupCurves(curvesRoot);
})();
