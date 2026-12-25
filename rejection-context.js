/* Independent closed-sweep rejection geometry, concept reference OPKYEI/ICT-Trading.
 * Does not load any third-party models or execute orders. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PusulaRejection=api;})(globalThis,function(){'use strict';
function rejection(b,side,atr){if(!b||![-1,1].includes(side)||!(atr>0)||![b.o,b.h,b.l,b.c].every(Number.isFinite)||b.h<=b.l||b.h<Math.max(b.o,b.c)||b.l>Math.min(b.o,b.c))return null;const body=Math.abs(b.c-b.o),range=b.h-b.l,wick=side===1?Math.min(b.o,b.c)-b.l:b.h-Math.max(b.o,b.c),close=side===1?(b.c-b.l)/range:(b.h-b.c)/range;return {wick,body,range,close,qualified:wick>1.5*body&&wick>=.2*atr&&close>=.5};}
return {rejection};});
