// Reads text aloud with the device's built-in voice (Web Speech API).
//
// iPhone Safari only lets a page speak if the first speak() call runs directly
// inside a tap. A round comment arrives seconds after the tap that saved the
// round, so call primeSpeech() synchronously in the tap handler (before any
// await) and speak() when the text is ready.

export function speechSupported(): boolean {
  return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

/** English voices on this device. Can be empty until 'voiceschanged' fires. */
export function getVoices(): SpeechSynthesisVoice[] {
  if (!speechSupported()) return [];
  return speechSynthesis.getVoices()
    .filter(v => /^en\b/i.test(v.lang.replace('_', '-')))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Unlock speech for later. Must run synchronously inside a tap or key press. */
export function primeSpeech(): void {
  if (!speechSupported() || speechSynthesis.speaking) return;
  const silent = new SpeechSynthesisUtterance(' ');
  silent.volume = 0;
  speechSynthesis.speak(silent);
}

// Held so the browser can't garbage-collect the utterance mid-sentence.
let current: SpeechSynthesisUtterance | null = null;

/** Speak `text`, replacing anything still being read. An empty or unknown
 *  voiceURI uses the device's default English voice. */
export function speak(text: string, voiceURI: string, onBlocked?: () => void): void {
  if (!speechSupported()) return;
  if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const voice = getVoices().find(v => v.voiceURI === voiceURI);
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang ?? 'en-US';
  utterance.onerror = e => {
    if (e.error === 'canceled' || e.error === 'interrupted') return;
    console.warn('[speech] Could not speak:', e.error);
    if (e.error === 'not-allowed') onBlocked?.();
  };
  current = utterance;
  speechSynthesis.speak(current);
}
