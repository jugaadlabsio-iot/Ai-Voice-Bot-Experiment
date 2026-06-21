# 🔮 AETHER: Quantum Voice Assistant

![Status](https://img.shields.io/badge/Status-Active-brightgreen) ![Tech](https://img.shields.io/badge/Tech-Vanilla_JS-yellow) ![License](https://img.shields.io/badge/License-MIT-purple)

**AETHER** is a futuristic, highly responsive voice-activated AI assistant built entirely with frontend web technologies. It combines state-of-the-art Large Language Models with premium neural Text-to-Speech (TTS) engines to deliver a human-like conversational experience in English, Hindi, and Marathi.

*(Add a screenshot of the UI here!)*

## 🌟 Key Features

- **🧠 Multi-Language AI Core**: Powered by **Google Gemini**, capable of understanding and generating contextual, empathetic responses in English, Hindi (हिन्दी), and Marathi (मराठी).
- **🗣️ Hyper-Realistic Voices**:
  - **ElevenLabs Integration**: For ultra-realistic, expressive English voices with adjustable stability and similarity.
  - **Sarvam AI Integration**: The best-in-class TTS engine specifically trained on Indian speech data, providing native-sounding pronunciation and code-switching for Hindi and Marathi.
  - **Browser Fallback**: Built-in `window.speechSynthesis` acts as a reliable offline fallback.
- **🎵 Dynamic Visualizer**: A real-time Web Audio API visualizer that reacts to your microphone input and the bot's speech output, changing colors based on system state (Listening, Thinking, Speaking, Error).
- **🎙️ Voice Activation**: Seamless integration with the Web Speech API (`SpeechRecognition`) for continuous voice input. Click the glowing orb or press `Space` to wake the bot.
- **🔒 Secure Local Storage**: API keys for Gemini, ElevenLabs, and Sarvam AI are stored purely in your browser's `localStorage`. No backend server is required!

## 🚀 Getting Started

Since AETHER is a pure frontend application, you don't need `npm` or a complex build step.

### 1. Clone the repository
```bash
git clone https://github.com/jugaadlabsio-iot/Ai-Voice-Bot-Experiment.git
cd Ai-Voice-Bot-Experiment
```

### 2. Serve the application
You must serve the files via a local web server (opening the HTML file directly restricts microphone permissions in modern browsers).
Using Python:
```bash
python -m http.server 8000
```
Or using Node/Vite:
```bash
npx serve .
```

### 3. Open the App
Navigate to `http://localhost:8000` in your browser (Google Chrome is highly recommended for the best `SpeechRecognition` support).

## ⚙️ Configuration & API Keys

To unlock AETHER's full potential, you need to provide API keys via the **System Control** drawer (click the gear icon in the top right):

1. **Gemini API Key**: Required for the conversational brain. Get it from [Google AI Studio](https://aistudio.google.com/).
2. **Sarvam AI Key**: Required for native-quality Hindi and Marathi speech. Get it from the [Sarvam Dashboard](https://dashboard.sarvam.ai/).
3. **ElevenLabs Key**: Required for premium English voices. Get it from [ElevenLabs](https://elevenlabs.io/).

*Note: If no API keys are provided, AETHER gracefully falls back to an offline "Mock Mode" for testing UI components.*

## 🛠️ Architecture Overview

- `index.html` / `style.css`: The futuristic sci-fi UI built with vanilla HTML/CSS, CSS variables, and Lucide icons.
- `app.js`: The central state machine handling Web Audio, Speech Recognition, UI rendering, and coordination.
- `gemini.js`: Wrapper for the Google Gemini REST API.
- `elevenlabs.js`: Wrapper for the ElevenLabs TTS API.
- `sarvam.js`: Wrapper for the Sarvam AI Indian-language TTS API.

## 📄 License
MIT License. Feel free to fork, experiment, and build your own voice agents!
