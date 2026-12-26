// The second way to connect, for networks that block direct browser-to-browser links: messages go through public MQTT relays.
// Everything is encrypted with a key made from the game code, and the topic name is a hash of it, so the relay sees neither.
// Relay.host(code, onConn, urls) and Relay.join(code, url) hand back objects that look like PeerJS connections: open, send, on('open'|'data'|'close'), close.
(function(G){
// The first one uses the normal web port, 443, which even strict networks allow.
const URLS=['wss://mqtt.eclipseprojects.io/mqtt','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'],te=new TextEncoder(),td=new TextDecoder();
const str=s=>{const b=te.encode(s);return[b.length>>8,b.length&255,...b]};
const pkt=(h,...parts)=>{let n=parts.reduce((m,p)=>m+p.length,0);const L=[];do{let b=n&127;n>>=7;if(n)b|=128;L.push(b)}while(n);const out=new Uint8Array(1+L.length+parts.reduce((m,p)=>m+p.length,0));out[0]=h;out.set(L,1);let o=1+L.length;for(const p of parts){out.set(p,o);o+=p.length}return out};
// Just enough of MQTT 3.1.1: connect, subscribe to one topic, publish, keep alive.
function mqtt(url,topic,ev){let ws,iv,buf=new Uint8Array(0),dead=false;const end=()=>{if(dead)return;dead=true;clearInterval(iv);clearTimeout(to);try{ws.close()}catch(e){}ev.close&&ev.close()};
  const to=setTimeout(end,9000);try{ws=new WebSocket(url,'mqtt')}catch(e){setTimeout(end);return{end,pub(){}}}ws.binaryType='arraybuffer';
  ws.onopen=()=>ws.send(pkt(0x10,[...str('MQTT'),4,2,0,40,...str('wbs'+Math.random().toString(36).slice(2,14))]));
  ws.onclose=ws.onerror=end;
  ws.onmessage=e=>{const a=new Uint8Array(e.data),b=new Uint8Array(buf.length+a.length);b.set(buf);b.set(a,buf.length);buf=b;
    for(;;){if(buf.length<2)return;let n=0,i=1,m=1,x;do{if(i>=buf.length)return;x=buf[i++];n+=(x&127)*m;m*=128}while(x&128);if(buf.length<i+n)return;
      const type=buf[0]>>4,body=buf.slice(i,i+n);buf=buf.slice(i+n);
      if(type===2){if(body[1])return end();ws.send(pkt(0x82,[0,1,...str(topic),0]))}
      else if(type===9){clearTimeout(to);iv=setInterval(()=>ws.readyState===1&&ws.send(pkt(0xC0)),20000);ev.up()}
      else if(type===3){const t=(body[0]<<8)+body[1];ev.msg(body.slice(2+t))}}};
  return{end,pub(t,data){if(!dead&&ws.readyState===1)ws.send(pkt(0x30,str(t),data))}}}
async function lock(code){const k=await crypto.subtle.importKey('raw',te.encode(code),'PBKDF2',false,['deriveBits']),bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode('warbeast-splice'),iterations:150000},k,512)),
    key=await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']);
  return{room:'wbsplice/'+[...bits.slice(32,46)].map(x=>x.toString(16).padStart(2,'0')).join(''),
    async seal(o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,te.encode(JSON.stringify(o)))),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return r},
    async open(d){try{return JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},key,d.slice(12))))}catch(e){return null}}}}
function conn(out){const H={};let q=Promise.resolve();const c={open:false,on(e,f){H[e]=f;return c},fire(e,x){if(e==='open')c.open=true;if(e==='close'){if(!c.open&&c.gone)return;c.open=false;c.gone=true}H[e]&&H[e](x)},send(m){q=q.then(()=>out(m)).catch(()=>{})},close(){c.fire('close');c.end&&c.end()}};return c}
G.Relay={URLS,
  host(code,onConn,urls=URLS,onUp){let stop=false;const all=[];(async()=>{const L=await lock(code);
      for(const url of urls){const cs=new Map();let q=Promise.resolve();const dial=()=>{if(stop)return;const m=mqtt(url,L.room+'/h',{up(){if(!stop&&onUp)onUp()},close(){for(const c of cs.values())c.fire('close');cs.clear();setTimeout(dial,5000)},
          msg(d){q=q.then(async()=>{const x=await L.open(d);if(stop||!x||typeof x.g!=='string'||!/^[a-z0-9]{8,20}$/.test(x.g))return;let c=cs.get(x.g);
            if(!c||c.gone){if(cs.size>40)return;c=conn(async o=>m.pub(L.room+'/g/'+x.g,await L.seal(o)));cs.set(x.g,c);onConn(c);c.fire('open')}c.fire('data',x.m)})}});all.push(m)};dial()}})();
    return{stop(){stop=true;all.forEach(m=>m.end())}}},
  join(code,url){const g=Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>(x%36).toString(36)).join('');let m,L;const c=conn(async o=>m&&m.pub(L.room+'/h',await L.seal({g,m:o})));c.end=()=>m&&m.end();
    (async()=>{L=await lock(code);if(c.gone)return;let q=Promise.resolve();m=mqtt(url,L.room+'/g/'+g,{up(){c.fire('open')},close(){c.fire('close')},msg(d){q=q.then(async()=>{const x=await L.open(d);if(x)c.fire('data',x)})}})})();return c}};
})(globalThis);
