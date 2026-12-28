let ESSAI_JS = """
const o={s,l:location.href,ua:navigator.userAgent,rtc:typeof RTCPeerConnection,pads:typeof navigator.getGamepads,plein:typeof document.documentElement.requestFullscreen,sec:isSecureContext,taille:[innerWidth,innerHeight],texte:document.body.innerText.slice(0,200)};
try{localStorage.setItem('essai-ios','1');o.ls=localStorage.getItem('essai-ios')}catch(e){o.ls=String(e)}
try{o.gl=document.createElement('canvas').getContext('webgl2')?1:0}catch(e){o.gl=String(e)}
try{const r=await fetch('https://records-jeux.johnmooz.workers.dev/records?jeu=jojo-sportco');o.rec=r.status+' '+(await r.text()).slice(0,80)}catch(e){o.rec=String(e)}
try{o.ws=await new Promise(r=>{const w=new WebSocket('wss://0.peerjs.com/peerjs?key=peerjs&id=essai'+Math.random().toString(36).slice(2)+'&token=abc&version=1.5.4');w.onmessage=e=>{r(e.data);w.close()};w.onerror=()=>r('erreur');setTimeout(()=>r('delai'),8000)})}catch(e){o.ws=String(e)}
return JSON.stringify(o)
"""
