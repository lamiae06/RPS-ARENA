<div align="center">

# RPS ARENA

**Rock. Paper. Scissors**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![MediaPipe](https://img.shields.io/badge/MediaPipe-0097A7?style=for-the-badge&logo=mediapipe&logoColor=white)

<img src="screenshots/rps-arena-gameplay.png" alt="RPS ARENA during a game, showing the score, the AI choice and the game history" width="800">

</div>

## About

RPS ARENA is a browser-based Rock Paper Scissors game in which you play against an AI bot using hand gestures in front of your webcam. A pretrained MediaPipe Gesture Recognizer model reads your gesture in real time. The bot picks its move at random.

## Features

- Real-time webcam feed with a mirrored view
- Recognition of Rock, Paper and Scissors gestures
- Confidence score for each recognized gesture
- 3, 2, 1, SHOOT! countdown before each round
- Random AI opponent
- Automatic comparison of both choices
- Score tracking, round counter and game history
- Score reset
- Responsive gaming interface

## Screenshots

### Initial interface

The starting screen, before the camera is enabled.

<img src="screenshots/rps-arena-home.png" alt="Initial interface with the RPS ARENA logo, the Enable Camera button and an empty game history" width="800">

### Gameplay

A game in progress, with the round result, the score and the history. The prediction panel follows the live gesture, so shortly after a round it can differ from the gesture that was played.

<img src="screenshots/rps-arena-gameplay.png" alt="Gameplay with the prediction, confidence bars, round result and game history" width="800">

## Technologies

| Technology | Role |
|---|---|
| HTML | Page structure |
| CSS | Theme, animations and responsive layout |
| JavaScript | Game logic and interface updates |
| [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/vision/gesture_recognizer) | Gesture recognition with a pretrained model |
| Webcam API (`getUserMedia()`) | Camera access |

## How It Works

1. **Load.** Clicking **Enable Camera** loads the MediaPipe library, its WebAssembly files and the pretrained gesture model, then requests camera access.
2. **Recognize.** Each new video frame is passed to the Gesture Recognizer, which is set to track one hand.
3. **Map.** The top gesture is translated into a game choice. Other gestures are ignored.

   | MediaPipe gesture | Game choice |
   |---|---|
   | `Closed_Fist` | Rock |
   | `Open_Palm` | Paper |
   | `Victory` | Scissors |

4. **Count down.** Clicking **Start Game** (or **Play Again**) runs the countdown.
5. **Capture.** At **SHOOT!**, the game takes your latest gesture, as long as it is no more than 500 ms old, and the bot picks a random choice.
6. **Validate.** The round counts only if the confidence is at least 55%. Otherwise it is marked "Not counted".
7. **Score.** The winner is determined, then the score and history are updated.

Video frames are processed in your browser; the application code does not upload them.


## Project Structure

```text
.
├── index.html                  # Page structure
├── style.css                   # Styling and responsive layout
├── script.js                   # MediaPipe integration and game logic
├── logo.svg                    # Full logo
├── logo-mark.svg               # Header icon and favicon
├── screenshots/
│   ├── rps-arena-home.png
│   └── rps-arena-gameplay.png
└── README.md
```

## Future Improvements

These are ideas and are not implemented yet.

- Add a best-of-three or best-of-five match mode
- Add sound effects with a mute option

## Author

**KABABI LAMIAE**

- GitHub: (https://github.com/lamiae06)
- LinkedIn: ([https://www.linkedin.com/in/lamiae-kababi](https://www.linkedin.com/in/lamiae-kababi-509743322/?lipi=urn%3Ali%3Apage%3Ad_flagship3_feed%3BT25BeOLXRwOSs%2BDN6BfGLg%3D%3D)
