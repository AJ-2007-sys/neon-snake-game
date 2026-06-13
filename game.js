const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const pauseScreen = document.getElementById('pause-screen');
const settingsScreen = document.getElementById('settings-screen');

const scoreEl = document.getElementById('current-score');
const highScoreEl = document.getElementById('high-score');
const finalScoreEl = document.getElementById('final-score');

const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const resumeBtn = document.getElementById('resume-btn');
const pauseBtnTop = document.getElementById('pause-btn-top');
const closeSettingsBtn = document.getElementById('close-settings-btn');

const settingsBtns = document.querySelectorAll('.settings-btn, #settings-btn-top');
const speedSelect = document.getElementById('speed-select');
const colorSelect = document.getElementById('color-select');

const BOARD_SIZE = 600; // logical resolution
const GRID_SIZE = 30; // Number of cells
const CELL_SIZE = BOARD_SIZE / GRID_SIZE;

// Settings defaults
let GAME_SPEED = parseInt(localStorage.getItem('neonSnakeSpeed')) || 100;
let THEME_COLOR = localStorage.getItem('neonSnakeColor') || '#39ff14';

speedSelect.value = GAME_SPEED;
colorSelect.value = THEME_COLOR;

function updateThemeColor(color) {
    let darkColor = color;
    // slightly darker variant for gradients
    if (color === '#39ff14') darkColor = '#00ff88';
    if (color === '#00ffff') darkColor = '#0088ff';
    if (color === '#ff00ff') darkColor = '#ff0088';
    if (color === '#ffaa00') darkColor = '#ff8800';
    document.documentElement.style.setProperty('--theme-color', color);
    document.documentElement.style.setProperty('--theme-color-dark', darkColor);
}

speedSelect.addEventListener('change', (e) => {
    GAME_SPEED = parseInt(e.target.value);
    localStorage.setItem('neonSnakeSpeed', GAME_SPEED);
});

colorSelect.addEventListener('change', (e) => {
    THEME_COLOR = e.target.value;
    localStorage.setItem('neonSnakeColor', THEME_COLOR);
    updateThemeColor(THEME_COLOR);
    draw(); // redraw to show color change even if paused
});

updateThemeColor(THEME_COLOR);

// Game State
let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let food = { x: 15, y: 15 };
let particles = [];

let score = 0;
let highScore = localStorage.getItem('neonSnakeHighScore') || 0;
highScoreEl.innerText = highScore;

let lastTickTime = 0;
let isGameOver = true;
let isPaused = false;
let gameStarted = false;

// Initialize dimensions
function resizeCanvas() {
    canvas.width = BOARD_SIZE;
    canvas.height = BOARD_SIZE;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function initGame() {
    snake = [
        { x: 10, y: 15 },
        { x: 9, y: 15 },
        { x: 8, y: 15 }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    scoreEl.innerText = score;
    spawnFood();
    particles = [];
    isGameOver = false;
    isPaused = false;
    gameStarted = true;

    startScreen.classList.remove('active');
    startScreen.classList.add('hidden');
    gameOverScreen.classList.remove('active');
    gameOverScreen.classList.add('hidden');
    pauseScreen.classList.remove('active');
    pauseScreen.classList.add('hidden');
    settingsScreen.classList.remove('active');
    settingsScreen.classList.add('hidden');

    lastTickTime = performance.now();
    requestAnimationFrame(gameLoop);
}

function spawnFood() {
    let valid = false;
    while (!valid) {
        food = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
        };
        valid = !snake.some(segment => segment.x === food.x && segment.y === food.y);
    }
}

function spawnParticles(x, y) {
    for (let i = 0; i < 15; i++) {
        particles.push({
            x: x * CELL_SIZE + CELL_SIZE / 2,
            y: y * CELL_SIZE + CELL_SIZE / 2,
            vx: (Math.random() - 0.5) * 10,
            vy: (Math.random() - 0.5) * 10,
            life: 1,
            color: '#ff007f'
        });
    }
}

function updateLogic() {
    // Allow turning only if the next direction is not opposite
    if (nextDirection.x !== 0 && direction.x === 0 || nextDirection.y !== 0 && direction.y === 0) {
        direction = nextDirection;
    }
    
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };

    // Wall collision
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        handleGameOver();
        return;
    }

    // Self collision
    if (snake.some(segment => segment.x === head.x && segment.y === head.y)) {
        handleGameOver();
        return;
    }

    snake.unshift(head);

    // Food collision
    if (head.x === food.x && head.y === food.y) {
        score++;
        scoreEl.innerText = score;
        spawnParticles(food.x, food.y);
        spawnFood();
    } else {
        snake.pop();
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.05;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function draw() {
    // Clear canvas with dark color
    ctx.fillStyle = '#12121a';
    ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);

    // Draw subtle grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= BOARD_SIZE; i += CELL_SIZE) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, BOARD_SIZE); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(BOARD_SIZE, i); ctx.stroke();
    }

    // Draw Food
    ctx.fillStyle = '#ff007f';
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#ff007f';
    ctx.beginPath();
    ctx.arc(food.x * CELL_SIZE + CELL_SIZE/2, food.y * CELL_SIZE + CELL_SIZE/2, CELL_SIZE/2.5, 0, Math.PI * 2);
    ctx.fill();

    // Draw Particles
    particles.forEach(p => {
        ctx.fillStyle = `rgba(255, 0, 127, ${p.life})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ff007f';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3 * p.life, 0, Math.PI * 2);
        ctx.fill();
    });

    // Draw Snake
    ctx.fillStyle = THEME_COLOR;
    ctx.shadowBlur = 15;
    ctx.shadowColor = THEME_COLOR;
    snake.forEach((segment, index) => {
        ctx.fillStyle = THEME_COLOR;
        ctx.beginPath();
        ctx.roundRect(segment.x * CELL_SIZE + 2, segment.y * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4, 6);
        ctx.fill();

        // Draw snake eyes if it's the head
        if (index === 0) {
            ctx.fillStyle = '#12121a'; // dark eye color
            ctx.shadowBlur = 0;
            
            const headCenterX = segment.x * CELL_SIZE + CELL_SIZE / 2;
            const headCenterY = segment.y * CELL_SIZE + CELL_SIZE / 2;

            const eyeDist = 4;
            const eyeOffsetFwd = 5;

            ctx.beginPath();
            if (direction.x === 1) { // Right
                ctx.arc(headCenterX + eyeOffsetFwd, headCenterY - eyeDist, 2.5, 0, Math.PI * 2);
                ctx.arc(headCenterX + eyeOffsetFwd, headCenterY + eyeDist, 2.5, 0, Math.PI * 2);
            } else if (direction.x === -1) { // Left
                ctx.arc(headCenterX - eyeOffsetFwd, headCenterY - eyeDist, 2.5, 0, Math.PI * 2);
                ctx.arc(headCenterX - eyeOffsetFwd, headCenterY + eyeDist, 2.5, 0, Math.PI * 2);
            } else if (direction.y === 1) { // Down
                ctx.arc(headCenterX - eyeDist, headCenterY + eyeOffsetFwd, 2.5, 0, Math.PI * 2);
                ctx.arc(headCenterX + eyeDist, headCenterY + eyeOffsetFwd, 2.5, 0, Math.PI * 2);
            } else if (direction.y === -1) { // Up
                ctx.arc(headCenterX - eyeDist, headCenterY - eyeOffsetFwd, 2.5, 0, Math.PI * 2);
                ctx.arc(headCenterX + eyeDist, headCenterY - eyeOffsetFwd, 2.5, 0, Math.PI * 2);
            } else {
                 // Stationary (default look right)
                ctx.arc(headCenterX + eyeOffsetFwd, headCenterY - eyeDist, 2.5, 0, Math.PI * 2);
                ctx.arc(headCenterX + eyeOffsetFwd, headCenterY + eyeDist, 2.5, 0, Math.PI * 2);
            }
            ctx.fill();
            
            // Restore shadow and color for the rest of the body
            ctx.fillStyle = THEME_COLOR;
            ctx.shadowBlur = 15;
            ctx.shadowColor = THEME_COLOR;
        }
    });

    // Reset shadow
    ctx.shadowBlur = 0;
}

function gameLoop(currentTime) {
    if (isGameOver) return;
    
    requestAnimationFrame(gameLoop);

    if (isPaused) return;

    updateParticles();

    if (currentTime - lastTickTime >= GAME_SPEED) {
        updateLogic();
        lastTickTime = currentTime;
    }

    draw();
}

function handleGameOver() {
    isGameOver = true;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('neonSnakeHighScore', highScore);
        highScoreEl.innerText = highScore;
    }
    finalScoreEl.innerText = score;
    gameOverScreen.classList.remove('hidden');
    gameOverScreen.classList.add('active');
}

function togglePause() {
    if (isGameOver || !gameStarted) return;
    // Don't pause/resume if settings is open
    if (settingsScreen.classList.contains('active')) return;

    isPaused = !isPaused;
    if (isPaused) {
        pauseScreen.classList.remove('hidden');
        pauseScreen.classList.add('active');
    } else {
        pauseScreen.classList.remove('active');
        pauseScreen.classList.add('hidden');
        lastTickTime = performance.now(); // prevent logic jump
    }
}

function openSettings() {
    // If playing, pause the game
    if (gameStarted && !isGameOver && !isPaused) {
        togglePause();
    }
    
    // Hide other screens if necessary
    startScreen.classList.remove('active');
    startScreen.classList.add('hidden');
    pauseScreen.classList.remove('active');
    pauseScreen.classList.add('hidden');
    gameOverScreen.classList.remove('active');
    gameOverScreen.classList.add('hidden');

    settingsScreen.classList.remove('hidden');
    settingsScreen.classList.add('active');
}

function closeSettings() {
    settingsScreen.classList.remove('active');
    settingsScreen.classList.add('hidden');

    if (!gameStarted) {
        startScreen.classList.remove('hidden');
        startScreen.classList.add('active');
    } else if (isGameOver) {
        gameOverScreen.classList.remove('hidden');
        gameOverScreen.classList.add('active');
    } else {
        pauseScreen.classList.remove('hidden');
        pauseScreen.classList.add('active'); // keep it paused
    }
}

// Input Handling
window.addEventListener('keydown', e => {
    // Ignore keydown if settings is open
    if (settingsScreen.classList.contains('active')) return;

    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            if (direction.y === 0) nextDirection = { x: 0, y: -1 };
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            if (direction.y === 0) nextDirection = { x: 0, y: 1 };
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            if (direction.x === 0) nextDirection = { x: -1, y: 0 };
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            if (direction.x === 0) nextDirection = { x: 1, y: 0 };
            break;
        case ' ': // Spacebar
            e.preventDefault();
            togglePause();
            break;
    }
});

// Mobile Swipe Handling
let touchStartX = 0;
let touchStartY = 0;
window.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
}, { passive: false });

window.addEventListener('touchmove', e => {
    if (e.target === canvas) {
        e.preventDefault();
    }
}, { passive: false });

window.addEventListener('touchend', e => {
    let touchEndX = e.changedTouches[0].screenX;
    let touchEndY = e.changedTouches[0].screenY;
    handleSwipe(touchStartX, touchStartY, touchEndX, touchEndY);
});

function handleSwipe(startX, startY, endX, endY) {
    if (isPaused || isGameOver || !gameStarted || settingsScreen.classList.contains('active')) return;
    let dx = endX - startX;
    let dy = endY - startY;
    
    if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 30 && direction.x === 0) nextDirection = { x: 1, y: 0 };
        else if (dx < -30 && direction.x === 0) nextDirection = { x: -1, y: 0 };
    } else {
        if (dy > 30 && direction.y === 0) nextDirection = { x: 0, y: 1 };
        else if (dy < -30 && direction.y === 0) nextDirection = { x: 0, y: -1 };
    }
}

// Button Listeners
startBtn.addEventListener('click', initGame);
restartBtn.addEventListener('click', initGame);
resumeBtn.addEventListener('click', togglePause);
pauseBtnTop.addEventListener('click', togglePause);

settingsBtns.forEach(btn => btn.addEventListener('click', openSettings));
closeSettingsBtn.addEventListener('click', closeSettings);

// Initial empty draw
draw();