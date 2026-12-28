/* Retire only DÖN-CZF local execution intent. Never alter or delete its journal,
   saved settings, session value or test records. No orders or market closes. */
(function(root){
 'use strict';
 function retire(){
  const stop=()=>{const runtime=root.PusulaPaperRuntime?.create('don-czf');if(runtime?.isCurrent()&&runtime.wasActive())runtime.off();};
  // Recheck inside the original per-engine lock; another old tab's checkpoint
  // must not be overwritten. A refreshed old tab cannot load or start the bot.
  const locks=root.navigator?.locks;
  if(locks?.request)void locks.request('pusula-paper-runtime:don-czf',{ifAvailable:true},lock=>{if(lock)stop();}).catch(()=>{});
  else if(!root.__pcPaperContext?.()?.owner)stop();
 }
 root.PusulaPaperRuntime?.ready(retire);
 root.addEventListener('pusula-paper-account-ready',retire);
})(globalThis);
