(() => {
  "use strict"
  const byId = id => document.getElementById(id)
  const section = byId("video")
  const video = byId("film-player")
  const watch = byId("watch-video")
  const status = byId("film-status")
  const film = window.DROPOUT_FILM
  // Separate file:// URLs can have opaque origins, so a download attribute may be ignored.
  const fileLink = section.querySelector(".film-download")
  if(location.protocol === "file:"){
    fileLink.title = "Open the MP4 in a new tab. Use the player menu to save a copy."
    fileLink.addEventListener("click",() => video.pause())
  }else{
    fileLink.querySelector("span").textContent = "Download MP4"
    fileLink.querySelector("use").setAttribute("href","#download")
    fileLink.download = "Dropout-Group74.mp4"
    fileLink.removeAttribute("target")
  }
  const format = seconds => Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2,"0")
  const showMessage = text => {
    status.hidden = !text
    status.textContent = text
  }
  function mediaError(){
    showMessage("The video could not load. Try opening the MP4 in a media player or read the transcript below.")
  }
  video.addEventListener("error",mediaError)
  video.addEventListener("playing",() => showMessage(""))
  if(video.error) mediaError()

  // A chapter can be selected before the first video byte has loaded.
  let pendingStart = null
  video.addEventListener("loadedmetadata",() => {
    if(pendingStart !== null){
      video.currentTime = pendingStart
      pendingStart = null
    }
  })
  function play(start) {
    if(video.error) video.load()
    if(start !== undefined){
      if(video.readyState === 0) pendingStart = start
      else video.currentTime = start
    }
    const ready = video.play()
    if(ready) ready.catch(err => {
      if(err.name === "NotAllowedError") showMessage("Press play on the video to start watching.")
      else if(err.name !== "AbortError") mediaError()
    })
  }
  const screenTop = () => document.querySelector(".mast").offsetHeight + 12
  const centerVideo = () => video.scrollIntoView({block:"center"})
  watch.addEventListener("click",event => {
    if(event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
    // Leave room for the controls in short desktop and phone landscape views.
    const lowerEdge = video.getBoundingClientRect().bottom - section.getBoundingClientRect().top
    if(lowerEdge + screenTop() > innerHeight){
      event.preventDefault()
      centerVideo()
    }
    play()
    requestAnimationFrame(() => video.focus({preventScroll:true}))
  })
  if(!film || !Array.isArray(film.chapters) || !film.chapters.length) return
  const list = byId("film-chapters")
  const script = byId("film-script")
  const clock = byId("film-clock")
  byId("film-duration").textContent = format(Math.round(film.duration))
  const create = (type,text) => {
    const node = document.createElement(type)
    if(text !== undefined) node.textContent = text
    return node
  }
  function seekButton(chapter){
    const button = create("button")
    const time = create("span",format(chapter.start))
    button.type = "button"
    time.className = "mono"
    button.append(time,create("span",chapter.title))
    button.setAttribute("aria-label","Play " + chapter.title + " at " + time.textContent)
    button.addEventListener("click",() => {
      play(chapter.start)
      const bounds = video.getBoundingClientRect()
      if(bounds.top < screenTop() - 2 || bounds.bottom > innerHeight){
        centerVideo()
        video.focus({preventScroll:true})
      }
    })
    return button
  }
  const buttons = film.chapters.map(chapter => {
    const item = create("li")
    const button = seekButton(chapter)
    item.append(button)
    list.append(item)
    const paragraph = create("div")
    paragraph.append(seekButton(chapter),create("p",chapter.text))
    script.append(paragraph)
    return button
  })
  let current = -1
  function highlight(){
    const t = video.currentTime
    clock.textContent = format(video.ended ? Math.round(video.duration) : t)
    let next = 0
    for(let i = 1; i < buttons.length; i++){
      if(film.chapters[i].start > t + .001) break
      next = i
    }
    if(next !== current){
      if(current >= 0) buttons[current].removeAttribute("aria-current")
      buttons[next].setAttribute("aria-current","time")
      current = next
    }
  }
  video.addEventListener("timeupdate",highlight)
  video.addEventListener("seeking",highlight)
  video.addEventListener("ended",highlight)
  video.addEventListener("loadedmetadata",highlight)
  highlight()
  section.querySelector(".film-index").hidden = false
  byId("film-transcript").hidden = false
  section.classList.add("has-chapters")
})()
