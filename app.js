// ================================================
//   AI Hand Gesture Counter - app.js
//   Uses MediaPipe Hands for real-time detection
// ================================================

"use strict";

// ---- State ----
let handsModel = null;
let cameraObj  = null;
let isRunning  = false;

let lastCount     = -1;
let changeCount   = 0;
let maxCount      = 0;
let history       = [];
let fpsFrames     = 0;
let fpsLast       = Date.now();

const BARS = 30;

// ---- Gesture Names ----
const GESTURE_NAMES = {
  0: "✊  Fist — zero fingers",
  1: "☝️  One finger raised",
  2: "✌️  Two fingers — Peace!",
  3: "🤟  Three fingers up",
  4: "🖖  Four fingers up",
  5: "🖐️  Open palm — High five!",
  6: "6 fingers (both hands)",
  7: "7 fingers (both hands)",
  8: "8 fingers (both hands)",
  9: "9 fingers (both hands)",
  10: "🙌  Both hands open!"
};

// ---- DOM Elements ----
const videoEl       = document.getElementById("videoEl");
const canvasEl      = document.getElementById("canvasEl");
const ctx           = canvasEl.getContext("2d");
const startBtn      = document.getElementById("startBtn");
const statusDot     = document.getElementById("statusDot");
const statusText    = document.getElementById("statusText");
const camOverlay    = document.getElementById("camOverlay");
const bigCount      = document.getElementById("bigCount");
const gestureName   = document.getElementById("gestureName");
const statMax       = document.getElementById("statMax");
const statChanges   = document.getElementById("statChanges");
const statHands     = document.getElementById("statHands");
const statFPS       = document.getElementById("statFPS");
const logText       = document.getElementById("logText");
const barsContainer = document.getElementById("barsContainer");

// ---- Init History Bars ----
function initBars() {
  barsContainer.innerHTML = "";
  for (let i = 0; i < BARS; i++) {
    const bar = document.createElement("div");
    bar.className = "hist-bar";
    bar.id = "bar_" + i;
    bar.style.height = "3px";
    barsContainer.appendChild(bar);
  }
}
initBars();

// ---- Update History Chart ----
function updateChart(count) {
  history.push(count);
  if (history.length > BARS) history.shift();

  const pad = BARS - history.length;
  for (let i = 0; i < BARS; i++) {
    const bar = document.getElementById("bar_" + i);
    if (!bar) continue;
    const val = i < pad ? null : history[i - pad];
    if (val === null || val === undefined) {
      bar.style.height = "3px";
      bar.setAttribute("data-v", "");
      bar.classList.remove("latest");
    } else {
      const heightPct = val === 0 ? 3 : Math.round((val / 5) * 76) + 4;
      bar.style.height = heightPct + "px";
      bar.setAttribute("data-v", val);
      bar.classList.toggle("latest", i === BARS - 1);
    }
  }
}

// ---- Count Fingers from Landmarks ----
function countFingers(landmarks) {
  // Tip and PIP joint indices for each finger
  const TIP_IDS = [4, 8, 12, 16, 20];
  const PIP_IDS = [3, 6, 10, 14, 18];

  let count = 0;
  const raised = [false, false, false, false, false];

  // Thumb: compare x-axis (depends on hand side)
  // Simplified: compare thumb tip vs thumb IP joint x
  const thumbTip = landmarks[4];
  const thumbIP  = landmarks[3];
  const indexMCP = landmarks[5];

  // If hand is right-hand (thumb tip is to the right of index MCP when mirrored)
  if (thumbTip.x < thumbIP.x) {
    raised[0] = thumbTip.x < indexMCP.x;
  } else {
    raised[0] = thumbTip.x > indexMCP.x;
  }
  if (raised[0]) count++;

  // Index to Pinky: tip.y < pip.y means finger is UP
  for (let i = 1; i <= 4; i++) {
    raised[i] = landmarks[TIP_IDS[i]].y < landmarks[PIP_IDS[i]].y;
    if (raised[i]) count++;
  }

  return { count, raised };
}

// ---- Draw Skeleton on Canvas ----
const CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],        // Thumb
  [0,5],[5,6],[6,7],[7,8],        // Index
  [5,9],[9,10],[10,11],[11,12],   // Middle
  [9,13],[13,14],[14,15],[15,16], // Ring
  [13,17],[0,17],[17,18],[18,19],[19,20] // Pinky + palm
];

function drawHand(landmarks, raised, W, H) {
  // Draw connections
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "rgba(0, 230, 118, 0.6)";
  for (const [a, b] of CONNECTIONS) {
    ctx.beginPath();
    ctx.moveTo(landmarks[a].x * W, landmarks[a].y * H);
    ctx.lineTo(landmarks[b].x * W, landmarks[b].y * H);
    ctx.stroke();
  }

  // Draw landmark dots
  for (let i = 0; i < 21; i++) {
    const x = landmarks[i].x * W;
    const y = landmarks[i].y * H;
    const isTip = [4, 8, 12, 16, 20].includes(i);

    ctx.beginPath();
    ctx.arc(x, y, isTip ? 7 : 4, 0, Math.PI * 2);
    ctx.fillStyle = isTip ? "#00e676" : "rgba(255,255,255,0.9)";
    ctx.fill();

    if (isTip) {
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // Draw wrist label
  const wx = landmarks[0].x * W;
  const wy = landmarks[0].y * H;
  ctx.font = "bold 14px Segoe UI";
  ctx.fillStyle = "#00e676";
  ctx.fillText("Hand", wx + 10, wy + 5);
}

// ---- Update UI from detection result ----
function updateUI(totalCount, allRaised, numHands) {
  // Big count
  const display = Math.min(totalCount, 10);
  bigCount.textContent = display;
  gestureName.textContent = GESTURE_NAMES[display] || `${display} fingers`;

  // Bump animation on change
  if (display !== lastCount) {
    changeCount++;
    bigCount.classList.add("bump");
    setTimeout(() => bigCount.classList.remove("bump"), 200);

    if (display > maxCount) {
      maxCount = display;
      statMax.textContent = maxCount;
    }

    statChanges.textContent = changeCount;
    lastCount = display;

    // Highlight gesture reference
    document.querySelectorAll(".gesture-ref").forEach(el => {
      el.classList.toggle("active-gesture", parseInt(el.dataset.count) === Math.min(display, 5));
    });

    log(`Gesture: ${GESTURE_NAMES[display] || display + " fingers"}`);
  }

  // Finger indicators
  for (let i = 0; i < 5; i++) {
    document.getElementById("f" + i).classList.toggle("active", allRaised[i]);
  }

  // Stats
  statHands.textContent = numHands;

  // History
  updateChart(display);
}

// ---- MediaPipe Results Callback ----
function onResults(results) {
  const W = canvasEl.width  = videoEl.videoWidth  || 640;
  const H = canvasEl.height = videoEl.videoHeight || 480;
  ctx.clearRect(0, 0, W, H);

  // FPS
  fpsFrames++;
  const now = Date.now();
  if (now - fpsLast >= 1000) {
    statFPS.textContent = fpsFrames;
    fpsFrames = 0;
    fpsLast = now;
  }

  const multiLandmarks = results.multiHandLandmarks;
  if (!multiLandmarks || multiLandmarks.length === 0) {
    statHands.textContent = 0;
    bigCount.textContent = "0";
    gestureName.textContent = "No hand in frame — show your hand!";
    for (let i = 0; i < 5; i++) document.getElementById("f" + i).classList.remove("active");
    updateChart(0);
    return;
  }

  let totalFingers = 0;
  const combinedRaised = [false, false, false, false, false];

  multiLandmarks.forEach((landmarks) => {
    const { count, raised } = countFingers(landmarks);
    totalFingers += count;
    raised.forEach((v, i) => { if (v) combinedRaised[i] = true; });
    drawHand(landmarks, raised, W, H);
  });

  updateUI(totalFingers, combinedRaised, multiLandmarks.length);
}

// ---- Start / Stop Camera ----
async function toggleCamera() {
  if (isRunning) {
    stopCamera();
  } else {
    await startCamera();
  }
}

async function startCamera() {
  startBtn.textContent = "⏳ Loading AI...";
  startBtn.disabled = true;
  log("Loading MediaPipe Hands model...");

  try {
    // Init MediaPipe Hands
    handsModel = new Hands({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    handsModel.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.6
    });

    handsModel.onResults(onResults);

    // Init Camera
    cameraObj = new Camera(videoEl, {
      onFrame: async () => {
        await handsModel.send({ image: videoEl });
      },
      width: 640,
      height: 480
    });

    await cameraObj.start();

    // Update UI
    isRunning = true;
    startBtn.textContent = "⏹ Stop Camera";
    startBtn.className = "stop";
    startBtn.disabled = false;
    statusDot.className = "dot live";
    statusText.textContent = "Live";
    camOverlay.classList.add("hidden");
    log("Camera started! Show your hand to the camera.");

  } catch (err) {
    console.error("Error:", err);
    startBtn.textContent = "▶ Start Camera";
    startBtn.disabled = false;
    log("ERROR: " + err.message + " — Make sure you allowed camera access.");
    alert("Camera error: " + err.message + "\n\nMake sure you allowed camera permission in your browser.");
  }
}

function stopCamera() {
  if (cameraObj) {
    cameraObj.stop();
    cameraObj = null;
  }
  if (handsModel) {
    handsModel.close();
    handsModel = null;
  }

  isRunning = false;
  startBtn.textContent = "▶ Start Camera";
  startBtn.className = "";
  statusDot.className = "dot";
  statusText.textContent = "Camera Off";
  camOverlay.classList.remove("hidden");
  bigCount.textContent = "—";
  gestureName.textContent = "Camera stopped";
  statHands.textContent = "0";
  statFPS.textContent = "0";
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  for (let i = 0; i < 5; i++) document.getElementById("f" + i).classList.remove("active");
  log("Camera stopped.");
}

// ---- Logger ----
function log(msg) {
  const time = new Date().toLocaleTimeString();
  logText.textContent = `[${time}] ${msg}`;
}

// Expose toggleCamera globally (called from HTML onclick)
window.toggleCamera = toggleCamera;

log("Ready. Click 'Start Camera' to begin.");
