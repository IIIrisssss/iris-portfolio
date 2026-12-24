// One reusable noise buffer. The hammer, key return and moving paper each
// have a different filter and envelope. The first real keystroke unlocks audio.
export function makePressSound() {
  const ctx = new AudioContext();
  const bus = ctx.createGain();
  bus.gain.value = .48;
  bus.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;

  function friction(at:number, length:number, from:number, to:number, gain:number, click=false) {
    const source=ctx.createBufferSource();
    source.buffer=noise;
    const filter=ctx.createBiquadFilter();
    filter.type="bandpass";
    filter.Q.value=click ? 1.7 : .8;
    filter.frequency.setValueAtTime(from,at);
    filter.frequency.exponentialRampToValueAtTime(to,at+length);
    const level=ctx.createGain();
    level.gain.setValueAtTime(0,at);
    level.gain.linearRampToValueAtTime(gain,at+(click ? .0015 : length*.22));
    if (!click) {
      level.gain.linearRampToValueAtTime(gain*.48,at+length*.42);
      level.gain.linearRampToValueAtTime(gain*.77,at+length*.56);
    }
    level.gain.exponentialRampToValueAtTime(.0001,at+length);
    source.connect(filter).connect(level).connect(bus);
    source.start(at, Math.random()*(.96-length), length);
  }

  return {
    play(key:string, eject:boolean) {
      if (ctx.state!=="running") void ctx.resume().catch(()=>{});
      const now=ctx.currentTime;
      const pitch=key==="Space" ? .78 : .94+(key.charCodeAt(0)%9)*.018;
      const thud=ctx.createOscillator();
      const level=ctx.createGain();
      thud.frequency.setValueAtTime(295*pitch,now);
      thud.frequency.exponentialRampToValueAtTime(122*pitch,now+.043);
      level.gain.setValueAtTime(0,now);
      level.gain.linearRampToValueAtTime(.155,now+.002);
      level.gain.exponentialRampToValueAtTime(.0001,now+.06);
      thud.connect(level).connect(bus);
      thud.start(now);
      thud.stop(now+.06);
      friction(now,.037,3600*pitch,1450,.56,true);
      friction(now+.039,.045,1700*pitch,850,.31,true);
      friction(now+.024,.178,1250,3460,.081);
      if (eject) {
        friction(now+.085,.44,2400,670,.136);
        friction(now+.29,.26,920,3050,.08);
      }
    },
    close() { void ctx.close().catch(()=>{}); }
  };
}
