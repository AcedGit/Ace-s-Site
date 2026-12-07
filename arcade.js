/* =====================================================
   ACE'S ARCADE
   Three games: Snake, Brick Breaker and 2048.
   High scores are saved in the visitor's browser.
   ===================================================== */

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const body = document.body;

const store = {
    get(key, fallback) {
        try {
            const v = localStorage.getItem(key);
            return v === null ? fallback : v;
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

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    store.get("ace-motion", "full") === "minimal";

/* ---------- Use the same theme as the main site ---------- */
(function applySiteTheme() {
    const params = new URLSearchParams(location.search).get("theme");
    const today = new Date();
    const month = today.getMonth();
    const day = today.getDate();
    let holiday = null;
    if (month === 2 && day <= 17) holiday = "stpatricks";
    else if (month === 9) holiday = "halloween";
    else if (month === 10) holiday = "thanksgiving";
    else if (month === 11) holiday = "christmas";

    const choice = store.get("ace-holiday", "auto");
    const names = ["halloween", "thanksgiving", "christmas", "stpatricks"];
    let theme = holiday;
    if (params !== null) theme = names.includes(params) ? params : null;
    else if (choice === "off") theme = null;
    else if (names.includes(choice)) theme = choice;

    if (theme) {
        body.classList.add("themed", "theme-" + theme);
        $("#favicon").href = "imgs/icon-" + theme + ".png";
        const lights = $(".lights");
        for (let i = 0; i < 14; i++) {
            const bulb = document.createElement("span");
            bulb.className = "bulb";
            lights.appendChild(bulb);
        }
    } else {
        const palette = store.get("ace-palette", "pastel");
        if (palette !== "pastel") body.classList.add("palette-" + palette);
    }
    if (store.get("ace-motion", "full") === "minimal") body.classList.add("motion-minimal");
    if (store.get("ace-motion", "full") === "reduced") body.classList.add("motion-reduced");
})();

/* ---------- Helpers ---------- */
const toastEl = $(".toast");
let toastTimer;
function toast(message, time = 2600) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), time);
}

// Little pop sound (uses the site's sound effect, if sounds are on)
const popSound = new Audio("sfx/decoPop.mp3");
popSound.preload = "none";
function pop(volume = 0.25) {
    if (store.get("ace-sfx", "on") !== "on") return;
    const s = popSound.cloneNode();
    s.volume = volume;
    s.preservesPitch = false;
    s.playbackRate = 0.9 + Math.random() * 0.4;
    s.play().catch(() => {});
}

// Colours from the current theme
function themeColour(name, fallback) {
    const value = getComputedStyle(body).getPropertyValue(name).trim();
    return value || fallback;
}

function getBest(game) {
    return Number(store.get("ace-best-" + game, "0")) || 0;
}

function showBests() {
    $$("[data-best]").forEach((el) => (el.textContent = getBest(el.dataset.best)));
}
showBests();

/* ---------- Shared game area ---------- */
const area = $(".game-area");
const stage = $(".stage");
const canvas = $(".board");
const ctx = canvas.getContext("2d");
const grid2048 = $(".grid-2048");
const overlay = $(".overlay");
const overlayTitle = $(".overlay-title");
const overlayText = $(".overlay-text");
const overlayBtn = $(".overlay-btn");
const scoreEl = $(".score");
const bestEl = $(".best");
const pauseBtn = $(".pause-btn");
const restartBtn = $(".restart-btn");

let current = null;   // the game being played

function setScore(score) {
    scoreEl.textContent = score;
}

function finishGame(game, score, message) {
    const best = getBest(game.id);
    let text = message + " Score: " + score;
    if (score > best) {
        store.set("ace-best-" + game.id, score);
        bestEl.textContent = score;
        showBests();
        text = "🏆 New high score: " + score + "!";
        toast("🏆 New high score in " + game.name + "!");
    }
    showOverlay("Game over", text, "↺ Play again");
}

function showOverlay(title, text, buttonText) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    overlayBtn.textContent = buttonText;
    overlay.hidden = false;
    overlayBtn.focus({ preventScroll: true });
}

function hideOverlay() {
    overlay.hidden = true;
}

// Sizes the canvas sharply for the screen
function sizeCanvas(width, height) {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
}

/* =====================================================
   SNAKE
   ===================================================== */
const snake = {
    id: "snake",
    name: "Snake",
    howTo: "Arrow keys or WASD to steer. On a phone, swipe on the board or use the buttons. Space pauses.",
    usesDpad: true,
    size: 18,          // squares across
    px: 420,           // board size in pixels
    timer: null,
    running: false,

    setup() {
        stage.classList.remove("wide");
        canvas.hidden = false;
        grid2048.hidden = true;
        sizeCanvas(this.px, this.px);
        this.reset();
        this.draw();
        showOverlay("🐍 Snake", "Eat the apples, grow longer, and don't crash!", "▶ Start");
    },

    reset() {
        const mid = Math.floor(this.size / 2);
        this.body = [{ x: mid, y: mid }, { x: mid - 1, y: mid }, { x: mid - 2, y: mid }];
        this.dir = { x: 1, y: 0 };
        this.nextDir = { x: 1, y: 0 };
        this.score = 0;
        this.speed = 140;
        this.placeFood();
        setScore(0);
    },

    placeFood() {
        do {
            this.food = { x: Math.floor(Math.random() * this.size), y: Math.floor(Math.random() * this.size) };
        } while (this.body.some((p) => p.x === this.food.x && p.y === this.food.y));
    },

    start() {
        hideOverlay();
        this.running = true;
        this.tick();
    },

    stop() {
        this.running = false;
        clearTimeout(this.timer);
    },

    tick() {
        if (!this.running) return;
        this.step();
        this.draw();
        if (this.running) this.timer = setTimeout(() => this.tick(), this.speed);
    },

    step() {
        this.dir = this.nextDir;
        const head = { x: this.body[0].x + this.dir.x, y: this.body[0].y + this.dir.y };
        const hitWall = head.x < 0 || head.y < 0 || head.x >= this.size || head.y >= this.size;
        const hitSelf = this.body.some((p) => p.x === head.x && p.y === head.y);
        if (hitWall || hitSelf) {
            this.stop();
            finishGame(this, this.score, hitWall ? "You hit the wall!" : "You bit yourself!");
            return;
        }
        this.body.unshift(head);
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score++;
            setScore(this.score);
            this.speed = Math.max(65, this.speed - 3);   // a bit faster each apple
            pop();
            this.placeFood();
        } else {
            this.body.pop();
        }
    },

    turn(dir) {
        const map = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
        const d = map[dir];
        if (!d) return;
        // Can't turn straight back into yourself
        if (d.x === -this.dir.x && d.y === -this.dir.y) return;
        this.nextDir = d;
    },

    draw() {
        const cell = this.px / this.size;
        ctx.clearRect(0, 0, this.px, this.px);

        // Checkerboard
        for (let y = 0; y < this.size; y++) {
            for (let x = 0; x < this.size; x++) {
                if ((x + y) % 2 === 0) {
                    ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
                    ctx.fillRect(x * cell, y * cell, cell, cell);
                }
            }
        }

        // Apple (drawn with shapes so it shows on every device)
        const ax = this.food.x * cell + cell / 2;
        const ay = this.food.y * cell + cell / 2 + 1;
        ctx.fillStyle = "#ff3b5c";
        ctx.shadowColor = "#ff3b5c";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(ax, ay, cell * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
        ctx.beginPath();
        ctx.arc(ax - cell * 0.12, ay - cell * 0.12, cell * 0.09, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3bd16f";
        ctx.beginPath();
        ctx.ellipse(ax + cell * 0.1, ay - cell * 0.38, cell * 0.14, cell * 0.07, -0.6, 0, Math.PI * 2);
        ctx.fill();

        // Snake: colour fades from head to tail
        const head = themeColour("--accent2", "#ff4fa7");
        const tail = themeColour("--accent", "#a64dff");
        this.body.forEach((p, i) => {
            ctx.globalAlpha = 1 - (i / this.body.length) * 0.45;
            ctx.fillStyle = i === 0 ? head : tail;
            roundRect(p.x * cell + 1.5, p.y * cell + 1.5, cell - 3, cell - 3, cell * 0.3);
            ctx.fill();
        });
        ctx.globalAlpha = 1;

        // Eyes on the head
        const h = this.body[0];
        ctx.fillStyle = "#ffffff";
        const ex = this.dir.y !== 0 ? [0.3, 0.7] : [this.dir.x > 0 ? 0.65 : 0.35, this.dir.x > 0 ? 0.65 : 0.35];
        const ey = this.dir.x !== 0 ? [0.3, 0.7] : [this.dir.y > 0 ? 0.65 : 0.35, this.dir.y > 0 ? 0.65 : 0.35];
        for (let i = 0; i < 2; i++) {
            ctx.beginPath();
            ctx.arc(h.x * cell + cell * ex[i], h.y * cell + cell * ey[i], cell * 0.11, 0, Math.PI * 2);
            ctx.fill();
        }
    },

    key(k) {
        const keys = { arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right" };
        if (keys[k]) {
            this.turn(keys[k]);
            return true;
        }
        return false;
    }
};

/* =====================================================
   BRICK BREAKER
   ===================================================== */
const bricks = {
    id: "bricks",
    name: "Brick Breaker",
    howTo: "Move the paddle with your mouse, finger, or ← → keys. Click, tap or press Space to launch the ball.",
    usesDpad: false,
    W: 480,
    H: 360,
    running: false,
    frame: null,

    setup() {
        stage.classList.add("wide");
        canvas.hidden = false;
        grid2048.hidden = true;
        sizeCanvas(this.W, this.H);
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        setScore(0);
        this.buildLevel();
        this.resetBall();
        this.draw();
        showOverlay("🧱 Brick Breaker", "Break every brick. You have 3 lives!", "▶ Start");
    },

    buildLevel() {
        const colours = ["#ff6fb5", "#ff94cd", "#d9a8ff", "#a64dff", "#8fd0ff"];
        this.bricks = [];
        const cols = 8;
        const rows = Math.min(4 + this.level, 7);
        const w = (this.W - 20 - (cols - 1) * 6) / cols;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                this.bricks.push({
                    x: 10 + c * (w + 6),
                    y: 36 + r * 22,
                    w: w,
                    h: 16,
                    colour: colours[r % colours.length],
                    points: (rows - r) * 10
                });
            }
        }
    },

    resetBall() {
        this.paddle = this.paddle || { w: 84, h: 10, x: this.W / 2 - 42 };
        this.ball = { x: this.W / 2, y: this.H - 40, r: 7, dx: 0, dy: 0, stuck: true };
        this.keys = {};
    },

    launch() {
        if (!this.ball.stuck) return;
        const speed = 4.2 + this.level * 0.5;
        const angle = (-Math.PI / 2) + (Math.random() * 0.8 - 0.4);
        this.ball.dx = Math.cos(angle) * speed;
        this.ball.dy = Math.sin(angle) * speed;
        this.ball.stuck = false;
    },

    start() {
        hideOverlay();
        this.running = true;
        this.last = performance.now();
        this.loop();
    },

    stop() {
        this.running = false;
        cancelAnimationFrame(this.frame);
    },

    loop() {
        if (!this.running) return;
        const now = performance.now();
        const dt = Math.min(2, (now - this.last) / 16.67);   // keeps speed the same on any screen
        this.last = now;
        this.update(dt);
        this.draw();
        if (this.running) this.frame = requestAnimationFrame(() => this.loop());
    },

    update(dt) {
        const p = this.paddle;
        const b = this.ball;

        if (this.keys.left) p.x -= 7 * dt;
        if (this.keys.right) p.x += 7 * dt;
        p.x = Math.max(0, Math.min(this.W - p.w, p.x));

        if (b.stuck) {
            b.x = p.x + p.w / 2;
            b.y = this.H - 24 - b.r;
            return;
        }

        b.x += b.dx * dt;
        b.y += b.dy * dt;

        // Walls
        if (b.x < b.r) { b.x = b.r; b.dx = Math.abs(b.dx); }
        if (b.x > this.W - b.r) { b.x = this.W - b.r; b.dx = -Math.abs(b.dx); }
        if (b.y < b.r) { b.y = b.r; b.dy = Math.abs(b.dy); }

        // Paddle: where it hits changes the angle
        const py = this.H - 24;
        if (b.dy > 0 && b.y + b.r >= py && b.y + b.r <= py + p.h + 8 && b.x >= p.x - b.r && b.x <= p.x + p.w + b.r) {
            const hit = (b.x - (p.x + p.w / 2)) / (p.w / 2);
            const speed = Math.hypot(b.dx, b.dy);
            const angle = hit * (Math.PI / 3);
            b.dx = Math.sin(angle) * speed;
            b.dy = -Math.cos(angle) * speed;
            b.y = py - b.r;
        }

        // Bricks
        for (let i = 0; i < this.bricks.length; i++) {
            const k = this.bricks[i];
            if (b.x + b.r > k.x && b.x - b.r < k.x + k.w && b.y + b.r > k.y && b.y - b.r < k.y + k.h) {
                const overlapX = Math.min(b.x + b.r - k.x, k.x + k.w - (b.x - b.r));
                const overlapY = Math.min(b.y + b.r - k.y, k.y + k.h - (b.y - b.r));
                if (overlapX < overlapY) b.dx = -b.dx;
                else b.dy = -b.dy;
                this.bricks.splice(i, 1);
                this.score += k.points;
                setScore(this.score);
                pop(0.2);
                break;
            }
        }

        // Level cleared
        if (this.bricks.length === 0) {
            this.level++;
            this.buildLevel();
            this.resetBall();
            toast("⭐ Level " + this.level + "!");
        }

        // Missed the ball
        if (b.y - b.r > this.H) {
            this.lives--;
            if (this.lives <= 0) {
                this.stop();
                this.draw();
                finishGame(this, this.score, "Out of lives!");
            } else {
                this.resetBall();
            }
        }
    },

    draw() {
        ctx.clearRect(0, 0, this.W, this.H);

        // Score bar
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.font = "bold 14px Segoe UI, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText("Level " + this.level, 12, 16);
        ctx.textAlign = "right";
        ctx.fillText("❤️".repeat(Math.max(0, this.lives)), this.W - 10, 16);

        // Bricks
        this.bricks.forEach((k) => {
            ctx.fillStyle = k.colour;
            roundRect(k.x, k.y, k.w, k.h, 5);
            ctx.fill();
            ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
            roundRect(k.x + 2, k.y + 2, k.w - 4, 4, 2);
            ctx.fill();
        });

        // Paddle
        const p = this.paddle;
        const grad = ctx.createLinearGradient(p.x, 0, p.x + p.w, 0);
        grad.addColorStop(0, themeColour("--accent", "#a64dff"));
        grad.addColorStop(1, themeColour("--accent2", "#ff4fa7"));
        ctx.fillStyle = grad;
        roundRect(p.x, this.H - 24, p.w, p.h, 5);
        ctx.fill();

        // Ball
        const b = this.ball;
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = themeColour("--accent2", "#ff4fa7");
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        if (b.stuck && this.running) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
            ctx.textAlign = "center";
            ctx.font = "bold 15px Segoe UI, sans-serif";
            ctx.fillText("Click, tap or press Space to launch", this.W / 2, this.H / 2 + 40);
        }
    },

    pointer(x) {
        this.paddle.x = x - this.paddle.w / 2;
    },

    key(k, down) {
        if (k === "arrowleft" || k === "a") { this.keys.left = down; return true; }
        if (k === "arrowright" || k === "d") { this.keys.right = down; return true; }
        if (k === " " && down && this.running) { this.launch(); return true; }
        return false;
    }
};

/* =====================================================
   2048
   ===================================================== */
const game2048 = {
    id: "2048",
    name: "2048",
    howTo: "Arrow keys or WASD slide all the tiles. On a phone, swipe on the board. Matching numbers merge!",
    usesDpad: false,
    running: false,

    setup() {
        stage.classList.remove("wide");
        canvas.hidden = true;
        grid2048.hidden = false;
        this.reset();
        showOverlay("🔢 2048", "Slide and merge tiles to make 2048!", "▶ Start");
    },

    reset() {
        this.tiles = Array(16).fill(0);
        this.score = 0;
        this.won = false;
        setScore(0);
        this.add();
        this.add();
        this.render([], []);
    },

    start() {
        hideOverlay();
        this.running = true;
    },

    stop() {
        this.running = false;
    },

    add() {
        const empty = this.tiles.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
        if (!empty.length) return -1;
        const i = empty[Math.floor(Math.random() * empty.length)];
        this.tiles[i] = Math.random() < 0.9 ? 2 : 4;
        return i;
    },

    // Slides one row to the left; returns the new row, points earned and which spots merged
    slideRow(row) {
        const nums = row.filter((v) => v);
        const out = [];
        const merged = [];
        let points = 0;
        for (let i = 0; i < nums.length; i++) {
            if (nums[i] === nums[i + 1]) {
                out.push(nums[i] * 2);
                merged.push(out.length - 1);
                points += nums[i] * 2;
                i++;
            } else {
                out.push(nums[i]);
            }
        }
        while (out.length < 4) out.push(0);
        return { row: out, points, merged };
    },

    move(dir) {
        if (!this.running) return;
        const before = this.tiles.join(",");
        const mergedAt = [];
        for (let line = 0; line < 4; line++) {
            // Pick out the 4 tile positions for this row/column, in the direction of movement
            const idx = [];
            for (let k = 0; k < 4; k++) {
                if (dir === "left") idx.push(line * 4 + k);
                if (dir === "right") idx.push(line * 4 + (3 - k));
                if (dir === "up") idx.push(k * 4 + line);
                if (dir === "down") idx.push((3 - k) * 4 + line);
            }
            const result = this.slideRow(idx.map((i) => this.tiles[i]));
            idx.forEach((i, k) => (this.tiles[i] = result.row[k]));
            result.merged.forEach((k) => mergedAt.push(idx[k]));
            this.score += result.points;
        }
        if (this.tiles.join(",") === before) return;   // nothing moved

        if (mergedAt.length) pop(0.2);
        const added = this.add();
        setScore(this.score);
        this.render(mergedAt, [added]);

        if (!this.won && this.tiles.includes(2048)) {
            this.won = true;
            toast("🎉 You made 2048! Keep going for a higher score!", 3500);
        }
        if (!this.canMove()) {
            this.stop();
            finishGame(this, this.score, "No more moves!");
        }
    },

    canMove() {
        if (this.tiles.includes(0)) return true;
        for (let i = 0; i < 16; i++) {
            const v = this.tiles[i];
            if (i % 4 < 3 && v === this.tiles[i + 1]) return true;
            if (i < 12 && v === this.tiles[i + 4]) return true;
        }
        return false;
    },

    render(merged, added) {
        grid2048.innerHTML = "";
        this.tiles.forEach((v, i) => {
            const cell = document.createElement("div");
            cell.className = "cell";
            if (v) {
                cell.textContent = v;
                cell.dataset.v = v;
                if (v > 2048) cell.classList.add("big");
                if (!reducedMotion) {
                    if (merged.includes(i)) cell.classList.add("merged");
                    if (added.includes(i)) cell.classList.add("new");
                }
            }
            grid2048.appendChild(cell);
        });
    },

    key(k) {
        const keys = { arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right" };
        if (keys[k]) {
            this.move(keys[k]);
            return true;
        }
        return false;
    },

    turn(dir) {
        this.move(dir);
    }
};

/* =====================================================
   PICKING GAMES + CONTROLS
   ===================================================== */
const games = { snake: snake, bricks: bricks, "2048": game2048 };

function openGame(id) {
    if (current) current.stop();
    current = games[id];
    $$(".pick").forEach((p) => p.setAttribute("aria-pressed", String(p.dataset.game === id)));
    area.hidden = false;
    area.classList.toggle("uses-dpad", current.usesDpad);
    $(".game-title").textContent = current.name;
    $(".how-to").textContent = current.howTo;
    bestEl.textContent = getBest(current.id);
    pauseBtn.textContent = "⏸ Pause";
    current.setup();
    area.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", "#" + id);
}

$$(".pick").forEach((p) => p.addEventListener("click", () => openGame(p.dataset.game)));

// Start / play again button on the overlay
overlayBtn.addEventListener("click", () => {
    if (!current) return;
    if (overlayBtn.textContent.includes("Play again")) current.setup();
    if (overlayBtn.textContent.includes("Resume")) {
        pauseBtn.textContent = "⏸ Pause";
        current.start();
        return;
    }
    current.start();
});

function togglePause() {
    if (!current || !overlay.hidden && !current.running) {
        // Paused or not started: Space/Pause acts like the overlay button
        if (current && overlayBtn.textContent.includes("Resume")) overlayBtn.click();
        return;
    }
    current.stop();
    pauseBtn.textContent = "▶ Resume";
    showOverlay("Paused", "Take a breather!", "▶ Resume");
}

pauseBtn.addEventListener("click", () => {
    if (current && current.running) togglePause();
    else if (current && overlayBtn.textContent.includes("Resume")) overlayBtn.click();
});

restartBtn.addEventListener("click", () => {
    if (!current) return;
    current.stop();
    current.setup();
    pauseBtn.textContent = "⏸ Pause";
});

// Keyboard
document.addEventListener("keydown", (event) => {
    if (!current || area.hidden) return;
    const k = event.key.toLowerCase();

    if (k === "escape" || (k === " " && current !== bricks) || (k === " " && current === bricks && !current.running)) {
        if (current.running) togglePause();
        else if (!overlay.hidden) overlayBtn.click();
        event.preventDefault();
        return;
    }
    if (!current.running) return;
    if (current.key(k, true)) event.preventDefault();   // stops arrow keys scrolling the page
});

document.addEventListener("keyup", (event) => {
    if (current === bricks) bricks.key(event.key.toLowerCase(), false);
});

// Mouse / finger for the paddle
function stageX(event) {
    const rect = canvas.getBoundingClientRect();
    return ((event.clientX - rect.left) / rect.width) * bricks.W;
}

canvas.addEventListener("pointermove", (event) => {
    if (current === bricks && current.running) bricks.pointer(stageX(event));
});

canvas.addEventListener("pointerdown", (event) => {
    if (current === bricks && current.running) {
        bricks.pointer(stageX(event));
        bricks.launch();
    }
});

// Swipes for Snake and 2048
let swipeStart = null;
stage.addEventListener("pointerdown", (event) => {
    swipeStart = { x: event.clientX, y: event.clientY };
});
stage.addEventListener("pointerup", (event) => {
    if (!swipeStart || !current || !current.turn || !current.running) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;   // a tap, not a swipe
    if (Math.abs(dx) > Math.abs(dy)) current.turn(dx > 0 ? "right" : "left");
    else current.turn(dy > 0 ? "down" : "up");
});

// On-screen arrows
$$(".dpad button").forEach((b) => {
    b.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        if (current && current.running && current.turn) current.turn(b.dataset.dir);
    });
});

// Pause automatically when switching tabs
document.addEventListener("visibilitychange", () => {
    if (document.hidden && current && current.running && current !== game2048) togglePause();
});

// Open a game straight away if the address says which (e.g. arcade.html#snake)
const fromHash = location.hash.replace("#", "");
if (games[fromHash]) openGame(fromHash);
