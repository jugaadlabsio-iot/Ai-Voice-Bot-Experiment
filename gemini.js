/**
 * AETHER Gemini API Client
 * Coordinates client-side interaction with Google Generative Language API.
 */

const GeminiClient = {
  // Configurable model name
  MODEL_NAME: 'gemini-1.5-flash',

  /**
   * Sends a chat prompt to Gemini with system instructions and chat history context.
   * @param {string} apiKey - Google Gemini API Key
   * @param {string} prompt - The new user prompt
   * @param {Array} history - Previous messages in { role: 'user' | 'model', text: string } format
   * @param {string} systemInstruction - Developer system prompt defining bot persona
   * @returns {Promise<string>} The model's response text
   */
  async generateResponse(apiKey, prompt, history = [], systemInstruction = '') {
    if (!apiKey) {
      throw new Error('API key is missing.');
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${this.MODEL_NAME}:generateContent?key=${apiKey}`;

    // Map conversation logs to Gemini's API format
    const contents = [];
    
    // Add history (limiting to last 10 messages to keep context window small & responses fast)
    const recentHistory = history.slice(-10);
    recentHistory.forEach(msg => {
      // Map 'bot' to 'model' for Gemini roles
      const role = msg.role === 'user' ? 'user' : 'model';
      contents.push({
        role: role,
        parts: [{ text: msg.text }]
      });
    });

    // Add current user prompt
    contents.push({
      role: 'user',
      parts: [{ text: prompt }]
    });

    const payload = {
      contents: contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 200,
        topP: 0.95
      }
    };

    // Include system instruction if provided
    if (systemInstruction && systemInstruction.trim().length > 0) {
      payload.systemInstruction = {
        parts: [{ text: systemInstruction }]
      };
    }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error?.message || `HTTP error! status: ${response.status}`;
        throw new Error(errorMessage);
      }

      const responseData = await response.json();
      
      // Extract answer text from response structure
      const candidate = responseData.candidates?.[0];
      const partText = candidate?.content?.parts?.[0]?.text;
      
      if (!partText) {
        throw new Error('No candidate content returned from Gemini API.');
      }

      return partText.trim();
    } catch (error) {
      console.error('Gemini API Error:', error);
      throw error;
    }
  }
};
