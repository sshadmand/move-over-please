"use strict";

const colors = {
  amber: "#ffc25e", teal: "#94c9ba", cream: "#f1e4c8", orange: "#f38e73",
  blue: "#91a9c1", silver: "#c0c3bf"
};
const driver = (letter, color, label) => ({ letter, color: colors[color], label });
const scenes = [
  {
    title: "The Rolling Roadblock", tab: "Rolling Roadblock", road: "four", answer: "group",
    description: "Four lanes. Four cars at the same speed. A moving wall of nope.",
    summary: "Cars A, B, C, and D are side by side and moving at the same speed. Two cars behind are trying to get past.",
    drivers: [driver("A", "amber", "Yellow car"), driver("B", "teal", "Teal car"), driver("C", "cream", "Cream car"), driver("D", "orange", "Orange car")],
    correct: "Yep, it’s a group project.",
    hint: "That driver is part of the roadblock. Who else is pacing the car on the far right?",
    lesson: "Leave room to pass. When you’re done passing, move right when there’s a safe gap.",
    fixText: "The drivers stagger their positions and clear the left lanes so approaching traffic can pass."
  },
  {
    title: "The Zipper Merge Meltdown", tab: "Zipper Merge", road: "closure", answer: "A",
    description: "The right lane is ending in slow traffic. One driver straddles both lanes to play traffic cop.",
    summary: "Yellow car A straddles the lanes before the merge point. Teal car B and orange car C remain in their own lanes.",
    drivers: [driver("A", "amber", "Yellow car"), driver("B", "teal", "Teal car"), driver("C", "orange", "Orange car")],
    correct: "Bingo. The self-appointed lane sheriff.",
    hint: "That driver is using their lane. Look for the car blocking both.",
    lesson: "In slow traffic at a lane closure, use both lanes to the merge point and take turns there.",
    fixText: "Both lanes stay open until the taper. The drivers alternate through the merge point."
  },
  {
    title: "The Bumper Inspector", tab: "Tailgating", road: "two", answer: "B",
    description: "One driver is so close you can practically read their dental records.",
    summary: "Yellow car A is leading in the left lane. Teal car B follows almost against its bumper. Orange car C travels in the right lane.",
    drivers: [driver("A", "amber", "Yellow car"), driver("B", "teal", "Teal car"), driver("C", "orange", "Orange car")],
    correct: "Correct. That’s a bumper, not a docking station.",
    hint: "Look in the left lane for the driver leaving almost zero room to brake.",
    lesson: "Leave several seconds of space behind the car ahead. Add more in rain, fog, or poor grip.",
    fixText: "The teal car falls back, leaving a much bigger following gap."
  },
  {
    title: "The On-Ramp Surprise", tab: "On-Ramp Merge", road: "ramp", answer: "C",
    description: "One driver crawls down the ramp and cuts into highway traffic before a gap opens.",
    summary: "Yellow car A and teal car B are on the highway. Orange car C enters the right lane slowly just ahead of teal car B.",
    drivers: [driver("A", "amber", "Yellow car"), driver("B", "teal", "Teal car"), driver("C", "orange", "Orange car")],
    correct: "Yep. Surprise parties belong indoors.",
    hint: "Watch the orange on-ramp car and what the teal car has to do when it merges.",
    lesson: "Build speed on the ramp when conditions allow. Signal, yield, and merge into a safe gap.",
    fixText: "The orange car builds speed on the ramp, then merges behind the teal car with room to spare."
  }
];

const el = id => document.getElementById(id);
const canvas = el("traffic");
const context = canvas.getContext("2d");
const surface = document.createElement("canvas");
const ground = surface.getContext("2d");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const demoLength = 8;
let index = 0;
let elapsed = 0;
let running = !reducedMotion.matches;
let fixing = false;
let solved = false;
let width = 0;
let height = 0;
let pixelRatio = 1;
let roadTop;
let roadBottom;
let lane;
let carLength;
let carWidth;
let pinButtons = [];
let choiceButtons = [];
let lastFrame;

const tabs = scenes.map((scene, i) => {
  const tab = document.createElement("button");
  tab.type = "button";
  tab.textContent = scene.tab;
  tab.addEventListener("click", () => showScene(i, true));
  el("scene-tabs").append(tab);
  el("progress-bars").append(document.createElement("i"));
  return tab;
});

function showScene(next, scrollToScene = false) {
  index = next;
  elapsed = 0;
  fixing = false;
  solved = false;
  running = !reducedMotion.matches;
  const scene = scenes[index];
  el("progress").textContent = `0${index + 1} / 0${scenes.length}`;
  el("case").textContent = `SCENARIO 0${index + 1}`;
  el("scene-title").textContent = scene.title;
  el("description").textContent = scene.description;
  el("mode-label").textContent = "TRAFFIC SIMULATOR";
  el("response").textContent = "";
  el("scene-title").tabIndex = -1;
  el("fix").hidden = true;
  el("fix").textContent = "Watch the fix";
  el("next").hidden = true;
  el("next").textContent = index === scenes.length - 1 ? "See the road rules" : "Next scenario";
  tabs.forEach((tab, i) => {
    tab.setAttribute("aria-pressed", i === index);
    el("progress-bars").children[i].classList.toggle("current", i === index);
  });

  el("pins").replaceChildren();
  el("choices").replaceChildren();
  pinButtons = scene.drivers.map(option => {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.tabIndex = -1;
    pin.className = "pin";
    pin.title = option.label;
    pin.style.setProperty("--car", option.color);
    pin.textContent = option.letter;
    pin.addEventListener("click", () => choose(option.letter));
    el("pins").append(pin);
    return pin;
  });
  const options = [...scene.drivers];
  if (index === 0) options.push({ letter: "group", label: "The three drivers on the left", color: "#ffcf4f" });
  choiceButtons = options.map(option => {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = option.letter === "group" ? "choice all" : "choice";
    choice.dataset.driver = option.letter;
    choice.setAttribute("aria-pressed", "false");
    const letter = document.createElement("span");
    letter.className = "letter";
    letter.textContent = option.letter === "group" ? "✦" : option.letter;
    letter.setAttribute("aria-hidden", "true");
    letter.style.setProperty("--car", option.color);
    const label = option.letter === "group" ? option.label : `Car ${option.letter} · ${option.label}`;
    choice.setAttribute("aria-label", label);
    choice.append(letter, document.createTextNode(option.label));
    choice.addEventListener("click", () => choose(option.letter));
    el("choices").append(choice);
    return choice;
  });

  el("road").setAttribute("role", "img");
  el("road").setAttribute("aria-label", scene.summary);
  resizeRoad();
  updatePlay();
  if (scrollToScene) {
    el("quiz").scrollIntoView({ block: "start" });
    el("scene-title").focus({ preventScroll: true });
  }
}

function choose(letter) {
  const scene = scenes[index];
  const correct = letter === scene.answer;
  solved ||= correct;
  choiceButtons.forEach(button => {
    const selected = button.dataset.driver === letter;
    button.setAttribute("aria-pressed", selected);
    button.classList.toggle("selected", selected);
  });
  pinButtons.forEach((pin, i) => {
    pin.classList.toggle("active", (letter === "group" && i < 3) || letter === scene.drivers[i].letter);
  });
  const heading = document.createElement("strong");
  heading.textContent = correct ? scene.correct : "Look again.";
  const hint = index === 0 && letter === "D"
    ? "The orange car is already keeping right. Look at the three cars alongside it."
    : scene.hint;
  el("response").replaceChildren(heading, document.createTextNode(correct ? scene.lesson : hint));
  el("fix").hidden = !solved;
  el("next").hidden = !solved;
}

function updatePlay() {
  const label = running ? "Pause" : "Play";
  el("play-label").textContent = label;
  el("play").firstElementChild.classList.toggle("paused", !running);
}

el("play").addEventListener("click", () => {
  if (fixing && elapsed >= demoLength) elapsed = 0;
  running = !running;
  updatePlay();
});
el("replay").addEventListener("click", () => {
  elapsed = 0;
  running = !reducedMotion.matches;
  updatePlay();
  paint();
});
el("fix").addEventListener("click", () => {
  fixing = !fixing;
  elapsed = fixing && reducedMotion.matches ? demoLength : 0;
  running = !reducedMotion.matches;
  el("fix").textContent = fixing ? "Show the mistake" : "Watch the fix";
  el("mode-label").textContent = fixing ? "THE RIGHT WAY" : "TRAFFIC SIMULATOR";
  el("road").setAttribute("aria-label", fixing ? scenes[index].fixText : scenes[index].summary);
  const heading = document.createElement("strong");
  heading.textContent = fixing ? "Watch the traffic" : scenes[index].correct;
  el("response").replaceChildren(heading, document.createTextNode(fixing ? scenes[index].fixText : scenes[index].lesson));
  updatePlay();
  paint();
});
el("next").addEventListener("click", () => {
  if (index < scenes.length - 1) showScene(index + 1, true);
  else {
    el("rules").scrollIntoView({ block: "start" });
    el("rule-title").tabIndex = -1;
    el("rule-title").focus({ preventScroll: true });
  }
});
reducedMotion.addEventListener("change", event => {
  if (event.matches) {
    running = false;
    updatePlay();
  }
});

const shareDialog = el("share-dialog");
const shareUrl = el("share-url");
document.querySelectorAll(".share-button").forEach(button => {
  button.addEventListener("click", async () => {
    const url = new URL(location.href);
    url.hash = "";
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, text: "Who’s screwing up the highway?", url: url.href });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    shareUrl.value = url.href;
    el("copy-status").textContent = "";
    shareDialog.showModal();
  });
});
el("copy").addEventListener("click", async () => {
  shareUrl.select();
  try {
    await navigator.clipboard.writeText(shareUrl.value);
    el("copy-status").textContent = "Link copied.";
  } catch {
    el("copy-status").textContent = "The link is selected and ready to copy.";
  }
});

function seededRandom(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function resizeRoad() {
  const road = el("road");
  width = road.clientWidth;
  height = road.clientHeight;
  if (!width || !height) return;
  pixelRatio = Math.min(devicePixelRatio, 2);
  canvas.width = surface.width = Math.round(width * pixelRatio);
  canvas.height = surface.height = Math.round(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ground.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  roadTop = height * (index === 0 ? .155 : .22);
  roadBottom = height * (index === 0 ? .845 : index === 3 ? .62 : .77);
  lane = (roadBottom - roadTop) / (index === 0 ? 4 : 2);
  carLength = Math.max(38, Math.min(66, width * .112, lane * 1.23));
  carWidth = carLength * .46;
  drawGround();
  paint();
}

function stroke(ctx, points, color, weight = 1) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  points.slice(1).forEach(point => ctx.lineTo(...point));
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}

function drawGround() {
  const random = seededRandom(4831);
  const grass = ground.createLinearGradient(0, 0, 0, height);
  grass.addColorStop(0, "#746c4d");
  grass.addColorStop(.27, "#5b573e");
  grass.addColorStop(.75, "#625c43");
  grass.addColorStop(1, "#7a7052");
  ground.fillStyle = grass;
  ground.fillRect(0, 0, width, height);
  for (let i = 0; i < 1600; i++) {
    const x = random() * width;
    const y = random() * height;
    ground.fillStyle = i % 2 ? "#9d8d5b5c" : "#393c2c64";
    ground.fillRect(x, y, random() * 12 + 1, random() * 2 + .65);
  }

  const asphalt = ground.createLinearGradient(0, roadTop, 0, roadBottom);
  asphalt.addColorStop(0, "#45443e");
  asphalt.addColorStop(.47, "#555149");
  asphalt.addColorStop(1, "#48463f");
  ground.fillStyle = "#8c8062";
  ground.fillRect(0, roadTop - 9, width, roadBottom - roadTop + 18);
  ground.fillStyle = "#444139";
  ground.fillRect(0, roadTop - 5, width, roadBottom - roadTop + 10);
  ground.fillStyle = asphalt;
  ground.fillRect(0, roadTop, width, roadBottom - roadTop);

  if (index === 3) {
    ground.beginPath();
    ground.moveTo(0, height * .99);
    ground.lineTo(width * .44, roadBottom - 4);
    ground.lineTo(width * .89, roadBottom - 4);
    ground.lineTo(width * .68, roadBottom + lane * .52);
    ground.lineTo(width * .14, height);
    ground.lineTo(0, height);
    ground.closePath();
    ground.fillStyle = "#4b4942";
    ground.fill();
    stroke(ground, [[0, height * .97], [width * .42, roadBottom + 1]], "#e9dbae", 2);
    stroke(ground, [[width * .13, height], [width * .68, roadBottom + lane * .52], [width * .87, roadBottom]], "#d9d0b7", 2);
  }

  for (let i = 0; i < width * height / 16; i++) {
    const x = random() * width;
    const y = random() * (roadBottom - roadTop) + roadTop;
    ground.fillStyle = i % 2 ? "#ddd0a416" : "#23201b28";
    ground.fillRect(x, y, random() * 2 + .4, random() * 1.6 + .35);
  }
  for (let y = roadTop + lane / 2; y < roadBottom; y += lane) {
    ground.fillStyle = "#28282229";
    ground.fillRect(0, y - carWidth * .39, width, 2);
    ground.fillRect(0, y + carWidth * .39, width, 2);
  }
  stroke(ground, [[0, roadTop], [width, roadTop]], "#e6b45e", 2);
  if (index === 3) {
    stroke(ground, [[0, roadBottom], [width * .43, roadBottom]], "#ece6cf", 2);
    stroke(ground, [[width * .87, roadBottom], [width, roadBottom]], "#ece6cf", 2);
  } else {
    stroke(ground, [[0, roadBottom], [width, roadBottom]], "#ece6cf", 2);
  }
}

function laneCenter(i) {
  return roadTop + lane * (i + .5);
}

function cone(x, y) {
  context.fillStyle = "#302b24";
  context.fillRect(x - 5, y - 4, 10, 9);
  context.beginPath();
  context.arc(x, y, 4.4, 0, Math.PI * 2);
  context.fillStyle = "#f48440";
  context.fill();
  context.beginPath();
  context.arc(x, y, 2.1, 0, Math.PI * 2);
  context.fillStyle = "#ffe7ad";
  context.fill();
}

function drawMarkings(time) {
  const shift = scenes[index].road === "four" || scenes[index].road === "two" ? (time * 92) % 68 : 0;
  context.save();
  context.setLineDash([35, 33]);
  context.lineDashOffset = shift;
  const lanes = index === 0 ? 4 : 2;
  for (let i = 1; i < lanes; i++) {
    const y = roadTop + i * lane;
    const end = index === 1 ? width * .73 : width;
    stroke(context, [[-15, y], [end, y]], "#e8dfc4cf", 2.3);
  }
  if (index === 3) {
    context.setLineDash([13, 9]);
    stroke(context, [[width * .43, roadBottom], [width * .87, roadBottom]], "#e8dfc4", 2);
  }
  context.restore();

  if (index === 1) {
    const first = width * .62;
    const last = width * .84;
    context.fillStyle = "#d6a14b2b";
    context.beginPath();
    context.moveTo(first, roadBottom);
    context.lineTo(last, roadTop + lane);
    context.lineTo(width, roadTop + lane);
    context.lineTo(width, roadBottom);
    context.fill();
    for (let i = 0; i <= 5; i++) cone(first + (last - first) * i / 5, roadBottom - lane * i / 5 - 2);
    for (let x = last + 22; x < width; x += 29) cone(x, roadTop + lane - 2);
  }
}

function car(x, y, color, angle = 0, highlighted = false, scale = 1) {
  const length = carLength * scale;
  const breadth = carWidth * scale;
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.translate(-length / 2, -breadth / 2);

  context.fillStyle = "#1a1917";
  for (const axle of [.2, .72]) {
    context.fillRect(length * axle, -1.4, length * .15, breadth + 2.8);
  }
  context.beginPath();
  context.roundRect(0, 0, length, breadth, [breadth * .32, breadth * .36, breadth * .36, breadth * .32]);
  context.shadowBlur = 7;
  context.shadowOffsetX = 2;
  context.shadowOffsetY = 4;
  context.shadowColor = "#1b1915b3";
  context.fillStyle = color;
  context.fill();
  context.shadowColor = "transparent";
  context.lineWidth = highlighted ? 2.6 : 1.1;
  context.strokeStyle = highlighted ? "#fff7dd" : "#2f2920";
  context.stroke();

  const gloss = context.createLinearGradient(0, 0, 0, breadth);
  gloss.addColorStop(0, "#ffffff42");
  gloss.addColorStop(.34, "#ffffff08");
  gloss.addColorStop(1, "#20191144");
  context.fillStyle = gloss;
  context.fill();

  context.fillStyle = "#2f3738";
  context.beginPath();
  context.moveTo(length * .23, breadth * .16);
  context.lineTo(length * .68, breadth * .14);
  context.quadraticCurveTo(length * .79, breadth * .5, length * .68, breadth * .86);
  context.lineTo(length * .23, breadth * .84);
  context.quadraticCurveTo(length * .15, breadth * .5, length * .23, breadth * .16);
  context.fill();

  context.fillStyle = color;
  context.beginPath();
  context.roundRect(length * .31, breadth * .25, length * .28, breadth * .50, 3);
  context.fill();
  stroke(context, [[length * .32, breadth * .29], [length * .57, breadth * .29]], "#ffffff60");
  stroke(context, [[length * .68, breadth * .23], [length * .72, breadth * .59]], "#a4b9b755", 1.3);
  stroke(context, [[length * .82, breadth * .23], [length * .92, breadth * .23]], "#2e281b60");
  stroke(context, [[length * .82, breadth * .77], [length * .92, breadth * .77]], "#2e281b60");
  context.fillStyle = "#fff6ca";
  context.fillRect(length * .94, breadth * .18, length * .045, breadth * .18);
  context.fillRect(length * .94, breadth * .64, length * .045, breadth * .18);
  context.fillStyle = "#b33b2f";
  context.fillRect(length * .02, breadth * .17, length * .045, breadth * .20);
  context.fillRect(length * .02, breadth * .63, length * .045, breadth * .20);
  context.restore();
}

function ease(time, start, end) {
  const p = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return p * p * (3 - 2 * p);
}

function trafficPositions(time) {
  const wobble = Math.sin(time * 1.4) * .018;
  const progress = Math.min(time / demoLength, 1);
  const slide = (start, end, from, to) => from + (to - from) * ease(time, start, end);
  const ride = (x, laneIndex, angle = 0) => ({ x: x * width, y: laneCenter(laneIndex), angle });
  const turn = (x, from, to, start, end) => {
    const direction = to - from;
    const position = ease(time, start, end);
    const rate = ease(time + .03, start, end) - ease(time - .03, start, end);
    return ride(x, from + position * direction, Math.atan(rate * direction * 24));
  };
  const drift = Math.sin(time * 1.05) * .03;

  if (index === 0) {
    if (!fixing) return {
      drivers: [0, 1, 2, 3].map(i => ride(.55 + drift, i)),
      extras: [ride(.25 + wobble, 0), ride(.15 + wobble, 1), ride(.26 + wobble, 2)]
    };
    return {
      drivers: [
        turn(slide(0, 7, .55, .94), 0, 1, 3.6, 6.4),
        turn(slide(0, 6, .55, .71), 1, 2, 2.2, 4.4),
        turn(slide(0, 5.5, .55, .40), 2, 3, .7, 2.7),
        ride(slide(0, 6, .55, .84), 3)
      ],
      extras: [ride(.25 + progress * .56, 0), ride(.15 + progress * .44, 1), ride(.26 + progress * .26, 2)]
    };
  }

  if (index === 1) {
    if (!fixing) return {
      drivers: [ride(.47 + wobble, .5, -.15), ride(.25 + drift, 0), ride(.15 + drift, 1)],
      extras: [ride(.89 + wobble, 0)]
    };
    return {
      drivers: [
        ride(.47 + progress * .56, 0),
        ride(.28 + progress * .47, 0),
        turn(.36 + progress * .55, 1, 0, 3.6, 5.6)
      ],
      extras: [ride(.89 + progress * .23, 0)]
    };
  }

  if (index === 2) return {
    drivers: [
      ride(.69 + drift, 0),
      ride(.69 + drift - carLength / width * 1.1 - (fixing ? ease(time, .4, 4.8) * .24 : wobble * .13), 0),
      ride(.40 + wobble, 1)
    ],
    extras: [ride(.17 + drift, 1)]
  };

  const rampY = (x, entry) => {
    const start = height * .95;
    return start + (laneCenter(1) - start) * Math.min(1, (x - .03) / (entry - .03));
  };
  const phase = (time + 3.5) % 6.4;
  const rampX = fixing ? .31 + .46 * ease(time, 0, demoLength) : .21 + phase * .069;
  const entry = fixing ? .75 : .50;
  const rampCar = { x: rampX * width, y: rampY(rampX, entry), angle: rampX < entry ? -.26 : 0 };
  const tealX = fixing ? .57 + progress * .48 : rampX - carLength / width * (1.17 + Math.max(0, .51 - rampX) * 1.5);
  return {
    drivers: [ride(.68 + (fixing ? progress * .23 : drift), 0), ride(tealX, 1), rampCar],
    extras: [ride(.17 + wobble, 0)]
  };
}

function paint() {
  if (!width || !height) return;
  context.drawImage(surface, 0, 0, width, height);
  drawMarkings(elapsed);
  const { drivers, extras } = trafficPositions(elapsed);
  extras.forEach(({ x, y, angle }, i) => car(x, y, i === 1 ? colors.silver : colors.blue, angle, false, .94));
  const isActive = pin => pin.classList.contains("active") && !fixing;
  drivers.forEach(({ x, y, angle }, i) => {
    const pin = pinButtons[i];
    car(x, y, scenes[index].drivers[i].color, angle, isActive(pin));
    const pinX = index === 0 ? x - carLength * .68 : x;
    pin.style.left = `${pinX}px`;
    pin.style.top = `${y}px`;
    pin.hidden = fixing || x < 14 || x > width - 14;
  });
}

function animate(now) {
  if (running && lastFrame !== undefined) {
    elapsed += Math.min((now - lastFrame) / 1000, .05);
    if (fixing && elapsed >= demoLength) {
      elapsed = demoLength;
      running = false;
      updatePlay();
    }
    paint();
  }
  lastFrame = now;
  requestAnimationFrame(animate);
}

showScene(0);
new ResizeObserver(resizeRoad).observe(el("road"));
requestAnimationFrame(animate);
