// ----- Settings you can change -----
const PHOTO_COUNT = 11;          // assets/photos/01.jpg, 02.jpg, ...
const PHOTO_TIME = 4500;         // how long each photo stays (milliseconds)
const HINT_DELAY = 2000;         // wait before asking her to touch the screen
const LETTER_TIME = 220;         // gap between letters on the heart
const PASSWORD_CODE = 874307428; // scrambled form of the password

const $ = (selector) => document.querySelector(selector);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const random = (min, max) => min + Math.random() * (max - min);

// ----- Music -----
const wishAudio = $("#wishAudio");
const memoriesAudio = $("#memoriesAudio");
const endAudio = $("#endAudio");
const soundButton = $("#sound");
let currentAudio = null;

// Phones only allow sound after a touch, so prepare both tracks on the first one.
function unlockAudio() {
  [wishAudio, memoriesAudio, endAudio].forEach((audio) => {
    audio.muted = true;
    audio.play().then(() => {
      if (currentAudio !== audio) {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
      }
    }).catch(() => { audio.muted = false; });
  });
}

function playAudio(audio) {
  stopAudio();
  currentAudio = audio;
  audio.currentTime = 0;
  audio.muted = false;
  soundButton.hidden = false;
  soundButton.textContent = "🔊";
  audio.play().catch(() => { soundButton.textContent = "🔇"; });
}

function stopAudio() {
  if (currentAudio) currentAudio.pause();
  currentAudio = null;
  soundButton.hidden = true;
}

soundButton.addEventListener("click", () => {
  if (!currentAudio) return;
  if (currentAudio.paused || currentAudio.muted) {
    currentAudio.muted = false;
    currentAudio.play();
    soundButton.textContent = "🔊";
  } else {
    currentAudio.muted = true;
    soundButton.textContent = "🔇";
  }
});

// ----- Hearts -----
const heartLayer = $("#hearts");
const HEARTS = ["❤", "💕", "💖", "🤍"];

function addHeart(className, symbols = HEARTS) {
  const heart = document.createElement("span");
  heart.textContent = symbols[Math.floor(Math.random() * symbols.length)];
  heart.style.color = "#ffc2d4";
  heart.style.fontSize = `${random(12, 30)}px`;
  heart.addEventListener("animationend", () => heart.remove());
  if (className) {
    heart.className = className;
    heart.style.setProperty("--x", `${random(-50, 50)}vw`);
    heart.style.setProperty("--y", `${random(-50, 40)}vh`);
  } else {
    heart.style.left = `${random(0, 100)}%`;
    heart.style.opacity = random(0.25, 0.7);
    heart.style.animationDuration = `${random(7, 14)}s`;
  }
  heartLayer.appendChild(heart);
}

setInterval(() => { if (!document.hidden) addHeart(); }, 700);

function burst(count) {
  for (let i = 0; i < count; i++) addHeart("burst");
}

// ----- Moving between pages -----
const onEnter = { wish: startWish, memories: startMemories, finale: startFinale };

function show(id) {
  document.querySelectorAll(".screen").forEach((screen) => {
    screen.classList.toggle("active", screen.id === id);
  });
  stopAudio();
  if (onEnter[id]) onEnter[id]();
}

document.querySelectorAll("[data-next]").forEach((button) => {
  button.addEventListener("click", () => show(button.dataset.next));
});

// ----- Password -----
function scramble(text) {
  let code = 2166136261;
  for (const char of text) code = Math.imul(code ^ char.charCodeAt(0), 16777619) >>> 0;
  return code;
}

$("#lockForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#password");
  if (scramble(input.value.trim()) === PASSWORD_CODE) {
    input.blur();
    unlockAudio();
    show("thanks");
    return;
  }
  $("#lockError").textContent = "Not quite, my love. Try again ❤";
  input.value = "";
  const card = $("#lockForm");
  card.classList.remove("shake");
  void card.offsetWidth; // restart the animation
  card.classList.add("shake");
});

// ----- Page 2: letters appear one by one -----
async function startWish() {
  $("#wish .later").classList.remove("show");
  const letters = [];
  document.querySelectorAll(".typed").forEach((line) => {
    line.textContent = "";
    for (const char of line.dataset.text) {
      const letter = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
      letter.textContent = char === " " ? "\u00a0" : char;
      line.appendChild(letter);
      letters.push(letter);
    }
  });

  await sleep(1200);
  for (const letter of letters) {
    letter.classList.add("on");
    await sleep(LETTER_TIME);
  }

  playAudio(wishAudio);
  burst(45);
  $("#wish .later").classList.add("show");
}

// ----- Page 3: memories -----
const photos = [];
const EFFECTS = ["zoom", "drop", "flip", "slide", "iris", "blur", "spin"];
let photoIndex = 0;
let photoTimer = null;
let hintTimer = null;

function preloadPhotos() {
  for (let i = 1; i <= PHOTO_COUNT; i++) {
    const image = new Image();
    image.src = `assets/photos/${String(i).padStart(2, "0")}.jpg`;
    image.alt = `Our memory ${i}`;
    photos.push(image);
  }
}

preloadPhotos(); // download while she is still typing the password

async function startMemories() {
  playAudio(memoriesAudio);

  $("#slideshow").hidden = true;
  $("#memoriesEnd").hidden = true;
  const title = $("#dumpTitle");
  title.hidden = false;
  title.classList.remove("dissolve");
  title.innerHTML = "";
  for (const char of "Memories Dump") {
    const span = document.createElement("span");
    span.textContent = char;
    span.style.setProperty("--x", `${random(-60, 60)}px`);
    span.style.setProperty("--y", `${random(-90, 30)}px`);
    span.style.setProperty("--r", `${random(-60, 60)}deg`);
    span.style.animationDelay = `${random(0, 0.8)}s`;
    title.appendChild(span);
  }

  await sleep(2600);
  title.classList.add("dissolve");
  await sleep(2500);
  title.hidden = true;
  startSlideshow();
}

function startSlideshow() {
  photoIndex = 0;
  $("#stage").innerHTML = "";
  $("#memoriesEnd").hidden = true;
  $("#slideshow").hidden = false;
  nextPhoto();
  hideHint();
  hintTimer = setTimeout(() => $("#tapHint").classList.add("show"), HINT_DELAY);
}

function hideHint() {
  clearTimeout(hintTimer);
  $("#tapHint").classList.remove("show");
}

function nextPhoto() {
  clearTimeout(photoTimer);
  const stage = $("#stage");
  stage.querySelectorAll(".photo:not(.leave)").forEach((old) => {
    old.className = "photo leave";
    setTimeout(() => old.remove(), 900);
  });

  if (photoIndex >= photos.length) {
    photoTimer = setTimeout(() => {
      $("#slideshow").hidden = true;
      $("#memoriesEnd").hidden = false;
      burst(30);
    }, 900);
    return;
  }

  const card = document.createElement("div");
  card.className = `photo ${EFFECTS[photoIndex % EFFECTS.length]}`;
  card.appendChild(photos[photoIndex]);
  stage.appendChild(card);
  photoIndex++;
  $("#counter").textContent = `${photoIndex} / ${photos.length}`;
  burst(8);
  photoTimer = setTimeout(nextPhoto, PHOTO_TIME);
}

// Touching anywhere on the screen skips to the next photo.
let lastTap = 0;
$("#memories").addEventListener("click", (event) => {
  if ($("#slideshow").hidden || event.target.closest("button")) return;
  hideHint();
  if (photoIndex < photos.length && Date.now() - lastTap > 900) {
    lastTap = Date.now();
    nextPhoto();
  }
});

$("#replay").addEventListener("click", startSlideshow);

// ----- Page 4: the letter -----
async function openLetter() {
  const postbox = $("#postbox");
  if (postbox.classList.contains("open")) return;
  postbox.classList.add("open");
  await sleep(1400);
  $("#mail").hidden = true;
  $("#letter").hidden = false;
  $("#letterPage").scrollTop = 0;
  burst(40);
}

// The post box and the button under it both open the letter.
$("#postbox").addEventListener("click", openLetter);
$("#openLetter").addEventListener("click", openLetter);

// ----- Page 5: the CD player -----
let discIndex = 0;
let finaleTicks = 0;

for (let i = 0; i < 17; i++) {
  const bar = document.createElement("span");
  bar.style.animationDelay = `${-random(0, 1)}s`;
  bar.style.animationDuration = `${random(0.6, 1.2)}s`;
  $(".equalizer").appendChild(bar);
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

function showDiscPhoto() {
  const photo = $("#discPhoto");
  photo.src = photos[discIndex % photos.length].src;
  photo.classList.remove("fade");
  void photo.offsetWidth; // restart the animation
  photo.classList.add("fade");
}

function startFinale() {
  discIndex = 0;
  showDiscPhoto();
  $("#finale").classList.remove("ended");
  $("#finaleNote").textContent = "Close your eyes and listen, Billu ❤";
  $("#progressBar").style.width = "0";
  playAudio(endAudio);
  soundButton.hidden = true; // this page has its own play button
}

// Music notes float up and the photo changes while the audio plays.
setInterval(() => {
  if (endAudio.paused || endAudio.muted || document.hidden || !$("#finale").classList.contains("active")) return;
  addHeart("", ["♪", "♫", "♬", "❤"]);
  if (++finaleTicks % 8 === 0) {
    discIndex++;
    showDiscPhoto();
  }
}, 700);

function setPlaying(playing) {
  $("#finale").classList.toggle("playing", playing);
  $("#playPause").textContent = playing ? "❚❚" : "▶";
}
endAudio.addEventListener("playing", () => setPlaying(!endAudio.muted));
endAudio.addEventListener("pause", () => setPlaying(false));

endAudio.addEventListener("timeupdate", () => {
  if (!endAudio.duration) return;
  $("#progressBar").style.width = `${(endAudio.currentTime / endAudio.duration) * 100}%`;
  $("#time").textContent = `${clock(endAudio.currentTime)} / ${clock(endAudio.duration)}`;
});

endAudio.addEventListener("ended", () => {
  $("#finale").classList.add("ended");
  $("#finaleNote").textContent = "I love you, Billu. Happy New Year ❤";
  burst(60);
});

$("#playPause").addEventListener("click", () => {
  if (endAudio.paused) {
    currentAudio = endAudio;
    endAudio.muted = false;
    endAudio.play();
  } else {
    endAudio.pause();
  }
});

// Back to the first page, with every page reset (no password needed again).
$("#restart").addEventListener("click", () => {
  clearTimeout(photoTimer);
  hideHint();
  $("#postbox").classList.remove("open");
  $("#mail").hidden = false;
  $("#letter").hidden = true;
  document.querySelectorAll(".screen").forEach((screen) => { screen.scrollTop = 0; });
  show("thanks");
});
