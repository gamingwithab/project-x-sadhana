import { openBloom } from "./bloom.js?v=0e1335bc58dc";
const $ = (s) => document.querySelector(s);
let input = $("#ask");
const dialog = $("#talk"),
  log = $("#messages"),
  call = $("#call"),
  state = $("#liveState"),
  send = $("#send"),
  speaker = $("#speaker");
const base = "https://projectx.byteplay.online/v1/";
function accountToken(){
  try{
    const account=JSON.parse(sessionStorage.getItem("x.web.access"));
    return account?.until>Date.now()?account.token:null;
  }catch{return null}
}
let guestRequest,
  activeStory,
  thread,
  token,
  session,
  op,
  context,
  history = [],
  pin,
  firstSource,
  previousPick,
  voicesLoaded = false;
const status = (t) => {
  state.textContent = t;
  const welcome=log.querySelector(".welcome p");
  if(welcome) welcome.textContent=dialog.classList.contains("calling")
    ? (t.includes("Listening")?"I’m listening. Take your time.":"Getting the call ready…")
    : "What would you like to think through?";
  dialog.dataset.phase = t.includes("speaking")
    ? "speaking"
    : t.includes("Listening")
      ? "listening"
      : t.includes("…")
        ? "waiting"
        : "idle";
};
function failure(e) {
  return e.message === "closed"
    ? "The live pilot has ended. Stories and guided reflections are still available."
    : e.name === "NotAllowedError"
      ? "Allow microphone access to call, or type instead."
      : e.name === "NotFoundError"
        ? "No microphone found. You can still type."
        : e.message === "quota"
          ? "Tara is busy. Please try again later."
          : e.message === "expired"
            ? "Session expired. Send again to reconnect."
            : e.message === "quiet"
              ? "No clear speech detected. Try calling again in a quieter place."
              : e.message === "limit"
                ? "This demo call has ended. You can continue in chat."
                : "Connection interrupted. Try again or explore the library.";
}
// Store deadlines only, never the question or transcript. A call needs the
// answer service as well as speech. A speech-only limit still allows typing.
function waitKey(kind){
  try{
    const subject=JSON.parse(sessionStorage.getItem("x.web.access"))?.subject;
    if(subject&&accountToken())return "px.wait.member."+subject+"."+kind;
  }catch{}
  return "px.wait."+kind;
}
const cooldowns={answer:0,voice:0};
for(const kind of Object.keys(cooldowns)){
  try{
    const until=Number(sessionStorage.getItem(waitKey(kind)));
    if(until>Date.now()&&until<=Date.now()+86401000)cooldowns[kind]=until;
  }catch{}
}
let wakeup;
function rememberLimit(kind,delay){
  if(!Number.isFinite(delay)||delay<=0||delay>86400)return;
  cooldowns[kind]=Math.max(cooldowns[kind],Date.now()+delay*1000);
  try{sessionStorage.setItem(waitKey(kind),String(cooldowns[kind]))}catch{}
}
function refreshLimits(){
  clearTimeout(wakeup);
  if(!dialog.open||op)return;
  if (pilotClosed()) return showLibraryOptions();
  const now=Date.now(),answer=cooldowns.answer>now,voice=cooldowns.voice>now;
  send.disabled=answer;
  call.disabled=answer||voice;
  if(!answer&&!voice){
    if(state.dataset.limited)status("");
    delete state.dataset.limited;
    return;
  }
  const end=answer?cooldowns.answer:cooldowns.voice;
  const remaining=end-now;
  const when=remaining<60000?"in a moment":
    "after "+new Date(Math.ceil(end/60000)*60000).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
  state.dataset.limited="true";
  status(answer?"Live replies paused. Try again "+when+".":"Calls paused. Try "+when+" or type instead.");
  if(answer){
    const browse=document.createElement("button");
    browse.id="readWhileWaiting";
    browse.type="button";
    browse.textContent="Explore a teaching";
    browse.onclick=()=>dialog.dispatchEvent(new Event("readingbreak"));
    state.append(" ",browse);
  }
  wakeup=setTimeout(refreshLimits,remaining+50);
}
async function request(path, body, signal, auth = token) {
  // Bound waiting for response headers separately from an active audio stream.
  const streamed = path==="answer" && body.voice && body.turnStream===1;
  const deadline=streamed ? new AbortController() : null;
  const startup=streamed ? setTimeout(()=>deadline.abort(),32000) : undefined;
  let r;
  try {
    r = await fetch(base + path, {
    method: "POST",
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    headers: {
      "Content-Type": "application/json",
      ...(auth ? { Authorization: "Bearer " + auth } : {}),
    },
    body: JSON.stringify({ ...body, consent: true }),
    signal: AbortSignal.any([
      signal,
      deadline?.signal ?? AbortSignal.timeout(path === "listen" ? 40000 : 32000),
    ]),
    keepalive: path === "end" || path === "logout",
    });
  } finally {
    clearTimeout(startup);
  }
  if (streamed && !r.headers.get("content-type")?.includes("application/x-tara-turn")) {
    // JSON also needs a bounded read if a proxy returns headers only.
    const timeout=setTimeout(()=>deadline.abort(),15000);
    try {
      const bytes=await r.arrayBuffer();
      r=new Response(bytes.byteLength?bytes:null,{status:r.status,headers:r.headers});
    } finally { clearTimeout(timeout); }
  }
  if (r.status === 401) {
    if (auth && auth===accountToken())window.dispatchEvent(new Event("px-expired"));
    if (auth === token) token = null;
    throw Error("expired");
  }
  if (r.status === 429) {
    const delay=Number(r.headers.get("Retry-After"));
    if(["answer","auth","connect","listen","speak"].includes(path)&&delay>0&&delay<=86400){
      const info=await r.json().catch(()=>null);
      const kind=path==="answer"||path==="auth"||info?.error==="replies"?"answer":"voice";
      rememberLimit(kind,delay);
    }
    throw Object.assign(Error("quota"),{path});
  }
  if (!r.ok) throw Object.assign(Error("service"),{status:r.status});
  return r;
}
// Only the anonymous handshake may retry. Never replay a user turn, OTP,
// room creation, or a rejected session. No microphone is open at this stage.
async function guestHandshake(current){
  for(let attempt=0;attempt<2;attempt++){
    const timeout=AbortSignal.timeout(attempt ? 12000 : 8000);
    try{
      const response=await request("auth",{action:"guest"},timeout,null);
      return await response.json();
    }catch(error){
      const temporary=error.name==="TimeoutError" || error instanceof TypeError ||
        [502,503,504].includes(error.status);
      if(attempt || !temporary || !current() || !dialog.open || !op || token || accountToken())throw error;
    }
  }
}
const pilotEnds = Date.UTC(2027, 0, 4, 4, 40);
const pilotClosed = () => Date.now() >= pilotEnds;
async function login(s) {
  if (pilotClosed()) throw Error("closed");
  if (token) return;
  const member=accountToken();
  if(member){token=member;return}
  if (!guestRequest) {
    const job = guestHandshake(()=>guestRequest===job)
      .then((data) => {
        if (!data.token) throw Error("quota");
        if (guestRequest !== job || !dialog.open) {
          request("logout", {}, AbortSignal.timeout(3000), data.token).catch(
            () => {},
          );
          throw Error("expired");
        }
        token = data.token;
        rememberLimit("answer",data.replyWait);
        refreshLimits();
      })
      .finally(() => {
        if (guestRequest === job) guestRequest = null;
      });
    guestRequest = job;
  }
  await guestRequest;
  s.throwIfAborted();
}
const wide = matchMedia("(min-width:900px) and (min-height:520px)");
const voiceRow = dialog.querySelector(".callRow"),
  foot = dialog.querySelector(".foot"),
  bar = dialog.querySelector(".bar");
const jump = $("#jumpLatest");
function updateJump() {
  jump.hidden =
    dialog.classList.contains("intro") ||
    log.scrollHeight - log.scrollTop - log.clientHeight < 85;
}
function fitDraft() {
  input.style.height = "auto";
  if (wide.matches && input.scrollHeight)
    input.style.height = Math.min(126, input.scrollHeight) + "px";
  updateJump();
}
function layout() {
  const inChat = wide.matches && !dialog.classList.contains("intro");
  if (inChat && voiceRow.parentNode !== bar)
    bar.insertBefore(voiceRow, $("#clearChat"));
  else if (!inChat && voiceRow.parentNode !== foot)
    foot.insertBefore(voiceRow, foot.querySelector("small"));
  fitDraft();
}
function beginConversation() {
  if (!dialog.classList.contains("intro")) return;
  const compose = $("#compose"),
    before = compose.getBoundingClientRect(),
    lotus = $("#liveBloom"),
    from = lotus.getBoundingClientRect();
  log.querySelector(".welcome")?.remove();
  dialog.classList.remove("intro");
  layout();
  if (matchMedia("(prefers-reduced-motion:reduce)").matches)
    return;
  const after = compose.getBoundingClientRect();
  const dest = lotus.getBoundingClientRect();
  const dx = from.left + from.width / 2 - dest.left - dest.width / 2,
    dy = from.top + from.height / 2 - dest.top - dest.height / 2;
  if (dest.width)
    lotus.animate(
      [
        {
          transform:
            "translate(" +
            dx +
            "px," +
            dy +
            "px) scale(" +
            from.width / dest.width +
            ")",
        },
        { transform: "none" },
      ],
      { duration: 650, easing: "cubic-bezier(.3,.03,.15,1)" },
    );
  if(!wide.matches)return;
  voiceRow.animate(
    [
      { opacity: 0, transform: "translateY(8px)" },
      { opacity: 1, transform: "none" },
    ],
    { duration: 320, delay: 160, fill: "backwards", easing: "ease-out" },
  );

  if (before.width && after.width)
    compose.animate(
      [
        {
          transform:
            "translate(" +
            (before.left - after.left) +
            "px," +
            (before.top - after.top) +
            "px) scaleX(" +
            before.width / after.width +
            ")",
        },
        { transform: "none" },
      ],
      { duration: 480, easing: "cubic-bezier(.22,.7,.2,1)" },
    );
}
wide.addEventListener("change", layout);
function bindComposer() {
  input.addEventListener("input", fitDraft);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing && (!wide.matches || !e.shiftKey)) {
      e.preventDefault();
      if (!op) $("#compose").requestSubmit();
    }
  });
}
bindComposer();
function resetComposer() {
  // Clearing .value alone can leave a prior session in Chrome's redo stack.
  const previous = input;
  previous.value = "";
  input = previous.cloneNode(false);
  previous.replaceWith(input);
  bindComposer();
  fitDraft();
}
log.addEventListener("scroll", updateJump, { passive: true });
log.addEventListener("toggle", updateJump, true);
new ResizeObserver(updateJump).observe(log);
jump.onclick = () =>
  log.scrollTo({
    top: log.scrollHeight,
    behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
      ? "instant"
      : "smooth",
  });
function message(text, mine = false) {
  if (mine) {
    beginConversation();
    log.querySelector(".continueThread")?.remove();
  }
  const item = document.createElement("div");
  item.className = mine ? "mine" : "theirs";
  item.textContent = text;
  log.append(item);
  while (log.children.length > 80) log.firstChild.remove();
  if(mine){
    log.scrollTo({top:log.scrollHeight,behavior:"instant"});
    dialog.classList.add("awaiting");
  }else dialog.classList.remove("awaiting");
  updateJump();
  return item;
}
function controls(busy, calling = false) {
  $("#taraStories").disabled=busy;
  call.disabled=false;
  delete state.dataset.limited;
  send.disabled = input.disabled = busy;
  speaker.disabled=false;
  call.textContent = calling ? "End call" : busy ? "Cancel" : "Start call";
  call.classList.toggle("hang", calling);
  dialog.classList.toggle("calling", calling);
}
function stop(note = "") {
  dialog.classList.remove("awaiting");
  const old = session;
  session = null;
  op?.abort();
  op = null;
  context?.close().catch(() => {});
  context = null;
  if (old?.room) old.room.disconnect().catch(() => {});
  if (old?.id)
    request("end", { id: old.id }, AbortSignal.timeout(4000)).catch(() => {});
  controls(false);
  status(note);
  refreshLimits();
}
function watchMic(track,signal) {
  // Analyser stays local, disconnected from speakers and released on hangup.
  if(!(track instanceof MediaStreamTrack))return;
  const source=context.createMediaStreamSource(new MediaStream([track]));
  const meter=context.createAnalyser();
  meter.fftSize=512;
  source.connect(meter);
  const frames=new Float32Array(meter.fftSize);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let peak=0;
  const tick=setInterval(()=>{
    if(dialog.dataset.phase!=="listening" || reduced.matches)return;
    meter.getFloatTimeDomainData(frames);
    let energy=0;
    for(const value of frames)energy+=value*value;
    peak=Math.max(peak*.7,Math.min(1,Math.sqrt(energy/frames.length)*14));
    state.style.setProperty("--mic",(.22+peak*1.3).toFixed(2));
  },70);
  signal.addEventListener("abort",()=>{
    clearInterval(tick);
    source.disconnect();
    state.style.removeProperty("--mic");
  },{once:true});
}
function readyAudio() {
  context = new AudioContext({latencyHint:"interactive"});
  return context.resume();
}
function action(item, label, fn) {
  const b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  item.append(b);
}
function listenInChat(id,scene){
  if(op)return status(session?"End the call to listen to a story.":"Finish or cancel your question first.");
  dialog.dispatchEvent(new CustomEvent("stories",{detail:{id,scene}}));
}
$("#taraStories").onclick=()=>listenInChat();
function present(q, a) {
  if (!a.reply) throw Error("empty");
  history = [...history, q, a.reply.slice(0, 1100)].slice(-12);
  if (["water", "grove", "dusk"].includes(a.mood)) dialog.dataset.mood = a.mood;
  else delete dialog.dataset.mood;
  const follow=log.scrollHeight-log.scrollTop-log.clientHeight<90;
  const item = message(a.reply);
  item.dir="auto";
  if(!matchMedia("(prefers-reduced-motion:reduce)").matches){
    item.animate([{opacity:.25,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:320,easing:"ease-out"});
  }
  if (a.story) {
    pin = firstSource = undefined;
  }
  if (a.ref?.id) {
    pin = a.ref.id;
    firstSource ??= pin;
  }
  previousPick = a.guidedPick;
  if (typeof a.thread === "string") thread = a.thread;
  if (a.story) activeStory = a.story;
  if (a.care && a.care !== "health") {
    history = [];
    pin = firstSource = previousPick = activeStory = thread = undefined;
  }
  const prior=Array.from(log.querySelectorAll(".theirs")).at(-2);
  if(a.ref?.label)item.dataset.reference=a.ref.label;
  if (a.ref?.label && (a.chant!==undefined||prior?.dataset.reference!==a.ref.label||!log.querySelector(".theirs details"))) {
    const source = document.createElement("details"),
      title = document.createElement("summary");
    title.textContent = String(a.ref.label).replaceAll(" · ", ", ");
    source.append(
      title,
      document.createTextNode(
        [a.ref.sa, a.ref.text].filter(Boolean).join("\n"),
      ),
    );
    if(a.chant!==undefined && a.ref.sa && !a.reply.includes(a.ref.sa)) {
      const chant=document.createElement("blockquote");
      chant.lang="sa";
      chant.className="recitation";
      chant.textContent=a.ref.sa;
      item.append(chant);
      source.lastChild.textContent=[a.ref.roman,a.ref.text].filter(Boolean).join("\n");
    }
    item.append(source);
    source.addEventListener("toggle", () => {
      if (
        !source.open ||
        !wide.matches ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;
      source.animate(
        [
          { opacity: 0.55, transform: "translateY(-4px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 220, easing: "ease-out" },
      );
      const gap =
        source.getBoundingClientRect().bottom -
        log.getBoundingClientRect().bottom;
      if (gap > 0)
        log.scrollBy({
          top: Math.min(
            gap + 16,
            Math.max(
              0,
              source.getBoundingClientRect().top -
                log.getBoundingClientRect().top -
                10,
            ),
          ),
          behavior: "smooth",
        });
    });
  }
  if (a.epic)
    action(item, "Open story", () => listenInChat(a.epic, a.epicScene));
  if (a.practice === "breath" || a.practice === "meditate")
    action(item, "Take a quiet minute", () => {
      if(op&&!session)return status("Finish or cancel your question first.");
      stop();
      dialog.dispatchEvent(new Event("practicebreak"));
    });
  if(a.interaction==="voice"){
    action(item,/[ऀ-ॿ]/.test(a.reply)?"आवाज़ चुनें":"Choose voice",()=>{
      speaker.focus();
      try{speaker.showPicker?.()}catch{}
    });
  }
  if(!a.care && !a.interaction && (a.ref?.label||a.story||a.epic) && !dialog.classList.contains("calling")){
    const more=document.createElement("div");
    more.className="continueThread";
    const hindi=/[ऀ-ॿ]/.test(q);
    const options=a.story || a.epic
      ? [["Continue the story","आगे की कथा सुनाओ"],["Why did they make that choice?","उन्होंने ऐसा क्यों किया?"]]
      : [["Explain the original wording","मूल शब्दों का अर्थ समझाओ"],["Apply this to my situation","मेरी स्थिति से इसे जोड़कर समझाओ"]];
    for(const pair of options){
      const label=pair[Number(hindi)];
      action(more,label,()=>{
        if(op||input.value.trim())return input.focus();
        input.value=label;
        fitDraft();
        input.focus({preventScroll:true});
      });
    }
    item.append(more);
  }
  requestAnimationFrame(() => {
    if (follow && item.isConnected && log.scrollHeight-log.clientHeight-log.scrollTop<=item.offsetHeight+140){
      const dest = Math.min(
        log.scrollHeight - log.clientHeight,
        log.scrollTop +
          item.getBoundingClientRect().top -
          log.getBoundingClientRect().top -
          12,
      );
      log.scrollTo({top:dest,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"});
    }
  });
}
function turn(spoken, hi) {
  return {
    history,
    hi,
    thread,
    voice: spoken,
    fast: spoken,
    surface:"web",

    storyProfile: { active: activeStory, hour: new Date().getHours() },
    pin,
    firstSource,
    previousPick,
    speaker: +speaker.value,
    turnStream: spoken ? 1 : 0,
  };
}
async function reply(q, s, spoken, prepared, draft) {
  const body = {
    query: q,
    ...(prepared || turn(spoken, /[ऀ-ॿ]/.test(q))),
    rich: false,
    draft,
    playbackVoice: draft && prepared?.speaker!==+speaker.value ? +speaker.value : undefined,
  };
  status("Thinking…");
  const r = await request("answer", body, s);
  let a;
  if (r.headers.get("content-type")?.includes("application/x-tara-turn")) {
    const reader = r.body.getReader();
    // Only network inactivity counts. Do not truncate an ongoing transfer,
    // replay a partially heard sentence or submit the question a second time.
    async function readFrame() {
      let stalled=false;
      const timer=setTimeout(()=>{
        stalled=true;
        void reader.cancel().catch(()=>{});
      },15000);
      try {
        const frame=await reader.read();
        if(stalled)throw Error("audio-stalled");
        return frame;
      } finally {clearTimeout(timer);}
    }
    let bytes = new Uint8Array();
    async function take(n) {
      while (bytes.length < n) {
        const { done, value } = await readFrame();
        if (done) throw Error("truncated");
        const next = new Uint8Array(bytes.length + value.length);
        next.set(bytes);
        next.set(value, bytes.length);
        bytes = next;
      }
      const part = bytes.slice(0, n);
      bytes = bytes.subarray(n);
      return part;
    }
    const length = new DataView((await take(4)).buffer).getUint32(0);
    if (!length || length > 300000) throw Error("frame");
    a = JSON.parse(new TextDecoder().decode(await take(length)));
    s.throwIfAborted();
    present(q, a);
    await take(4);
    const ctx = context;
    status("Preparing audio…");
    let when = 0,
      odd = null;
    const play = (part) => {
      s.throwIfAborted();
      if (odd !== null) {
        const joined = new Uint8Array(1 + part.length);
        joined[0] = odd;
        joined.set(part, 1);
        part = joined;
      }
      odd = part.length % 2 ? part.at(-1) : null;
      const count = part.length >> 1;
      if (!count) return;
      const buf = ctx.createBuffer(1, count, 16000),
        out = buf.getChannelData(0),
        dv = new DataView(part.buffer, part.byteOffset, part.length);
      for (let i = 0; i < count; i++) out[i] = dv.getInt16(i * 2, true) / 32768;
      const node = ctx.createBufferSource();
      node.buffer = buf;
      node.connect(ctx.destination);
      if (!when) status("Tara is speaking");
      // Two render quanta plus a small scheduling margin for the first
      // packet. Never move or trim audio that is already scheduled.
      const lead = when ? 0.012 : Math.min(0.045, Math.max(0.018, 256 / ctx.sampleRate + 0.01));
      when = Math.max(when, ctx.currentTime + lead);
      node.start(when);
      when += buf.duration;
    };
    play(bytes);
    while (true) {
      const row = await readFrame();
      if (row.done) break;
      play(row.value);
    }
    if (odd !== null || !when) throw Error("truncated");
    while (ctx.currentTime < when) {
      s.throwIfAborted();
      await new Promise((d) => setTimeout(d, 40));
    }
  } else {
    a = await r.json();
    s.throwIfAborted();
    present(q, a);
    if (spoken && a.ticket) {
      status("Preparing audio…");
      const audio = await request(
        "speak",
        { ticket: a.ticket, voice: +speaker.value },
        s,
      );
      const ctx = context,
        buf = await ctx.decodeAudioData(await audio.arrayBuffer());
      s.throwIfAborted();
      status("Tara is speaking");
      const node = ctx.createBufferSource();
      node.buffer = buf;
      node.connect(ctx.destination);
      await new Promise((resolve) => {
        node.onended = resolve;
        s.addEventListener("abort", resolve, { once: true });
        node.start();
      });
    }
  }
  return a;
}

$("#compose").onsubmit = async (e) => {
  e.preventDefault();
  if (pilotClosed() && !op) return showLibraryOptions();
  const q = input.value.trim();
  if (!q || op || cooldowns.answer>Date.now()) return;
  const s = (op = new AbortController()).signal;
  controls(true);
  status("Connecting…");
  const sent=message(q,true);
  s.addEventListener("abort",()=>{
    // Only a still unanswered turn belongs back in the composer.
    if(!dialog.open||!sent.isConnected||sent.nextElementSibling||input.value)return;
    sent.remove();
    input.value=q;
    if(!log.children.length)openTalk();
    fitDraft();
  },{once:true});
  try {
    input.value = "";
    fitDraft();
    await login(s);
    s.throwIfAborted();
    if(cooldowns.answer>Date.now())throw Error("quota");
    void loadVoices();
    await reply(q, s, false);
    if (!s.aborted) {
      stop();
      if (
        wide.matches &&
        (document.activeElement === document.body ||
          document.activeElement === dialog)
      )
        input.focus({ preventScroll: true });
    }
  } catch (err) {
    if (!s.aborted) {
      sent.remove();
      input.value = q;
      fitDraft();
      stop(failure(err));
      if(!log.children.length)openTalk();
    }
  }
};
let sdk;
function loadSDK() {
  return (sdk ??= new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = "assets/livekit.js";
    el.onload = () => resolve(window.LivekitClient);
    el.onerror = () => {
      sdk = null;
      reject(Error("sdk"));
    };
    document.head.append(el);
  }));
}
const voiceLabel=document.createElement("label");
voiceLabel.className="voiceChoice";
voiceLabel.htmlFor="speaker";
voiceLabel.innerHTML='<span>ElevenLabs voice</span>';
speaker.before(voiceLabel);
voiceLabel.append(speaker);
speaker.setAttribute("aria-label","ElevenLabs voice");
const voiceHint=document.createElement("output");
voiceHint.className="voiceHint";
voiceHint.setAttribute("aria-live","polite");
voiceLabel.append(voiceHint);
let catalogJob, hintTimer;
function announceVoice(note){
  clearTimeout(hintTimer);
  voiceHint.textContent=note;
  hintTimer=setTimeout(()=>voiceHint.textContent="",3800);
}
function voiceKey(){
  try{
    const a=JSON.parse(sessionStorage.getItem("x.web.access"));
    return "px.voice."+(accountToken()?a.subject:"guest");
  }catch{return "px.voice.guest"}
}
function restoreVoice(){
  try{
    const stored=sessionStorage.getItem(voiceKey());
    const chosen=[...speaker.options].find(o=>o.textContent===stored || o.textContent.split(" · ")[0]===stored);
    speaker.value=chosen?.value||"0";
  }catch{}
}
speaker.onchange=()=>{
  try{sessionStorage.setItem(voiceKey(),speaker.selectedOptions[0].textContent)}catch{}
  if(session)announceVoice(dialog.dataset.phase==="waiting" ? "Starts with the next question" : "Applies to the next reply");
};
function loadVoices(){
  if(voicesLoaded||catalogJob||!dialog.open)return catalogJob;
  const s=AbortSignal.timeout(12000);
  const ticket=catalogJob=(async()=>{
    try{
      await login(s);
      const {names}=await (await request("voices",{},s)).json();
      if(!dialog.open||ticket!==catalogJob)return;
      if(!Array.isArray(names)||!names.length)throw Error("catalog");
      const old=speaker.value;
      speaker.replaceChildren(...names.map((n,i)=>{
        const [name,gender]=String(n).split(" · ");
        const option=new Option(name.split(/ - | – /)[0]+(gender&&gender!=="voice"?" · "+gender:""),i);
        option.title=n;
        return option;
      }));
      if(session && +old>0)speaker.value=+old<names.length?old:"0";
      else restoreVoice();
      voicesLoaded=true;
    }catch{
      if(dialog.open&&ticket===catalogJob && (document.activeElement===speaker||session))announceVoice("Showing the default voices");
    }finally{if(ticket===catalogJob)catalogJob=undefined}
  })();
  return ticket;
}
speaker.onfocus=()=>{if(speaker.matches(":focus-visible"))void loadVoices()};
voiceLabel.onpointerdown=loadVoices;
// Only recover an unanswered turn. Never repeat an inference if the
// validated text arrived before an audio interruption.
function interruptCall(active, reason) {
  if (active !== session) return;
  const pending=active.pending;
  const answered=pending?.nextElementSibling?.classList.contains("theirs");
  if (pending?.isConnected && !pending.nextElementSibling && !input.value &&
      pending.textContent.length<=input.maxLength) {
    input.value=pending.textContent;
    pending.remove();
    fitDraft();
  }
  stop(answered && !["quota","expired","closed"].includes(reason?.message)
    ? "Audio interrupted. Tara’s reply is in the chat. You can call again."
    : reason ? failure(reason) : "Call disconnected. You can reconnect here.");
  if(dialog.open && !log.children.length)openTalk();
}
call.onclick = async () => {
  if (op) return stop(session ? "Call ended" : "Cancelled");
  if(pilotClosed())return showLibraryOptions();
  if(Math.max(cooldowns.answer,cooldowns.voice)>Date.now())return refreshLimits();
  const active = (session = {}),
    s = (op = new AbortController()).signal;
  controls(true, true);
  status("Connecting…");
  try {
    const sdkReady=loadSDK(), audioReady=readyAudio();
    const setup=login(s).then(async()=>{
      s.throwIfAborted();
      if(cooldowns.answer>Date.now())throw Error("quota");
      void loadVoices();
      const auth=token;
      const info=await (await request("connect", {}, s)).json();
      if(s.aborted)request("end",{id:info.id},AbortSignal.timeout(4000),auth).catch(()=>{});
      else active.id=info.id;
      return info;
    });
    const [lk,,connection]=await Promise.all([sdkReady,audioReady,setup]);
    s.throwIfAborted();
    status("Connecting microphone…");
    const track = await lk.createLocalAudioTrack({
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    });
    if (s.aborted) {
      track.stop();
      return;
    }
    s.addEventListener("abort", () => track.stop(), { once: true });
    const room = (active.room = new lk.Room({ disconnectOnPageLeave: true }));
    room.on(lk.RoomEvent.Disconnected, () => {
      interruptCall(active);
    });
    await room.connect(connection.url, connection.token, {
      autoSubscribe: false,
    });
    s.throwIfAborted();
    // The server counts 20 ms frames to distinguish a breath from a finished
    // sentence. Keep silence packets flowing while listening. We still mute
    // explicitly for playback, and stop the microphone when the call ends.
    await room.localParticipant.publishTrack(track, { dtx: false });
    s.throwIfAborted();
    try{watchMic(track.mediaStreamTrack,s)}catch{}
    for (let n = 0; n < 6; n++) {
      s.throwIfAborted();
      const prepare = turn(true, /[ऀ-ॿ]/.test(history.at(-2) || ""));
      // Start opening the server listener before unmuting, so the first
      // syllable need not wait for a second network round trip.
      const [{ query, draft }] = await Promise.all([
        request("listen", { id: active.id, prepare, rich: false }, s).then(r => r.json()),
        track.unmute().then(() => {
          s.throwIfAborted();
          track.mediaStreamTrack.enabled=true;
          status("Listening…");
        }),
      ]);
      s.throwIfAborted();
      if (!query?.trim()) throw Error("quiet");
      // Mute the hardware immediately, overlap signaling with the model request.
      track.mediaStreamTrack.enabled=false;
      const muting=track.mute();

      active.pending=message(query, true);
      const [result] = await Promise.all([reply(
        query,
        s,
        true,
        draft ? prepare : undefined,
        draft,
      ),muting]);
      s.throwIfAborted();
      active.pending=undefined;
      if (result.care || (!result.inlinePCM && !result.ticket)) {
        stop("See Tara’s message above.");
        return;
      }
    }
    stop("Six turns complete. Continue in chat or start another call.");
  } catch (err) {
    if(!s.aborted)interruptCall(active,err);
  }
};
function clear() {
  stop();
  clearTimeout(wakeup);
  guestRequest = null;
  catalogJob=undefined;clearTimeout(hintTimer);voiceHint.textContent="";
  activeStory = thread = undefined;
  const old = token;
  token = null;
  if (old && old!==accountToken())
    request("logout", {}, AbortSignal.timeout(4000), old).catch(() => {});
  history = [];
  pin = firstSource = previousPick = undefined;
  resetComposer();
  delete dialog.dataset.mood;
  log.replaceChildren();
  dialog.classList.remove("libraryOnly");
}
$("#clearChat").onclick = () => {
  clear();
  openTalk();
};
dialog.onclose = clear;
$("#closeTalk").onclick = () => dialog.close();
document.addEventListener("visibilitychange", () => {
  if (document.hidden && session)
    stop("Call paused. Start again when you’re ready.");
});
window.addEventListener("pagehide", clear);
function showLibraryOptions() {
  if (dialog.classList.contains("libraryOnly")) return;
  dialog.classList.add("libraryOnly");
  state.textContent = "";
  send.disabled = call.disabled = speaker.disabled = input.disabled = true;
  const intro = log.querySelector(".welcome");
  if (intro) {
    intro.querySelector("p").textContent = "Live conversations have ended for this pilot. You can still read and listen here.";
  } else {
    message("Live conversations have ended for this pilot. You can still read and listen here.");
  }
  const options = document.createElement("div");
  options.className = "starters";
  action(options, "Read a verse and its meaning", () => dialog.dispatchEvent(new Event("readingbreak")));
  action(options, "Listen to a story in Hindi", () => listenInChat());
  if (intro) intro.querySelector(".starters").replaceWith(options);
  else {
    log.lastElementChild.append(options);
    log.scrollTop = log.scrollHeight;
  }
}
export function openTalk(start) {
  if (!log.children.length) {
    dialog.classList.add("intro");
    layout();
    const m = message("");
    m.className = "welcome opening";
    m.innerHTML = "<h2>Namaste</h2><p>What would you like to think through?</p>";
    try{
      const access=JSON.parse(sessionStorage.getItem("x.web.access"));
      const name=accountToken()&&JSON.parse(localStorage.getItem("px.member."+access.subject+".displayName"));
      if(name)m.querySelector("h2").textContent="Namaste, "+name;
    }catch{}
    const starters = document.createElement("div");
    starters.className = "starters";
    for (const prompt of [
      "How can I forgive someone without trusting them again?",
      "भरत ने राजगद्दी क्यों ठुकराई? उनकी कहानी सुनाओ।",
      "Can ambition and detachment coexist? Show me where the Gita draws the line.",
    ]) {
      action(starters, prompt, () => {
        if (!op) {
          input.value = prompt;
          fitDraft();
          input.focus();
        }
      });
    }
    m.append(starters);
  }
  if (!dialog.open) {
    if (!pilotClosed()) restoreVoice();
    const pos = start || $("#liveTalk .petal").getBoundingClientRect();
    dialog.showModal();
    openBloom(dialog, $("#liveBloom"), pos);
    if(!pilotClosed() && !navigator.connection?.saveData)loadSDK().catch(()=>{});
    try{if(!pilotClosed() && sessionStorage.getItem(voiceKey()))void loadVoices()}catch{}
  }
  refreshLimits();
}
