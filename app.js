/**
 * AETHER Voice Assistant Main Application Logic
 * Integrates Web Speech APIs, Web Audio visualizer, state machines, and UI controllers.
 */

// State definitions
const AppState = {
  IDLE: 'idle',
  LISTENING: 'listening',
  THINKING: 'thinking',
  SPEAKING: 'speaking',
  ERROR: 'error'
};

class AetherApp {
  constructor() {
    this.currentState = AppState.IDLE;
    this.apiKey = localStorage.getItem('aether_api_key') || '';
    this.systemPrompt = localStorage.getItem('aether_system_prompt') || 
      "You are AETHER, a friendly and highly empathetic AI assistant. Respond in a warm, natural, and conversational manner as if speaking to a close friend. Keep your answers brief (1-3 sentences), engaging, and clear for natural voice playback.";
    this.vocalFeedback = localStorage.getItem('aether_vocal_feedback') !== 'false';
    this.language = localStorage.getItem('aether_language') || 'en-US';
    this.persona = localStorage.getItem('aether_persona') || 'human';
    this.ttsProvider = localStorage.getItem('aether_tts_provider') || 'browser';
    this.elApiKey = localStorage.getItem('aether_el_api_key') || '';
    this.elVoiceId = localStorage.getItem('aether_el_voice_id') || 'EXAVITQu4vr4xnSDxMaL';
    this.elStability = parseFloat(localStorage.getItem('aether_el_stability')) || 0.5;
    this.sarvamApiKey = localStorage.getItem('aether_sarvam_api_key') || '';
    this.savedVoiceURI = localStorage.getItem('aether_voice_uri') || '';
    this.pitch = parseFloat(localStorage.getItem('aether_pitch')) || 1.0;
    this.rate = parseFloat(localStorage.getItem('aether_rate')) || 1.0;
    
    // Active ElevenLabs audio element (for stopping playback)
    this.elAudio = null;
    
    // Conversation history
    this.chatHistory = [];

    // Web Speech API Objects
    this.recognition = null;
    this.speechSynth = window.speechSynthesis;
    this.voices = [];
    this.isListeningActive = false;

    // Web Audio visualizer variables
    this.audioCtx = null;
    this.analyser = null;
    this.dataArray = null;
    this.microphoneStream = null;
    
    // DOM Element References
    this.dom = {
      orb: document.getElementById('voice-orb'),
      orbMicIcon: document.getElementById('orb-mic-icon'),
      orbCaption: document.getElementById('orb-caption'),
      statusPill: document.getElementById('status-pill'),
      statusText: document.getElementById('status-text'),
      canvas: document.getElementById('visualizer-canvas'),
      transcriptViewport: document.getElementById('transcript-viewport'),
      textInput: document.getElementById('text-input'),
      sendTextBtn: document.getElementById('send-text-btn'),
      clearLogBtn: document.getElementById('clear-log-btn'),
      settingsDrawer: document.getElementById('settings-drawer'),
      drawerOverlay: document.getElementById('drawer-overlay'),
      toggleSettingsBtn: document.getElementById('toggle-settings-btn'),
      closeSettingsBtn: document.getElementById('close-settings-btn'),
      apiKeyInput: document.getElementById('api-key-input'),
      toggleKeyVisibility: document.getElementById('toggle-key-visibility'),
      langSelect: document.getElementById('lang-select'),
      personaSelect: document.getElementById('persona-select'),
      ttsProvider: document.getElementById('tts-provider'),
      elControls: document.getElementById('elevenlabs-controls'),
      browserTtsControls: document.getElementById('browser-tts-controls'),
      sarvamControls: document.getElementById('sarvam-controls'),
      sarvamKeyInput: document.getElementById('sarvam-key'),
      toggleSarvamKeyVisibility: document.getElementById('toggle-sarvam-key-visibility'),
      elKeyInput: document.getElementById('elevenlabs-key'),
      toggleElKeyVisibility: document.getElementById('toggle-el-key-visibility'),
      elVoiceSelect: document.getElementById('el-voice-select'),
      elStability: document.getElementById('el-stability'),
      elStabilityVal: document.getElementById('el-stability-val'),
      voiceSelect: document.getElementById('voice-select'),
      voicePitch: document.getElementById('voice-pitch'),
      pitchVal: document.getElementById('pitch-val'),
      voiceRate: document.getElementById('voice-rate'),
      rateVal: document.getElementById('rate-val'),
      vocalFeedbackToggle: document.getElementById('vocal-feedback-toggle'),
      systemPrompt: document.getElementById('system-prompt'),
      resetSettingsBtn: document.getElementById('reset-settings-btn')
    };

    // Canvas rendering context
    this.canvasCtx = this.dom.canvas.getContext('2d');
    
    this.init();
  }

  init() {
    this.initUI();
    this.initSpeechRecognition();
    this.initSpeechSynthesis();
    this.initVisualizer();
    this.transitionTo(AppState.IDLE);
    
    // Start Visualizer render loop
    this.animateVisualizer();
  }

  // Set up event handlers and fill settings from storage
  initUI() {
    // Fill controls with stored values
    this.dom.apiKeyInput.value = this.apiKey;
    this.dom.langSelect.value = this.language;
    this.dom.personaSelect.value = this.persona;
    this.dom.ttsProvider.value = this.ttsProvider;
    this.dom.elKeyInput.value = this.elApiKey;
    this.dom.elVoiceSelect.value = this.elVoiceId;
    this.dom.elStability.value = this.elStability;
    this.dom.elStabilityVal.textContent = this.elStability.toFixed(2);
    this.dom.sarvamKeyInput.value = this.sarvamApiKey;
    this.updateTtsProviderUI();
    this.dom.voicePitch.value = this.pitch;
    this.dom.pitchVal.textContent = this.pitch.toFixed(1);
    this.dom.voiceRate.value = this.rate;
    this.dom.rateVal.textContent = this.rate.toFixed(1);
    this.dom.vocalFeedbackToggle.checked = this.vocalFeedback;
    this.dom.systemPrompt.value = this.systemPrompt;

    // Toggle Settings Drawer
    const openDrawer = () => {
      this.dom.settingsDrawer.classList.add('open');
      this.dom.drawerOverlay.classList.add('open');
    };
    const closeDrawer = () => {
      this.dom.settingsDrawer.classList.remove('open');
      this.dom.drawerOverlay.classList.remove('open');
    };

    this.dom.toggleSettingsBtn.addEventListener('click', openDrawer);
    this.dom.closeSettingsBtn.addEventListener('click', closeDrawer);
    this.dom.drawerOverlay.addEventListener('click', closeDrawer);

    // Save inputs automatically on change
    this.dom.apiKeyInput.addEventListener('input', (e) => {
      this.apiKey = e.target.value.trim();
      localStorage.setItem('aether_api_key', this.apiKey);
    });

    this.dom.toggleKeyVisibility.addEventListener('click', () => {
      const type = this.dom.apiKeyInput.type === 'password' ? 'text' : 'password';
      this.dom.apiKeyInput.type = type;
      const eyeIcon = this.dom.toggleKeyVisibility.querySelector('i');
      if (type === 'text') {
        eyeIcon.setAttribute('data-lucide', 'eye-off');
      } else {
        eyeIcon.setAttribute('data-lucide', 'eye');
      }
      lucide.createIcons();
    });

    this.dom.voicePitch.addEventListener('input', (e) => {
      this.pitch = parseFloat(e.target.value);
      this.dom.pitchVal.textContent = this.pitch.toFixed(1);
      localStorage.setItem('aether_pitch', this.pitch);
    });

    this.dom.voiceRate.addEventListener('input', (e) => {
      this.rate = parseFloat(e.target.value);
      this.dom.rateVal.textContent = this.rate.toFixed(1);
      localStorage.setItem('aether_rate', this.rate);
    });

    // TTS Provider toggle
    this.dom.ttsProvider.addEventListener('change', (e) => {
      this.ttsProvider = e.target.value;
      localStorage.setItem('aether_tts_provider', this.ttsProvider);
      this.updateTtsProviderUI();
    });

    // ElevenLabs settings
    this.dom.elKeyInput.addEventListener('input', (e) => {
      this.elApiKey = e.target.value.trim();
      localStorage.setItem('aether_el_api_key', this.elApiKey);
    });

    this.dom.toggleElKeyVisibility.addEventListener('click', () => {
      const type = this.dom.elKeyInput.type === 'password' ? 'text' : 'password';
      this.dom.elKeyInput.type = type;
      const icon = this.dom.toggleElKeyVisibility.querySelector('i');
      icon.setAttribute('data-lucide', type === 'text' ? 'eye-off' : 'eye');
      lucide.createIcons();
    });

    // Sarvam settings
    this.dom.sarvamKeyInput.addEventListener('input', (e) => {
      this.sarvamApiKey = e.target.value.trim();
      localStorage.setItem('aether_sarvam_api_key', this.sarvamApiKey);
    });

    this.dom.toggleSarvamKeyVisibility.addEventListener('click', () => {
      const type = this.dom.sarvamKeyInput.type === 'password' ? 'text' : 'password';
      this.dom.sarvamKeyInput.type = type;
      const icon = this.dom.toggleSarvamKeyVisibility.querySelector('i');
      icon.setAttribute('data-lucide', type === 'text' ? 'eye-off' : 'eye');
      lucide.createIcons();
    });

    this.dom.elVoiceSelect.addEventListener('change', (e) => {
      this.elVoiceId = e.target.value;
      localStorage.setItem('aether_el_voice_id', this.elVoiceId);
    });

    this.dom.elStability.addEventListener('input', (e) => {
      this.elStability = parseFloat(e.target.value);
      this.dom.elStabilityVal.textContent = this.elStability.toFixed(2);
      localStorage.setItem('aether_el_stability', this.elStability);
    });

    this.dom.vocalFeedbackToggle.addEventListener('change', (e) => {
      this.vocalFeedback = e.target.checked;
      localStorage.setItem('aether_vocal_feedback', this.vocalFeedback);
    });

    this.dom.personaSelect.addEventListener('change', (e) => {
      this.persona = e.target.value;
      localStorage.setItem('aether_persona', this.persona);
      if (this.persona === 'human') {
        this.systemPrompt = "You are AETHER, a friendly and highly empathetic AI assistant. Respond in a warm, natural, and conversational manner as if speaking to a close friend. Keep your answers brief (1-3 sentences), engaging, and clear for natural voice playback.";
      } else {
        this.systemPrompt = "You are AETHER, an ultra-advanced quantum AI assistant. Respond with brief, direct, and slightly futuristic or cybernetic phrasing. Keep answers short (1-3 sentences) suitable for natural verbal communication.";
      }
      this.dom.systemPrompt.value = this.systemPrompt;
      localStorage.setItem('aether_system_prompt', this.systemPrompt);
    });

    this.dom.langSelect.addEventListener('change', (e) => {
      this.language = e.target.value;
      localStorage.setItem('aether_language', this.language);
      if (this.recognition) {
        this.recognition.lang = this.language;
      }
      this.filterVoicesByLanguage();
    });

    this.dom.systemPrompt.addEventListener('input', (e) => {
      this.systemPrompt = e.target.value;
      localStorage.setItem('aether_system_prompt', this.systemPrompt);
    });

    // Reset settings
    this.dom.resetSettingsBtn.addEventListener('click', () => {
      if (confirm('Restore AETHER system settings to default?')) {
        localStorage.clear();
        location.reload();
      }
    });

    // Orb Click (Wake Bot / Trigger Listening)
    this.dom.orb.addEventListener('click', () => {
      this.triggerWake();
    });

    // Spacebar Key Trigger (Wake Bot)
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && document.activeElement !== this.dom.textInput && document.activeElement !== this.dom.systemPrompt && document.activeElement !== this.dom.apiKeyInput) {
        e.preventDefault();
        this.triggerWake();
      }
    });

    // Text messaging fallback
    const handleSendText = () => {
      const text = this.dom.textInput.value.trim();
      if (!text) return;
      
      this.dom.textInput.value = '';
      this.handleUserUtterance(text);
    };

    this.dom.sendTextBtn.addEventListener('click', handleSendText);
    this.dom.textInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        handleSendText();
      }
    });

    // Clear history logs
    this.dom.clearLogBtn.addEventListener('click', () => {
      this.chatHistory = [];
      this.dom.transcriptViewport.innerHTML = `
        <div class="message system-msg">
          <div class="msg-meta">AETHER CORE [REBOOTED]</div>
          <div class="msg-content">Logs flushed. System initialized and awaiting input.</div>
        </div>
      `;
    });
  }

  // Initialize Speech Recognition module
  initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.appendMessage('system', 'WARNING', 'Web Speech Recognition is not supported by your browser. Please type prompts manually below.');
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.recognition.lang = this.language;

    this.recognition.onstart = () => {
      this.isListeningActive = true;
      this.transitionTo(AppState.LISTENING);
    };

    this.recognition.onresult = (event) => {
      const result = event.results[0][0].transcript;
      if (result && result.trim()) {
        this.handleUserUtterance(result);
      }
    };

    this.recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      if (event.error === 'not-allowed') {
        this.appendMessage('system', 'SECURITY ALERT', 'Microphone permission denied. Enable microphone access in your browser settings.');
      }
      this.transitionTo(AppState.ERROR);
      setTimeout(() => this.transitionTo(AppState.IDLE), 2500);
    };

    this.recognition.onend = () => {
      this.isListeningActive = false;
      // If we are not currently processing/thinking or speaking, return to idle
      if (this.currentState === AppState.LISTENING) {
        this.transitionTo(AppState.IDLE);
      }
    };
  }

  // Initialize Speech Synthesis Voices
  initSpeechSynthesis() {
    if (!this.speechSynth) return;

    const loadVoices = () => {
      this.voices = this.speechSynth.getVoices();
      this.filterVoicesByLanguage();
    };

    loadVoices();
    if (this.speechSynth.onvoiceschanged !== undefined) {
      this.speechSynth.onvoiceschanged = loadVoices;
    }

    this.dom.voiceSelect.addEventListener('change', (e) => {
      this.savedVoiceURI = e.target.value;
      localStorage.setItem('aether_voice_uri', this.savedVoiceURI);
    });
  }

  // Filter and populate voices corresponding to selected language prefix
  filterVoicesByLanguage() {
    if (!this.speechSynth || !this.voices.length) return;

    const langPrefix = this.language.split('-')[0];
    let filteredVoices = this.voices.filter(v => v.lang.startsWith(langPrefix));

    if (filteredVoices.length === 0) {
      filteredVoices = this.voices;
    }

    this.dom.voiceSelect.innerHTML = '';
    filteredVoices.forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.voiceURI;
      option.textContent = `${voice.name} (${voice.lang})`;
      if (voice.voiceURI === this.savedVoiceURI) {
        option.selected = true;
      }
      this.dom.voiceSelect.appendChild(option);
    });

    const activeOption = this.dom.voiceSelect.value;
    if (activeOption) {
      this.savedVoiceURI = activeOption;
      localStorage.setItem('aether_voice_uri', this.savedVoiceURI);
    }
  }

  // Request Mic access and hook up Audio Nodes for real-time visualizer
  async initVisualizer() {
    // Setup canvas size
    const resizeCanvas = () => {
      this.dom.canvas.width = this.dom.canvas.parentElement.clientWidth;
      this.dom.canvas.height = this.dom.canvas.parentElement.clientHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
  }

  async setupAudioContext() {
    if (this.audioCtx) return true;

    try {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);

      // Access Mic Stream
      this.microphoneStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const source = this.audioCtx.createMediaStreamSource(this.microphoneStream);
      source.connect(this.analyser);
      return true;
    } catch (err) {
      console.warn('Microphone stream access rejected/failed for visualizer:', err);
      return false;
    }
  }

  // Triggers active speech recognition listening
  async triggerWake() {
    // If speaking, stop speaking immediately and listen
    if (this.currentState === AppState.SPEAKING) {
      this.speechSynth.cancel();
      if (this.elAudio) {
        this.elAudio.pause();
        this.elAudio = null;
      }
      this.transitionTo(AppState.IDLE);
    }

    if (this.isListeningActive) {
      this.recognition.stop();
      return;
    }

    // Initialize audio context for visualizer on click (browser security rules)
    await this.setupAudioContext();

    if (this.recognition) {
      try {
        this.recognition.start();
      } catch (err) {
        console.warn('Recognition start skipped (already running):', err);
      }
    } else {
      this.appendMessage('system', 'SYS ERROR', 'Microphone module unavailable. Type using transmission console.');
    }
  }

  // Main coordinator when the user provides input
  async handleUserUtterance(text) {
    this.appendMessage('user', 'OPERATOR', text);
    this.chatHistory.push({ role: 'user', text: text });
    
    // Stop recording/listening while generating answers
    if (this.recognition) {
      this.recognition.stop();
    }

    this.transitionTo(AppState.THINKING);

    try {
      let reply = '';
      if (this.apiKey) {
        let langDirective = "";
        if (this.language === 'hi-IN') {
          langDirective = "\nIMPORTANT: The user is speaking in Hindi. You MUST respond in high-quality, friendly, natural, and conversational Hindi (हिन्दी) script. Avoid direct, literal, or robotic translations. Speak like a helpful human assistant. Keep response short (1-3 sentences) and warm.";
        } else if (this.language === 'mr-IN') {
          langDirective = "\nIMPORTANT: The user is speaking in Marathi. You MUST respond in native, high-quality, natural, and conversational Marathi (मराठी) script. Use polite pronouns (like 'आपण', 'तुम्ही') and natural syntax. Avoid literal, stiff, or robotic word-for-word translations. Sound warm, empathetic, and human. Keep response short (1-3 sentences).";
        } else {
          langDirective = "\nIMPORTANT: Respond in a friendly, warm, conversational, and natural human-like voice. Avoid clinical or overly structured language. Keep response short (1-3 sentences).";
        }
        
        // Send request to Gemini API
        reply = await GeminiClient.generateResponse(
          this.apiKey, 
          text, 
          this.chatHistory, 
          this.systemPrompt + langDirective
        );
      } else {
        // Run local simulated intelligence model response
        reply = await this.getMockResponse(text);
      }

      this.appendMessage('bot', 'AETHER', reply);
      this.chatHistory.push({ role: 'bot', text: reply });

      if (this.vocalFeedback) {
        this.speakText(reply);
      } else {
        this.transitionTo(AppState.IDLE);
      }
    } catch (err) {
      this.appendMessage('system', 'SYS WARNING', `Neural link processing failed: ${err.message}`);
      this.transitionTo(AppState.ERROR);
      setTimeout(() => this.transitionTo(AppState.IDLE), 3000);
    }
  }

  // Synthesize bot vocal responses — routes to ElevenLabs or Browser TTS
  async speakText(text) {
    // Remove markdown symbols for cleaner voice playback
    const cleanText = text.replace(/[*#_`~]/g, '');

    if (this.ttsProvider === 'elevenlabs' && this.elApiKey) {
      await this.speakWithElevenLabs(cleanText);
    } else if (this.ttsProvider === 'sarvam' && this.sarvamApiKey) {
      await this.speakWithSarvam(cleanText);
    } else {
      this.speakWithBrowser(cleanText);
    }
  }

  // Sarvam AI TTS
  async speakWithSarvam(text) {
    this.transitionTo(AppState.SPEAKING);

    try {
      let sarvamLang = 'hi-IN'; // default
      if (this.language === 'mr-IN') {
        sarvamLang = 'mr-IN';
      } else if (this.language === 'hi-IN') {
        sarvamLang = 'hi-IN';
      } else if (this.language === 'en-US') {
        sarvamLang = 'en-IN';
      }

      const audioUrl = await SarvamClient.synthesize(
        this.sarvamApiKey,
        text,
        sarvamLang,
        'meera'
      );

      this.elAudio = new Audio(audioUrl);
      
      this.elAudio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        this.elAudio = null;
        this.transitionTo(AppState.IDLE);
      };

      this.elAudio.onerror = (e) => {
        console.error('Sarvam audio playback error:', e);
        URL.revokeObjectURL(audioUrl);
        this.elAudio = null;
        this.transitionTo(AppState.IDLE);
      };

      await this.elAudio.play();
    } catch (err) {
      console.error('Sarvam TTS failed:', err);
      this.appendMessage('system', 'TTS WARNING', `Sarvam synthesis failed: ${err.message}. Falling back to browser voice.`);
      this.speakWithBrowser(text);
    }
  }

  // ElevenLabs neural TTS (human-quality)
  async speakWithElevenLabs(text) {
    this.transitionTo(AppState.SPEAKING);

    try {
      const audioUrl = await ElevenLabsClient.synthesize(
        this.elApiKey,
        text,
        this.elVoiceId,
        { stability: this.elStability, similarity: 0.75, style: 0.4 }
      );

      this.elAudio = new Audio(audioUrl);
      
      this.elAudio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        this.elAudio = null;
        this.transitionTo(AppState.IDLE);
      };

      this.elAudio.onerror = (e) => {
        console.error('ElevenLabs audio playback error:', e);
        URL.revokeObjectURL(audioUrl);
        this.elAudio = null;
        this.transitionTo(AppState.IDLE);
      };

      await this.elAudio.play();
    } catch (err) {
      console.error('ElevenLabs TTS failed:', err);
      this.appendMessage('system', 'TTS WARNING', `ElevenLabs synthesis failed: ${err.message}. Falling back to browser voice.`);
      // Fallback to browser TTS
      this.speakWithBrowser(text);
    }
  }

  // Browser built-in SpeechSynthesis (basic quality)
  speakWithBrowser(text) {
    if (!this.speechSynth) {
      this.transitionTo(AppState.IDLE);
      return;
    }

    // Cancel active synthesis first
    this.speechSynth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Critical: set language so the browser knows how to pronounce Devanagari/other scripts
    utterance.lang = this.language;
    utterance.pitch = this.pitch;
    utterance.rate = this.rate;

    // Try to find a voice that matches the selected language
    const langPrefix = this.language.split('-')[0];
    let voiceToUse = null;

    // First try the user's saved voice
    if (this.savedVoiceURI) {
      voiceToUse = this.voices.find(v => v.voiceURI === this.savedVoiceURI);
    }

    // If no saved voice or it doesn't match current language, find a native one
    if (!voiceToUse || !voiceToUse.lang.startsWith(langPrefix)) {
      const nativeVoice = this.voices.find(v => v.lang.startsWith(langPrefix));
      if (nativeVoice) {
        voiceToUse = nativeVoice;
      } else {
        voiceToUse = null; // Clear the incorrect voice so the alert triggers
      }
    }

    // If still no matching voice found for non-English languages, warn user
    if (!voiceToUse && this.language !== 'en-US') {
      const langName = this.language === 'hi-IN' ? 'Hindi' : this.language === 'mr-IN' ? 'Marathi' : this.language;
      this.appendMessage('system', 'VOICE ALERT', 
        `No ${langName} voice found on this device. For human-quality ${langName} speech, switch to ElevenLabs in settings. Browser will attempt to read the text with available voices.`);
      // Fall back to any Google voice or first available
      voiceToUse = this.voices.find(v => v.name.includes('Google')) || this.voices[0];
    }

    if (voiceToUse) {
      utterance.voice = voiceToUse;
    }

    utterance.onstart = () => {
      this.transitionTo(AppState.SPEAKING);
    };

    utterance.onend = () => {
      this.transitionTo(AppState.IDLE);
    };

    utterance.onerror = (e) => {
      console.error('Browser synthesis error:', e);
      if (this.language !== 'en-US') {
        this.appendMessage('system', 'VOICE ERROR', 
          `Browser cannot speak ${this.language === 'mr-IN' ? 'Marathi' : 'Hindi'} text. Switch TTS Provider to ElevenLabs for full language support.`);
      }
      this.transitionTo(AppState.IDLE);
    };

    this.speechSynth.speak(utterance);
  }

  // Toggle visibility of ElevenLabs vs Browser TTS control panels
  updateTtsProviderUI() {
    if (this.ttsProvider === 'elevenlabs') {
      this.dom.elControls.style.display = 'block';
      this.dom.browserTtsControls.style.display = 'none';
      this.dom.sarvamControls.style.display = 'none';
    } else if (this.ttsProvider === 'sarvam') {
      this.dom.elControls.style.display = 'none';
      this.dom.browserTtsControls.style.display = 'none';
      this.dom.sarvamControls.style.display = 'block';
    } else {
      this.dom.elControls.style.display = 'none';
      this.dom.browserTtsControls.style.display = 'block';
      this.dom.sarvamControls.style.display = 'none';
    }
  }

  // State Controller updating visuals and DOM configurations
  transitionTo(state) {
    this.currentState = state;
    
    // Remove all state classes from orb and status indicator
    this.dom.orb.className = 'orb-container';
    this.dom.statusPill.className = 'status-pill';

    // Apply specific classes and metadata based on state
    switch (state) {
      case AppState.IDLE:
        this.dom.orb.classList.add('orb-idle');
        this.dom.statusPill.classList.add('status-idle');
        this.dom.statusText.textContent = 'SYSTEM READY';
        this.dom.orbCaption.textContent = 'Click core or press Space to wake';
        this.dom.orbMicIcon.setAttribute('data-lucide', 'mic');
        break;
        
      case AppState.LISTENING:
        this.dom.orb.classList.add('orb-listening');
        this.dom.statusPill.classList.add('status-listening');
        this.dom.statusText.textContent = 'LISTENING...';
        this.dom.orbCaption.textContent = 'Receiving operator vocal input';
        this.dom.orbMicIcon.setAttribute('data-lucide', 'mic-2');
        break;
        
      case AppState.THINKING:
        this.dom.orb.classList.add('orb-thinking');
        this.dom.statusPill.classList.add('status-thinking');
        this.dom.statusText.textContent = 'THINKING...';
        this.dom.orbCaption.textContent = 'Processing neural networks';
        this.dom.orbMicIcon.setAttribute('data-lucide', 'cpu');
        break;
        
      case AppState.SPEAKING:
        this.dom.orb.classList.add('orb-speaking');
        this.dom.statusPill.classList.add('status-speaking');
        this.dom.statusText.textContent = 'SPEAKING';
        this.dom.orbCaption.textContent = 'Transmitting vocal output';
        this.dom.orbMicIcon.setAttribute('data-lucide', 'volume-2');
        break;
        
      case AppState.ERROR:
        this.dom.orb.classList.add('orb-error');
        this.dom.statusPill.classList.add('status-error');
        this.dom.statusText.textContent = 'SYS FAULT';
        this.dom.orbCaption.textContent = 'System connection disrupted';
        this.dom.orbMicIcon.setAttribute('data-lucide', 'shield-alert');
        break;
    }

    lucide.createIcons();
  }

  // Appends a styled bubble card to the chat logs
  appendMessage(sender, senderLabel, text) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message');
    
    if (sender === 'user') {
      msgDiv.classList.add('user-msg');
    } else if (sender === 'bot') {
      msgDiv.classList.add('bot-msg');
    } else {
      msgDiv.classList.add('system-msg');
    }

    const metaDiv = document.createElement('div');
    metaDiv.classList.add('msg-meta');
    
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    metaDiv.textContent = `${senderLabel} // ${time}`;
    
    const contentDiv = document.createElement('div');
    contentDiv.classList.add('msg-content');
    contentDiv.textContent = text;

    msgDiv.appendChild(metaDiv);
    msgDiv.appendChild(contentDiv);
    
    this.dom.transcriptViewport.appendChild(msgDiv);
    
    // Auto scroll to bottom
    this.dom.transcriptViewport.scrollTop = this.dom.transcriptViewport.scrollHeight;
  }

  // Simulated AI response engine (offline fallback)
  getMockResponse(userInput) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const text = userInput.toLowerCase();
        
        // Hindi localized mock response
        if (this.language === 'hi-IN') {
          if (text.includes('hello') || text.includes('hi') || text.includes('hey') || text.includes('नमस्ते')) {
            resolve("नमस्ते! मैं एथर हूँ। कहिए, आज मैं आपकी क्या सहायता कर सकता हूँ?");
          } else if (text.includes('तुम कौन हो') || text.includes('तुम्हारा नाम') || text.includes('who are you')) {
            resolve("मैं एथर हूँ, आपका प्यारा एआई साथी। आपसे मिलकर बहुत खुशी हुई!");
          } else if (text.includes('कुंजी') || text.includes('api key') || text.includes('की')) {
            resolve("मुझसे बात करने के लिए नियंत्रण कक्ष (System Control) में अपनी जेमिनी एपीआई कुंजी दर्ज करें, ताकि हम ढेर सारी बातें कर सकें।");
          } else if (text.includes('समय') || text.includes('time')) {
            const current = new Date().toLocaleTimeString();
            resolve(`अभी समय ${current} हुआ है। और बताइए, कुछ नया?`);
          } else if (text.includes('मदद') || text.includes('help')) {
            resolve("मैं हिंदी, मराठी और अंग्रेजी समझ सकता हूँ। आप बोलकर या लिखकर मुझसे बात कर सकते हैं।");
          } else {
            resolve(`आपका संदेश मिला: "${userInput}"। मुझे पूरी तरह सक्रिय करने के लिए जेमिनी एपीआई कुंजी सेट करें।`);
          }
          return;
        }

        // Marathi localized mock response (Conversational & Warm)
        if (this.language === 'mr-IN') {
          if (text.includes('hello') || text.includes('hi') || text.includes('hey') || text.includes('नमस्कार')) {
            resolve("नमस्कार! मी एथर आहे. सांगा, आज मी आपली काय मदत करू?");
          } else if (text.includes('तू कोण आहेस') || text.includes('तुझे नाव') || text.includes('who are you')) {
            resolve("मी एथर आहे, आपला वैयक्तिक व्हॉईस असिस्टंट. मला तुम्हाला मदत करायला नक्कीच आवडेल!");
          } else if (text.includes('की') || text.includes('api key') || text.includes('कुंज')) {
            resolve("माझ्याशी संवाद सुरू ठेवण्यासाठी, उजवीकडील नियंत्रण पॅनेलमध्ये आपली जेमिनी एपीआय की प्रविष्ट करा.");
          } else if (text.includes('वेळ') || text.includes('time')) {
            const current = new Date().toLocaleTimeString();
            resolve(`आताची वेळ ${current} झाली आहे. अजून काही विचारायचे आहे का?`);
          } else if (text.includes('मदत') || text.includes('help')) {
            resolve("मी मराठी, हिंदी आणि इंग्रजी भाषा सहज समजू आणि बोलू शकतो. आपण माझ्याशी बोलू किंवा लिहू शकता.");
          } else {
            resolve(`आपला संदेश मिळाला: "${userInput}". अधिक सविस्तर उत्तरांसाठी कृपया जेमिनी की सेट करा.`);
          }
          return;
        }

        // English default mock response (Conversational & Warm)
        if (text.includes('hello') || text.includes('hi') || text.includes('hey')) {
          resolve("Hello! AETHER here. How can I help you today?");
        } else if (text.includes('who are you') || text.includes('your name') || text.includes('what are you')) {
          resolve("I'm AETHER, your friendly AI assistant. I'm here to help you coordinate tasks and chat.");
        } else if (text.includes('api key') || text.includes('key')) {
          resolve("To unlock my full capabilities, enter your Gemini API Key in the System Control drawer in the top right.");
        } else if (text.includes('time') || text.includes('date')) {
          const current = new Date().toLocaleTimeString();
          resolve(`It's currently ${current}. Time flies when we're hacking together!`);
        } else if (text.includes('weather')) {
          resolve("I can't check the weather right now, but I hope it's nice and sunny where you are!");
        } else if (text.includes('help') || text.includes('capabilities')) {
          resolve("I can speak and type in English, Hindi, and Marathi. Just click the center orb or type a query down below!");
        } else {
          resolve(`I received your message: "${userInput}". I'm in offline demo mode, but plug in a Gemini key to get full answers!`);
        }
      }, 1000); // 1s simulation delay
    });
  }

  // Draw loop for HTML5 Canvas Audio Visualizer
  animateVisualizer() {
    requestAnimationFrame(() => this.animateVisualizer());

    const width = this.dom.canvas.width;
    const height = this.dom.canvas.height;
    
    // Clear canvas
    this.canvasCtx.clearRect(0, 0, width, height);

    // Dynamic coloring based on system state
    let primaryColor, secondaryColor;
    let waveAmplitudeMultiplier = 1;
    let frequencyMode = false;

    switch (this.currentState) {
      case AppState.LISTENING:
        primaryColor = 'rgba(0, 255, 150, 0.85)';   // Bio Green
        secondaryColor = 'rgba(0, 255, 150, 0.15)';
        frequencyMode = true; // Use mic frequency data
        break;
        
      case AppState.THINKING:
        primaryColor = 'rgba(180, 70, 255, 0.75)';   // Psionic Purple
        secondaryColor = 'rgba(180, 70, 255, 0.1)';
        waveAmplitudeMultiplier = 0.55;
        break;
        
      case AppState.SPEAKING:
        primaryColor = 'rgba(255, 0, 150, 0.85)';    // Cyber Magenta
        secondaryColor = 'rgba(255, 0, 150, 0.12)';
        waveAmplitudeMultiplier = 1.35;
        break;
        
      case AppState.ERROR:
        primaryColor = 'rgba(255, 30, 30, 0.8)';     // Crimson Alert
        secondaryColor = 'rgba(255, 30, 30, 0.08)';
        waveAmplitudeMultiplier = 0.3;
        break;

      case AppState.IDLE:
      default:
        primaryColor = 'rgba(0, 255, 240, 0.35)';    // Cyber Cyan
        secondaryColor = 'rgba(0, 255, 240, 0.04)';
        waveAmplitudeMultiplier = 0.15;
        break;
    }

    if (frequencyMode && this.analyser && this.dataArray) {
      // 1. Render Mic Reactive Waveform (Frequency Bar Visualizer style)
      this.analyser.getByteFrequencyData(this.dataArray);
      
      const barWidth = (width / this.dataArray.length) * 2.2;
      let x = 0;

      for (let i = 0; i < this.dataArray.length; i++) {
        const barHeight = (this.dataArray[i] / 255) * (height * 0.45);
        
        // Draw symmetrical glow bars from the center outwards
        const yTop = (height / 2) - barHeight;
        
        // Gradient styling
        const grad = this.canvasCtx.createLinearGradient(x, yTop, x, height / 2);
        grad.addColorStop(0, primaryColor);
        grad.addColorStop(1, 'rgba(0, 255, 150, 0.01)');
        
        this.canvasCtx.fillStyle = grad;
        this.canvasCtx.fillRect(x, yTop, barWidth - 2, barHeight * 2);
        
        x += barWidth;
      }
    } else {
      // 2. Render Procedural Organic Sine Waves (Idle / Speaking / Thinking)
      const time = Date.now() * 0.0035;
      
      // Draw 3 layers of shifted sine waves
      for (let i = 0; i < 3; i++) {
        this.canvasCtx.beginPath();
        this.canvasCtx.lineWidth = i === 0 ? 2 : 1;
        this.canvasCtx.strokeStyle = i === 0 ? primaryColor : secondaryColor;

        const phaseShift = i * Math.PI * 0.4;
        const frequencyScale = (0.008 + i * 0.003);
        
        for (let x = 0; x < width; x++) {
          // Adjust amplitude based on state and fade near edges to prevent clipping
          const edgeDecay = Math.sin((x / width) * Math.PI);
          
          let proceduralAmp;
          if (this.currentState === AppState.SPEAKING) {
            proceduralAmp = (Math.sin(time * 2.5 + x * 0.005) * 12 + Math.cos(time * 1.5) * 18 + 25) * waveAmplitudeMultiplier;
          } else if (this.currentState === AppState.THINKING) {
            proceduralAmp = (Math.sin(time * 3.5 + x * 0.012) * 8 + 12) * waveAmplitudeMultiplier;
          } else {
            // Idle
            proceduralAmp = (Math.sin(time + x * 0.004) * 6 + 8) * waveAmplitudeMultiplier;
          }
          
          const y = (height / 2) + Math.sin(x * frequencyScale + time + phaseShift) * proceduralAmp * edgeDecay;

          if (x === 0) {
            this.canvasCtx.moveTo(x, y);
          } else {
            this.canvasCtx.lineTo(x, y);
          }
        }
        this.canvasCtx.stroke();
      }
    }
  }
}

// Instantiate App when document loaded
window.addEventListener('DOMContentLoaded', () => {
  window.aether = new AetherApp();
});
