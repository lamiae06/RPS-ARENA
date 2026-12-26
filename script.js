"use strict";

/* =========================================================
   1. CONFIGURATION
   ========================================================= */

const CONFIG = {
  // MediaPipe uses a ready-made gesture model.
  // No training URL or custom dataset is needed.
  MIN_CONFIDENCE: 0.55,
  COUNTDOWN_STEP: 800,
};


// MediaPipe gesture names mapped to our game choices
const CHOICES = {
  rock: {
    name: "Rock",
    emoji: "✊",
    beats: "scissors",
    reason: "Rock crushes Scissors."
  },

  paper: {
    name: "Paper",
    emoji: "✋",
    beats: "rock",
    reason: "Paper covers Rock."
  },

  scissors: {
    name: "Scissors",
    emoji: "✌️",
    beats: "paper",
    reason: "Scissors cut Paper."
  },
};

const CHOICE_KEYS = Object.keys(CHOICES);


/* =========================================================
   2. MACHINE LEARNING — MEDIAPIPE
   ========================================================= */

const GestureModel = {

  recognizer: null,
  video: null,
  stream: null,
  isReady: false,
  latestPrediction: null,
  lastPredictionAt: 0,
  lastVideoTime: -1,
  animationFrame: null,


  async connect(_unusedModelUrl, container, onPredictions, onError) {

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Camera access requires HTTPS or http://localhost."
      );
    }

    // Load MediaPipe library
    const {
      FilesetResolver,
      GestureRecognizer
    } = await import(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/vision_bundle.mjs"
    );


    // Load the vision WASM files
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
    );


    // Load the pretrained gesture recognition model
    const recognizer = await GestureRecognizer.createFromOptions(
      vision,
      {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
        },

        runningMode: "VIDEO",
        numHands: 1,

        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.55,
      }
    );


    // Start webcam
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 640 },
        height: { ideal: 480 }
      },
      audio: false,
    });


    const video = document.createElement("video");

    video.autoplay = true;
    video.playsInline = true;
    video.muted = true;

    video.setAttribute("playsinline", "");

    video.style.width = "100%";
    video.style.height = "100%";
    video.style.objectFit = "cover";
    video.style.transform = "scaleX(-1)";

    video.srcObject = stream;


    try {

      await video.play();

    } catch (error) {

      stream.getTracks().forEach(track => track.stop());
      recognizer.close();

      throw error;
    }


    // Display webcam in existing HTML container
    container.replaceChildren(video);


    this.recognizer = recognizer;
    this.video = video;
    this.stream = stream;

    this.latestPrediction = null;
    this.lastPredictionAt = 0;
    this.lastVideoTime = -1;

    this.isReady = true;


    // Continuous prediction loop
    const loop = () => {

      if (!this.isReady) return;

      try {

        if (
          video.readyState >= 2 &&
          video.currentTime !== this.lastVideoTime
        ) {

          this.lastVideoTime = video.currentTime;

          const result = recognizer.recognizeForVideo(
            video,
            performance.now()
          );


          const topGesture = result.gestures?.[0]?.[0];


          // Convert MediaPipe gestures into game choices
          const gestureMap = {

            Closed_Fist: "rock",

            Open_Palm: "paper",

            Victory: "scissors",

          };


          const choice = topGesture
            ? gestureMap[topGesture.categoryName]
            : null;


          if (choice && topGesture.score > 0) {

            const probabilities = {
              rock: 0,
              paper: 0,
              scissors: 0
            };

            probabilities[choice] = topGesture.score;


            this.latestPrediction = {

              choice: choice,

              confidence: topGesture.score,

              probabilities: probabilities,

            };


            this.lastPredictionAt = Date.now();

            onPredictions(this.latestPrediction);

          } else {

            this.latestPrediction = null;

          }

        }


        this.animationFrame = requestAnimationFrame(loop);

      } catch (error) {

        this.stop();

        onError(error);

      }

    };


    this.animationFrame = requestAnimationFrame(loop);

  },


  // Get the latest recognized gesture
  async predict() {

    if (!this.isReady || !this.latestPrediction) {
      return null;
    }

    // Ignore old predictions
    if (Date.now() - this.lastPredictionAt > 500) {
      return null;
    }

    return this.latestPrediction;

  },


  // Stop webcam and release resources
  stop() {

    this.isReady = false;

    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }

    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }

    if (this.recognizer) {
      this.recognizer.close();
    }

    this.animationFrame = null;
    this.stream = null;
    this.video = null;
    this.recognizer = null;
    this.latestPrediction = null;
    this.lastPredictionAt = 0;

  },

};


/* =========================================================
   3. GAME LOGIC
   ========================================================= */

const state = {

  playerScore: 0,
  aiScore: 0,
  history: [],
  isPlaying: false,
  lockedUntil: 0,

};


// Computer chooses randomly
function getAiChoice() {

  return CHOICE_KEYS[
    Math.floor(Math.random() * CHOICE_KEYS.length)
  ];

}


// Determine winner
function getOutcome(player, ai) {

  if (player === ai) {
    return "draw";
  }

  return CHOICES[player].beats === ai
    ? "win"
    : "lose";

}


// Check prediction confidence
function isValidPrediction(prediction) {

  return Boolean(
    prediction &&
    CHOICES[prediction.choice] &&
    prediction.confidence >= CONFIG.MIN_CONFIDENCE
  );

}


/* =========================================================
   4. INTERFACE
   ========================================================= */

const $ = (id) => document.getElementById(id);


const ui = {

  status: $("model-status"),
  statusText: $("model-status-text"),

  playerScore: $("player-score"),
  aiScore: $("ai-score"),
  rounds: $("round-count"),

  resetBtn: $("reset-btn"),

  playerCard: $("player-card"),
  aiCard: $("ai-card"),

  webcamContainer: $("webcam-container"),
  webcamPlaceholder: $("webcam-placeholder"),
  webcamMessage: $("webcam-message"),

  cameraBtn: $("camera-btn"),

  prediction: $("player-prediction"),
  confidence: $("player-confidence"),
  probabilities: $("prediction-results"),

  aiStage: $("ai-stage"),
  aiHand: $("ai-hand"),
  aiChoice: $("ai-choice"),

  countdown: $("countdown"),

  result: $("result"),
  resultTitle: $("result-title"),
  resultText: $("result-text"),

  startBtn: $("start-btn"),

  historyBody: $("history-body"),

};


// Restart CSS animation
function animate(element, className) {

  element.classList.remove(className);

  void element.offsetWidth;

  element.classList.add(className);

}


// Update connection status
function setStatus(status, text) {

  ui.status.dataset.state = status;

  ui.statusText.textContent = text;

}


// Create probability bars
function createProbabilityBars() {

  ui.probabilities.innerHTML = CHOICE_KEYS.map(key => `

    <div class="prob" data-class="${key}">

      <span>
        ${CHOICES[key].emoji} ${CHOICES[key].name}
      </span>

      <div class="prob-track">
        <div class="prob-fill"></div>
      </div>

      <span class="prob-value">0%</span>

    </div>

  `).join("");

}


// Display prediction
function showPrediction(prediction) {

  ui.prediction.textContent =
    CHOICES[prediction.choice].name;

  ui.confidence.textContent =
    Math.round(prediction.confidence * 100) + "%";


  CHOICE_KEYS.forEach(key => {

    const percent =
      Math.round(prediction.probabilities[key] * 100) + "%";


    const row = ui.probabilities.querySelector(
      `[data-class="${key}"]`
    );


    if (!row) return;

    row.querySelector(".prob-fill").style.width = percent;

    row.querySelector(".prob-value").textContent = percent;

  });

}


// Display game result
function showResult(outcome, title, text) {

  ui.result.dataset.outcome = outcome;

  ui.resultTitle.textContent = title;

  ui.resultText.textContent = text;

  animate(ui.result, "show");

}


// Hide choices before a new round
function hideChoices() {

  ui.playerCard.classList.remove("winner");

  ui.aiCard.classList.remove("winner");

  ui.aiStage.classList.remove("revealed", "thinking");

  ui.aiHand.textContent = "?";

  ui.aiChoice.textContent = "Hidden";

}


// Update scoreboard
function updateScoreboard() {

  const values = [

    [ui.playerScore, state.playerScore],

    [ui.aiScore, state.aiScore],

    [ui.rounds, state.history.length],

  ];


  values.forEach(([element, value]) => {

    if (element.textContent !== String(value)) {

      element.textContent = value;

      animate(element, "bump");

    }

  });

}


// Display game history
function renderHistory() {

  if (state.history.length === 0) {

    ui.historyBody.innerHTML = `
      <tr class="empty-row">
        <td colspan="4">No rounds played yet.</td>
      </tr>
    `;

    return;

  }


  const labels = {

    win: "You win",

    lose: "AI wins",

    draw: "Draw"

  };


  const label = key =>
    `${CHOICES[key].emoji} ${CHOICES[key].name}`;


  // Newest round first
  ui.historyBody.innerHTML = state.history.map(
    (round, index) => `

      <tr>

        <td>#${index + 1}</td>

        <td>${label(round.player)}</td>

        <td>${label(round.ai)}</td>

        <td>
          <span class="badge ${round.outcome}">
            ${labels[round.outcome]}
          </span>
        </td>

      </tr>

    `
  ).reverse().join("");

}


/* =========================================================
   5. ROUND FLOW
   ========================================================= */

const wait = ms =>
  new Promise(resolve => setTimeout(resolve, ms));


// Start a new game round
async function playRound() {

  if (state.isPlaying) return;

  if (!GestureModel.isReady) {

    showResult(
      "invalid",
      "Camera not connected",
      "Connect your camera before starting the game."
    );

    return;

  }


  state.isPlaying = true;

  ui.startBtn.disabled = true;

  ui.resetBtn.disabled = true;

  ui.startBtn.textContent = "Get ready...";


  hideChoices();

  ui.aiStage.classList.add("thinking");


  showResult(
    "",
    "Get ready",
    "Show your gesture on SHOOT!"
  );


  // Countdown: 3, 2, 1
  ui.countdown.classList.remove("shoot");


  for (const number of ["3", "2", "1"]) {

    ui.countdown.textContent = number;

    animate(ui.countdown, "tick");

    await wait(CONFIG.COUNTDOWN_STEP);

  }


  // SHOOT!
  ui.countdown.textContent = "SHOOT!";

  ui.countdown.classList.add("shoot");

  animate(ui.countdown, "tick");


  // Computer chooses randomly
  const aiChoice = getAiChoice();


  // Capture the player's latest gesture
  let prediction = null;

  try {

    prediction = await GestureModel.predict();

  } catch (error) {

    console.error("Prediction failed:", error);

  }


  // Reveal both choices
  revealRound(prediction, aiChoice);


  state.isPlaying = false;

  ui.startBtn.disabled = false;

  ui.resetBtn.disabled = false;

  ui.startBtn.textContent = "Play Again";

}


// Reveal choices and calculate winner
function revealRound(prediction, aiChoice) {

  ui.aiStage.classList.remove("thinking");

  ui.aiStage.classList.add("revealed");


  ui.aiHand.textContent = CHOICES[aiChoice].emoji;

  ui.aiChoice.textContent = CHOICES[aiChoice].name;


  // Invalid prediction: no score
  if (!isValidPrediction(prediction)) {

    const reason = GestureModel.isReady

      ? "Your gesture was not clear enough. Try again."

      : "No model is connected, so there is no gesture to compare.";


    ui.prediction.textContent = "—";

    ui.confidence.textContent = "--%";


    showResult(
      "invalid",
      "Not counted",
      reason
    );

    return;

  }


  showPrediction(prediction);

  state.lockedUntil = Date.now() + 2000;


  const player = prediction.choice;

  const outcome = getOutcome(player, aiChoice);


  if (outcome === "win") {

    state.playerScore++;

    ui.playerCard.classList.add("winner");

    showResult(
      outcome,
      "YOU WIN",
      CHOICES[player].reason
    );

  }

  else if (outcome === "lose") {

    state.aiScore++;

    ui.aiCard.classList.add("winner");

    showResult(
      outcome,
      "AI WINS",
      CHOICES[aiChoice].reason
    );

  }

  else {

    showResult(
      outcome,
      "DRAW",
      `You both chose ${CHOICES[player].name}.`
    );

  }


  // Save round
  state.history.push({

    player,

    ai: aiChoice,

    outcome

  });


  updateScoreboard();

  renderHistory();

}


// Reset the game
function resetGame() {

  state.playerScore = 0;

  state.aiScore = 0;

  state.history = [];

  state.lockedUntil = 0;


  updateScoreboard();

  renderHistory();

  hideChoices();


  ui.countdown.textContent = "VS";

  ui.countdown.classList.remove("shoot");


  showResult(
    "",
    "Ready?",
    "Press Start, then show your gesture on SHOOT!"
  );


  ui.startBtn.textContent = "Start Game";

}


/* =========================================================
   6. CONNECT MEDIAPIPE TO THE INTERFACE
   ========================================================= */

async function enableCamera() {

  ui.cameraBtn.disabled = true;

  ui.startBtn.disabled = true;

  ui.cameraBtn.textContent = "Loading...";

  ui.webcamMessage.textContent =
    "Loading MediaPipe and starting camera...";


  setStatus("loading", "Loading Gesture AI");


  const handleError = (error) => {

    console.error("MediaPipe camera/model error:", error);

    GestureModel.stop();


    ui.webcamContainer.replaceChildren();

    ui.webcamPlaceholder.hidden = false;


    ui.webcamMessage.textContent =
      error.name === "NotAllowedError"

        ? "Camera permission was denied. Allow camera access in your browser, then retry."

        : "Could not connect: " + (error.message || "unknown error");


    ui.probabilities.innerHTML =
      '<p class="muted">Waiting for hand gesture...</p>';


    ui.prediction.textContent = "—";

    ui.confidence.textContent = "--%";


    ui.cameraBtn.hidden = false;

    ui.cameraBtn.disabled = false;

    ui.cameraBtn.textContent = "Retry";


    setStatus("offline", "AI Model Not Connected");

  };


  // Update live predictions
  const handlePredictions = (prediction) => {

    const isLocked =
      Date.now() < (state.lockedUntil || 0);


    if (!isLocked && prediction) {

      showPrediction(prediction);

    }

  };


  try {

    createProbabilityBars();


    await GestureModel.connect(
      null,
      ui.webcamContainer,
      handlePredictions,
      handleError
    );


    ui.webcamPlaceholder.hidden = true;

    ui.webcamMessage.textContent =
      "Show Rock, Paper or Scissors to the camera.";


    ui.cameraBtn.hidden = true;


    setStatus("ready", "AI Model Connected");

  }

  catch (error) {

    handleError(error);

  }

  finally {

    if (!state.isPlaying) {

      ui.startBtn.disabled = false;

    }

  }

}


/* =========================================================
   7. EVENT LISTENERS
   ========================================================= */

ui.startBtn.addEventListener(
  "click",
  playRound
);


ui.resetBtn.addEventListener(
  "click",
  resetGame
);


ui.cameraBtn.addEventListener(
  "click",
  enableCamera
);