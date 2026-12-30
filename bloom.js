// Repeated cut-glass petals with a warm core. Inherit pigment from the scene.
export function lotus(id        ) {
  const petals = Array.from(
    { length: 10 },
    (_, i) => '<use href="#' + id + 'p" transform="rotate(' + i * 36 + ')"/>',
  ).join("");
  return (
    '<svg class="lotus" viewBox="-168 -168 336 336" aria-hidden="true"><defs><linearGradient id="' +
    id +
    'g" x2="0" y2="1"><stop stop-color="var(--tip)" stop-opacity=".7"/><stop offset=".48" stop-color="var(--bud)" stop-opacity=".57"/><stop offset="1" stop-color="var(--heart)"/></linearGradient><g id="' +
    id +
    'p">' +
    Array.from(
      { length: 4 },
      (_, i) =>
        '<ellipse cy="-69" rx="' +
        (48 - i * 8.8) +
        '" ry="' +
        (83 - i * 15) +
        '" stroke="white" stroke-opacity=".38" stroke-width=".85" fill="url(#' +
        id +
        'g)" transform="translate(0 ' +
        i * 11.8 +
        ") rotate(" +
        i * 1.7 +
        ')"/>',
    ).join("") +
    '</g></defs><g class="outer">' +
    petals +
    '</g><g transform="rotate(18) scale(.57)" opacity=".84">' +
    petals +
    '</g><circle r="15" fill="var(--heart)"/><circle r="6" fill="#fffae4"/></svg>'
  );
}

// Use the destination lotus throughout. Only the sky expands behind it.
export function openBloom(
  dialog                   ,
  lotus             ,
  start         ,
) {
  if (
    !start.width ||
    start.bottom < 0 ||
    start.top > innerHeight ||
    document.documentElement.classList.contains("still") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  dialog.classList.add("entering");
  const box = dialog.getBoundingClientRect(),
    end = lotus.getBoundingClientRect();
  if (!end.width) {
    dialog.classList.remove("entering");
    return;
  }
  const x = start.left + start.width / 2,
    y = start.top + start.height / 2;
  const dx = x - end.left - end.width / 2,
    dy = y - end.top - end.height / 2;
  const radius = Math.ceil(
    Math.hypot(
      Math.max(x - box.left, box.right - x),
      Math.max(y - box.top, box.bottom - y),
    ),
  );
  const circle = (r        ) =>
    "circle(" + r + "px at " + (x - box.left) + "px " + (y - box.top) + "px)";

  // Rectangles of rotating squares change size. Measure the unrotated artwork.
  const hero = start.width>90;
  const home = start.sourceLotus || document.querySelector(hero ? "#dayFlower .lotus" : ".invite .petal");
  const source = start.sourceLotus || hero ? start.width : home?.offsetWidth || start.width;
  const matrix = new DOMMatrix(
    home ? getComputedStyle(home).transform : undefined,
  );
  const spinMatrix = new DOMMatrix(getComputedStyle(lotus.querySelector(".lotus")).transform);
  const phase = ((Math.atan2(matrix.b,matrix.a)-Math.atan2(spinMatrix.b,spinMatrix.a))*180)/Math.PI;
  // Integrate a smooth velocity ramp over the permanent slow CSS rotation.
  // Keep this animation on the inner element as it moves into the chat header.
  const spin = lotus.querySelector             (".arrival");
  if (spin) {
    const rise = 0.21,
      tail = 1.39,
      peak = 380,
      initial = (hero ? 360 / 76 : 10) - 360 / 25;
    const frames = Array.from({ length: 81 }, (_, i) => {
      const t = (i / 80) * (rise + tail);
      const u = Math.max(0, (t - rise) / tail);
      const angle =
        t < rise
          ? initial * t + ((peak - initial) * t * t) / (2 * rise)
          : ((peak + initial) * rise) / 2 +
            (peak * tail * (1 - (1 - u) ** 3)) / 3;
      return { transform: "rotate(" + (phase + angle) + "deg)" };
    });
    spin.animate(frames, { duration: 1600, fill: "forwards" });
  }
  const runs = [
    dialog
      .querySelector(".sky") 
      .animate([{ clipPath: circle(0) }, { clipPath: circle(radius) }], {
        duration: 590,
        easing: "cubic-bezier(.4,0,.18,1)",
      }),

    lotus.animate(
      [
        {
          transform:
            "translate(" +
            dx +
            "px," +
            dy +
            "px) scale(" +
            source / end.width +
            ")",
        },
        { transform: "translate(0,0) scale(1)" },
      ],
      { duration: 630, easing: "cubic-bezier(.26,0,.19,1)" },
    ),
    ...Array.from(dialog.querySelectorAll(".bar,.opening,.foot"), (el, i) =>
      el.animate(
        [
          { opacity: 0, transform: "translateY(14px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        {
          delay: 365 + 36 * i,
          duration: 286,
          fill: "backwards",
          easing: "ease-out",
        },
      ),
    ),
  ];
  const ac = new AbortController();
  function done() {
    ac.abort();
    dialog.classList.remove("entering");
    runs.forEach((r) => r.cancel());
  }
  for (const event of ["pointerdown", "keydown", "close"])
    dialog.addEventListener(event, done, { signal: ac.signal });
  void Promise.allSettled(runs.map((r) => r.finished)).then(() => {
    if (!ac.signal.aborted) done();
  });
}
