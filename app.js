import { prepareLines } from "./siya-lines.js?v=b818a758f8fb";
// An older landing document may still load the unversioned module during rollout.
if(!document.getElementById("practiceBreak")){
  const fresh=new URL(location.href);
  if(!fresh.searchParams.has("refreshBuild")){
    fresh.searchParams.set("refreshBuild","1");
    location.replace(fresh);
  }else{
    document.getElementById("notice").textContent="Refresh this page for the latest version.";
  }
  await new Promise(()=>{});
}
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const icon = (n) =>
  '<svg aria-hidden="true" class="icon"><use href="assets/icons.svg#' +
  n +
  '"/></svg>';
all("[data-i]").forEach((e) => (e.outerHTML = icon(e.dataset.i)));
const esc = (t) =>
  String(t ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const time = (n) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
let timer;
function notify(s) {
  $("#notice").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#notice").textContent = ""), 3500);
}
// The guest shelf lives only for this tab. Account shelves are scoped by Cognito subject.
const accessKey="x.web.access";
let readerAccount;
try {
  const saved=JSON.parse(sessionStorage.getItem(accessKey));
  if(saved?.until>Date.now() && saved.subject && saved.token)readerAccount=saved;
  else sessionStorage.removeItem(accessKey);
} catch {}
const shelfKey=k=>(readerAccount?"px.member."+readerAccount.subject+".":"px.visit.")+k;
function shelfStore(){return readerAccount?localStorage:sessionStorage}
function save(k, v) {
  try {
    shelfStore().setItem(shelfKey(k), JSON.stringify(v));
  } catch {
    notify("Storage is unavailable. Progress lasts for this visit.");
  }
}
function load(k, d) {
  try {
    return JSON.parse(shelfStore().getItem(shelfKey(k))) ?? d;
  } catch {
    return d;
  }
}
const ambient = $("#ambient");
ambient.volume = 0.25;
function musicUI() {
  all("[data-music]").forEach((b) => {
    b.innerHTML = icon(ambient.paused ? "VolumeX" : "Volume2");
    b.setAttribute(
      "aria-label",
      ambient.paused ? "Turn on ambient music" : "Mute ambient music",
    );
    b.setAttribute("aria-pressed", String(!ambient.paused));
  });
}
ambient.onplay = ambient.onpause = musicUI;
all("[data-music]").forEach(
  (b) =>
    (b.onclick = () =>
      ambient.paused
        ? ambient.play().catch(() => notify("Audio unavailable. Please retry."))
        : ambient.pause()),
);
$("#menu").onclick = () =>
  $("#menu").setAttribute(
    "aria-expanded",
    String($("#links").classList.toggle("open")),
  );
all("nav a").forEach(
  (a) =>
    (a.onclick = () => {
      $("#links").classList.remove("open");
      $("#menu").setAttribute("aria-expanded", "false");
    }),
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("#links").classList.contains("open"))
    $("#menu").click();
});
const petals = (n, a, op) =>
  Array.from(
    { length: n },
    (_, i) =>
      '<path transform="rotate(' +
      ((360 * i) / n + a) +
      ')" opacity="' +
      op +
      '" d="M0 12Q-52 -30 0 -97 Q52 -30 0 12Z" fill="url(#petal)" stroke="#ffecd6" stroke-width=".55"/>',
  ).join("");
$("#flower").innerHTML =
  '<svg viewBox="-108 -108 216 216" aria-hidden="true"><defs><linearGradient id="petal" x2="0" y2="1"><stop stop-color="#fff5d9"/><stop offset=".21" stop-color="#ffbb87"/><stop offset=".54" stop-color="#ff808e" stop-opacity=".5"/><stop offset=".81" stop-color="#be508c" stop-opacity=".3"/><stop offset="1" stop-color="#ffd285"/></linearGradient><radialGradient id="light"><stop stop-color="#fff"/><stop offset=".3" stop-color="#ffebad"/><stop offset="1" stop-color="#ffc96b" stop-opacity="0"/></radialGradient></defs>' +
  petals(16, 0, 0.72) +
  '<g transform="scale(.78)">' +
  petals(16, 11.25, 0.88) +
  '</g><g transform="scale(.52)">' +
  petals(12, 0, 0.86) +
  '</g><g transform="scale(.33)">' +
  petals(9, 19, 0.98) +
  '</g><circle r="31" fill="url(#light)"/></svg>';
$("#stars").innerHTML = Array.from(
  { length: 95 },
  (_, i) =>
    '<b style="top:' +
    ((i * 37.27) % 100) +
    "%;left:" +
    ((i * 53.83) % 100) +
    "%;animation-delay:-" +
    (i % 9) * 0.56 +
    "s;scale:" +
    ((i % 5) + 1) / 4 +
    '"></b>',
).join("");
const sessions = [
  ["Quiet minute", 60, 4, 6],
  ["Gentle breathing", 120, 5, 5],
  ["Stillness", 180, 0, 0],
];
let mode = 0,
  elapsed = 0,
  started = 0,
  frame = 0,
  running = false;
let lastTick;
function show() {
  const [name, length, inhale, exhale] = sessions[mode],
    t = elapsed % 10;
  let phase = t < inhale,
    over = elapsed >= length;
  const tick = mode + ":" + Math.floor(elapsed) + ":" + over;
  if (tick !== lastTick) {
    lastTick = tick;
    $("#session").textContent = name;
    if(practiceBreak?.open)backToChat.textContent=over?"Practice complete · Return to Tara":"Return to Tara";
    $("#elapsed").textContent = time(elapsed);
    $("#duration").textContent = time(length);
    $("#phone progress").max = length;
    $("#phone progress").value = elapsed;
    $("#instruction").textContent = over
      ? "Well done"
      : !inhale
        ? "Be still"
        : phase
          ? "Breathe in"
          : "Breathe out";
    const remaining = Math.ceil(phase ? inhale - t : 10 - t);
    $("#counter").textContent = over
      ? "Practice complete"
      : !inhale
        ? "Take a quiet moment"
        : remaining + " second" + (remaining === 1 ? "" : "s");
  }
  const k = !inhale ? 0 : phase ? t / inhale : (10 - t) / exhale;
  $("#flower").style.setProperty(
    "--scale",
    !inhale || over || (!elapsed && !running)
      ? 1
      : 0.68 + (0.32 * (1 - Math.cos(Math.PI * k))) / 2,
  );
}
function update() {
  elapsed = Math.min((performance.now() - started) / 1000, sessions[mode][1]);
  show();
  if (elapsed >= sessions[mode][1]) {
    stop();
    ambient.pause();
    return;
  }
  frame = requestAnimationFrame(update);
}
function stop() {
  cancelAnimationFrame(frame);
  running = false;
  $("#toggle").innerHTML = icon(
    elapsed >= sessions[mode][1] ? "RotateCcw" : "Play",
  );
  $("#toggle").setAttribute(
    "aria-label",
    elapsed>=sessions[mode][1]?"Restart practice":elapsed?"Resume practice":"Start practice",
  );
}
function play() {
  if (running) return stop();
  if (elapsed >= sessions[mode][1]) elapsed = 0;
  running = true;
  $("#toggle").innerHTML = icon("Pause");
  $("#toggle").setAttribute("aria-label", "Pause practice");
  started = performance.now() - elapsed * 1000;
  update();
}
function choose(n) {
  stop();
  mode = (n + 3) % 3;
  all("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.mode===mode)));
  elapsed = 0;
  show();
  stop();
}
// Reuse the player so there is only one clock, even when Tara opens over a reader.
const practiceBreak=$("#practiceBreak");
const practiceStage=$("#practice .stage");
const backToChat=$("#returnChat");
function endPracticeBreak(){
  stop();
  ambient.pause();
  practiceStage.append($("#phone"));
}
$("#talk").addEventListener("practicebreak",()=>{
  if(practiceBreak.open)return;
  practiceBreak.prepend($("#phone"));
  choose(0);
  practiceBreak.showModal();
  play();
  backToChat.focus({preventScroll:true});
});
backToChat.onclick=()=>practiceBreak.close();
practiceBreak.onclose=()=>{
  if(practiceBreak.open)return;
  endPracticeBreak();
  if($("#talk").open)$("#ask").focus({preventScroll:true});
};
function focusPractice(n) {
  if(sheet.open && location.hash.startsWith("#listen/")){
    const afterReader=()=>focusPractice(n);
    if(history.state?.reader)window.addEventListener("hashchange",afterReader,{once:true});
    else sheet.addEventListener("close",afterReader,{once:true});
    sheet.close();
    return;
  }
  if (location.hash!=="#practice") {
    history.pushState(null, "", "#practice");
    setView();
  }
  choose(n);
  $("#phone").scrollIntoView({ block: "center" });
  play();
  $("#toggle").focus({ preventScroll: true });
}
$("#next").onclick = () => {const resume=running;choose(mode + 1);if(resume)play()};
$("#previous").onclick = () => {const resume=running;choose(mode - 1);if(resume)play()};
$("#reset").onclick = () => {const resume=running;choose(mode);if(resume)play()};
$("#toggle").onclick = play;

all("[data-mode]").forEach(
  (b) => (b.onclick = () => focusPractice(+b.dataset.mode)),
);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stop();
    ambient.pause();
    voice.pause();
  }
});
show();
const sheet = $("#sheet"),
  content = $("#content");
let voice = new Audio(),progressOwner;
let replayClip=null;
let chapter,
  index = 0,
  view = "hindi",
  playing = false,
  revision = 0,
  ahead = null,
  follow;
let remember = () => {};
window.addEventListener("pagehide", () => remember());
// Static hosts can ignore Range. A complete local object URL supports seeking
// and accurate resume without retaining any audio after the reader closes.
const clipState=new WeakMap();
function loadClip(file,defer=false){
  const audio=new Audio(), controller=new AbortController();
  const state={file,controller,disposed:false};
  clipState.set(audio,state);
  audio.preload="auto";
  // If the static host stalls, let the browser try its native audio path.
  state.start=()=>{
    if(state.ready||state.disposed)return state.ready;
    const deadline=setTimeout(()=>controller.abort(),15000);
    return state.ready=fetch("audio/"+file,{signal:controller.signal})
    .then(r=>{
      if(!r.ok)throw Error("Clip unavailable");
      return r.blob();
    })
    .then(bytes=>{
      if(state.disposed)return;
      if(!bytes.size)throw Error("Empty clip");
      state.url=URL.createObjectURL(bytes);
      audio.src=state.url;
    }).catch(()=>{
      if(!state.disposed)audio.src="audio/"+file;
    }).finally(()=>clearTimeout(deadline));
  };
  if(!defer)state.start();
  return audio;
}
function releaseClip(audio){
  const state=clipState.get(audio);
  if(state)state.disposed=true;
  state?.controller.abort();
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  if(state?.url)URL.revokeObjectURL(state.url);
  clipState.delete(audio);
}
function clearAudio() {
  stopReplay();
  remember();
  remember = () => {};
  playing = false;
  voice.onplaying =
    voice.onpause =
    voice.onended =
    voice.ontimeupdate =
    voice.onerror =
    voice.onloadedmetadata =
      null;
  releaseClip(voice);
  if(ahead)releaseClip(ahead);
  ahead=null;
  follow=null;
}
const readSizes=[16,18,20,22,24];
let sizeIndex=readSizes.indexOf(load("readingSize",18));
if(sizeIndex<0)sizeIndex=1;
function setSize(delta=0){
  sizeIndex=Math.max(0,Math.min(readSizes.length-1,sizeIndex+delta));
  const size=readSizes[sizeIndex];
  sheet.style.setProperty("--readSize",size+"px");
  $("#readScale").textContent=size+" px";
  $("#readLess").disabled=sizeIndex===0;
  $("#readMore").disabled=sizeIndex===readSizes.length-1;
  if(delta)save("readingSize",size);
}
$("#readLess").onclick=()=>setSize(-1);
$("#readMore").onclick=()=>setSize(1);
setSize();
function turnPage(el){
  if(!el||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  el.getAnimations().forEach(a=>a.cancel());
  el.animate([{opacity:.4,transform:"translateY(5px)"},{opacity:1,transform:"none"}],{duration:240,easing:"ease-out"});
}
function modal(html) {
  stop();
  ambient.pause();
  content.innerHTML = html;
  $("#readSize").hidden=!content.querySelector(".study>p,.passage,#verseBody");
  if (!sheet.open) sheet.showModal();
  else turnPage(content);
  sheet.scrollTop = 0;
}
sheet.querySelector(".close").onclick = () => sheet.close();
sheet.onclick = (e) => {
  if (e.target === sheet) sheet.close();
};
sheet.onclose = () => {
  if (sheet.open) return;
  if (location.hash.startsWith("#listen/")) {
    if(history.state?.reader) history.back();
    else {
      history.replaceState(null, "", returnUrl);
      setView();
    }
  }

  revision++;
  clearAudio();
  chapter = null;
  showResume();
};
const heading = (t) => '<div class="eyebrow"><span></span>' + t + "</div>";
$("#details").onclick = () =>
  modal(
    heading("Project X") +
      '<h2>Reading and listening</h2><p>Look up a question, a character or a teaching. Read in Hindi or English and bring the passage into a conversation with Tara. The reader works without an AI call. The Ramayana follows the Sanskrit scene by scene. Each Hindi retelling has a verse range. The narrator’s explanations and the original Sanskrit are kept separate.</p><p>Siya is a synthetic voice from ElevenLabs. The recordings are prepared once and replayed without generating new speech. Newer chapters include sentence timings. Each of the 880 questions points back to something you heard.</p><p>The 176 chapters cover Bala Kanda and the first 100 sargas of Ayodhya Kanda. This edition is a work in progress.</p><a href="listen/" target="_blank" rel="noopener">Open the two-chapter reader ↗</a>',
  );
$("#sources").onclick = () =>
  modal(
    heading("Sources & credits") +
      '<h2>Paintings</h2><p>The Cleveland Museum of Art · Open Access (CC0)</p>'+paintings.map(item=>"<p>"+museumLink(item)+"</p>").join("")+
      '<h2>Reading notes</h2><p>Bhagavad Gita, Annie Besant, fourth edition, 1922. Sanskrit and English transcribed by <a href="https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)">English Wikisource contributors</a>. Adapted with footnotes omitted, line breaks joined, verse numbering aligned and generated transliteration under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. This edition includes Arjuna’s opening question at 13.1. The four daily applications are Project X reflections.</p><p>Ramayana. Adapted Devanagari text from Oliver Hellwig’s <a href="https://github.com/OliverHellwig/sanskrit">Digital Corpus of Sanskrit</a> (2010–2024), via Viśvarūpa by Himanshu Mohanty and contributors, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Verses are grouped by scene. Numbering varies by edition.</p><p>Project X’s Hindi retellings and English explanations are interpretive. The Siya voice is synthetic. The sunrise photograph in Langtang, Nepal is by <a href="https://unsplash.com/photos/a-mountain-range-with-a-pink-and-purple-sky-A7pxKIXnMNw">Paul Kapischka</a> on <a href="https://unsplash.com/license">Unsplash</a>. The dawn illustration in the player was AI generated.</p><p>Calls use <a href="assets/livekit-license.txt">LiveKit</a>. Icons by <a href="assets/lucide.txt">Lucide</a>. Fonts include <a href="assets/manrope-license.txt">Manrope</a>, <a href="assets/lora.txt">Lora</a>, <a href="assets/dm-sans.txt">DM Sans</a> and <a href="assets/noto-sans-devanagari.txt">Noto Sans Devanagari</a>.</p><p>Bookmarks and reading position are stored in this browser. Reading requires no sign-in. Voice calls need microphone access.</p>',
  );
let book = "ayodhya",
  page = 0,
  library = [],
  saved = new Set(load("saved", []));
const savedVerses = new Set(load("savedVerses",[]));
const savedLessons=new Set(load("savedLessons",[]));
let savedReadingRows=()=>{}, refreshSaved;
function shelfCount(){
  const n=saved.size+savedVerses.size+savedLessons.size+Number(!!load("todayPractice",null));
  $("#myShelf span").textContent=n?"Saved ("+n+")":"Saved";
  $("#myShelf").setAttribute("aria-label","Saved readings ("+n+")");
}
shelfCount();
// Only public, read-only editions can retry. An in-flight request is shared
// between the library, the reader and Tara, including its recovery attempt.
const readingDownloads=new Map();
function readingFile(path){
  if(readingDownloads.has(path))return readingDownloads.get(path);
  const pending=(async()=>{
    for(let attempt=0;attempt<2;attempt++){
      try{
        const response=await fetch(path,{
          signal:AbortSignal.timeout(attempt?16000:8500),
          cache:attempt?"reload":"default"
        });
        if(!response.ok)throw Object.assign(Error("Reading unavailable"),{status:response.status});
        return await response.json();
      }catch(error){
        if(attempt||navigator.onLine===false||
           (error.status&&error.status<500&&error.status!==408))throw error;
        await new Promise(resolve=>setTimeout(resolve,350));
      }
    }
  })().finally(()=>readingDownloads.delete(path));
  readingDownloads.set(path,pending);
  return pending;
}
let data;
function loadLibrary(){
  return data??=readingFile("data.json")
  .then((d) => {
    library = d.kandas.flatMap((k) =>
      k.chapters.map((c) => ({ ...c, kanda: k.id })),
    );
    render();
    return d;
  })
  .catch(() => {
    data=null;
    $("#list").innerHTML='<p role="status">The recordings couldn’t load.</p><button class="dark" id="retryLibrary">Retry recordings</button>';
    $("#retryLibrary").onclick=async()=>{
      $("#list").textContent="Loading recordings…";
      if(await loadLibrary()){
        window.dispatchEvent(new Event("px-home"));
        refreshSaved?.();
      }
    };
  });
}
loadLibrary();
function fold(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 2406))
    .trim();
}
function matchScore(c, words) {
  const main = fold([c.title, c.short, c.keywords, c.kanda].join(" "));
  const other = fold(c.topics || "");
  let score = 0;
  for (const w of words) {
    if (/^\d+$/.test(w)) {
      if (+w !== c.ordinal) return 0;
      score += 5;
      continue;
    }
    const test = (t) =>
      /[a-z]/.test(w)
        ? t.split(/\s+/).some((v) => v.startsWith(w))
        : t.includes(w);
    if (test(main)) score += 4;
    else if (test(other)) score++;
    else return 0;
  }
  return score;
}
function showResume() {
  const last = load("last", null),
    c = library.find((x) => x.track === last?.track);
  shelfCount();
  const resume=$("#continueAudio");
  resume.hidden=!c||!Number.isInteger(last.scene)||last.scene<0||last.scene>=c.sceneCount;
  if(!resume.hidden){
    const chapterLabel=(c.kanda==="bala"?"Bala":"Ayodhya")+" "+c.ordinal;
    resume.querySelector("strong").textContent=c.title;
    resume.querySelector(".audioLocation").textContent="Continue listening · "+chapterLabel;
    resume.querySelector(".audioClock").textContent="Scene "+(last.scene+1)+" of "+c.sceneCount+" · "+time(last.seconds);
    const progress=resume.querySelector("progress");
    progress.max=c.sceneCount;
    progress.value=last.scene+1;
    resume.onclick=()=>openChapter(c.track);
  }
  const el = $("#resume");
  el.replaceChildren();
  if (!c || last.scene >= c.sceneCount) return;
  el.innerHTML =
    '<button class="pickup"><span class="circle">' +
    icon("Play") +
    "</span><span><small>Continue listening to " +
    (c.kanda === "bala" ? "Bala" : "Ayodhya") +
    " " +
    c.ordinal +
    '</small><strong lang="hi">' +
    esc(c.title) +
    "</strong><small>Scene " +
    (last.scene + 1) +
    " of " +
    c.sceneCount +
    ", " +
    time(last.seconds) +
    "</small></span></button>";
  el.firstChild.onclick = () => openChapter(c.track);
}
function render() {
  if(!library.length&&$("#retryLibrary"))return;
  showResume();
  all("[data-book]").forEach((b) =>
    b.setAttribute("aria-pressed", String(book === b.dataset.book)),
  );
  const q = fold($("#search").value);
  const across = book !== "saved" && /[^0-9]/.test(q);
  let items = library.filter((c) =>
    book === "saved" ? saved.has(c.track) : across || book === c.kanda,
  );
  if (q) {
    const words = q.split(/\s+/);
    items = items
      .map((c) => ({ ...c, score: matchScore(c, words) }))
      .filter((c) => c.score)
      .sort((a, b) => b.score - a.score);
  }
  $("#matches").textContent = q
    ? items.length +
      " results, " +
      (across
        ? "Both books"
        : book === "saved"
          ? "Saved chapters"
          : "Current book")
    : "";
  if (across)
    all("[data-book]").forEach((b) => b.setAttribute("aria-pressed", "false"));
  if (book === "ayodhya" && !q) items.reverse();
  const pages = Math.max(1, Math.ceil(items.length / 5));
  page = Math.max(0, Math.min(page, pages - 1));
  $("#list").innerHTML =
    items
      .slice(page * 5, page * 5 + 5)
      .map(
        (c) =>
          '<div class="row"><span class="number">' +
          String(c.ordinal).padStart(2, "0") +
          '</span><button class="title" data-track="' +
          c.track +
          '"><span lang="hi">' +
          esc(c.title) +
          "</span><small>" +
          (c.kanda === "bala" ? "Bala" : "Ayodhya") +
          ", " +
          c.sceneCount +
          " scenes" +
          (load("mark" + c.track, 0) ? " (continue)" : "") +
          "</small></button><time>" +
          time(c.duration) +
          '</time><button class="save" aria-label="Save chapter ' +
          c.ordinal +
          '" aria-pressed="' +
          saved.has(c.track) +
          '" data-save="' +
          c.track +
          '">' +
          icon(saved.has(c.track) ? "BookmarkCheck" : "Bookmark") +
          '</button><button class="circle" data-track="' +
          c.track +
          '" aria-label="Play chapter ' +
          c.ordinal +
          '">' +
          icon("Play") +
          "</button></div>",
      )
      .join("") ||
    (book === "saved" && !q
      ? "Bookmark a chapter to keep it here."
      : "No matches. Try Sita, भरत or a chapter number.");
  $("#pages").textContent = page + 1 + " of " + pages;
  $("#back").disabled = !page;
  $("#forward").disabled = page >= pages - 1;
}
$("#list").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.track) return openChapter(+b.dataset.track);
  const n = +b.dataset.save;
  saved.has(n) ? saved.delete(n) : saved.add(n);
  save("saved", [...saved]);
  render();
};
all("[data-book]").forEach(
  (b) =>
    (b.onclick = () => {
      book = b.dataset.book;
      page = 0;
      $("#search").value = "";
      render();
    }),
);
$("#search").oninput = () => {
  page = 0;
  render();
};
$("#back").onclick = () => {
  page--;
  render();
};
$("#forward").onclick = () => {
  page++;
  render();
};
all("[data-story]").forEach((b) => (b.onclick = () => openChapter(175)));
const recentChapters = new Map();
async function getChapter(track, d) {
  const preview = d?.previews[track - 76];
  if (preview) return preview;
  if (recentChapters.has(track)) return recentChapters.get(track);
  const c = await readingFile("catalog/" + track + ".json");
  if (c.track !== track) throw Error("Chapter mismatch");
  if (!recentChapters.has(track) && recentChapters.size >= 6)
    recentChapters.delete(recentChapters.keys().next().value);
  recentChapters.set(track, c);
  return c;
}
let returnUrl = location.pathname + location.search + "#library";
async function openChapter(track, offset, autoplay = true) {
  if (!location.hash.startsWith("#listen/")) returnUrl = location.href;

  const id = ++revision;
  clearAudio();
  modal("<p>Opening chapter…</p>");
  try {
    const d = await loadLibrary(),
      c = await getChapter(track, d);
    if (id !== revision || !sheet.open) return;
    if (!c || c.track !== track) throw Error();
    chapter = c;
    view = "hindi";
    const n = offset ?? +load("mark" + track, 0);
    scene(Number.isInteger(n) && c.scenes[n] ? n : 0, autoplay, offset == null);
  } catch {
    if (id === revision && sheet.open){
      modal('<p role="status">This chapter couldn’t load.</p><button class="dark" id="retryChapter">Retry chapter</button>');
      $("#retryChapter").onclick=()=>openChapter(track,offset,autoplay);
    }
  }
}
let estimatedMarks;
function sceneMarks(){
  if(!estimatedMarks)estimatedMarks=fetch("scene-cues.json?v=674baae88ff9",{priority:"low"})
    .then(r=>{if(!r.ok)throw Error("timeline");return r.json()})
    .catch(()=>{estimatedMarks=null;return {}});
  return estimatedMarks;
}
function readingToolbar(){
  const toolbar=document.createElement("div");
  toolbar.className="readingJourney";
  toolbar.innerHTML='<button id="trackSpeech" hidden></button><button id="explainScene">Ask Tara about this scene</button>';
  $(".passage").before(toolbar);
}
function sceneQuestion(c,s,lang){
  const verse=(c.kanda==="bala"?1:2)+"."+c.ordinal+"."+s.start+(s.start===s.end?"":"–"+s.end);
  const excerpt=lang==="english"?s.english:lang==="sanskrit"?s.sanskrit[0]:s.hindi;
  const sample=Array.from(excerpt.trim());
  let quote=sample.slice(0,205).join("");
  if(sample.length>205)quote=quote.replace(/\s+\S*$/u,"")+"…";
  return lang==="english"
    ?"In Valmiki’s Ramayana "+verse+", I read “"+quote+"” in the notes. What changes here for the people involved? Please stay with this scene."
    :"वाल्मीकि रामायण "+verse+" के इस अंश को समझाइए। “"+quote+"” यहाँ पात्रों के लिए क्या बदल रहा है? आगे की कथा अभी मत बताइए।";
}
function askScene(c,s,n){
  const trigger=$("#explainScene");
  const rect=trigger.getBoundingClientRect();
  const draft=sceneQuestion(c,s,view);
  const position=sheet.scrollTop, player=voice;
  player.pause();
  // Keep the reader mounted under the conversation, so closing Tara restores the same scene.
  const chat=$("#talk");
  chat.addEventListener("close",()=>{
    if(!trigger.isConnected||!sheet.open||chapter!==c||index!==n||player!==voice)return;
    sheet.scrollTop=position;
    trigger.focus({preventScroll:true});
    // The paused reader owns its position. A pending resume can finish while
    // Tara is open. Restoring the player's pre-load zero would undo that seek.
  },{once:true});
  openTalk(new DOMRect(rect.left,rect.top,rect.height,rect.height));
  fillQuestion(draft);
}
function scene(n, start = false, resume = false) {
  const c = chapter,
    s = c.scenes[n];
  if (!s) return;
  const id = ++revision;
  const next = n === index + 1 ? ahead : null;
  if (next) ahead = null;
  clearAudio();
  index = n;
  const stored = load("position" + c.track, {});
  const seconds =
    resume && stored.scene === n && stored.seconds < s.duration
      ? Math.max(0, stored.seconds)
      : 0;
  const link = "#listen/" + c.track + "/" + (n + 1);
  if (location.hash.startsWith("#listen/"))
    history.replaceState(history.state, "", link);
  else history.pushState({ reader: true }, "", link);

  const modes = [
    ["hindi", "हिन्दी"],
    ["english", "English"],
    ["sanskrit", "संस्कृत"],
  ].filter(([k]) => s[k]?.length);
  if (!s[view]?.length) view = "hindi";
  modal(
    '<div class="audioDesk"><div class="audioColumn">'+heading(
      (c.kanda === "bala" ? "Bala" : "Ayodhya") + " Sarga " + c.ordinal,
    ) +
      '<div class="narrativeHead"><img alt="" src="assets/'+chapterCover(c.track)+'.jpg"><h2 lang="hi">' +
      esc(c.title) +
      '</h2></div><select id="scenes" aria-label="Choose a scene">' +
      c.scenes
        .map(
          (r, i) =>
            '<option value="' +
            i +
            '" ' +
            (i === n ? "selected" : "") +
            ">" +
            (i + 1) +
            ", " +
            esc(r.title) +
            "</option>",
        )
        .join("") +
      '</select><div class="controls"><button id="prev" aria-label="Previous scene" ' +
      (!n ? "disabled" : "") +
      ">" +
      icon("SkipBack") +
      '</button><button class="circle" id="voice" aria-label="Play narration">' +
      icon("Play") +
      '</button><button id="after" aria-label="Next scene" ' +
      (n === c.scenes.length - 1 ? "disabled" : "") +
      ">" +
      icon("SkipForward") +
      '</button><input id="seek" aria-label="Recording position" type="range" step=".1" min="0" max="' +
      s.duration +
      '" value="0"><small id="clock">' +
      time(s.duration) +
      '</small></div><div class="readerTools"><button id="rate" aria-label="Playback speed"></button><button id="pin"></button><button id="share">Copy scene link</button></div><div id="sceneRail" aria-label="Chapter scenes"></div></div><div class="textColumn"><small class="sceneIndex">Scene ' + (n+1) + ' of ' + c.scenes.length + '</small><h3 class="sceneName" lang="hi">'+esc(s.title)+'</h3><div class="tabs">' +
      modes
        .map(
          ([k, name]) => '<button data-view="' + k + '">' + name + "</button>",
        )
        .join("") +
      '</div><div class="passage"></div><small>Vālmīki Rāmāyaṇa ' +
      (c.kanda === "bala" ? 1 : 2) +
      "." +
      c.ordinal +
      "." +
      s.start +
      (s.start !== s.end ? "–" + s.end : "") +
      '</small><div class="actions"><button id="quiz" class="dark">Chapter quiz ' +
      icon("ArrowRight") +
      '</button><button class="link" id="restartScene">Restart chapter</button></div><p id="error" role="status"></p></div></div>',
  );
  const rail=$("#sceneRail");
  for(const [i,part] of c.scenes.entries()){
    const row=document.createElement("button");
    row.innerHTML='<span>'+String(i+1).padStart(2,"0")+'</span><span lang="hi">'+esc(part.title)+'</span><small>'+time(part.duration)+'</small>';
    if(i===n)row.setAttribute("aria-current","step");
    row.onclick=()=>scene(i,playing);
    rail.append(row);
  }
  if(rail.clientHeight){
    const active=rail.children[n];
    rail.scrollTop=active.offsetTop-(rail.clientHeight-active.offsetHeight)/2;
  }
  readingToolbar();
  $("#explainScene").onclick=()=>{cancelPlay();askScene(c,s,n)};
  const toggle=$("#trackSpeech");
  let marks=s.lines, automatic=load("followNarrator",false)===true;
  const trackPosition=(span)=>{
    if(!span || !automatic || voice.paused || !sheet.open || $("#talk").open)return;
    const clip=sheet.getBoundingClientRect(), place=span.getBoundingClientRect();
    const controls=$(".controls").getBoundingClientRect();
    const top=controls.right<=place.left?clip.top+32:Math.max(clip.top,controls.bottom)+20;
    if(place.top<top || place.bottom>clip.bottom-30)
      sheet.scrollBy({top:place.top-top-12,behavior:motion.matches?"instant":"smooth"});
  };
  function markMode(){
    toggle.setAttribute("aria-pressed",String(automatic));
    toggle.textContent=automatic?"Following Siya":"Follow Siya";
    toggle.title=marks===s.lines?"Follow the spoken line":"Follow groups of lines with estimated timing";
  }
  function displayCues(){
    const el=$(".passage");
    follow=view==="hindi"?prepareLines(el,s.hindi,marks,trackPosition):null;
    toggle.hidden=!follow;
    markMode();
    follow?.(voice.currentTime);
  }
  toggle.onclick=()=>{
    automatic=!automatic;
    save("followNarrator",automatic);
    markMode();
    if(automatic)trackPosition($(".siyaSpeaking"));
  };
  function text(){
    const el=$(".passage");
    el.lang=view==="hindi"?"hi":view==="english"?"en":"sa";
    el.textContent=view==="sanskrit"?s.sanskrit.join("\n\n"):s[view];
    all("[data-view]").forEach(b=>b.setAttribute("aria-pressed",String(view===b.dataset.view)));
    displayCues();
  }
  if(!marks?.length)sceneMarks().then(allMarks=>{
    if(id!==revision||!sheet.open||!toggle.isConnected||!allMarks[s.file])return;
    marks=allMarks[s.file];
    if(view==="hindi")displayCues();
  });
  text();
  all("[data-view]").forEach(
    (b) =>
      (b.onclick = () => {
        view = b.dataset.view;
        text();
        turnPage($(".passage"));
      }),
  );
  $("#scenes").onchange = (e) => scene(+e.target.value, playing);
  $("#prev").onclick = () => scene(n - 1, playing);
  $("#after").onclick = () => scene(n + 1, playing);
  $("#restartScene").onclick = () => scene(0, true);
  $("#quiz").onclick = () => quiz(0, 0);
  const button = $("#voice"),
    bar = $("#seek");
  if(next && !next.error && clipState.get(next)?.file===s.file)voice=next;
  else {
    if(next)releaseClip(next);
    voice=loadClip(s.file);
  }
  const player=voice;
  let desiredTime=seconds, waiting=false, attempt=0;
  const ready=clipState.get(player).ready.then(()=>{
    if(player!==voice||!clipState.has(player))return;
    if(desiredTime)player.currentTime=desiredTime;
  });
  const speed = $("#rate"),
    pin = $("#pin");
  const rates = [0.8, 1, 1.15, 1.3, 1.5];
  function setSpeed(rate) {
    voice.defaultPlaybackRate = voice.playbackRate = rate;
    speed.textContent = rate + "×";
  }
  const preferred = load("rate", 1);
  setSpeed(rates.includes(preferred) ? preferred : 1);
  speed.onclick = () => {
    setSpeed(rates[(rates.indexOf(voice.playbackRate) + 1) % rates.length]);
    save("rate", voice.playbackRate);
  };
  function pinned() {
    pin.innerHTML =
      icon(saved.has(c.track) ? "BookmarkCheck" : "Bookmark") +
      (saved.has(c.track) ? "Saved" : "Save");
    pin.setAttribute("aria-pressed", String(saved.has(c.track)));
  }
  pinned();
  pin.onclick = () => {
    saved.has(c.track) ? saved.delete(c.track) : saved.add(c.track);
    save("saved", [...saved]);
    pinned();
    render();
  };
  $("#share").onclick = async (e) => {
    const b = e.currentTarget;
    try {
      await navigator.clipboard.writeText(location.href);
      b.textContent = "Link copied";
      setTimeout(() => (b.textContent = "Copy scene link"), 2000);
    } catch {
      prompt("Copy this scene link", location.href);
    }
  };
  let last = -1,
    listened = false;
  remember = () => {
    if (voice.ended || !listened || progressOwner!==voice) return;
    save("mark" + c.track, n);
    const position = { track: c.track, scene: n, seconds: voice.currentTime };
    save("position" + c.track, position);
    save("last", position);
  };
  if (seconds) {
    bar.value=seconds;
    $("#clock").textContent=time(s.duration-seconds);
    follow?.(seconds);
  }
  function status(on) {
    playing = on;
    button.innerHTML = icon(on ? "Pause" : "Play");
    button.setAttribute(
      "aria-label",
      on ? "Pause narration" : "Play narration",
    );
  }
  voice.onplaying = () => {
    progressOwner=voice;
    listened = true;
    remember();
    status(true);
    trackPosition($(".siyaSpeaking"));
    $("#error").textContent = "";
    if (!ahead && c.scenes[n + 1] && !navigator.connection?.saveData) {
      ahead=loadClip(c.scenes[n+1].file);
    }
  };
  voice.onpause = () => {
    status(false);
    remember();
  };
  voice.onloadedmetadata = () => {
    if(Number.isFinite(player.duration))bar.max=player.duration;
    if(desiredTime)player.currentTime=desiredTime;
  };
  voice.ontimeupdate = () => {
    if (Math.floor(voice.currentTime / 4) !== last && !voice.paused) {
      last = Math.floor(voice.currentTime / 4);
      remember();
    }
    bar.value = voice.currentTime;
    $("#clock").textContent = time(Math.max(0, +bar.max - voice.currentTime));
    follow?.(voice.currentTime);
  };
  voice.onended = () => {
    if (n + 1 < c.scenes.length) scene(n + 1, true);
    else {
      remember = () => {};
      save("last", null);
      save("nextRecording",library.find(row=>row.track===c.track+1)?.track||1);
      save("position" + c.track, null);
      save("mark" + c.track, 0);
      render();
      quiz(0, 0);
    }
  };
  voice.onerror = () => {
    status(false);
    if ($("#error"))
      $("#error").textContent =
        "Audio unavailable. You can still read the scene.";
  };
  bar.oninput = () => {
    desiredTime=Number(bar.value);
    if(player.src)player.currentTime=desiredTime;
    follow?.(desiredTime);
    if(listened)remember();
  };
  function cancelPlay(){
    attempt++;
    waiting=false;
    player.pause();
    status(false);
  }
  button.onclick = async () => {
    if(waiting || !player.paused){
      cancelPlay();
      return;
    }
    const ticket=++attempt;
    waiting=true;
    button.setAttribute("aria-label","Cancel playback");
    button.innerHTML=icon("Pause");
    try{
      await ready;
      if(ticket!==attempt||id!==revision||!clipState.has(player)||!button.isConnected||!sheet.open||$("#talk").open)return;
      if(player.error)player.load();
      await player.play();
    }catch(e){
      if(ticket===attempt && id===revision && button.isConnected && e.name!=="AbortError")
        $("#error").textContent=e.name==="NotAllowedError"?"Tap play to start listening.":"Audio unavailable. You can still read the scene.";
    }finally{
      if(ticket===attempt){
        waiting=false;
        if(id===revision && button.isConnected && player.paused)status(false);
      }
    }
  };
  if (start) button.click();
}

function stopReplay(){
  if(!replayClip)return;
  const {audio,button}=replayClip;
  replayClip=null;
  audio.ontimeupdate=audio.onended=audio.onerror=null;
  releaseClip(audio);
  button.textContent="Replay this moment";
  button.setAttribute("aria-pressed","false");
}
function wireReplay(c,q){
  const scene=c.scenes.find(row=>row.start<=q.verse&&q.verse<=row.end&&row.hindi.includes(q.line));
  if(!scene)return;
  const b=$("#hearEvidence");
  b.hidden=false;
  b.onclick=async()=>{
    if(replayClip){stopReplay();return}
    const audio=loadClip(scene.file);
    replayClip={audio,button:b};
    b.setAttribute("aria-pressed","true");
    b.textContent="Cancel replay";
    const failed=()=>{
      if(replayClip?.audio!==audio)return;
      stopReplay();
      b.textContent="Replay unavailable · Retry";
    };
    audio.onerror=failed;
    try{
      const [marks]=await Promise.all([
        scene.lines?.length?scene.lines:sceneMarks().then(map=>map[scene.file]),
        clipState.get(audio).ready
      ]);
      if(replayClip?.audio!==audio||!b.isConnected||!sheet.open)return;
      if(!marks?.length)throw Error("Replay needs scene timing");
      const index=scene.hindi.indexOf(q.line);
      const start=(marks?.findLast(([i])=>i<=index)?.[1]||0)/1000;
      const end=(marks?.find(([i])=>i>=index+q.line.length)?.[1]||scene.duration*1000)/1000;
      audio.currentTime=Math.max(0,start-.35);
      audio.onended=stopReplay;
      audio.ontimeupdate=()=>{if(audio.currentTime>=end)stopReplay()};
      audio.defaultPlaybackRate=audio.playbackRate=load("rate",1);
      await audio.play();
      if(replayClip?.audio===audio)b.textContent="Stop replay";
    }catch{failed()}
  };
}
function quiz(i, score) {
  clearAudio();
  const q = chapter.quiz[i];
  const nextChapter = library.find((x) => x.track === chapter.track + 1);
  function continuation() {
    if (!nextChapter) return;
    const b = document.createElement("button");
    b.className = "answer";
    b.id = "continueChapter";
    b.textContent =
      "Next " +
      (nextChapter.kanda === "bala" ? "Bala" : "Ayodhya") +
      " " +
      nextChapter.ordinal +
      ", " +
      nextChapter.short;
    b.onclick = () => openChapter(nextChapter.track, 0);
    content.append(b);
  }
  if (!q) {
    modal(
      heading("Chapter complete") +
        "<h2>" +
        score +
        ' / 5 correct</h2><button class="dark" id="finish">Back to the story</button>',
    );
    $("#finish").onclick = () => scene(index, false, true);
    continuation();
    return;
  }
  modal(
    heading((chapter.kanda==="bala"?"Bala":"Ayodhya")+" "+chapter.ordinal+" · Question " + (i + 1) + " of 5") +
      '<div class="recall"><progress aria-label="Quiz progress" value="'+(i+1)+'" max="5"></progress>'+
      '<h2 lang="hi">' +
      esc(q.q) +
      "</h2>" +
      q.choices
        .map(
          (t, j) =>
            '<button lang="hi" class="answer" data-answer="' +
            j +
            '">' +
            esc(t) +
            "</button>",
        )
        .join("") +
      '<div id="result" aria-live="polite"></div><button class="link" id="return">Return to story</button></div>',
  );
  $("#return").onclick = () => scene(index, false, true);
  continuation();
  all("[data-answer]").forEach(
    (b, j) =>
      (b.onclick = () => {
        const ok = j === q.answer;
        all("[data-answer]").forEach((a, k) => {
          a.disabled = true;
          a.style.opacity = 1;
          if (k === q.answer) a.classList.add("correct");
          else if (k === j) a.classList.add("chosen");
        });
        $("#result").innerHTML =
          "<p><strong>" +
          (ok ? "Correct" : "Look back at verse " + q.verse) +
          '</strong></p><p lang="hi">' +
          esc(q.why) +
          '</p><small>Siya’s narration · Verse '+q.verse+'</small><blockquote lang="hi">“' +
          esc(q.line) +
          '”</blockquote><div class="recallControls"><button id="hearEvidence" aria-pressed="false" hidden>Replay this moment</button><button class="dark" id="more">' +
          (i === 4 ? "See score" : "Next question") +
          "</button></div>";
        wireReplay(chapter,q);
        $("#result").scrollIntoView({block:"nearest",behavior:motion.matches?"instant":"smooth"});
        $("#more").onclick = () => quiz(i + 1, score + Number(ok));
      }),
  );
}

$("#orb").innerHTML = $("#flower")
  .innerHTML.replaceAll("petal", "smallPetal")
  .replaceAll("light", "smallLight");
const promptBox = $("#sceneQuery"),
  finder = $("#finder"),
  guideCard = $(".guide article");
const ignored = new Set(
  "a an and at as by do did does for how i in is it me of on please tell the to that this was were what when where who why with about scene scenes find show story मुझे की का में है ने और क्या क्यों को एक से के था थे बताओ दिखाओ पर".split(
    " ",
  ),
);
const equivalents = new Map();
for (const group of [
  "rama ram राम",
  "sita seeta सीता",
  "bharat bharata भरत",
  "laxman lakshman lakshmana लक्ष्मण",
  "dasharatha dashrath दशरथ",
  "vishwamitra vishvamitra विश्वामित्र",
  "kaikeyi कैकेयी",
  "janak janaka जनक",
  "wedding marriage vivah shaadi विवाह",
  "bow dhanush धनुष",
  "promise vow वचन प्रतिज्ञा",
  "forest van वन",
  "exile vanvas वनवास",
  "love प्रेम",
  "anger क्रोध",
  "grief शोक",
  "duty dharma धर्म",
  "jabali जाबालि",
]) {
  const words = group.split(" ");
  for (const w of words) equivalents.set(w, words);
}
let terms,
  requestId = 0;
function rank(index, query) {
  const words = [...new Set(fold(query).match(/[a-z]+|[ऀ-ॣ]+/g) || [])].filter(
    (w) => !ignored.has(w),
  );
  const scores = new Map();
  let recognized = 0;
  for (const w of words) {
    const hits = new Map();
    for (const variant of equivalents.get(w) || [w]) {
      if (!Object.hasOwn(index, variant)) continue;
      for (const entry of index[variant]) {
        const id = Math.floor(entry / 2);
        hits.set(
          id,
          Math.max(
            hits.get(id) || 0,
            (variant === w ? 1 : 0.86) * (entry % 2 ? 1.65 : 1),
          ),
        );
      }
    }
    if (!hits.size) continue;
    recognized++;
    const weight = Math.log(1 + 2292 / hits.size);
    for (const [id, quality] of hits) {
      const r = scores.get(id) || { id, score: 0, count: 0 };
      r.score += weight * quality;
      r.count++;
      scores.set(id, r);
    }
  }
  if (!recognized || recognized < Math.ceil(words.length * 0.5)) return [];
  const context = new Map(
    library.map((c) => {
      const tags = new Set(fold(c.keywords).split(/\s+/));
      const covered = words.filter((word) =>
        (equivalents.get(word) || [word]).some((t) => tags.has(t)),
      ).length;
      return [c.track, covered / words.length];
    }),
  );
  for (const r of scores.values())
    r.score *= 1 + context.get(Math.floor(r.id / 1000)) ** 2;
  const sorted = [...scores.values()]
    .filter((r) => r.count >= Math.ceil(recognized * 0.7))
    .sort((a, b) => b.count - a.count || b.score - a.score || a.id - b.id);
  const counts = new Map();
  const picks = sorted
    .filter((r) => {
      const k = Math.floor(r.id / 1000),
        n = counts.get(k) || 0;
      counts.set(k, n + 1);
      return n < 2;
    })
    .slice(0, 6);
  if (picks.length < 6)
    picks.push(
      ...sorted.filter((r) => !picks.includes(r)).slice(0, 6 - picks.length),
    );
  return picks;
}
let searchResults = [],
  searchText = "";
function showGuide() {
  $("#insight").hidden = false;
  $("#found").hidden = true;
}
async function showMatch(n) {
  const id = ++requestId;
  $("#insight").hidden = true;
  $("#found").hidden = false;
  const out = $("#found");
  if (!searchResults.length) {
    out.textContent =
      "No close scene found. Try a character and an object, such as Rama and the bow.";
    return;
  }
  out.textContent = "Opening scene…";
  try {
    const key = searchResults[n].id,
      track = Math.floor(key / 1000),
      offset = key % 1000;
    const d = await loadLibrary(),
      c = await getChapter(track, d),
      s = c.scenes[offset];
    if (id !== requestId) return;
    const hindi = /[ऀ-ॿ]/.test(searchText) || !s.english;
    const raw = (hindi ? s.hindi : s.english).trim();
    let excerpt = raw;
    if (raw.length > 205) {
      const cuts = raw.slice(0, 205).match(/^.*[।.!?](?=\s)/s);
      excerpt = cuts ? cuts[0] : raw.slice(0, 200).replace(/\s+\S*$/, "") + "…";
    }
    const ref =
      (c.kanda === "bala" ? "1" : "2") +
      "." +
      c.ordinal +
      "." +
      s.start +
      (s.end !== s.start ? "–" + s.end : "");
    out.innerHTML =
      '<div class="resultNav"><small>Scene match ' +
      (n + 1) +
      " of " +
      searchResults.length +
      '</small><button aria-label="Previous match" id="earlier" ' +
      (!n ? "disabled" : "") +
      ">" +
      icon("ArrowLeft") +
      '</button><button aria-label="Next match" id="later" ' +
      (n === searchResults.length - 1 ? "disabled" : "") +
      ">" +
      icon("ArrowRight") +
      '</button></div><h3 lang="hi">' +
      esc(s.title) +
      '</h3><p lang="' +
      (hindi ? "hi" : "en") +
      '">' +
      esc(excerpt) +
      "</p><small>Vālmīki Rāmāyaṇa " +
      ref +
      '</small><div class="foundActions"><button id="hearMatch">' +
      icon("Play") +
      ' Hear in Hindi</button><button id="readMatch">Read scene</button></div>';
    $("#earlier").onclick = () => showMatch(n - 1);
    $("#later").onclick = () => showMatch(n + 1);
    $("#hearMatch").onclick = () => openChapter(track, offset);
    $("#readMatch").onclick = () => openChapter(track, offset, false);
  } catch {
    if (id === requestId)
      out.textContent = "Couldn’t load the scene. Please try again.";
  }
}
finder.onsubmit = async (e) => {
  e.preventDefault();
  const q = promptBox.value.trim();
  if (!q) {
    promptBox.focus();
    return;
  }
  const id = ++requestId;
  all("#feelings button").forEach((b) =>
    b.setAttribute("aria-pressed", "false"),
  );
  $("#insight").hidden = true;
  $("#found").hidden = false;
  $("#found").textContent = "Searching both books…";
  promptBox.blur();
  if (matchMedia("(max-width:960px)").matches)
    guideCard.scrollIntoView({ block: "start" });
  try {
    terms ??= readingFile("terms.json")
      .catch((err) => {
        terms = null;
        throw err;
      });
    const [index] = await Promise.all([terms, data]);
    if (id !== requestId) return;
    searchText = q;
    searchResults = rank(index, q);
    await showMatch(0);
  } catch {
    if (id === requestId)
      $("#found").textContent =
        "Search couldn’t load. Check your connection and try again.";
  }
};

function swapArt(img,name){
  const src="assets/"+name+".jpg";
  if(img.getAttribute("src")===src)return;
  img.src=src;
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
    img.animate([{opacity:.35,transform:"scale(1.045)"},{opacity:1,transform:"none"}],{duration:650,easing:"ease-out"});
}
const reflections = [
  [
    175,
    0,
    "Rama hears Bharata out in front of their family. Before giving his own answer, he honours the brother who disagrees with him. What could you sincerely appreciate about the other person before you explain your side?",
    "2.99.1–2",
  ],
  [
    175,
    3,
    "Bharata wants his brother home. Rama wants their father’s promise kept. They care about the same family, yet see different duties. Try naming the promise behind each choice before you decide.",
    "2.99.7–9",
  ],
  [
    176,
    10,
    "Bharata appeals to family ties. Jabali questions those very ties. Both ask Rama to come home. You can question a belief and still share a purpose with someone who holds it.",
    "2.100.17",
  ],
];
all("#feelings button").forEach(
  (b, i) =>
    (b.onclick = () => {
      all("#feelings button").forEach((a) =>
        a.setAttribute("aria-pressed", String(a === b)),
      );
      ++requestId;
      showGuide();
      promptBox.value = "";
      const [track, offset, reflection, ref] = reflections[i];
      swapArt($("#storyWindow img"),["deer","forest","hermitage"][i]);
      $("#thought").textContent = reflection;
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
        $("#thought").animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:340});
      $("#citation").textContent = "Reflection on Vālmīki Rāmāyaṇa " + ref;
      $("#connection").onclick = () => openChapter(track, offset);
    }),
);
$("#feelings button").click();

function visitScene() {
  const link = /^#listen\/(\d{1,3})\/(\d{1,3})$/.exec(location.hash);
  if (link && +link[1] > 0 && +link[1] <= 176)
    openChapter(+link[1], +link[2] - 1, false);
  else if (sheet.open) sheet.close();
}
window.addEventListener("hashchange", () => {
  navigationVersion++;
  for(const dialog of all("dialog[open]:not(#sheet)").reverse())dialog.close();
  visitScene();
});
visitScene();

import { openTalk } from "./talk.js?v=e334e2d5cb49";
$("#liveTalk").onclick = () => {
  stop();
  ambient.pause();
  openTalk();
};
// The conversation owns this temporary player. Closing it never clears chat.
{
  const panel=$("#storyBreak"), list=$("#storyResults"), reader=$("#storyReader"), find=$("#storyFind");
  let epoch=0,clip,upcoming,current,language="hindi",resume=()=>{},wantPlay=false;
  function discardUpcoming(){
    if(upcoming)releaseClip(upcoming);
    upcoming=null;
  }
  function dispose(){
    discardUpcoming();
    wantPlay=false;
    resume();resume=()=>{};
    if(!clip)return;
    if(progressOwner===clip)progressOwner=null;
    const old=clip;
    clip=null;
    old.onended=old.onpause=old.onplaying=old.onerror=old.ontimeupdate=old.onloadedmetadata=null;
    releaseClip(old);
  }
  function pause(){
    discardUpcoming();
    wantPlay=false;
    clip?.pause();
    if($("#sPlay")){
      $("#sPlay").innerHTML=icon("Play");
      $("#sPlay").setAttribute("aria-label","Play narration");
      $("#sNotice").textContent="";
    }
    resume();
  }
  function close(){
    epoch++;
    dispose();
    panel.close();
  }
  $("#returnStory").onclick=$("#storyClose").onclick=close;
  panel.onclose=()=>{
    if(panel.open)return;
    epoch++;dispose();
    reader.replaceChildren();list.replaceChildren();find.value="";
    showResume();window.dispatchEvent(new Event("px-home"));
    if($("#talk").open)$("#taraStories").focus({preventScroll:true});
  };
  $("#talk").addEventListener("close",()=>{if(panel.open)close()});
  window.addEventListener("pagehide",pause);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
  const label=c=>(c.kanda==="bala"?"Bala":"Ayodhya")+" Kanda · "+c.ordinal;
  function drawChapters(){
    const words=fold(find.value).split(/\s+/).filter(Boolean);
    list.replaceChildren();
    for(const c of library){
      if(words.length&&!matchScore(c,words))continue;
      const b=document.createElement("button");
      b.dataset.track=c.track;
      b.innerHTML='<small>'+label(c)+'</small><span lang="hi">'+esc(c.title)+'</span>';
      if(c===current)b.setAttribute("aria-current","true");
      b.onclick=()=>{open(c);find.blur()};
      list.append(b);
    }
    if(!list.children.length)list.textContent="No match. Try a name or chapter number.";
    list.scrollTop=0;list.scrollLeft=0;
  }
  find.oninput=drawChapters;
  async function open(row,offset,autoplay=false){
    const ticket=++epoch;
    dispose();
    current=row;
    for(const b of list.querySelectorAll("button"))b.setAttribute("aria-current",String(+b.dataset.track===row.track));
    list.querySelector('[aria-current=true]')?.scrollIntoView({block:"nearest",inline:"nearest"});
    reader.innerHTML='<p role="status">Opening the chapter…</p>';
    try{
      const c=await getChapter(row.track,await loadLibrary());
      if(ticket!==epoch||!panel.open)return;
      const mark=offset??load("mark"+c.track,0);
      playScene(c,Number.isInteger(mark)&&c.scenes[mark]?mark:0,autoplay,offset==null);
    }catch{
      if(ticket!==epoch||!panel.open)return;
      reader.innerHTML='<p>Chapter unavailable.</p><button class="dark">Retry</button>';
      reader.querySelector("button").onclick=()=>open(row,offset,autoplay);
    }
  }
  function playScene(c,n,autoplay,restore=false){
    const buffered=upcoming&&!upcoming.error&&clipState.get(upcoming)?.file===c.scenes[n].file?upcoming:null;
    if(buffered)upcoming=null;
    dispose();
    const scene=c.scenes[n], last=load("position"+c.track,{});
    const ref=(c.kanda==="bala"?1:2)+"."+c.ordinal+"."+scene.start+(scene.start===scene.end?"":"–"+scene.end);
    reader.innerHTML='<div class="sCover"><img alt="" src="assets/'+chapterCover(c.track)+'.jpg"><small>'+label(c)+' · Siya</small><h3 lang="hi">'+esc(scene.title)+'</h3></div>'+
      '<div class="sControls"><button id="sPrev" aria-label="Previous scene">'+icon("SkipBack")+'</button><button id="sPlay" aria-label="Play narration">'+icon("Play")+'</button><button id="sNext" aria-label="Next scene">'+icon("SkipForward")+'</button><input id="sSeek" type="range" aria-label="Story position" min="0" max="'+scene.duration+'" step=".1" value="0"><time id="sTime"></time></div>'+
      '<div class="sTools"><select id="sScene" aria-label="Scene"></select><select id="sLanguage" aria-label="Reading language"><option value="hindi">हिन्दी</option><option value="english">English</option><option value="sanskrit">संस्कृत</option></select></div>'+
      '<div id="sNotice" role="status"></div><p id="sPassage"></p><div class="sEnd"><small>Valmiki Ramayana '+ref+'</small><button id="sDiscuss">Discuss with Tara</button></div>';
    reader.scrollTop=0;
    const picker=$("#sScene"),lang=$("#sLanguage"),passage=$("#sPassage"),notice=$("#sNotice"),btn=$("#sPlay"),seek=$("#sSeek"),clock=$("#sTime");
    for(const [i,s] of c.scenes.entries())picker.add(new Option((i+1)+". "+s.title,i));
    picker.value=n;
    picker.onchange=()=>playScene(c,+picker.value,wantPlay);
    $("#sPrev").disabled=n===0;
    $("#sNext").disabled=n===c.scenes.length-1;
    $("#sPrev").onclick=()=>playScene(c,n-1,wantPlay);
    $("#sNext").onclick=()=>playScene(c,n+1,wantPlay);
    let position=restore&&last.scene===n&&last.seconds<scene.duration?Math.max(0,last.seconds):0;
    let cues=scene.lines,followLine=null;
    for(const option of [...lang.options])if(!scene[option.value]?.length)option.remove();
    lang.value=scene[language]?.length?language:"hindi";
    function syncText(){
      followLine=null;
      if(language!=="hindi"||!cues?.length)return;
      followLine=prepareLines(passage,scene.hindi,cues,line=>{
        if(!line||!wantPlay||!panel.open)return;
        const box=passage.getBoundingClientRect(),target=line.getBoundingClientRect();
        if(target.top<box.top||target.bottom>box.bottom)
          passage.scrollBy({top:target.top-box.top-12,behavior:motion.matches?"instant":"smooth"});
      });
      followLine?.(position);
    }
    if(!cues?.length)sceneMarks().then(marks=>{
      if(!panel.open||!passage.isConnected)return;
      cues=marks[scene.file];
      syncText();
    });
    lang.onchange=()=>{
      language=lang.value;
      passage.lang={english:"en",hindi:"hi",sanskrit:"sa"}[language];
      passage.textContent=language==="sanskrit"?scene.sanskrit.join("\n\n"):scene[language];
      passage.scrollTop=0;syncText();
    };
    lang.onchange();
    $("#sDiscuss").hidden=$("#talk").classList.contains("libraryOnly");
    $("#sDiscuss").onclick=()=>{
      pause();
      const prompt=sceneQuestion(c,scene,language);
      const draft=$("#ask").value;
      if(draft.trim()&&draft!==prompt){
        notice.textContent="Your draft is still in Tara. Send or clear it before adding a scene.";
        return;
      }
      close();fillQuestion(prompt);
    };
    let heard=false, tick=-1;
    const audio=clip=buffered||loadClip(scene.file,true);
    const valid=()=>audio===clip&&panel.open;
    function draw(){
      seek.value=position;
      clock.textContent=time(Math.max(0,seek.max-position));
      if(audio.readyState&&Number.isFinite(audio.duration))seek.max=audio.duration;
      btn.innerHTML=icon(wantPlay?"Pause":"Play");
      btn.setAttribute("aria-label",wantPlay?"Pause narration":"Play narration");
    }
    resume=()=>{
      if(!heard||audio.ended)return;
      save("mark"+c.track,n);
      const point={track:c.track,scene:n,seconds:position};
      save("position"+c.track,point);save("last",point);
    };
    audio.onloadedmetadata=()=>{
      if(Number.isFinite(audio.duration))seek.max=audio.duration;
      if(position)audio.currentTime=position;
      draw();
    };
    audio.onplaying=()=>{
      if(!valid()||!wantPlay||document.hidden){audio.pause();return}
      heard=true;progressOwner=audio;notice.textContent="";resume();draw();
    };
    audio.ontimeupdate=()=>{
      if(!valid())return;
      position=audio.currentTime;seek.value=position;followLine?.(position);
      // One scene of lookahead, only during listening near the boundary.
      // Reading the transcript or browsing chapters never starts a transfer.
      if(wantPlay&&heard&&!document.hidden&&!audio.paused&&!audio.seeking&&
          audio.duration-position<10&&c.scenes[n+1]&&!upcoming&&
          !navigator.connection?.saveData&&!/2g/.test(navigator.connection?.effectiveType||"")){
        upcoming=loadClip(c.scenes[n+1].file);
      }
      clock.textContent=time(Math.max(0,seek.max-position));
      if(Math.floor(position/4)!==tick){tick=Math.floor(position/4);resume()}
    };
    audio.onpause=()=>{if(!audio.ended)wantPlay=false;resume();draw()};
    audio.onerror=()=>{wantPlay=false;notice.textContent="Audio unavailable. You can still read this scene.";draw()};
    audio.onended=()=>{
      if(!valid())return;
      if(n+1<c.scenes.length){playScene(c,n+1,!document.hidden);return}
      wantPlay=false;
      save("last",null);save("mark"+c.track,0);save("position"+c.track,null);
      const next=library.find(row=>row.track===c.track+1);
      save("nextRecording",next?.track||1);
      notice.textContent="Chapter complete. ";
      if(next){
        const more=document.createElement("button");more.textContent="Next chapter";
        more.onclick=()=>open(next,0,true);notice.append(more);
      }
      draw();
    };
    seek.oninput=()=>{position=+seek.value;followLine?.(position);if(audio.readyState)audio.currentTime=position;draw();resume()};
    btn.onclick=async()=>{
      if(audio.error){playScene(c,n,true,true);return}
      if(wantPlay){pause();notice.textContent="";draw();return}
      wantPlay=true;draw();notice.textContent="Loading audio…";
      try{
        await clipState.get(audio).start();
        if(!valid()||!wantPlay||document.hidden)return;
        if(buffered&&audio.readyState&&position)audio.currentTime=position;
        await audio.play();
      }catch{
        if(valid()&&wantPlay){wantPlay=false;draw();notice.textContent="Tap play to try again."}
      }
    };
    draw();
    if(autoplay&&!document.hidden)btn.click();
  }
  $("#talk").addEventListener("stories",async ({detail})=>{
    if(panel.open)return;
    const ticket=++epoch;
    current=null;language="hindi";
    find.value="";reader.textContent="Opening stories…";
    panel.showModal();
    await loadLibrary();
    if(ticket!==epoch||!panel.open)return;
    if(!library.length){
      reader.innerHTML='<button class="dark">Retry stories</button>';
      reader.querySelector("button").onclick=()=>{panel.addEventListener("close",()=>$("#taraStories").click(),{once:true});close()};
      return;
    }
    drawChapters();
    const selected=library.find(c=>c.id===detail.id);
    const track=load("last",null)?.track??load("nextRecording",1);
    const row=selected||library.find(c=>c.track===track)||library[0];
    open(row,selected?detail.scene:undefined);
  });
}

import { lotus } from "./bloom.js?v=0e1335bc58dc";
const bloom = document.createElement("div");
bloom.id = "liveBloom";
bloom.className = "aura";
bloom.innerHTML = '<div class="arrival">' + lotus("liveTara") + "</div>";
$("#talk .space").prepend(bloom);
const source = document.createElement("span");
source.className = "petal";
source.innerHTML = lotus("launchTara");
$("#liveTalk").prepend(source);

// Source text from corpus/gita.json. Applications are separate from the translation.
const readings = [
  [
    "6.26",
    "यतो यतो निश्चरति मनश्चञ्चलमस्थिरम् ।\nततस्ततो नियम्यैतदात्मन्येव वशं नयेत् ॥ २६ ॥",
    "As often as the wavering and unsteady mind goeth forth, so often reining it in, let him bring it under the control of the Self.",
    "Each time the mind wanders, bring it back. The return itself is the practice. When your hand reaches for the phone again, notice the urge, then finish one small thing before you check."
  ],
  [
    "2.47",
    "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि ॥ ४७ ॥",
    "Thy business is with the action only, never with its fruits; so let not the fruit of action be thy motive, nor be thou to inaction attached.",
    "You can choose your effort. You can’t choose the result. Krishna also warns against giving up. While you wait, write down one thing still in your hands and give it ten minutes."
  ],
  [
    "17.15",
    "अनुद्वेगकरं वाक्यं सत्यं प्रियहितं च यत् ।\nस्वाध्यायाभ्यसनं चैव वाङ्मयं तप उच्यते ॥ १५ ॥",
    "Speech causing no annoyance, truthful, pleasant and beneficial, the practice of the study of the Scriptures, are called the austerity of speech.",
    "Krishna puts truth, kindness and usefulness together. Before a difficult conversation, try saying what happened and what you need, without guessing the other person’s motives."
  ],
  [
    "3.35",
    "श्रेयान्स्वधर्मो विगुणः परधर्मात्स्वनुष्ठितात् ।\nस्वधर्मे निधनं श्रेयः परधर्मो भयावहः ॥ ३५ ॥",
    "Better one's own duty, though destitute of merit, than the duty of another, well discharged. Better death in the discharge of one's own duty; the duty of another is full of danger.",
    "Arjuna is wrestling with his own duty. Try a smaller version of that question. If nobody could see your progress, what responsibility would still matter to you today?"
  ]
];
const concerns = all("#concerns button");
let selectedReading = 0;
function readVerse(index) {
  selectedReading = index;
  const [id, sa, en, note] = readings[index];
  concerns.forEach((b,i) => b.setAttribute("aria-pressed", String(index === i)));
  $("#ref").textContent = "Bhagavad Gita " + id;
  $("#shloka").textContent = sa;
  $("#meaning").textContent = note;
  $("#original p").textContent = en;
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    $("#pageText").animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:360,easing:"ease-out"});
}
concerns.forEach((b,i) => b.onclick = () => readVerse(i));
readVerse(0);
// One engraved sector repeated around the same lotus that opens in Tara.
const circleOf = (n,markup) => Array.from({length:n},(_,i)=>
  '<g transform="rotate('+(360*i/n)+')">'+markup+'</g>').join("");
function startFrom(button) {
  stop();
  ambient.pause();
  const box = button.getBoundingClientRect();
  const start=new DOMRect(box.left,box.top,box.height,box.height);
  start.sourceLotus=button.querySelector(".lotus");
  openTalk(start);
}
function currentVerse(){
  const id=load("verse","1.1");
  return typeof id==="string" && /^\d{1,2}\.\d{1,2}$/.test(id) ? id : "1.1";
}
function showVersePosition(){
  $("#openBook small").textContent=currentVerse()==="1.1" ? "Start with verse 1.1" : "Continue at "+currentVerse();
}
showVersePosition();
$("#openBook").onclick=()=>openEdition(currentVerse());
$("#myShelf").onclick=()=>$("#dayShelf").click();
sheet.addEventListener("close",()=>{if(document.body.dataset.pane==="saved")drawSaved()});
function filterSaved(){
  const query=fold($("#savedQuery").value);
  const rows=all("#shelfRows .savedEntry");
  $("#savedSearch").hidden=rows.length<5&&!query;
  let heading,visible=0;
  for(const item of $("#shelfRows").children){
    if(item.tagName==="H2"){heading=item;heading.hidden=true;continue}
    if(!item.classList.contains("savedEntry"))continue;
    item.hidden=!!query&&!fold(item.textContent+" "+heading.textContent).includes(query);
    if(!item.hidden){heading.hidden=false;visible++}
  }
  $("#savedNone").hidden=!rows.length||visible>0;
}
$("#savedQuery").oninput=filterSaved;
$("#savedReset").onclick=()=>{$("#savedQuery").value="";filterSaved();$("#savedQuery").focus()};
function drawSaved(){
  $("#savedScope").textContent=readerAccount?"Saved in this browser.":"Your guest shelf lasts until you close this tab.";
  const container=$("#shelfRows");
  const draw=()=>{
    container.replaceChildren();
    let group="";
    function add(title,caption,open,remove,section="Readings",painting="garden"){
      if(group!==section){
        group=section;
        const label=document.createElement("h2");
        label.textContent=section;container.append(label);
      }
      const row=document.createElement("div");
      row.innerHTML='<button class="shelfRead"><strong>'+esc(title)+'</strong><small>'+esc(caption)+'</small></button><button class="shelfRemove" aria-label="Remove '+esc(title)+'">'+icon("X")+'</button>';
      const art=document.createElement("img");
      art.src="assets/"+painting+".jpg";art.loading="lazy";art.alt="";
      row.className="savedEntry";
      row.querySelector(".shelfRead").prepend(art);
      row.querySelector(".shelfRead").onclick=open;
      row.lastChild.onclick=()=>{remove();shelfCount();draw()};
      container.append(row);
    }
    const practice=kept();
    if(practice)add(practice.action,"Today’s practice · "+practice.ref,()=>reviewPractice(practice),()=>{save("todayPractice",null);showPractice()},"Practice","braj");
    savedReadingRows(add);
    for(const id of [...savedVerses].reverse()){
      add("Bhagavad Gita "+id,"Read verse",()=>openEdition(id),()=>{
        savedVerses.delete(id);save("savedVerses",[...savedVerses]);
      },"Verses");
    }
    for(const track of [...saved].reverse()){
      const c=library.find(item=>item.track===track);
      if(c)add(c.title,(c.kanda==="bala"?"Bala":"Ayodhya")+" Kanda, chapter "+c.ordinal,()=>openChapter(track),()=>{
        saved.delete(track);save("saved",[...saved]);render();
      },"Recordings",chapterCover(track));
    }
    if(!container.children.length){
      $("#savedQuery").value="";
      container.innerHTML='<div class="emptyShelf"><img src="assets/hermitage.jpg" alt=""><div><h2>A place to return to</h2><p>Choose Save while reading a lesson or listening to a chapter. You can pick it up here.</p><a href="#explore">Find a reading</a><a href="#library">Browse recordings</a></div></div>';
    }
    filterSaved();
  };
  draw();
  refreshSaved=()=>{if(document.body.dataset.pane==="saved")draw()};
  data?.then(refreshSaved);
};
all("[data-feature]").forEach(button=>{
  button.onclick=()=>openChapter(Number(button.dataset.feature));
});
$("#discuss").onclick = () => {
  startFrom($("#discuss"));
  const ask = $("#ask");
  if (!ask.value.trim() && !ask.disabled) {
    ask.value = concerns[selectedReading].textContent + " How can I apply Bhagavad Gita " + readings[selectedReading][0] + " to this?";
    ask.dispatchEvent(new Event("input"));
  }
  ask.focus({preventScroll:true});
};
// Keep the full edition out of the initial page download.
let edition, verseRequest, readerRequest = 0;
async function loadVerses(){
  verseRequest ??= readingFile("gita.json").catch(error=>{verseRequest=null;throw error});
  edition=await verseRequest;
  return edition;
}
$("#readGita").onclick=()=>openEdition(readings[selectedReading][0]);
let navigationVersion=0;
function discussReading(prompt,source=$("#askLesson")){
    const origin=navigationVersion;
    const rect=source.getBoundingClientRect();
    const position=sheet.scrollTop;
    $("#talk").addEventListener("close",()=>{
      if(origin!==navigationVersion||running||!source.isConnected||sheet.open||document.querySelector("dialog[open]"))return;
      sheet.showModal();
      source.focus({preventScroll:true});
      sheet.scrollTop=position;
    },{once:true});
    sheet.close();
    openTalk(new DOMRect(rect.left,rect.top,rect.height,rect.height));
    const ask=$("#ask");
    if(!ask.value.trim()&&!ask.disabled){
      ask.value=prompt;
      ask.dispatchEvent(new Event("input"));
    }
    ask.focus({preventScroll:true});
  }
async function openEdition(firstVerse) {
  const request = ++readerRequest;
  modal(heading("Bhagavad Gita") + '<p role="status">Opening the book…</p>');
  const marker = content.firstElementChild;
  try {
    await loadVerses();
  } catch {
    if(marker.isConnected) marker.nextElementSibling.textContent="The book couldn’t load. Check your connection and reopen it.";
    return;
  }
  if(request !== readerRequest || !sheet.open || !marker.isConnected) return;
  modal(heading("Bhagavad Gita") + `
    <div id="verseTools">
      <select id="chapterPick" aria-label="Chapter"></select>
      <select id="versePick" aria-label="Verse"></select>
      <input type="search" id="verseFind" maxlength="90" placeholder="Search English, संस्कृत or 6.26" aria-label="Search verses">
    </div>
    <div id="verseBody" aria-live="polite"></div>
    <div id="verseNav"><button id="backVerse">${icon("ArrowLeft")} Previous</button><small id="verseCount"></small><button id="nextVerse">Next ${icon("ArrowRight")}</button></div>
    <div class="verseActions"><button id="saveVerse"></button><button id="verseAsk" class="link">Ask Tara about this verse ${icon("ArrowUpRight")}</button></div>
  `);
  const chapters=$("#chapterPick"), verses=$("#versePick"), search=$("#verseFind"), body=$("#verseBody");
  const chapterOf=r=>r.id.split(".")[0];
  for(const n of new Set(edition.map(chapterOf))) chapters.add(new Option("Chapter "+n,n));
  let rows=edition, at=0;
  const normalize=t=>t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[०-९]/g,c=>String(c.charCodeAt(0)-2406)).replace(/\s+/g," ").trim();
  const index=edition.map(r=>normalize([r.sa,r.roman,r.en].join(" ")));
  function render() {
    const row=rows[at];
    $("#backVerse").disabled=at===0;
    $("#nextVerse").disabled=at+1>=rows.length;
    $("#verseCount").textContent=rows.length ? (at+1)+" / "+rows.length : "0 results";
    $(".verseActions").hidden=!row;
    if(row){
      const pin=$("#saveVerse"), on=savedVerses.has(row.id);
      pin.innerHTML=icon(on?"BookmarkCheck":"Bookmark")+(on?"Saved":"Save");
      pin.setAttribute("aria-pressed",String(on));
      pin.onclick=()=>{
        if(on)savedVerses.delete(row.id);else savedVerses.add(row.id);
        save("savedVerses",[...savedVerses]);shelfCount();render();
      };
    }
    if(!row){body.textContent="No matching verse. Try a shorter phrase or a chapter and verse number.";return}
    if(!search.value && currentVerse()!==row.id){save("verse",row.id);showVersePosition()}
    const ch=chapterOf(row);
    chapters.value=ch;
    if (verses.dataset.chapter!==ch) {
      verses.replaceChildren();
      for(const r of edition.filter(x=>chapterOf(x)===ch)) verses.add(new Option("Verse "+r.id.split(".")[1],r.id));
      verses.dataset.chapter=ch;
    }
    verses.value=row.id;
    const open=body.querySelector("details")?.open;
    turnPage(body);
    body.innerHTML='<small>Bhagavad Gita '+esc(row.id)+', Besant 1922</small><p lang="sa">'+esc(row.sa)+'</p><p>'+esc(row.en)+'</p><details'+(open?' open':'')+'><summary>Transliteration</summary><p>'+esc(row.roman)+'</p></details>';
  }
  function navigate(id) {
    search.value="";
    rows=edition;
    at=Math.max(0,rows.findIndex(r=>r.id===id));
    render();
  }
  chapters.onchange=()=>navigate(chapters.value+".1");
  verses.onchange=()=>navigate(verses.value);
  search.oninput=()=>{
    const q=normalize(search.value);
    if(!q)return navigate(currentVerse());
    rows=edition.filter((r,i)=>/^\d+[.:]\d+$/.test(q)?r.id===q.replace(":","."):index[i].includes(q));
    at=0;render();
  };
  $("#backVerse").onclick=()=>{if(at>0){at--;render();sheet.scrollTop=0}};
  $("#nextVerse").onclick=()=>{if(at+1<rows.length){at++;render();sheet.scrollTop=0}};
  $("#verseAsk").onclick=()=>{
    if(!rows[at])return;
    const row=rows[at];
    const text=row.en.length>210?row.en.slice(0,208).replace(/\s+\S*$/u,"")+"…":row.en;
    discussReading("I’m reading Bhagavad Gita "+row.id+" in Besant’s translation. “"+text+"” Who is speaking, and what does this mean in context? Give me an example from ordinary life.",$("#verseAsk"));
  };
  navigate(firstVerse);
};

// Suspend ornamental motion while a reader or conversation covers the lake.
const lake = $("#home");
if ("IntersectionObserver" in window) {
  const visibility = new IntersectionObserver(([entry]) => {
    lake.classList.toggle("away",!entry.isIntersecting);
  });
  visibility.observe(lake);
}

// Modern exercises inspired by the selected verse. The prompts are editorial,
// never presented as translations or generated replies from Tara.
const minutes = [
  [
    ["Let the phone wait.", "Notice the impulse to check. Rest your hands somewhere comfortable and let your breath find its own pace.", "फ़ोन को थोड़ा इंतज़ार करने दें।", "जवाब देखने की इच्छा पर ध्यान दें। हाथों को आराम से रखें और साँस को अपनी चाल से चलने दें।"],
    ["Come back once.", "Pick one sound nearby. When your mind goes back to the message, gently listen for the sound again.", "फिर लौटें।", "आसपास की कोई एक आवाज़ चुनें। जब मन उस संदेश की ओर जाए, धीरे से उसी आवाज़ पर लौट आएँ।"],
    ["Choose a stopping point.", "Picture one small thing you can finish before looking again. Even putting a cup away counts.", "एक छोटा काम चुनें।", "अगली बार फ़ोन देखने से पहले कौन सा छोटा काम पूरा कर सकते हैं? चाय का कप उठाकर रखना भी काफ़ी है।"],
    ["What comes first?", "Before you check again, what will you do?", "पहले क्या करेंगे?", "दोबारा फ़ोन देखने से पहले कौन सा काम करेंगे?"]
  ],
  [
    ["Name the outcome.", "Think of the result you’re waiting for. Give it a few words, then let your shoulders soften.", "किसका इंतज़ार है?", "जिस नतीजे का इंतज़ार है, उसे मन ही मन कुछ शब्दों में कहें। कंधों को थोड़ा ढीला छोड़ दें।"],
    ["Separate effort from outcome.", "Picture two hands. In one, place the result. In the other, place what you can still do today.", "क्या आपके हाथ में है?", "कल्पना करें कि एक हथेली पर नतीजा है। दूसरी पर वह काम है जो आज भी आपके हाथ में है।"],
    ["Make the effort smaller.", "Choose a step small enough to start in ten minutes. Picture where you’ll be when you begin.", "पहला क़दम छोटा रखें।", "ऐसा काम चुनें जिसकी शुरुआत दस मिनट में हो सके। सोचें कि उसे कहाँ से शुरू करेंगे।"],
    ["What’s in your hands?", "Which step will you take while you wait?", "अब क्या करेंगे?", "इंतज़ार के बीच आपका अगला छोटा क़दम क्या होगा?"]
  ],
  [
    ["Remember the moment.", "Picture what happened as a silent scene. What could a person in the room have seen?", "वह पल याद करें।", "जो हुआ उसे बिना आवाज़ के एक दृश्य की तरह देखें। वहाँ मौजूद किसी और को क्या दिखता?"],
    ["Take out the guess.", "Try describing the event without deciding why they did it. Replace “you ignored me” with what you actually noticed.", "अंदाज़ा हटा दें।", "उनकी मंशा तय किए बिना बात कहकर देखें। ‘तुमने मुझे अनदेखा किया’ की जगह वही कहें जो आपने देखा।"],
    ["Find a kind request.", "What would help next time? Say it quietly to yourself as a request the other person could answer.", "एक विनती सोचें।", "अगली बार क्या मददगार होगा? मन ही मन ऐसे कहें कि सामने वाले को जवाब देने की जगह मिले।"],
    ["Try the first sentence.", "What could you say that is both honest and kind?", "पहला वाक्य सोचें।", "बात सच्ची भी हो और कोमल भी, तो शुरुआत कैसे करेंगे?"]
  ],
  [
    ["Notice the comparison.", "Whose progress are you measuring yours against? Notice one thing you admire about them.", "तुलना को पहचानें।", "आप अपनी राह किसकी राह से मिला रहे हैं? उनकी कोई एक बात सोचें जो आपको अच्छी लगती है।"],
    ["Look at your own day.", "Think of one responsibility in your life they may know nothing about. Let it count.", "अपने दिन को देखें।", "अपनी एक ऐसी ज़िम्मेदारी याद करें जिसके बारे में शायद उन्हें कुछ पता ही न हो। उसे भी महत्व दें।"],
    ["Imagine no audience.", "If no one could see your progress, what would still be worth doing today?", "अगर कोई न देखे तो?", "अगर आपकी प्रगति किसी को दिखाई न दे, तब भी आज क्या करना आपके लिए ज़रूरी होगा?"],
    ["Choose your measure.", "What would make today feel worthwhile to you?", "अपना पैमाना चुनें।", "आज के दिन को आपके लिए क्या सार्थक बनाएगा?"]
  ]
];
const minute = $("#reflection"), note=$("#minuteNote"), motion=matchMedia("(prefers-reduced-motion: reduce)");
$("#minuteFlower").innerHTML=lotus("practiceTara");
const ticks=$(".minuteDial>svg");
ticks.insertAdjacentHTML("afterbegin",`<g transform="translate(102 102)" stroke="#ffd79c">
  ${circleOf(60,'<path d="M0 -93v2" opacity=".58"/>')}
  ${circleOf(3,'<path d="M0 -98L2 -93L0 -88L-2 -93Z" fill="#ffddab"/>')}
</g>`);
let hindi=false, topic=0, spent=0, since=0, ticker, step=-1, activeMinute=false;
const say=(en,hi)=>hindi?hi:en;
function minuteStatus(){
  const play=$("#minutePlay");
  play.innerHTML=icon(activeMinute?"Pause":"Play");
  play.setAttribute("aria-label",activeMinute?say("Pause","रोकें"):say("Resume","जारी रखें"));
  minute.classList.toggle("paused",!activeMinute);
}
function pauseMinute(){
  if(activeMinute) spent=Math.min(60000,spent+performance.now()-since);
  activeMinute=false;
  clearTimeout(ticker);
  minuteStatus();
}
function paintMinute(force=false){
  clearTimeout(ticker);
  const ms=Math.min(60000,spent+(activeMinute?performance.now()-since:0));
  const next=Math.floor(ms/20000), done=next===3;
  if(done && activeMinute) pauseMinute();
  if(next!==step || force){
    const changed=step!==next;
    step=next;
    const copy=minutes[topic][step];
    minute.lang=say("en","hi");
    minute.classList.toggle("finished",done);
    $("#minuteRef").textContent=say("Gita ","गीता ")+readings[topic][0];
    $("#minuteLang").textContent=say("हिन्दी","English");
    $("#minuteLang").lang=say("hi","en");
    $("#minuteClose").setAttribute("aria-label",say("Close reflection","बंद करें"));
    $("#minuteStep").textContent=done?say("Your reflection","आपका विचार"):say("Reflection","मनन")+" 0"+(step+1)+" / 03";
    $("#minuteTitle").textContent=copy[hindi?2:0];
    $("#minutePrompt").textContent=copy[hindi?3:1];
    $("#minuteControls").hidden=done;
    $("#minuteEnd").hidden=!done;
    $("#minuteSkip").textContent=say("Skip to reflection","सीधे विचार पर जाएँ");
    $("#minuteLabel").textContent=say("A note for yourself (optional)","अपने लिए कुछ शब्द (वैकल्पिक)");
    $("#minutePrivacy").textContent=say("Only added to a draft if you choose Tara. Close to discard.","तारा चुनने पर ही ये शब्द संदेश में जुड़ेंगे। बंद करने पर मिट जाएँगे।");
    $("#minuteTalk").textContent=say("Take this to Tara","तारा से बात करें");
    $("#minuteDone").textContent=say("Finish","समाप्त करें");
    minuteStatus();
    if(changed && !motion.matches) $("#minuteWords").animate([{opacity:.45,transform:"translateY(7px)"},{opacity:1,transform:"none"}],{duration:420});
    if(done && changed) $("#minuteTalk").focus({preventScroll:true});
  }
  $("#minuteTime").textContent=time(Math.ceil((60000-ms)/1000));
  $("#arc").setAttribute("stroke-dashoffset",Math.max(0,60-ms/1000-(activeMinute ? 1 : 0)));
  if(activeMinute)ticker=setTimeout(paintMinute,Math.max(16,1000-ms%1000));
}
function resumeMinute(){
  if(activeMinute || step===3)return;
  since=performance.now();activeMinute=true;minuteStatus();paintMinute();
}
$("#applyVerse").onclick=()=>{
  stop();ambient.pause();topic=selectedReading;step=-1;spent=0;note.value="";
  minute.showModal();minute.scrollTop=0;resumeMinute();
};
$("#minutePlay").onclick=()=>{if(activeMinute){pauseMinute();paintMinute()}else resumeMinute()};
$("#minuteSkip").onclick=()=>{pauseMinute();spent=60000;paintMinute()};
$("#minuteLang").onclick=()=>{hindi=!hindi;paintMinute(true)};
$("#minuteDone").onclick=$("#minuteClose").onclick=()=>minute.close();
minute.onclose=()=>{if(!minute.open){pauseMinute();note.value=""}};
window.addEventListener("pagehide",()=>{
  if(minute.open)minute.close();
  pauseMinute();note.value="";
});
document.addEventListener("visibilitychange",()=>{
  if(document.hidden && minute.open){pauseMinute();paintMinute()}
});
$("#minuteTalk").onclick=()=>{
  const position=$("#minuteTalk").getBoundingClientRect();
  const id=readings[topic][0], question=minutes[topic][3][hindi?3:1];
  const context=say(concerns[topic].textContent,["मेरा ध्यान बार-बार फ़ोन पर जा रहा है।","मुझे डर है कि मेहनत बेकार न जाए।","मुझे एक मुश्किल बात कहनी है।","मेरी तुलना बार-बार दूसरों से हो जाती है।"][topic]);
  const draft=[context,say("Gita ","गीता ")+id+", "+question,note.value.trim(),say("Help me choose one practical next step.","एक छोटा क़दम चुनने में मेरी मदद करें।")].filter(Boolean).join(" ");
  minute.close();
  openTalk(new DOMRect(position.left,position.top,position.height,position.height));
  const ask=$("#ask");
  ask.value=draft;
  ask.dispatchEvent(new Event("input"));
  ask.focus({preventScroll:true});
};


// The public index searches local editorial readings first. Larger editions load on demand.
{
  const input = $("#discoverQuery"), list = $("#learningResults"), more = $("#moreMatches");
  const groups = {
    "Everyday questions": ["choice","opposite","friend","lake","steady","night","reins","leap","g2","g6","wheel","earth"],
    "Vedas": ["Rigveda","Atharvaveda"],
    "Upanishads": ["Katha Upanishad","Kena Upanishad"],
    "Yoga Sutras": ["Yoga Sutras"],
    "Mahabharata": ["Mahabharata"],
    "Mantras & hymns": ["gayatri","tandava","omword","omrepeat","Rigveda"],
    "Bhagavad Gita": ["Bhagavad Gita"],
    "Ramayana": ["Ramayana"]
  };
  const questions = {
    choice:"How do I choose what’s good for me?", opposite:"Should I send that angry message?",
    friend:"Why am I jealous of a friend?", lake:"How can I be fair to my family?",
    steady:"How do I keep a habit going?", night:"What if I can’t stop worrying at night?",
    reins:"Why does my mind wander?", leap:"What if I doubt my own strength?",
    g2:"What if my work comes to nothing?",g6:"How do I bring my attention back?",
    wheel:"What can I give when I have little?",earth:"Can we belong and still be different?"
  };
  const synonyms = {
    choice:"decision choices confusion faisla फैसला", opposite:"anger conflict gussa गुस्सा क्रोध",
    friend:"envy comparison jalan जलन", night:"sleep overthinking neend चिंता chinta",
    steady:"discipline consistency aadat आदत", reins:"focus concentration dhyan ध्यान",
    leap:"courage confidence himmat हिम्मत",lake:"justice family न्याय parivar",
    gayatri:"gayathri mantra मंत्र",tandava:"shiv tandav mantra stotra stotram स्तोत्र",
    omrepeat:"chanting mantra jap जप", g2:"results phal कर्म", g6:"meditation dhyaan ध्यान"
  };
  let group=Object.keys(groups)[0], limit=6, articles=[], rows=[], pending, extra, debounce;
  const normalize = s => fold(s).replace(/[^\p{L}\p{M}\p{N}.]+/gu," ").trim()
    .replace(/\bgeeta\b/g,"gita").replace(/\bramayan\b/g,"ramayana").replace(/\bmahabharat\b/g,"mahabharata");
  function entry(title,subtitle,search,action,id="",book=""){
    return {title,subtitle,action,id,book,head:normalize(title+" "+subtitle),body:normalize(search)};
  }
  const courses = [
    ["The first steps","दीया, गायत्री और जप","Why light a diya? Follow fire, sunlight and sound into daily practice.",["diya","sun","gayatri","omword","omrepeat","tandava"]],
    ["One difficult choice","एक कठिन निर्णय","Meet Nachiketa at Yama’s door and follow the questions he asks.",["guest","boon","choice","reins"]],
    ["Yoga beyond the mat","आसन से आगे","Work with distraction, comparison and the urge to lash out.",["seat","mind","steady","friend","opposite"]],
    ["The Mahabharata","महाभारत","Three tests of attention, responsibility and fairness.",["target","hawk","lake"]],
    ["The Kena Upanishad","केन उपनिषद्","Why couldn’t fire burn a single straw?",["straw","wind","uma"]],
    ["The Vedic hymns","वैदिक सूक्त","Explore belonging, generosity and the mystery of creation.",["earth","wheel","night"]],
    ["The Ramayana","रामायण","Follow the story through a bow, a pair of sandals and a ring.",["bird","bow","sandals","jatayu","sampati","leap","ring","bridge"]],
    ["The Bhagavad Gita","भगवद्गीता","One reading from each chapter, from Arjuna’s grief to his choice.",Array.from({length:18},(_,i)=>"g"+(i+1))]
  ];
  const completed=new Set(load("finishedReadings",[]));
  const lesson=id=>articles.find(a=>a.id===id);
  const showLesson=a=>a.sa?recite(a):read(a);
  $("#guideSource").onclick=()=>openTeaching(fieldNotes[chosen]);
  $("#filmAction").addEventListener("mantra",()=>openTeaching(fieldNotes[0]));
  async function openTeaching(item){
    if(!item.source)return openEdition(item.gita||"2.47");
    if(!articles.length)await refresh();
    const a=lesson(item.source);
    if(a)showLesson(a);
    else notify("Reading unavailable. Please try again.");
  };
  all("[data-reading]").forEach(b=>b.onclick=async()=>{
    if(!articles.length)await refresh();
    const a=lesson(b.dataset.reading);
    if(a)showLesson(a);
    else notify("The reading didn’t load. Please try again.");
  });
  // All selection happens on the device. No conversation leaves the page until Send.
  const dayAudio=$("#dayAudio"), dayFlower=$("#dayFlower");
  dayFlower.innerHTML=lotus("todayLotus");
  const air=document.createElement("span");
  air.className="air";
  air.setAttribute("aria-hidden","true");
  $(".dayTara").prepend(air);
  for(const sky of [air,$("#talk .air")]){
    for(let i=1;i<=(sky===air?16:38);i++){
      const dot=document.createElement("i");
      dot.style.cssText="--x:"+(i*61%100)+"%;--y:"+(i*37%100)+"%;--size:"+(i%4+2)+"px;--speed:"+(5+i%7)+"s;--delay:-"+(i%9)+"s";
      sky.append(dot);
    }
  }
  dayFlower.onclick=()=>$("#dayChat").click();
  $("#dayBreathe").onclick=()=>focusPractice(0);
  $("#dayChants").onclick=()=>{
    input.value="";
    clearTimeout(debounce);
    $('#subjects [data-group="Mantras & hymns"]').click();
    location.hash="explore";
  };
  $("#dayOm").onclick=()=>{
    modal('<div class="omRoom"><div id="omFlower">'+lotus("omLotus")+'</div><h2>Chant Om</h2><p>Take a comfortable breath. Let the sound soften into a hum. Tap once after each round.</p><button class="dark" id="omRound">Count a round</button><output aria-live="polite">0 of 3</output></div>');
    const count=$("#omRound");
    let rounds=0;
    count.onclick=()=>{
      if(rounds===3){sheet.close();return}
      rounds++;
      $(".omRoom output").textContent=rounds+" of 3";
      if(!motion.matches)$("#omFlower").animate([{scale:1},{scale:1.15},{scale:1}],{duration:850});
      if(rounds===3){
        $(".omRoom p").textContent="Rest for a moment and notice the quiet after the sound.";
        count.textContent="Finish";
      }
    };
  };
  $("#dayChat").onclick=()=>{startFrom(dayFlower);$("#ask").focus()};
  
  $("#dayCall").onclick=()=>{startFrom(dayFlower);$("#call").click()};
  // Editorial prompts. The visitor’s choice stays in this dialog.
  const exercises=[
 [
  "sun",
  [
   "What did you see at dawn?",
   "सुबह तुमने क्या देखा?"
  ],
  [
   "A child asks how the sun gets into the sky. You have one minute together at the window. Where do you begin?",
   "खिड़की पर खड़ा बच्चा पूछता है कि सूरज आसमान में कैसे आता है। आपके पास एक मिनट है। कहाँ से शुरू करेंगे?"
  ],
  [
   [
    "Watch the light on the wall.",
    "दीवार पर पड़ती रोशनी देखेंगे।",
    "The wall brightens before the sun comes into view. What would the poet make of that?",
    "सूरज दिखने से पहले दीवार चमक उठती है। कवि इसे कैसे देखता होगा?"
   ],
   [
    "Explain how Earth turns.",
    "धरती का घूमना समझाएँगे।",
    "That answers the question of motion. Now ask the child how the rising sun looks.",
    "इससे गति का सवाल सुलझता है। अब पूछिए कि उगता सूरज दिखता कैसा है।"
   ],
   [
    "Ask the child to draw it.",
    "बच्चे को चित्र बनाने देंगे।",
    "Look at the rays in the drawing. In the hymn they have a job to do.",
    "चित्र में किरणों को देखिए। सूक्त में इन्हें एक काम मिला है।"
   ]
  ]
 ],
 [
  "choice",
  [
   "An hour of your own",
   "अपना एक घंटा"
  ],
  [
   "You promised yourself an hour to learn music. A friend offers a ticket to a concert tonight. You can only do one.",
   "आपने संगीत सीखने के लिए एक घंटा रखा था। दोस्त के पास आज के कार्यक्रम का एक टिकट है। दोनों में से एक चुनना है।"
  ],
  [
   [
    "Keep the practice.",
    "रियाज़ करूँगा।",
    "What are you protecting tonight, the pleasure of playing or the fear of breaking a streak?",
    "आज आप किसे बचा रहे हैं, बजाने की खुशी को या रोज़ का क्रम टूटने के डर को?"
   ],
   [
    "Go to the concert.",
    "संगीत सुनने जाऊँगा।",
    "Hearing a master can change how you practise. What would you listen for?",
    "किसी उस्ताद को सुनकर रियाज़ का ढंग बदल सकता है। आप किस बात पर ध्यान देंगे?"
   ],
   [
    "Ask why I started learning.",
    "सोचूँगा कि सीखना क्यों शुरू किया था।",
    "If the aim was to play with friends, the answer might differ from preparing for an exam.",
    "दोस्तों के साथ बजाना और परीक्षा की तैयारी करना, दोनों में चुनाव अलग हो सकता है।"
   ]
  ]
 ],
 [
  "friend",
  [
   "Two messages arrive",
   "दो संदेश आए"
  ],
  [
   "Your closest friend gets the job you both wanted. Your rejection arrives just as they call. What can you honestly say?",
   "आप दोनों ने एक ही नौकरी चाही थी। दोस्त का चयन हुआ। आपको मना करने वाला संदेश आया और उसी पल उसका फ़ोन बजा। क्या कहेंगे?"
  ],
  [
   [
    "I want to hear everything.",
    "मुझे सब सुनना है।",
    "If you mean it, give them a moment to celebrate. Leave room for your own news later.",
    "अगर सच में सुनना चाहते हैं तो उन्हें खुश होने का समय दें। अपनी बात बाद में भी कह सकते हैं।"
   ],
   [
    "I’m happy for you and sad for me.",
    "तुम्हारी खुशी है और अपना दुख भी।",
    "Both feelings can be true. You can share your disappointment without asking your friend to fix it.",
    "दोनों भाव सच्चे हो सकते हैं। आप दुख बाँट सकते हैं और दोस्त से उसका हल भी नहीं माँगना पड़ता।"
   ],
   [
    "Can I call you tonight?",
    "शाम को फ़ोन करूँ?",
    "A little space can help you listen. Pick a time you can actually keep.",
    "थोड़ा समय लेकर शायद आप बेहतर सुन सकें। वही समय कहिए जब सच में बात कर पाएँ।"
   ]
  ]
 ],
 [
  "lake",
  [
   "Who gets a second chance?",
   "एक और अवसर किसे मिले?"
  ],
  [
   "At the lake, a Yaksha offers Yudhishthira one brother back. What would you ask yourself first?",
   "झील पर यक्ष ने युधिष्ठिर को एक भाई वापस पाने का अवसर दिया। आप सबसे पहले क्या सोचते?"
  ],
  [
   [
    "Who could protect the family?",
    "परिवार की रक्षा कौन करेगा?",
    "Strength could protect the brothers on the road ahead. Yudhishthira counted the sons each mother had left.",
    "आगे की राह में बल काम आता। युधिष्ठिर ने सोचा कि किस माँ का कौन सा बेटा बचा है।"
   ],
   [
    "Who would I miss most?",
    "किसकी कमी सबसे ज़्यादा खलेगी?",
    "Love pulls you toward one brother. Yudhishthira also considered the love of two mothers.",
    "मन किसी एक भाई की ओर खिंचता है। युधिष्ठिर ने दो माताओं के प्रेम का भी ध्यान रखा।"
   ],
   [
    "Whose family would be left alone?",
    "किसका परिवार अकेला रह जाएगा?",
    "You looked beyond the people at the lake. That was the heart of Yudhishthira’s choice.",
    "आपने उन लोगों के बारे में भी सोचा जो झील पर नहीं थे। यही बात युधिष्ठिर के चुनाव में दिखती है।"
   ]
  ]
 ],
 [
  "straw",
  [
   "When the expert gets stuck",
   "जब जानकार भी अटक जाए"
  ],
  [
   "You have solved harder problems for years. Today the simplest one defeats you in front of a new colleague. What happens next?",
   "बरसों से आप मुश्किल काम कर रहे हैं। आज एक नए साथी के सामने सबसे आसान काम अटक गया। अब क्या करेंगे?"
  ],
  [
   [
    "Try harder.",
    "और ज़ोर लगाऊँगा।",
    "Agni brings all his force to the task. Watch what the straw does.",
    "अग्नि भी अपनी पूरी शक्ति लगाते हैं। देखिए तिनके का क्या होता है।"
   ],
   [
    "Ask what I missed.",
    "पूछूँगा कि मुझसे क्या छूटा।",
    "The new colleague may see an assumption you stopped noticing years ago.",
    "नया साथी शायद वह धारणा देख पाए जिसे आपने बरसों पहले मान लिया था।"
   ],
   [
    "Admit I don’t know yet.",
    "कहूँगा कि अभी नहीं जानता।",
    "Agni’s return to the others matters as much as the failed attempt. Listen to what he admits.",
    "साथियों के पास अग्नि का लौटना भी उतना ही ज़रूरी है। सुनिए वे क्या स्वीकारते हैं।"
   ]
  ]
 ],
 [
  "wheel",
  [
   "The last seat at dinner",
   "खाने की आखिरी जगह"
  ],
  [
   "A neighbour who once fed you is struggling. Tonight you have enough to share. How would you offer it?",
   "कभी आपको खाना खिलाने वाला पड़ोसी आज मुश्किल में है। आपके पास बाँटने भर का खाना है। कैसे पूछेंगे?"
  ],
  [
   [
    "Invite them over.",
    "घर बुलाऊँगा।",
    "A place at your table can make giving feel ordinary. Let them choose whether to come.",
    "साथ बैठकर खाना सहज लग सकता है। आने का फ़ैसला उन्हें करने दें।"
   ],
   [
    "Offer to bring a meal.",
    "खाना पहुँचाने की बात करूँगा।",
    "Ask what would be useful. The answer might change what you bring.",
    "पूछिए क्या काम आएगा। शायद जवाब सुनकर आप कुछ और लेकर जाएँ।"
   ],
   [
    "Remind them of their kindness.",
    "उनकी पुरानी मदद याद दिलाऊँगा।",
    "Remembering how your roles have changed brings you close to the hymn’s image.",
    "कभी लेने वाला आज दे रहा है। यही बदलाव सूक्त के चित्र के करीब है।"
   ]
  ]
 ],
 [
  "leap",
  [
   "Before the first step",
   "पहले कदम से पहले"
  ],
  [
   "A friend has stopped volunteering ideas after a setback. You remember a time they carried the whole team. How do you begin?",
   "एक असफलता के बाद दोस्त ने सुझाव देना छोड़ दिया है। आपको याद है जब उसने पूरी टीम सँभाली थी। बात कैसे शुरू करेंगे?"
  ],
  [
   [
    "Tell them they can do it.",
    "कहूँगा कि तुम कर सकते हो।",
    "Encouragement is easier to believe when it comes with a memory.",
    "हौसला देने वाली बात के साथ कोई याद हो तो उस पर भरोसा करना आसान होता है।"
   ],
   [
    "Recall what they did last time.",
    "पिछली बार का उनका काम याद दिलाऊँगा।",
    "A specific memory gives them evidence they can recognise. Notice how Jambavan does this.",
    "किसी खास घटना को वे खुद पहचान सकते हैं। देखिए जाम्बवान कैसे याद दिलाते हैं।"
   ],
   [
    "Sit with them first.",
    "पहले साथ बैठूँगा।",
    "You noticed the silence. Jambavan also notices someone sitting apart.",
    "आपने चुप्पी पर ध्यान दिया। जाम्बवान की नज़र भी अलग बैठे साथी पर जाती है।"
   ]
  ]
 ],
 [
  "g17",
  [
   "The mistake in the meeting",
   "बैठक में एक गलती"
  ],
  [
   "A teammate has just given the wrong number. The group is about to make a decision. What do you say?",
   "साथी ने अभी गलत आँकड़ा बताया। उसी पर फ़ैसला होने वाला है। आप क्या कहेंगे?"
  ],
  [
   [
    "That’s wrong.",
    "यह गलत है।",
    "You have stopped the error. Can you give the correct figure without making the person the subject?",
    "आपने गलती रोक दी। क्या व्यक्ति पर बात लाए बिना सही आँकड़ा बता सकते हैं?"
   ],
   [
    "Can we check the latest figures?",
    "क्या हम नए आँकड़े देख लें?",
    "You give everyone a way to check. Make sure the decision actually waits.",
    "आपने सबको जाँचने का मौका दिया। ध्यान रहे कि फ़ैसला जाँच के बाद ही हो।"
   ],
   [
    "I’ll tell them afterwards.",
    "बाद में अलग से बताऊँगा।",
    "Privacy protects dignity. What might the delay cost everyone at the table?",
    "अलग बात करने से सम्मान बचता है। देर होने का असर बाक़ी लोगों पर क्या होगा?"
   ]
  ]
 ]
];
  $("#lakeStart").onclick=lakeChoice;
  function lakeChoice(){return exercise(3)}
  async function exercise(index){
    if(!articles.length)await refresh();
    const [id,titles,story,choices]=exercises[index],a=lesson(id);
    if(!a)return notify("Reading unavailable. Please try again.");
    let lang=load("lessonLanguage",1)===0?1:0, selected=-1;
    const ref=a.book+" "+a.ref;
    modal('<div class="lakeTrial"><div class="lakePanel"><img src="assets/'+(readingPlate(id)?.[0]||"garden")+'.jpg" alt=""><small>'+esc(ref)+'</small></div><div id="lakeBody"></div></div>');
    const host=$("#lakeBody");
    function renderChoice(){
      const t=(en,hi)=>lang?hi:en;
      host.lang=t("en","hi");
      host.innerHTML='<div class="choiceLabel"><small>'+t(id==="lake"?"Epic retelling":"A modern reflection",id==="lake"?"महाभारत से कथा":"आज का प्रसंग")+'</small><button id="trialLanguage">'+t("हिन्दी","English")+'</button></div>';
      if(selected<0){
        host.insertAdjacentHTML("beforeend",'<h2 tabindex="-1">'+esc(titles[lang])+'</h2><p>'+esc(story[lang])+'</p>');
        choices.forEach((option,n)=>{
          const b=document.createElement("button");
          b.textContent=option[lang];b.onclick=()=>{selected=n;renderChoice()};
          host.append(b);
        });
      }else{
        const choice=choices[selected][lang];
        const passage=a.pages[id==="g17"?0:1][1-lang];
        host.insertAdjacentHTML("beforeend",'<blockquote>'+esc(choice)+'</blockquote><p>'+esc(choices[selected][2+lang])+'</p><small>'+t("From the lesson","पाठ से")+'</small><h2 tabindex="-1">'+esc(a.title[1-lang])+'</h2><p>'+esc(passage)+'</p><div class="lakeNext"><button class="dark" id="lakeRead">'+t("Read the lesson","पाठ पढ़ें")+'</button><button id="lakeAsk">'+t("Discuss with Tara","तारा से पूछें")+'</button></div><button id="lakeAgain">'+t("Choose again","फिर चुनें")+'</button>');
        $("#lakeRead").onclick=()=>{save("lessonLanguage",1-lang);read(a,1-lang)};
        $("#lakeAsk").onclick=()=>discussReading(story[lang]+t(" My choice was “"," मेरा चुनाव था “")+choice+t("”. What does ","”। ")+ref+t(" help me see, and where might the comparison break down?"," से इस स्थिति को कैसे समझूँ? इस तुलना की सीमा क्या है?"),$("#lakeAsk"));
        $("#lakeAgain").onclick=()=>{selected=-1;renderChoice()};
      }
      $("#trialLanguage").onclick=()=>{lang=1-lang;renderChoice()};
      sheet.scrollTop=0;
      host.querySelector("h2").focus({preventScroll:true});
      turnPage(host);
    }
    renderChoice();
  }
  function paintHome(){
    const name=load("displayName","");
    $("#todayGreeting").textContent=name?"Namaste, "+name:"Namaste";
    const last=load("last",null);
    const next=load("nextRecording",1);
    const current=library.find(c=>c.track===last?.track&&last.scene<c.sceneCount);
    const chapter=current||library.find(c=>c.track===next)||library[0];
    const label=current?"Continue listening":chapter?.track>1?"Next chapter":"Hindi storytelling with Siya";
    const place=chapter?(chapter.kanda==="bala"?"Bala":"Ayodhya")+" Kanda · "+chapter.ordinal:"Bala Kanda · 1";
    dayAudio.innerHTML='<img alt="" src="assets/'+chapterCover(chapter?.track||1)+'.jpg">'+
      '<span class="dayCaption"><small>'+label+'</small><strong>Ramayana</strong>'+
      '<span lang="hi">'+esc(chapter?.title||"")+'</span><span class="dayTrack"><i>'+icon("Play")+'</i>'+place+
      (current?" · Scene "+(last.scene+1)+" · "+time(last.seconds):" · Hindi")+'</span></span>';
    dayAudio.onclick=()=>openChapter(chapter?.track||1);
    const items=$("#dayBookmarks"), picks=$("#dayPicks");
    items.replaceChildren();picks.replaceChildren();
    function add(host,title,meta,art,open){
      const b=document.createElement("button");
      b.innerHTML='<img alt="" src="assets/'+art+'.jpg"><span><small>'+esc(meta)+'</small><strong>'+esc(title)+'</strong></span>';
      b.onclick=open;host.append(b);
    }
    const art=id=>readingPlate(id)?.[0]||"garden";
    const lang=load("lessonLanguage",1);
    const title=a=>a.title[a.sa?1:lang];
    for(const id of [...savedLessons].reverse().slice(0,3)){
      const a=lesson(id);
      if(a)add(items,title(a),a.book,art(id),()=>showLesson(a));
    }
    for(const v of [...savedVerses].reverse().slice(0,3-items.childElementCount))
      add(items,"Bhagavad Gita "+v,"Saved verse","garden",()=>openEdition(v));
    const practice=kept();
    if(practice&&items.childElementCount<3)
      add(items,practice.action,"Your practice · "+practice.ref,"braj",()=>reviewPractice(practice));
    for(const track of [...saved].reverse()){
      if(items.childElementCount>=3)break;
      const recording=library.find(c=>c.track===track);
      if(recording)add(items,recording.title,(recording.kanda==="bala"?"Bala":"Ayodhya")+" Kanda · "+recording.ordinal,chapterCover(track),()=>openChapter(track));
    }
    const empty=!items.children.length;
    $("#shelfHeading").textContent=empty?"A choice by the lake":"Saved for you";
    if(empty){
      items.innerHTML='<button id="lakeToday"><img src="assets/maha.jpg" alt=""><span><small>Mahabharata</small><strong>Four brothers lie still. You can bring one back. How do you decide?</strong><em>Make your choice</em></span></button>';
      $("#lakeToday").onclick=lakeChoice;
    }
    $("#dayShelf").hidden=empty;
    const recent=load("lastReading",""), suggestions=new Map();
    function suggest(id,reason){
      const a=lesson(id);
      if((empty&&id==="lake")||!a||suggestions.has(id)||completed.has(id)||savedLessons.has(id))return;
      suggestions.set(id,{a,reason});
    }
    const pathFor=id=>courses.find(c=>c[3].includes(id));
    if(recent&&!completed.has(recent))suggest(recent,"Continue reading");
    const path=pathFor(recent);
    if(path){
      const ids=path[3],i=ids.indexOf(recent);
      const next=[...ids.slice(i+1),...ids.slice(0,i)].find(id=>!completed.has(id)&&!savedLessons.has(id));
      if(next)suggest(next,"From "+path[0]);
    }
    if(current)suggest(current.kanda==="bala"?"bow":"sandals","From your listening");
    for(const id of [...savedLessons].reverse()){
      const course=pathFor(id);
      if(course&&course!==path)suggest(course[3].find(x=>x!==recent&&!savedLessons.has(x)&&!completed.has(x)),"From "+course[0]);
    }
    for(const id of savedVerses)suggest("g"+id.split(".")[0],"From your saved verses");
    const hour=new Date().getHours();
    const opening=hour>=20||hour<5?"night":hour<12?"sun":"reins";
    suggest(opening,opening==="night"?"For the evening":opening==="sun"?"For the morning":"A pause for attention");
    const pool=["choice","lake","steady","leap","g2",...courses.flatMap(c=>c[3])];
    for(const id of pool){
      if(suggestions.size>=3)break;
      if(pathFor(id)!==path&&![...suggestions.keys()].some(k=>pathFor(k)===pathFor(id)))suggest(id,lesson(id)?.book);
    }
    for(const id of pool){
      if(suggestions.size>=3)break;
      suggest(id,lesson(id)?.book);
    }
    for(const {a,reason} of [...suggestions.values()].slice(0,3)){
      add(picks,lang===1&&questions[a.id]?questions[a.id]:title(a),reason,art(a.id),()=>showLesson(a));
    }
    if(!picks.children.length)picks.innerHTML='<a href="#learn">Explore all learning paths</a>';
  }
  function updateHome(){
    if(document.body.dataset.pane==="today")paintHome();
  }
  window.addEventListener("px-home",updateHome);
  sheet.addEventListener("close",updateHome);
  addEventListener("storage",e=>{
    if(!readerAccount||!e.key?.startsWith(shelfKey("")))return;
    const collections={savedLessons,savedVerses,saved,finishedReadings:completed};
    const key=e.key.slice(shelfKey("").length);
    if(Object.hasOwn(collections,key)){
      const values=load(key,[]);
      if(Array.isArray(values)){
        collections[key].clear();
        for(const id of values)collections[key].add(id);
        shelfCount();
        if(articles.length)renderPaths();
      }
    }
    if(!sheet.open&&key!=="last"&&!key.startsWith("position")){updateHome();refreshSaved?.()}
  });

  data.then(updateHome);
  const bookHindi={"Mahabharata":"महाभारत","Kena Upanishad":"केन उपनिषद्","Ramayana":"रामायण",
    "Bhagavad Gita":"भगवद्गीता","Atharvaveda":"अथर्ववेद","Yoga Sutras":"योगसूत्र",
    "Rigveda":"ऋग्वेद","Shiva Tandava Stotram":"शिव ताण्डव स्तोत्र","Katha Upanishad":"कठ उपनिषद्"};
  const pathIntroductions={
    diya:"दीया क्यों जलाते हैं? अग्नि, सूर्य और जप से जुड़ी अपनी रोज़ की परंपराओं को जानें।",
    guest:"यम के द्वार पर तीन रातें बिताने के बाद नचिकेता ने क्या माँगा?",
    seat:"जब मन भटके, तुलना होने लगे या क्रोध आए, तब योग का अभ्यास कैसे करें?",
    target:"ध्यान, ज़िम्मेदारी और न्याय की तीन कसौटियाँ।",
    straw:"अग्नि एक तिनका भी क्यों नहीं जला सके?",
    earth:"अपनापन, उदारता और सृष्टि का रहस्य वैदिक ऋचाओं में कैसे उभरते हैं?",
    bird:"एक धनुष, एक जोड़ी पादुकाएँ और एक अँगूठी से रामकथा की कड़ियाँ जोड़ें।",
    g1:"अर्जुन के विषाद से उनके निर्णय तक, हर अध्याय से एक पाठ।"
  };
  const pathLanguage=$("#pathLanguage");
  pathLanguage.onclick=()=>{
    save("lessonLanguage",load("lessonLanguage",1)===0?1:0);
    renderPaths(true);
  };
  const wideLearning=matchMedia("(min-width:1000px)");
  let selectedPath;
  function previewPath(path,animate=false){
    const [name,hindi,description,ids]=path;
    selectedPath=path;
    const detail=$("#pathDetail"), last=load("lastReading","");
    const current=ids.includes(last)&&!completed.has(last)?last:ids.find(id=>!completed.has(id));
    const done=ids.filter(id=>completed.has(id)).length;
    const art=readingPlate(ids[0]);
    const lang=load("lessonLanguage",1);
    const hi=lang===0;
    const title=hi?hindi:name;
    detail.lang=hi?"hi":"en";
    const progress=hi?ids.length+" में से "+done+" पाठ पूरे":done+" of "+ids.length+" lessons complete";
    const action=hi?(!current?"फिर पढ़ें":done||current===last?"आगे पढ़ें":"पढ़ना शुरू करें"):
      (!current?"Read again":done||current===last?"Continue reading":"Start reading");
    for(const b of all("#courseList button[data-path]")){
      if(wideLearning.matches)b.setAttribute("aria-pressed",String(b.dataset.path===ids[0]));
      else b.removeAttribute("aria-pressed");
    }
    detail.innerHTML='<div class="pathPainting"><img alt="" src="assets/'+(art?.[0]||"garden")+'.jpg">'+
      '<div><small>'+progress+'</small><h3 id="pathName">'+esc(title)+'</h3><p>'+esc(hi?pathIntroductions[ids[0]]:description)+'</p></div></div>'+
      '<div class="pathActions"><strong>'+(hi?"पाठ":"Lessons")+'</strong><button type="button" id="pathRead">'+
      action+'</button></div><div id="lessonMenu"></div>';
    const pathIndex=courses.indexOf(path);
    const intro=document.createElement("button");
    intro.className="tryChoice";
    intro.textContent=lang===0?"एक चुनाव करें":"Make a choice";
    intro.onclick=()=>exercise(pathIndex);
    $("#pathRead").before(intro);
    $("#pathRead").onclick=()=>read(lesson(current||ids[0]));
    for(const [n,id] of ids.entries()){
      const a=lesson(id);
      const row=document.createElement("button");
      const state=hi?(completed.has(id)?"पूरा हुआ":id===current?(id===last?"आगे पढ़ें":"अगला पाठ"):""):
        completed.has(id)?"Completed":id===current?(id===last?"Resume":"Up next"):"";
      row.innerHTML='<span>'+String(n+1).padStart(2,"0")+'</span><strong>'+esc(a.title[lang])+'</strong><small>'+esc(hi?bookHindi[a.book]||a.book:a.book)+'</small><em>'+state+'</em>';
      row.onclick=()=>read(a);
      $("#lessonMenu").append(row);
    }
    if(animate&&!motion.matches)detail.querySelector(".pathPainting img").animate([{opacity:.5,transform:"scale(1.04)"},{opacity:1,transform:"none"}],{duration:300,easing:"ease-out"});
  }
  wideLearning.addEventListener("change",()=>{if(selectedPath)previewPath(selectedPath)});
  function renderPaths(keepPath=false){
    const useHindi=load("lessonLanguage",1)===0;
    pathLanguage.disabled=false;
    pathLanguage.lang=useHindi?"en":"hi";
    pathLanguage.textContent=useHindi?"English":"हिन्दी";
    $("#learnTitle").lang=useHindi?"hi":"en";
    $("#learnTitle").textContent=useHindi?"सीखने की राहें":"Learning paths";
    const host=$("#courseList"), last=load("lastReading","");
    const sorted=[...courses].sort((a,b)=>Number(b[3].includes(last))-Number(a[3].includes(last)));
    host.replaceChildren();
    for(const path of sorted){
      const [title,hindi,description,ids]=path;
      const hi=load("lessonLanguage",1)===0;
      const done=ids.filter(id=>completed.has(id)).length;
      const current=ids.includes(last)&&!completed.has(last)?last:ids.find(id=>!completed.has(id))||ids[0];
      const resume=hi?(done===ids.length?"फिर पढ़ें":done||last===current?"आगे पढ़ें":"शुरू करें"):done===ids.length?"Revisit":done||last===current?"Continue":"Start";
      const b=document.createElement("button");
      b.innerHTML='<span><strong>'+esc(hi?hindi:title)+'</strong><small>'+esc(hi?pathIntroductions[ids[0]]:description)+'</small></span><span class="courseMeta">'+resume+' · '+done+(hi?' / ':' of ')+ids.length+'<progress value="'+done+'" max="'+ids.length+'"></progress></span>';
      b.dataset.path=ids[0];b.lang=hi?"hi":"en";
      const cover=readingPlate(ids[0]);
      if(cover)b.insertAdjacentHTML("afterbegin",'<img loading="lazy" alt="" src="assets/'+cover[0]+'.jpg">');
      b.onclick=()=>{
        if(!wideLearning.matches)return read(lesson(current));
        previewPath(path,true);
        const workspace=$(".pathWorkspace");
        if(workspace.getBoundingClientRect().top<60)workspace.scrollIntoView({behavior:motion.matches?"instant":"smooth"});
      };
      host.append(b);
      const trial=document.createElement("button");
      trial.className="phoneChoice";
      trial.textContent=hi?"एक चुनाव करें":"Make a choice";
      trial.setAttribute("aria-label",trial.textContent+" · "+(hi?hindi:title));
      trial.onclick=()=>exercise(courses.indexOf(path));
      host.append(trial);
    }
    previewPath((keepPath&&selectedPath)||sorted.find(path=>path[3].includes(last))||selectedPath||sorted[0]);
  }
  function legendMarkup(work){
    return '<strong>'+esc(work[2])+'</strong><small>'+esc(work[1])+' · Cleveland Museum of Art</small>';
  }
  wideLearning.addEventListener("change",()=>{
    const block=$("#content .study"), plate=$("#content .chapterPlate");
    if(!block||!plate)return;
    if(wideLearning.matches)block.before(plate);
    else block.querySelector(".readingActions").after(plate);
  });
  function studyTools(a,hi=false){
    const block=$(".study");
    const saveButton=document.createElement("button");
    saveButton.id="saveReading";
    const label=()=>{
      const pinned=savedLessons.has(a.id);
      saveButton.textContent=hi?(pinned?"सहेजा गया":"सहेजें"):(pinned?"Saved":"Save");
      saveButton.setAttribute("aria-pressed",String(pinned));
    };
    label();
    saveButton.onclick=()=>{
      if(savedLessons.has(a.id))savedLessons.delete(a.id);
      else savedLessons.add(a.id);
      save("savedLessons",[...savedLessons]);shelfCount();label();
    };
    const bar=document.createElement("div");
    bar.className="readingActions";
    const language=block.querySelector("#switchLesson");
    if(language)bar.append(language);
    bar.append(saveButton);
    const paragraphs=[...block.querySelectorAll(":scope > p")];
    if(paragraphs.length){
      const focus=document.createElement("button");
      focus.className="focusLine";
      focus.textContent=hi?"पंक्ति चुनें":"Ask about a passage";
      focus.setAttribute("aria-pressed","false");
      bar.append(focus);
      focus.onclick=()=>{
        const on=focus.getAttribute("aria-pressed")!=="true";
        focus.setAttribute("aria-pressed",String(on));
        focus.textContent=on?(hi?"रद्द करें":"Cancel selection"):(hi?"पंक्ति चुनें":"Ask about a passage");
        paragraphs.forEach(p=>{
          if(!on){p.textContent=p.textContent;return}
          const button=document.createElement("button");
          button.className="passagePrompt";
          button.textContent=p.textContent;
          button.onclick=()=>{
            const excerpt=button.textContent;
            const ref=(a.book||"Rigveda")+" "+a.ref;
            const prompt=hi
              ?ref+" के इस अंश का संदर्भ बताओ। “"+excerpt.slice(0,230)+(excerpt.length>230?"…":"")+"” आज के जीवन में इसका एक उदाहरण दो।"
              :"I’m reading "+ref+". Help me understand this passage in context. “"+excerpt.slice(0,210)+(excerpt.length>210?"…":"")+"” Where might this idea be misunderstood today?";
            discussReading(prompt,button);
          };
          p.replaceChildren(button);
        });
      };
    }
    block.prepend(bar);
    const work=readingPlate(a.id);
    if(work){
      const plate=document.createElement("figure");
      plate.className="chapterPlate";
      const img=document.createElement("img");
      img.src="assets/"+work[0]+".jpg";
      img.alt=work[2];
      const legend=document.createElement("figcaption");
      legend.innerHTML=legendMarkup(work);
      plate.append(img,legend);
      if(wideLearning.matches)block.before(plate);
      else bar.after(plate);
      const source=block.querySelector("details:not(.steps)");
      if(source){
        const caption=document.createElement("p");
        caption.className="artReference";
        caption.innerHTML=(hi?"चित्र":"Artwork")+" · "+museumLink(work)+" · Cleveland Museum of Art";
        source.append(caption);
      }
    }
    const course=courses.find(c=>c[3].includes(a.id));
    if(!course)return;
    save("lastReading",a.id);
    renderPaths();
    const ids=course[3], at=ids.indexOf(a.id), lang=hi?0:1;
    const menu=document.createElement("details");
    menu.className="steps";
    menu.innerHTML="<summary>"+esc(course[hi?1:0])+" · "+(at+1)+" / "+ids.length+"</summary>";
    for(const id of ids){
      const b=document.createElement("button");
      b.textContent=(completed.has(id)?"✓ ":"")+lesson(id).title[lang];
      if(id===a.id)b.setAttribute("aria-current","step");
      b.onclick=()=>read(lesson(id),lang);
      menu.append(b);
    }
    block.querySelector("h2").after(menu);
    const next=document.createElement("button");
    next.id="finishReading";
    const remaining=ids.slice(at+1).concat(ids.slice(0,at)).find(id=>!completed.has(id));
    next.textContent=remaining?(hi?"आगे पढ़ें · ":"Finish and read · ")+lesson(remaining).title[lang]:
      (hi?"पाठ पूरा करें":"Finish this path");
    next.onclick=()=>{
      if(!remaining&&completed.has(a.id)){sheet.close();location.hash="learn";return}
      completed.add(a.id);save("finishedReadings",[...completed]);
      if(remaining){read(lesson(remaining),lang);return}
      renderPaths();
      modal('<div class="study"><small>'+esc(course[hi?1:0])+'</small><h2>'+(hi?"सभी पाठ पूरे हुए":"All readings complete")+'</h2><p>'+esc(a.pages.at(-1)[lang])+'</p><button id="backToPaths" class="dark">'+(hi?"और पाठ चुनें":"Choose another path")+'</button></div>');
      $("#backToPaths").onclick=()=>{sheet.close();location.hash="learn"};
    };
    block.append(next);
    if(completed.has(a.id))next.textContent=remaining?(hi?"आगे पढ़ें · ":"Continue · ")+lesson(remaining).title[lang]:(hi?"सभी पाठ देखें":"See all paths");
  }
  savedReadingRows=add=>{
    for(const id of [...savedLessons].reverse()){
      const a=lesson(id);
      if(a)add(a.title[a.sa?1:load("lessonLanguage",1)],a.book,()=>showLesson(a),()=>{
        savedLessons.delete(id);save("savedLessons",[...savedLessons]);
      },"Readings",readingPlate(id)?.[0]);
    }
  };
  function recite(a){
    modal('<div class="study">'+heading("Rigveda "+esc(a.ref))+'<h2>'+esc(a.title[1])+'</h2><p lang="sa">'+esc(a.sa)+'</p><p>'+esc(a.roman)+'</p><small>Meaning in brief</small><p>'+esc(a.meaning)+'</p><details><summary>Text and edition</summary><p>'+esc(a.credit)+'</p><a href="'+esc(a.link)+'" rel="noopener" target="_blank">Source collection</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener" target="_blank">CC BY-SA 4.0</a></details><button class="dark" id="askLesson">Discuss with Tara</button></div>');
    studyTools(a);
    $("#askLesson").onclick=()=>discussReading("How is Rigveda "+a.ref+" understood in its original setting? "+a.sa+" What might I take from it today?");
  }
  function read(a,lang=load("lessonLanguage",1)){
    const hi=lang===0;
    const ref=a.book+" "+a.ref;
    modal('<div class="study"><button class="link" id="switchLesson">'+(hi?'English':'हिन्दी')+'</button><small>'+esc(hi?bookHindi[a.book]||a.book:a.book)+'</small><h2 lang="'+(hi?'hi':'en')+'">'+esc(a.title[lang])+'</h2>'+
      a.pages.map(pair=>'<p lang="'+(hi?'hi':'en')+'">'+esc(pair[lang])+'</p>').join("")+
      '<details><summary>'+(hi?'स्रोत और संदर्भ':'Source and context')+'</summary><p>'+esc(ref)+'</p><small>'+esc(a.credit)+'</small><p>'+(hi?'यह पाठ हमारी व्याख्या है।':'This reading is a Project X interpretation.')+'</p>'+
      (a.link?'<a href="'+esc(a.link)+'" target="_blank" rel="noopener">'+(hi?"मूल संस्करण":"Source edition")+'</a>':'<button class="link" id="sourceVerse">'+(hi?"श्लोक पढ़ें ":"Read verse ")+esc(a.ref)+'</button>')+'</details>'+
      (a.quiz.length===6?'<fieldset><legend>'+esc(a.quiz[lang])+'</legend>'+ (Math.random()<.5?[2,4]:[4,2]).map(i=>'<button class="answer" data-check="'+i+'">'+esc(a.quiz[i+lang])+'</button>').join("")+'<p role="status"></p></fieldset>':'')+
      '<button id="askLesson" class="dark">'+(hi?'तारा से पूछें':'Discuss with Tara')+'</button></div>');
    studyTools(a,hi);
    $("#switchLesson").onclick=()=>{save("lessonLanguage",1-lang);read(a,1-lang)};
    if($("#sourceVerse"))$("#sourceVerse").onclick=()=>openEdition(a.ref);
    all("[data-check]").forEach(b=>b.onclick=()=>{
      all("[data-check]").forEach(option=>option.setAttribute("aria-pressed",String(option===b)));
      $(".study [role=status]").textContent=b.dataset.check==="2"?(hi?"सही उत्तर।":"That’s right."):(hi?"फिर से पढ़कर देखिए।":"Read the passage again and try once more.");
    });
    $("#askLesson").onclick=()=>{
      const line=a.pages[Math.min(1,a.pages.length-1)][lang];
      const excerpt=line.length>195?line.slice(0,190).replace(/\s+\S*$/u,"")+"…":line;
      discussReading(hi?
        ref+" के बारे में यह व्याख्या पढ़ी। “"+excerpt+"” इसका संदर्भ क्या है? मैं इसे अपने जीवन से कैसे जोड़ूँ?":
        "I just read “"+a.title[1]+"” ("+ref+"). The lesson says “"+excerpt+"” "+(questions[a.id]||"How could I apply this in real life?"));
    };
  }
  function draw(){
    const q=normalize(input.value), words=q.split(" ").filter(Boolean);
    const keywords=words.filter(w=>!["how","to","i","a","in","my","the","do","can","about","tell","me","please","hai","ki","ka","ke","ko","है","के","में","का"].includes(w));
    const terms=keywords.length?keywords:words;
    const filter=groups[group];
    const hits=rows.filter(r=>!group||(filter.includes(r.book)&&(group!=="Mantras & hymns"||r.id.startsWith("rv:")))||filter.includes(r.id))
      .map(r=>{
        let score=0;
        for(const term of terms){
          if(r.head.split(" ").includes(term))score+=10;
          else if(r.head.includes(term))score+=5;
          else if(r.body.includes(term))score++;
          else return null;
        }
        return {r,score};
      }).filter(Boolean).sort((a,b)=>b.score-a.score ||
        (group==="Everyday questions"?filter.indexOf(a.r.id)-filter.indexOf(b.r.id):0));
    all("#subjects button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.group===group)));
    const shelfArt=({"Vedas":"braj","Upanishads":"deer","Yoga Sutras":"storm","Mahabharata":"maha","Mantras & hymns":"ashoka","Bhagavad Gita":"garden","Ramayana":"hermitage"})[group]||"forest";
    swapArt($("#shelfPainting"),shelfArt);
    list.replaceChildren();
    for(const {r} of hits.slice(0,limit)){
      const b=document.createElement("button");
      const art=readingPlate(r.id)?.[0];
      b.innerHTML=(art?'<img loading="lazy" src="assets/'+art+'.jpg" alt="">':"")+'<span><small>'+esc(r.subtitle)+'</small><strong>'+esc(r.title)+'</strong></span>';
      b.onclick=r.action;list.append(b);
    }
    more.hidden=hits.length<=limit;
    $("#resultHint").textContent=!hits.length?"No matches here. Try a shorter search or select All.":q||!group?hits.length+" result"+(hits.length===1?"":"s"):"";
  }
  async function refresh(){
    try{
      pending??=readingFile("lessons.json").then(payload=>{
        if(!Array.isArray(payload)||!payload.length)throw Error("Missing lessons");
        return payload;
      });
      const lessons=await pending;
      if(!articles.length){
        articles=lessons;
        renderPaths();refreshSaved?.();updateHome();
        rows=articles.map(a=>a.sa?entry(a.title[1],"Rigveda "+a.ref+" · Sanskrit",
          [a.title[0],a.sa,a.roman,a.meaning,"mantra मंत्र ऋग्वेद vedas",a.id==="rv:3.62.10"?"gayathri":""].join(" "),()=>recite(a),a.id,a.book):
          entry(questions[a.id]||a.title[1],a.book+(a.ref.length<12?" "+a.ref:"")+" · Reading",
          [a.title.join(" "),a.book.includes("Upanishad")?"upanishads उपनिषद":a.book==="Rigveda"?"veda vedas ऋग्वेद":a.book==="Yoga Sutras"?"yoga sutra patanjali योग":"",a.tags,a.ref,a.pages.flat().join(" "),synonyms[a.id]||""].join(" "),()=>read(a),a.id,a.book));
      }
      draw();
      if(!group||group==="Bhagavad Gita"||group==="Ramayana"){
        extra??=Promise.all([loadLibrary(),loadVerses()]).then(([d,verses])=>{
          if(!d)throw Error();
          rows.push(...verses.map(v=>entry("Bhagavad Gita "+v.id,"Read verse","गीता "+v.en+" "+v.sa+" "+v.roman,()=>openEdition(v.id),"","Bhagavad Gita")),
          ...library.map(c=>entry(c.title,"Ramayana · "+(c.kanda==="bala"?"Bala":"Ayodhya")+" "+c.ordinal,"रामायण "+c.keywords+" "+c.short+" "+c.topics,()=>openChapter(c.track),"","Ramayana")));
        });
        await extra;draw();
      }
    }catch{
      if(!articles.length){
        const list=$("#courseList");
        list.innerHTML='<p role="status">We couldn’t load your lessons.</p><button class="dark">Retry lessons</button>';
        list.querySelector("button").onclick=()=>{
          list.textContent="Loading lessons…";
          refresh();
        };
      }
      pending=extra=null;
      $("#resultHint").textContent="Part of the library couldn’t load. Select a topic to retry.";
    }
  }
  for(const name of ["",...Object.keys(groups)]){
    const b=document.createElement("button");b.dataset.group=name;b.textContent=name||"All";
    b.onclick=()=>{group=name;limit=6;refresh()};
    $("#subjects").append(b);
  }
  input.oninput=()=>{
    group=input.value.trim()?"":"Everyday questions";limit=6;
    clearTimeout(debounce);debounce=setTimeout(refresh,100);
  };
  more.onclick=()=>{limit+=12;draw()};
  refresh();
}

// A first visit starts with one worked example. Existing app links open their own sections.
function setView(){
  const directTalk=location.hash==="#summit";
  if(directTalk)history.replaceState(null,"","#today");
  const route=location.hash.slice(1);
  const target=route.startsWith("listen/")?"library":route;
  const app=["saved","today","summit","explore","learn","practice","tara","library","wisdom","about"].includes(target);
  document.body.classList.toggle("inApp",app);
  const pane=target;
  const brand=$("footer .brand");
  brand.href=app?"#today":"#home";
  const mark=$(app?"#desk .brand svg":".signature svg").cloneNode(true);
  mark.classList.add("mark");
  brand.querySelector("svg").replaceWith(mark);
  document.body.dataset.pane=app?target:"";
  if(target==="saved"){ $("#savedQuery").value="";queueMicrotask(drawSaved); }
  if(target==="today")queueMicrotask(()=>window.dispatchEvent(new Event("px-home")));
  all("#main>section").forEach(el=>el.classList.toggle("currentPane",el.id===pane));
  all("#links a").forEach(a=>{
    if(a.hash==="#"+target)a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
  if(target!=="practice"&&running)stop();
  if(app||route==="home")window.scrollTo({top:0,behavior:"instant"});
  if(directTalk)requestAnimationFrame(()=>{if(location.hash==="#today")$("#dayChat").click()});
}
window.addEventListener("hashchange",setView);
setView();
// Public examples are editorial applications. Only a deliberate Save records a practice ID.
const fieldNotes=[
  {id:"gayatri",roman:"dhiyo yo naḥ pracodayāt",meaning:"May he inspire our understanding.",ref:"Rigveda 3.62.10",verse:"धियो यो नः प्रचोदयात्",title:"A prayer for clearer sight",
   body:"The last words of Gayatri ask Savitr to inspire our understanding. Imagine saying the prayer just before making a difficult choice. Which would help more right now, getting the answer you hope for or seeing what you’ve overlooked?",
   action:"I’ll ask someone who sees this differently what I might be missing.", link:"Read the Sanskrit and meaning", source:"rv:3.62.10"},
  {id:"reins",roman:"manaḥ pragrahameva ca",meaning:"The mind is the reins.",ref:"Katha Upanishad 1.3.3",verse:"मनः प्रग्रहमेव च",title:"Who holds the reins?",
   body:"In the chariot that Yama describes, the mind is the reins and the intellect is the driver. The moment you notice you’re scrolling, you’re already in a position to steer again.",
   action:"Before I unlock my phone, I’ll name the one thing I came to do.", link:"Read the chariot teaching",source:"reins"},
  {id:"choice",roman:"śreyaśca preyaśca manuṣyametaḥ",meaning:"Both the good and the pleasant come to a person.",ref:"Katha Upanishad 1.2.2",verse:"श्रेयश्च प्रेयश्च मनुष्यमेतः",title:"The Monday after the offer",
   body:"Yama asks Nachiketa to distinguish what feels appealing from what serves him well. The pay rise may do both. Picture a Monday six months from now, from the morning commute to the hour you get home. What has the new job made possible?",
   action:"I’ll put both versions of an ordinary Monday on paper before I decide.", link:"Read Nachiketa’s lesson",source:"choice"},
  {id:"effort",roman:"mā te saṅgo’stvakarmaṇi",meaning:"Do not become attached to inaction.",ref:"Bhagavad Gita 2.47",verse:"मा ते सङ्गोऽस्त्वकर्मणि",title:"After the interview",
   body:"Krishna closes this verse with a warning about falling into inaction. You’ve done the interview. Replaying it can feel like preparation, long after you’ve stopped learning anything from it.",
   action:"I’ll write down one answer I’d change, then close my notes for today.", link:"Read the verse and translation"},
  {"id": "speak", "question": "How do I tell a friend they hurt me without hurting them back?", "ref": "Bhagavad Gita 17.15", "verse": "सत्यं प्रियहितं च यत्", "roman": "satyaṃ priyahitaṃ ca yat", "meaning": "What is truthful, kind and beneficial.", "title": "The part you can say plainly", "body": "Krishna puts truth and kindness in the same sentence. Try saying what happened before deciding what it meant. “I waited an hour and didn’t hear from you” leaves room for an explanation. “You don’t care about me” has already decided the ending.", "action": "I’ll start with what happened, then say what I need next time.", "link": "Read the verse and translation", "gita": "17.15"},
  {"id": "belong", "question": "Everyone at home has a different plan for my future. Where do I begin?", "ref": "Rigveda 10.191.2", "verse": "सं गच्छध्वं सं वदध्वं", "roman": "saṃ gacchadhvaṃ saṃ vadadhvaṃ", "meaning": "Come together. Speak together.", "title": "What are we trying to protect?", "body": "This hymn invites people to gather and speak together. In a family argument, a parent might be trying to protect your security while you’re trying to protect your freedom. Start there. You can hear the concern without giving up the choice.", "action": "I’ll ask what worries them most, then tell them what matters to me.", "link": "Read the Sanskrit and meaning", "source": "rv:10.191.2"},
  {"id": "anger", "question": "I’ve written an angry reply. Should I send it?", "ref": "Yoga Sutras 2.33", "verse": "वितर्कबाधने प्रतिपक्षभावनं", "roman": "vitarkabādhane pratipakṣabhāvanaṃ", "meaning": "When troubled by a harmful thought, cultivate its opposite.", "title": "A second draft", "body": "Patanjali offers a way to interrupt a harmful thought. If the first draft aims to embarrass someone, try writing a second that protects your boundary. “Please ask me before sharing that again” can be firmer than a paragraph of insults.", "action": "I’ll keep the boundary and take out the sentence meant to sting.", "link": "Read the teaching", "source": "opposite"},
  {"id": "empathy", "question": "Why does my sister remember our childhood so differently?", "ref": "Bhagavad Gita 6.32", "verse": "आत्मौपम्येन सर्वत्र समं पश्यति योऽर्जुन", "roman": "ātmaupamyena sarvatra samaṃ paśyati yo’rjuna", "meaning": "One who sees others everywhere in the light of their own experience, Arjuna.", "title": "Two views of the same room", "body": "Krishna asks Arjuna to recognise another person’s joy and distress as keenly as his own. Think of a family gathering you remember fondly. Who had to keep the peace that evening? The same room could feel quite different from their chair.", "action": "I’ll ask what that day felt like to her before telling her how I remember it.", "link": "Read the verse and translation", "gita": "6.32"}
];
const choices=all("#questions button");
const groupButtons=all(".reflections button");
const originalQuestions=choices.map(b=>b.textContent);
// A local reading can sit above an unsent draft without touching the chat or shelf.
$("#talk").addEventListener("readingbreak",()=>{
  const page=document.createElement("dialog");
  page.id="readingBreak";
  page.setAttribute("aria-labelledby","breakTitle");
  page.innerHTML='<header><small>From the library</small><button aria-label="Return to Tara">'+icon("X")+'</button></header><article></article><footer><button aria-label="Previous teaching">'+icon("ChevronLeft")+'</button><span></span><button aria-label="Next teaching">'+icon("ChevronRight")+'</button></footer>';
  const article=page.querySelector("article");
  let ix=chosen;
  function show(index){
    ix=(index+fieldNotes.length)%fieldNotes.length;
    const item=fieldNotes[ix];
    article.innerHTML='<h2 id="breakTitle" tabindex="-1">'+esc(item.question||originalQuestions[ix])+'</h2><small>'+esc(item.ref)+'</small><blockquote lang="sa">'+esc(item.verse)+'</blockquote><em>'+esc(item.meaning)+'</em><p>'+esc(item.body)+'</p><aside><small>Try this today</small><p>'+esc(item.action)+'</p></aside>';
    page.querySelector("footer span").textContent=(ix+1)+" / "+fieldNotes.length;
    page.scrollTop=0;
    if(page.open)article.querySelector("h2").focus({preventScroll:true});
    turnPage(article);
  }
  page.querySelector("header button").onclick=()=>page.close();
  page.querySelector("footer button").onclick=()=>show(ix-1);
  page.querySelector("footer button:last-child").onclick=()=>show(ix+1);
  page.onclose=()=>page.remove();
  document.body.append(page);
  show(ix);
  page.showModal();
});
const previousQuestions=[0,4];
let chosen=0;
groupButtons.forEach((btn,k)=>btn.onclick=()=>pick(previousQuestions[k]));
function reviewPractice(practice){
      modal(heading(esc(practice.ref))+"<h2>"+esc(practice.title)+"</h2><p>"+esc(practice.body)+"</p><p>"+esc(practice.action)+'</p><button class="dark" id="reflectSaved">Reflect with Tara</button>');
      $("#reflectSaved").onclick=()=>discussReading("I tried this practice: "+practice.action+" Help me reflect on how it went.",$("#reflectSaved"));
    }
const kept=()=>fieldNotes.find(x=>x.id===load("todayPractice",null));
function showPractice(){
  shelfCount();
  const prior=kept(), same=prior===fieldNotes[chosen];
  $("#returnPractice").hidden=!prior;
  $("#myAction").textContent=prior?.action||"";
  $("#keepAction").setAttribute("aria-pressed",String(same));
  $("#keepAction").textContent=same?(readerAccount?"Saved on this device":"Saved for this visit"):prior?"Replace saved practice":"Save this practice";
  $("#keepNotice").textContent="";
}
function pick(i){
  chosen=i;
  const item=fieldNotes[i];
  const group=Math.floor(i/choices.length);
  previousQuestions[group]=i;
  groupButtons.forEach((b,k)=>b.setAttribute("aria-pressed",String(k===group)));
  choices.forEach((b,k)=>{
    const pos=group*choices.length+k;
    b.textContent=fieldNotes[pos].question||originalQuestions[k];
    b.setAttribute("aria-pressed",String(i===pos));
    b.setAttribute("aria-controls","fieldGuide");
  });
  $("#guideRef").textContent=item.ref;
  $("#verseNote").open=false;
  $("#rootVerse").textContent=item.verse;
  $("#guideRoman").textContent=item.roman;
  $("#guideMeaning").textContent=item.meaning;
  $("#guideTitle").textContent=item.title;
  $("#guideBody").textContent=item.body;
  $("#guideAction").textContent=item.action;
  $("#guideSource").firstChild.nodeValue=item.link+" ";
  $("#copyTeaching").innerHTML=icon("Share2");
  showPractice();
}
choices.forEach((b,i)=>b.onclick=()=>{
  pick(chosen-chosen%choices.length+i);
  if(matchMedia("(max-width:900px)").matches)$("#fieldGuide").scrollIntoView({block:"nearest"});
  if(!motion.matches)$("#fieldGuide [aria-live]").animate([{opacity:.25,transform:"translateX(8px)"},{opacity:1,transform:"none"}],{duration:350,easing:"ease-out"});
});
pick(Math.max(0,fieldNotes.indexOf(kept())));
// Share only the editorial reading. No personal notes, search strings or conversation IDs.
function linkedTeaching(){
  if(!location.hash.startsWith("#question/"))return;
  const ix=fieldNotes.findIndex(item=>location.hash==="#question/"+item.id);
  if(ix>=0)pick(ix);
  requestAnimationFrame(()=>$("#reply").scrollIntoView({block:"start",behavior:"instant"}));
}
window.addEventListener("hashchange",linkedTeaching);
linkedTeaching();
$("#copyTeaching").onclick=async()=>{
  const item=fieldNotes[chosen], b=$("#copyTeaching");
  const link=location.origin+location.pathname+"#question/"+item.id;
  try{
    await navigator.clipboard.writeText(link);
    if(item!==fieldNotes[chosen])return;
    b.innerHTML=icon("Check");
    $("#keepNotice").textContent="Teaching link copied.";
  }catch{
    prompt("Copy this teaching link",link);
  }
};
$("#keepAction").onclick=()=>{
  const item=fieldNotes[chosen];
  if(kept()===item){$("#returnPractice").scrollIntoView({block:"center"});return}
  save("todayPractice",item.id);
  showPractice();
  $("#keepNotice").textContent=kept()===item?"Come back to this page to pick it up again.":"Your browser couldn’t save this practice.";
};
$("#again").onclick=()=>{pick(Math.max(0,fieldNotes.indexOf(kept())));$("#guideSource").focus()};
$("#removeAction").onclick=()=>{save("todayPractice",null);showPractice();$("#keepAction").focus()};
$("#tried").onclick=()=>{
  const item=kept();if(!item)return;
  startFrom($("#tried"));
  fillQuestion("I saved this practice inspired by "+item.ref+". “"+item.action+"” Can you help me reflect on what happened?");
};
function fillQuestion(prompt){
  if($("#talk").classList.contains("libraryOnly"))return;
  const ask=$("#ask");ask.value=prompt;ask.dispatchEvent(new Event("input"));ask.focus({preventScroll:true});
}
$("#personalise").onclick=()=>{
  startFrom($("#personalise"));
  const note=fieldNotes[chosen];
  fillQuestion(choices[chosen%choices.length].textContent+" I’m reading "+note.ref+" (“"+note.verse+"”, rendered here as “"+note.meaning+"”). Help me apply that idea. What might I be overlooking?");
};
$("#lastQuestion").onsubmit=e=>{
  e.preventDefault();
  const draft=$("#lastQuestion textarea");
  startFrom($("#startHere"));
  if(draft.value.trim()&&!$("#talk").classList.contains("libraryOnly")){fillQuestion(draft.value.trim());draft.value=""}
};


const paintings = [
  ["garden","Gita Govinda, c. 1820–25","Sakhi persuades Radha to meet Krishna","1989.334"],
  ["braj","Braj, c. 1830","Krishna returns with the cowherds to Braj","1971.301"],
  ["storm","Krishna, c. 1780–90","Krishna summoning the cows","1989.339"],
  ["forest","Ramayana, c. 1830","Rama, Sita, and Lakshmana in the forest","1989.332"],
  ["deer","The golden deer, c. 1700–25","Sita asks Rama to fetch the golden deer","2025.7"],
  ["ashoka","Ashoka Grove, c. 1700–25","Hanuman spies Sita in the Ashoka Grove","2025.8"],
  ["hermitage","Ramayana, c. 1650","Rama, Sita, and Lakshmana visit a hermitage","2018.129"],
  ["maha","Razm-nama, 1616–17","A charioteer with footmen and musicians","2013.322"]
];
const museumLink=([,,title,id])=>`<a href="https://www.clevelandart.org/art/${id}" target="_blank" rel="noopener">${title} ↗</a>`;
let displayed=0, requested=0;
async function turnArt(delta){
  requested=(requested+delta+paintings.length)%paintings.length;
  const index=requested;
  const [file,label,title]=paintings[index];
  const next=new Image();
  next.src="assets/"+file+".jpg";
  next.alt=title;
  next.dataset.work=file;
  try {await next.decode()} catch {return}
  if(index!==requested || index===displayed)return;
  const old=$("#canvasArt");
  old.removeAttribute("id");
  next.id="canvasArt";
  old.after(next);
  displayed=index;
  $("#artInfo span").textContent=label;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)old.remove();
  else next.animate([{opacity:0},{opacity:1}],{duration:950}).finished.then(()=>old.remove());
}
const slideshow=$("#cycleArt"),reduceArt=matchMedia("(prefers-reduced-motion: reduce)");
let auto=!reduceArt.matches, artTimer, onscreen=false;
function scheduleArt(){
  clearTimeout(artTimer);
  slideshow.setAttribute("aria-label",auto?"Pause slideshow":"Play slideshow");
  slideshow.classList.toggle("paused",!auto);
  if(!auto||!onscreen||document.hidden||document.querySelector("dialog[open]"))return;
  artTimer=setTimeout(()=>{turnArt(1);scheduleArt()},11500);
}
function manualTurn(delta){
  auto=false;
  scheduleArt();
  turnArt(delta);
}
slideshow.onclick=()=>{auto=!auto;scheduleArt()};
reduceArt.addEventListener("change",()=>{auto=!reduceArt.matches;scheduleArt()});
$("#previousArt").onclick=()=>manualTurn(-1);
$("#nextArt").onclick=()=>manualTurn(1);
document.addEventListener("visibilitychange",scheduleArt);
new IntersectionObserver(([entry])=>{onscreen=entry.isIntersecting;scheduleArt()}).observe($("#exhibition"));
const galleryObserver=new MutationObserver(scheduleArt);
document.querySelectorAll("dialog").forEach(d=>galleryObserver.observe(d,{attributes:true,attributeFilter:["open"]}));
scheduleArt();
function chapterCover(track){
  return track===66?"hermitage":track===175?"deer":track>76?"hermitage":"forest";
}
function readingPlate(id){
  const collection=[
    ["maha","lake hawk target"],
    ["ashoka","diya leap ring bridge"],
    ["storm","omrepeat mind wind opposite"],
    ["deer","choice reins bow guest boon"],
    ["garden","seat friend uma"],
    ["forest","bird sandals jatayu sampati"],
    ["hermitage","straw omword tandava steady"],
    ["braj","sun gayatri earth wheel night"]
  ];
  const name=/^g\d+$/.test(id)?"garden":id.startsWith("rv:")?"braj":collection.find(([,ids])=>ids.split(" ").includes(id))?.[0];
  return paintings.find(item=>item[0]===name);
}
function showPainting(item){
  modal(heading(item[1])+`<img class="originalArt" src="assets/${item[0]}.jpg" alt="${item[2]}"><p class="artCaption">${museumLink(item)}</p><small>The Cleveland Museum of Art · Open Access (CC0)</small>`);
}
$("#artInfo").onclick=()=>showPainting(paintings[displayed]);
all("[data-painting]").forEach(btn=>{
  const item=paintings.find(row=>row[0]===btn.dataset.painting);
  btn.onclick=()=>showPainting(item);
});

// Animate once on arrival. Keep every link usable during the transition.
const plates=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(!isIntersecting)continue;
    plates.unobserve(target);
    if(motion.matches||target.matches(":focus-within"))continue;
    const rows=target.querySelectorAll(".binding,.studyArt,.studyLinks button");
    rows.forEach((row,i)=>{
      row.animate([
        {opacity:.65,translate:"0 14px"},
        {opacity:1,translate:"0 0"}
      ],{duration:560,delay:70*i,easing:"cubic-bezier(.2,.75,.24,1)",fill:"backwards"});
    });
  }
},{threshold:.04});
all(".epicPair article,.bookroom").forEach(el=>plates.observe(el));
$("#collection").onclick=()=>$("#dayShelf").click();
const menuToggle=$("#menuGallery");
function showNavigation(open){
  menuToggle.setAttribute("aria-expanded",String(open));
  $("#museumNav").classList.toggle("visible",open);
}
menuToggle.onclick=()=>showNavigation(menuToggle.getAttribute("aria-expanded")!=="true");
document.addEventListener("click",e=>{if(!menuToggle.contains(e.target))showNavigation(false)});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape" && menuToggle.getAttribute("aria-expanded")==="true"){
    showNavigation(false);
    menuToggle.focus();
  }
});
$("#sampleStory").onclick=()=>openChapter(1,0);

$("#ownQuestion").onclick=()=>startFrom($("#ownQuestion"));

// The short films use editorial examples. No microphone, network turn or chat history.
function conversationFilms(){
  const scenes=[
    {
      question:"My best friend got the job we both wanted. I’ve been staring at her number for an hour.",
      reply:"The Gita asks whether our words are true, kind and helpful. You can tell her you’re disappointed without asking her to make it better.",
      follow:"What do I say when I call?",
      ending:"“I’m still taking it in. I wanted that job too. But I know what this means to you, and I wanted you to hear me say congratulations.”",
      label:"Read about kind speech",open:()=>$('.studyLinks [data-reading="g17"]').click(),
      draft:"My best friend got the job I wanted. I want to congratulate her without pretending I’m fine. What does the Gita say about speaking honestly and kindly?"
    },{
      question:"आज रामायण की कहानी सुनाओ। शुरू से।",
      reply:"किसी का पता पूछना हो, तो हम क्या कहते हैं? उनका नाम क्या है? कहाँ रहते हैं? किसके बेटे हैं?",
      follow:"वाल्मीकि ने क्या पूछा था?",
      ending:"वाल्मीकि ने तो नाम ही नहीं लिया। उन्होंने गुण गिनाने शुरू किए। अब नारद को बताना था कि ये सारे गुण किस एक मनुष्य में मिलते हैं।",
      label:"Listen with Siya",open:()=>openChapter(1,0),
      draft:"रामायण की शुरुआत में वाल्मीकि ने नारद से क्या पूछा था? मुझे उनकी बातचीत कहानी की तरह सुनाओ।"
    },{
      question:"I learnt Gayatri from my grandmother. What was she asking for?",
      reply:"I can’t know what she had in mind. But listen to how the prayer ends.",
      follow:"धियो यो नः प्रचोदयात्",
      ending:"“May he inspire our understanding.” Think of the difference between asking for the right answer and asking to see more clearly.",
      label:"Read Rigveda 3.62.10",open:()=>trigger.dispatchEvent(new Event("mantra")),
      draft:"I learnt Gayatri from my grandmother. Walk me through the Sanskrit and explain what the last line asks for."
    }
  ];
  const screen=$("#performance"), play=$("#filmPlay"), trigger=$("#filmAction"),film=$(".reel");
  const choices=all(".reelChoices button"),art=all("#reelArt img");
  let which=0,paused=motion.matches,visible=false;
  let timeline=[],advance;
  const duration=21300;
  // Hidden transcripts size the grid without changing the scroll position.
  const tracks=scenes.map((scene,index)=>{
    const track=document.createElement("div");
    track.className="transcript";
    const lines=[scene.question,scene.reply,scene.follow,scene.ending];
    lines.forEach((text,i)=>{
      const row=document.createElement("div"),copy=document.createElement("p");
      row.className=i%2?"exampleReply":"exampleAsk";
      copy.lang=/[ऀ-ॿ]/.test(text)?(index===2?"sa":"hi"):"en";
      if(i%2){
        const mark=document.createElement("span");mark.className="exampleMark";
        mark.innerHTML=lotus("scene"+index+"line"+i);
        row.append(mark);
      }
      row.append(copy);track.append(row);
      if(i%2){
        text.split(/\s+/).forEach((word,j)=>{
          const el=document.createElement("span");el.textContent=word;
          copy.append(el," ");

        });
      }else copy.textContent=text;
    });
    screen.append(track);
    return track;
  });

  function synchronize(){
    const running=!paused&&visible&&!document.hidden&&!document.querySelector("dialog[open]")&&!document.body.classList.contains("inApp");
    film.classList.toggle("running",running);
    play.setAttribute("aria-label",paused?"Play conversation examples":"Pause conversation examples");
    play.innerHTML=icon(paused?"Play":"Pause");
    for(const a of timeline){
      if(a.playState==="finished")continue;
      if(running)a.play();else a.pause();
    }
  }
  function show(index){
    which=index;
    if(advance)advance.onfinish=null;
    timeline.forEach(a=>a.cancel());timeline=[];
    const scene=scenes[index];
    film.dataset.scene=index;
    tracks.forEach((track,i)=>track.setAttribute("aria-hidden",String(i!==index)));
    choices.forEach((b,i)=>b.setAttribute("aria-pressed",String(index===i)));
    art.forEach((el,i)=>el.classList.toggle("shown",i===index));
    trigger.textContent=scene.label;
    const animate=(el,frames,options)=>{
      if(motion.matches&&paused)return;
      const anim=el.animate(frames,{fill:"both",...options});
      anim.pause();timeline.push(anim);return anim;
    };
    const credit=$("#filmCredit");
    credit.textContent=["Bhagavad Gita 17.15","Valmiki’s Ramayana 1.1","Rigveda 3.62.10"][index];
    animate(credit,[{opacity:0,translate:"0 8px"},{opacity:1,translate:"0 0"}],{delay:4300,duration:1100});
    Array.from(tracks[index].children).forEach((row,i)=>{
      const delay=[0,2300,7000,9100][i];
      animate(row,[{opacity:0,translate:"0 12px"},{opacity:1,translate:"0 0"}],{delay,duration:550,easing:"ease-out"});
      row.querySelectorAll("p span").forEach((el,j)=>{
        animate(el,[{opacity:0},{opacity:1}],{delay:delay+180+85*j,duration:340});
      });
    });
    if(!motion.matches)animate(art[index],[{transform:"scale(1.02)"},{transform:"scale(1.12)"}],{duration});
    advance=animate($(".reelProgress"),[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],{duration});
    if(advance)advance.onfinish=()=>{if(!paused&&(!film.matches(":focus-within")||document.activeElement===play))show((index+1)%scenes.length)};
    synchronize();
  }
  choices.forEach((b,i)=>b.onclick=()=>{if(paused&&!motion.matches)paused=false;show(i)});
  trigger.onclick=()=>scenes[which].open();
  $("#filmChat").onclick=()=>{startFrom($("#filmChat"));fillQuestion(scenes[which].draft)};
  play.onclick=()=>{
    paused=!paused;
    if(!paused&&(!advance||advance.playState==="finished"))show((which+1)%scenes.length);
    else synchronize();
  };
  film.addEventListener("focusout",()=>requestAnimationFrame(()=>{
    if(!paused&&!film.matches(":focus-within")&&advance?.playState==="finished")show((which+1)%scenes.length);
  }));
  document.addEventListener("visibilitychange",synchronize);
  motion.addEventListener("change",()=>{paused=motion.matches;show(which)});
  const observer=new MutationObserver(synchronize);
  all("dialog").forEach(d=>observer.observe(d,{attributes:true,attributeFilter:["open"]}));
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting&&entry.intersectionRatio>=.16;synchronize()},{threshold:0.16}).observe(film);
  show(0);
}
conversationFilms();
const readingArt=all(".studyArt img");
function illustrate(index){readingArt.forEach((el,i)=>el.classList.toggle("shown",i===index))}
all(".studyLinks button").forEach((b,i)=>{
  b.addEventListener("pointerenter",()=>illustrate(i));
  b.addEventListener("focus",()=>illustrate(i));
});
illustrate(0);

// A visitor can sample every public link before deciding to keep a shelf.
{
 const panel=$("#arrival"), form=$("#entryForm"), note=$("#entryNote"), identity=$("#identity");
 const api="https://projectx.byteplay.online/v1/";
 let target, active, ticket, email, fresh, busy=false, timerId;
 const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
 const visited=()=>{try{return !!sessionStorage.getItem("x.skip")}catch{return false}};
 const logout=token=>fetch(api+"logout",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:"{}",credentials:"omit",keepalive:true}).catch(()=>{});
 function expire(){
   sessionStorage.removeItem(accessKey);
   location.reload();
 }
 if(readerAccount){
   identity.textContent=load("displayName","")||"Account";
   identity.setAttribute("aria-label","Account and sign out");
   
   setTimeout(expire,Math.max(0,readerAccount.until-Date.now()));
   window.addEventListener("px-expired",expire);
   addEventListener("pageshow",e=>{if(e.persisted&&sessionStorage.getItem(accessKey)!==JSON.stringify(readerAccount))location.reload()});
   fetch(api+"status",{headers:{Authorization:"Bearer "+readerAccount.token},cache:"no-store",credentials:"omit"})
    .then(r=>{if(r.status===401)expire()}).catch(()=>{});
 }
 function show(title,copy,fields,action,fn){
   clearInterval(timerId);
   note.textContent="";
   form.innerHTML='<h2 id="entryTitle">'+esc(title)+'</h2><p>'+esc(copy)+'</p>'+fields+'<button class="enterPrimary" type="submit">'+esc(action)+'</button>';
   form.onsubmit=async e=>{
     e.preventDefault();
     if(busy)return;
     busy=true;
     const b=form.querySelector(".enterPrimary");
     b.disabled=true;
     try{await fn()}catch{if(panel.open)note.textContent="We couldn’t connect. Try again or continue as a guest."}
     finally{busy=false;b.disabled=false}
   };
   if(panel.open)form.querySelector("input,button")?.focus({preventScroll:true});
   if(!reduced())form.animate([{opacity:.12,transform:"translateY(14px)"},{opacity:1,transform:"none"}],{duration:380,easing:"cubic-bezier(.16,.8,.25,1)"});
 }
 function option(text,click){
   const b=document.createElement("button");
   b.type="button";b.textContent=text;b.onclick=()=>{if(!busy)click()};
   form.append(b);return b;
 }
 async function auth(body){
   const controller=active;
   const r=await fetch(api+"auth",{method:"POST",credentials:"omit",redirect:"error",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.any([active.signal,AbortSignal.timeout(14000)])});
   if(!r.ok)throw Error();
   const value=await r.json();
   if(controller!==active||!panel.open){if(value.token)logout(value.token);throw Error()}
   return value;
 }
 function enter(){
   panel.close();
   if(target)goDesk(target);
 }
 function skip(){
   try{sessionStorage.setItem("x.skip","1")}catch{}
   enter();
 }
 function welcome(){
   show("Welcome to X","Sign in to keep your place in this browser. A guest visit lasts until you close this tab.",
     '<label>Email address<input type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com"></label>',"Send a code",send);
   form.querySelector("input").value=email||"";
   option("Continue as guest",skip);
 }
 async function send(){
   const address=form.querySelector('input[type=email]')?.value.trim()||email;
   note.textContent="Requesting your code…";
   const data=await auth({action:"start",contact:address});
   if(!data.ticket){note.textContent="No code sent. Check your email address or try again in a minute.";return}
   ticket=data.ticket;email=address;
   show("Check your inbox","Enter the code sent to "+email+". It lasts three minutes.",
    '<label>Verification code<input type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,8}" maxlength="8" required></label>',"Verify email",async()=>{
      note.textContent="Checking your code…";
      const data=await auth({action:"verify",ticket,code:form.querySelector("input").value});
      if(!data.token||!data.subject){note.textContent="That code didn’t work. Check it or request another.";return}
      fresh={token:data.token,subject:data.subject,until:Date.now()+3595000};
      const name=localStorage.getItem("px.member."+fresh.subject+".displayName");
      if(name!==null)finish();
      else profile();
    });
   const resend=option("Send again",async()=>{busy=true;try{await send()}catch{note.textContent="Couldn’t send. Try again."}finally{busy=false}});
   const deadline=Date.now()+60000;
   function tick(){const left=Math.ceil((deadline-Date.now())/1000);resend.disabled=left>0;resend.textContent=left>0?"Resend in "+left+"s":"Send again";if(left<=0)clearInterval(timerId)}
   tick();timerId=setInterval(tick,1000);
   option("Change email",welcome);option("Continue as guest",skip);
 }
 function finish(name){
   if(name!==undefined)localStorage.setItem("px.member."+fresh.subject+".displayName",JSON.stringify(name));
   sessionStorage.setItem(accessKey,JSON.stringify(fresh));
   sessionStorage.removeItem("x.skip");
   fresh=null;
   if(target)history.pushState(null,"",target);
   location.reload();
 }
 function profile(){
   show("What should we call you?","Your name and reading progress stay in this browser.",
     '<label>First name (optional)<input autocomplete="given-name" maxlength="26"></label>',"Get started",()=>finish(form.querySelector("input").value.trim()));
   option("Skip this step",()=>finish(""));
 }
 function open(route){
   if(panel.open)return;
   target=route;active=new AbortController();
   $(".arrivalArt img").src=$("#canvasArt").src;
   if(readerAccount){
     show(identity.textContent==="Account"?"Your account":"Namaste, "+identity.textContent,"Your shelf stays in this browser. Signing out ends this session.",'',"Back to the app",()=>panel.close());
     option("Sign out",()=>{logout(readerAccount.token);expire()});
   }else welcome();
   panel.showModal();
 }
 panel.onclose=()=>{
   active.abort();clearInterval(timerId);
   if(fresh)logout(fresh.token);
   email=ticket=fresh=null;form.replaceChildren();note.textContent="";
 };
 $("#leaveEntry").onclick=()=>panel.close();
 identity.onclick=()=>open(null);
 function goDesk(route){
   const move=()=>{
     if(location.hash!==route)history.pushState(null,"",route);
     setView();
     const section=document.getElementById(route.slice(1));

     if(section){section.tabIndex=-1;section.focus({preventScroll:true})}
   };
   if(!document.startViewTransition||reduced())move();
   else document.startViewTransition(move);
 }
 document.addEventListener("click",e=>{
   const link=e.target.closest('a[href^="#"]');
   if(!link||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   const route=link.hash;
   if(!["#saved","#today","#summit","#explore","#learn","#practice","#library","#tara","#wisdom","#home"].includes(route))return;
   const inside=document.body.classList.contains("inApp");
   if(inside&&route==="#summit"){
     e.preventDefault();
     const flower=$("#dayFlower");
     startFrom(flower.getClientRects().length&&flower.getBoundingClientRect().bottom>0?flower:link);
     return;
   }
   if(!inside&&route==="#home")return;
   e.preventDefault();
   if(!inside&&!readerAccount&&!visited())open(route);
   else goDesk(route);
 });
}
