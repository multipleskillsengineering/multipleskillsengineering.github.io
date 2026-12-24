/* Keeps the app on the phone so it opens without internet. With internet, the newest version is used. */
const BOX="mse-11",FILES=["./","manifest.json","icon-192.png","icon-512.png","about.html","face.tflite"];
self.addEventListener("install",e=>e.waitUntil(caches.open(BOX).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("mse-")&&x!==BOX).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
/* papers that end soon: the list is on this phone only. It is told again when something new is near, or after a week */
const dueTell=async now=>{const c=await caches.open("msedue"),r=await c.match("due");if(!r)return;const o=await r.json(),day=new Date().toISOString().slice(0,10),n=d=>Math.round((Date.parse(d)-Date.parse(day))/864e5),L=o.l.map(x=>({w:x.n,k:x.k,d:x.d,n:n(x.d)})).filter(x=>x.n<=90).sort((a,b)=>a.n-b.n);if(!L.length)return;
  const step=x=>x.n<0?0:x.n<=7?1:x.n<=30?2:3,sig=L.map(x=>[x.w,x.k,x.d,step(x)].join("|")).join(";"),p=await c.match("said"),old=p?await p.json():{};if(!now&&old.sig===sig&&Date.now()-old.at<6048e5)return;
  await self.registration.showNotification(o.ti+": "+L.length,{body:L.slice(0,5).map(x=>[x.w,x.k].filter(Boolean).join(", ")+": "+(x.n<0?o.ex:x.n+" "+o.dy)).join("\n"),icon:"icon-192.png",badge:"icon-192.png",tag:"due",renotify:true,data:"./?go=team"});await c.put("said",new Response(JSON.stringify({sig,at:Date.now()})))};
self.addEventListener("message",e=>{if(e.data&&e.data.t==="due")e.waitUntil(dueTell(e.data.now).catch(()=>{}))});
self.addEventListener("periodicsync",e=>{if(e.tag==="due")e.waitUntil(dueTell().catch(()=>{}))});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>{const w=l.find(x=>x.url.startsWith(self.registration.scope));return w?w.focus():self.clients.openWindow(self.registration.scope+"?go=team")}))});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  /* a screenshot shared from the phone: it is kept on the phone until the app has read it */
  if(e.request.method==="POST"&&u.origin===location.origin&&u.searchParams.has("share")){e.respondWith((async()=>{try{const f=(await e.request.formData()).getAll("pics").filter(x=>x&&x.size),c=await caches.open("mseshare");for(const k of await c.keys())await c.delete(k);let i=0;for(const x of f.slice(0,60))await c.put(self.registration.scope+"shared/"+i++,new Response(x,{headers:{"content-type":x.type||"image/png"}}))}catch(z){}return Response.redirect(self.registration.scope+"?shared",303)})());return}
  if(e.request.method!=="GET"||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
  u.search="";u.hash="";
  const key=u.href.endsWith("/index.html")?u.href.slice(0,-10):u.href;
  const net=fetch(e.request).then(async r=>{if(r.ok)await(await caches.open(BOX)).put(key,r.clone());return r});
  e.respondWith((async()=>{
    const old=await(await caches.open(BOX)).match(key);
    if(!old)return net.catch(async()=>e.request.mode==="navigate"?(await caches.open(BOX)).match(self.registration.scope):Response.error());
    return Promise.race([net.catch(()=>old),new Promise(ok=>setTimeout(()=>ok(old),4000))]);
  })());
  e.waitUntil(net.catch(()=>{}));
});
