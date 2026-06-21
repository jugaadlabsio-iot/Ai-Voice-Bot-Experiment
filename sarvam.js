/**
 * AETHER Sarvam AI TTS Client
 * High-quality neural text-to-speech for Indian languages via Sarvam AI API.
 */

const SarvamClient = {
  BASE_URL: 'https://api.sarvam.ai/text-to-speech',
  MODEL_ID: 'bulbul:v3',

  /**
   * Synthesize text to speech and return an Audio blob URL.
   * @param {string} apiKey - Sarvam API key
   * @param {string} text - Text to speak
   * @param {string} languageCode - hi-IN, mr-IN, etc.
   * @param {string} speaker - Voice model (default 'meera')
   * @returns {Promise<string>} Object URL for the audio blob
   */
  async synthesize(apiKey, text, languageCode, speaker = 'meera') {
    if (!apiKey) throw new Error('Sarvam API key is required.');
    if (!text || !text.trim()) throw new Error('No text to synthesize.');

    const response = await fetch(this.BASE_URL, {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        inputs: [text],
        target_language_code: languageCode,
        speaker: speaker,
        model: this.MODEL_ID,
        pace: 1.0,
        speech_sample_rate: 24000
      })
    });

    if (!response.ok) {
      let msg = `HTTP ${response.status}`;
      try {
        const errData = await response.json();
        msg = errData.message || errData.error || msg;
      } catch (e) {
        msg = await response.text() || msg;
      }
      throw new Error(`Sarvam TTS error: ${msg}`);
    }

    const data = await response.json();
    
    // Support various response formats
    let audioBase64 = null;
    if (data.audios && data.audios.length > 0) {
      audioBase64 = data.audios[0];
    } else if (data.audio_content) {
      audioBase64 = data.audio_content;
    } else if (data.audio) {
      audioBase64 = data.audio;
    }

    if (!audioBase64) {
      throw new Error('Sarvam API returned an empty audio payload.');
    }

    // Convert base64 to binary data
    const binaryStr = window.atob(audioBase64);
    const len = binaryStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
    }
    
    // Create Blob and URL
    const audioBlob = new Blob([bytes], { type: 'audio/wav' });
    return URL.createObjectURL(audioBlob);
  }
};
