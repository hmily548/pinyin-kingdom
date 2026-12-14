// Service worker of the web copy: answers from the phone's own copy, so the app opens and plays sound without a network.
// Pages and scripts: the kept copy at once, refreshed in the background (an update shows on the next opening).
// Clips (sound, and the pokemon reward clips, fetched the first time one hatches): kept forever once fetched, served in pieces when the browser asks for a piece. Records (api/) always go to the network.
importScripts('pinyin-offline.js');
var O=self.PinyinOffline;
self.addEventListener('install',function(e){
 self.skipWaiting();
 e.waitUntil(caches.open(O.CACHE).then(function(c){
  return Promise.all(O.SHELL.map(function(u){var url=new URL(u,self.location.href),key=url.origin+url.pathname;
   return fetch(key,{cache:'reload'}).then(function(r){if(r&&r.status===200)return c.put(key,r);}).catch(function(){});}));
 }));
});
self.addEventListener('activate',function(e){
 e.waitUntil(caches.keys().then(function(keys){
  return Promise.all(keys.filter(function(k){return k!==O.CACHE;}).map(function(k){return caches.delete(k);}));
 }).then(function(){return self.clients.claim();}));
});
function piece(req,res){
 var h=req.headers.get('range');if(!h||!res||res.status!==200)return res;
 return res.arrayBuffer().then(function(buf){
  var r=O.range(h,buf.byteLength);
  if(!r)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+buf.byteLength}});
  return new Response(buf.slice(r.start,r.end+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||O.type(new URL(req.url).pathname),
   'Content-Range':'bytes '+r.start+'-'+r.end+'/'+buf.byteLength,'Accept-Ranges':'bytes','Content-Length':String(r.end-r.start+1)}});
 });
}
self.addEventListener('fetch',function(e){
 var req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||!O.kept(url.pathname))return;
 var clip=O.media(url.pathname),key=url.origin+url.pathname;
 e.respondWith(caches.open(O.CACHE).then(function(c){
  return c.match(key).then(function(hit){
   var net=function(){return fetch(key,{cache:'no-cache'}).then(function(r){if(r&&r.status===200)c.put(key,r.clone());return r;});};   // always the whole file
   if(clip)return(hit?Promise.resolve(hit):net()).then(function(r){return piece(req,r);});
   if(hit){e.waitUntil(net().catch(function(){}));return hit;}
   return net();
  });
 }));
});
