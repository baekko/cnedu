// Short, locally synthesised effects. The common game sound switch gates each one.
export function playChaseSound(ctx,event){
 const now=ctx.currentTime;
 function sweep(shape,from,to,seconds,peak,delay=0){
  const src=ctx.createOscillator(),out=ctx.createGain(),at=now+delay;
  src.type=shape;
  src.frequency.setValueAtTime(from,at);
  src.frequency.exponentialRampToValueAtTime(to,at+seconds);
  out.gain.setValueAtTime(0,at);
  out.gain.linearRampToValueAtTime(peak,at+.009);
  out.gain.exponentialRampToValueAtTime(.0001,at+seconds);
  src.connect(out).connect(ctx.destination);
  src.onended=()=>{src.disconnect();out.disconnect();};
  src.start(at);src.stop(at+seconds+.01);
 }
 function crunch(duration,freq,level){
  const sample=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate);
  const y=sample.getChannelData(0);
  for(let j=0;j<y.length;j++)y[j]=(Math.random()*2-1)*(1-j/y.length)**2;
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),out=ctx.createGain();
  src.buffer=sample;f.type='bandpass';f.frequency.value=freq;out.gain.value=level;
  src.connect(f).connect(out).connect(ctx.destination);
  src.onended=()=>{src.disconnect();f.disconnect();out.disconnect();};src.start();
 }
 switch(event.type){
  case 'police-hit':{
   const hard=event.kind==='wall',scuff=['traffic','guard','shove'].includes(event.kind);
   sweep('triangle',184,42,hard?.39:.24,scuff?.084:.16);
   crunch(hard?.34:.16,hard?2080:1100,scuff?.095:.19);
   if(hard)sweep('triangle',1210,340,.24,.038,.045);
   break;
  }
  case 'police-boost':
   sweep('sawtooth',71,240,.73,.022);sweep('triangle',95,314,.68,.03);
   crunch(.63,520,.033);break;
  case 'police-radio':
   crunch(.075,2950,.035);
   for(const delay of [.04,.37]){
    sweep('sine',605,1000,.23,.056,delay);
    sweep('sine',1000,605,.23,.05,delay+.165);
   }
   break;
  case 'police-arrest':
   [392,523,659,784].forEach((note,i)=>sweep('sine',note,note,.34,.055,i*.095));
 }
}
