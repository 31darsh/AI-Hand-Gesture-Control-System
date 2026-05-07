# ✋ AI Hand Gesture Counter
### Real-time finger detection using MediaPipe AI + Dashboard

---

## 📁 Project Files

```
hand-gesture-project/
│
├── index.html     ← Main webpage
├── style.css      ← All styling (dark theme dashboard)
├── app.js         ← AI logic + gesture detection
└── README.md      ← This file
```

---

## 🚀 How to Run (3 Easy Ways)

---

### ✅ METHOD 1: VS Code Live Server (Recommended)

1. Install **VS Code**: https://code.visualstudio.com/
2. Open VS Code → Install extension: **Live Server** (by Ritwick Dey)
3. Open the `hand-gesture-project` folder in VS Code
4. Right-click `index.html` → click **"Open with Live Server"**
5. Browser opens at `http://127.0.0.1:5500`
6. Click **"Start Camera"** → Allow camera → Show your hand! ✋

---

### ✅ METHOD 2: Python Simple Server

If you have Python installed:

**Windows:**
```
cd hand-gesture-project
python -m http.server 8000
```

**Mac / Linux:**
```
cd hand-gesture-project
python3 -m http.server 8000
```

Then open: **http://localhost:8000** in your browser.

---

### ✅ METHOD 3: Node.js http-server

If you have Node.js installed:

```
npm install -g http-server
cd hand-gesture-project
http-server -p 8000
```

Then open: **http://localhost:8000**

---

## ⚠️ IMPORTANT: Why You Need a Local Server

> **DO NOT just double-click index.html** to open it as a file!

The browser blocks webcam access on `file://` URLs for security reasons.
You must run it through a local server (`http://localhost:...`).

---

## 🖥️ Browser Requirements

| Browser  | Support |
|----------|---------|
| Chrome   | ✅ Best  |
| Edge     | ✅ Works |
| Firefox  | ✅ Works |
| Safari   | ⚠️ Partial |

---

## 📖 How It Works

1. **MediaPipe Hands AI** (by Google) loads from CDN
2. It detects **21 hand landmarks** on your hand
3. The app checks if each fingertip is raised above its knuckle
4. The count updates in **real-time** on the dashboard

### Finger Detection Logic:
- **Thumb**: Compared on X-axis (horizontal position)
- **Index–Pinky**: Compared on Y-axis (tip above PIP joint = raised)

---

## 🎮 Gesture Reference

| Gesture | Count |
|---------|-------|
| ✊ Fist (closed) | 0 |
| ☝️ One finger | 1 |
| ✌️ Peace sign | 2 |
| 🤟 Three fingers | 3 |
| 🖖 Four fingers | 4 |
| 🖐️ Open palm | 5 |
| 🙌 Both hands open | 10 |

---

## 💡 Tips for Best Detection

- Use **good lighting** (face a window or lamp)
- Keep hand **30–60 cm** from camera
- Show **palm facing the camera**
- Works with **2 hands** simultaneously
- Use **Chrome** for best performance

---

## 🔧 Customization

You can edit `app.js` to:
- Change `maxNumHands: 2` → `1` to track only one hand
- Change `minDetectionConfidence: 0.7` for sensitivity
- Add custom actions in `updateUI()` function (e.g., control music, slides, etc.)

---

## 📦 No Installation Required!

All AI libraries load from CDN automatically.
Just need a browser + camera.

---

Made with ❤️ using MediaPipe Hands + Vanilla JS
