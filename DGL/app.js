// =========================================
// MIDDLEWARE: SUPABASE SECURE UPLINK
// =========================================
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

// The SDK expects the base URL. It handles /auth/ and /rest/ routing internally.
const SUPABASE_URL = 'https://nltzapfwhuidmjlnjwgy.supabase.co'; 
const SUPABASE_ANON_KEY = 'sb_publishable_9uEZtAWURjryzdCaVwH2Eg_OaW1MmpC';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// =========================================
// MIDDLEWARE: COGNITIVE FILTER (OPENROUTER AI)
// =========================================
const OPENROUTER_API_KEY = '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';
const AI_MODEL = 'meta-llama/llama-3.1-8b-instruct';
const AI_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

// IMPORT ARCHITECTURE MODULES
import { DossierBuilder } from './dossier_builder.js';

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.150.1/build/three.module.js';

/**
 * DELTA GREEN VTT - HYBRID SEMANTIC INTERPRETER
 * MAIN PAGE CONTROLLER (WebGL & UI State)
 */

class LandingTerminal {
    constructor() {
        this.initDOM();
        this.initWebGL();
        this.initAudioEngine();
        this.bindEvents();
        this.isDescending = false; // Controls the warp animation state
        // Start render loop
        this.animate();
    }

    initDOM() {
        this.canvas = document.getElementById('tensor-grid');
        this.scrollContainer = document.getElementById('scroll-container');
        this.audioBtn = document.getElementById('toggle-audio');
        
        // Mouse tracking for parallax and particle distortion
        this.mouse = new THREE.Vector2(0, 0);
        this.targetMouse = new THREE.Vector2(0, 0);
        this.tooltipHUD = document.getElementById('tactical-tooltip');

        // Phase 0: Authentication Nodes
        this.authGateway = document.getElementById('auth-gateway');
        this.authEmail = document.getElementById('auth-email');
        this.authPassword = document.getElementById('auth-password');
        this.btnUplink = document.getElementById('btn-request-uplink');
        this.opNodes = document.getElementById('operational-nodes');

        // Orbital Drag State Machine Variables
        this.isDragging = false;
        this.previousMousePosition = { x: 0, y: 0 };
    }

    initWebGL() {
        // 1. Scene Setup
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.FogExp2(0x050505, 0.0015);

        // 2. Camera Setup
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.z = 100;

        // 3. Renderer Setup
        this.renderer = new THREE.WebGLRenderer({ 
            canvas: this.canvas, 
            alpha: true,
            antialias: true 
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        // 4. Asynchronous Geographical Masking (The Global Threat Map)
        const img = new Image();
        img.crossOrigin = "Anonymous"; // CRITICAL: Bypasses CORS security for Canvas pixel reading
        img.src = 'https://nltzapfwhuidmjlnjwgy.supabase.co/storage/v1/object/public/xdgl/deltaGreenGlobeMap.jpg';
        
        img.onload = () => {
            // Create invisible memory canvas
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            
            // Extract raw RGBA pixel array
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            
            const positionsArray = [];
            const R = 200; //  Reduced radius so it fits the viewport
            const step = 2; // Reads every 4th pixel. Lower = denser globe, Higher = sparser/faster

            for (let y = 0; y < canvas.height; y += step) {
                for (let x = 0; x < canvas.width; x += step) {
                    const index = (y * canvas.width + x) * 4;
                    const brightness = imgData[index]; // Read the Red channel (0-255)

                    // If pixel is white (Landmass)
                    if (brightness > 128) {
                        // Map 2D Image Coordinates to 3D Spherical Coordinates (Longitude & Latitude)
                        const theta = (x / canvas.width) * Math.PI * 2 - (Math.PI / 2); 
                        const phi = (y / canvas.height) * Math.PI;
                        
                        const px = R * Math.sin(phi) * Math.cos(theta);
                        const py = R * Math.cos(phi);
                        const pz = R * Math.sin(phi) * Math.sin(theta);
                        
                        positionsArray.push(px, py, pz);
                    }
                }
            }

            // Construct the Geometry
            const geometry = new THREE.BufferGeometry();
            const positions = new Float32Array(positionsArray);
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            
            // Store base positions for the "breathing" sanity animation
            this.basePositions = new Float32Array(positionsArray);

            const material = new THREE.PointsMaterial({
                size: 1.5,
                color: 0x39FF14, // Delta Green Phosphor
                transparent: true,
                opacity: 0.8,
                blending: THREE.AdditiveBlending
            });

            this.particleSystem = new THREE.Points(geometry, material);
            this.scene.add(this.particleSystem);
            console.log(`[SYSTEM] Global Threat Map Initialized. Node count: ${positionsArray.length / 3}`);
        };
    }

    initAudioEngine() {
        // Procedural Audio Engine (Web Audio API)
        // Eliminates the need for external MP3s during testing.
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.isPlaying = false;
        
        // Master Volume
        this.masterGain = this.audioContext.createGain();
        this.masterGain.gain.value = 0; // Start muted
        this.masterGain.connect(this.audioContext.destination);

        // Low Frequency Drone (Psychological dread)
        this.droneOsc = this.audioContext.createOscillator();
        this.droneOsc.type = 'sine';
        this.droneOsc.frequency.value = 45; // Deep sub-bass

        // LFO to modulate the drone (breathing effect)
        this.lfo = this.audioContext.createOscillator();
        this.lfo.type = 'sine';
        this.lfo.frequency.value = 0.1; // Very slow
        
        this.lfoGain = this.audioContext.createGain();
        this.lfoGain.gain.value = 10;
        
        this.lfo.connect(this.lfoGain);
        this.lfoGain.connect(this.droneOsc.frequency);

        this.droneOsc.connect(this.masterGain);
        this.droneOsc.start();
        this.lfo.start();
    }

    bindEvents() {
        window.addEventListener('resize', () => this.onWindowResize(), false);
        
        // [NEW] Mouse Down: Engage Orbital Drag (if not clicking UI)
        window.addEventListener('mousedown', (e) => {
            // Strict Collision check: Only drag if clicking empty space, not a terminal/button
            const isInteractiveUI = e.target.closest('.sys-btn, .sys-input, .terminal-container, .dossier-roster, .gateway-container, .drop-zone, .section-sidebar, .op-card');
            
            if (!isInteractiveUI) {
                this.isDragging = true;
                this.previousMousePosition = { x: e.clientX, y: e.clientY };
                document.body.style.cursor = 'grabbing';
            }
        });

        // [NEW] Mouse Up: Disengage Drag
        window.addEventListener('mouseup', () => {
            this.isDragging = false;
            document.body.style.cursor = 'default';
        });
        
        // Track mouse for parallax, Tooltips, and Kinetic Drag
        window.addEventListener('mousemove', (e) => {
            // [NEW] Kinetic Drag Math (Applies direct rotation to the Mesh)
            if (this.isDragging && this.particleSystem) {
                const deltaX = e.clientX - this.previousMousePosition.x;
                const deltaY = e.clientY - this.previousMousePosition.y;

                this.particleSystem.rotation.y += deltaX * 0.005;
                this.particleSystem.rotation.x += deltaY * 0.005;

                this.previousMousePosition = { x: e.clientX, y: e.clientY };
            }

            // 1. Parallax camera math
            this.targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.targetMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;

            // 2. Tooltip event delegation
            const target = e.target.closest('[data-tooltip]');
            if (target) {
                this.tooltipHUD.innerText = target.getAttribute('data-tooltip');
                // Offset by 15px so it never occludes the cursor pointer
                this.tooltipHUD.style.transform = `translate(${e.clientX + 15}px, ${e.clientY + 15}px)`;
                this.tooltipHUD.classList.add('visible');
            } else {
                this.tooltipHUD.classList.remove('visible');
            }
        }); //  We close the mousemove event listener here!

        // Phase 0: Authentication Transaction (Now safely in the root of bindEvents)
        if (this.btnUplink) {
                this.btnUplink.addEventListener('click', async () => {
                    const email = this.authEmail.value.trim();
                    const password = this.authPassword.value;

                    if (!email || !password) return;

                    // Lock UI
                    const origText = this.btnUplink.innerText;
                    this.btnUplink.innerText = '[ AUTHENTICATING CIPHER... ]';
                    this.btnUplink.classList.add('blink');
                    this.btnUplink.disabled = true;

                    // Execute Supabase Auth
                    const { data, error } = await supabase.auth.signInWithPassword({
                        email: email,
                        password: password,
                    });

                    if (error) {
                        console.warn("[SYSTEM] Authentication rejected.");
                        this.btnUplink.innerText = '[ ACCESS DENIED ]';
                        this.btnUplink.classList.remove('blink');
                        this.btnUplink.style.color = 'var(--danger)';
                        this.btnUplink.style.borderColor = 'var(--danger)';
                        
                        setTimeout(() => {
                            this.btnUplink.innerText = origText;
                            this.btnUplink.style.color = 'var(--text-main)';
                            this.btnUplink.style.borderColor = 'var(--text-dim)';
                            this.btnUplink.disabled = false;
                        }, 2000);
                        return;
                    }

                    // SUCCESS: Initiate The Descent
                    console.log(`[SYSTEM] Operative ${data.user.email} authenticated. Initiating descent.`);
                    this.btnUplink.innerText = '[ CLEARANCE GRANTED ]';
                    this.btnUplink.classList.remove('blink');
                    this.btnUplink.style.color = 'var(--accent)';
                    this.btnUplink.style.borderColor = 'var(--accent)';

                    // Sequence 1: Fade out the login box
                    setTimeout(() => {
                        this.authGateway.classList.add('fade-out');
                        this.isDescending = true; // Trigger the Three.js warp

                        // Sequence 2: 1.5 seconds later, snap out of warp and fade in the UI
                        setTimeout(() => {
                            this.isDescending = false; // Stop warp
                            this.authGateway.style.display = 'none'; // Remove from DOM flow
                            
                            this.opNodes.style.display = 'block';
                            void this.opNodes.offsetWidth; // Force CSS reflow
                            this.opNodes.classList.add('fade-in');
                            
                            // Update HUD
                            const opsecIndicator = document.querySelector('.threat-level');
                            if (opsecIndicator) opsecIndicator.innerHTML = `OPERATIVE: ${data.user.email} <span class="blink">_</span>`;
                            
                        }, 1500); 
                    }, 500);
                });
            }

        // Sync camera to scroll depth
        this.scrollContainer.addEventListener('scroll', () => {
            const scrollMax = this.scrollContainer.scrollHeight - this.scrollContainer.clientHeight;
            const scrollPercent = this.scrollContainer.scrollTop / scrollMax;
            
            // Glitch text effect on scroll
            const glitchText = document.querySelector('.glitch-text');
            if (scrollPercent < 0.1) {
                glitchText.style.transform = `skew(${Math.random() * 2 - 1}deg)`;
                setTimeout(() => glitchText.style.transform = 'skew(0deg)', 50);
            }
        });

        // Audio Toggle
        this.audioBtn.addEventListener('click', () => {
            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }

            this.isPlaying = !this.isPlaying;
            
            if (this.isPlaying) {
                this.audioBtn.innerText = '[ AUDIO ON ]';
                this.audioBtn.style.color = 'var(--accent)';
                // Ramp volume up gracefully
                this.masterGain.gain.setTargetAtTime(0.5, this.audioContext.currentTime, 1);
            } else {
                this.audioBtn.innerText = '[ AUDIO OFF ]';
                this.audioBtn.style.color = 'var(--text-dim)';
                // Ramp volume down gracefully
                this.masterGain.gain.setTargetAtTime(0, this.audioContext.currentTime, 0.5);
            }
        });

        // UI Sound Hooks (Hover clicks)
        const buttons = document.querySelectorAll('.sys-btn, .op-card');
        buttons.forEach(btn => {
            btn.addEventListener('mouseenter', () => this.playHoverClick());
        });
    }

    playHoverClick() {
        if (!this.isPlaying) return;
        
        // Generate a sharp, high-tech click
        const clickOsc = this.audioContext.createOscillator();
        const clickGain = this.audioContext.createGain();
        
        clickOsc.type = 'square';
        clickOsc.frequency.setValueAtTime(800, this.audioContext.currentTime);
        clickOsc.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.05);
        
        clickGain.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        clickGain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.05);
        
        clickOsc.connect(clickGain);
        clickGain.connect(this.masterGain);
        
        clickOsc.start();
        clickOsc.stop(this.audioContext.currentTime + 0.05);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // Smooth mouse interpolation for parallax
        this.mouse.x += (this.targetMouse.x - this.mouse.x) * 0.05;
        this.mouse.y += (this.targetMouse.y - this.mouse.y) * 0.05;

        // Camera Math: Idle vs. Descent
        if (this.isDescending) {
            // [MODIFIED] THE OVERSEER ASCENSION: Pull the camera backward to reveal the full sphere
            this.camera.position.z += 4; // Speed of the zoom out
            this.camera.rotation.z += 0.01; // Gentle spiraling effect
        } else {
            // IDLE STATE: Camera Parallax mapping
            this.camera.position.x = this.mouse.x * 20;
            this.camera.position.y = this.mouse.y * 20;
            
            // Only strictly lock the Z position if we aren't scrolling. 
            // The scroll listener updates Z, so we use a baseline interpolation here to let it settle.
            this.camera.lookAt(this.scene.position);
            
            // Gently reset rotation if we just came out of the descent
            if (this.camera.rotation.z !== 0) {
                this.camera.rotation.z *= 0.9; 
            }
        }

        // Grid Mutation (The "Sanity" corruption)
        const time = Date.now() * 0.0005;
        
        // [MODIFIED] Safety check: Only animate if the particle system has finished building
        if (this.particleSystem) {
            const positions = this.particleSystem.geometry.attributes.position.array;

            // Subtly warp the grid based on time and mouse proximity
            for (let i = 0; i < positions.length; i += 3) {
                // Apply a stochastic wave to the Y axis
                positions[i + 1] = this.basePositions[i + 1] + Math.sin(time + positions[i] * 0.02) * 5;
            }
            
            this.particleSystem.geometry.attributes.position.needsUpdate = true;
            this.particleSystem.rotation.y += 0.0005;
        }

        this.renderer.render(this.scene, this.camera);
    }
}

// Boot the terminal once the DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
    new LandingTerminal();
    new DossierBuilder(); // Initializes Node 02 Logic
});

// =========================================
// DIAGNOSTIC PING: GLOBAL HUD UPDATER
// =========================================
async function establishUplink() {
    try {
        console.log("[SYSTEM] Initiating secure uplink to Oak Tree network...");
        
        // A lightweight ping to verify database connectivity
        const { data, error } = await supabase.auth.getSession();
        
        if (error) throw error;

        // Surgical DOM Edit: Update the Global HUD
        const dbStatusIndicator = document.querySelector('.db-status');
        if (dbStatusIndicator) {
            dbStatusIndicator.textContent = 'SECURE_UPLINK: OAK_TREE [ONLINE]';
            dbStatusIndicator.setAttribute('data-sync', 'online');
        }
        
        console.log("[SYSTEM] Database Uplink Established.");
    } catch (err) {
        console.error("[CRITICAL] Database Uplink FAILED:", err.message);
        // HUD remains in [OFFLINE] standby state automatically
    }
}

// Execute the diagnostic ping immediately on boot
establishUplink();

// =========================================
// DIAGNOSTIC PING: COGNITIVE FILTER (AI)
// =========================================
async function verifyCognitiveFilter() {
    try {
        console.log("[SYSTEM] Initiating diagnostic handshake with Handler (OpenRouter)...");
        
        const response = await fetch(AI_ENDPOINT, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                // Required by OpenRouter for free models to bypass automated abuse firewalls
                'HTTP-Referer': 'https://deltagreen-vtt.local', 
                'X-Title': 'Delta Green VTT'
            },
            body: JSON.stringify({
                model: AI_MODEL,
                messages: [
                    { 
                        role: 'system', 
                        content: 'You are an automated diagnostic system. Reply strictly with the word "ACKNOWLEDGED" and nothing else.' 
                    },
                    { 
                        role: 'user', 
                        content: 'Confirm operational status for Delta Green handler link.' 
                    }
                ],
                max_tokens: 10
            })
        });

        if (!response.ok) {
            // Extract the exact error JSON payload from OpenRouter
            const errorDetails = await response.text();
            throw new Error(`HTTP ${response.status} - ${errorDetails}`);
        }

        const data = await response.json();
        const handlerResponse = data.choices[0].message.content.trim();
        
        console.log(`[SYSTEM] Handler Response Received: ${handlerResponse}`);

        // Surgical DOM Edit: Update the Global HUD
        const aiStatusIndicator = document.querySelector('.ai-status');
        if (aiStatusIndicator) {
            aiStatusIndicator.textContent = 'COGNITIVE_FILTER: ONLINE [LLAMA-3.1]';
            aiStatusIndicator.style.color = 'var(--accent)';
        }
        
        console.log("[SYSTEM] Cognitive Filter Uplink Established.");
    } catch (err) {
        console.error("[CRITICAL] Cognitive Filter Uplink FAILED:", err.message);
        
        // Update HUD to show critical failure
        const aiStatusIndicator = document.querySelector('.ai-status');
        if (aiStatusIndicator) {
            aiStatusIndicator.textContent = 'COGNITIVE_FILTER: [FAILED]';
            aiStatusIndicator.style.color = 'var(--danger)';
        }
    }
}

// Execute the AI diagnostic ping immediately on boot
verifyCognitiveFilter();

// =========================================
// COGNITIVE FILTER: HANDLER ASSIST ENGINE
// =========================================
/**
 * Re-articulates raw player text into clinical, bureaucratic Delta Green lore.
 * Deterministic Fallback: Returns raw player draft if the API call fails.
 *
 * @param {'BOND' | 'MOTIVATION' | 'INCIDENT'} contextType
 * @param {string} playerDraftText
 * @returns {Promise<string>}
 */
export async function requestHandlerAssist(contextType, playerDraftText) {
    if (!playerDraftText || !playerDraftText.trim()) {
        return '';
    }

    const systemDirectives = {
        BOND: 'You are an intake officer for Delta Green. Rephrase the user’s draft into a realistic personal relationship showing emotional strain, distance, or dependency under operational secrecy. Terse, clinical, believable prose. Exactly 1-2 sentences. Output ONLY the rephrased text with no quotation marks, introductions, or conversational filler.',
        MOTIVATION: 'You are a psychological evaluator for Delta Green. Rephrase the user’s draft into a grounded psychological anchor, mundane habit, or coping compulsion that keeps an agent functioning. Cold, clinical tone. Exactly 1 sentence. Output ONLY the rephrased text with no quotation marks, introductions, or conversational filler.',
        INCIDENT: 'You are an operations archivist for Delta Green. Rephrase the user’s draft into a redacted-style administrative incident summary or traumatic operational note. Cold, bureaucratic tone. Exactly 2-3 sentences. Output ONLY the rephrased text with no quotation marks, introductions, or conversational filler.'
    };

    const selectedPrompt = systemDirectives[contextType] || systemDirectives.BOND;

    try {
        console.log(`[SYSTEM] Relaying ${contextType} draft to Cognitive Filter...`);

        const response = await fetch(AI_ENDPOINT, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://deltagreen-vtt.local',
                'X-Title': 'Delta Green VTT'
            },
            body: JSON.stringify({
                model: AI_MODEL,
                messages: [
                    { role: 'system', content: selectedPrompt },
                    { role: 'user', content: playerDraftText.trim() }
                ],
                max_tokens: 120,
                temperature: 0.7
            })
        });

        if (!response.ok) {
            throw new Error(`OpenRouter Error: HTTP ${response.status}`);
        }

        const data = await response.json();
        const processedText = data.choices?.[0]?.message?.content?.trim();

        if (!processedText) {
            throw new Error('Empty payload returned from model.');
        }

        console.log(`[SYSTEM] Cognitive Filter re-articulation complete.`);
        return processedText;
    } catch (err) {
        console.warn(`[WARNING] Handler Assist disrupted (${err.message}). Defaulting to player draft.`);
        return playerDraftText;
    }
}