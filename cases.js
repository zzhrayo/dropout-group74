;(function cases(){
  "use strict"
  // Each sample stores four blocks of five predictions, ordered by rate then seed.
  const rates = [0, 0.2, 0.5, 0.8]
  const seeds = [0, 1, 2, 3, 4]
  const digits = Array.from({length:10}, (_, i) => i)
  const count = n => n.toLocaleString("en-US")
  const signed = n => (n < 0 ? "−" : n > 0 ? "+" : "") + Math.abs(n).toFixed(2)
  const predict = (i, r, s) => Number(samples[i][2][5 * r + s])
  const g = document.getElementById("gallery-app")
  const e = document.getElementById("errors-app")
  const get = id => document.getElementById("cs-" + id)
  const chevron = direction => `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="${direction < 0 ? "M12.5 4l-6 6 6 6" : "M7.5 4l6 6-6 6"}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"/></svg>`
  const controls = (name, all) => `<div class="cs-controls">
    <label>Dropout rate <select id="cs-${name}-rate" aria-label="${name === 'gallery' ? 'Gallery' : 'Matrix'} dropout rate">
      ${[1,2,3].map(i => `<option value="${rates[i]}" ${i===3 ? "selected" : ""}>${rates[i]}</option>`).join("")}
    </select></label>
    <label>Run <select id="cs-${name}-seed" aria-label="${name === 'gallery' ? 'Gallery' : 'Matrix'} seed">
     ${all ? '<option value="-1">All seeds</option>' : ""}
     ${seeds.map(i => `<option value="${i}">Seed ${i}</option>`).join("")}
    </select></label>
  </div>`
  const read = name => ({
    rate: rates.indexOf(Number(get(name+"-rate").value)),
    seed: Number(get(name+"-seed").value)
  })
  function paint(canvas, index) {
    canvas.width = canvas.height = 8
    const pen = canvas.getContext("2d")
    const pixels = samples[index][1]
    for (let i=0; i<64; i++) {
      pen.fillStyle = `rgba(199,247,118,${parseInt(pixels[i],17)/16})`
      pen.fillRect(i%8, i>>3, 1, 1)
    }
  }

  // Paired gallery. The two correctness bits determine each mutually exclusive group.
  const categories = ["Both wrong", "Corrected", "New errors", "Both correct"]
  const classify = (index, rate, seed) =>
    2 * (predict(index,0,seed) === samples[index][0]) + (predict(index,rate,seed) === samples[index][0])
  let selectedGroup = 1, cursor = 0, groups, perPage
  g.innerHTML = `
    <div class="cs-toolbar">
      <span class="cs-meta">300 training images <span>·</span> Epoch 100</span>
      ${controls("gallery", false)}
    </div>
    <div class="cs-filters" role="group" aria-label="Prediction outcome">
      ${[1,2,0,3].map(i => `<button type="button" data-group="${i}">${categories[i]} <span></span></button>`).join("")}
    </div>
    <div class="cs-predictions" aria-live="polite" aria-atomic="true">
      <div><div class="cs-pred-label">Input <span>8 × 8</span></div>
        <div class="cs-display"><div class="cs-frame"><canvas id="cs-image" aria-hidden="true"></canvas></div></div>
        <span id="cs-truth"></span>
      </div>
      ${["Baseline","Dropout"].map((title,i) => `<div><div class="cs-pred-label">${title} <span id="cs-label-${i}">p = 0</span></div>
         <div class="cs-display" id="cs-value-${i}"></div>
         <span id="cs-check-${i}"></span>
       </div>`).join("")}
    </div>
    <div class="cs-film">
      <button type="button" class="cs-nav" id="cs-prev" aria-label="Previous image">${chevron(-1)}</button>
      <div id="cs-thumbs" role="group" aria-label="Test images in this group"></div>
      <button type="button" class="cs-nav" id="cs-next" aria-label="Next image">${chevron(1)}</button>
    </div>
    <div class="cs-index"><span id="cs-number"></span><span id="cs-position"></span></div>
    <div class="cs-net" id="cs-net" aria-live="polite"></div>
  `
  const filters = [...g.querySelectorAll("[data-group]")]
  const pageSize = () => parseInt(getComputedStyle(g).getPropertyValue("--cs-thumb-count"), 10) || 12
  function showImage(position) {
    const {rate, seed} = read("gallery")
    const list = groups[selectedGroup]
    cursor = (position+list.length) % list.length
    const index = list[cursor], truth = samples[index][0]
    paint(get("image"), index)
    get("truth").textContent = `True digit ${truth}`
    get("label-1").textContent = `p = ${rates[rate]}`
    ;[0,rate].forEach((r,k) => {
      const digit = predict(index,r,seed), correct = digit === truth
      get("value-"+k).textContent = digit
      get("value-"+k).parentElement.dataset.correct = String(correct)
      get("check-"+k).textContent = correct ? "✓ Correct" : "✕ Wrong"
    })
    get("number").textContent = `Test image #${index+1}`
    get("position").textContent = `${count(cursor+1)} of ${count(list.length)}`
    get("prev").disabled = get("next").disabled = list.length < 2
    perPage = pageSize()
    const start = Math.floor(cursor/perPage)*perPage
    const strip = get("thumbs")
    const hadFocus = strip.contains(document.activeElement)
    strip.replaceChildren()
    list.slice(start,start+perPage).forEach((item,i) => {
      const button = document.createElement("button")
      button.type = "button"
      button.setAttribute("aria-label",`Test image ${item+1}, true digit ${samples[item][0]}`)
      button.setAttribute("aria-pressed",String(start+i === cursor))
      const canvas = document.createElement("canvas")
      canvas.setAttribute("aria-hidden","true")
      paint(canvas,item)
      button.append(canvas)
      button.addEventListener("click", () => showImage(start+i))
      strip.append(button)
    })
    if (hadFocus) strip.querySelector('[aria-pressed="true"]').focus({preventScroll:true})
  }
  function regroup(category, imageIndex) {
    const {rate, seed} = read("gallery")
    groups = [[],[],[],[]]
    samples.forEach((_,i) => groups[classify(i,rate,seed)].push(i))
    selectedGroup = groups[category].length ? category : groups.findIndex(list => list.length)
    for (const button of filters) {
      const k = Number(button.dataset.group)
      button.querySelector("span").textContent = count(groups[k].length)
      button.disabled = !groups[k].length
      button.setAttribute("aria-pressed",String(k === selectedGroup))
    }
    const delta = groups[1].length - groups[2].length
    get("net").innerHTML = `<span><strong>${groups[1].length}</strong> corrected <span class="cs-minus">−</span> <strong>${groups[2].length}</strong> new errors
      <span class="cs-minus">=</span> <strong>${delta > 0 ? "+" : ""}${delta}</strong> net</span>
      <span>Accuracy change <strong>${signed(delta*100/samples.length)} pp</strong> on ${count(samples.length)} images</span>`
    showImage(Math.max(0,groups[selectedGroup].indexOf(imageIndex)))
  }
  for (const button of filters) button.addEventListener("click", () => regroup(Number(button.dataset.group)))
  for (const select of g.querySelectorAll("select")) select.addEventListener("change", () => regroup(selectedGroup))
  get("prev").addEventListener("click", () => showImage(cursor-1))
  get("next").addEventListener("click", () => showImage(cursor+1))
  get("thumbs").addEventListener("keydown", event => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
    event.preventDefault()
    showImage(cursor+(event.key === "ArrowRight" ? 1 : -1))
  })
  window.addEventListener("resize", () => {
    if (pageSize() !== perPage) showImage(cursor)
  })
  regroup(1)

  // Class-level analysis. Counts pool predictions, never distinct test images.
  let truth = 8, prediction = 1, view = "count", itemsPage = 0
  let cells, base, totals, seedList, examples
  const pageLength = 8
  e.innerHTML = `
    <div class="cs-toolbar">
      ${controls("matrix",true)}
      <div class="cs-switch" role="group" aria-label="Confusion matrix units">
        <button type="button" data-view="count" aria-pressed="true">Counts</button>
        <button type="button" data-view="percent" aria-pressed="false">Row %</button>
      </div>
    </div>
    <div class="cs-matrix-wrap">
      <div class="cs-chart">
        <div class="cs-axis cs-x">Predicted digit</div>
        <div class="cs-axis cs-y">True digit</div>
        <div id="cs-matrix" role="group" aria-label="Confusion matrix. Use the arrow keys to move between cells."></div>
        <div class="cs-key">
          <span>Correct</span><span>Misclassified</span>
          <span>Separate color scales</span>
        </div>
      </div>
      <div class="cs-inspector">
        <div id="cs-cell-detail" aria-live="polite" aria-atomic="true"></div>
        <div id="cs-examples"></div>
        <div class="cs-example-footer">
          <span id="cs-example-count"></span>
          <button type="button" class="cs-nav" id="cs-back" aria-label="Previous matching images">${chevron(-1)}</button>
          <button type="button" class="cs-nav" id="cs-forward" aria-label="Next matching images">${chevron(1)}</button>
        </div>
        <p class="cs-how" id="cs-how"></p>
      </div>
    </div>
    <p id="cs-sampling"></p>
    <div class="cs-summary"><p id="cs-recall-summary"></p><a href="#gallery" id="cs-new">Browse new errors <span aria-hidden="true">↗</span></a></div>
    <details class="cs-table">
      <summary>Recall by digit and most frequent mistakes</summary>
      <p>Recall is the fraction of a digit’s images classified correctly. Change is measured in percentage points (pp). The last column shows the most common wrong prediction with dropout and its count.</p>
      <table>
        <thead><tr><th>Digit</th><th>Base %</th><th id="cs-rec-rate"></th><th>Δ pp</th><th>Top error (n)</th></tr></thead>
        <tbody id="cs-recall"></tbody>
      </table>
    </details>`
  const grid = get("matrix")
  const ncell = (y,d) => get(`m-${y}-${d}`)
  grid.innerHTML = '<span></span>' + digits.map(d => `<span id="cs-col-${d}">${d}</span>`).join("") +
    digits.map(y => `<span id="cs-row-${y}">${y}</span>`+digits.map(d =>
      `<button type="button" id="cs-m-${y}-${d}" data-y="${y}" data-d="${d}" tabindex="-1"></button>`
    ).join("")).join("")
  function drawGrid() {
    // The off-diagonal scale saturates at a tenth of a row, the diagonal at 100%.
    for (const y of digits) for (const d of digits) {
      const cell = ncell(y,d), n = cells[y][d], ratio = n/totals[y]
      cell.textContent = view==="percent" && n ? (100*ratio).toFixed(ratio === 1 ? 0 : 1) : n
      cell.setAttribute("aria-label",`True ${y}, predicted ${d}. ${n} of ${totals[y]} predictions, ${(100*ratio).toFixed(2)} percent.`)
      cell.dataset.kind = y===d ? "hit" : n ? "miss" : "zero"
      cell.style.setProperty("--cs-strength", y===d ? ratio.toFixed(3) : (.07+.52*Math.min(1,ratio*10)).toFixed(3))
    }
  }
  function navigateGallery(imageIndex, seed) {
    const {rate} = read("matrix")
    get("gallery-rate").value = String(rates[rate])
    get("gallery-seed").value = String(seed)
    regroup(imageIndex === undefined ? 2 : classify(imageIndex,rate,seed), imageIndex)
  }
  get("new").addEventListener("click", () => {
    const s = read("matrix").seed
    navigateGallery(undefined,s < 0 ? read("gallery").seed : s)
  })
  function drawExamples() {
    const start = itemsPage * pageLength
    const slice = examples.slice(start,start+pageLength)
    const area = get("examples")
    area.replaceChildren()
    for (const [index,s] of slice) {
      const a = document.createElement("a")
      a.href = "#gallery"
      a.setAttribute("aria-label",`Inspect test image ${index+1} at seed ${s} in the prediction gallery`)
      const canvas = document.createElement("canvas")
      canvas.setAttribute("aria-hidden","true")
      paint(canvas,index)
      a.append(canvas)
      a.addEventListener("click", () => navigateGallery(index,s))
      area.append(a)
    }
    if (!slice.length) {
      const shortcut = document.createElement("button")
      const d = topErrors(truth)[0] ?? truth
      shortcut.type = "button"
      shortcut.textContent = `Inspect ${truth} → ${d} instead`
      shortcut.addEventListener("click", () => {
        selectCell(truth,d)
        ncell(truth,d).focus({preventScroll:true})
      })
      area.append(shortcut)
    }
    get("back").disabled = itemsPage===0
    get("forward").disabled = start+pageLength>=examples.length
    get("example-count").textContent = examples.length===1 ? "1 matching image" :
      slice.length ? `${start+1}–${start+slice.length} of ${examples.length} images` : "No matching images"
    get("how").textContent = !slice.length ? "No image received this prediction." :
      seedList.length===1 ? "Choose a digit image to compare both models in the gallery." :
      "Each image appears once. Choose one to compare both models at its first matching seed."
  }
  function topErrors(y) {
    const maximum = Math.max(...cells[y].map((n,d) => y===d ? 0 : n))
    return maximum ? digits.filter(d => d !== y && cells[y][d]===maximum) : []
  }
  function selectCell(y,d) {
    ncell(truth,prediction).setAttribute("aria-pressed","false")
    ncell(truth,prediction).tabIndex = -1
    get("col-"+prediction).classList.remove("cs-selected")
    get("row-"+truth).classList.remove("cs-selected")
    truth = y
    prediction = d
    get("col-"+d).classList.add("cs-selected")
    get("row-"+y).classList.add("cs-selected")
    ncell(y,d).setAttribute("aria-pressed","true")
    ncell(y,d).tabIndex = 0
    const {rate} = read("matrix")
    const n = cells[y][d], b = base[y][d], t = totals[y]
    get("cell-detail").innerHTML = `
      <div class="cs-pair">
        <div><span>True</span><strong>${y}</strong></div>
        <svg width="42" height="26" viewBox="0 0 42 26" aria-hidden="true"><path d="M1 13h38m-11-11 11 11-11 11" stroke="currentColor" stroke-width="2" fill="none"/></svg>
        <div><span>Predicted</span><strong style="color:var(${y===d ? '--teal' : '--rust'})">${d}</strong></div>
      </div>
      <div class="cs-cell-line"><span>Dropout · ${rates[rate]}</span><strong>${n} / ${t}</strong><strong>${(100*n/t).toFixed(2)}%</strong></div>
      <div class="cs-cell-line"><span>Baseline</span><span>${b} / ${t}</span><span>${(100*b/t).toFixed(2)}%</span></div>`
    examples = []
    samples.forEach(([label],i) => {
      if (label !== y) return
      const seed = seedList.find(s => predict(i,rate,s)===d)
      if (seed !== undefined) examples.push([i,seed])
    })
    itemsPage = 0
    drawExamples()
  }
  function recall(rate) {
    get("rec-rate").textContent = `p = ${rates[rate]} (%)`
    const deltas = digits.map(y => 100*(cells[y][y]-base[y][y])/totals[y])
    get("recall").innerHTML = digits.map(y => {
      const top = topErrors(y), delta = deltas[y]
      const text = top.length ? `${top.join(" / ")} (${cells[y][top[0]]})` : "—"
      return `<tr><th scope="row">${y}</th>
        <td>${(100*base[y][y]/totals[y]).toFixed(2)}</td>
        <td>${(100*cells[y][y]/totals[y]).toFixed(2)}</td>
        <td><span class="cs-shift" style="--cs-signed:${delta<0 ? 'var(--rust)' : 'var(--teal)'}">${signed(delta)}</span></td>
        <td>${text}</td></tr>`
    }).join("")
    const best = deltas.indexOf(Math.max(...deltas))
    const worst = deltas.indexOf(Math.min(...deltas))
    get("recall-summary").innerHTML = `Recall change with p = ${rates[rate]} vs. baseline
      <span>Digit ${best} <strong>${signed(deltas[best])} pp</strong></span>
      <span>Digit ${worst} <strong>${signed(deltas[worst])} pp</strong></span>`
  }
  function rebuild() {
    const {rate,seed} = read("matrix")
    seedList = seed<0 ? seeds : [seed]
    cells = digits.map(() => Array(10).fill(0))
    base = digits.map(() => Array(10).fill(0))
    totals = Array(10).fill(0)
    samples.forEach(([y],i) => {
      for (const s of seedList) {
        cells[y][predict(i,rate,s)]++
        base[y][predict(i,0,s)]++
        totals[y]++
      }
    })
    get("sampling").textContent = "300 training images · Epoch 100 · " + (seed<0 ?
      `${count(samples.length * seeds.length)} predictions on ${count(samples.length)} test images. Each image contributes once per seed, so the five predictions are correlated.` :
      `Seed ${seed} · ${count(samples.length)} predictions on ${count(samples.length)} test images.`)
    drawGrid()
    selectCell(truth,prediction)
    recall(rate)
  }
  get("back").addEventListener("click", () => { itemsPage--; drawExamples() })
  get("forward").addEventListener("click", () => { itemsPage++; drawExamples() })
  grid.addEventListener("click", event => {
    const button = event.target.closest("button")
    if (button) selectCell(Number(button.dataset.y),Number(button.dataset.d))
  })
  grid.addEventListener("keydown", event => {
    const moves = { ArrowLeft:[0,-1], ArrowRight:[0,1], ArrowUp:[-1,0], ArrowDown:[1,0] }
    if (!Object.hasOwn(moves,event.key)) return
    event.preventDefault()
    const [dy,dx] = moves[event.key]
    const y = truth+dy, d = prediction+dx
    if (!digits.includes(y) || !digits.includes(d)) return
    selectCell(y,d)
    ncell(y,d).focus()
  })
  for (const select of e.querySelectorAll("select")) select.addEventListener("change",rebuild)
  const switches = e.querySelectorAll("[data-view]")
  for (const button of switches) button.addEventListener("click", () => {
    view = button.dataset.view
    for (const b of switches) b.setAttribute("aria-pressed",String(b===button))
    drawGrid()
  })
  rebuild()
})()

