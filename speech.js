// Uppläsning med iPhones inbyggda svenska röst (Web Speech API).
(function () {
  'use strict';
  const synth = window.speechSynthesis;
  let voice = null;

  function pickVoice() {
    if (!synth) return;
    const voices = synth.getVoices().filter(v => /^sv/i.test(v.lang));
    // Föredra en "förbättrad"/högkvalitativ röst om sådan finns
    voice = voices.find(v => /enhanced|premium|förbättrad/i.test(v.name)) ||
            voices.find(v => v.localService) || voices[0] || null;
  }
  if (synth) {
    pickVoice();
    synth.addEventListener && synth.addEventListener('voiceschanged', pickVoice);
  }

  window.Speech = {
    available: !!synth,
    speak(text, rate) {
      if (!synth) return;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'sv-SE';
      if (voice) u.voice = voice;
      u.rate = rate || 0.85;
      synth.speak(u);
    },
    // iOS kräver att första uppläsningen startas av en tryckning
    unlock() {
      if (!synth) return;
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      synth.speak(u);
    },
  };
})();
