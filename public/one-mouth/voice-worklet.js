// The voice on the audio thread, for performing live.
import { createVoice } from './voice.js?v=c7faa457';

registerProcessor('mouth-voice', class extends AudioWorkletProcessor {
  constructor() {
    super();
    this.voice = createVoice(sampleRate, 1 + Math.floor(Math.random() * 1e6));
    this.port.onmessage = ({ data }) => {
      if (data.snap !== undefined) this.voice.snap(data.snap);
      else this.voice.set(data.set);
    };
  }

  process(inputs, outputs) {
    this.voice.render(outputs[0][0]);
    return true;
  }
});
