/* =====================================================
   STUFF YOU MIGHT WANT TO EDIT
   ===================================================== */

// Songs for the normal site (also used by themes that don't have songs yet).
// "title" and "artist" are what the music player shows.
const normalMusic = [
    { file: "music/normal/lofi1.mp3", title: "My Own Story", artist: "lofi geek" },
    { file: "music/normal/lofi2.mp3", title: "Soulful", artist: "L'indecis" },
    { file: "music/normal/lofi3.mp3", title: "Violet Clouds", artist: "Inside Tracks" }
];

// Holiday themes: banner text, floating pieces, side decorations and songs.
// Moves: "fall" (straight down), "sway" (down, side to side), "rise" (up from the bottom)
const themes = {
    halloween: {
        banner: "🎃 Happy Halloween! 🎃",
        pieces: ["🦇", "👻", "🎃", "🕸️"],
        count: 18,
        move: "rise",
        sides: ["🎃", "👻", "🕯️", "🦇", "🕸️", "🎃", "🍬", "💀"],
        music: [
            { file: "music/halloween/lofi1.mp3", title: "This Is Halloween (Lofi Remix)", artist: "MO" },
            { file: "music/halloween/lofi2.mp3", title: "Spooky Nights", artist: "Lofi Astronaut" },
            { file: "music/halloween/lofi3.mp3", title: "Happy Halloween (Lofi Horror Mashup)", artist: "MO" }
        ]
    },
    thanksgiving: {
        banner: "🦃 Happy Thanksgiving! 🦃",
        pieces: ["🍂", "🍁", "🍂", "🌰"],
        count: 22,
        move: "sway",
        sides: ["🦃", "🥧", "🌽", "🍁", "🍗", "🍂", "🥔", "🍎"],
        music: normalMusic   // add files to music/thanksgiving and list them here
    },
    christmas: {
        banner: "🎄 Merry Christmas! 🎄",
        pieces: ["❄", "❅", "❆", "•"],
        count: 40,
        move: "fall",
        sides: ["🎄", "🎁", "⛄", "🔔", "🍪", "🎅", "🦌", "⭐"],
        music: [
            { file: "music/christmas/lofi1.mp3", title: "Merry Christmas", artist: "lofi geek" },
            { file: "music/christmas/lofi2.mp3", title: "Jazzy Christmas Lofi", artist: "RhythMetz" },
            { file: "music/christmas/lofi3.mp3", title: "Jingle Bells (Lofi Version)", artist: "Jobii" }
        ]
    },
    stpatricks: {
        banner: "☘️ Happy St. Patrick's Day! ☘️",
        pieces: ["☘️", "🍀", "🪙", "☘️"],
        count: 22,
        move: "sway",
        sides: ["🍀", "🌈", "🎩", "🪙", "☘️", "🌈", "🍀", "💚"],
        music: normalMusic   // add files to music/stpatricks and list them here
    }
};

// Side decorations for the normal (non-holiday) site
const normalSides = ["💖", "🎮", "✨", "⭐", "💜", "🕹️", "🌸", "🏆"];

// ===== LIVE STATUS =====
// Your Discord user ID (a long number, NOT your username). Leave it empty ("") to turn live status off.
// You also need to be in the Lanyard Discord server for this to work: discord.gg/UrXF2cfJ7F
const discordId = "1061671631128375377";

// Special apps/games, checked first. "match" is part of the name Discord shows (not case-sensitive).
// state = the colour: gaming (red), building (purple), beats (pink), coding (blue), music (green)
const statusRules = [
    { match: "Roblox Studio",      state: "building", text: "Currently: Building in Roblox Studio" },
    { match: "FL Studio",          state: "beats",    text: "Currently: Making beats" },
    { match: "Visual Studio Code", state: "coding",   text: "Currently: Coding" }
];

// What the status says in each situation
const statusTexts = {
    offline: "Currently: Offline (or sleeping)",
    gaming:  "Currently: Gaming (either by myself or with my girlfriend)",
    music:   "Currently: Listening to music",
    busy:    "Currently: Busy",
    away:    "Currently: Away",
    online:  "Currently: Online"
};


/* =====================================================
   HELPERS
   ===================================================== */
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const body = document.body;

// Turned on by the device's "reduce motion" setting, or by Animations: Off in the 🎨 menu
const deviceReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let reducedMotion = deviceReducedMotion;
const hasMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// Go easier on phones and slower computers
const lowPower =
    (navigator.hardwareConcurrency || 8) <= 4 ||
    (navigator.deviceMemory || 8) <= 4 ||
    (navigator.connection && navigator.connection.saveData) ||
    window.innerWidth < 600;

const random = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Saving settings can be blocked in some browsers, so never let it crash the page
const store = {
    get(key, fallback) {
        try {
            const value = localStorage.getItem(key);
            return value === null ? fallback : value;
        } catch (e) {
            return fallback;
        }
    },
    set(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (e) { /* ignore */ }
    }
};

// Pop-up message at the top of the screen
const toastEl = $(".toast");
let toastTimer;
function toast(message, time = 2800) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), time);
}


/* =====================================================
   SOUND EFFECTS (from the sfx folder)
   Visitors can turn these off in the 🎨 menu.
   ===================================================== */
const sounds = {
    pop: new Audio("sfx/decoPop.mp3"),
    secret: new Audio("sfx/SecretFound.mp3")
};
// Don't download the sounds until the visitor first clicks or taps something
Object.values(sounds).forEach((s) => (s.preload = "none"));
window.addEventListener("pointerdown", () => {
    if (store.get("ace-sfx", "on") === "on") Object.values(sounds).forEach((s) => s.load());
}, { once: true });

function playSound(name, volume = 0.5, varyPitch = false) {
    if (store.get("ace-sfx", "on") !== "on") return;
    const sound = sounds[name].cloneNode();   // a copy, so sounds can overlap
    sound.volume = volume;
    if (varyPitch) {
        sound.preservesPitch = false;
        sound.playbackRate = random(0.85, 1.2);   // each pop sounds a little different
    }
    sound.play().catch(() => { /* blocked or missing: just stay quiet */ });
    return sound;
}


/* =====================================================
   COPY BUTTONS (with a fallback for strict browsers)
   ===================================================== */
function fallbackCopy(text) {
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    let worked = false;
    try {
        worked = document.execCommand("copy");
    } catch (e) { /* ignore */ }
    box.remove();
    return worked;
}

async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (e) { /* try the fallback */ }
    }
    return fallbackCopy(text);
}

$$(".copy").forEach((button) => {
    const originalText = button.textContent;

    button.addEventListener("click", async () => {
        const code = button.dataset.code;

        if (await copyText(code)) {
            button.textContent = "Copied!";
            button.classList.add("copied");
            setTimeout(() => {
                button.textContent = originalText;
                button.classList.remove("copied");
            }, 1500);
        } else {
            // Last resort: highlight the text so the visitor can copy it themselves
            const codeText = button.closest(".game").querySelector(".game-code");
            const range = document.createRange();
            range.selectNodeContents(codeText);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            toast("Press Ctrl+C to copy " + code);
        }
    });
});

// Ripple when clicking any button
$$(".btn").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
        if (reducedMotion) return;
        const rect = button.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const ripple = document.createElement("span");
        ripple.className = "ripple";
        ripple.style.width = ripple.style.height = size + "px";
        ripple.style.left = event.clientX - rect.left - size / 2 + "px";
        ripple.style.top = event.clientY - rect.top - size / 2 + "px";
        button.appendChild(ripple);
        ripple.addEventListener("animationend", () => ripple.remove());
    });
});


/* =====================================================
   CONTACT EMAIL (hidden from spam bots)
   The address is stored backwards and only built when a visitor clicks.
   ===================================================== */
const contactBox = $(".contact-box");
const flip = (text) => text.split("").reverse().join("");

$(".reveal-email").addEventListener("click", () => {
    const address = flip(contactBox.dataset.u) + "@" + flip(contactBox.dataset.d);
    $(".email-address").textContent = address;
    $(".email-open").href = "mailto:" + address;
    $(".reveal-email").hidden = true;
    $(".email-revealed").hidden = false;
    $(".email-open").focus();
});

$(".email-copy").addEventListener("click", async () => {
    const button = $(".email-copy");
    const address = $(".email-address").textContent;
    if (await copyText(address)) {
        button.textContent = "Copied!";
        button.classList.add("copied");
        setTimeout(() => {
            button.textContent = "Copy";
            button.classList.remove("copied");
        }, 1500);
    } else {
        toast("Press Ctrl+C to copy my email");
    }
});


/* =====================================================
   GREETING + LIVE CLOCK
   ===================================================== */
const visits = Number(store.get("ace-visits", "0")) + 1;
store.set("ace-visits", visits);

function updateGreeting() {
    const hour = new Date().getHours();
    let text;
    if (hour >= 5 && hour < 12) text = "Good morning ☀️";
    else if (hour >= 12 && hour < 17) text = "Good afternoon 🌤️";
    else if (hour >= 17 && hour < 21) text = "Good evening 🌆";
    else text = "Up late? 🌙";

    $(".greeting").textContent = visits > 1 ? "Welcome back! " + text : text + " Thanks for stopping by!";
}

function updateClock() {
    $(".clock").textContent = new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit"
    });
}

updateGreeting();
updateClock();
setInterval(updateClock, 1000);
setInterval(updateGreeting, 60000);


/* =====================================================
   SECRETS / EASTER EGGS
   ===================================================== */
const secretList = ["konami", "avatar", "ace", "gir", "wip", "pops"];
let foundSecrets = [];
try {
    foundSecrets = JSON.parse(store.get("ace-secrets", "[]"));
} catch (e) {
    foundSecrets = [];
}

function updateSecretCount() {
    $(".secret-count").textContent = "(" + foundSecrets.length + "/" + secretList.length + " found)";
}

// Plays the secret sound and turns the music down while it plays
function playSecretSound() {
    const sound = playSound("secret", 0.6);
    const musicPlayer = document.querySelector(".mp-audio");
    if (!sound || musicPlayer.paused) return;
    const normal = musicPlayer.volume;
    musicPlayer.volume = normal * 0.3;
    sound.addEventListener("ended", () => (musicPlayer.volume = normal));
    sound.addEventListener("error", () => (musicPlayer.volume = normal));
}

function foundSecret(id, message) {
    if (!foundSecrets.includes(id)) {
        playSecretSound();
        foundSecrets.push(id);
        store.set("ace-secrets", JSON.stringify(foundSecrets));
        updateSecretCount();
        const all = foundSecrets.length === secretList.length;
        toast(message + (all ? "  🏆 You found every secret!" : "  (secret " + foundSecrets.length + "/" + secretList.length + ")"), 3500);
    } else {
        toast(message);
    }
}

updateSecretCount();

// Things that rain down from the top of the screen
function rainDown(items, amount, isText) {
    if (reducedMotion) return;
    const colours = ["#ff4fa7", "#a64dff", "#4fb2ff", "#ffd23b", "#3bff6a"];
    for (let i = 0; i < amount; i++) {
        const piece = document.createElement("span");
        piece.className = "confetti";
        if (isText) {
            piece.textContent = pick(items);
            piece.style.background = "none";
            piece.style.fontSize = random(16, 30) + "px";
        } else {
            piece.style.background = pick(colours);
        }
        piece.style.left = random(0, 100) + "vw";
        piece.style.setProperty("--cx", random(-100, 100) + "px");
        piece.style.setProperty("--cr", random(-720, 720) + "deg");
        piece.style.animationDuration = random(2, 4) + "s";
        piece.style.animationDelay = random(0, 0.8) + "s";
        body.appendChild(piece);
        piece.addEventListener("animationend", () => piece.remove());
    }
}

// 1. The Konami code: ↑ ↑ ↓ ↓ ← → ← → B A
const konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
let konamiStep = 0;

// 3. Typing "ace" anywhere on the page
let typed = "";

document.addEventListener("keydown", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

    konamiStep = key === konami[konamiStep] ? konamiStep + 1 : (key === konami[0] ? 1 : 0);
    if (konamiStep === konami.length) {
        konamiStep = 0;
        body.classList.add("party");
        rainDown([], lowPower ? 60 : 120, false);
        setTimeout(() => body.classList.remove("party"), 6000);
        foundSecret("konami", "🎉 You found the secret code!");
    }

    if (event.target.matches("input, textarea")) return;
    if (key.length === 1) {
        typed = (typed + key).slice(-3);
        if (typed === "ace") {
            rainDown(["♠️", "🃏", "♠️", "♥️"], lowPower ? 20 : 35, true);
            foundSecret("ace", "♠️ Ace of spades!");
        }
    }
});

// 2. Click my picture 5 times quickly
const avatar = $(".avatar");
let avatarClicks = 0;
let avatarTimer;
avatar.addEventListener("click", () => {
    avatarClicks++;
    clearTimeout(avatarTimer);
    avatarTimer = setTimeout(() => (avatarClicks = 0), 1500);
    if (avatarClicks >= 5) {
        avatarClicks = 0;
        avatar.classList.add("spin");
        foundSecret("avatar", "😵 Okay okay, I'm dizzy!");
    }
});
avatar.addEventListener("animationend", () => avatar.classList.remove("spin"));

// 4. Click GIR 3 times
const gir = $(".dance-gif");
if (reducedMotion) gir.pause();   // no dancing for people who turn animations off
let girClicks = 0;
gir.addEventListener("click", () => {
    gir.classList.remove("jump");
    void gir.offsetWidth;          // restarts the animation
    gir.classList.add("jump");
    girClicks++;
    if (girClicks === 3) foundSecret("gir", "🤖 GIR is having the best day ever!");
});

// 5. Click "STILL A WIP" 3 times
let wipClicks = 0;
$(".wip").addEventListener("click", () => {
    wipClicks++;
    if (wipClicks === 3) {
        wipClicks = 0;
        foundSecret("wip", "🚧 It's getting finished, I promise!");
    }
});

// 6. Pop 10 side decorations (see below)
let pops = 0;


/* =====================================================
   SIDE DECORATIONS (drift around, pop when clicked)
   ===================================================== */
function placeDeco(deco, slot, perSide) {
    const band = 100 / perSide;
    deco.style.top = slot * band + random(4, band - 12) + "%";
    deco.style.left = random(15, 65) + "%";
}

let sideList = [];
const sidesFit = () => window.innerWidth > 960;   // the sides are hidden on smaller screens

function buildSides(list) {
    sideList = list;
    const left = $(".side-left");
    const right = $(".side-right");
    left.innerHTML = "";
    right.innerHTML = "";
    if (!sidesFit()) return;            // no point making decorations nobody can see
    if (settings.decos === "off") return;
    const perSide = Math.ceil(list.length / 2);

    list.forEach((emoji, i) => {
        const deco = document.createElement("button");
        const slot = i % perSide;
        deco.type = "button";
        deco.className = "deco";
        deco.tabIndex = -1;              // purely for fun, keep it out of keyboard order
        deco.textContent = emoji;
        deco.style.setProperty("--size", random(2.2, 3.6) + "rem");
        deco.style.setProperty("--dur", random(10, 18) + "s");
        deco.style.setProperty("--delay", -random(0, 18) + "s");
        deco.style.setProperty("--dx", random(20, 50) * (Math.random() < 0.5 ? -1 : 1) + "px");
        deco.style.setProperty("--dy", random(30, 70) * (Math.random() < 0.5 ? -1 : 1) + "px");
        deco.style.setProperty("--rot", random(6, 16) + "deg");
        deco.style.setProperty("--depth", random(10, 45) + "px");
        placeDeco(deco, slot, perSide);

        deco.addEventListener("click", () => popDeco(deco, slot, perSide));
        (i < perSide ? left : right).appendChild(deco);
    });
}

// Build them if the window gets wide enough later
let sidesWereShown = sidesFit();
window.addEventListener("resize", () => {
    const fits = sidesFit();
    if (fits !== sidesWereShown) {
        sidesWereShown = fits;
        buildSides(sideList);
    }
});

function popDeco(deco, slot, perSide) {
    if (deco.classList.contains("popped")) return;
    const rect = deco.getBoundingClientRect();

    if (!reducedMotion) {
        for (let i = 0; i < 8; i++) {
            const bit = document.createElement("span");
            const angle = (Math.PI * 2 * i) / 8;
            bit.className = "burst";
            bit.textContent = deco.textContent;
            bit.style.left = rect.left + rect.width / 2 - 8 + "px";
            bit.style.top = rect.top + rect.height / 2 - 8 + "px";
            bit.style.setProperty("--bx", Math.cos(angle) * 70 + "px");
            bit.style.setProperty("--by", Math.sin(angle) * 70 + "px");
            body.appendChild(bit);
            bit.addEventListener("animationend", () => bit.remove());
        }
    }

    playSound("pop", 0.45, true);
    deco.classList.add("popped");
    setTimeout(() => {
        placeDeco(deco, slot, perSide);
        deco.classList.remove("popped");
    }, 900);

    pops++;
    if (pops === 10) foundSecret("pops", "💥 Decoration destroyer!");
}


/* =====================================================
   MOUSE GLOW, CURSOR TRAIL, PARALLAX, CARD FLOAT
   ===================================================== */
const glow = $(".cursor-glow");
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let glowX = mouseX;
let glowY = mouseY;
let parallaxX = 0;
let parallaxY = 0;
let lastTrail = 0;

if (hasMouse && !reducedMotion) {
    window.addEventListener("pointermove", (event) => {
        mouseX = event.clientX;
        mouseY = event.clientY;
        body.classList.add("has-mouse");

        // Sparkle trail (skipped on slower computers)
        const now = performance.now();
        if (!lowPower && settings.cursor === "all" && settings.motion !== "minimal" && now - lastTrail > 35) {
            lastTrail = now;
            const dot = document.createElement("span");
            dot.className = "trail";
            dot.style.left = mouseX + "px";
            dot.style.top = mouseY + "px";
            body.appendChild(dot);
            dot.addEventListener("animationend", () => dot.remove());
        }
    }, { passive: true });

    document.documentElement.addEventListener("mouseleave", () => body.classList.remove("has-mouse"));

    // Smoothly move the glow and the background layers towards the mouse
    function animate() {
        glowX += (mouseX - glowX) * 0.12;
        glowY += (mouseY - glowY) * 0.12;
        glow.style.transform = "translate(" + glowX + "px, " + glowY + "px)";

        const targetX = (mouseX / window.innerWidth - 0.5) * 2;
        const targetY = (mouseY / window.innerHeight - 0.5) * 2;
        parallaxX += (targetX - parallaxX) * 0.06;
        parallaxY += (targetY - parallaxY) * 0.06;
        body.style.setProperty("--px", parallaxX.toFixed(3));
        body.style.setProperty("--py", parallaxY.toFixed(3));

        requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
}

// Background moves a little as you scroll, and the card stops floating while scrolling
let scrollTimer;
let scrollQueued = false;
window.addEventListener("scroll", () => {
    body.classList.add("scrolling");
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => body.classList.remove("scrolling"), 400);

    if (!scrollQueued && !reducedMotion) {
        scrollQueued = true;
        requestAnimationFrame(() => {
            body.style.setProperty("--sy", window.scrollY);
            scrollQueued = false;
        });
    }
}, { passive: true });


/* =====================================================
   MUSIC PLAYER
   ===================================================== */
const player = $(".music-player");
const audio = $(".mp-audio");
const playBtn = $(".mp-play");
const muteBtn = $(".mp-mute");
const volumeSlider = $(".mp-volume");
const seekSlider = $(".mp-seek");
const playlistEl = $(".mp-playlist");
const listBtn = $(".mp-list-btn");
const messageEl = $(".mp-message");

let playlist = [];
let track = 0;
let failedInARow = 0;
let seeking = false;

function formatTime(seconds) {
    if (!isFinite(seconds)) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return m + ":" + String(s).padStart(2, "0");
}

function setFill(slider, percent) {
    slider.style.setProperty("--fill", percent + "%");
}

function showMessage(text) {
    messageEl.textContent = text;
}

function renderPlaylist() {
    playlistEl.innerHTML = "";
    playlist.forEach((song, i) => {
        const item = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.innerHTML = '<span class="num">' + (i + 1) + "</span>";
        button.appendChild(document.createTextNode(song.title));
        button.addEventListener("click", () => {
            loadTrack(i);
            safePlay();
        });
        item.appendChild(button);
        playlistEl.appendChild(item);
    });
}

function loadTrack(i) {
    track = (i + playlist.length) % playlist.length;
    const song = playlist[track];
    audio.src = song.file;
    $(".mp-title").textContent = song.title;
    $(".mp-artist").textContent = song.artist || "";
    $(".mp-current").textContent = "0:00";
    $(".mp-duration").textContent = "0:00";
    seekSlider.value = 0;
    setFill(seekSlider, 0);
    showMessage("");

    playlistEl.querySelectorAll("li").forEach((li, n) => {
        li.classList.toggle("current", n === track);
        li.querySelector("button").setAttribute("aria-current", n === track ? "true" : "false");
    });
}

function setPlaylist(list) {
    if (list === playlist) return;
    const wasPlaying = !audio.paused;
    playlist = list;
    failedInARow = 0;
    renderPlaylist();
    loadTrack(0);
    if (wasPlaying) safePlay();
}

// audio.play() can fail (blocked autoplay, missing file), so catch it
function safePlay() {
    const attempt = audio.play();
    if (attempt && attempt.catch) {
        attempt.catch((error) => {
            // Missing/broken files are handled by the "error" event below
            if (error.name === "NotAllowedError") {
                showMessage("Press ▶ to start the music.");
            }
            updateButtons();
        });
    }
}

let skipping = false;
function handleError() {
    if (skipping) return;
    failedInARow++;
    if (failedInARow >= playlist.length) {
        showMessage("😕 The music can't be loaded right now. Try again later!");
        audio.pause();
        updateButtons();
        return;
    }
    showMessage('Couldn\'t load "' + playlist[track].title + '". Skipping to the next song…');
    skipping = true;
    setTimeout(() => {
        skipping = false;
        loadTrack(track + 1);
        safePlay();
    }, 1800);
}

function updateButtons() {
    const playing = !audio.paused;
    playBtn.textContent = playing ? "❚❚" : "▶";
    playBtn.setAttribute("aria-label", playing ? "Pause music" : "Play music");
    player.classList.toggle("playing", playing);

    const silent = audio.muted || audio.volume === 0;
    muteBtn.textContent = silent ? "🔇" : audio.volume < 0.5 ? "🔉" : "🔊";
    muteBtn.setAttribute("aria-label", silent ? "Unmute" : "Mute");
}

function setVolume(value) {
    volumeSlider.value = value;
    audio.volume = value / 100;
    audio.muted = value === 0;
    setFill(volumeSlider, value);
    store.set("ace-volume", value);
    updateButtons();
}

playBtn.addEventListener("click", () => {
    if (audio.paused) {
        failedInARow = 0;
        safePlay();
    } else {
        audio.pause();
    }
});

$(".mp-next").addEventListener("click", () => {
    const wasPlaying = !audio.paused;
    loadTrack(track + 1);
    if (wasPlaying) safePlay();
});

// Previous: restarts the song if you're more than 3 seconds in, otherwise goes back one
$(".mp-prev").addEventListener("click", () => {
    const wasPlaying = !audio.paused;
    if (audio.currentTime > 3) {
        audio.currentTime = 0;
    } else {
        loadTrack(track - 1);
        if (wasPlaying) safePlay();
    }
});

muteBtn.addEventListener("click", () => {
    if (audio.muted || audio.volume === 0) {
        setVolume(Number(volumeSlider.value) || 40);
    } else {
        audio.muted = true;
        updateButtons();
    }
});

volumeSlider.addEventListener("input", () => setVolume(Number(volumeSlider.value)));

// Song position bar
seekSlider.addEventListener("input", () => {
    seeking = true;
    setFill(seekSlider, seekSlider.value);
    if (isFinite(audio.duration)) {
        $(".mp-current").textContent = formatTime((seekSlider.value / 100) * audio.duration);
    }
});

seekSlider.addEventListener("change", () => {
    if (isFinite(audio.duration)) {
        audio.currentTime = (seekSlider.value / 100) * audio.duration;
    }
    seeking = false;
});

audio.addEventListener("timeupdate", () => {
    if (seeking || !isFinite(audio.duration)) return;
    const percent = (audio.currentTime / audio.duration) * 100;
    seekSlider.value = percent;
    setFill(seekSlider, percent);
    $(".mp-current").textContent = formatTime(audio.currentTime);
});

audio.addEventListener("loadedmetadata", () => {
    $(".mp-duration").textContent = formatTime(audio.duration);
});

audio.addEventListener("playing", () => {
    failedInARow = 0;
    showMessage("");
});

audio.addEventListener("error", () => {
    if (audio.getAttribute("src")) handleError();
});

audio.addEventListener("ended", () => {
    loadTrack(track + 1);
    safePlay();
});

audio.addEventListener("play", updateButtons);
audio.addEventListener("pause", updateButtons);

// Playlist dropdown
listBtn.addEventListener("click", () => {
    const open = playlistEl.hidden;
    playlistEl.hidden = !open;
    listBtn.setAttribute("aria-expanded", String(open));
    listBtn.setAttribute("aria-label", open ? "Hide playlist" : "Show playlist");
});

// Minimise / expand (remembered for next time; starts small on phones)
function setMini(mini) {
    player.classList.toggle("mini", mini);
    store.set("ace-player-mini", mini ? "1" : "0");
}

setMini(store.get("ace-player-mini", window.innerWidth < 600 ? "1" : "0") === "1");

$(".mp-min").addEventListener("click", () => {
    setMini(true);
    $(".mp-bubble").focus();
});

$(".mp-bubble").addEventListener("click", () => {
    setMini(false);
    playBtn.focus();
});

setVolume(Number(store.get("ace-volume", "40")));


/* =====================================================
   SCREENSHOT VIEWER
   Click a project screenshot to see it big.
   Arrow keys or the ‹ › buttons flip between that project's screenshots.
   ===================================================== */
const lightbox = $(".lightbox");
const lbImg = $(".lb-img");
const lbCaption = $(".lb-caption");
let gallery = [];
let galleryIndex = 0;

function showShot(i) {
    galleryIndex = (i + gallery.length) % gallery.length;
    const shot = gallery[galleryIndex];
    lbImg.src = shot.dataset.full;
    lbImg.alt = shot.querySelector("img").alt;
    const count = gallery.length > 1 ? "  (" + (galleryIndex + 1) + "/" + gallery.length + ")" : "";
    lbCaption.textContent = (shot.dataset.caption || "") + count;
}

$$(".shots").forEach((group) => {
    const shots = [...group.querySelectorAll(".shot")];
    shots.forEach((shot, i) => {
        shot.addEventListener("click", () => {
            gallery = shots;
            const several = shots.length > 1;
            $(".lb-prev").hidden = !several;
            $(".lb-next").hidden = !several;
            showShot(i);
            if (typeof lightbox.showModal === "function") {
                lightbox.showModal();
            } else {
                window.open(shot.dataset.full, "_blank");   // very old browsers
            }
        });
    });
});

$(".lb-close").addEventListener("click", () => lightbox.close());
$(".lb-prev").addEventListener("click", () => showShot(galleryIndex - 1));
$(".lb-next").addEventListener("click", () => showShot(galleryIndex + 1));

// Clicking the dark area around the picture closes it
lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
});

lightbox.addEventListener("keydown", (event) => {
    if (gallery.length < 2) return;
    if (event.key === "ArrowLeft") showShot(galleryIndex - 1);
    if (event.key === "ArrowRight") showShot(galleryIndex + 1);
});


/* =====================================================
   PROGRESS BARS
   Fill up (and count up) when they scroll into view.
   ===================================================== */
function fillProgress(box) {
    const target = Math.max(0, Math.min(100, Number(box.dataset.progress) || 0));
    const fill = box.querySelector(".progress-fill");
    const number = box.querySelector(".progress-number");
    fill.style.width = target + "%";

    if (reducedMotion) {
        number.textContent = target + "%";
        return;
    }
    const start = performance.now();
    const duration = 1600;
    function tick(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        number.textContent = Math.round(target * eased) + "%";
        if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}

const progressBoxes = $$(".progress");
if ("IntersectionObserver" in window) {
    const watcher = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                fillProgress(entry.target);
                watcher.unobserve(entry.target);
            }
        });
    }, { threshold: 0.4 });
    progressBoxes.forEach((box) => watcher.observe(box));
} else {
    progressBoxes.forEach(fillProgress);
}


/* =====================================================
   LIVE STATUS (from Discord, through Lanyard)
   Checks every 30 seconds. If it can't load, the text in index.html stays.
   ===================================================== */
const statusBox = $(".status");

function setStatus(state, text, detail) {
    const changed = statusBox.dataset.state !== state || $(".status-text").textContent !== text;
    if (changed && !reducedMotion) {
        statusBox.classList.remove("status-changed");
        void statusBox.offsetWidth;          // restarts the animation
        statusBox.classList.add("status-changed");
    }
    statusBox.dataset.state = state;
    $(".status-text").textContent = text;
    const detailEl = $(".status-detail");
    detailEl.textContent = detail || "";
    detailEl.hidden = !detail;
}

function readPresence(data) {
    if (data.discord_status === "offline") {
        setStatus("offline", statusTexts.offline);
        return;
    }

    // Activity type 0 = "Playing" (games and apps Discord detects)
    const playing = (data.activities || []).filter((a) => a.type === 0);

    for (const rule of statusRules) {
        const app = playing.find((a) => a.name.toLowerCase().includes(rule.match.toLowerCase()));
        if (app) {
            setStatus(rule.state, rule.text, app.details || "");
            return;
        }
    }

    if (playing.length > 0) {
        setStatus("gaming", statusTexts.gaming, "🎮 Playing " + playing[0].name);
        return;
    }

    if (data.listening_to_spotify && data.spotify) {
        setStatus("music", statusTexts.music, "🎵 " + data.spotify.song + " by " + data.spotify.artist.split(";")[0]);
        return;
    }

    if (data.discord_status === "dnd") setStatus("busy", statusTexts.busy);
    else if (data.discord_status === "idle") setStatus("away", statusTexts.away);
    else setStatus("online", statusTexts.online);
}

// Backup: ask Lanyard once (used if the live connection can't be made)
async function checkStatus() {
    try {
        const response = await fetch("https://api.lanyard.rest/v1/users/" + discordId, { cache: "no-store" });
        const result = await response.json();
        if (result.success) {
            readPresence(result.data);
        } else {
            console.warn("[Live status] Lanyard said no:", result.error && result.error.message);
        }
    } catch (e) {
        console.warn("[Live status] Couldn't reach Lanyard:", e.message);
    }
}

// Live connection: Lanyard pushes every change to the site the moment it happens
let socket = null;
let heartbeat = null;
let backupTimer = null;
let retryDelay = 2000;

function connectLive() {
    if (!("WebSocket" in window)) {
        startBackup();
        return;
    }

    socket = new WebSocket("wss://api.lanyard.rest/socket");

    socket.addEventListener("message", (event) => {
        let message;
        try {
            message = JSON.parse(event.data);
        } catch (e) {
            return;
        }

        // op 1 = "Hello": start sending heartbeats and say which user we want
        if (message.op === 1) {
            clearInterval(heartbeat);
            heartbeat = setInterval(() => {
                if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ op: 3 }));
            }, message.d.heartbeat_interval);
            socket.send(JSON.stringify({ op: 2, d: { subscribe_to_id: discordId } }));
        }

        // op 0 = an event: the first status, then every change after that
        if (message.op === 0 && (message.t === "INIT_STATE" || message.t === "PRESENCE_UPDATE")) {
            readPresence(message.d);
            stopBackup();
            retryDelay = 2000;
            if (message.t === "INIT_STATE") console.log("[Live status] Connected live ⚡");
        }
    });

    socket.addEventListener("close", () => {
        clearInterval(heartbeat);
        // Lost connection: use the backup check, and try to reconnect (waiting a bit longer each time)
        startBackup();
        setTimeout(connectLive, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 60000);
    });

    socket.addEventListener("error", () => socket.close());
}

function startBackup() {
    if (backupTimer) return;
    checkStatus();
    backupTimer = setInterval(checkStatus, 30000);
}

function stopBackup() {
    clearInterval(backupTimer);
    backupTimer = null;
}

if (discordId) {
    console.log("[Live status] Turned on for Discord ID " + discordId);
    checkStatus();       // show something straight away
    connectLive();       // then switch to live updates
} else {
    console.log("[Live status] Off (no Discord ID in script.js)");
}


/* =====================================================
   QUICK NAVIGATION
   Highlights the section you're looking at and slides the pill to it.
   ===================================================== */
// Only links to sections on this page (not the Arcade link)
const navLinks = [...$$(".quick-nav a[data-section]")];
const progressBar = $(".scroll-progress");
const navPill = $(".nav-pill");
const toTop = $(".to-top");

function movePill(link) {
    if (!link) {
        navPill.style.opacity = "0";
        navLinks.forEach((l) => {
            l.classList.remove("active");
            l.removeAttribute("aria-current");
        });
        return;
    }
    navLinks.forEach((l) => {
        l.classList.toggle("active", l === link);
        if (l === link) l.setAttribute("aria-current", "true");
        else l.removeAttribute("aria-current");
    });
    navPill.style.left = link.offsetLeft + "px";
    navPill.style.width = link.offsetWidth + "px";
    navPill.style.opacity = "1";
}

let currentSection = null;

function updateNav() {
    // The section whose top has passed the upper third of the screen is the current one
    const line = window.innerHeight * 0.35;
    let found = null;
    navLinks.forEach((link) => {
        const section = document.getElementById(link.dataset.section);
        if (section && section.getBoundingClientRect().top <= line) found = link;
    });
    // At the very bottom of the page, highlight the last section
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        found = navLinks[navLinks.length - 1];
    }
    if (found !== currentSection) {
        currentSection = found;
        movePill(found);
    }

    // Progress bar at the top
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.transform = "scaleX(" + (scrollable > 0 ? window.scrollY / scrollable : 0) + ")";

    const scrolled = window.scrollY > 300;
    toTop.hidden = !scrolled;
    body.classList.toggle("scrolled", window.scrollY > 20);
}

let navQueued = false;
window.addEventListener("scroll", () => {
    if (navQueued) return;
    navQueued = true;
    requestAnimationFrame(() => {
        updateNav();
        navQueued = false;
    });
}, { passive: true });

window.addEventListener("resize", () => movePill(currentSection));
updateNav();

// Back to top: scroll all the way up, then move keyboard focus to the page
toTop.addEventListener("click", (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    $("#main").setAttribute("tabindex", "-1");
    $("#main").focus({ preventScroll: true });
});


/* =====================================================
   WHAT'S NEW: only show the newest 4 until "Show older updates" is clicked
   ===================================================== */
const updateItems = [...$$(".update-list li")];
const showOlder = $(".show-older");
const SHOW_FIRST = 4;

if (updateItems.length > SHOW_FIRST) {
    updateItems.slice(SHOW_FIRST).forEach((li) => (li.hidden = true));
    showOlder.hidden = false;
    showOlder.addEventListener("click", () => {
        const opening = showOlder.getAttribute("aria-expanded") === "false";
        updateItems.slice(SHOW_FIRST).forEach((li) => (li.hidden = !opening));
        showOlder.setAttribute("aria-expanded", String(opening));
        showOlder.textContent = opening ? "Show fewer" : "Show older updates";
    });
}


/* =====================================================
   TYPING TAGLINE
   Types and deletes each word in data-words, one after another.
   ===================================================== */
const typer = $(".typer");
const typerWords = typer.dataset.words.split("|");
typer.setAttribute("aria-label", typerWords.join(", "));

if (!reducedMotion && typerWords.length > 1) {
    let wordIndex = 0;
    let letters = typerWords[0].length;
    let deleting = true;

    function typeStep() {
        const word = typerWords[wordIndex];
        typer.textContent = word.slice(0, letters);

        if (deleting) {
            letters--;
            if (letters < 0) {
                deleting = false;
                wordIndex = (wordIndex + 1) % typerWords.length;
                letters = 0;
                setTimeout(typeStep, 300);
                return;
            }
            setTimeout(typeStep, 45);
        } else {
            letters++;
            if (letters > typerWords[wordIndex].length) {
                deleting = true;
                letters = typerWords[wordIndex].length;
                setTimeout(typeStep, 1800);   // pause on the full word
                return;
            }
            setTimeout(typeStep, 85);
        }
    }

    setTimeout(typeStep, 2500);
}


/* =====================================================
   WHAT'S NEW EXTRAS: category labels, "Last updated", project links
   ===================================================== */
const updateLabels = {
    launch: "Launch",
    feature: "New feature",
    game: "Game dev",
    mod: "Modding",
    music: "Music",
    video: "Video"
};

updateItems.forEach((li) => {
    const tag = li.querySelector(".update-tag");
    if (tag) tag.textContent = updateLabels[li.dataset.type] || "";
});

// "Last updated today / yesterday / 3 days ago", from the newest update's date
const newestTime = $(".update-list time");
if (newestTime) {
    const [y, m, d] = newestTime.getAttribute("datetime").split("-").map(Number);
    const then = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.round((today - then) / 86400000);
    let text = "Last updated ";
    if (days <= 0) text += "today";
    else if (days === 1) text += "yesterday";
    else if (days < 30) text += days + " days ago";
    else text += then.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
    $(".last-updated").textContent = "🕒 " + text;
}

// Links to a project make it glow for a moment when you land on it
$$('a[href^="#project-"]').forEach((link) => {
    link.addEventListener("click", () => {
        const target = document.querySelector(link.getAttribute("href"));
        if (!target) return;
        // Make sure the filter isn't hiding it
        if (target.classList.contains("filtered-out")) setFilter("all");
        target.classList.remove("highlight");
        void target.offsetWidth;
        target.classList.add("highlight");
    });
});


/* =====================================================
   PROJECT FILTERS
   ===================================================== */
const filterButtons = [...$$(".filter")];
const projectCards = [...$$(".project")];

// Show how many projects are in each category
filterButtons.forEach((button) => {
    const kind = button.dataset.filter;
    const count = kind === "all" ? projectCards.length : projectCards.filter((p) => p.dataset.category === kind).length;
    const number = document.createElement("span");
    number.className = "count";
    number.textContent = " " + count;
    button.appendChild(number);
    if (count === 0) button.hidden = true;
});

function setFilter(kind) {
    filterButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === kind)));
    projectCards.forEach((card) => {
        const show = kind === "all" || card.dataset.category === kind;
        const wasHidden = card.classList.contains("filtered-out");
        card.classList.toggle("filtered-out", !show);
        if (show && wasHidden && !reducedMotion) {
            card.classList.remove("filter-in");
            void card.offsetWidth;
            card.classList.add("filter-in");
        }
    });
}

filterButtons.forEach((button) => button.addEventListener("click", () => setFilter(button.dataset.filter)));


/* =====================================================
   KEYBOARD SHORTCUTS (press ? to see them)
   ===================================================== */
const shortcutsBox = $(".shortcuts");

function openShortcuts() {
    if (typeof shortcutsBox.showModal === "function" && !shortcutsBox.open) shortcutsBox.showModal();
}

$(".close-shortcuts").addEventListener("click", () => shortcutsBox.close());
shortcutsBox.addEventListener("click", (event) => {
    if (event.target === shortcutsBox) shortcutsBox.close();
});
$(".show-shortcuts").addEventListener("click", () => {
    setPanel(false);
    openShortcuts();
});

document.addEventListener("keydown", (event) => {
    // Don't steal keys while someone is typing, using a slider, or holding Ctrl/Cmd/Alt
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.matches("input, textarea, select, [contenteditable]")) return;
    if (lightbox.open) return;   // the screenshot viewer has its own arrow keys

    switch (event.key.toLowerCase()) {
        case "k":
            playBtn.click();
            break;
        case "n":
            $(".mp-next").click();
            break;
        case "p":
            $(".mp-prev").click();
            break;
        case "m":
            muteBtn.click();
            break;
        case "s":
            setPanel(themePanel.hidden);
            if (!themePanel.hidden) themePanel.querySelector(".chip").focus();
            break;
        case "g":
            window.location.href = "arcade.html";
            break;
        case "?":
            openShortcuts();
            break;
        default:
            return;
    }
});


/* =====================================================
   PAGE SETTINGS (animations, cursor, decorations, layout)
   ===================================================== */
const settings = {};

function loadSettings() {
    settings.motion = store.get("ace-motion", "full");
    settings.cursor = store.get("ace-cursor", "all");
    settings.decos = store.get("ace-decos", "on");
    settings.layout = store.get("ace-layout", "normal");
}

function applySettings() {
    loadSettings();
    reducedMotion = deviceReducedMotion || settings.motion === "minimal";
    body.classList.toggle("motion-reduced", settings.motion === "reduced");
    body.classList.toggle("motion-minimal", settings.motion === "minimal");
    body.classList.toggle("cursor-off", settings.cursor === "off" || settings.motion === "minimal");
    body.classList.toggle("no-decos", settings.decos === "off");
    body.classList.toggle("compact", settings.layout === "compact");
    // GIR stops dancing when animations are off
    if (reducedMotion) gir.pause();
    else gir.play().catch(() => {});
}

applySettings();


/* =====================================================
   THEMES + THEME PICKER
   ===================================================== */

// Picks the holiday from today's date (months count from 0: January = 0)
function themeForToday() {
    const today = new Date();
    const month = today.getMonth();
    const day = today.getDate();

    if (month === 2 && day <= 17) return "stpatricks";   // March 1–17
    if (month === 9) return "halloween";                 // October
    if (month === 10) return "thanksgiving";             // November
    if (month === 11) return "christmas";                // December
    return null;
}

// Order of priority: ?theme= in the address, then the 🎨 menu, then the date
function chooseTheme() {
    const fromAddress = new URLSearchParams(window.location.search).get("theme");
    if (fromAddress !== null) return themes[fromAddress] ? fromAddress : null;

    const holiday = store.get("ace-holiday", "auto");
    if (holiday === "off") return null;
    if (holiday === "auto") return themeForToday();
    return themes[holiday] ? holiday : null;
}

function applyTheme() {
    const name = chooseTheme();
    const theme = themes[name];
    const palette = store.get("ace-palette", "pastel");

    // Clear the old theme
    [...body.classList].forEach((c) => {
        if (c === "themed" || c.startsWith("theme-") || c.startsWith("palette-")) body.classList.remove(c);
    });
    $$(".particle").forEach((p) => p.remove());
    $(".lights").innerHTML = "";

    if (theme) {
        body.classList.add("themed", "theme-" + name);
        $(".theme-banner").textContent = theme.banner;
        $("#favicon").href = "imgs/icon-" + name + ".png";

        for (let i = 0; i < 14; i++) {
            const bulb = document.createElement("span");
            bulb.className = "bulb";
            $(".lights").appendChild(bulb);
        }

        if (!reducedMotion && settings.decos !== "off") (window.requestIdleCallback || ((fn) => setTimeout(fn, 200)))(() => {
            if (!body.classList.contains("theme-" + name)) return;   // theme changed in the meantime
            const fewer = lowPower || settings.motion === "reduced";
            const count = fewer ? Math.round(theme.count / 2) : theme.count;
            for (let i = 0; i < count; i++) {
                const piece = document.createElement("span");
                const opacity = random(0.4, 1);
                const duration = random(7, 17);
                piece.className = "particle " + theme.move;
                piece.setAttribute("aria-hidden", "true");
                piece.textContent = pick(theme.pieces);
                piece.style.left = random(0, 100) + "vw";
                piece.style.fontSize = random(10, 26) + "px";
                piece.style.opacity = opacity;
                piece.style.setProperty("--o", opacity);
                piece.style.animationDuration = duration + "s";
                piece.style.animationDelay = -random(0, duration) + "s";
                body.appendChild(piece);
            }
        });
    } else {
        if (palette !== "pastel") body.classList.add("palette-" + palette);
        $(".theme-banner").textContent = "";
        $("#favicon").href = "imgs/icon.jpg";
    }

    // Decorations aren't urgent: build them once the page has finished its first paint
    const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
    later(() => buildSides(theme ? theme.sides : normalSides));
    setPlaylist(theme ? theme.music : normalMusic);
    updateChips();
}

// Theme picker menu
const themeToggle = $(".theme-toggle");
const themePanel = $(".theme-panel");

// Every option in the 🎨 menu and what it starts as
const settingDefaults = {
    holiday: "auto",
    palette: "pastel",
    sfx: "on",
    motion: "full",
    cursor: "all",
    decos: "on",
    layout: "normal"
};

function updateChips() {
    Object.keys(settingDefaults).forEach((group) => {
        const value = store.get("ace-" + group, settingDefaults[group]);
        $$('[data-group="' + group + '"] .chip').forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.value === value)));
    });
}

function setPanel(open) {
    themePanel.hidden = !open;
    themeToggle.setAttribute("aria-expanded", String(open));
}

themeToggle.addEventListener("click", () => setPanel(themePanel.hidden));

document.addEventListener("click", (event) => {
    if (!themePanel.hidden && !event.target.closest(".theme-picker")) setPanel(false);
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !themePanel.hidden) {
        setPanel(false);
        themeToggle.focus();
    }
});

$$(".chip-group").forEach((group) => {
    group.addEventListener("click", (event) => {
        const chip = event.target.closest(".chip");
        if (!chip) return;

        // Sound effects on/off doesn't change the theme
        if (group.dataset.group === "sfx") {
            store.set("ace-sfx", chip.dataset.value);
            updateChips();
            playSound("pop", 0.45);   // a little preview when turning them on
            return;
        }

        // Page settings: change the page, then rebuild decorations to match
        if (["motion", "cursor", "decos", "layout"].includes(group.dataset.group)) {
            store.set("ace-" + group.dataset.group, chip.dataset.value);
            applySettings();
            updateChips();
            if (group.dataset.group === "motion" || group.dataset.group === "decos") applyTheme();
            return;
        }

        // A ?theme= in the address would override the menu, so remove it
        if (window.location.search.includes("theme=")) {
            history.replaceState(null, "", window.location.pathname);
        }

        if (group.dataset.group === "holiday") {
            store.set("ace-holiday", chip.dataset.value);
        } else {
            store.set("ace-palette", chip.dataset.value);
            // Picking a colour while a holiday is showing turns the holiday off
            if (themes[chooseTheme()]) store.set("ace-holiday", "off");
        }
        applyTheme();
    });
});

applyTheme();

// Reset every setting in the 🎨 menu back to how it started
$(".reset-settings").addEventListener("click", () => {
    Object.keys(settingDefaults).forEach((group) => store.set("ace-" + group, settingDefaults[group]));
    applySettings();
    applyTheme();
    toast("↺ Settings reset");
});
