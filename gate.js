'use strict'
;(()=>{
const enc=new TextEncoder(),dec=new TextDecoder(),ver='1.2.1',form=document.getElementById('gate'),message=document.getElementById('status')
const vault=new Promise((res,rej)=>{let o=indexedDB.open('hf-unlock-v1',1);o.onupgradeneeded=()=>o.result.createObjectStore('keys');o.onsuccess=()=>res(o.result);o.onerror=()=>rej(o.error)})
async function access(method,key){let d=await vault;return new Promise((res,rej)=>{let t=d.transaction('keys',method==='get'?'readonly':'readwrite'),s=t.objectStore('keys'),r=method==='put'?s.put(key,'app'):s[method]('app');t.oncomplete=()=>res(r.result);t.onabort=()=>rej(t.error)})}
let busy=false
async function unlock(key,keep){
 if(busy)return
 busy=true;message.textContent='開いています…'
 try{
 let [appKey,dataKey]=await Promise.all(['app','data'].map(x=>crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('hf-private-1'),info:enc.encode(x)},key,{name:'AES-GCM',length:256},false,['decrypt','encrypt'])))
 let r=await fetch('application.bin?v='+ver)
 if(!r.ok)throw Error('network')
 let bytes=new Uint8Array(await r.arrayBuffer())
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},appKey,bytes.subarray(12))
 let app=JSON.parse(dec.decode(raw))
 if(keep)await access('put',key)
 window.sealRecord=async json=>{let iv=crypto.getRandomValues(new Uint8Array(12));return {iv,cipher:await crypto.subtle.encrypt({name:'AES-GCM',iv},dataKey,enc.encode(json))}}
 window.unlockRecord=async item=>JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:item.iv},dataKey,item.cipher)))
 window.lockFit=async()=>{await access('delete');if('BroadcastChannel'in window)new BroadcastChannel('hirofit-gate').postMessage('lock');location.replace(location.pathname)}
 if('BroadcastChannel'in window){let channel=new BroadcastChannel('hirofit-gate');channel.onmessage=()=>location.replace(location.pathname)}
 let style=document.createElement('style');style.textContent=app.css;document.head.append(style)
 document.body.innerHTML='<main id="app">読み込み中…</main><nav></nav><div id=note hidden></div>'
 let script=document.createElement('script');script.textContent=app.js;document.body.append(script);if(typeof window.boot!=='function')throw Error('start')
 boot()
 }catch(e){busy=false;message.textContent=e.name==='OperationError'?'解除コードが一致しません。':'読み込めませんでした。ブラウザと通信環境をご確認ください。'}
}
form.onsubmit=async e=>{e.preventDefault();let v=document.getElementById('code').value.replace(/[-\s]/g,'').toLowerCase()
 if(!/^[0-9a-f]{32}$/.test(v)){message.textContent='解除コードの長さと文字をご確認ください。';return}
 let key=await crypto.subtle.importKey('raw',Uint8Array.from(v.match(/../g),n=>parseInt(n,16)),'HKDF',false,['deriveKey'])
 return unlock(key,document.getElementById('remember').checked)
}
access('get').then(k=>{if(k)unlock(k,false)}).catch(()=>{message.textContent='端末の保存領域を使用できません。'})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./worker.js').catch(()=>{})
})()
