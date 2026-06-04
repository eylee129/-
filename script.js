const canvas = document.getElementById('simulationCanvas');
const ctx = canvas.getContext('2d', { alpha: false }); // Optimize for no transparency on base canvas

let width, height;
let particles = [];
let timeScale = 1.0;

// UI Elements
const timeScaleSlider = document.getElementById('timeScaleSlider');
const speedLabel = document.getElementById('speedLabel');
const explosionSpeedSlider = document.getElementById('explosionSpeedSlider');
const explosionSpeedLabel = document.getElementById('explosionSpeedLabel');
const explosionIntensitySlider = document.getElementById('explosionIntensitySlider');
const explosionIntensityLabel = document.getElementById('explosionIntensityLabel');

let explosionSpeedMultiplier = 1.0;
let explosionIntensityMultiplier = 1.0;

// Initialization
function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}

window.addEventListener('resize', resize);
resize();

// UI Event Listeners
timeScaleSlider.addEventListener('input', (e) => {
    timeScale = parseFloat(e.target.value);
    speedLabel.textContent = timeScale.toFixed(2) + 'x';
});

explosionSpeedSlider.addEventListener('input', (e) => {
    explosionSpeedMultiplier = parseFloat(e.target.value);
    explosionSpeedLabel.textContent = explosionSpeedMultiplier.toFixed(1) + 'x';
});

explosionIntensitySlider.addEventListener('input', (e) => {
    explosionIntensityMultiplier = parseFloat(e.target.value) / 100;
    explosionIntensityLabel.textContent = e.target.value + '%';
});

// Particle Class
class Particle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        
        // Random angle and speed for explosion effect
        const angle = Math.random() * Math.PI * 2;
        // Strong initial burst
        const speed = (Math.random() * 800 + 200) * explosionSpeedMultiplier; 
        
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        
        this.radius = Math.random() * 4 + 2;
        
        // Lifespan
        this.maxLife = Math.random() * 1.5 + 0.5; // seconds
        this.life = this.maxLife;
        
        // Colors: Fire to Smoke
        // HSL: Hue 0-60 (Red to Yellow), Lightness high for fire, low for smoke
        this.hue = Math.random() * 40 + 10; 
    }

    update(dt) {
        // Apply Time Scale
        const scaledDt = dt * timeScale;
        
        // Physics
        this.x += this.vx * scaledDt;
        this.y += this.vy * scaledDt;
        
        // Drag/Friction (air resistance)
        const friction = 0.95;
        // Approximation of drag over time
        this.vx -= this.vx * (1 - friction) * scaledDt * 60;
        this.vy -= this.vy * (1 - friction) * scaledDt * 60;
        
        // Gravity (slight pull down)
        this.vy += 200 * scaledDt;

        // Age particle
        this.life -= scaledDt;
    }

    draw(ctx) {
        if (this.life <= 0) return;

        const lifeRatio = this.life / this.maxLife;
        
        // Color interpolation based on life
        // Starts bright orange/yellow, turns to dark gray/black smoke
        let l, a;
        if (lifeRatio > 0.5) {
            // Fire phase
            l = 50 + (lifeRatio - 0.5) * 100; // 50 to 100 lightness
            a = 1;
        } else {
            // Smoke phase
            l = lifeRatio * 100; // 0 to 50 lightness
            a = lifeRatio * 2; // Fade out alpha
        }
        
        // Expand slightly then shrink
        const currentRadius = this.radius * (1 + (1 - lifeRatio)) * (lifeRatio > 0.1 ? 1 : lifeRatio * 10);

        ctx.beginPath();
        ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
        
        // Use composite operations for better fire blending if it's fire phase
        if (lifeRatio > 0.5) {
            ctx.fillStyle = `hsla(${this.hue}, 100%, ${l}%, ${a})`;
            ctx.shadowBlur = 15;
            ctx.shadowColor = `hsla(${this.hue}, 100%, 50%, 0.8)`;
        } else {
            ctx.fillStyle = `hsla(0, 0%, ${l}%, ${a})`;
            ctx.shadowBlur = 0;
        }
        
        ctx.fill();
    }
}

// Create Explosion
function explode(x, y) {
    const particleCount = Math.floor(400 * explosionIntensityMultiplier);
    for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle(x, y));
    }
}

// Click listener
canvas.addEventListener('mousedown', (e) => {
    explode(e.clientX, e.clientY);
});

// Render Loop
let lastTime = performance.now();

function animate(currentTime) {
    // Delta time in seconds
    let dt = (currentTime - lastTime) / 1000;
    lastTime = currentTime;
    
    // Cap dt to prevent huge jumps if tab is inactive
    if (dt > 0.1) dt = 0.1;

    // Clear background with slight trail effect (needs alpha true on context if used, 
    // but we use solid fill for performance and clean look)
    ctx.fillStyle = '#0b0f19';
    ctx.fillRect(0, 0, width, height);

    // Addictive blending for fire effect
    ctx.globalCompositeOperation = 'lighter';

    // Update and Draw Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.update(dt);
        
        if (p.life <= 0) {
            particles.splice(i, 1);
        } else {
            p.draw(ctx);
        }
    }
    
    // Reset composite operation
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;

    requestAnimationFrame(animate);
}

// Start loop
requestAnimationFrame(animate);

// Trigger initial explosion for demo
setTimeout(() => {
    explode(width / 2, height / 2);
}, 500);
