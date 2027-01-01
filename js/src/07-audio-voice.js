/* ---- v20: Procedural Ambient Soundscapes (Web Audio API) ---- */
var focusAudioCtx = null;
var focusSoundSources = [];
function playFocusSound(type){
  stopFocusSound();
  if(!type || type === 'none') return;
  try {
    var AudioContext = window.AudioContext || window.webkitAudioContext;
    if(!AudioContext) return;
    if(!focusAudioCtx) focusAudioCtx = new AudioContext();
    if(focusAudioCtx.state === 'suspended') focusAudioCtx.resume();
    var ctx = focusAudioCtx, now = ctx.currentTime;
    // Longer, smoothly looped noise reduces the obvious short-buffer repetition.
    var length = Math.max(4, Math.ceil(ctx.sampleRate * 8));
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate), data = buffer.getChannelData(0);
    var b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
    for(var i=0;i<length;i++){
      var white=Math.random()*2-1;
      b0=.99886*b0+white*.0555179; b1=.99332*b1+white*.0750759;
      b2=.969*b2+white*.153852; b3=.8665*b3+white*.3104856;
      b4=.55*b4+white*.5329522; b5=-.7616*b5-white*.016898;
      var pink=(b0+b1+b2+b3+b4+b5+b6+white*.5362)*.11;
      b6=white*.115926;
      // Slow natural amplitude drift prevents an overly static, synthetic sound.
      var t=i/ctx.sampleRate;
      var drift=.88+.08*Math.sin(2*Math.PI*.071*t)+.04*Math.sin(2*Math.PI*.113*t+.8);
      data[i]=pink*drift;
    }
    var src=ctx.createBufferSource(); src.buffer=buffer; src.loop=true;
    var filter=ctx.createBiquadFilter(), gain=ctx.createGain();
    if(type==='rain'){
      filter.type='lowpass'; filter.frequency.value=1250; filter.Q.value=.55;
      gain.gain.setValueAtTime(.0001,now); gain.gain.exponentialRampToValueAtTime(.11,now+1.2);
    } else if(type==='stream'){
      filter.type='bandpass'; filter.frequency.value=1050; filter.Q.value=.42;
      gain.gain.setValueAtTime(.0001,now); gain.gain.exponentialRampToValueAtTime(.075,now+1.6);
      // A very gentle low-frequency movement suggests flowing water without a loud wobble.
      var lfo=ctx.createOscillator(), lfoGain=ctx.createGain();
      lfo.type='sine'; lfo.frequency.value=.09; lfoGain.gain.value=180;
      lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
      focusSoundSources.push(lfo);
    } else {
      filter.type='lowpass'; filter.frequency.value=type==='white'?4200:2600; filter.Q.value=.25;
      gain.gain.setValueAtTime(.0001,now); gain.gain.exponentialRampToValueAtTime(.055,now+.8);
    }
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination); src.start();
    focusSoundSources.push(src);
    // Keep the audio graph references so stopFocusSound can release all layers.
    focusSoundSources.push(filter,gain);
  } catch(e){ console.warn('[Soundscape]',e); }
}
function stopFocusSound(){
  focusSoundSources.forEach(function(node){
    try { if(node && typeof node.stop==='function') node.stop(); } catch(e){}
    try { if(node && typeof node.disconnect==='function') node.disconnect(); } catch(e){}
  });
  focusSoundSources=[];
  try { if(focusAudioCtx && focusAudioCtx.state === 'running') focusAudioCtx.suspend().catch(function(){}); } catch(e){}
}

function initFocusSound(){
  var sel = $('focusSoundSelect');
  if(!sel) return;
  sel.addEventListener('change', function(){
    if(FOCUS && FOCUS.running){
      playFocusSound(sel.value);
    }
  });
}

/* ---- v20: Malayalam & English Voice Dictation & Read-Aloud ---- */
function initVoiceInput(){
  var btn = $('voiceBtn');
  var lang = $('voiceLang');
  if(!btn||!lang) return;
  var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SpeechRec){
    btn.disabled = true;
    lang.disabled = true;
    btn.setAttribute('aria-disabled','true');
    btn.title = 'Voice recognition is not supported in this browser. Please type your message.';
    return;
  }
  var rec = new SpeechRec();
  rec.continuous = false;
  rec.interimResults = false;
  var isListening = false;
  function setListening(on){
    isListening=on;
    btn.classList.toggle('listening',on);
    btn.setAttribute('aria-label',on?'Stop voice input':'Start voice input');
    btn.title=on?'Stop listening':'Speak your question';
    lang.disabled=on;
  }
  btn.addEventListener('click', function(){
    if(isListening){ rec.stop(); return; }
    try {
      rec.lang = lang.value || 'en-IN';
      rec.start();
      setListening(true);
      var VOICE_LANG_LABELS={'en-IN':'English (India)','ml-IN':'Malayalam','hi-IN':'Hindi'};
      var language=VOICE_LANG_LABELS[rec.lang]||'English (India)';
      toast('Listening in '+language+'. Your browser may process voice online; you can type instead.');
    } catch(e){ setListening(false); console.warn('[Voice]', e); toast('Could not start voice input. Please type your question.'); }
  });
  rec.onresult = function(e){
    var text = e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript;
    if(text){
      var input = $('userInput');
      if(input){
        input.value = (input.value ? input.value + ' ' : '') + text;
        if (typeof fitInput === 'function') fitInput();
        input.focus();
      }
      toast('Voice input: "' + text + '"');
    }
  };
  rec.onerror = function(e){
    setListening(false);
    var message=e&&e.error==='not-allowed'?'Microphone access was blocked. Type your question instead.':e&&e.error==='no-speech'?'No speech was detected. Try again or type your question.':'Voice input failed. Please type your question.';
    toast(message);
  };
  rec.onend = function(){ setListening(false); };
}

/* ---- v20: Audio Read-Aloud for Bot Messages ---- */
var activeReadBtn = null;
function stopReadAloud(){
  try { if('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch(e){}
  if(activeReadBtn){
    activeReadBtn.innerHTML = '<i class="fa-solid fa-volume-high"></i>';
    activeReadBtn.setAttribute('aria-label', 'Read answer aloud');
    activeReadBtn.title = 'Read aloud';
    activeReadBtn = null;
  }
}
window.addEventListener('pagehide', stopReadAloud);
function initReadAloud(){
  var chatMsgs = $('chatMessages');
  if(!chatMsgs) return;
  function resetReadBtn(b){
    if(!b) return;
    b.innerHTML = '<i class="fa-solid fa-volume-high"></i>';
    b.setAttribute('aria-label', 'Read answer aloud');
    b.title = 'Read aloud';
  }
  function extractBubbleText(bubble){
    var clone = bubble.cloneNode(true);
    clone.querySelectorAll('.ai-badge, .ai-think, .ai-src, .ai-acts, .ai-suggest, .ai-cite, sup.cite, .ai-copycode, [data-read-aloud], .speech-bubble-btn').forEach(function(el){
      el.remove();
    });
    return (clone.textContent || '').replace(/\s+/g, ' ').trim();
  }
  chatMsgs.addEventListener('click', function(e){
    var btn = e.target.closest('[data-read-aloud]');
    if(!btn) return;
    if(!('speechSynthesis' in window)){
      toast('Text-to-speech is not supported in this browser.');
      return;
    }
    var wasSame = (activeReadBtn === btn) && window.speechSynthesis.speaking;
    if(window.speechSynthesis.speaking || activeReadBtn){
      stopReadAloud();
      if(wasSame) return;
    }
    var bubble = btn.closest('.chat-bubble');
    if(!bubble) return;
    var text = extractBubbleText(bubble);
    if(!text) return;
    var utt = new SpeechSynthesisUtterance(text);
    utt.lang = /[\u0D00-\u0D7F]/.test(text) ? 'ml-IN' : (/[\u0900-\u097F]/.test(text) ? 'hi-IN' : 'en-IN');
    utt.rate = 0.95;
    activeReadBtn = btn;
    var clearIfCurrent = function(){
      resetReadBtn(btn);
      if(activeReadBtn === btn) activeReadBtn = null;
    };
    utt.onend = clearIfCurrent;
    utt.onerror = clearIfCurrent;
    btn.innerHTML = '<i class="fa-solid fa-stop"></i>';
    btn.setAttribute('aria-label', 'Stop reading aloud');
    btn.title = 'Stop reading';
    window.speechSynthesis.speak(utt);
  });
}

/* ---- v20: Notice Board Audience Filtering ---- */
function applyNoticeAudienceFilter(){
  var bar=$('noticeAudienceFilters'),list=$('noticeList');
  if(!bar||!list)return;
  var active=bar.querySelector('[data-notice-aud].active');
  var aud=active?active.dataset.noticeAud:'all';
  list.querySelectorAll('.notice-row').forEach(function(item){
    var itemAud=item.dataset.aud||'all';
    item.style.display=(aud==='all'||itemAud==='all'||itemAud===aud)?'flex':'none';
  });
}
function initNoticeAudience(){
  var bar = $('noticeAudienceFilters');
  if(!bar) return;
  bar.addEventListener('click', function(e){
    var chip = e.target.closest('[data-notice-aud]');
    if(!chip) return;
    bar.querySelectorAll('[data-notice-aud]').forEach(function(b){
      var on=b===chip;
      b.classList.toggle('active',on);
      b.setAttribute('aria-pressed',String(on));
    });
    applyNoticeAudienceFilter();
  });
}

