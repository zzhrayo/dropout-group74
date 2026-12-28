(() => {
  "use strict"
  const byId = name => document.getElementById(name)
  const reduce = matchMedia("(prefers-reduced-motion: reduce)")
  const menu = byId("menu")
  const nav = byId("main-links")
  const links = Array.from(nav.querySelectorAll("a"))
  const chapters = links.map(a => byId(a.hash.slice(1)))
  const meter = document.querySelector(".read-progress")
  const topBar = document.querySelector(".mast")
  function showMenu(open) {
    menu.setAttribute("aria-expanded", String(open))
    menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation")
    nav.dataset.open = String(open)
  }
  menu.onclick = () => showMenu(menu.getAttribute("aria-expanded") !== "true")
  document.addEventListener("click", e => { if (!menu.contains(e.target)) showMenu(false) })
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      showMenu(false)
      menu.focus()
    }
  })
  let pending = false
  function updateReading() {
    const y = Math.max(0, window.scrollY)
    const height = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    let selected = -1
    const top = topBar.offsetHeight + 80
    chapters.forEach((s,i) => { if (s.getBoundingClientRect().top <= top) selected = i })
    if (height-y <= 3) selected = chapters.length - 1
    links.forEach((a,i) => {
      if (i === selected) a.setAttribute("aria-current","location")
      else a.removeAttribute("aria-current")
    })
    meter.style.transform = "scaleX(" + Math.min(1,y/height) + ")"
    pending = false
  }
  function queueReading() {
    if (pending) return
    pending = true
    requestAnimationFrame(updateReading)
  }
  addEventListener("scroll", queueReading, {passive:true})
  addEventListener("resize", queueReading)
  addEventListener("load", queueReading)
  queueReading()
  const net = byId("net")
  const panel = byId("sampler")
  const slider = byId("rate")
  const example = byId("example-rate")
  const playback = byId("pause-play")
  const sample = byId("resample")
  const inputs = Array.from({length:6}, (_,i) => [62,49+i*40])
  const hidden = Array.from({length:10}, (_,i) => [280,23+i*28])
  const outputs = Array.from({length:3}, (_,i) => [498,96+i*53])
  let training = true
  let playing = !reduce.matches
  let visible = true
  let timeout
  let mask = [true,false,true,true,false,false,true,false,true,false]
  const line = (from, to, cls, extra="") =>
    '<path class="wire '+cls+'" d="M'+from.join(" ")+'L'+to.join(" ")+'" '+extra+'/>'
  function node([x,y],cls,r){
    const off = cls === "off"
    const glow = cls === "hot" ? "#c7f776" : cls === "end" ? "#fff5d3" : "#6adbbc"
    return '<g transform="translate('+x+' '+y+')">'+
      (off ? "" : '<circle r="'+(r+4.4)+'" fill="'+glow+'" opacity=".14"/>')+
      '<circle class="unit-'+cls+'" r="'+r+'"/>'+
      (off ? '<path class="cross" d="M-3.4-3.4 3.4 3.4M-3.4 3.4 3.4-3.4"/>' : "")+
      '</g>'
  }
  function draw() {
    const active = training ? mask : hidden.map(()=>true)
    let faded = "", lit = "", signals = "", dots = ""
    hidden.forEach((middle,i) => {
      const on = active[i]
      const wires = inputs.map(a=>[a,middle]).concat(outputs.map(a=>[middle,a]))
      for(const [a,b] of wires) {
        if (on) lit += line(a,b,"live")
        else faded += line(a,b,"sleep")
      }
      if (on && !reduce.matches) {
        const offset = (i % 3) * .35
        signals += line(inputs[(i*5+2)%6],middle,"flow",'pathLength="100" style="animation-delay:-'+offset+'s"')
        signals += line(middle,outputs[(i+1)%3],"flow",'pathLength="100" style="animation-delay:-'+(offset+1.3)+'s"')
      }
      dots += node(middle,on?"hot":"off",on?9.6:9)
    })
    dots += inputs.map(a=>node(a,"leaf",8.6)).join("") + outputs.map(a=>node(a,"end",10)).join("")
    net.innerHTML = faded + lit + signals + dots
    const count = active.filter(Boolean).length
    byId("active").textContent = count + " / 10 active"
    net.setAttribute("aria-label", (training?"Training":"Inference") +
      ". Six inputs, "+count+" of ten active hidden units and three outputs. "+count*9+
      " of 90 connections are active. Crosses mark dropped units.")
  }
  function resample(){
    const p = Number(slider.value) / 100
    mask = hidden.map(()=> Math.random() >= p)
    draw()
  }
  function schedule(){
    clearInterval(timeout)
    const run = playing && training && visible && !document.hidden
    panel.dataset.paused = String(!run)
    const text = !training ? "Animation paused during inference" : playing ? "Pause animation" : "Play animation"
    playback.title = text
    playback.setAttribute("aria-label",text)
    playback.querySelector("use").setAttribute("href",playing && training ? "#pause" : "#play")
    if(run) timeout = setInterval(resample,2600)
  }
  function setMode(train) {
    training = train
    byId("training").setAttribute("aria-pressed",String(train))
    byId("inference").setAttribute("aria-pressed",String(!train))
    slider.disabled = sample.disabled = playback.disabled = !train
    byId("pct").textContent = train ? slider.value+"%" : "Off"
    slider.style.setProperty("--level",train ? slider.value/90*100+"%" : "0%")
    slider.style.opacity = train ? "1" : ".38"
    schedule()
    draw()
  }
  function sync(value) {
    const p = Number(value)/100
    const q = 1-p
    for(const s of [slider,example]){
      s.value = value
      s.style.setProperty("--level",value/90*100+"%")
      s.setAttribute("aria-valuetext",value+" percent")
    }
    byId("pct").textContent = training? value+"%" : "Off"
    byId("example-pct").textContent = value+"%"
    byId("kept-value").textContent = (2/q).toFixed(2)
    byId("variance").textContent = (4*p/q).toFixed(2)
    byId("off-prob").textContent = value+"%"
    byId("on-prob").textContent = (100-value)+"%"
    byId("signal-viz").innerHTML = Array.from({length:20},(_,i)=>
      i < Number(value)/5 ? '<i class="muted"></i>' : '<i></i>').join("")
  }
  byId("training").onclick = () => setMode(true)
  byId("inference").onclick = () => setMode(false)
  playback.onclick = () => {playing=!playing; schedule()}
  sample.onclick = () => {resample(); schedule()}
  slider.oninput = example.oninput = e => {
    sync(e.target.value)
    if (!training) setMode(true)
    resample()
    schedule()
  }
  reduce.addEventListener("change",()=>{ playing=!reduce.matches; schedule(); draw() })
  document.addEventListener("visibilitychange",schedule)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(panel)
  sync(slider.value)
  draw()
  schedule()
  for(const button of document.querySelectorAll("[data-copy]")){
    const content = byId(button.dataset.copy)
    const status = button.querySelector("span")
    button.onclick = async () => {
      let success = false
      try {
        await navigator.clipboard.writeText(content.textContent)
        success = true
      } catch {
        const selection = getSelection()
        const range = document.createRange()
        range.selectNodeContents(content)
        selection.removeAllRanges()
        selection.addRange(range)
        try { success = document.execCommand("copy") } catch {}
        if (success) selection.removeAllRanges()
      }
      status.textContent = success ? "Copied" : "Select and copy"
      setTimeout(()=>{status.textContent="Copy"},2200)
    }
  }
  const aliases = {"#study":"learning","#scale":"experiments","#overview":"intro"}
  function restoreFragment(){
    const id = aliases[location.hash]
    if(id) byId(id).scrollIntoView()
  }
  addEventListener("hashchange",restoreFragment)
  addEventListener("load",restoreFragment)
})()
