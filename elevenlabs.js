/**
 * AETHER ElevenLabs TTS Client
 * High-quality neural text-to-speech via ElevenLabs API.
 * Uses the multilingual_v2 model for Hindi/Marathi/English support.
 */

const ElevenLabsClient = {
  BASE_URL: 'https://api.elevenlabs.io/v1',
  MODEL_ID: 'eleven_multilingual_v2',

  // Curated default voices (free-tier compatible, multilingual)
  DEFAULT_VOICES: [
    { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', accent: 'American', gender: 'Female' },
    { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie', accent: 'Australian', gender: 'Male' },
    { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', accent: 'British', gender: 'Male' },
    { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica', accent: 'American', gender: 'Female' },
    { id: 'FGY2WhTYpPnrIDTdsKH5', name: 'Laura', accent: 'American', gender: 'Female' },
    { id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Liam', accent: 'American', gender: 'Male' },
    { id: 'pFZP5JQG7iQjIQuC4Bku', name: 'Lily', accent: 'British', gender: 'Female' },
    { id: 'bIHbv24MWmeRgasZH58o', name: 'Will', accent: 'American', gender: 'Male' },
  ],

  /**
   * Fetches available voices from the user's ElevenLabs account.
   * Falls back to curated defaults if the request fails.
   * @param {string} apiKey
   * @returns {Promise<Array>}
   */
  async getVoices(apiKey) {
    if (!apiKey) return this.DEFAULT_VOICES;

    try {
      const res = await fetch(`${this.BASE_URL}/voices`, {
        headers: { 'xi-api-key': apiKey }
      });
      if (!res.ok) throw new Error('Failed to fetch voices');
      const data = await res.json();
      return data.voices.map(v => ({
        id: v.voice_id,
        name: v.name,
        accent: v.labels?.accent || '',
        gender: v.labels?.gender || ''
      }));
    } catch (err) {
      console.warn('ElevenLabs voice fetch failed, using defaults:', err);
      return this.DEFAULT_VOICES;
    }
  },

  /**
   * Synthesize text to speech and return an Audio blob URL.
   * @param {string} apiKey - ElevenLabs API key
   * @param {string} text - Text to speak
   * @param {string} voiceId - ElevenLabs voice ID
   * @param {object} options - Optional voice_settings overrides
   * @returns {Promise<string>} Object URL for the audio blob
   */
  async synthesize(apiKey, text, voiceId, options = {}) {
    if (!apiKey) throw new Error('ElevenLabs API key is required.');
    if (!text || !text.trim()) throw new Error('No text to synthesize.');

    const voiceSettings = {
      stability: options.stability ?? 0.5,
      similarity_boost: options.similarity ?? 0.75,
      style: options.style ?? 0.4,
      use_speaker_boost: true
    };

    const endpoint = `${this.BASE_URL}/text-to-speech/${voiceId}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg'
      },
      body: JSON.stringify({
        text: text,
        model_id: this.MODEL_ID,
        voice_settings: voiceSettings
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const msg = errData.detail?.message || errData.detail || `HTTP ${response.status}`;
      throw new Error(`ElevenLabs TTS error: ${msg}`);
    }

    const audioBlob = await response.blob();
    return URL.createObjectURL(audioBlob);
  }
};
