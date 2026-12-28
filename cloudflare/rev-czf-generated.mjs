// Frozen PusulaPine runtime and statically compiled REV-CZF release 202612280050. No eval or dynamic scripts.
function revFactory($){const {H,HX,na,nz,$unequal,$localAt,$localPut,$uf,$contextSource,$rememberSource,ta,math,array,box,line,color,plot,label,request,alertcondition,barstate}=$;const v_longColor=[],v_shortColor=[],v_showWatch=[],v_volumeSupport=[],v_shockConfirm=[],v_shockActive=[],v_tr=[],v_rangeAtr=[],v_priorAtr=[],v_priorHigh=[],v_priorLow=[],v_breakHigh=[],v_breakLow=[],v_repeatHigh=[],v_repeatLow=[],v_prevVol=[],v_volumeOK=[],v_buyAt=[],v_buyExtreme=[],v_buyLevel=[],v_buyAtr=[],v_sellAt=[],v_sellExtreme=[],v_sellLevel=[],v_sellAtr=[],v_lastBuy=[],v_lastSell=[],v_confirmedSide=[],v_confirmedExtreme=[],v_confirmedFailed=[],v_buyShock=[],v_sellShock=[],v_longException=[],v_shortException=[],v_shockSide=[],v_shockAt=[],v_buyAgeNow=[],v_sellAgeNow=[],v_baseTriggeredLong=[],v_baseTriggeredShort=[],v_rawLong=[],v_rawShort=[],v_rbbMainEnabled=[],v_rbbMainConfirmBars=[],v_rbbPivotBars=[],v_rbbPivotShow=[],v_rbbMainShow=[],v_rbbMainBuyFill=[],v_rbbMainSellFill=[],v_rbbMainBoxLength=[],v_rbbMainBoxes=[],v_rbbMainTailBoxes=[],v_rbbMainBoxTops=[],v_rbbMainBoxBottoms=[],v_rbbMainBoxCreated=[],v_rbbMainPH=[],v_rbbMainPL=[],v_rbbPreviousHH=[],v_rbbPreviousLL=[],v_rbbMainLastPeak=[],v_rbbMainLastTrough=[],v_rbbMainUpAnchor=[],v_rbbMainDownAnchor=[],v_rbbMainUpZoneLow=[],v_rbbMainUpZoneHigh=[],v_rbbMainDownZoneHigh=[],v_rbbMainDownZoneLow=[],v_rbbMainUpBroke=[],v_rbbMainDownBroke=[],v_rbbMainShortOrigin=[],v_rbbMainLongOrigin=[],v_rbbMainShortAnchor=[],v_rbbMainLongAnchor=[],v_rbbMainLastShortAnchor=[],v_rbbMainLastLongAnchor=[],v_rbbMainShortExtreme=[],v_rbbMainLongExtreme=[],v_rbbMainShortBoundary=[],v_rbbMainShortZoneHigh=[],v_rbbMainLongBoundary=[],v_rbbMainLongZoneLow=[],v_rbbMainLong=[],v_rbbMainShort=[],v_rbbMainLongConfirmedOrigin=[],v_rbbMainShortConfirmedOrigin=[],v_rbbMainUpRunExtreme=[],v_rbbMainDownRunExtreme=[],v_rbbFlipLong=[],v_rbbFlipShort=[],v_rbbUp=[],v_rbbDown=[],v_rbbPriorUp=[],v_rbbPriorDown=[],v_rbbTurnLong=[],v_rbbTurnShort=[],v_rbbTurnLongAnchor=[],v_rbbTurnShortAnchor=[],v_rbbTurnLongTop=[],v_rbbTurnLongBottom=[],v_rbbTurnShortTop=[],v_rbbTurnShortBottom=[],v_rbbNewShort=[],v_rbbNewLong=[],v_rbbPivotH=[],v_rbbPivotL=[],v_rbbHH=[],v_rbbLH=[],v_rbbEQH=[],v_rbbLL=[],v_rbbHL=[],v_rbbEQL=[],v_revPendingShortBox=[],v_revPendingLongBox=[],v_revPendingShortAnchor=[],v_revPendingLongAnchor=[],v_revActiveShortRbb=[],v_revActiveLongRbb=[],v_revHH=[],v_revLL=[],v_revHHBodyTop=[],v_revLLBodyBottom=[],v_revMacdEnabled=[],v_revMomentumAllPeriods=[],v_revMomentumScope=[],v_revArsiEnabled=[],v_revArsiUpper=[],v_revArsiLower=[],v_revArsiRange=[],v_revArsiChange=[],v_revArsiNumerator=[],v_revArsiDenom=[],v_revArsiRaw=[],v_revArsiTma=[],v_revMacdLine=[],v_revMacdHist=[],v_revMacdLastPivot=[],v_revMacdRefHigh=[],v_revMacdRefHist=[],v_revArsiRef=[],v_revMacdMaxHigh=[],v_revMacdRunHigh=[],v_revMacdRunHist=[],v_revMacdRunRefHist=[],v_revArsiRunRef=[],v_revMacdCandidate=[],v_revArsiCandidate=[],v_revMacdCandidateHigh=[],v_revMacdLongLastPivot=[],v_revMacdRefLow=[],v_revMacdLongRefHist=[],v_revArsiLongRef=[],v_revMacdMinLow=[],v_revMacdRunLow=[],v_revMacdLongRunHist=[],v_revMacdLongRunRefHist=[],v_revArsiLongRunRef=[],v_revMacdLongCandidate=[],v_revArsiLongCandidate=[],v_revMacdLongCandidateLow=[],v_revHiddenEnabled=[],v_hidRefLow=[],v_hidRefHigh=[],v_hidRefLowRsi=[],v_hidRefHighRsi=[],v_hidRefLowAt=[],v_hidRefHighAt=[],v_hidLongLow=[],v_hidLongRsi=[],v_hidLongAt=[],v_hidShortHigh=[],v_hidShortRsi=[],v_hidShortAt=[],v_hidPL=[],v_hidPH=[],v_hidLong=[],v_hidShort=[],v_revSide=[],v_revAt=[],v_revFlipLevel=[],v_revFavorable=[],v_revBodySide=[],v_revBodyLevel=[],v_revBreakLong=[],v_revBreakShort=[],v_revBodyLong=[],v_revBodyShort=[],v_revMainLongSignal=[],v_revMainShortSignal=[],v_freshLong=[],v_freshShort=[],v_age=[],v_oldExtreme=[],v_nextSide=[],v_revDivergencePriceConfirm=[],v_pendingNULAt=[],v_pendingNULBound=[],v_pendingNULGo=[],v_pendingNUSAt=[],v_pendingNUSBound=[],v_pendingNUSGo=[],v_pendingGULAt=[],v_pendingGULBound=[],v_pendingGULGo=[],v_pendingGUSAt=[],v_pendingGUSBound=[],v_pendingGUSGo=[],v_revMacdShort=[],v_revMacdLong=[],v_revHiddenFallback=[],v_revHiddenLong=[],v_revHiddenShort=[],v_rbbOutputLong=[],v_rbbOutputShort=[],v_revPartialPct=[],v_revShowProtection=[],v_revManagedSide=[],v_revManagedAt=[],v_revManagedEntry=[],v_revSignalBound=[],v_revTpStop=[],v_revManagedArmed=[],v_revManagedStop=[],v_revManagedWatch=[],v_revManagedPartial=[],v_revAddLong=[],v_revAddShort=[],v_revPartialLong=[],v_revPartialShort=[],v_revProtectLong=[],v_revProtectShort=[],v_revStopReverse=[],v_revLineSell=[],v_revLineBuy=[],v_drawLong=[],v_drawShort=[],v_revDelayEntry=[],v_strictSide=[],v_strictAt=[],v_strictH=[],v_strictL=[],v_strictCause=[],v_strictReady=[],v_outSide=[],v_revNext=[],v_revLine=[],v_revTrail=[],v_revExit=[],v_revNet=[],v_revBound=[],v_longSignal=[],v_shortSignal=[],v_revExecSide=[],v_revExecPendingSide=[],v_revExecPendingAt=[],v_revExecPendingHigh=[],v_revExecPendingLow=[],v_revExecFallback=[],v_revExecInside=[],v_revExecPendingCause=[],v_revExecCause=[],v_revExecStarted=[],v_revExecAt=[],v_revExecPrice=[],v_revExecPartial=[],v_revEntryLong=[],v_revEntryShort=[],v_revExitLong=[],v_revExitShort=[],v_revExecTpLong=[],v_revExecTpShort=[],v_revRawSide=[],v_revRawCause=[],v_revExecExit=[],v_revExecNet=[],v_revVisibleLong=[],v_revVisibleShort=[],v_revMomentumScore=[];const $init={};let i=0;function f_f_rbbMainAddZone(l_anchor,l_zoneTop,l_zoneBottom,l_fill){var l_recent,l_overlap,l_zone,l_tail;var $rv2=NaN;if(array.size(v_rbbMainBoxes[i] ) > 0 ){for(let l_bx=(array.size(v_rbbMainBoxes[i] ) - 1 ),$e=(0 ),$s=Math.abs(1 )*(l_bx>$e?-1:1);$s>0?l_bx<=$e:$s<0&&l_bx>=$e;l_bx+=$s,$e=(0 )){l_recent=$.bar_index - array.get(v_rbbMainBoxCreated[i] , l_bx ) <= 120 ;l_overlap=l_zoneBottom <= array.get(v_rbbMainBoxTops[i] , l_bx ) && l_zoneTop >= array.get(v_rbbMainBoxBottoms[i] , l_bx ) ;if(l_recent && l_overlap ){box.delete(array.get(v_rbbMainBoxes[i] , l_bx ) ) ;box.delete(array.get(v_rbbMainTailBoxes[i] , l_bx ) ) ;}if(! l_recent || l_overlap ){array.remove(v_rbbMainTailBoxes[i] , l_bx ) ;array.remove(v_rbbMainBoxes[i] , l_bx ) ;array.remove(v_rbbMainBoxTops[i] , l_bx ) ;array.remove(v_rbbMainBoxBottoms[i] , l_bx ) ;array.remove(v_rbbMainBoxCreated[i] , l_bx ) ;}}}l_zone=box.new({__n:1,left:l_anchor , right:l_anchor + v_rbbMainBoxLength[i] , top:l_zoneTop , bottom:l_zoneBottom , extend:$.extend.none , border_color:NaN , border_width:0 , bgcolor:l_fill }) ;l_tail=box.new({__n:1,left:l_anchor + v_rbbMainBoxLength[i] , right:l_anchor + 144 , top:l_zoneTop , bottom:l_zoneBottom , extend:$.extend.none , border_color:NaN , border_width:0 , bgcolor:color.new(l_fill , 50 ) }) ;array.push(v_rbbMainBoxes[i] , l_zone ) ;array.push(v_rbbMainTailBoxes[i] , l_tail ) ;array.push(v_rbbMainBoxTops[i] , l_zoneTop ) ;array.push(v_rbbMainBoxBottoms[i] , l_zoneBottom ) ;return (array.push(v_rbbMainBoxCreated[i] , $.bar_index ) );}$.$u={f_rbbMainAddZone:f_f_rbbMainAddZone};return function($i){i=$i;if(i>0){v_rangeAtr[i]=v_rangeAtr[i-1];v_buyAt[i]=v_buyAt[i-1];v_buyExtreme[i]=v_buyExtreme[i-1];v_buyLevel[i]=v_buyLevel[i-1];v_buyAtr[i]=v_buyAtr[i-1];v_sellAt[i]=v_sellAt[i-1];v_sellExtreme[i]=v_sellExtreme[i-1];v_sellLevel[i]=v_sellLevel[i-1];v_sellAtr[i]=v_sellAtr[i-1];v_lastBuy[i]=v_lastBuy[i-1];v_lastSell[i]=v_lastSell[i-1];v_confirmedSide[i]=v_confirmedSide[i-1];v_confirmedExtreme[i]=v_confirmedExtreme[i-1];v_confirmedFailed[i]=v_confirmedFailed[i-1];v_buyShock[i]=v_buyShock[i-1];v_sellShock[i]=v_sellShock[i-1];v_shockSide[i]=v_shockSide[i-1];v_shockAt[i]=v_shockAt[i-1];v_rbbMainBoxes[i]=v_rbbMainBoxes[i-1];v_rbbMainTailBoxes[i]=v_rbbMainTailBoxes[i-1];v_rbbMainBoxTops[i]=v_rbbMainBoxTops[i-1];v_rbbMainBoxBottoms[i]=v_rbbMainBoxBottoms[i-1];v_rbbMainBoxCreated[i]=v_rbbMainBoxCreated[i-1];v_rbbPreviousHH[i]=v_rbbPreviousHH[i-1];v_rbbPreviousLL[i]=v_rbbPreviousLL[i-1];v_rbbMainLastPeak[i]=v_rbbMainLastPeak[i-1];v_rbbMainLastTrough[i]=v_rbbMainLastTrough[i-1];v_rbbMainUpAnchor[i]=v_rbbMainUpAnchor[i-1];v_rbbMainDownAnchor[i]=v_rbbMainDownAnchor[i-1];v_rbbMainUpZoneLow[i]=v_rbbMainUpZoneLow[i-1];v_rbbMainUpZoneHigh[i]=v_rbbMainUpZoneHigh[i-1];v_rbbMainDownZoneHigh[i]=v_rbbMainDownZoneHigh[i-1];v_rbbMainDownZoneLow[i]=v_rbbMainDownZoneLow[i-1];v_rbbMainUpBroke[i]=v_rbbMainUpBroke[i-1];v_rbbMainDownBroke[i]=v_rbbMainDownBroke[i-1];v_rbbMainShortOrigin[i]=v_rbbMainShortOrigin[i-1];v_rbbMainLongOrigin[i]=v_rbbMainLongOrigin[i-1];v_rbbMainShortAnchor[i]=v_rbbMainShortAnchor[i-1];v_rbbMainLongAnchor[i]=v_rbbMainLongAnchor[i-1];v_rbbMainLastShortAnchor[i]=v_rbbMainLastShortAnchor[i-1];v_rbbMainLastLongAnchor[i]=v_rbbMainLastLongAnchor[i-1];v_rbbMainShortExtreme[i]=v_rbbMainShortExtreme[i-1];v_rbbMainLongExtreme[i]=v_rbbMainLongExtreme[i-1];v_rbbMainShortBoundary[i]=v_rbbMainShortBoundary[i-1];v_rbbMainShortZoneHigh[i]=v_rbbMainShortZoneHigh[i-1];v_rbbMainLongBoundary[i]=v_rbbMainLongBoundary[i-1];v_rbbMainLongZoneLow[i]=v_rbbMainLongZoneLow[i-1];v_rbbMainUpRunExtreme[i]=v_rbbMainUpRunExtreme[i-1];v_rbbMainDownRunExtreme[i]=v_rbbMainDownRunExtreme[i-1];v_revPendingShortBox[i]=v_revPendingShortBox[i-1];v_revPendingLongBox[i]=v_revPendingLongBox[i-1];v_revPendingShortAnchor[i]=v_revPendingShortAnchor[i-1];v_revPendingLongAnchor[i]=v_revPendingLongAnchor[i-1];v_revHH[i]=v_revHH[i-1];v_revLL[i]=v_revLL[i-1];v_revHHBodyTop[i]=v_revHHBodyTop[i-1];v_revLLBodyBottom[i]=v_revLLBodyBottom[i-1];v_revMacdLastPivot[i]=v_revMacdLastPivot[i-1];v_revMacdRefHigh[i]=v_revMacdRefHigh[i-1];v_revMacdRefHist[i]=v_revMacdRefHist[i-1];v_revArsiRef[i]=v_revArsiRef[i-1];v_revMacdMaxHigh[i]=v_revMacdMaxHigh[i-1];v_revMacdRunHigh[i]=v_revMacdRunHigh[i-1];v_revMacdRunHist[i]=v_revMacdRunHist[i-1];v_revMacdRunRefHist[i]=v_revMacdRunRefHist[i-1];v_revArsiRunRef[i]=v_revArsiRunRef[i-1];v_revMacdLongLastPivot[i]=v_revMacdLongLastPivot[i-1];v_revMacdRefLow[i]=v_revMacdRefLow[i-1];v_revMacdLongRefHist[i]=v_revMacdLongRefHist[i-1];v_revArsiLongRef[i]=v_revArsiLongRef[i-1];v_revMacdMinLow[i]=v_revMacdMinLow[i-1];v_revMacdRunLow[i]=v_revMacdRunLow[i-1];v_revMacdLongRunHist[i]=v_revMacdLongRunHist[i-1];v_revMacdLongRunRefHist[i]=v_revMacdLongRunRefHist[i-1];v_revArsiLongRunRef[i]=v_revArsiLongRunRef[i-1];v_hidRefLow[i]=v_hidRefLow[i-1];v_hidRefHigh[i]=v_hidRefHigh[i-1];v_hidRefLowRsi[i]=v_hidRefLowRsi[i-1];v_hidRefHighRsi[i]=v_hidRefHighRsi[i-1];v_hidRefLowAt[i]=v_hidRefLowAt[i-1];v_hidRefHighAt[i]=v_hidRefHighAt[i-1];v_hidLongLow[i]=v_hidLongLow[i-1];v_hidLongRsi[i]=v_hidLongRsi[i-1];v_hidLongAt[i]=v_hidLongAt[i-1];v_hidShortHigh[i]=v_hidShortHigh[i-1];v_hidShortRsi[i]=v_hidShortRsi[i-1];v_hidShortAt[i]=v_hidShortAt[i-1];v_revSide[i]=v_revSide[i-1];v_revAt[i]=v_revAt[i-1];v_revFlipLevel[i]=v_revFlipLevel[i-1];v_revFavorable[i]=v_revFavorable[i-1];v_revBodySide[i]=v_revBodySide[i-1];v_revBodyLevel[i]=v_revBodyLevel[i-1];v_pendingNULAt[i]=v_pendingNULAt[i-1];v_pendingNULBound[i]=v_pendingNULBound[i-1];v_pendingNUSAt[i]=v_pendingNUSAt[i-1];v_pendingNUSBound[i]=v_pendingNUSBound[i-1];v_pendingGULAt[i]=v_pendingGULAt[i-1];v_pendingGULBound[i]=v_pendingGULBound[i-1];v_pendingGUSAt[i]=v_pendingGUSAt[i-1];v_pendingGUSBound[i]=v_pendingGUSBound[i-1];v_revManagedSide[i]=v_revManagedSide[i-1];v_revManagedAt[i]=v_revManagedAt[i-1];v_revManagedEntry[i]=v_revManagedEntry[i-1];v_revSignalBound[i]=v_revSignalBound[i-1];v_revTpStop[i]=v_revTpStop[i-1];v_revManagedArmed[i]=v_revManagedArmed[i-1];v_revManagedStop[i]=v_revManagedStop[i-1];v_revManagedWatch[i]=v_revManagedWatch[i-1];v_revManagedPartial[i]=v_revManagedPartial[i-1];v_strictSide[i]=v_strictSide[i-1];v_strictAt[i]=v_strictAt[i-1];v_strictH[i]=v_strictH[i-1];v_strictL[i]=v_strictL[i-1];v_strictCause[i]=v_strictCause[i-1];v_revExecSide[i]=v_revExecSide[i-1];v_revExecPendingSide[i]=v_revExecPendingSide[i-1];v_revExecPendingAt[i]=v_revExecPendingAt[i-1];v_revExecPendingHigh[i]=v_revExecPendingHigh[i-1];v_revExecPendingLow[i]=v_revExecPendingLow[i-1];v_revExecFallback[i]=v_revExecFallback[i-1];v_revExecInside[i]=v_revExecInside[i-1];v_revExecPendingCause[i]=v_revExecPendingCause[i-1];v_revExecStarted[i]=v_revExecStarted[i-1];v_revExecAt[i]=v_revExecAt[i-1];v_revExecPrice[i]=v_revExecPrice[i-1];v_revExecPartial[i]=v_revExecPartial[i-1];}$.indicator("REV-CZF" , {__n:1,shorttitle:"REV-CZF" , overlay:true , max_boxes_count:200 , pc_keep_rbb_history:true }) ;v_longColor[i]=$.input.color(1,color.teal , "Long rengi" ) ;v_shortColor[i]=$.input.color(2,color.purple , "Short rengi" ) ;v_showWatch[i]=$.input.bool(3,true , "Dönüş izleme seviyesi" ) ;v_volumeSupport[i]=$.input.bool(4,true , "Hacim teyidi (önceki 3 mum ortalaması)" ) ;v_shockConfirm[i]=$.input.bool(5,true , "1 Saat · Aşırı hacimli dönüş teyidi" ) ;v_shockActive[i]=v_shockConfirm[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_tr[i]=math.max($.high - $.low , math.max(math.abs($.high - nz(H("close",(1 )) , $.open ) ) , math.abs($.low - nz(H("close",(1 )) , $.open ) ) ) ) ;if(i===0){v_rangeAtr[i]=NaN ;}v_rangeAtr[i]=na(v_rangeAtr[i-(1 )] ) ? v_tr[i] : (13 * v_rangeAtr[i-(1 )] + v_tr[i] ) / 14 ;v_priorAtr[i]=v_rangeAtr[i-(1 )] ;v_priorHigh[i]=ta.highest(6,H("high",(1 )) , 12 ) ;v_priorLow[i]=ta.lowest(7,H("low",(1 )) , 12 ) ;v_breakHigh[i]=ta.highest(8,H("high",(1 )) , 2 ) ;v_breakLow[i]=ta.lowest(9,H("low",(1 )) , 2 ) ;v_repeatHigh[i]=ta.highest(10,H("high",(1 )) , 3 ) ;v_repeatLow[i]=ta.lowest(11,H("low",(1 )) , 3 ) ;v_prevVol[i]=ta.sma(12,H("volume",(1 )) , 3 ) ;v_volumeOK[i]=! v_volumeSupport[i] || (! na(v_prevVol[i] ) && v_prevVol[i] > 0 && $.volume >= v_prevVol[i] ) ;if(i===0){v_buyAt[i]=NaN ;}if(i===0){v_buyExtreme[i]=NaN ;}if(i===0){v_buyLevel[i]=NaN ;}if(i===0){v_buyAtr[i]=NaN ;}if(i===0){v_sellAt[i]=NaN ;}if(i===0){v_sellExtreme[i]=NaN ;}if(i===0){v_sellLevel[i]=NaN ;}if(i===0){v_sellAtr[i]=NaN ;}if(i===0){v_lastBuy[i]=NaN ;}if(i===0){v_lastSell[i]=NaN ;}if(i===0){v_confirmedSide[i]=0 ;}if(i===0){v_confirmedExtreme[i]=NaN ;}if(i===0){v_confirmedFailed[i]=false ;}if(i===0){v_buyShock[i]=false ;}if(i===0){v_sellShock[i]=false ;}v_longException[i]=false ;v_shortException[i]=false ;if(i===0){v_shockSide[i]=0 ;}if(i===0){v_shockAt[i]=NaN ;}v_buyAgeNow[i]=0 ;v_sellAgeNow[i]=0 ;v_baseTriggeredLong[i]=false ;v_baseTriggeredShort[i]=false ;v_rawLong[i]=false ;v_rawShort[i]=false ;if(barstate.isconfirmed && $.bar_index >= 20 && ! na(v_priorAtr[i] ) && v_priorAtr[i] > 0 ){if($.low < v_priorLow[i] && v_priorHigh[i] - $.low >= 2 * v_priorAtr[i] ){v_buyAt[i]=$.bar_index ;v_buyExtreme[i]=$.low ;v_buyLevel[i]=v_priorLow[i] ;v_buyAtr[i]=v_priorAtr[i] ;v_buyShock[i]=v_shockActive[i] && ! na(v_prevVol[i] ) && v_prevVol[i] > 0 && $.volume >= 4 * v_prevVol[i] && $.high - $.low >= 1.5 * v_priorAtr[i] && $.close > v_buyLevel[i] && $.close > $.open ;}if($.high > v_priorHigh[i] && $.high - v_priorLow[i] >= 2 * v_priorAtr[i] ){v_sellAt[i]=$.bar_index ;v_sellExtreme[i]=$.high ;v_sellLevel[i]=v_priorHigh[i] ;v_sellAtr[i]=v_priorAtr[i] ;v_sellShock[i]=v_shockActive[i] && ! na(v_prevVol[i] ) && v_prevVol[i] > 0 && $.volume >= 4 * v_prevVol[i] && $.high - $.low >= 1.5 * v_priorAtr[i] && $.close < v_sellLevel[i] && $.close < $.open ;}v_longException[i]=v_shockActive[i] && v_buyShock[i] && ! na(v_buyAt[i] ) && $.bar_index - v_buyAt[i] <= 3 && ($.close - $.open ) / math.max($.high - $.low , 0.000000001 ) >= 0.5 ;v_shortException[i]=v_shockActive[i] && v_sellShock[i] && ! na(v_sellAt[i] ) && $.bar_index - v_sellAt[i] <= 3 && ($.open - $.close ) / math.max($.high - $.low , 0.000000001 ) >= 0.5 ;if(! na(v_buyAt[i] ) ){if($.bar_index - v_buyAt[i] > 6 ){v_buyAt[i]=NaN ;}else if($.close > v_buyLevel[i] && $.close > v_breakHigh[i] && $.close - v_buyExtreme[i] >= 0.75 * v_buyAtr[i] && (v_volumeOK[i] || v_longException[i] ) && (na(v_lastBuy[i] ) || $.bar_index - v_lastBuy[i] > 6 ) ){v_buyAgeNow[i]=$.bar_index - v_buyAt[i] ;v_rawLong[i]=true ;v_lastBuy[i]=$.bar_index ;v_buyAt[i]=NaN ;}}if(! na(v_sellAt[i] ) ){if($.bar_index - v_sellAt[i] > 6 ){v_sellAt[i]=NaN ;}else if($.close < v_sellLevel[i] && $.close < v_breakLow[i] && v_sellExtreme[i] - $.close >= 0.75 * v_sellAtr[i] && (v_volumeOK[i] || v_shortException[i] ) && (na(v_lastSell[i] ) || $.bar_index - v_lastSell[i] > 6 ) ){v_sellAgeNow[i]=$.bar_index - v_sellAt[i] ;v_rawShort[i]=true ;v_lastSell[i]=$.bar_index ;v_sellAt[i]=NaN ;}}}v_rbbMainEnabled[i]=$.input.bool(13,true , "RBB ana dönüş kuralı (Pivot/21)" ) ;v_rbbMainConfirmBars[i]=21 ;v_rbbPivotBars[i]=$.input.int(14,5 , "RBB pivot sağ/sol mum" , {__n:1,minval:1 , maxval:30 }) ;v_rbbPivotShow[i]=$.input.bool(15,true , "RBB HH/LH/HL/LL pivotları göster" ) ;v_rbbMainShow[i]=$.input.bool(16,true , "RBB bölgelerini göster" ) ;v_rbbMainBuyFill[i]=$.input.color(17,color.new("#80BFFF" , 70 ) , "RBB LONG dolgu" ) ;v_rbbMainSellFill[i]=$.input.color(18,color.new("#F28B82" , 70 ) , "RBB SHORT dolgu" ) ;v_rbbMainBoxLength[i]=$.input.int(19,90 , "RBB bölge uzunluğu" , {__n:1,minval:1 , maxval:90 }) ;if(i===0){v_rbbMainBoxes[i]=array.new_box() ;}if(i===0){v_rbbMainTailBoxes[i]=array.new_box() ;}if(i===0){v_rbbMainBoxTops[i]=array.new_float() ;}if(i===0){v_rbbMainBoxBottoms[i]=array.new_float() ;}if(i===0){v_rbbMainBoxCreated[i]=array.new_int() ;}v_rbbMainPH[i]=ta.pivothigh(20,$.high , v_rbbPivotBars[i] , v_rbbPivotBars[i] ) ;v_rbbMainPL[i]=ta.pivotlow(21,$.low , v_rbbPivotBars[i] , v_rbbPivotBars[i] ) ;if(i===0){v_rbbPreviousHH[i]=NaN ;}if(i===0){v_rbbPreviousLL[i]=NaN ;}if(i===0){v_rbbMainLastPeak[i]=NaN ;}if(i===0){v_rbbMainLastTrough[i]=NaN ;}if(i===0){v_rbbMainUpAnchor[i]=NaN ;}if(i===0){v_rbbMainDownAnchor[i]=NaN ;}if(i===0){v_rbbMainUpZoneLow[i]=NaN ;}if(i===0){v_rbbMainUpZoneHigh[i]=NaN ;}if(i===0){v_rbbMainDownZoneHigh[i]=NaN ;}if(i===0){v_rbbMainDownZoneLow[i]=NaN ;}if(i===0){v_rbbMainUpBroke[i]=false ;}if(i===0){v_rbbMainDownBroke[i]=false ;}if(i===0){v_rbbMainShortOrigin[i]=NaN ;}if(i===0){v_rbbMainLongOrigin[i]=NaN ;}if(i===0){v_rbbMainShortAnchor[i]=NaN ;}if(i===0){v_rbbMainLongAnchor[i]=NaN ;}if(i===0){v_rbbMainLastShortAnchor[i]=NaN ;}if(i===0){v_rbbMainLastLongAnchor[i]=NaN ;}if(i===0){v_rbbMainShortExtreme[i]=NaN ;}if(i===0){v_rbbMainLongExtreme[i]=NaN ;}if(i===0){v_rbbMainShortBoundary[i]=NaN ;}if(i===0){v_rbbMainShortZoneHigh[i]=NaN ;}if(i===0){v_rbbMainLongBoundary[i]=NaN ;}if(i===0){v_rbbMainLongZoneLow[i]=NaN ;}v_rbbMainLong[i]=false ;v_rbbMainShort[i]=false ;v_rbbMainLongConfirmedOrigin[i]=NaN ;v_rbbMainShortConfirmedOrigin[i]=NaN ;if(i===0){v_rbbMainUpRunExtreme[i]=NaN ;}if(i===0){v_rbbMainDownRunExtreme[i]=NaN ;}v_rbbFlipLong[i]=false ;v_rbbFlipShort[i]=false ;if(v_rbbMainEnabled[i] && barstate.isconfirmed && $.bar_index >= 2 * v_rbbPivotBars[i] ){v_rbbUp[i]=$.close > $.open ;v_rbbDown[i]=$.close < $.open ;v_rbbPriorUp[i]=H("close",(1 )) > H("open",(1 )) ;v_rbbPriorDown[i]=H("close",(1 )) < H("open",(1 )) ;v_rbbTurnLong[i]=(na(v_rbbMainLongOrigin[i] ) || $.low < v_rbbMainLongExtreme[i] ) && v_rbbUp[i] && v_rbbPriorDown[i] && ! na(v_rbbMainDownAnchor[i] ) && ! na(v_rbbMainLastTrough[i] ) && $.low < v_rbbMainLastTrough[i] && (H("low",(1 )) >= v_rbbMainLastTrough[i] || (! na(v_rbbMainLongExtreme[i] ) && $.low < v_rbbMainLongExtreme[i] && $unequal(v_rbbMainDownAnchor[i],v_rbbMainLongAnchor[i]) ) ) && (na(v_rbbMainLastLongAnchor[i] ) || v_rbbMainDownAnchor[i] != v_rbbMainLastLongAnchor[i] ) ;v_rbbTurnShort[i]=(na(v_rbbMainShortOrigin[i] ) || $.high > v_rbbMainShortExtreme[i] ) && v_rbbDown[i] && v_rbbPriorUp[i] && ! na(v_rbbMainUpAnchor[i] ) && ! na(v_rbbMainLastPeak[i] ) && $.high > v_rbbMainLastPeak[i] && (H("high",(1 )) <= v_rbbMainLastPeak[i] || (! na(v_rbbMainShortExtreme[i] ) && $.high > v_rbbMainShortExtreme[i] && $unequal(v_rbbMainUpAnchor[i],v_rbbMainShortAnchor[i]) ) ) && (na(v_rbbMainLastShortAnchor[i] ) || v_rbbMainUpAnchor[i] != v_rbbMainLastShortAnchor[i] ) ;v_rbbTurnLongAnchor[i]=v_rbbMainDownAnchor[i] ;v_rbbTurnShortAnchor[i]=v_rbbMainUpAnchor[i] ;v_rbbTurnLongTop[i]=v_rbbMainDownZoneHigh[i] ;v_rbbTurnLongBottom[i]=v_rbbMainDownZoneLow[i] ;v_rbbTurnShortTop[i]=v_rbbMainUpZoneHigh[i] ;v_rbbTurnShortBottom[i]=v_rbbMainUpZoneLow[i] ;if(v_rbbUp[i] ){if(! v_rbbPriorUp[i] ){v_rbbMainUpAnchor[i]=v_rbbPriorDown[i] ? $.bar_index - 1 : NaN ;v_rbbMainUpZoneLow[i]=v_rbbPriorDown[i] ? H("low",(1 )) : NaN ;v_rbbMainUpZoneHigh[i]=v_rbbPriorDown[i] ? H("high",(1 )) : NaN ;v_rbbMainUpBroke[i]=false ;v_rbbMainUpRunExtreme[i]=NaN ;}if(! na(v_rbbMainLastPeak[i] ) && $.high > v_rbbMainLastPeak[i] && (H("high",(1 )) <= v_rbbMainLastPeak[i] || (! na(v_rbbMainShortExtreme[i] ) && $.high > v_rbbMainShortExtreme[i] && ! na(v_rbbMainUpAnchor[i] ) && $unequal(v_rbbMainUpAnchor[i],v_rbbMainShortAnchor[i]) ) ) ){v_rbbMainUpBroke[i]=true ;}}else{v_rbbMainUpAnchor[i]=NaN ;v_rbbMainUpBroke[i]=false ;}if(v_rbbDown[i] ){if(! v_rbbPriorDown[i] ){v_rbbMainDownAnchor[i]=v_rbbPriorUp[i] ? $.bar_index - 1 : NaN ;v_rbbMainDownZoneHigh[i]=v_rbbPriorUp[i] ? H("high",(1 )) : NaN ;v_rbbMainDownZoneLow[i]=v_rbbPriorUp[i] ? H("low",(1 )) : NaN ;v_rbbMainDownBroke[i]=false ;v_rbbMainDownRunExtreme[i]=NaN ;}if(! na(v_rbbMainLastTrough[i] ) && $.low < v_rbbMainLastTrough[i] && (H("low",(1 )) >= v_rbbMainLastTrough[i] || (! na(v_rbbMainLongExtreme[i] ) && $.low < v_rbbMainLongExtreme[i] && ! na(v_rbbMainDownAnchor[i] ) && $unequal(v_rbbMainDownAnchor[i],v_rbbMainLongAnchor[i]) ) ) ){v_rbbMainDownBroke[i]=true ;}}else{v_rbbMainDownAnchor[i]=NaN ;v_rbbMainDownBroke[i]=false ;}v_rbbNewShort[i]=v_rbbUp[i] && v_rbbMainUpBroke[i] && ! na(v_rbbMainUpAnchor[i] ) && ! na(v_rbbMainLastPeak[i] ) && $.high > v_rbbMainLastPeak[i] && (na(v_rbbMainLastShortAnchor[i] ) || $unequal(v_rbbMainUpAnchor[i],v_rbbMainLastShortAnchor[i]) ) ;v_rbbNewLong[i]=v_rbbDown[i] && v_rbbMainDownBroke[i] && ! na(v_rbbMainDownAnchor[i] ) && ! na(v_rbbMainLastTrough[i] ) && $.low < v_rbbMainLastTrough[i] && (na(v_rbbMainLastLongAnchor[i] ) || $unequal(v_rbbMainDownAnchor[i],v_rbbMainLastLongAnchor[i]) ) ;v_rbbNewShort[i]=v_rbbNewShort[i] && (na(v_rbbMainUpRunExtreme[i] ) || $.high > v_rbbMainUpRunExtreme[i] ) ;v_rbbNewLong[i]=v_rbbNewLong[i] && (na(v_rbbMainDownRunExtreme[i] ) || $.low < v_rbbMainDownRunExtreme[i] ) ;if(v_rbbNewShort[i] ){v_rbbMainUpRunExtreme[i]=$.high ;}if(v_rbbNewLong[i] ){v_rbbMainDownRunExtreme[i]=$.low ;}if(! na(v_rbbMainShortOrigin[i] ) && ($.bar_index - v_rbbMainShortOrigin[i] > v_rbbMainConfirmBars[i] || $.high > v_rbbMainShortExtreme[i] ) ){if($.bar_index - v_rbbMainShortOrigin[i] <= v_rbbMainConfirmBars[i] && $.high > v_rbbMainShortExtreme[i] && v_rbbDown[i] && $.close < v_rbbMainShortExtreme[i] && $.high > v_rbbMainLastPeak[i] && ! na(v_rbbMainShortAnchor[i] ) ){v_rbbMainShortOrigin[i]=$.bar_index ;v_rbbMainShortExtreme[i]=$.high ;}else{v_rbbMainShortOrigin[i]=NaN ;}}if(! na(v_rbbMainLongOrigin[i] ) && ($.bar_index - v_rbbMainLongOrigin[i] > v_rbbMainConfirmBars[i] || $.low < v_rbbMainLongExtreme[i] ) ){if($.bar_index - v_rbbMainLongOrigin[i] <= v_rbbMainConfirmBars[i] && $.low < v_rbbMainLongExtreme[i] && v_rbbUp[i] && $.close > v_rbbMainLongExtreme[i] && $.low < v_rbbMainLastTrough[i] && ! na(v_rbbMainLongAnchor[i] ) ){v_rbbMainLongOrigin[i]=$.bar_index ;v_rbbMainLongExtreme[i]=$.low ;}else{v_rbbMainLongOrigin[i]=NaN ;}}if(v_rbbNewShort[i] && (na(v_rbbPreviousHH[i] ) || v_rbbMainUpZoneHigh[i] <= v_rbbPreviousHH[i] ) ){v_rbbMainShortOrigin[i]=$.bar_index ;v_rbbMainShortAnchor[i]=v_rbbMainUpAnchor[i] ;v_rbbMainShortExtreme[i]=$.high ;v_rbbMainShortBoundary[i]=v_rbbMainUpZoneLow[i] ;v_rbbMainShortZoneHigh[i]=v_rbbMainUpZoneHigh[i] ;}if(v_rbbNewLong[i] && (na(v_rbbPreviousLL[i] ) || v_rbbMainDownZoneLow[i] >= v_rbbPreviousLL[i] ) ){v_rbbMainLongOrigin[i]=$.bar_index ;v_rbbMainLongAnchor[i]=v_rbbMainDownAnchor[i] ;v_rbbMainLongExtreme[i]=$.low ;v_rbbMainLongBoundary[i]=v_rbbMainDownZoneHigh[i] ;v_rbbMainLongZoneLow[i]=v_rbbMainDownZoneLow[i] ;}if(v_rbbTurnLong[i] && (na(v_rbbPreviousLL[i] ) || v_rbbTurnLongBottom[i] >= v_rbbPreviousLL[i] ) ){v_rbbMainLongOrigin[i]=$.bar_index ;v_rbbMainLongAnchor[i]=v_rbbTurnLongAnchor[i] ;v_rbbMainLongExtreme[i]=$.low ;v_rbbMainLongBoundary[i]=v_rbbTurnLongTop[i] ;v_rbbMainLongZoneLow[i]=v_rbbTurnLongBottom[i] ;}if(v_rbbTurnShort[i] && (na(v_rbbPreviousHH[i] ) || v_rbbTurnShortTop[i] <= v_rbbPreviousHH[i] ) ){v_rbbMainShortOrigin[i]=$.bar_index ;v_rbbMainShortAnchor[i]=v_rbbTurnShortAnchor[i] ;v_rbbMainShortExtreme[i]=$.high ;v_rbbMainShortBoundary[i]=v_rbbTurnShortBottom[i] ;v_rbbMainShortZoneHigh[i]=v_rbbTurnShortTop[i] ;}if(! na(v_rbbMainShortOrigin[i] ) && $.bar_index >= v_rbbMainShortOrigin[i] && $.bar_index - v_rbbMainShortOrigin[i] <= v_rbbMainConfirmBars[i] && $.close < v_rbbMainShortBoundary[i] ){v_rbbMainShort[i]=true ;v_rbbMainShortConfirmedOrigin[i]=v_rbbMainShortOrigin[i] ;v_rbbMainLastShortAnchor[i]=v_rbbMainShortAnchor[i] ;v_rbbMainShortOrigin[i]=NaN ;}if(! na(v_rbbMainLongOrigin[i] ) && $.bar_index >= v_rbbMainLongOrigin[i] && $.bar_index - v_rbbMainLongOrigin[i] <= v_rbbMainConfirmBars[i] && $.close > v_rbbMainLongBoundary[i] ){v_rbbMainLong[i]=true ;v_rbbMainLongConfirmedOrigin[i]=v_rbbMainLongOrigin[i] ;v_rbbMainLastLongAnchor[i]=v_rbbMainLongAnchor[i] ;v_rbbMainLongOrigin[i]=NaN ;}}v_rbbPivotH[i]=v_rbbMainEnabled[i] && v_rbbPivotShow[i] && barstate.isconfirmed && ! na(v_rbbMainPH[i] ) ;v_rbbPivotL[i]=v_rbbMainEnabled[i] && v_rbbPivotShow[i] && barstate.isconfirmed && ! na(v_rbbMainPL[i] ) ;v_rbbHH[i]=v_rbbPivotH[i] && ! na(v_rbbMainLastPeak[i] ) && v_rbbMainPH[i] > v_rbbMainLastPeak[i] ;v_rbbLH[i]=v_rbbPivotH[i] && ! na(v_rbbMainLastPeak[i] ) && v_rbbMainPH[i] < v_rbbMainLastPeak[i] ;v_rbbEQH[i]=v_rbbPivotH[i] && ! na(v_rbbMainLastPeak[i] ) && v_rbbMainPH[i] == v_rbbMainLastPeak[i] ;v_rbbLL[i]=v_rbbPivotL[i] && ! na(v_rbbMainLastTrough[i] ) && v_rbbMainPL[i] < v_rbbMainLastTrough[i] ;v_rbbHL[i]=v_rbbPivotL[i] && ! na(v_rbbMainLastTrough[i] ) && v_rbbMainPL[i] > v_rbbMainLastTrough[i] ;v_rbbEQL[i]=v_rbbPivotL[i] && ! na(v_rbbMainLastTrough[i] ) && v_rbbMainPL[i] == v_rbbMainLastTrough[i] ;$.plotshape(22,v_rbbHH[i] , {__n:1,title:"RBB HH" , text:"HH" , style:$.shape.triangledown , location:$.location.abovebar , color:color.new("#F28B82" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(23,v_rbbLH[i] , {__n:1,title:"RBB LH" , text:"LH" , style:$.shape.triangledown , location:$.location.abovebar , color:color.new("#F28B82" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(24,v_rbbEQH[i] , {__n:1,title:"RBB EQH" , text:"EQH" , style:$.shape.triangledown , location:$.location.abovebar , color:color.new("#F28B82" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(25,v_rbbPivotH[i] && na(v_rbbMainLastPeak[i] ) , {__n:1,title:"RBB ilk tepe" , text:"H" , style:$.shape.triangledown , location:$.location.abovebar , color:color.new("#F28B82" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(26,v_rbbLL[i] , {__n:1,title:"RBB LL" , text:"LL" , style:$.shape.triangleup , location:$.location.belowbar , color:color.new("#80BFFF" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(27,v_rbbHL[i] , {__n:1,title:"RBB HL" , text:"HL" , style:$.shape.triangleup , location:$.location.belowbar , color:color.new("#80BFFF" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(28,v_rbbEQL[i] , {__n:1,title:"RBB EQL" , text:"EQL" , style:$.shape.triangleup , location:$.location.belowbar , color:color.new("#80BFFF" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(29,v_rbbPivotL[i] && na(v_rbbMainLastTrough[i] ) , {__n:1,title:"RBB ilk dip" , text:"L" , style:$.shape.triangleup , location:$.location.belowbar , color:color.new("#80BFFF" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;if(barstate.isconfirmed ){if(v_rbbHH[i] ){v_rbbPreviousHH[i]=v_rbbMainPH[i] ;}if(v_rbbLL[i] ){v_rbbPreviousLL[i]=v_rbbMainPL[i] ;}if(! na(v_rbbMainPH[i] ) ){v_rbbMainLastPeak[i]=v_rbbMainPH[i] ;}if(! na(v_rbbMainPL[i] ) ){v_rbbMainLastTrough[i]=v_rbbMainPL[i] ;}}if(v_rbbMainShow[i] && v_rbbMainLong[i] && ! v_rbbMainShort[i] ){$uf(30,f_f_rbbMainAddZone,v_rbbMainLongAnchor[i] , v_rbbMainLongBoundary[i] , v_rbbMainLongZoneLow[i] , v_rbbMainBuyFill[i] ) ;}if(v_rbbMainShow[i] && v_rbbMainShort[i] && ! v_rbbMainLong[i] ){$uf(31,f_f_rbbMainAddZone,v_rbbMainShortAnchor[i] , v_rbbMainShortZoneHigh[i] , v_rbbMainShortBoundary[i] , v_rbbMainSellFill[i] ) ;}if(i===0){v_revPendingShortBox[i]=NaN ;}if(i===0){v_revPendingLongBox[i]=NaN ;}if(i===0){v_revPendingShortAnchor[i]=NaN ;}if(i===0){v_revPendingLongAnchor[i]=NaN ;}v_revActiveShortRbb[i]=! na(v_rbbMainShortOrigin[i] ) || v_rbbMainShort[i] ;v_revActiveLongRbb[i]=! na(v_rbbMainLongOrigin[i] ) || v_rbbMainLong[i] ;if(barstate.isconfirmed ){if(! v_rbbMainShow[i] || na(v_rbbMainShortOrigin[i] ) || $unequal(v_revPendingShortAnchor[i],v_rbbMainShortAnchor[i]) ){if(! na(v_revPendingShortBox[i] ) ){box.delete(v_revPendingShortBox[i] ) ;}v_revPendingShortBox[i]=NaN ;v_revPendingShortAnchor[i]=NaN ;}if(v_rbbMainShow[i] && ! na(v_rbbMainShortOrigin[i] ) && na(v_revPendingShortBox[i] ) ){v_revPendingShortBox[i]=box.new({__n:1,left:v_rbbMainShortAnchor[i] , right:v_rbbMainShortAnchor[i] + v_rbbMainBoxLength[i] , top:v_rbbMainShortZoneHigh[i] , bottom:v_rbbMainShortBoundary[i] , border_color:color.new("#F28B82" , 30 ) , border_width:1 , bgcolor:color.new(v_rbbMainSellFill[i] , 35 ) }) ;v_revPendingShortAnchor[i]=v_rbbMainShortAnchor[i] ;}if(! v_rbbMainShow[i] || na(v_rbbMainLongOrigin[i] ) || $unequal(v_revPendingLongAnchor[i],v_rbbMainLongAnchor[i]) ){if(! na(v_revPendingLongBox[i] ) ){box.delete(v_revPendingLongBox[i] ) ;}v_revPendingLongBox[i]=NaN ;v_revPendingLongAnchor[i]=NaN ;}if(v_rbbMainShow[i] && ! na(v_rbbMainLongOrigin[i] ) && na(v_revPendingLongBox[i] ) ){v_revPendingLongBox[i]=box.new({__n:1,left:v_rbbMainLongAnchor[i] , right:v_rbbMainLongAnchor[i] + v_rbbMainBoxLength[i] , top:v_rbbMainLongBoundary[i] , bottom:v_rbbMainLongZoneLow[i] , border_color:color.new("#80BFFF" , 30 ) , border_width:1 , bgcolor:color.new(v_rbbMainBuyFill[i] , 35 ) }) ;v_revPendingLongAnchor[i]=v_rbbMainLongAnchor[i] ;}}if(i===0){v_revHH[i]=NaN ;}if(i===0){v_revLL[i]=NaN ;}if(i===0){v_revHHBodyTop[i]=NaN ;}if(i===0){v_revLLBodyBottom[i]=NaN ;}if(barstate.isconfirmed ){if(v_rbbHH[i] ){v_revHH[i]=v_rbbMainPH[i] ;v_revHHBodyTop[i]=math.max(H("open",(v_rbbPivotBars[i] )) , H("close",(v_rbbPivotBars[i] )) ) ;}if(v_rbbLL[i] ){v_revLL[i]=v_rbbMainPL[i] ;v_revLLBodyBottom[i]=math.min(H("open",(v_rbbPivotBars[i] )) , H("close",(v_rbbPivotBars[i] )) ) ;}}v_revMacdEnabled[i]=$.input.bool(32,true , "MACD histogram uyumsuzluğu · erken LONG/SHORT" ) ;v_revMomentumAllPeriods[i]=$.input.bool(33,true , "Momentum LONG/SHORT · tüm zaman dilimleri" ) ;v_revMomentumScope[i]=$.timeframe.isdaily || v_revMomentumAllPeriods[i] ;v_revArsiEnabled[i]=$.input.bool(34,true , "ARSI 14 / TMA 3 uyumsuzluğu · erken LONG/SHORT" ) ;v_revArsiUpper[i]=ta.highest(35,$.close , 14 ) ;v_revArsiLower[i]=ta.lowest(36,$.close , 14 ) ;v_revArsiRange[i]=v_revArsiUpper[i] - v_revArsiLower[i] ;v_revArsiChange[i]=v_revArsiUpper[i] > v_revArsiUpper[i-(1 )] ? v_revArsiRange[i] : v_revArsiLower[i] < v_revArsiLower[i-(1 )] ? - v_revArsiRange[i] : $.close - H("close",(1 )) ;v_revArsiNumerator[i]=ta.rma(37,v_revArsiChange[i] , 14 ) ;v_revArsiDenom[i]=ta.rma(38,math.abs(v_revArsiChange[i] ) , 14 ) ;v_revArsiRaw[i]=$unequal(v_revArsiDenom[i],0) ? v_revArsiNumerator[i] / v_revArsiDenom[i] * 50 + 50 : 50 ;v_revArsiTma[i]=ta.rma(39,ta.ema(40,v_revArsiRaw[i] , 3 ) , 3 ) ;v_revMacdLine[i]=ta.ema(41,$.close , 12 ) - ta.ema(42,$.close , 26 ) ;v_revMacdHist[i]=v_revMacdLine[i] - ta.ema(43,v_revMacdLine[i] , 9 ) ;if(i===0){v_revMacdLastPivot[i]=NaN ;}if(i===0){v_revMacdRefHigh[i]=NaN ;}if(i===0){v_revMacdRefHist[i]=NaN ;}if(i===0){v_revArsiRef[i]=NaN ;}if(i===0){v_revMacdMaxHigh[i]=NaN ;}if(i===0){v_revMacdRunHigh[i]=NaN ;}if(i===0){v_revMacdRunHist[i]=NaN ;}if(i===0){v_revMacdRunRefHist[i]=NaN ;}if(i===0){v_revArsiRunRef[i]=NaN ;}v_revMacdCandidate[i]=false ;v_revArsiCandidate[i]=false ;v_revMacdCandidateHigh[i]=NaN ;if(barstate.isconfirmed && v_rbbMainEnabled[i] ){if(! na(v_rbbMainPH[i] ) ){v_revMacdRefHigh[i]=v_rbbMainPH[i] ;v_revMacdRefHist[i]=v_revMacdHist[i-(v_rbbPivotBars[i] )] ;v_revArsiRef[i]=v_revArsiTma[i-(v_rbbPivotBars[i] )] ;v_revMacdMaxHigh[i]=v_rbbMainPH[i] ;}if(! na(v_rbbMainPH[i] ) ){v_revMacdLastPivot[i]=v_rbbMainPH[i] ;}if(! na(v_revMacdRunHigh[i] ) ){if($.high > v_revMacdRunHigh[i] ){v_revMacdRunHigh[i]=$.high ;v_revMacdRunHist[i]=v_revMacdHist[i] ;v_revMacdMaxHigh[i]=math.max(nz(v_revMacdMaxHigh[i] , $.high ) , $.high ) ;}else{v_revMacdCandidate[i]=v_revMomentumScope[i] && v_revMacdEnabled[i] && v_revMacdHist[i] < v_revMacdRunRefHist[i] ;v_revArsiCandidate[i]=v_revMomentumScope[i] && v_revArsiEnabled[i] && ! na(v_revArsiRunRef[i] ) && v_revArsiTma[i] < v_revArsiRunRef[i] ;v_revMacdCandidateHigh[i]=v_revMacdRunHigh[i] ;v_revMacdRunHigh[i]=NaN ;v_revMacdRunHist[i]=NaN ;v_revMacdRunRefHist[i]=NaN ;v_revArsiRunRef[i]=NaN ;}}if(na(v_revMacdRunHigh[i] ) && ! na(v_revMacdRefHigh[i] ) && ! na(v_revMacdRefHist[i] ) && $.close > $.open && $.high > math.max(v_revMacdRefHigh[i] , nz(v_revMacdMaxHigh[i] , v_revMacdRefHigh[i] ) ) ){v_revMacdRunHigh[i]=$.high ;v_revMacdRunHist[i]=v_revMacdHist[i] ;v_revMacdRunRefHist[i]=v_revMacdRefHist[i] ;v_revArsiRunRef[i]=v_revArsiRef[i] ;v_revMacdMaxHigh[i]=$.high ;}}if(i===0){v_revMacdLongLastPivot[i]=NaN ;}if(i===0){v_revMacdRefLow[i]=NaN ;}if(i===0){v_revMacdLongRefHist[i]=NaN ;}if(i===0){v_revArsiLongRef[i]=NaN ;}if(i===0){v_revMacdMinLow[i]=NaN ;}if(i===0){v_revMacdRunLow[i]=NaN ;}if(i===0){v_revMacdLongRunHist[i]=NaN ;}if(i===0){v_revMacdLongRunRefHist[i]=NaN ;}if(i===0){v_revArsiLongRunRef[i]=NaN ;}v_revMacdLongCandidate[i]=false ;v_revArsiLongCandidate[i]=false ;v_revMacdLongCandidateLow[i]=NaN ;if(barstate.isconfirmed && v_rbbMainEnabled[i] ){if(! na(v_rbbMainPL[i] ) ){v_revMacdRefLow[i]=v_rbbMainPL[i] ;v_revMacdLongRefHist[i]=v_revMacdHist[i-(v_rbbPivotBars[i] )] ;v_revArsiLongRef[i]=v_revArsiTma[i-(v_rbbPivotBars[i] )] ;v_revMacdMinLow[i]=v_rbbMainPL[i] ;}if(! na(v_rbbMainPL[i] ) ){v_revMacdLongLastPivot[i]=v_rbbMainPL[i] ;}if(! na(v_revMacdRunLow[i] ) ){if($.low < v_revMacdRunLow[i] ){v_revMacdRunLow[i]=$.low ;v_revMacdLongRunHist[i]=v_revMacdHist[i] ;v_revMacdMinLow[i]=math.min(nz(v_revMacdMinLow[i] , $.low ) , $.low ) ;}else{v_revMacdLongCandidate[i]=v_revMomentumScope[i] && v_revMacdEnabled[i] && v_revMacdHist[i] > v_revMacdLongRunRefHist[i] ;v_revArsiLongCandidate[i]=v_revMomentumScope[i] && v_revArsiEnabled[i] && ! na(v_revArsiLongRunRef[i] ) && v_revArsiTma[i] > v_revArsiLongRunRef[i] ;v_revMacdLongCandidateLow[i]=v_revMacdRunLow[i] ;v_revMacdRunLow[i]=NaN ;v_revMacdLongRunHist[i]=NaN ;v_revMacdLongRunRefHist[i]=NaN ;v_revArsiLongRunRef[i]=NaN ;}}if(na(v_revMacdRunLow[i] ) && ! na(v_revMacdRefLow[i] ) && ! na(v_revMacdLongRefHist[i] ) && $.close < $.open && $.low < math.min(v_revMacdRefLow[i] , nz(v_revMacdMinLow[i] , v_revMacdRefLow[i] ) ) ){v_revMacdRunLow[i]=$.low ;v_revMacdLongRunHist[i]=v_revMacdHist[i] ;v_revMacdLongRunRefHist[i]=v_revMacdLongRefHist[i] ;v_revArsiLongRunRef[i]=v_revArsiLongRef[i] ;v_revMacdMinLow[i]=$.low ;}}v_revHiddenEnabled[i]=$.input.bool(44,true , "Gizli ARSI uyumsuzluğu · LONG/SHORT" ) ;if(i===0){v_hidRefLow[i]=NaN ;}if(i===0){v_hidRefHigh[i]=NaN ;}if(i===0){v_hidRefLowRsi[i]=NaN ;}if(i===0){v_hidRefHighRsi[i]=NaN ;}if(i===0){v_hidRefLowAt[i]=NaN ;}if(i===0){v_hidRefHighAt[i]=NaN ;}if(i===0){v_hidLongLow[i]=NaN ;}if(i===0){v_hidLongRsi[i]=NaN ;}if(i===0){v_hidLongAt[i]=NaN ;}if(i===0){v_hidShortHigh[i]=NaN ;}if(i===0){v_hidShortRsi[i]=NaN ;}if(i===0){v_hidShortAt[i]=NaN ;}v_hidPL[i]=ta.pivotlow(45,$.low , 5 , 3 ) ;v_hidPH[i]=ta.pivothigh(46,$.high , 5 , 3 ) ;v_hidLong[i]=false ;v_hidShort[i]=false ;if(barstate.isconfirmed ){if(! na(v_hidPL[i] ) && ! na(v_hidRefLow[i] ) && $.bar_index - 3 > v_hidRefLowAt[i] && v_hidPL[i] > v_hidRefLow[i] && v_revArsiTma[i-(3 )] < v_hidRefLowRsi[i] ){v_hidLongAt[i]=$.bar_index ;v_hidLongLow[i]=v_hidPL[i] ;v_hidLongRsi[i]=v_hidRefLowRsi[i] ;}if(! na(v_hidPH[i] ) && ! na(v_hidRefHigh[i] ) && $.bar_index - 3 > v_hidRefHighAt[i] && v_hidPH[i] < v_hidRefHigh[i] && v_revArsiTma[i-(3 )] > v_hidRefHighRsi[i] ){v_hidShortAt[i]=$.bar_index ;v_hidShortHigh[i]=v_hidPH[i] ;v_hidShortRsi[i]=v_hidRefHighRsi[i] ;}if(! na(v_hidLongAt[i] ) ){if($.bar_index - v_hidLongAt[i] > 6 || $.low < v_hidLongLow[i] ){v_hidLongAt[i]=NaN ;}else if(v_revArsiTma[i] > v_revArsiTma[i-(1 )] && v_revArsiTma[i-(1 )] <= v_revArsiTma[i-(2 )] && v_revArsiTma[i] < v_hidLongRsi[i] ){v_hidLong[i]=true ;v_hidLongAt[i]=NaN ;}}if(! na(v_hidShortAt[i] ) ){if($.bar_index - v_hidShortAt[i] > 6 || $.high > v_hidShortHigh[i] ){v_hidShortAt[i]=NaN ;}else if(v_revArsiTma[i] < v_revArsiTma[i-(1 )] && v_revArsiTma[i-(1 )] >= v_revArsiTma[i-(2 )] && v_revArsiTma[i] > v_hidShortRsi[i] ){v_hidShort[i]=true ;v_hidShortAt[i]=NaN ;}}if(! na(v_rbbMainPL[i] ) ){v_hidRefLow[i]=v_rbbMainPL[i] ;v_hidRefLowRsi[i]=v_revArsiTma[i-(v_rbbPivotBars[i] )] ;v_hidRefLowAt[i]=$.bar_index - v_rbbPivotBars[i] ;}if(! na(v_rbbMainPH[i] ) ){v_hidRefHigh[i]=v_rbbMainPH[i] ;v_hidRefHighRsi[i]=v_revArsiTma[i-(v_rbbPivotBars[i] )] ;v_hidRefHighAt[i]=$.bar_index - v_rbbPivotBars[i] ;}}if(i===0){v_revSide[i]=0 ;}if(i===0){v_revAt[i]=NaN ;}if(i===0){v_revFlipLevel[i]=NaN ;}if(i===0){v_revFavorable[i]=NaN ;}if(i===0){v_revBodySide[i]=0 ;}if(i===0){v_revBodyLevel[i]=NaN ;}v_revBreakLong[i]=false ;v_revBreakShort[i]=false ;v_revBodyLong[i]=false ;v_revBodyShort[i]=false ;v_revMainLongSignal[i]=v_rbbMainLong[i] && ! v_rbbMainShort[i] && $unequal(v_revSide[i],1) ;v_revMainShortSignal[i]=v_rbbMainShort[i] && ! v_rbbMainLong[i] && $unequal(v_revSide[i],- 1) ;if(v_rbbMainEnabled[i] && barstate.isconfirmed ){v_freshLong[i]=v_revMainLongSignal[i] ;v_freshShort[i]=v_revMainShortSignal[i] ;if(v_freshLong[i] || v_freshShort[i] ){v_revSide[i]=v_freshLong[i] ? 1 : - 1 ;v_revAt[i]=$.bar_index ;v_revFlipLevel[i]=v_freshLong[i] ? v_rbbMainLongExtreme[i] : v_rbbMainShortExtreme[i] ;v_revFavorable[i]=v_freshLong[i] ? $.high : $.low ;if($unequal(v_revBodySide[i],v_revSide[i]) ){v_revBodySide[i]=0 ;v_revBodyLevel[i]=NaN ;}}else if($unequal(v_revSide[i],0) && ! na(v_revAt[i] ) ){v_age[i]=$.bar_index - v_revAt[i] ;v_oldExtreme[i]=v_revFavorable[i] ;v_revFavorable[i]=v_revSide[i] == 1 ? math.max(v_revFavorable[i] , $.high ) : math.min(v_revFavorable[i] , $.low ) ;v_nextSide[i]=0 ;if(v_revBodySide[i] == 1 && $.close <= v_revBodyLevel[i] ){v_revBodyShort[i]=true ;v_nextSide[i]=- 1 ;}else if(v_revBodySide[i] == - 1 && $.close >= v_revBodyLevel[i] ){v_revBodyLong[i]=true ;v_nextSide[i]=1 ;}else if(v_age[i] >= 1 && v_age[i] <= 90 && v_revSide[i] == - 1 && ! na(v_revHH[i] ) && H("close",(1 )) <= v_revHH[i] && $.close > v_revHH[i] ){v_revBreakLong[i]=true ;v_nextSide[i]=1 ;}else if(v_age[i] >= 1 && v_age[i] <= 90 && v_revSide[i] == 1 && ! na(v_revLL[i] ) && H("close",(1 )) >= v_revLL[i] && $.close < v_revLL[i] ){v_revBreakShort[i]=true ;v_nextSide[i]=- 1 ;}else if(v_age[i] >= 1 && v_age[i] <= 28 && v_revSide[i] == - 1 && ! na(v_revFlipLevel[i] ) && $.close > v_revFlipLevel[i] ){v_rbbFlipLong[i]=true ;v_nextSide[i]=1 ;}else if(v_age[i] >= 1 && v_age[i] <= 28 && v_revSide[i] == 1 && ! na(v_revFlipLevel[i] ) && $.close < v_revFlipLevel[i] ){v_rbbFlipShort[i]=true ;v_nextSide[i]=- 1 ;}if($unequal(v_nextSide[i],0) ){v_revSide[i]=v_nextSide[i] ;v_revAt[i]=$.bar_index ;v_revFlipLevel[i]=v_revFavorable[i] ;v_revFavorable[i]=v_nextSide[i] == 1 ? $.high : $.low ;v_revBodySide[i]=v_revBreakLong[i] ? 1 : v_revBreakShort[i] ? - 1 : 0 ;v_revBodyLevel[i]=v_revBreakLong[i] ? v_revHHBodyTop[i] : v_revBreakShort[i] ? v_revLLBodyBottom[i] : NaN ;}}}v_revDivergencePriceConfirm[i]=$.input.bool(47,true , "NU/GU · iki mum kırılımıyla üç mum teyit" ) ;if(i===0){v_pendingNULAt[i]=NaN ;}if(i===0){v_pendingNULBound[i]=NaN ;}v_pendingNULGo[i]=false ;if(barstate.isconfirmed ){if(v_revSide[i] == 1 || v_revSide[i] != nz(v_revSide[i-(1 )] , 0 ) ){v_pendingNULAt[i]=NaN ;}else{if(v_revArsiLongCandidate[i] && ! v_revArsiCandidate[i] ){v_pendingNULAt[i]=$.bar_index ;v_pendingNULBound[i]=v_revMacdLongCandidateLow[i] ;if(! na(v_revLL[i] ) && $.close > v_revLL[i] ){v_pendingNULGo[i]=true ;v_pendingNULAt[i]=NaN ;}}if(! na(v_pendingNULAt[i] ) ){if($.bar_index - v_pendingNULAt[i] > 3 || $.low < v_pendingNULBound[i] ){v_pendingNULAt[i]=NaN ;}else if($.close > v_breakHigh[i] ){v_pendingNULGo[i]=true ;v_pendingNULAt[i]=NaN ;}}}}if(i===0){v_pendingNUSAt[i]=NaN ;}if(i===0){v_pendingNUSBound[i]=NaN ;}v_pendingNUSGo[i]=false ;if(barstate.isconfirmed ){if(v_revSide[i] == - 1 || v_revSide[i] != nz(v_revSide[i-(1 )] , 0 ) ){v_pendingNUSAt[i]=NaN ;}else{if(v_revArsiCandidate[i] && ! v_revArsiLongCandidate[i] ){v_pendingNUSAt[i]=$.bar_index ;v_pendingNUSBound[i]=v_revMacdCandidateHigh[i] ;if(! na(v_revHH[i] ) && $.close < v_revHH[i] ){v_pendingNUSGo[i]=true ;v_pendingNUSAt[i]=NaN ;}}if(! na(v_pendingNUSAt[i] ) ){if($.bar_index - v_pendingNUSAt[i] > 3 || $.high > v_pendingNUSBound[i] ){v_pendingNUSAt[i]=NaN ;}else if($.close < v_breakLow[i] ){v_pendingNUSGo[i]=true ;v_pendingNUSAt[i]=NaN ;}}}}if(i===0){v_pendingGULAt[i]=NaN ;}if(i===0){v_pendingGULBound[i]=NaN ;}v_pendingGULGo[i]=false ;if(barstate.isconfirmed ){if(v_revSide[i] == 1 || v_revSide[i] != nz(v_revSide[i-(1 )] , 0 ) ){v_pendingGULAt[i]=NaN ;}else{if(v_hidLong[i] && ! v_hidShort[i] && v_revHiddenEnabled[i] ){v_pendingGULAt[i]=$.bar_index ;v_pendingGULBound[i]=v_hidLongLow[i] ;if(! na(v_revLL[i] ) && $.close > v_revLL[i] ){v_pendingGULGo[i]=true ;v_pendingGULAt[i]=NaN ;}}if(! na(v_pendingGULAt[i] ) ){if($.bar_index - v_pendingGULAt[i] > 3 || $.low < v_pendingGULBound[i] ){v_pendingGULAt[i]=NaN ;}else if($.close > v_breakHigh[i] ){v_pendingGULGo[i]=true ;v_pendingGULAt[i]=NaN ;}}}}if(i===0){v_pendingGUSAt[i]=NaN ;}if(i===0){v_pendingGUSBound[i]=NaN ;}v_pendingGUSGo[i]=false ;if(barstate.isconfirmed ){if(v_revSide[i] == - 1 || v_revSide[i] != nz(v_revSide[i-(1 )] , 0 ) ){v_pendingGUSAt[i]=NaN ;}else{if(v_hidShort[i] && ! v_hidLong[i] && v_revHiddenEnabled[i] ){v_pendingGUSAt[i]=$.bar_index ;v_pendingGUSBound[i]=v_hidShortHigh[i] ;if(! na(v_revHH[i] ) && $.close < v_revHH[i] ){v_pendingGUSGo[i]=true ;v_pendingGUSAt[i]=NaN ;}}if(! na(v_pendingGUSAt[i] ) ){if($.bar_index - v_pendingGUSAt[i] > 3 || $.high > v_pendingGUSBound[i] ){v_pendingGUSAt[i]=NaN ;}else if($.close < v_breakLow[i] ){v_pendingGUSGo[i]=true ;v_pendingGUSAt[i]=NaN ;}}}}if(v_revDivergencePriceConfirm[i] ){v_revArsiLongCandidate[i]=v_pendingNULGo[i] ;v_revArsiCandidate[i]=v_pendingNUSGo[i] ;v_revMacdLongCandidateLow[i]=v_pendingNULGo[i] ? v_pendingNULBound[i] : v_revMacdLongCandidateLow[i] ;v_revMacdCandidateHigh[i]=v_pendingNUSGo[i] ? v_pendingNUSBound[i] : v_revMacdCandidateHigh[i] ;v_hidLong[i]=v_pendingGULGo[i] ;v_hidShort[i]=v_pendingGUSGo[i] ;}v_revMacdShort[i]=v_revArsiCandidate[i] && ! v_revArsiLongCandidate[i] && $unequal(v_revSide[i],- 1) && ! v_rbbMainLong[i] && ! v_rbbMainShort[i] && ! v_rbbFlipLong[i] && ! v_rbbFlipShort[i] && ! v_revBreakLong[i] && ! v_revBreakShort[i] && ! v_revBodyLong[i] && ! v_revBodyShort[i] ;v_revMacdLong[i]=v_revArsiLongCandidate[i] && ! v_revArsiCandidate[i] && $unequal(v_revSide[i],1) && ! v_rbbMainLong[i] && ! v_rbbMainShort[i] && ! v_rbbFlipLong[i] && ! v_rbbFlipShort[i] && ! v_revBreakLong[i] && ! v_revBreakShort[i] && ! v_revBodyLong[i] && ! v_revBodyShort[i] ;v_revHiddenFallback[i]=v_revHiddenEnabled[i] && v_revMomentumScope[i] && barstate.isconfirmed && ! v_revMainLongSignal[i] && ! v_revMainShortSignal[i] && ! v_rbbFlipLong[i] && ! v_rbbFlipShort[i] && ! v_revBreakLong[i] && ! v_revBreakShort[i] && ! v_revBodyLong[i] && ! v_revBodyShort[i] && ! v_revMacdLong[i] && ! v_revMacdShort[i] ;v_revHiddenLong[i]=v_revHiddenFallback[i] && v_hidLong[i] && ! v_hidShort[i] && $unequal(v_revSide[i],1) ;v_revHiddenShort[i]=v_revHiddenFallback[i] && v_hidShort[i] && ! v_hidLong[i] && $unequal(v_revSide[i],- 1) ;if(v_revMacdShort[i] || v_revMacdLong[i] || v_revHiddenLong[i] || v_revHiddenShort[i] ){v_revSide[i]=v_revMacdLong[i] || v_revHiddenLong[i] ? 1 : - 1 ;v_revAt[i]=$.bar_index ;v_revFlipLevel[i]=v_revHiddenLong[i] ? (v_revDivergencePriceConfirm[i] ? v_pendingGULBound[i] : v_hidLongLow[i] ) : v_revHiddenShort[i] ? (v_revDivergencePriceConfirm[i] ? v_pendingGUSBound[i] : v_hidShortHigh[i] ) : v_revMacdLong[i] ? v_revMacdLongCandidateLow[i] : v_revMacdCandidateHigh[i] ;v_revFavorable[i]=v_revMacdLong[i] ? $.high : $.low ;v_revBodySide[i]=0 ;v_revBodyLevel[i]=NaN ;}v_rbbOutputLong[i]=v_revMainLongSignal[i] || v_rbbFlipLong[i] || v_revBreakLong[i] || v_revBodyLong[i] || v_revMacdLong[i] || v_revHiddenLong[i] ;v_rbbOutputShort[i]=v_revMainShortSignal[i] || v_rbbFlipShort[i] || v_revBreakShort[i] || v_revBodyShort[i] || v_revMacdShort[i] || v_revHiddenShort[i] ;v_revPartialPct[i]=$.input.int(48,75 , "İzleme kırılımında ara kâr %" , {__n:1,options:[0 , 25 , 50 , 75 ] }) ;v_revShowProtection[i]=$.input.bool(49,true , "REV-CZF stop ve ara kâr işaretleri" ) ;if(i===0){v_revManagedSide[i]=0 ;}if(i===0){v_revManagedAt[i]=NaN ;}if(i===0){v_revManagedEntry[i]=NaN ;}if(i===0){v_revSignalBound[i]=NaN ;}if(i===0){v_revTpStop[i]=NaN ;}if(i===0){v_revManagedArmed[i]=false ;}if(i===0){v_revManagedStop[i]=NaN ;}if(i===0){v_revManagedWatch[i]=NaN ;}if(i===0){v_revManagedPartial[i]=false ;}v_revAddLong[i]=false ;v_revAddShort[i]=false ;v_revPartialLong[i]=false ;v_revPartialShort[i]=false ;v_revProtectLong[i]=false ;v_revProtectShort[i]=false ;v_revStopReverse[i]=0 ;v_revLineSell[i]=! na(v_sellAt[i] ) ? v_breakLow[i] : NaN ;v_revLineBuy[i]=! na(v_buyAt[i] ) ? v_breakHigh[i] : NaN ;v_drawLong[i]=v_revManagedSide[i] == 1 && ! na(v_revManagedWatch[i] ) && ! v_revManagedPartial[i] ? v_breakLow[i] : v_revLineSell[i] ;v_drawShort[i]=v_revManagedSide[i] == - 1 && ! na(v_revManagedWatch[i] ) && ! v_revManagedPartial[i] ? v_breakHigh[i] : v_revLineBuy[i] ;v_revDelayEntry[i]=$.input.bool(50,true , "REV · sonraki tek mum renk teyidi" ) ;if(i===0){v_strictSide[i]=0 ;}if(i===0){v_strictAt[i]=NaN ;}if(i===0){v_strictH[i]=NaN ;}if(i===0){v_strictL[i]=NaN ;}if(i===0){v_strictCause[i]=0 ;}v_strictReady[i]=false ;if(v_revDelayEntry[i] && barstate.isconfirmed ){v_outSide[i]=v_rbbOutputLong[i] && ! v_rbbOutputShort[i] ? 1 : v_rbbOutputShort[i] && ! v_rbbOutputLong[i] ? - 1 : 0 ;if($unequal(v_strictSide[i],0) && v_outSide[i] == - v_strictSide[i] ){v_strictSide[i]=0 ;v_strictAt[i]=NaN ;}if($unequal(v_strictSide[i],0) && $.bar_index > v_strictAt[i] ){if($.bar_index - v_strictAt[i] <= 6 && (v_strictSide[i] == 1 && $.close > v_strictH[i] || v_strictSide[i] == - 1 && $.close < v_strictL[i] ) ){v_rbbOutputLong[i]=v_strictSide[i] == 1 ;v_rbbOutputShort[i]=v_strictSide[i] == - 1 ;v_strictReady[i]=true ;v_strictSide[i]=0 ;v_strictAt[i]=NaN ;}else if($.bar_index - v_strictAt[i] >= 6 ){v_strictSide[i]=0 ;v_strictAt[i]=NaN ;}}if(! v_strictReady[i] && $unequal(v_outSide[i],0) && v_revManagedSide[i] == - v_outSide[i] && (v_outSide[i] == - 1 && ! na(v_revHH[i] ) && $.close > v_revHH[i] || v_outSide[i] == 1 && ! na(v_revLL[i] ) && $.close < v_revLL[i] ) ){if(v_strictSide[i] == 0 ){v_strictSide[i]=v_outSide[i] ;v_strictAt[i]=$.bar_index ;v_strictH[i]=$.high ;v_strictL[i]=$.low ;v_strictCause[i]=v_outSide[i] == 1 ? (v_revHiddenLong[i] ? 2 : v_revMacdLong[i] ? 1 : 0 ) : (v_revHiddenShort[i] ? 2 : v_revMacdShort[i] ? 1 : 0 ) ;}v_rbbOutputLong[i]=false ;v_rbbOutputShort[i]=false ;}}if(barstate.isconfirmed ){v_revNext[i]=v_rbbOutputLong[i] && ! v_rbbOutputShort[i] ? 1 : v_rbbOutputShort[i] && ! v_rbbOutputLong[i] ? - 1 : 0 ;if($unequal(v_revManagedSide[i],0) && v_revManagedArmed[i] ){v_revManagedStop[i]=! na(v_revTpStop[i] ) ? v_revTpStop[i] : v_revManagedSide[i] == 1 ? v_revLL[i] : v_revHH[i] ;}if($unequal(v_revManagedSide[i],0) && ! na(v_revManagedStop[i] ) && v_revManagedSide[i] * ($.close - v_revManagedStop[i] ) < 0 ){v_revProtectLong[i]=v_revManagedSide[i] == 1 ;v_revProtectShort[i]=v_revManagedSide[i] == - 1 ;v_revStopReverse[i]=- v_revManagedSide[i] ;v_revNext[i]=v_revStopReverse[i] ;v_revManagedSide[i]=0 ;v_revManagedArmed[i]=false ;v_revManagedStop[i]=NaN ;v_revManagedWatch[i]=NaN ;}if($unequal(v_revNext[i],0) && v_revNext[i] != v_revManagedSide[i] ){v_revManagedSide[i]=v_revNext[i] ;v_revManagedAt[i]=$.bar_index ;v_revManagedEntry[i]=$.close * (1 + v_revNext[i] * 0.0002 ) ;v_revSignalBound[i]=v_revNext[i] == 1 ? $.low : $.high ;v_revTpStop[i]=NaN ;v_revManagedArmed[i]=false ;v_revManagedStop[i]=NaN ;v_revManagedWatch[i]=NaN ;v_revManagedPartial[i]=false ;}if($unequal(v_revManagedSide[i],0) && $.bar_index > v_revManagedAt[i] && v_revPartialPct[i] > 0 && ! v_revManagedPartial[i] ){v_revLine[i]=v_revManagedSide[i] == 1 ? v_revLineSell[i] : v_revLineBuy[i] ;v_revTrail[i]=v_revManagedSide[i] == 1 ? v_breakLow[i] : v_breakHigh[i] ;if(! na(v_revManagedWatch[i] ) && v_revManagedSide[i] * ($.close - v_revTrail[i] ) < 0 ){v_revExit[i]=$.close * (1 - v_revManagedSide[i] * 0.0002 ) ;v_revNet[i]=v_revManagedSide[i] * (v_revExit[i] / v_revManagedEntry[i] - 1 ) - 0.0005 * (1 + v_revExit[i] / v_revManagedEntry[i] ) ;if(v_revNet[i] > 0 ){v_revPartialLong[i]=v_revManagedSide[i] == 1 ;v_revPartialShort[i]=v_revManagedSide[i] == - 1 ;v_revManagedPartial[i]=true ;v_revTpStop[i]=na(v_revTpStop[i] ) ? v_revSignalBound[i] : v_revManagedSide[i] == 1 ? math.max(v_revTpStop[i] , v_revSignalBound[i] ) : math.min(v_revTpStop[i] , v_revSignalBound[i] ) ;v_revManagedStop[i]=v_revTpStop[i] ;v_revManagedArmed[i]=true ;}v_revManagedWatch[i]=NaN ;}else if(! na(v_revManagedWatch[i] ) ){v_revManagedWatch[i]=v_revTrail[i] ;}if(! v_revManagedPartial[i] && na(v_revManagedWatch[i] ) && ! na(v_revLine[i] ) && v_revManagedSide[i] * ($.close - v_revLine[i] ) > 0 ){v_revManagedArmed[i]=true ;v_revBound[i]=! na(v_revTpStop[i] ) ? v_revTpStop[i] : v_revManagedSide[i] == 1 ? v_revLL[i] : v_revHH[i] ;v_revManagedStop[i]=v_revBound[i] ;if(! na(v_revBound[i] ) && v_revManagedSide[i] * ($.close - v_revBound[i] ) < 0 ){v_revProtectLong[i]=v_revManagedSide[i] == 1 ;v_revProtectShort[i]=v_revManagedSide[i] == - 1 ;v_revStopReverse[i]=- v_revManagedSide[i] ;v_revManagedSide[i]=v_revStopReverse[i] ;v_revManagedAt[i]=$.bar_index ;v_revManagedEntry[i]=$.close * (1 + v_revStopReverse[i] * 0.0002 ) ;v_revSignalBound[i]=v_revStopReverse[i] == 1 ? $.low : $.high ;v_revTpStop[i]=NaN ;v_revManagedArmed[i]=false ;v_revManagedStop[i]=NaN ;v_revManagedWatch[i]=NaN ;v_revManagedPartial[i]=false ;}else{v_revManagedWatch[i]=v_revLine[i] ;}}}if($unequal(v_revStopReverse[i],0) && v_revSide[i] != v_revStopReverse[i] ){v_revSide[i]=v_revStopReverse[i] ;v_revAt[i]=$.bar_index ;v_revFlipLevel[i]=v_revFavorable[i] ;v_revFavorable[i]=v_revStopReverse[i] == 1 ? $.high : $.low ;v_revBodySide[i]=0 ;v_revBodyLevel[i]=NaN ;}}v_longSignal[i]=$unequal(v_revStopReverse[i],0) ? v_revStopReverse[i] == 1 : v_rbbOutputLong[i] && nz(v_revManagedSide[i-(1 )] , 0 ) != 1 ;v_shortSignal[i]=$unequal(v_revStopReverse[i],0) ? v_revStopReverse[i] == - 1 : v_rbbOutputShort[i] && nz(v_revManagedSide[i-(1 )] , 0 ) != - 1 ;if(i===0){v_revExecSide[i]=0 ;}if(i===0){v_revExecPendingSide[i]=0 ;}if(i===0){v_revExecPendingAt[i]=NaN ;}if(i===0){v_revExecPendingHigh[i]=NaN ;}if(i===0){v_revExecPendingLow[i]=NaN ;}if(i===0){v_revExecFallback[i]=false ;}if(i===0){v_revExecInside[i]=false ;}if(i===0){v_revExecPendingCause[i]=0 ;}v_revExecCause[i]=0 ;if(i===0){v_revExecStarted[i]=false ;}if(i===0){v_revExecAt[i]=NaN ;}if(i===0){v_revExecPrice[i]=NaN ;}if(i===0){v_revExecPartial[i]=false ;}v_revEntryLong[i]=false ;v_revEntryShort[i]=false ;v_revExitLong[i]=false ;v_revExitShort[i]=false ;v_revExecTpLong[i]=false ;v_revExecTpShort[i]=false ;if(barstate.isconfirmed ){v_revRawSide[i]=v_longSignal[i] && ! v_shortSignal[i] ? 1 : v_shortSignal[i] && ! v_longSignal[i] ? - 1 : 0 ;if($unequal(v_revRawSide[i],0) ){v_revRawCause[i]=v_strictReady[i] ? v_strictCause[i] : v_revRawSide[i] == 1 ? (v_revHiddenLong[i] ? 2 : v_revMacdLong[i] ? 1 : 0 ) : (v_revHiddenShort[i] ? 2 : v_revMacdShort[i] ? 1 : 0 ) ;if($unequal(v_revExecSide[i],0) && v_revExecSide[i] != v_revRawSide[i] ){v_revExitLong[i]=v_revExecSide[i] == 1 ;v_revExitShort[i]=v_revExecSide[i] == - 1 ;v_revExecSide[i]=0 ;v_revExecPartial[i]=false ;}if(v_revExecSide[i] == 0 ){if(! v_revExecStarted[i] || v_strictReady[i] || (v_revRawCause[i] == 2 && v_revStopReverse[i] == 0 ) ){v_revExecSide[i]=v_revRawSide[i] ;v_revExecStarted[i]=true ;v_revExecPendingSide[i]=0 ;v_revExecPendingAt[i]=NaN ;v_revEntryLong[i]=v_revRawSide[i] == 1 ;v_revEntryShort[i]=v_revRawSide[i] == - 1 ;v_revExecCause[i]=v_revRawCause[i] ;}else{v_revExecPendingSide[i]=v_revRawSide[i] ;v_revExecPendingAt[i]=$.bar_index ;v_revExecPendingHigh[i]=$.high ;v_revExecPendingLow[i]=$.low ;v_revExecFallback[i]=v_revRawSide[i] == - 1 && ! na(v_revHH[i] ) && $.close > v_revHH[i] || v_revRawSide[i] == 1 && ! na(v_revLL[i] ) && $.close < v_revLL[i] ;v_revExecInside[i]=v_revRawSide[i] == - 1 && ! na(v_revHH[i] ) && $.close < v_revHH[i] || v_revRawSide[i] == 1 && ! na(v_revLL[i] ) && $.close > v_revLL[i] ;v_revExecPendingCause[i]=v_revRawCause[i] ;}}}if(v_revExecSide[i] == 0 && $unequal(v_revExecPendingSide[i],0) && ! na(v_revExecPendingAt[i] ) && $.bar_index > v_revExecPendingAt[i] ){if(($.bar_index - v_revExecPendingAt[i] <= 6 || v_revExecInside[i] ) && ((($.bar_index == v_revExecPendingAt[i] + 1 || v_revExecInside[i] ) && v_revExecPendingSide[i] * ($.close - $.open ) > 0 ) || (v_revExecFallback[i] && $.bar_index >= v_revExecPendingAt[i] + 2 && (v_revExecPendingSide[i] == 1 && $.close > v_revExecPendingHigh[i] || v_revExecPendingSide[i] == - 1 && $.close < v_revExecPendingLow[i] ) ) ) ){v_revExecSide[i]=v_revExecPendingSide[i] ;v_revEntryLong[i]=v_revExecSide[i] == 1 ;v_revEntryShort[i]=v_revExecSide[i] == - 1 ;v_revExecCause[i]=v_revExecPendingCause[i] ;v_revExecPendingSide[i]=0 ;v_revExecPendingAt[i]=NaN ;}else if($.bar_index - v_revExecPendingAt[i] >= 6 && v_revExecFallback[i] || ! v_revExecInside[i] && ! v_revExecFallback[i] ){v_revExecPendingSide[i]=0 ;v_revExecPendingAt[i]=NaN ;}}if(v_revEntryLong[i] || v_revEntryShort[i] ){v_revExecAt[i]=$.bar_index ;v_revExecPrice[i]=$.close * (1 + v_revExecSide[i] * 0.0002 ) ;v_revExecPartial[i]=false ;}if($unequal(v_revExecSide[i],0) && ! na(v_revExecAt[i] ) && $.bar_index > v_revExecAt[i] && ! v_revExecPartial[i] && (v_revExecSide[i] == 1 && v_revPartialLong[i] || v_revExecSide[i] == - 1 && v_revPartialShort[i] ) ){v_revExecExit[i]=$.close * (1 - v_revExecSide[i] * 0.0002 ) ;v_revExecNet[i]=v_revExecSide[i] * (v_revExecExit[i] / v_revExecPrice[i] - 1 ) - 0.0005 * (1 + v_revExecExit[i] / v_revExecPrice[i] ) ;if(v_revExecNet[i] > 0 ){v_revExecTpLong[i]=v_revExecSide[i] == 1 ;v_revExecTpShort[i]=v_revExecSide[i] == - 1 ;v_revExecPartial[i]=true ;}}}plot(51,v_revDelayEntry[i] && (v_revEntryLong[i] || v_revEntryShort[i] ) ? v_revExecCause[i] : NaN , {__n:1,title:"REV gerçek giriş nedeni" , display:$.display.none }) ;v_revVisibleLong[i]=v_revDelayEntry[i] ? v_revEntryLong[i] : v_longSignal[i] ;v_revVisibleShort[i]=v_revDelayEntry[i] ? v_revEntryShort[i] : v_shortSignal[i] ;$.plotshape(52,! v_revDelayEntry[i] && v_longSignal[i] , {__n:1,title:"Long etiketi" , text:"LONG" , color:"#2563EB" , textcolor:color.white , style:$.shape.labelup , location:$.location.belowbar , size:$.size.tiny }) ;$.plotshape(53,! v_revDelayEntry[i] && v_shortSignal[i] , {__n:1,title:"Short etiketi" , text:"SHORT" , color:"#EA580C" , textcolor:color.white , style:$.shape.labeldown , location:$.location.abovebar , size:$.size.tiny }) ;$.plotshape(54,v_revDelayEntry[i] && v_revEntryLong[i] , {__n:1,title:"REV giriş LONG" , text:"LO" , color:"#2563EB" , textcolor:color.white , style:$.shape.labelup , location:$.location.belowbar , size:$.size.tiny }) ;$.plotshape(55,v_revDelayEntry[i] && v_revEntryShort[i] , {__n:1,title:"REV giriş SHORT" , text:"SH" , color:"#EA580C" , textcolor:color.white , style:$.shape.labeldown , location:$.location.abovebar , size:$.size.tiny }) ;$.plotshape(56,v_revDelayEntry[i] && v_revExitLong[i] , {__n:1,title:"REV çıkış LONG" , text:"S" , color:color.new("#2563EB" , 55 ) , textcolor:color.white , style:$.shape.labelup , location:$.location.belowbar , size:$.size.tiny }) ;$.plotshape(57,v_revDelayEntry[i] && v_revExitShort[i] , {__n:1,title:"REV çıkış SHORT" , text:"S" , color:color.new("#EA580C" , 55 ) , textcolor:color.white , style:$.shape.labeldown , location:$.location.abovebar , size:$.size.tiny }) ;plot(58,v_revDelayEntry[i] && v_revExitLong[i] ? 1 : v_revDelayEntry[i] && v_revExitShort[i] ? - 1 : NaN , {__n:1,title:"REV gerçek çıkış" , display:$.display.none }) ;$.plotshape(59,v_revDivergencePriceConfirm[i] && barstate.isconfirmed && v_pendingNULAt[i] == $.bar_index && ! v_longSignal[i] && ! v_shortSignal[i] , {__n:1,title:"REV NU aday LONG" , text:"NU?" , color:color.new("#0D9488" , 52 ) , textcolor:color.white , style:$.shape.labelup , location:$.location.belowbar , size:$.size.tiny }) ;$.plotshape(60,v_revDivergencePriceConfirm[i] && barstate.isconfirmed && v_pendingNUSAt[i] == $.bar_index && ! v_longSignal[i] && ! v_shortSignal[i] , {__n:1,title:"REV NU aday SHORT" , text:"NU?" , color:color.new("#D97706" , 52 ) , textcolor:color.white , style:$.shape.labeldown , location:$.location.abovebar , size:$.size.tiny }) ;$.plotshape(61,v_revDivergencePriceConfirm[i] && barstate.isconfirmed && v_pendingGULAt[i] == $.bar_index && (na(v_pendingNULAt[i] ) || v_pendingNULAt[i] != $.bar_index ) && ! v_longSignal[i] && ! v_shortSignal[i] , {__n:1,title:"REV GU aday LONG" , text:"GU?" , color:color.new("#7C3AED" , 52 ) , textcolor:color.white , style:$.shape.labelup , location:$.location.belowbar , size:$.size.tiny }) ;$.plotshape(62,v_revDivergencePriceConfirm[i] && barstate.isconfirmed && v_pendingGUSAt[i] == $.bar_index && (na(v_pendingNUSAt[i] ) || v_pendingNUSAt[i] != $.bar_index ) && ! v_longSignal[i] && ! v_shortSignal[i] , {__n:1,title:"REV GU aday SHORT" , text:"GU?" , color:color.new("#7C3AED" , 52 ) , textcolor:color.white , style:$.shape.labeldown , location:$.location.abovebar , size:$.size.tiny }) ;v_revMomentumScore[i]=(v_longSignal[i] && v_revMacdLongCandidate[i] && v_revArsiLongCandidate[i] && v_revActiveLongRbb[i] ) || (v_shortSignal[i] && v_revMacdCandidate[i] && v_revArsiCandidate[i] && v_revActiveShortRbb[i] ) ? 98 : (v_longSignal[i] && v_revMacdLongCandidate[i] && v_revArsiLongCandidate[i] ) || (v_shortSignal[i] && v_revMacdCandidate[i] && v_revArsiCandidate[i] ) ? 97 : NaN ;plot(63,v_revMomentumScore[i] , {__n:1,title:"REV momentum güven puanı" , display:$.display.none }) ;plot(64,v_revHiddenLong[i] && v_longSignal[i] ? 1 : v_revHiddenShort[i] && v_shortSignal[i] ? - 1 : NaN , {__n:1,title:"REV gizli ARSI yönü" , display:$.display.none }) ;$.plotshape(65,v_longSignal[i] && ! v_revHiddenLong[i] && (v_revMacdLong[i] || v_revMomentumScore[i] == 98 ) , {__n:1,title:"REV NU LONG" , text:"NU" , color:"#0D9488" , textcolor:color.white , style:$.shape.labelup , location:$.location.belowbar , size:$.size.small }) ;$.plotshape(66,v_shortSignal[i] && ! v_revHiddenShort[i] && (v_revMacdShort[i] || v_revMomentumScore[i] == 98 ) , {__n:1,title:"REV NU SHORT" , text:"NU" , color:"#D97706" , textcolor:color.white , style:$.shape.labeldown , location:$.location.abovebar , size:$.size.small }) ;$.plotshape(67,v_revHiddenLong[i] && v_longSignal[i] , {__n:1,title:"REV GU LONG" , text:"GU" , color:"#7C3AED" , textcolor:color.white , style:$.shape.labelup , location:$.location.belowbar , size:$.size.small }) ;$.plotshape(68,v_revHiddenShort[i] && v_shortSignal[i] , {__n:1,title:"REV GU SHORT" , text:"GU" , color:"#7C3AED" , textcolor:color.white , style:$.shape.labeldown , location:$.location.abovebar , size:$.size.small }) ;if(v_shortSignal[i] ){v_sellAt[i]=NaN ;}if(v_longSignal[i] ){v_buyAt[i]=NaN ;}alertcondition(69,v_revVisibleLong[i] , {__n:1,title:"Long" , message:"LONG | {{ticker}} | {{interval}} | Kapanış: {{close}}" }) ;alertcondition(70,v_revVisibleShort[i] , {__n:1,title:"Short" , message:"SHORT | {{ticker}} | {{interval}} | Kapanış: {{close}}" }) ;plot(71,v_showWatch[i] && ($unequal(v_revManagedSide[i],1) || v_longSignal[i] && nz(v_revManagedSide[i-(1 )] , 0 ) == - 1 ) ? v_drawShort[i] : NaN , {__n:1,title:"Dip dönüşü izleme" , color:color.new(v_longColor[i] , 20 ) , linewidth:1 , style:plot.style_stepline }) ;plot(72,v_showWatch[i] && ($unequal(v_revManagedSide[i],- 1) || v_shortSignal[i] && nz(v_revManagedSide[i-(1 )] , 0 ) == 1 ) ? v_drawLong[i] : NaN , {__n:1,title:"Tepe dönüşü izleme" , color:color.new(v_shortColor[i] , 20 ) , linewidth:1 , style:plot.style_stepline }) ;plot(73,v_revLineSell[i] , {__n:1,title:"REV trend başlangıcı long" , display:$.display.none }) ;plot(74,v_revLineBuy[i] , {__n:1,title:"REV trend başlangıcı short" , display:$.display.none }) ;plot(75,v_breakLow[i] , {__n:1,title:"REV iki mum altı" , display:$.display.none }) ;plot(76,v_breakHigh[i] , {__n:1,title:"REV iki mum üstü" , display:$.display.none }) ;plot(77,v_revHH[i] , {__n:1,title:"REV teyitli HH" , display:$.display.none }) ;plot(78,v_revHH[i] , {__n:1,title:"REV HH stop seviyesi" , color:"#DC2626" , linewidth:1 , style:plot.style_stepline , linestyle:plot.linestyle_dashed }) ;plot(79,v_revLL[i] , {__n:1,title:"REV teyitli LL" , display:$.display.none }) ;plot(80,v_revLL[i] , {__n:1,title:"REV LL stop seviyesi" , color:"#059669" , linewidth:1 , style:plot.style_stepline , linestyle:plot.linestyle_dashed }) ;plot(81,v_revShowProtection[i] && $unequal(v_revManagedSide[i],0) ? v_revManagedStop[i] : NaN , {__n:1,title:"REV koruyucu stop" , color:color.new("#DC2626" , 10 ) , style:plot.style_stepline , linewidth:1 , display:$.display.none }) ;plot(82,v_revShowProtection[i] && $unequal(v_revManagedSide[i],0) ? v_revTpStop[i] : NaN , {__n:1,title:"REV TP1 sonrası stop" , color:"#DC2626" , linewidth:1 , style:plot.style_stepline , linestyle:plot.linestyle_dashed }) ;$.plotshape(83,v_revShowProtection[i] && (v_revDelayEntry[i] ? v_revExecTpLong[i] : v_revPartialLong[i] ) , {__n:1,title:"REV ara kâr LONG" , text:"TP1" , color:"#0E7490" , textcolor:color.white , style:$.shape.labeldown , location:$.location.abovebar , size:$.size.tiny }) ;$.plotshape(84,v_revShowProtection[i] && (v_revDelayEntry[i] ? v_revExecTpShort[i] : v_revPartialShort[i] ) , {__n:1,title:"REV ara kâr SHORT" , text:"TP1" , color:"#0E7490" , textcolor:color.white , style:$.shape.labelup , location:$.location.belowbar , size:$.size.tiny }) ;$.plotshape(85,v_revShowProtection[i] && v_revProtectLong[i] && (! v_revDelayEntry[i] || v_revExitLong[i] ) , {__n:1,title:"REV koruyucu stop LONG" , text:"STOP" , color:"#DC2626" , textcolor:color.white , style:$.shape.labeldown , location:$.location.abovebar , size:$.size.tiny }) ;$.plotshape(86,v_revShowProtection[i] && v_revProtectShort[i] && (! v_revDelayEntry[i] || v_revExitShort[i] ) , {__n:1,title:"REV koruyucu stop SHORT" , text:"STOP" , color:"#DC2626" , textcolor:color.white , style:$.shape.labelup , location:$.location.belowbar , size:$.size.tiny }) ;$.plotshape(87,v_revShowProtection[i] && v_revAddLong[i] , {__n:1,title:"REV ekleme LONG" , text:"EKLE" , color:"#2563EB" , textcolor:color.white , style:$.shape.labelup , location:$.location.belowbar , size:$.size.tiny }) ;$.plotshape(88,v_revShowProtection[i] && v_revAddShort[i] , {__n:1,title:"REV ekleme SHORT" , text:"EKLE" , color:"#EA580C" , textcolor:color.white , style:$.shape.labeldown , location:$.location.abovebar , size:$.size.tiny }) ;plot(89,v_revExecSide[i] == v_revManagedSide[i] ? v_revExecSide[i] : 0 , {__n:1,title:"REV ekleme yönü" , display:$.display.none }) ;plot(90,v_revExecSide[i] == 1 ? v_sellAt[i] : v_revExecSide[i] == - 1 ? v_buyAt[i] : NaN , {__n:1,title:"REV ekleme başlangıcı" , display:$.display.none }) ;plot(91,v_revExecSide[i] == 1 ? v_revLineSell[i] : v_revExecSide[i] == - 1 ? v_revLineBuy[i] : NaN , {__n:1,title:"REV ekleme çizgisi" , display:$.display.none }) ;plot(92,v_revExecSide[i] == 1 ? v_breakLow[i] : v_revExecSide[i] == - 1 ? v_breakHigh[i] : NaN , {__n:1,title:"REV ekleme takip sınırı" , display:$.display.none }) ;};}



/* ===== PusulaPine — Pine Script v1–v6 → JS motoru (bar-bar, seri semantiği) ===== */
var PusulaPine=(function(){
'use strict';
const isn=x=>x==null||x!==x;
const COL={red:'#f23645',green:'#089981',blue:'#2962ff',orange:'#ff9800',yellow:'#fdd835',purple:'#9c27b0',aqua:'#00bcd4',lime:'#00e676',teal:'#26a69a',fuchsia:'#e040fb',maroon:'#880e4f',navy:'#311b92',olive:'#808000',silver:'#b2b5be',gray:'#787b86',white:'#ffffff',black:'#000000'};
const rgba=(c,t)=>{c=String(c||'#888');let r,g,b,a=1,m=c.match(/^#([0-9a-f]{6})$/i);if(m){const n=parseInt(m[1],16);r=n>>16;g=n>>8&255;b=n&255}else{m=c.match(/rgba?\(([^)]+)\)/);if(!m)return c;const p=m[1].split(',').map(Number);r=p[0];g=p[1];b=p[2];a=p[3]==null?1:p[3]}return 'rgba('+r+','+g+','+b+','+(a*(1-(t||0)/100)).toFixed(3)+')'};
const SRC=['open','high','low','close','volume','hl2','hlc3','ohlc4','hlcc4'];
const TAF='sma|ema|rma|wma|vwma|swma|rsi|atr|stdev|variance|highest|lowest|change|mom|roc|cum|macd|bb|stoch|cci|mfi|crossover|crossunder|cross|pivothigh|pivotlow|valuewhen|barssince|falling|rising|linreg|sar|dmi|vwap|hma|supertrend|wpr|cmo|tsi|percentrank|correlation|highestbars|lowestbars';
const COLN=Object.keys(COL).join('|');

/* ---------- 1) SÜRÜM NORMALLEŞTİRİCİ: v1…v6 → v5 sözdizimi ---------- */
function detectVer(src){const m=src.match(/\/\/\s*@version\s*=\s*(\d+)/);if(m)return +m[1];return /\bindicator\s*\(|\bta\.|\binput\.\w+\s*\(|\brequest\.|\bmath\./.test(src)?5:(/\bstudy\s*\(|\bstrategy\s*\(/.test(src)?3:1)}
function normalize(src){
  const ver=detectVer(src);let c=src;
  if(ver<5){
    c=c.replace(/(?<![\w.])study\s*\(/g,'indicator(')
     .replace(new RegExp('(?<![\\w.])('+TAF+')\\s*\\(','g'),'ta.$1(')
     .replace(/(?<![\w.])(max|min|abs|sqrt|log10|log|exp|pow|floor|ceil|round|sign|avg|sin|cos|tan|atan|asin|acos|sum)\s*\(/g,'math.$1(')
     .replace(/(?<![\w.])security\s*\(/g,'request.security(')
     .replace(/(?<![\w.])tostring\s*\(/g,'str.tostring(')
     .replace(/(?<![\w.])(tr|obv)(?![\w(])(?!\s*:?=(?!=))/g,'ta.$1')
     .replace(/(?<![\w.])(resolution|period)(?![\w(])(?!\s*:?=(?!=))/g,'timeframe.period');
  }
  if(ver<4)c=c.replace(/(style\s*=\s*)(histogram|line|circles|cross|area|columns|stepline|linebr)\b/g,'$1plot.style_$2');
  if(ver<4)c=c.replace(new RegExp('(?<![\\w."\'#])('+COLN+')(?![\\w.(])(?!\\s*:?=(?!=))','g'),'color.$1');
  return {ver,code:c};
}

/* ---------- 2) TOKENIZER ---------- */
function tokenize(s){
  const t=[];let i=0,m;const R=[[/^(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)/,'n'],[/^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*/,'i'],[/^(==|!=|<=|>=|:=|=>|\+=|-=|\*=|\/=|%=)/,'o']];
  while(i<s.length){const ch=s[i];
    if(/\s/.test(ch)){i++;continue}
    if(ch==='"'||ch==="'"){let j=i+1;while(j<s.length&&s[j]!==ch){if(s[j]==='\\')j++;j++}t.push({k:'s',v:JSON.stringify(s.slice(i+1,j).replace(/\\(.)/g,'$1')),at:i});i=j+1;continue}
    const rest=s.slice(i);
    if(ch==='#'&&(m=rest.match(/^#[0-9a-fA-F]{3,8}/))){t.push({k:'s',v:JSON.stringify(m[0]),at:i});i+=m[0].length;continue}
    let hit=false;for(const [re,k] of R){if(m=rest.match(re)){t.push({k,v:m[0],at:i});i+=m[0].length;hit=true;break}}
    if(!hit){t.push({k:'o',v:ch,at:i});i++}
  }return t;
}

/* ---------- 3) MANTIKSAL SATIRLAR (yorum temizleme, devam satırı birleştirme, girinti) ---------- */
function logicalLines(code){
  const raw=code.replace(/\r/g,'').split('\n'),out=[];let buf=null;
  const strip=l=>{let q=null,o='';for(let i=0;i<l.length;i++){const c=l[i];if(q){o+=c;if(c==='\\'){o+=l[++i]||'';}else if(c===q)q=null}else if(c==='"'||c==="'"){q=c;o+=c}else if(c==='/'&&l[i+1]==='/')break;else o+=c}return o.replace(/\s+$/,'')};
  const depth=s=>{let d=0,q=null;for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='\\')i++;else if(c===q)q=null}else if(c==='"'||c==="'")q=c;else if('([{'.includes(c))d++;else if(')]}'.includes(c))d--}return d};
  for(let i=0;i<raw.length;i++){const l=strip(raw[i]);if(!l.trim()&&!buf)continue;
    if(buf){if(l.trim())buf.parts.push([buf.txt.length+1,i+1]);buf.txt+=' '+l.trim();if(depth(buf.txt)<=0&&!/[,+\-*\/?:&|=<>(]\s*$|\b(and|or)\s*$/.test(buf.txt)){out.push(buf);buf=null}continue}
    const ind=l.match(/^[ \t]*/)[0].replace(/\t/g,'    ').length;const o={ind,txt:l.trim(),line:i+1,parts:[]};
    if(depth(o.txt)>0||/[,+\-*\/?:&|<>]\s*$|\b(and|or)\s*$|=>\s*$/.test(o.txt)&&!/=>\s*$/.test(o.txt)){buf=o}else out.push(o);
  }if(buf)out.push(buf);return out;
}

/* ---------- 4) DERLEYİCİ ---------- */
const STATEFUL=/^(ta\.|input$|input\.|plot$|plotshape$|plotchar$|plotarrow$|plotcandle$|hline$|bgcolor$|barcolor$|fill$|math\.sum$|fixnan$|request\.security(?:_lower_tf)?$|alertcondition$)/;
const BSER=['open','high','low','close','volume','time','time_close','hl2','hlc3','ohlc4','hlcc4','bar_index','last_bar_index','dayofweek','hour','minute','month','year','dayofmonth','weekofyear'];
const TFN=['time','time_close','dayofweek','hour','minute','month','year','dayofmonth','weekofyear'];
const PRESER={'ta.tr':'$pre("tr")','ta.obv':'$pre("obv")','ta.vwap':'$pre("vwap")','ta.accdist':'$pre("ad")','ta.iii':'$pre("iii")','ta.nvi':'$pre("tr")','ta.pvt':'$pre("pvt")'};
const KW={and:'&&',or:'||',not:'!',na:'NaN','true':'true','false':'false'};

function compile(code,compatV6=false){
  code=code.replace(/\b(array|matrix|map)\.new<[^(]*?>\s*\(/g,'$1.new(');
  const L=logicalLines(code);let uid=0;const series=new Set(),vars=new Set(),fnames=new Set();let pass=1;
  const localHistories=new Map(), sourceInputs=new Set();
  /* kullanıcı fonksiyon adlarını önceden topla */
  L.forEach(l=>{const m=l.txt.match(/^(?:export\s+|method\s+)?([A-Za-z_]\w*)\s*\(([^)]*)\)\s*=>/);if(m&&!/^(if|for|while)$/.test(m[1]))fnames.add(m[1])});
  function X(txt,sc){ // ifade → JS
    const tk=tokenize(txt);let o='',fr=[],lastCl=null;
    const isSer=n=>!sc.fn&&series.has(n)||sc.fn&&!sc.loc.has(n)&&series.has(n);
    for(let p=0;p<tk.length;p++){
      const t=tk[p],nx=tk[p+1],pv=tk[p-1],S0=o.length;
      if(t.k==='n'||t.k==='s'){o+=t.v+' ';continue}
      if(t.k==='i'){
        const v=t.v;
        if(KW[v]!==undefined&&!(v==='na'&&nx&&nx.v==='(')){o+=KW[v]+' ';continue}
        if(nx&&nx.v==='='&&fr.length&&fr[fr.length-1].t==='call'&&!(tk[p+2]&&tk[p+2].v==='=')){const f=fr[fr.length-1];o+=(f.named?'':(f.named=1,'{__n:1,'))+v+':';p++;continue}
        if(nx&&nx.v==='('){ // çağrı
          let fn=v;
          if(fnames.has(v)&&!sc.loc.has(v)){const emp=tk[p+2]&&tk[p+2].v===')';o+='$uf('+(++uid)+',f_'+v+(emp?'':',');fr.push({t:'call',name:v,arg:0,st:S0});p++;continue}
          if(v.includes('.')){const pr=v.split('.'),hd=pr[0];if(!NS.has(hd)&&(sc.loc.has(hd)||series.has(hd))){const meth=pr.pop(),path=pr.slice(1).join('.');const oe=(sc.loc.has(hd)?'l_'+hd:'v_'+hd+'[i]')+(path?'.'+path:'');const emp=tk[p+2]&&tk[p+2].v===')';o+='$m('+oe+',"'+meth+'"'+(emp?'':',');fr.push({t:'call',name:'$m',arg:0,st:S0});p++;continue}}
          if(TFN.includes(v))fn=v+'_f';
          if(v==='syminfo.ticker')fn='ticker_f';
          let id='';if(STATEFUL.test(v))id=(++uid)+',';
          o+=fn+'('+id;fr.push({t:'call',name:v,arg:0,st:S0,fresh:!!id,sec:v==='request.security'||v==='request.security_lower_tf'});p++;
          
          continue}
        if(PRESER[v]&&!(nx&&nx.v==='(')){o+=PRESER[v]+' ';continue}
        const head=v.split('.')[0];
        if(v.includes('.')&&NS.has(head)){o+=v+' ';continue}
        if(sc.loc.has(head)){
          if(sc.fn&&nx&&nx.v==='['&&!v.includes('.')){sc.hist.add(v);o+='$localAt('+JSON.stringify(v)+',l_'+v+',(';fr.push({t:'hist',hx:1});p++;continue}
          o+='l_'+v+' ';continue
        }
        if(sourceInputs.has(v)&&!(nx&&nx.v==='[')){o+='$contextSource('+JSON.stringify(v)+',v_'+v+'[i]) ';continue}
        if(series.has(head)&&!BSER.includes(head)){
          if(nx&&nx.v==='['){o+='v_'+head+'[i-(';fr.push({t:'hist',u:1});p++;continue}
          o+='v_'+v.replace('.','.')+(v.includes('.')?'':'[i]')+' ';if(v.includes('.'))o=o.replace('v_'+v,'v_'+head+'[i]'+v.slice(head.length));continue}
        if(BSER.includes(v)&&nx&&nx.v==='['){o+='H("'+v+'",(';fr.push({t:'hist',b:1});p++;continue}
        if(SRC.includes(v)&&sc.srcName&&pv&&(pv.v==='('||pv.v===',')&&(!nx||nx.v===','||nx.v===')')&&fr.length&&/^input/.test(fr[fr.length-1].name||'')&&fr[fr.length-1].arg===0){o+=JSON.stringify(v)+' ';continue}
        o+=v+' ';continue}
      const v=t.v;
      if(v==='['){if(pv&&pv.v===')'&&lastCl&&lastCl.p===p-1&&lastCl.st!=null){const hid=(++uid);o=o.slice(0,lastCl.st)+'HX('+hid+','+o.slice(lastCl.st)+',(';fr.push({t:'hist',hx:1});continue}o+='[';fr.push({t:'arr'});continue}
      if(v==='('){o+='(';fr.push({t:'grp',st:S0});continue}
      if(v===']'){const f=fr.pop();o+=f&&f.t==='hist'?(f.b||f.hx?')) ':')] '):'] ';continue}
      if(v===')'){const f=fr.pop();if(f&&f.sec&&f.wrap)o+=') ';if(f&&f.named)o+='}';o+=') ';lastCl={p:p,st:f&&f.st};continue}
      if(v===','){const f=fr[fr.length-1];if(f&&f.t==='call'){if(f.wrap){o+=') ';f.wrap=0}f.arg++;o+=', ';if(f.sec&&f.arg===2){o+='()=>(';f.wrap=1}continue}o+=', ';continue}
      if(v==='=='){o+='== ';continue}
      o+=v+' ';
    }
    if(compatV6)o=o.replace(/(l_[A-Za-z_]\w*|v_[A-Za-z_]\w*\[i\])\s+!=\s+(-\s*)?(l_[A-Za-z_]\w*|v_[A-Za-z_]\w*\[i\]|"[^"]*"|\d+(?:\.\d+)?)/,(_,left,sign,right)=>'$unequal('+left+','+(sign||'')+right+')');
    return o;
  }
  /* request.security 3. argüman sarmalayıcısı sonrası: ")" kapatma düzeltmesi X içinde yapılır */

  const sc0={fn:0,loc:new Set()},typeInit=[],typeNames=new Set();
  const DW={sunday:1,monday:2,tuesday:3,wednesday:4,thursday:5,friday:6,saturday:7};
  const eqSplit=t=>{const k=t.indexOf('=');return k<0?[t.trim(),'']:[t.slice(0,k).trim(),t.slice(k+1).trim()]};
  for(let q=0;q<L.length;q++){const m=L[q].txt.match(/^(?:export\s+)?(type|enum)\s+([A-Za-z_]\w*)\s*$/);if(!m)continue;const base=L[q].ind;let e=q+1;while(e<L.length&&L[e].ind>base)e++;const fl=L.slice(q+1,e);L.splice(q,e-q);q--;typeNames.add(m[2]);
    if(m[1]==='enum'){typeInit.push('$.'+m[2]+'={'+fl.map(f=>{const[a,b]=eqSplit(f.txt);return JSON.stringify(a)+':'+(b?X(b,sc0):JSON.stringify(a))}).join(',')+'};')}
    else{typeInit.push('$.'+m[2]+'={new:(...a)=>$new('+JSON.stringify(m[2])+',['+fl.map(f=>{const[a,b]=eqSplit(f.txt);const nm=a.split(/\s+/).pop();return '['+JSON.stringify(nm)+',()=>'+(b?X(b,sc0):'NaN')+']'}).join(',')+'],a)};')}}
  const tre=typeNames.size?new RegExp('^((?:var|varip)\\s+)?(?:'+[...typeNames].join('|')+')(?:<[^>]*>|\\[\\])?\\s+(?=[A-Za-z_]\\w*\\s*(?::=|=))'):null;
  L.forEach(l=>{l.txt=l.txt.replace(/\bdayofweek\.(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/g,(_,d)=>DW[d]);if(tre)l.txt=l.txt.replace(tre,'$1')});
  const NS=new Set(['ta','math','str','array','matrix','map','color','strategy','request','input','syminfo','timeframe','barstate','line','box','label','table','linefill','chart','log','runtime','session','location','shape','size','plot','hline','display','extend','xloc','yloc','position','text','font','format','order','currency','adjustment','backadjustment','settlement_as_close','barmerge','alert','ticker','dayofweek','math',...typeNames]);
  let pos=0;const fns=[],decl=[];
  function bodyOf(ind,sc){if(pos<L.length&&L[pos].ind>ind){const bi=L[pos].ind;let s='';while(pos<L.length&&L[pos].ind>=bi){if(L[pos].ind>bi){pos++;continue}s+=stmt(sc,bi)}return s}return ''}

  let cu=0;const asRe=/^(var\s+|varip\s+)?(?:(?:int|float|bool|string|color|line|box|label|table|series|simple|const|array<[^>]*>|map<[^>]*>|\w+\[\])\s+)*([A-Za-z_]\w*)\s*(:=|=(?!=))\s*(.+)$/;
  function splitArrow(t){let d=0,q=null;for(let k=0;k<t.length;k++){const c=t[k];if(q){if(c==='\\')k++;else if(c===q)q=null;continue}if(c==='"'||c==="'"){q=c;continue}if('([{'.includes(c))d++;else if(')]}'.includes(c))d--;else if(c==='='&&t[k+1]==='>'&&d===0)return [t.slice(0,k).trim(),t.slice(k+2).trim()]}return null}
  function blockVal(ind,sc,tg){
    if(!(pos<L.length&&L[pos].ind>ind))return tg+'=NaN;';
    const bi=L[pos].ind;let last=-1;for(let q=pos;q<L.length&&L[q].ind>=bi;q++)if(L[q].ind===bi)last=q;
    let s='';
    while(pos<L.length&&L[pos].ind>=bi){
      if(L[pos].ind>bi){pos++;continue}
      if(pos===last){const lt=L[pos].txt;let mm;
        if(/^(break|continue)$/.test(lt)||/^(for|while)\b/.test(lt)){s+=stmt(sc)}
        else if(/^(if|switch)\b/.test(lt)){const l2=L[pos++];s+=condGen(l2,sc,tg)}
        else if((mm=lt.match(asRe))&&!/^[A-Za-z_]\w*\s*\(/.test(lt)&&!/^(if|switch)\b/.test(mm[4])){s+=stmt(sc);s+=tg+'='+(sc.fn?'l_'+mm[2]:'v_'+mm[2]+'[i]')+';'}
        else if(fieldAssign(lt,sc)!==null){s+=stmt(sc)}
        else{const l2=L[pos++];s+=tg+'=('+X(l2.txt,sc)+');'}
        continue}
      s+=stmt(sc)}
    return s}
  function condGen(ln,sc,tg){
    const t=ln.txt;let m;
    if(m=t.match(/^switch\b\s*(.*)$/)){const hd=m[1].trim();let g='{const $sw=('+(hd?X(hd,sc):'true')+');let $m=false;';
      const ci=pos<L.length&&L[pos].ind>ln.ind?L[pos].ind:-1;
      while(ci>=0&&pos<L.length&&L[pos].ind>=ci){const c=L[pos++];if(c.ind>ci)continue;const a=splitArrow(c.txt);if(!a){continue}
        const body=a[1]?(()=>{return tg+'=('+X(a[1],sc)+');'})():blockVal(c.ind,sc,tg);
        g+=a[0]===''?'if(!$m){$m=true;'+body+'}':'if(!$m&&('+(hd?'$sw===('+X(a[0],sc)+')':'('+X(a[0],sc)+')')+')){$m=true;'+body+'}'}
      return g+'}'}
    if(m=t.match(/^if\s+(.*)$/)){let g='if('+X(m[1],sc)+'){'+blockVal(ln.ind,sc,tg)+'}';
      while(pos<L.length&&L[pos].ind===ln.ind&&/^else\b/.test(L[pos].txt)){const e=L[pos++];const em=e.txt.match(/^else\s+if\s+(.*)$/);const rest=e.txt.replace(/^else\s*/,'');g+=em?'else if('+X(em[1],sc)+'){'+blockVal(e.ind,sc,tg)+'}':'else{'+(rest?tg+'=('+X(rest,sc)+');':blockVal(e.ind,sc,tg))+'}'}
      return g}
    return ''}
  function condAssign(t,sc,ln){let m=t.match(asRe);if(!m||!/^(if\b|switch\b)/.test(m[4]))return null;
    const n=m[2],tg='$r'+(++cu);if(!sc.fn){series.add(n);if(m[1])vars.add(n)}else sc.loc.add(n);
    const lhs=sc.fn?'l_'+n:'v_'+n+'[i]';
    const g=condGen({ind:ln.ind,txt:m[4]},sc,tg);
    return '{let '+tg+'=NaN;'+g+(m[1]&&!sc.fn?'if(!$init['+JSON.stringify(n)+']||i===0){':'')+lhs+'='+tg+';'+(m[1]&&!sc.fn?'}':'')+'}'}
  function stmt(sc){
    const ln=L[pos++];const t=ln.txt;let m;
    if(m=t.match(/^if\s+(.*)$/)){let s='if('+X(m[1],sc)+'){'+bodyOf(ln.ind,sc)+'}';
      while(pos<L.length&&L[pos].ind===ln.ind&&/^else\b/.test(L[pos].txt)){const e=L[pos++];const em=e.txt.match(/^else\s+if\s+(.*)$/);s+=em?'else if('+X(em[1],sc)+'){'+bodyOf(e.ind,sc)+'}':'else{'+(e.txt.replace(/^else\s*/,'')?stmtInline(e.txt.replace(/^else\s*/,''),sc):bodyOf(e.ind,sc))+'}'}
      return s}
    if(m=t.match(/^for\s+([A-Za-z_]\w*)\s*=\s*(.+?)\s+to\s+(.+?)(?:\s+by\s+(.+))?$/)){
      const had=sc.loc.has(m[1]),before=X(m[2],sc),end=X(m[3],sc),step=m[4]?X(m[4],sc):'1',counter='l_'+m[1];
      sc.loc.add(m[1]);const body=bodyOf(ln.ind,sc);if(!had)sc.loc.delete(m[1]);
      if(!compatV6)return 'for(let '+counter+'=('+before+'),$e=('+end+'),$s=('+step+');$s>0?'+counter+'<=$e:'+counter+'>=$e;'+counter+'+=$s){'+body+'}';
      return 'for(let '+counter+'=('+before+'),$e=('+end+'),$s=Math.abs('+step+')*('+counter+'>$e?-1:1);$s>0?'+counter+'<=$e:$s<0&&'+counter+'>=$e;'+counter+'+=$s,$e=('+end+')){'+body+'}';
    }
    if(m=t.match(/^for\s+([A-Za-z_]\w*)\s+in\s+(.+)$/)){const had=sc.loc.has(m[1]);sc.loc.add(m[1]);const s='for(const l_'+m[1]+' of ('+X(m[2],sc)+')){'+bodyOf(ln.ind,sc)+'}';if(!had)sc.loc.delete(m[1]);return s}
    if(m=t.match(/^while\s+(.*)$/))return 'while('+X(m[1],sc)+'){'+bodyOf(ln.ind,sc)+'}';
    if(/^break$/.test(t))return 'break;';if(/^continue$/.test(t))return 'continue;';
    if((m=t.match(/^(?:export\s+|method\s+)?([A-Za-z_]\w*)\s*\(([^)]*)\)\s*=>\s*(.*)$/))&&fnames.has(m[1])){
      const ps=m[2].split(',').map(s=>s.trim().replace(/^(?:(?:int|float|bool|string|color|series|simple|const)\s+)+/,'').split('=')[0].trim().split(/\s+/).pop()).filter(Boolean);
      if(!localHistories.has(m[1]))localHistories.set(m[1],new Set());
      const f={fn:1,loc:new Set(ps),srcName:0,hist:localHistories.get(m[1])};let st=[];
      if(m[3]){st.push(stmtInlineRaw(m[3],f))}else{const bi=pos<L.length&&L[pos].ind>ln.ind?L[pos].ind:-1;if(bi>=0)while(pos<L.length&&L[pos].ind>=bi){if(L[pos].ind>bi){pos++;continue}st.push(stmtRaw(f))}}
      let last=st.length?st.pop():'';
      if(last&&typeof last==='object')last=(last.js||'')+(last.ret!==undefined?last.ret:'');
      const tracked=ps.filter(p=>f.hist.has(p)).map(p=>'$localPut('+JSON.stringify(p)+',l_'+p+');').join('');
      fns.push('function f_'+m[1]+'('+ps.map(p=>'l_'+p).join(',')+'){'+(()=>{const ex=[...f.loc].filter(x=>!ps.includes(x)).map(x=>'l_'+x);return ex.length?'var '+ex.join(',')+';':''})()+tracked+st.map(x=>typeof x==='object'?(x.js||'')+(x.ex?x.ex+';':''):x).join('')+last+'}');
      return ''}
    if(/^switch\b/.test(t))return '{let $rs'+(++cu)+'=NaN;'+condGen(ln,sc,'$rs'+cu)+'}';
    {const ca=condAssign(t,sc,ln);if(ca!==null)return ca}
    return stmtCore(t,sc,ln);
  }
  function stmtRaw(sc){const ln=L[pos];const save=pos;pos++;const r=stmtCoreRet(ln.txt,sc,ln);return r}
  function stmtInline(txt,sc){return stmtCore(txt,sc,{ind:0})}
  function fieldAssign(t,sc){
    let d=0,q=null;
    for(let k=0;k<t.length;k++){const c=t[k];if(q){if(c==='\\')k++;else if(c===q)q=null;continue}
      if(c==='"'||c==="'"){q=c;continue}
      if('([{'.includes(c))d++;else if(')]}'.includes(c))d--;
      else if(d===0){
        let op=null;if(c===':'&&t[k+1]==='=')op=':=';else if('+-*/%'.includes(c)&&t[k+1]==='='&&t[k-1]!=='='&&t[k-1]!=='!'&&t[k-1]!=='<'&&t[k-1]!=='>')op=c+'=';
        if(op){const lhs=t.slice(0,k).trim(),rhs=t.slice(k+op.length).trim(),mm=lhs.match(/^(.+)\.([A-Za-z_]\w*)$/);
          if(!mm||!rhs)return null;if(/^(var|varip|int|float|bool|string|color)\b/.test(lhs))return null;
          return '('+X(mm[1],sc)+').'+mm[2]+(op===':='?'=':op)+'('+X(rhs,sc)+')'}
        if(c==='='&&t[k+1]!=='='&&!'=!<>'.includes(t[k-1]||' '))return null}}
    return null}
  function stmtInlineRaw(txt,sc){return stmtCoreRet(txt,sc,{ind:0})}
  function stmtCoreRet(t,sc,ln){ // fonksiyon gövdesinde son ifadeyi döndürmek için {js,ret}
    let m;if((m=t.match(asRe))&&!/^(if|for|while)\b/.test(t)&&!/^[A-Za-z_]\w*\s*\(/.test(t)&&!(compatV6&&/^(if|switch)\b/.test(m[4]))){const js=stmtCore(t,sc,ln);return {js,ret:'return l_'+m[2]+';'}}
    if(/^(if|switch)\b/.test(t)&&sc.fn){const tg='$rv'+(++cu);return {js:'var '+tg+'=NaN;'+condGen(ln,sc,tg),ret:'return '+tg+';'}}
    {const ca=condAssign(t,sc,ln);if(ca!==null)return {js:ca,ret:'return l_'+t.match(asRe)[2]+';'}}
    if(/^(for|while|break|continue)\b/.test(t)&&L[pos-1]===ln){pos--;return {js:stmt(sc),ret:''}}
    if(/^(if|for|while|break|continue)\b/.test(t))return {js:stmtCore(t,sc,ln),ret:''};
    {const fa=fieldAssign(t,sc);if(fa!==null)return {js:fa+';',ret:'return NaN;'}}
    {const e=X(t,sc);return {js:'',ret:'return ('+e+');',ex:e}}}
  function stmtCore(t,sc,ln){
    let m;
    {const fa=fieldAssign(t,sc);if(fa!==null)return fa+';'}
    if(m=t.match(/^\[\s*([\w\s,]+)\]\s*=\s*(.+)$/)){const ns=m[1].split(',').map(s=>s.trim());ns.forEach(n=>{if(!sc.fn)series.add(n);else sc.loc.add(n)});
      return '{const $t=('+X(m[2],sc)+');'+ns.map((n,k)=>(sc.fn?'l_'+n:'v_'+n+'[i]')+'=$t['+k+'];').join('')+'}'}
    if(m=t.match(/^(var\s+|varip\s+)?(?:(?:int|float|bool|string|color|line|box|label|table|series|simple|const|array<[^>]*>|map<[^>]*>|\w+\[\])\s+)*([A-Za-z_]\w*)\s*(:=|=(?!=)|\+=|-=|\*=|\/=|%=)\s*(.+)$/)){
      const n=m[2],op=m[3],rhs=m[4];if(!sc.fn){series.add(n);if(m[1])vars.add(n)}else sc.loc.add(n);
      const lhs=sc.fn?'l_'+n:'v_'+n+'[i]';
      const localStore=sc.fn&&sc.hist.has(n)?'$localPut('+JSON.stringify(n)+','+lhs+');':'';
      const rhsCode=X(rhs,sc);
      if(!sc.fn&&/^input\.source\s*\(/.test(rhs)){sourceInputs.add(n);return lhs+'=$rememberSource('+JSON.stringify(n)+','+rhsCode+');'}
      if(op.length===2&&op!==':=')return lhs+'='+lhs+op[0]+'('+rhsCode+');'+localStore;
      return (m[1]&&!sc.fn?'if(!$init['+JSON.stringify(n)+']||i===0){':'')+lhs+'='+rhsCode+';'+localStore+(m[1]&&!sc.fn?'}':'')}
    return X(t,sc)+';'+(!sc.fn&&/^strategy\s*\(/.test(t)?'if(!$strategyStep())return;':'');
  }
  function genBody(){pos=0;fns.length=0;const sc={fn:0,loc:new Set(),srcName:1};let s='';while(pos<L.length){if(L[pos].ind>L[0].ind&&false){pos++;continue}s+=stmt(sc)}return s}
  genBody();if(compatV6)uid=0;pass=2;const main=genBody();
  const vs=[...series].map(n=>'v_'+n+'=[]').join(',');
  const persist=[...vars].map(n=>'v_'+n+'[i]=v_'+n+'[i-1];').join('');
  const initv=[...vars].map(n=>JSON.stringify(n)).join(',');
  // Bind stable Pine helpers once. Dynamic bar fields still read from the active context.
  const helpers=['H','HX','na','nz','$unequal','$localAt','$localPut','$uf','$contextSource','$rememberSource','ta','math','array','box','line','color','plot','label','request','alertcondition','barstate'].filter(name=>!typeNames.has(name));
  return 'const {'+helpers.join(',')+'}=$;const '+(vs||'$z=0')+';const $init={};let i=0;'+typeInit.join('')+fns.join('')+'$.$u={'+[...fnames].map(n=>n+':f_'+n).join(',')+'};return function($i){i=$i;if(i>0){'+persist+'}'+main.replace(/if\(!\$init\[("[^"]+")\]\|\|i===0\)\{/g,'if(i===0){')+'};';
}

/* ---------- 5) ÇALIŞMA ZAMANI ---------- */
const tfSec=s=>{s=String(s||'').trim();if(!s)return 0;const m=s.match(/^(\d*)([SDWMmh]?)$/i);if(!m)return 0;const k=+(m[1]||1),u=m[2];if(u==='S')return k;if(u==='D'||u==='d')return 86400*k;if(u==='W'||u==='w')return 604800*k;if(u==='M')return 2592000*k;if(u==='h'||u==='H')return 3600*k;return 60*k};
const bucket=(t,sec)=>{if(sec>=2592000)return Math.floor((d=>d.getUTCFullYear()*12+d.getUTCMonth())(new Date(t))/Math.round(sec/2592000));if(sec>=604800)return Math.floor((t/86400000+3)/(7*Math.round(sec/604800)));if(sec>=86400)return Math.floor(t/86400000/Math.round(sec/86400));return Math.floor(t/1000/sec)};
const timeframeEnd=(time,seconds)=>{
  if(seconds>=2592000){const d=new Date(time),months=Math.round(seconds/2592000);const k=d.getUTCFullYear()*12+d.getUTCMonth();const next=Math.floor(k/months)*months+months;return Date.UTC(Math.floor(next/12),next%12,1)}
  if(seconds>=604800){const days=7*Math.round(seconds/604800);return ((Math.floor((time/864e5+3)/days)+1)*days-3)*864e5}
  return (Math.floor(time/(seconds*1000))+1)*seconds*1000;
};
const timeframeStart=(time,seconds)=>{
  const period=bucket(time,seconds);
  if(seconds>=2592000){const month=period*Math.round(seconds/2592000);return Date.UTC(Math.floor(month/12),month%12,1)}
  if(seconds>=604800)return (period*7*Math.round(seconds/604800)-3)*864e5;
  return period*seconds*1000;
};
const candleEnd=(bar,sec)=>bar.closeTime||(sec>=2592000?timeframeEnd(bar.t,sec):bar.t+sec*1000);
function groupStrategyIntrabars(parents,lower,parentSeconds,childSeconds,tick){
  const verified=new Map(), tolerance=Math.max(1e-10,(Number.isFinite(tick)?tick:0)*1e-5);
  if (childSeconds<=0 || childSeconds>=parentSeconds) return verified;
  let cursor=0;
  for (const bar of parents) {
    const end=candleEnd(bar,parentSeconds);
    while (cursor<lower.length && lower[cursor].t<bar.t) cursor++;
    let nextTime=bar.t, high=-Infinity, low=Infinity, valid=true;
    const start=cursor;
    for (;cursor<lower.length && lower[cursor].t<end;cursor++) {
      const child=lower[cursor], close=candleEnd(child,childSeconds);
      if (child.t!==nextTime || close<=child.t || close>end || close-child.t>childSeconds*1000 || child.confirmed===false ||
          ![child.o,child.h,child.l,child.c].every(Number.isFinite)) valid=false;
      nextTime=close;
      high=Math.max(high,child.h);
      low=Math.min(low,child.l);
    }
    if (!valid || cursor===start || nextTime!==end) continue;
    const lowerPrices=[lower[start].o,high,low,lower[cursor-1].c];
    if ([bar.o,bar.h,bar.l,bar.c].some((value,index)=>Math.abs(value-lowerPrices[index])>tolerance)) continue;
    verified.set(bar.t,lower.slice(start,cursor));
  }
  return verified;
}
const rsCache=new WeakMap();
function resample(bars,sec){let m=rsCache.get(bars);if(!m){m={};rsCache.set(bars,m)}if(m[sec])return m[sec];
  const h=[],map=new Array(bars.length);let lk=null;
  bars.forEach((b,i)=>{const k=bucket(b.t,sec);if(k!==lk){h.push({t:b.t,closeTime:timeframeEnd(b.t,sec),o:b.o,h:b.h,l:b.l,c:b.c,v:b.v||0});lk=k}else{const x=h[h.length-1];x.h=Math.max(x.h,b.h);x.l=Math.min(x.l,b.l);x.c=b.c;x.v+=b.v||0}map[i]=h.length-1});
  return m[sec]={h,map}}
function precomputeBars(bars){const p={tr:[],obv:[],vwap:[],ad:[],pvt:[],iii:[]};let o=0,pv=0,sv=0,sp=0,ld=-1,ad=0;
  bars.forEach((b,i)=>{const pc=i?bars[i-1].c:b.c;p.tr[i]=i?Math.max(b.h-b.l,Math.abs(b.h-pc),Math.abs(b.l-pc)):b.h-b.l;o+=i?Math.sign(b.c-pc)*(b.v||0):0;p.obv[i]=o;
    const d=Math.floor(b.t/86400000);if(d!==ld){sv=0;sp=0;ld=d}const tp=(b.h+b.l+b.c)/3;sv+=(b.v||0);sp+=tp*(b.v||0);p.vwap[i]=sv?sp/sv:tp;
    const r=b.h-b.l;ad+=r?((b.c-b.l)-(b.h-b.c))/r*(b.v||0):0;p.ad[i]=ad;pv+=i&&pc?(b.c-pc)/pc*(b.v||0):0;p.pvt[i]=pv});
  return p}
const sig=(names,a)=>{const o={},l=a[a.length-1],nm=l&&typeof l==='object'&&l.__n,pos=nm?a.slice(0,-1):a;names.forEach((n,k)=>o[n]=pos[k]);if(nm)Object.assign(o,l);delete o.__n;return o};
const K=()=>new Proxy({},{get:(_,k)=>String(k)});
const KP=(t)=>new Proxy(t,{get:(o,k)=>k in o?o[k]:String(k)});
const noop=function(){return NaN};

function makeRT(bars,opt){
  const n=bars.length,out={meta:{kind:'indicator',title:'',overlay:false},inputs:[],plots:[],hl:[],fills:[],styles:[],bg:[],bc:[],shapes:[],lines:[],boxes:[],labels:[],sigs:[],alertConds:[],alerts:[],orderAlerts:[],strat:null,err:null};
  const rt={i:0,c:{bars,i:0,tag:''},ST:{},inp:opt.inputs||{},out,tf:opt.tf||'60'};
  // A feed can replace or append candles in place between executions.
  const derived=new WeakMap();
  const pre=rows=>{
    if(!derived.has(rows))derived.set(rows,precomputeBars(rows));
    return derived.get(rows);
  };
  const $={};const cb=()=>rt.c.bars[rt.c.i],ci=()=>rt.c.i;
  const compatV6=opt.compatV6===true;
  const def=(k,g)=>Object.defineProperty($,k,{get:g,configurable:true});
  def('open',()=>cb().o);def('high',()=>cb().h);def('low',()=>cb().l);def('close',()=>cb().c);def('volume',()=>cb().v||0);def('time',()=>cb().t);
  def('hl2',()=>(cb().h+cb().l)/2);def('hlc3',()=>(cb().h+cb().l+cb().c)/3);def('ohlc4',()=>(cb().o+cb().h+cb().l+cb().c)/4);def('hlcc4',()=>(cb().h+cb().l+2*cb().c)/4);
  def('bar_index',ci);def('last_bar_index',()=>rt.c.bars.length-1);
  const dt=()=>new Date(cb().t);
  def('dayofweek',()=>dt().getUTCDay()+1);def('hour',()=>dt().getUTCHours());def('minute',()=>dt().getUTCMinutes());def('month',()=>dt().getUTCMonth()+1);def('year',()=>dt().getUTCFullYear());def('dayofmonth',()=>dt().getUTCDate());
  def('weekofyear',()=>Math.ceil(((dt()-Date.UTC(dt().getUTCFullYear(),0,1))/864e5+1)/7));
  $.dayofweek_f=t=>new Date(t).getUTCDay()+1;$.hour_f=t=>new Date(t).getUTCHours();$.minute_f=t=>new Date(t).getUTCMinutes();$.month_f=t=>new Date(t).getUTCMonth()+1;$.year_f=t=>new Date(t).getUTCFullYear();$.dayofmonth_f=t=>new Date(t).getUTCDate();$.weekofyear_f=t=>Math.ceil(((t-Date.UTC(new Date(t).getUTCFullYear(),0,1))/864e5+1)/7);
  $.H=(name,k)=>{const b=rt.c.bars[rt.c.i-k];if(!b)return NaN;if(name==='time_close')return candleEnd(b,contextSeconds());return {open:b.o,high:b.h,low:b.l,close:b.c,volume:b.v||0,time:b.t,hl2:(b.h+b.l)/2,hlc3:(b.h+b.l+b.c)/3,ohlc4:(b.o+b.h+b.l+b.c)/4,hlcc4:(b.h+b.l+2*b.c)/4,bar_index:rt.c.i-k}[name]};
  $.$pre=k=>pre(rt.c.bars)[k][rt.c.i];
  $.isn=isn;
  $.$unequal=(a,b)=>!isn(a)&&!isn(b)&&a!==b;
  /* --- genel --- */
  $.na=x=>isn(x);$.nz=(x,r)=>isn(x)?(r===undefined?0:r):x;$.iff=(c,a,b)=>c?a:b;$.int=x=>isn(x)?NaN:Math.trunc(x);$.float=x=>x;$.bool=x=>!!x;$.string=x=>String(x);
  const S=id=>{const k=id+rt.c.tag;return rt.ST[k]||(rt.ST[k]={b:[]})};
  const localScopes = new Map();
  let localScopeTag, localScope;
  function localHistory(name) {
    const tag=rt.c.tag;
    if (tag!==localScopeTag) {
      localScopeTag=tag;
      localScope=localScopes.get(tag);
      if (!localScope) localScopes.set(tag,localScope=Object.create(null));
    }
    return localScope[name] ||= {bar:-1,values:[]};
  }
  $.$localPut=(name,value)=>{
    const history=localHistory(name), i=ci();
    if (history.bar===i) history.values[history.values.length-1]=value;
    else { history.bar=i; history.values.push(value); }
    return value;
  };
  $.$localAt=(name,value,offset)=>{
    if (offset===0) return value;
    if (!Number.isInteger(offset)||offset<0) return NaN;
    const history=localHistory(name);
    // A local scope commits a sample only on bars where it executes.
    const index=history.values.length-offset-(history.bar===ci()?1:0);
    return history.values[index]??NaN;
  };
  $.fixnan=(id,x)=>{const s=S(id);if(!isn(x))s.p=x;return s.p===undefined?NaN:s.p};
  /* --- math/str/color --- */
  $.math=Object.assign(['abs','sqrt','log','log10','exp','pow','floor','ceil','sin','cos','tan','atan','asin','acos','trunc','cbrt'].reduce((o,k)=>(o[k]=Math[k],o),{}),{pi:Math.PI,e:Math.E,avg:(...a)=>a.reduce((x,y)=>x+y,0)/a.length,sign:Math.sign,round:(x,p)=>p?Math.round(x*10**p)/10**p:Math.round(x),sum:(id,x,w)=>{const s=S(id);s.b.push(x);const a=s.b.slice(-w);return a.length<w||a.some(isn)?NaN:a.reduce((p,q)=>p+q,0)},todegrees:x=>x*180/Math.PI,toradians:x=>x*Math.PI/180,round_to_mintick:x=>x,random:Math.random,max:(...a)=>a.some(isn)?NaN:Math.max(...a),min:(...a)=>a.some(isn)?NaN:Math.min(...a)});
  $.str={tostring:(x,f)=>{if(typeof x!=='number')return String(x);if(isn(x))return 'NaN';const m=typeof f==='string'&&f.match(/\.(#+|0+)/);return m?x.toFixed(m[1].length):String(+x.toFixed(6))},length:s=>String(s).length,contains:(s,t)=>String(s).includes(t),upper:s=>String(s).toUpperCase(),lower:s=>String(s).toLowerCase(),replace_all:(s,a,b)=>String(s).split(a).join(b),format:(f,...a)=>String(f).replace(/\{(\d+)[^}]*\}/g,(_,k)=>a[k]),tonumber:s=>parseFloat(s)};
  $.color=Object.assign({},COL,{new:(c,t)=>rgba(c,t),rgb:(r,g,b,t)=>rgba('rgb('+r+','+g+','+b+')',t),from_gradient:(v,a,b,c1,c2)=>v>=b?c2:c1});
  if(compatV6&&opt.pineVersion!==5)Object.assign($.color,{green:'#4caf50',blue:'#2196f3',black:'#363a45',teal:'#089981',gray:'#787b86',yellow:'#fdd835',orange:'#ff9800'});
  /* --- ta --- */
  const win=(s,n)=>{const a=s.b.length-n;return a<0?null:s.b.slice(a)};
  const sum=w=>{let t=0;for(const v of w){if(isn(v))return NaN;t+=v}return t};
  const T={};
  T.sma=(id,x,n)=>{const s=S(id);if(!compatV6||!isn(x))s.b.push(x);const w=win(s,n);return w?sum(w)/n:NaN};
  T.ema=(id,x,n)=>{const s=S(id);if(isn(x))return s.p===undefined?NaN:s.p;const a=2/(n+1);s.p=s.p===undefined?x:a*x+(1-a)*s.p;return s.p};
  T.rma=(id,x,n)=>{
    const s=S(id);
    if(isn(x))return s.p??NaN;
    if(s.p===undefined){
      s.b.push(x);
      const w=win(s,n);
      if(!w)return NaN;
      s.p=sum(w)/n;
      s.b=[];
    }else s.p=(x+(n-1)*s.p)/n;
    return s.p;
  };
  T.wma=(id,x,n)=>{const s=S(id);s.b.push(x);const w=win(s,n);if(!w||w.some(isn))return NaN;let t=0;w.forEach((v,k)=>t+=v*(k+1));return t/(n*(n+1)/2)};
  T.vwma=(id,x,n)=>{const s=S(id);s.b.push(x*(cb().v||0));(s.v=s.v||[]).push(cb().v||0);const a=s.b.length-n;if(a<0)return NaN;const sv=s.v.slice(a).reduce((p,q)=>p+q,0);return sv?sum(s.b.slice(a))/sv:NaN};
  T.swma=(id,x)=>{const s=S(id);s.b.push(x);const w=win(s,4);return w?(w[0]+2*w[1]+2*w[2]+w[3])/6:NaN};
  T.hma=(id,x,n)=>{const a=T.wma(id+'a',x,Math.floor(n/2)),b=T.wma(id+'b',x,n);return T.wma(id+'c',2*a-b,Math.floor(Math.sqrt(n)))};
  T.stdev=(id,x,n)=>{const s=S(id);if(!compatV6||!isn(x))s.b.push(x);const w=win(s,n);if(!w||w.some(isn))return NaN;const m=sum(w)/n;return Math.sqrt(w.reduce((p,v)=>p+(v-m)*(v-m),0)/n)};
  T.variance=(id,x,n)=>T.stdev(id,x,n)**2;
  T.highest=(id,x,n)=>{if(n===undefined){n=x;x=cb().h}const s=S(id);s.b.push(x);const w=win(s,n);return !w||w.some(isn)?NaN:Math.max(...w)};
  T.lowest=(id,x,n)=>{if(n===undefined){n=x;x=cb().l}const s=S(id);s.b.push(x);const w=win(s,n);return !w||w.some(isn)?NaN:Math.min(...w)};
  T.highestbars=(id,x,n)=>{const s=S(id);s.b.push(x);const w=win(s,n);if(!w)return NaN;return w.indexOf(Math.max(...w))-(n-1)};
  T.lowestbars=(id,x,n)=>{const s=S(id);s.b.push(x);const w=win(s,n);if(!w)return NaN;return w.indexOf(Math.min(...w))-(n-1)};
  if(compatV6){
    const extreme=(id,x,n,hi,offset)=>{
      if(n===undefined){n=x;x=hi?cb().h:cb().l}
      const values=S(id).b;values.push(x);
      if(values.length<n)return NaN;
      let best=NaN,distance=NaN;
      for(let j=0;j<n&&j<values.length;j++){const v=values[values.length-1-j];if(!isn(v)&&(isn(best)||(hi?v>best:v<best))){best=v;distance=-j}}
      return offset?distance:best;
    };
    T.highest=(id,x,n)=>extreme(id,x,n,true,false);T.lowest=(id,x,n)=>extreme(id,x,n,false,false);
    T.highestbars=(id,x,n)=>extreme(id,x,n,true,true);T.lowestbars=(id,x,n)=>extreme(id,x,n,false,true);
  }
  T.change=(id,x,n)=>{n=n||1;const s=S(id);s.b.push(x);const l=s.b.length;return l>n?x-s.b[l-1-n]:NaN};
  T.mom=T.change;T.roc=(id,x,n)=>{const s=S(id);s.b.push(x);const l=s.b.length;return l>n?100*(x-s.b[l-1-n])/s.b[l-1-n]:NaN};
  T.cum=(id,x)=>{const s=S(id);s.p=(s.p||0)+(isn(x)?0:x);return s.p};
  T.rsi=(id,x,n)=>{
    const s=S(id),ch=s.l===undefined||isn(x)?NaN:x-s.l;
    if(!isn(x))s.l=x;
    const u=T.rma(id+'u',Math.max(ch,0),n),d=T.rma(id+'d',Math.max(-ch,0),n);
    return isn(u)||isn(d)?NaN:d===0?100:u===0?0:100-100/(1+u/d);
  };
  T.atr=(id,n)=>T.rma(id,pre(rt.c.bars).tr[rt.c.i],n);
  T.crossover=(id,a,b)=>{const s=S(id),r=s.pa!==undefined&&s.pa<=s.pb&&a>b;s.pa=a;s.pb=b;return r};
  T.crossunder=(id,a,b)=>{const s=S(id),r=s.pa!==undefined&&s.pa>=s.pb&&a<b;s.pa=a;s.pb=b;return r};
  T.cross=(id,a,b)=>{const s=S(id),r=s.pa!==undefined&&((s.pa<=s.pb&&a>b)||(s.pa>=s.pb&&a<b));s.pa=a;s.pb=b;return r};
  T.macd=(id,x,f,sl,sg)=>{const m=T.ema(id+'f',x,f)-T.ema(id+'s',x,sl),g=T.ema(id+'g',m,sg);return [m,g,m-g]};
  T.bb=(id,x,n,k)=>{const b=T.sma(id+'m',x,n),d=k*T.stdev(id+'d',x,n);return [b,b+d,b-d]};
  T.stoch=(id,c,h,l,n)=>{const H=T.highest(id+'h',h,n),Lw=T.lowest(id+'l',l,n);return H===Lw?NaN:100*(c-Lw)/(H-Lw)};
  T.wpr=(id,n)=>{const b=cb(),H=T.highest(id+'h',b.h,n),Lw=T.lowest(id+'l',b.l,n);return H===Lw?NaN:100*(b.c-H)/(H-Lw)};
  T.cci=(id,x,n)=>{const s=S(id);s.b.push(x);const w=win(s,n);if(!w||w.some(isn))return NaN;const m=sum(w)/n,d=w.reduce((p,v)=>p+Math.abs(v-m),0)/n;return d?(x-m)/(0.015*d):0};
  T.mfi=(id,x,n)=>{const s=S(id),v=cb().v||0;const up=s.l!==undefined&&x>s.l?x*v:0,dn=s.l!==undefined&&x<s.l?x*v:0;s.l=x;(s.u=s.u||[]).push(up);(s.d=s.d||[]).push(dn);const a=s.u.length-n;if(a<0)return NaN;const U=s.u.slice(a).reduce((p,q)=>p+q,0),D=s.d.slice(a).reduce((p,q)=>p+q,0);return D===0?100:100-100/(1+U/D)};
  T.cmo=(id,x,n)=>{const s=S(id),ch=s.l===undefined?NaN:x-s.l;s.l=x;(s.u=s.u||[]).push(Math.max(ch||0,0));(s.d=s.d||[]).push(Math.max(-(ch||0),0));const a=s.u.length-n;if(a<0)return NaN;const U=s.u.slice(a).reduce((p,q)=>p+q,0),D=s.d.slice(a).reduce((p,q)=>p+q,0);return U+D?100*(U-D)/(U+D):0};
  T.linreg=(id,x,n,off)=>{const s=S(id);s.b.push(x);const w=win(s,n);if(!w||w.some(isn))return NaN;let sx=0,sy=0,sxy=0,sxx=0;w.forEach((y,k)=>{sx+=k;sy+=y;sxy+=k*y;sxx+=k*k});const m=n===1&&compatV6?0:(n*sxy-sx*sy)/(n*sxx-sx*sx),b=(sy-m*sx)/n;return b+m*(n-1-(off||0))};
  T.percentrank=(id,x,n)=>{const s=S(id);s.b.push(x);const w=win(s,n+1);if(!w)return NaN;return 100*w.slice(0,-1).filter(v=>v<=x).length/n};
  T.correlation=(id,a,b,n)=>{const s=S(id);s.b.push(a);(s.c=s.c||[]).push(b);const A=win(s,n);if(!A)return NaN;const B=s.c.slice(-n),ma=sum(A)/n,mb=sum(B)/n;let p=0,q=0,r=0;A.forEach((v,k)=>{p+=(v-ma)*(B[k]-mb);q+=(v-ma)**2;r+=(B[k]-mb)**2});return p/Math.sqrt(q*r)};
  T.tsi=(id,x,a,b)=>{const s=S(id),ch=s.l===undefined?NaN:x-s.l;s.l=x;const n=T.ema(id+'2',T.ema(id+'1',ch,b),a),d=T.ema(id+'4',T.ema(id+'3',Math.abs(ch),b),a);return d?100*n/d:NaN};
  T.dmi=(id,dl,al)=>{const b=cb(),s=S(id),i=rt.c.i,p=i?rt.c.bars[i-1]:b,up=b.h-p.h,dn=p.l-b.l,pd=up>dn&&up>0?up:0,md=dn>up&&dn>0?dn:0,tr=T.rma(id+'t',pre(rt.c.bars).tr[i],dl),P=100*T.rma(id+'p',pd,dl)/tr,M=100*T.rma(id+'m',md,dl)/tr,ax=T.rma(id+'x',Math.abs(P-M)/((P+M)||1)*100,al);return [P,M,ax]};
  T.sar=(id,st,inc,mx)=>{const b=cb(),s=S(id),i=rt.c.i;if(i===0){s.up=true;s.af=st;s.ep=b.h;s.sar=b.l;return NaN}const p=rt.c.bars[i-1];let sar=s.sar+s.af*(s.ep-s.sar);if(s.up){sar=Math.min(sar,p.l,i>1?rt.c.bars[i-2].l:p.l);if(b.l<sar){s.up=false;sar=s.ep;s.ep=b.l;s.af=st}else if(b.h>s.ep){s.ep=b.h;s.af=Math.min(s.af+inc,mx)}}else{sar=Math.max(sar,p.h,i>1?rt.c.bars[i-2].h:p.h);if(b.h>sar){s.up=true;sar=s.ep;s.ep=b.h;s.af=st}else if(b.l<s.ep){s.ep=b.l;s.af=Math.min(s.af+inc,mx)}}s.sar=sar;return sar};
  T.supertrend=(id,f,n)=>{const b=cb(),s=S(id),a=T.atr(id+'a',n),hl=(b.h+b.l)/2;if(isn(a)){s.pc=b.c;return [NaN,1]}let up=hl-f*a,dn=hl+f*a;if(s.up!==undefined){if(!(up>s.up||s.pc<s.up))up=s.up;if(!(dn<s.dn||s.pc>s.dn))dn=s.dn}let d=s.d===undefined?1:s.d;if(d===-1&&b.c>s.dn)d=1;else if(d===1&&b.c<s.up)d=-1;if(s.up===undefined)d=1;s.up=up;s.dn=dn;s.d=d;s.pc=b.c;return [d===1?up:dn,d===1?-1:1]};
  T.pivothigh=(id,a,b,c)=>pv(id,a,b,c,1);T.pivotlow=(id,a,b,c)=>pv(id,a,b,c,0);
  const pv=(id,a,b,c,hi)=>{let src,l,r;if(c===undefined){src=hi?cb().h:cb().l;l=a;r=b}else{src=a;l=b;r=c}const s=S(id);s.b.push(src);const L=s.b.length;if(L<l+r+1)return NaN;const w=s.b.slice(L-l-r-1),v=w[l];if(isn(v)||w.some(isn))return NaN;return w.every((q,k)=>hi?(k>l&&compatV6?q<v:q<=v):(k>l&&compatV6?q>v:q>=v))?v:NaN};
  T.valuewhen=(id,c,x,o)=>{const s=S(id);(s.a=s.a||[]);if(c)s.a.push(x);return s.a[s.a.length-1-(o||0)]??NaN};
  T.barssince=(id,c)=>{const s=S(id);s.c=c?0:(s.c===undefined?NaN:s.c+1);return s.c};
  T.falling=(id,x,n)=>{const s=S(id);s.b.push(x);const w=win(s,n+1);return !!w&&w.every((v,k)=>k===0||v<w[k-1])};
  T.rising=(id,x,n)=>{const s=S(id);s.b.push(x);const w=win(s,n+1);return !!w&&w.every((v,k)=>k===0||v>w[k-1])};
  T.vwap=(id)=>pre(rt.c.bars).vwap[rt.c.i];
  $.ta=T;
  /* --- input --- */
  let lastSourceName=null;const sourceNames=Object.create(null),inputKeys=new Set();
  const sourceValue=nm=>{const b=cb();return {open:b.o,high:b.h,low:b.l,close:b.c,volume:b.v||0,hl2:(b.h+b.l)/2,hlc3:(b.h+b.l+b.c)/3,ohlc4:(b.o+b.h+b.l+b.c)/4,hlcc4:(b.h+b.l+2*b.c)/4}[nm]};
  $.$rememberSource=(name,value)=>{sourceNames[name]=lastSourceName;return value};
  $.$contextSource=(name,value)=>sourceNames[name]?sourceValue(sourceNames[name]):value;
  const inFn=(type,names)=>(id,...a)=>{const o=sig(names,a);let t=type;if(t==='auto'){t=o.type||(typeof o.defval==='boolean'?'bool':typeof o.defval==='number'?(Number.isInteger(o.defval)?'int':'float'):typeof o.defval==='string'?(SRC.includes(o.defval)?'source':/^#|^rgb/.test(o.defval)?'color':'string'):'string');t=typeof t==='function'?t.t:String(t).replace(/^input\./,'').replace('integer','int').replace('resolution','timeframe')}
    const title=compatV6&&o.title!==undefined?o.title:o.title||('girdi'+id);
    const key=rt.out.meta.title==='REV-CZF'&&(title==='RBB ana dönüş kuralı (34/12)'||(title==='RBB ana dönüş kuralı (Pivot/12)'||title==='RBB ana dönüş kuralı (Pivot/21)'))?'RBB ana dönüş kuralı (34/8)':compatV6&&o.group?o.group+' / '+(title||o.inline||'girdi')+(title?'':' / '+id):title;
    let v=Object.prototype.hasOwnProperty.call(rt.inp,key)?rt.inp[key]:o.defval;
    if (!inputKeys.has(key)) {
      inputKeys.add(key);
      rt.out.inputs.push({key,title,type:t,def:o.defval,min:o.minval,max:o.maxval,step:o.step,options:Array.isArray(o.options)?o.options:null,group:o.group,inline:o.inline,tooltip:o.tooltip});
    }
    if(t==='source'){const nm=String(v);if(SRC.includes(nm)){lastSourceName=nm;return sourceValue(nm)}}
    if(t==='int'||t==='float'||t==='time')v=+v;if(t==='bool')v=v===true||v==='true';return v};
  const input=inFn('auto',['defval','title','type','minval','maxval','confirm','step','options']);
  input.int=inFn('int',['defval','title','minval','maxval','step']);input.float=inFn('float',['defval','title','minval','maxval','step']);input.bool=inFn('bool',['defval','title']);
  input.string=inFn('string',['defval','title','options']);input.color=inFn('color',['defval','title']);input.source=inFn('source',['defval','title']);input.timeframe=inFn('timeframe',['defval','title','options']);input.session=inFn('string',['defval','title','options']);input.symbol=inFn('string',['defval','title']);input.price=inFn('float',['defval','title']);
  ['int','float','bool','string','color','source','timeframe','session','symbol','price'].forEach(k=>{if(input[k])input[k].t=k});input.integer={t:'int'};input.resolution={t:'timeframe'};input.source.t='source';
  $.input=input;
  input.time=inFn('time',['defval','title']);
  /* --- bildirim --- */
  const setMeta=(k,o)=>{Object.assign(rt.out.meta,{kind:k,title:o.title||'',short:o.shorttitle||o.title||'',overlay:!!o.overlay,raw:o});return NaN};
  $.indicator=(...a)=>setMeta('indicator',sig(['title','shorttitle','overlay','format','precision'],a));
  const stg=(...a)=>{
    const o=sig(['title','shorttitle','overlay','format','precision','scale','pyramiding','calc_on_order_fills','calc_on_every_tick','max_bars_back','backtest_fill_limits_assumption','default_qty_type','default_qty_value','initial_capital','currency','slippage','commission_type','commission_value','process_orders_on_close'],a);
    setMeta('strategy',o);
    const config=opt.strategyConfig || {};
    SG.ic=config.capital ?? (o.initial_capital > 0 ? o.initial_capital : 10000);
    SG.pyr=Math.max(0,o.pyramiding|0);
    SG.qt=String(o.default_qty_type||'fixed').split('.').at(-1);
    SG.qv=o.default_qty_value ?? 1;
    SG.cm=config.commission ?? (o.commission_value||0);
    SG.cmt=config.commission==null ? String(o.commission_type||'percent').split('.').at(-1) : 'percent';
    SG.slip=config.slippage ?? Math.max(0,o.slippage|0);
    SG.funding=config.funding ?? 0;
    SG.onClose=o.process_orders_on_close===true;
    SG.limitTicks=Math.max(0,o.backtest_fill_limits_assumption|0);
    if (o.calc_on_every_tick || o.calc_on_order_fills) SG.warnings.add('Mum içi strateji yeniden hesaplaması');
    if (o.use_bar_magnifier && !config.executionModel) SG.warnings.add('Alt zaman dilimini Backtest → Emir gerçekleşmesi menüsünden seçin');
    if (!SG.started) { SG.started=true; SG.cash=SG.ic; }
    return NaN;
  };
  /* --- plot ailesi --- */
  const pl={};
  const styleMap=new Map();
  const styleLayer=(kind,id,o,colors=[])=>{
    const key=(kind==='shape' ? opt.shapeKeys?.[o.title] : undefined) ?? kind+':'+id;
    let layer=styleMap.get(key);
    if(!layer){
      layer={key,kind,title:o.title||'',editable:o.editable!==false,hidden:o.display==='none',colors:[],weight:o.linewidth||1,
        shape:o.style,location:o.location,values:[]};
      styleMap.set(key,layer);
      rt.out.styles.push(layer);
    }
    for(const color of colors) if(typeof color==='string'&&color&&layer.colors.length<12&&!layer.colors.includes(color))layer.colors.push(color);
    return layer;
  };
  const plot=(id,...a)=>{
    const o=sig(['series','title','color','linewidth','style','trackprice','histbase','offset','join','editable','show_last','display'],a);
    let p=pl[id];
    const layer=styleLayer('plot',id,o,[o.color||'#2962ff']);
    if(!p){
      const title=o.title||'Plot '+(rt.out.plots.length+1);
      layer.title=title;
      p=pl[id]={key:layer.key,k:rt.out.plots.length,title,lw:o.linewidth||1,style:o.style||'line',off:o.offset||0,hb:o.histbase,v:[],c:[],hidden:layer.hidden};
      rt.out.plots.push(p);
    }
    p.v[rt.i]=o.series;
    p.c[rt.i]=o.color;
    return p;
  };
  Object.assign(plot,{style_line:'line',style_stepline:'stepline',style_histogram:'histogram',style_cross:'cross',style_area:'area',style_columns:'columns',style_circles:'circles',style_linebr:'linebr',style_areabr:'area'});$.plot=plot;
  const hline=(id,...a)=>{
    const o=sig(['price','title','color','linestyle','linewidth','editable','display'],a);
    const layer=styleLayer('hline',id,o,[o.color||'#787b86']);
    let h=rt.out.hl.find(item=>item.id===id);
    if(!h){
      h={id,key:layer.key,price:o.price,title:o.title,color:o.color||'#787b86',style:o.linestyle,lw:o.linewidth||1,hidden:layer.hidden};
      rt.out.hl.push(h);
    }
    return h;
  };
  Object.assign(hline,{style_solid:'solid',style_dashed:'dashed',style_dotted:'dotted'});$.hline=hline;
  const colorLayer=(kind,output)=>(id,...a)=>{
    const o=sig(['color','offset','editable','show_last','title','display'],a);
    const layer=styleLayer(kind,id,o,[o.color]);
    if(o.color&&!isn(o.color)&&!layer.hidden){
      const index=rt.i+(o.offset||0);
      output[index]=layer.values[index]=o.color;
    }
    return NaN;
  };
  $.bgcolor=colorLayer('bg',rt.out.bg);
  $.barcolor=colorLayer('bar',rt.out.bc);
  $.fill=(id,...a)=>{
    const o=sig(['hline1','hline2','color','title','editable','show_last','fillgaps'],a);
    const layer=styleLayer('fill',id,o,[o.color]);
    let f=rt.out.fills.find(q=>q.id===id);
    if(!f){f={id,key:layer.key,a:o.hline1,b:o.hline2,c:[]};rt.out.fills.push(f)}
    f.c[rt.i]=o.color;
    return NaN;
  };
  const shp=(id,...a)=>{
    const o=sig(['series','title','style','location','color','offset','text','textcolor','editable','size','show_last','display','force_overlay'],a);
    const layer=styleLayer('shape',id,o,[o.color||'#2962ff']);
    if(!isn(o.series)&&(o.series||o.location==='absolute'))rt.out.shapes.push({
      key:layer.key,i:rt.i+(o.offset||0),barIndex:rt.i,v:o.series,style:o.style||'xcross',loc:o.location||'abovebar',
      color:o.color||'#2962ff',text:o.text||'',tc:o.textcolor,size:o.size||'small',display:o.display,title:o.title,
      forceOverlay:Boolean(o.force_overlay)
    });
    return NaN;
  };
  $.plotshape=shp;
  $.plotchar=(id,...a)=>{
    const o=sig(['series','title','char','location','color','offset','text','textcolor','editable','size','show_last','display'],a);
    return shp(id,{__n:1,...o,style:'char',text:o.char||o.text});
  };
  $.plotarrow=noop;
  $.plotcandle=noop;
  const acMap={};
  $.alertcondition=(id,...a)=>{
    const o=sig(['condition','title','message'],a);
    const key=opt.alertConditionIds?.[o.title] ?? id;
    let ac=acMap[key];
    if (!ac) {
      ac=acMap[key]={id:String(key),title:String(o.title||('Koşul '+(rt.out.alertConds.length+1))),message:String(o.message||''),bars:[]};
      rt.out.alertConds.push(ac);
    }
    if (o.condition&&!isn(o.condition)) ac.bars.push(rt.i);
    return NaN;
  };
  const alFn=(...a)=>{
    const o=sig(['message','freq'],a),freq=String(o.freq||'once_per_bar');
    if(freq!=='once_per_bar_close'||$.barstate.isconfirmed)rt.out.alerts.push({i:rt.i,message:String(o.message||''),freq});
    return NaN;
  };
  alFn.freq_all='all';alFn.freq_once_per_bar='once_per_bar';alFn.freq_once_per_bar_close='once_per_bar_close';
  $.alert=alFn;$.log=KP({info:noop,warning:noop,error:noop});$.table=KP({new:()=>({}),cell:noop,set_bgcolor:noop,delete:noop,clear:noop});$.runtime=KP({error:opt.runtimeError||noop});
  ['extend','xloc','yloc','shape','location','size','display','format','scale','barmerge','position','text','font','order','session','currency','adjustment','backadjustment','settlement_as_close','dayofweek_c'].forEach(k=>$[k]=K());
  $.display=KP({none:'none',all:'all',pane:'pane',data_window:'data_window',status_line:'status_line'});
  /* --- çizim nesneleri --- */
  const cap=(arr,o)=>{arr.push(o);if(compatV6?arr.filter(q=>!q.d).length>500:arr.length>500){const d=arr.find(q=>!q.d);if(d)d.d=true;}return o};
  $.line=KP({new:(...a)=>{const o=sig(['x1','y1','x2','y2','xloc','extend','color','style','width'],a);o.t='line';return cap(rt.out.lines,o)},delete:l=>{if(l)l.d=true},set_x1:(l,x)=>{l.x1=x},set_x2:(l,x)=>{l.x2=x},set_y1:(l,y)=>{l.y1=y},set_y2:(l,y)=>{l.y2=y},set_xy1:(l,x,y)=>{l.x1=x;l.y1=y},set_xy2:(l,x,y)=>{l.x2=x;l.y2=y},set_color:(l,c)=>{l.color=c},set_style:(l,v)=>{l.style=v},set_width:(l,v)=>{l.width=v},set_extend:(l,e)=>{l.extend=e},get_y2:l=>l.y2,get_y1:l=>l.y1,get_x1:l=>l.x1,get_x2:l=>l.x2});
  $.box=KP({new:(...a)=>{const o=sig(['left','top','right','bottom','border_color','border_width','border_style','extend','xloc','bgcolor','text','text_size','text_color'],a);o.t='box';if(rt.out.meta.title==='REV-CZF'&&rt.out.meta.raw?.pc_keep_rbb_history===true){rt.out.boxes.push(o);return o}return cap(rt.out.boxes,o)},delete:b=>{if(b)b.d=true},set_right:(b,x)=>{b.right=x},set_left:(b,x)=>{b.left=x},set_extend:(b,value)=>{b.extend=value},set_top:(b,y)=>{b.top=y},set_bottom:(b,y)=>{b.bottom=y},set_bgcolor:(b,c)=>{b.bgcolor=c},set_border_color:(b,c)=>{b.border_color=c},set_text_color:(b,c)=>{b.text_color=c},set_text:(b,t)=>{b.text=t},get_top:b=>b.top,get_bottom:b=>b.bottom,get_left:b=>b.left,get_right:b=>b.right});
  $.label=KP({new:(...a)=>{const o=sig(['x','y','text','xloc','yloc','color','style','textcolor','size','textalign','tooltip'],a);o.t='label';o.barIndex=rt.i;o.signalText=o.text;return cap(rt.out.labels,o)},delete:l=>{if(l)l.d=true},set_xy:(l,x,y)=>{l.x=x;l.y=y},set_x:(l,x)=>{l.x=x},set_y:(l,y)=>{l.y=y},set_text:(l,t)=>{l.text=t},set_color:(l,c)=>{l.color=c},set_textcolor:(l,c)=>{l.textcolor=c},set_style:(l,v)=>{l.style=v},set_size:(l,v)=>{l.size=v},set_tooltip:(l,v)=>{l.tooltip=v}});
  /* --- array --- */
  const A=()=>[];$.array={new_float:A,new_int:A,new_bool:A,new_string:A,new_color:A,new_box:A,new_line:A,new_label:A,new:A,from:(...a)=>a,push:(a,v)=>{a.push(v)},pop:a=>a.pop(),shift:a=>a.shift(),unshift:(a,v)=>{a.unshift(v)},get:(a,k)=>k<0?a[a.length+k]:a[k],set:(a,k,v)=>{a[k]=v},size:a=>a.length,clear:a=>{a.length=0},remove:(a,k)=>a.splice(k,1)[0],first:a=>a[0],last:a=>a[a.length-1],sum:a=>a.reduce((p,q)=>p+q,0),min:a=>Math.min(...a),max:a=>Math.max(...a),avg:a=>a.reduce((p,q)=>p+q,0)/a.length,includes:(a,v)=>a.includes(v),indexof:(a,v)=>a.indexOf(v)};
  /* --- timeframe / syminfo / barstate --- */
  const sec=tfSec(rt.tf)||60;
  const contextSeconds=()=>rt.c.seconds||sec;
  $.timeframe={
    get period(){return rt.c.frame||rt.tf},
    get multiplier(){return Math.max(1,Math.round(contextSeconds()/(contextSeconds()<60?1:contextSeconds()<86400?60:contextSeconds()<604800?86400:contextSeconds()<2592000?604800:2592000)))},
    get isintraday(){return contextSeconds()<86400},
    get isdaily(){return contextSeconds()>=86400&&contextSeconds()<604800},
    get isweekly(){return contextSeconds()>=604800&&contextSeconds()<2592000},
    get ismonthly(){return contextSeconds()>=2592000},
    get isseconds(){return contextSeconds()<60},
    in_seconds:tf=>tfSec(tf||rt.c.frame||rt.tf),from_seconds:s=>String(s/60),
    change:tf=>{const s=tfSec(tf)||contextSeconds(),i=rt.c.i,B=rt.c.bars;return i===0||bucket(B[i].t,s)!==bucket(B[i-1].t,s)}
  };
  $.ticker_f=symbol=>String(symbol||opt.sym||'').split(':').at(-1);
  $.format=K();
  $.syminfo={tickerid:opt.sym||'SYMBOL',ticker:opt.sym||'SYMBOL',basecurrency:opt.basecurrency||String(opt.sym||'').split(':').pop().replace(/(?:USDT|USDC|BUSD|USD|EUR|TRY)(?:\.P)?$/i,''),prefix:'',mintick:opt.mintick||0.01,pointvalue:1,currency:'USD',type:'crypto',timezone:'Etc/UTC',description:opt.sym||''};
  if(opt.symbolInfo)Object.assign($.syminfo,opt.symbolInfo);
  const lastHistory=n-1-(opt.lastConfirmed===false?1:0);
  const confirmed=()=>rt.i<n-1||opt.lastConfirmed!==false;
  const closingLive=()=>opt.realtimeClose!==undefined&&bars[rt.i]?.t===opt.realtimeClose;
  $.barstate={
    get isfirst(){return rt.i===0},get islast(){return rt.i===n-1},
    get ishistory(){return confirmed()&&!closingLive()},get isrealtime(){return !confirmed()||closingLive()},
    get isnew(){return this.ishistory||(!confirmed()&&opt.firstUpdate===true)},
    get isconfirmed(){return confirmed()},
    get islastconfirmedhistory(){return rt.i===lastHistory-(bars[lastHistory]?.t===opt.realtimeClose&&opt.realtimeClose!==undefined?1:0)}
  };
  $.$strategyStep=()=>confirmed()||rt.out.meta.raw?.calc_on_every_tick===true;
  /* ===== MOTOR GENİŞLETMELERİ (v2): HX, UDT, yöntemler, map/matrix, array, str, ta, zaman, tablo, mum ===== */
  $.HX=(id,v,k)=>{const s=S('hx'+id),i=rt.c.i;s.b[i]=v;k=k|0;if(k<0||k>i)return NaN;const r=s.b[i-k];return r===undefined?NaN:r};
  $.$new=(name,fields,a)=>{const o={__t:name};const l=a[a.length-1],nm=l&&typeof l==='object'&&l.__n;const ps=nm?a.slice(0,-1):a;fields.forEach(([n,d],k)=>{o[n]=nm&&n in l?l[n]:(k<ps.length?ps[k]:d())});return o};
  $.$uf=(site,f,...a)=>{const o=rt.c.tag;rt.c.tag=o+'@'+site;try{return f(...a)}finally{rt.c.tag=o}};
  $.$m=(o,n,...a)=>{
    if(o&&o.__t){if($.$u&&$.$u[n])return $.$u[n](o,...a);if(n==='copy')return Object.assign({},o)}
    if(Array.isArray(o))return $.array[n](o,...a);
    if(o instanceof Map)return $.map[n](o,...a);
    if(o&&o.__mx)return $.matrix[n](o,...a);
    if(o&&o.t==='line')return $.line[n](o,...a);if(o&&o.t==='box')return $.box[n](o,...a);if(o&&o.t==='label')return $.label[n](o,...a);
    if(o&&o.__tbl)return $.table[n](o,...a);
    if(typeof o==='string'&&$.str[n])return $.str[n](o,...a);
    if($.$u&&$.$u[n])return $.$u[n](o,...a);return NaN};
  /* --- str --- */
  Object.assign($.str,{substring:(s,a,b)=>String(s).substring(a,b),pos:(s,t)=>String(s).indexOf(t),startswith:(s,t)=>String(s).startsWith(t),endswith:(s,t)=>String(s).endsWith(t),split:(s,d)=>String(s).split(d),trim:s=>String(s).trim(),repeat:(s,n,sep)=>Array(n).fill(String(s)).join(sep||''),replace:(s,a,b,k)=>{let r=String(s),c=k||0,idx=-1;for(let q=0;q<=c;q++){idx=r.indexOf(a,idx+1);if(idx<0)return r}return r.slice(0,idx)+b+r.slice(idx+String(a).length)},match:(s,re)=>{const m=String(s).match(new RegExp(re));return m?m[0]:''},tostring:$.str.tostring,tonumber:s=>{const v=parseFloat(s);return isNaN(v)?NaN:v},format_time:(t,f,tz)=>{const d=new Date(t);const p=n=>String(n).padStart(2,'0');return (f||'yyyy-MM-dd HH:mm').replace(/yyyy/g,d.getUTCFullYear()).replace(/MM/g,p(d.getUTCMonth()+1)).replace(/dd/g,p(d.getUTCDate())).replace(/HH/g,p(d.getUTCHours())).replace(/mm/g,p(d.getUTCMinutes())).replace(/ss/g,p(d.getUTCSeconds()))},format:(f,...a)=>String(f).replace(/\{(\d+)(?:,\s*(\w+)(?:,\s*([^}]*))?)?\}/g,(_,k,ty,pt)=>{const v=a[k];if(typeof v!=='number')return String(v);if(ty==='number'&&pt){const m=pt.match(/\.(#+|0+)/);return m?v.toFixed(m[1].length):String(Math.round(v))}if(ty==='number'&&!pt)return String(+v.toFixed(3));return String(+v.toFixed(6))}),lower:s=>String(s).toLowerCase(),upper:s=>String(s).toUpperCase(),length:s=>String(s).length,contains:(s,t)=>String(s).includes(t),replace_all:(s,a,b)=>String(s).split(a).join(b)});
  /* --- color --- */
  const hexRGB=c=>{if(typeof c!=='string')return [0,0,0,0];let m=c.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);if(m)return [parseInt(m[1].slice(0,2),16),parseInt(m[1].slice(2,4),16),parseInt(m[1].slice(4,6),16),m[2]?parseInt(m[2],16)/255:1];m=c.match(/rgba?\(([^)]+)\)/);if(m){const p=m[1].split(',').map(Number);return [p[0],p[1],p[2],p[3]==null?1:p[3]]}return [0,0,0,1]};
  Object.assign($.color,{r:c=>hexRGB(c)[0],g:c=>hexRGB(c)[1],b:c=>hexRGB(c)[2],t:c=>Math.round((1-hexRGB(c)[3])*100),from_gradient:(v,lo,hi,c1,c2)=>{if(isn(v))return NaN;const k=hi===lo?0:Math.max(0,Math.min(1,(v-lo)/(hi-lo))),a=hexRGB(c1),b=hexRGB(c2);return 'rgba('+a.slice(0,3).map((x,q)=>Math.round(x+(b[q]-x)*k)).join(',')+','+(a[3]+(b[3]-a[3])*k).toFixed(3)+')'}});
  /* --- math --- */
  Object.assign($.math,{sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,atan2:Math.atan2,hypot:Math.hypot,log2:Math.log2,random:(a,b)=>a===undefined?Math.random():a+Math.random()*((b===undefined?1:b)-a)});
  /* --- array --- */
  const num=a=>a.filter(x=>typeof x==='number'&&!isNaN(x)),sm=a=>num(a).reduce((p,q)=>p+q,0);
  const mk=(n,v)=>Array.from({length:n|0},()=>v===undefined?NaN:v);const mks=(n,v)=>Array.from({length:n|0},()=>v===undefined?NaN:v);
  const A2=(n,v)=>mk(n,v);
  const srt=(a,o)=>{const d=o==='order.descending'||o==='descending'||o===-1;return a.slice().sort((x,y)=>typeof x==='string'?(d?String(y).localeCompare(x):String(x).localeCompare(y)):(d?y-x:x-y))};
  $.array={new_float:A2,new_int:A2,new_bool:(n,v)=>mk(n,!!v),new_string:(n,v)=>mk(n,v===undefined?'':v),new_color:A2,new_box:(n)=>mk(n,null),new_line:(n)=>mk(n,null),new_label:(n)=>mk(n,null),new_table:(n)=>mk(n,null),new_linefill:(n)=>mk(n,null),new:(n,v)=>mk(n,v),from:(...a)=>a,
    push:(a,v)=>{a.push(v)},pop:a=>a.pop(),shift:a=>a.shift(),unshift:(a,v)=>{a.unshift(v)},get:(a,k)=>k<0?a[a.length+k]:a[k],set:(a,k,v)=>{a[k<0?a.length+k:k]=v},size:a=>a.length,clear:a=>{a.length=0},remove:(a,k)=>a.splice(k<0?a.length+k:k,1)[0],first:a=>a[0],last:a=>a[a.length-1],
    sum:a=>sm(a),min:(a,nth)=>{const s=num(a).sort((x,y)=>x-y);return s.length?s[nth||0]:NaN},max:(a,nth)=>{const s=num(a).sort((x,y)=>y-x);return s.length?s[nth||0]:NaN},avg:a=>{const n=num(a);return n.length?sm(n)/n.length:NaN},
    median:a=>{const s=num(a).sort((x,y)=>x-y),n=s.length;return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):NaN},
    mode:a=>{const c={};let b=NaN,bc=0;num(a).forEach(x=>{c[x]=(c[x]||0)+1;if(c[x]>bc||(c[x]===bc&&x<b)){bc=c[x];b=x}});return b},
    variance:(a,bias)=>{const n=num(a),m=sm(n)/n.length,d=bias===false?n.length-1:n.length;return n.reduce((p,x)=>p+(x-m)**2,0)/d},
    stdev:(a,bias)=>Math.sqrt($.array.variance(a,bias)),range:a=>{const n=num(a);return n.length?Math.max(...n)-Math.min(...n):NaN},abs:a=>a.map(Math.abs),
    includes:(a,v)=>a.includes(v),indexof:(a,v)=>a.indexOf(v),lastindexof:(a,v)=>a.lastIndexOf(v),
    sort:(a,o)=>{const r=srt(a,o);a.splice(0,a.length,...r)},sort_indices:(a,o)=>{const d=o==='order.descending'||o==='descending';return a.map((v,i)=>[v,i]).sort((x,y)=>d?y[0]-x[0]:x[0]-y[0]).map(p=>p[1])},
    reverse:a=>{a.reverse()},slice:(a,f,t)=>a.slice(f,t),copy:a=>a.slice(),concat:(a,b)=>{a.push(...b);return a},fill:(a,v,f,t)=>{a.fill(v,f,t)},insert:(a,k,v)=>{a.splice(k,0,v)},
    join:(a,sep)=>a.join(sep===undefined?',':sep),covariance:(a,b)=>{const n=a.length,ma=sm(a)/n,mb=sm(b)/n;return a.reduce((p,x,i)=>p+(x-ma)*(b[i]-mb),0)/n},
    percentile_nearest_rank:(a,p)=>{const s=num(a).sort((x,y)=>x-y);if(!s.length)return NaN;return s[Math.max(0,Math.ceil(p/100*s.length)-1)]},
    percentile_linear_interpolation:(a,p)=>{const s=num(a).sort((x,y)=>x-y);if(!s.length)return NaN;const r=(p/100)*(s.length-1),lo=Math.floor(r),hi=Math.ceil(r);return s[lo]+(s[hi]-s[lo])*(r-lo)},
    percentrank:(a,k)=>{const v=a[k],n=num(a);return n.length>1?100*n.filter(x=>x<v).length/(n.length-1):NaN},
    binary_search:(a,v)=>{let lo=0,hi=a.length-1;while(lo<=hi){const m=(lo+hi)>>1;if(a[m]===v)return m;a[m]<v?lo=m+1:hi=m-1}return -1},
    binary_search_leftmost:(a,v)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;a[m]<v?lo=m+1:hi=m}return lo},
    binary_search_rightmost:(a,v)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;a[m]<=v?lo=m+1:hi=m}return lo-1},
    every:(a,f)=>a.every(x=>f?f(x):!!x),some:(a,f)=>a.some(x=>f?f(x):!!x),standardize:a=>{const m=sm(a)/a.length,s=$.array.stdev(a);return a.map(x=>(x-m)/s)},normalize:a=>{const n=num(a),lo=Math.min(...n),hi=Math.max(...n);return a.map(x=>(x-lo)/(hi-lo))}};
  /* --- map --- */
  $.map={new:()=>new Map(),put:(m,k,v)=>{const o=m.has(k)?m.get(k):NaN;m.set(k,v);return o},get:(m,k)=>m.has(k)?m.get(k):NaN,contains:(m,k)=>m.has(k),remove:(m,k)=>{const o=m.has(k)?m.get(k):NaN;m.delete(k);return o},size:m=>m.size,clear:m=>{m.clear()},keys:m=>[...m.keys()],values:m=>[...m.values()],copy:m=>new Map(m),put_all:(m,o)=>{o.forEach((v,k)=>m.set(k,v))}};
  /* --- matrix --- */
  const MX=(r,c,v)=>({__mx:1,r:r|0,c:c|0,d:Array.from({length:r|0},()=>Array.from({length:c|0},()=>v===undefined?NaN:v))});
  $.matrix={new:MX,rows:m=>m.r,columns:m=>m.c,get:(m,i,j)=>m.d[i]&&m.d[i][j]!==undefined?m.d[i][j]:NaN,set:(m,i,j,v)=>{m.d[i][j]=v},fill:(m,v)=>{m.d.forEach(r=>r.fill(v))},copy:m=>({__mx:1,r:m.r,c:m.c,d:m.d.map(r=>r.slice())}),
    row:(m,i)=>m.d[i].slice(),col:(m,j)=>m.d.map(r=>r[j]),add_row:(m,i,a)=>{const row=a||Array(m.c).fill(NaN);m.d.splice(i===undefined?m.r:i,0,row.slice());m.r++;if(!m.c)m.c=row.length},add_col:(m,j,a)=>{const col=a||Array(m.r).fill(NaN);if(!m.r){col.forEach(v=>m.d.push([v]));m.r=col.length}else m.d.forEach((r,i)=>r.splice(j===undefined?m.c:j,0,col[i]));m.c++},
    remove_row:(m,i)=>{m.d.splice(i,1);m.r--},remove_col:(m,j)=>{m.d.forEach(r=>r.splice(j,1));m.c--},transpose:m=>{const t=MX(m.c,m.r);for(let i=0;i<m.r;i++)for(let j=0;j<m.c;j++)t.d[j][i]=m.d[i][j];return t},
    sum:(m,b)=>b&&b.__mx?{__mx:1,r:m.r,c:m.c,d:m.d.map((r,i)=>r.map((v,j)=>v+b.d[i][j]))}:m.d.flat().reduce((p,q)=>p+q,0),diff:(m,b)=>({__mx:1,r:m.r,c:m.c,d:m.d.map((r,i)=>r.map((v,j)=>v-b.d[i][j]))}),
    mult:(m,b)=>{if(!b.__mx){return {__mx:1,r:m.r,c:m.c,d:m.d.map(r=>r.map(v=>v*b))}}const t=MX(m.r,b.c,0);for(let i=0;i<m.r;i++)for(let j=0;j<b.c;j++)for(let k=0;k<m.c;k++)t.d[i][j]+=m.d[i][k]*b.d[k][j];return t},
    avg:m=>m.d.flat().reduce((p,q)=>p+q,0)/(m.r*m.c||1),min:m=>Math.min(...m.d.flat()),max:m=>Math.max(...m.d.flat()),elements_count:m=>m.r*m.c,is_square:m=>m.r===m.c,
    det:m=>{if(m.r!==m.c)return NaN;const a=m.d.map(r=>r.slice());let d=1;for(let i=0;i<a.length;i++){let p=i;for(let r=i+1;r<a.length;r++)if(Math.abs(a[r][i])>Math.abs(a[p][i]))p=r;if(!a[p][i])return 0;if(p!==i){[a[p],a[i]]=[a[i],a[p]];d=-d}d*=a[i][i];for(let r=i+1;r<a.length;r++){const f=a[r][i]/a[i][i];for(let c=i;c<a.length;c++)a[r][c]-=f*a[i][c]}}return d},
    identity:m=>{const t=MX(m.r,m.c,0);for(let i=0;i<Math.min(m.r,m.c);i++)t.d[i][i]=1;return t}};
  /* --- ticker --- */
  $.ticker={new:(p,s)=>(p?p+':':'')+s,standard:s=>s,heikinashi:s=>s,renko:s=>s,kagi:s=>s,linebreak:s=>s,pointfigure:s=>s,modify:s=>s,inherit:(a,s)=>s};
  /* --- zaman --- */
  const pineTimeFormats = new Map();
  const tzParts=(t,tz)=>{if(!tz||/^(UTC|GMT|Etc\/UTC)$/i.test(tz)){const d=new Date(t);return {y:d.getUTCFullYear(),mo:d.getUTCMonth()+1,d:d.getUTCDate(),h:d.getUTCHours(),mi:d.getUTCMinutes(),s:d.getUTCSeconds(),dw:d.getUTCDay()+1}}
    let m=String(tz).match(/^(?:UTC|GMT)([+-]\d+)(?::?(\d+))?$/i);if(m){const off=(+m[1])*60+(m[2]?Math.sign(+m[1])*+m[2]:0),d=new Date(t+off*60000);return {y:d.getUTCFullYear(),mo:d.getUTCMonth()+1,d:d.getUTCDate(),h:d.getUTCHours(),mi:d.getUTCMinutes(),s:d.getUTCSeconds(),dw:d.getUTCDay()+1}}
    try{let formatter=pineTimeFormats.get(tz);
    if(!formatter){
      if(pineTimeFormats.size>=64)pineTimeFormats.delete(pineTimeFormats.keys().next().value);
      formatter=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',weekday:'short'});
      pineTimeFormats.set(tz,formatter);
    }
    const f=formatter.formatToParts(new Date(t)),o={};f.forEach(p=>o[p.type]=p.value);return {y:+o.year,mo:+o.month,d:+o.day,h:+o.hour%24,mi:+o.minute,s:+o.second,dw:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(o.weekday)+1}}catch(e){return tzParts(t)}};
  const tzf=(k)=>(t,tz)=>{if(t===undefined)t=cb().t;return tzParts(t,tz)[k]};
  $.hour_f=tzf('h');$.minute_f=tzf('mi');$.month_f=tzf('mo');$.year_f=tzf('y');$.dayofmonth_f=tzf('d');$.dayofweek_f=tzf('dw');$.second_f=tzf('s');
  const tzOffMin=(y,mo,d,h,mi,tz)=>{const guess=Date.UTC(y,mo-1,d,h,mi);const p=tzParts(guess,tz);const asUtc=Date.UTC(p.y,p.mo-1,p.d,p.h,p.mi);return (asUtc-guess)};
  $.timestamp=(...a)=>{let tz=null;if(typeof a[0]==='string'&&a.length>1&&isNaN(Date.parse(a[0])&&0)){tz=a.shift()}if(a.length===1&&typeof a[0]==='string'){const v=Date.parse(a[0]);return isNaN(v)?NaN:v}if(a.length===1&&typeof a[0]==='number')return a[0];const [y,mo,d,h,mi,s]=a;const u=Date.UTC(y,(mo||1)-1,d||1,h||0,mi||0,s||0);return tz?u-tzOffMin(y,mo||1,d||1,h||0,mi||0,tz):u};
  def('dayofweek',()=>tzParts(cb().t).dw);
  const dwc={sunday:1,monday:2,tuesday:3,wednesday:4,thursday:5,friday:6,saturday:7};
  const sessionWindows=new Map();
  function inSession(time,spec,tz){
    if(!sessionWindows.has(spec)){
      const [hours,days='1234567']=String(spec).split(':');
      const windows=hours==='24x7'?[[0,0]]:hours.split(',').flatMap(range=>{
        const m=range.match(/^(\d{2})(\d{2})-(\d{2})(\d{2})$/);
        return m?[[+m[1]*60 + +m[2],+m[3]*60 + +m[4]]]:[];
      });
      sessionWindows.set(spec,{windows,days});
    }
    const {windows,days}=sessionWindows.get(spec),{h,mi,dw}=tzParts(time,tz),minute=h*60+mi;
    return windows.some(([start,end])=>{
      const overnight=start>=end;
      if(overnight?minute<start&&minute>=end:minute<start||minute>=end)return false;
      return days.includes(String(overnight&&minute>=start&&start!==0?dw%7+1:dw));
    });
  }
  $.time_f=(tf,session,tz)=>{
    const bar=cb(),seconds=tfSec(tf)||contextSeconds();
    if(session)return inSession(bar.t,session,tz)?bar.t:NaN;
    return seconds===contextSeconds()?bar.t:timeframeStart(bar.t,seconds);
  };
  $.time_close_f=(tf,session,tz)=>{
    const bar=cb(),seconds=tfSec(tf)||contextSeconds();
    if(session&&!inSession(bar.t,session,tz))return NaN;
    return seconds===contextSeconds()?candleEnd(bar,seconds):timeframeEnd(bar.t,seconds);
  };
  def('time_close',()=>candleEnd(cb(),contextSeconds()));def('time_tradingday',()=>Math.floor(cb().t/864e5)*864e5);def('last_bar_time',()=>rt.c.bars[rt.c.bars.length-1].t);def('timenow',()=>opt.nowMs??Date.now());
  def('second',()=>new Date(cb().t).getUTCSeconds());
  /* --- ta eklentileri --- */
  const sumA=a=>a.reduce((p,q)=>p+q,0);
  T.tr=(id,h)=>pre(rt.c.bars).tr[rt.c.i];
  T.median=(id,x,n)=>{const s=S(id);s.b.push(x);const w=win(s,n);if(!w||w.some(isn))return NaN;const q=w.slice().sort((a,b)=>a-b);return n%2?q[(n-1)/2]:(q[n/2-1]+q[n/2])/2};
  T.mode=(id,x,n)=>{const s=S(id);s.b.push(x);const w=win(s,n);if(!w)return NaN;const c={};let b=NaN,bc=0;w.forEach(v=>{c[v]=(c[v]||0)+1;if(c[v]>bc||(c[v]===bc&&v<b)){bc=c[v];b=v}});return b};
  T.range=(id,x,n)=>T.highest(id+'h',x,n)-T.lowest(id+'l',x,n);
  T.dev=(id,x,n)=>{const s=S(id);s.b.push(x);const w=win(s,n);if(!w||w.some(isn))return NaN;const m=sumA(w)/n;return w.reduce((p,v)=>p+Math.abs(v-m),0)/n};
  T.alma=(id,x,n,off,sg)=>{off=off===undefined?0.85:off;sg=sg===undefined?6:sg;const s=S(id);s.b.push(x);const w=win(s,n);if(!w||w.some(isn))return NaN;const m=off*(n-1),sd=n/sg;let nm=0,sm2=0;for(let i=0;i<n;i++){const wt=Math.exp(-((i-m)**2)/(2*sd*sd));sm2+=w[i]*wt;nm+=wt}return sm2/nm};
  T.cog=(id,x,n)=>{const s=S(id);s.b.push(x);const w=win(s,n);if(!w||w.some(isn))return NaN;let nu=0,de=0;for(let i=0;i<n;i++){nu+=w[n-1-i]*(i+1);de+=w[n-1-i]}return de?-nu/de:NaN};
  T.bbw=(id,x,n,m)=>{const mid=T.sma(id+'a',x,n),sd=T.stdev(id+'b',x,n);return mid?2*m*sd/mid:NaN};
  T.kc=(id,x,n,m,useTR)=>{const mid=T.ema(id+'a',x,n),r=useTR===false?cb().h-cb().l:pre(rt.c.bars).tr[rt.c.i],a=T.ema(id+'b',r,n);return [mid,mid+m*a,mid-m*a]};
  T.kcw=(id,x,n,m,useTR)=>{const k=T.kc(id,x,n,m,useTR);return k[0]?(k[1]-k[2])/k[0]:NaN};
  T.max=(id,x)=>{const s=S(id);if(!isn(x)&&(s.p===undefined||x>s.p))s.p=x;return s.p===undefined?NaN:s.p};
  T.min=(id,x)=>{const s=S(id);if(!isn(x)&&(s.p===undefined||x<s.p))s.p=x;return s.p===undefined?NaN:s.p};
  T.rci=(id,x,n)=>{const s=S(id);s.b.push(x);const w=win(s,n);if(!w||w.some(isn))return NaN;const rk=w.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]);let d=0;rk.forEach((p,r)=>{d+=(r+1-(n-p[1]))**2});return (1-6*d/(n*(n*n-1)))*100};
  T.cross=T.cross||((id,a,b)=>T.crossover(id+'u',a,b)||T.crossunder(id+'d',a,b));
  T.pivot_point_levels=()=>NaN;
  /* --- request.* (harici sembol / MTF / alt zaman dilimi) --- */
  rt.out.need=[];const needSet=new Set();
  const replaying=Number.isFinite(opt.replayUntil);
  const availableAt=(bar,seconds)=>Math.max(candleEnd(bar,seconds),replaying?(bar.sampleTime||0):0);
  const extBars=(sym,tf)=>{if(!opt.ext)return null;const key=sym+'|'+tf;const b=opt.ext(sym,tf);if(!b&&!needSet.has(key)){needSet.add(key);rt.out.need.push({sym,tf})}return b};
  const idxAt=(h,t)=>{let lo=0,hi=h.length-1,r=-1;while(lo<=hi){const m=(lo+hi)>>1;if(h[m].t<=t){r=m;lo=m+1}else hi=m-1}return r};
  const evalCtx=(fn,bs,k,tag,seconds,symbol,frame)=>{
    const sv=rt.c;rt.c={bars:bs,i:k,tag:sv.tag+tag,seconds,symbol,frame};
    try{return fn()}finally{rt.c=sv}
  };
  const requested=new Map();
  const normalizeTf=opt.normalizeTf||((value)=>String(value).replace(/^([DWM])$/,'1$1'));
  function requestedBars(symbol,tf,seconds,chart){
    const key=symbol+'|'+tf+'|'+chart.tag;
    if(!requested.has(key)){
      let external=extBars(symbol,tf);
      if(replaying&&external?.length){
        const closed=bar=>bar.confirmed!==false&&availableAt(bar,seconds)<=opt.replayUntil;
        if(!external.every(closed))external=external.filter(closed);
      }
      const sameSymbol=symbol===(chart.symbol||String(opt.sym||''));
      const fallback=!opt.strictMtf&&sameSymbol&&seconds>(chart.seconds||sec)
        ?()=>resample(chart.bars.slice(),seconds).h : ()=>null;
      requested.set(key,external?.length ? external : fallback());
    }
    return requested.get(key);
  }
  function security(id,sym,tf,fn,...r){
    if(typeof fn!=='function')return fn;
    const o=sig(['gaps','lookahead'],r), chart=rt.c, chartSec=chart.seconds||sec;
    const keyTf=String(tf||chart.frame||rt.tf),targetSec=tfSec(keyTf);
    const keySym=String(sym||opt.sym||''), chartSym=chart.symbol||String(opt.sym||'');
    if(!targetSec)return NaN;
    if(keySym===chartSym && (chart.seconds ? targetSec===chartSec
      : opt.strictMtf ? normalizeTf(keyTf)===normalizeTf(rt.tf) : targetSec===chartSec))return fn();
    const input=requestedBars(keySym,keyTf,targetSec,chart);
    if(!input)return NaN;
    const candle=cb(), time=candle.t, chartEnd=candleEnd(candle,chartSec);
    const realtime=chart.bars===bars&&rt.i===n-1&&opt.lastConfirmed===false;
    const gaps=o.gaps==='gaps_on', developing=realtime&&!gaps;
    const lower=targetSec<chartSec;
    // Replay only releases higher-timeframe data when that source candle closes.
    const lookahead=(!replaying||lower)&&(o.lookahead===true||o.lookahead==='lookahead_on');
    const evaluationTime=realtime?Math.max(time,Math.min(chartEnd-1,opt.nowMs??Date.now())):chartEnd-1;
    let target;
    if(lower && lookahead && !developing){
      const first=idxAt(input,time-1)+1;
      target=first<input.length&&input[first].t<chartEnd&&input[first].confirmed!==false&&
        availableAt(input[first],targetSec)<=(realtime?evaluationTime:chartEnd)?first:-1;
    }else{
      target=idxAt(input,lookahead&&!realtime?time:evaluationTime);
      if(!developing&&(!lookahead||realtime)){
        const end=realtime?evaluationTime:chartEnd;
        while(target>=0&&(input[target].confirmed===false||availableAt(input[target],targetSec)>end))target--;
      }
    }
    if(target<0 || (lower&&input[target].t<time))return NaN;
    if(opt.continuousMtf&&evaluationTime>=candleEnd(input.at(-1),targetSec)&&
        (lower||evaluationTime>=candleEnd(input.at(-1),targetSec)+targetSec*1000))return NaN;
    const key=keySym+'|'+keyTf, st=S('request:'+id+'|'+key);
    const evaluate=j=>evalCtx(fn,input,j,'#'+key+'@'+id,targetSec,keySym,keyTf);
    let result;
    if(opt.securityMemo){
      const memo=opt.securityMemo(input,id);
      if(!memo.length)for(let j=0;j<input.length;j++)memo.push(evaluate(j));
      result=memo[target];
    }else{
      if(st.k===undefined)st.k=-1;
      for(let j=st.k+1;j<=target;j++){st.k=j;st.v=evaluate(j)}
      result=st.v;
    }
    if(gaps&&!lower){
      const previous=chart.bars[chart.i-1];
      const historicLookahead=lookahead&&!realtime;
      const previousBoundary=historicLookahead?(previous?.t??time-1):(previous?candleEnd(previous,chartSec):time);
      const boundary=historicLookahead?input[target].t:availableAt(input[target],targetSec);
      if(boundary<=previousBoundary)return NaN;
    }
    return result;
  }
  $.request={
    security,
    security_lower_tf:(id,sym,tf,fn)=>{
      if(typeof fn!=='function')return [];
      const chart=rt.c, chartSec=chart.seconds||sec, targetSec=tfSec(tf);
      if(!targetSec||targetSec>=chartSec)return [];
      const symbol=String(sym||opt.sym||'');
      const data=requestedBars(symbol,String(tf),targetSec,chart);
      if(!data)return [];
      const candle=cb(), end=candleEnd(candle,chartSec), result=[];
      const last=chart.bars===bars&&rt.i===n-1&&opt.lastConfirmed===false ? Math.min(end,opt.nowMs??Date.now()) : end;
      for(let q=idxAt(data,candle.t-1)+1;q<data.length&&data[q].t<last;q++){
        if(data[q].confirmed!==false&&availableAt(data[q],targetSec)<=last) result.push(
          evalCtx(fn,data,q,'#L'+symbol+'|'+tf+'@'+id,targetSec,symbol,String(tf)));
      }
      return result;
    },
    dividends:KP({}),splits:KP({}),earnings:KP({}),economic:()=>NaN,financial:()=>NaN,quandl:()=>NaN,seed:()=>NaN,currency_rate:()=>1};
  /* --- chart.point / linefill / table / plotcandle / plotarrow --- */
  $.chart={point:{new:(t,i,p)=>({time:t,index:i,price:p}),from_index:(i,p)=>({index:i,price:p}),from_time:(t,p)=>({time:t,price:p}),now:(p)=>({index:rt.i,price:p===undefined?cb().c:p})},bg_color:'#0d1117',fg_color:'#e6edf3',is_standard:true};
  rt.out.candles=[];rt.out.arrows=[];rt.out.tables=[];rt.out.linefills=[];
  $.plotcandle=(id,...a)=>{
    const o=sig(['open','high','low','close','title','color','wickcolor','bordercolor','editable','show_last','display'],a);
    const layer=styleLayer('candle',id,o,[o.color||'#26a69a',o.wickcolor,o.bordercolor]);
    if(!layer.hidden&&![o.open,o.high,o.low,o.close].some(isn))rt.out.candles.push({
      key:layer.key,i:rt.i,o:o.open,h:o.high,l:o.low,c:o.close,col:o.color,wick:o.wickcolor,bord:o.bordercolor
    });
    return NaN;
  };
  $.plotarrow=(id,...a)=>{
    const o=sig(['series','title','colorup','colordown','offset','minheight','maxheight','editable','show_last','display'],a);
    const up=o.colorup||'#089981',dn=o.colordown||'#f23645';
    const layer=styleLayer('arrow',id,o,[up,dn]);
    if(!layer.hidden&&!isn(o.series)&&o.series)rt.out.arrows.push({
      key:layer.key,i:rt.i+(o.offset||0),v:o.series,up,dn,minh:o.minheight||5,maxh:o.maxheight||100
    });
    return NaN;
  };
  $.linefill=KP({new:(a,b,c)=>{const o={t:'linefill',a,b,color:c};rt.out.linefills.push(o);return o},delete:f=>{if(f)f.d=true},set_color:(f,c)=>{f.color=c}});
  const tblNew=(...a)=>{const o=sig(['position','columns','rows','bgcolor','frame_color','frame_width','border_color','border_width'],a);const t=Object.assign({__tbl:1,cells:{}},o);rt.out.tables.push(t);return t};
  const tset=k=>(t,...a)=>{if(t)t[k]=a[0]};
  $.table=KP({new:tblNew,cell:(t,c,r,txt,w,h,tc,ta,tva,ts,bg,tooltip,font)=>{if(!t)return;const o=sig(['column','row','text','width','height','text_color','text_halign','text_valign','text_size','bgcolor','tooltip','text_font_family'],[c,r,txt,w,h,tc,ta,tva,ts,bg,tooltip,font]);t.cells[o.column+','+o.row]={c:o.column,r:o.row,text:o.text===undefined?'':String(o.text),tc:o.text_color,bg:o.bgcolor,size:o.text_size,al:o.text_halign}},delete:t=>{if(t)t.d=true},clear:t=>{if(t)t.cells={}},set_bgcolor:tset('bgcolor'),set_position:tset('position'),set_border_color:tset('border_color'),set_frame_color:tset('frame_color'),merge_cells:(t,c1,r1,c2,r2)=>{if(!t)return NaN;const m=t.merges=t.merges||[];if(!m.some(x=>x.c1===c1&&x.r1===r1&&x.c2===c2&&x.r2===r2))m.push({c1,r1,c2,r2});return NaN},
    cell_set_text:(t,c,r,x)=>{const k=c+','+r;t.cells[k]=Object.assign(t.cells[k]||{c,r},{text:String(x)})},cell_set_bgcolor:(t,c,r,x)=>{const k=c+','+r;t.cells[k]=Object.assign(t.cells[k]||{c,r,text:''},{bg:x})},cell_set_text_color:(t,c,r,x)=>{const k=c+','+r;t.cells[k]=Object.assign(t.cells[k]||{c,r,text:''},{tc:x})},cell_set_text_size:(t,c,r,x)=>{const k=c+','+r;t.cells[k]=Object.assign(t.cells[k]||{c,r,text:''},{size:x})},cell_set_width:()=>NaN,cell_set_height:()=>NaN,cell_set_text_halign:(t,c,r,x)=>{const k=c+','+r;t.cells[k]=Object.assign(t.cells[k]||{c,r,text:''},{al:x})},cell_set_tooltip:()=>NaN});
  $.position=KP({});
  $.session=KP({ismarket:true,ispremarket:false,ispostmarket:false,isfirstbar_regular:false});
  const sessionDay=bar=>Math.floor(bar.t/864e5);
  Object.defineProperties($.session,{
    isfirstbar:{get(){const {i,bars:B}=rt.c;return !!B[i]&&(i===0||sessionDay(B[i])!==sessionDay(B[i-1]))}},
    islastbar:{get(){const {i,bars:B}=rt.c;return !!B[i]&&(!B[i+1]||sessionDay(B[i])!==sessionDay(B[i+1]))}}
  });
  /* The strategy report and chart use the same candle-based broker. */
  const SG={ic:10000,cash:10000,pyr:0,qt:'fixed',qv:1,cm:0,cmt:'percent',slip:0,funding:0,onClose:false,limitTicks:0,
    pos:0,avg:0,pend:[],lots:[],trades:[],eq:[],exits:new Map(),entryBar:0,entries:0,entryFees:0,started:false,
    fillBar:null,phase:'',coverage:{intrabar:0,ohlc:0},warnings:new Set()};
  const inStrategyRange=b=>(!opt.strategyRange || (b.t>=opt.strategyRange.from && b.t<opt.strategyRange.until));
  const tick=()=>$.syminfo.mintick;
  const fee=(qty,price)=>SG.cmt==='percent' ? qty*price*SG.cm/100
    : SG.cmt==='cash_per_contract' ? qty*SG.cm : SG.cm;
  const slipped=(price,dir)=>Math.max(tick(),price+dir*SG.slip*tick());
  const estimatedFunding=()=>Math.abs(SG.pos)*SG.avg*SG.funding/100;
  const openNet=price=>SG.pos ? (price-SG.avg)*SG.pos-SG.entryFees-fee(Math.abs(SG.pos),price)-estimatedFunding() : 0;
  const fillQty=(o,px)=>{
    if (Number.isFinite(o.qty)) return o.qty;
    if (SG.qt==='percent_of_equity') return (SG.cash+openNet(px))*SG.qv/100/px;
    if (SG.qt==='cash') return SG.qv/px;
    return SG.qv;
  };
  function syncPosition() {
    SG.lots=SG.lots.filter(lot=>lot.qty>1e-12);
    let qty=0,cost=0,fees=0;
    for (const lot of SG.lots) {
      qty+=lot.qty;
      cost+=lot.qty*lot.price;
      fees+=lot.fee;
    }
    SG.pos=qty*(SG.lots[0]?.dir||0);
    SG.avg=qty ? cost/qty : 0;
    SG.entries=SG.lots.length;
    SG.entryBar=SG.lots[0]?.index ?? 0;
    SG.entryFees=fees;
  }
  const positionName=()=>SG.pos>0?'long':SG.pos<0?'short':'flat';
  function noteOrder(i,dir,px,qty,order) {
    if (order.disable_alert) return;
    rt.out.orderAlerts.push({i,action:dir>0?'buy':'sell',id:order.id||'EXIT',qty,price:px,
      time:SG.fillBar.t,phase:SG.phase,pos:positionName(),comment:order.comment||'',alert_message:order.alert_message||''});
  }
  const lotsFor=id=>SG.lots.filter(lot=>!id||lot.id===id);
  const sizeOf=lots=>lots.reduce((total,lot)=>total+lot.qty,0);
  function closeSize(order,available) {
    const requested=Number.isFinite(order.qty)?order.qty
      : Number.isFinite(order.qty_percent)?available*order.qty_percent/100:available;
    return Math.max(0,Math.min(available,requested));
  }
  function allocate(lots,quantity,reserved=new Map()) {
    const parts=[];
    for (const lot of lots) {
      const qty=Math.min(quantity,lot.qty-(reserved.get(lot)||0));
      if (qty<=0) continue;
      parts.push({lot,qty});
      reserved.set(lot,(reserved.get(lot)||0)+qty);
      quantity-=qty;
      if (quantity<=1e-12) break;
    }
    return parts;
  }
  function closeLots(parts,price,index,order,reason,cost) {
    const total=sizeOf(parts);
    if (!total) return;
    const dir=parts[0].lot.dir;
    for (const {lot,qty} of parts) {
      const entryFee=lot.fee*(qty/lot.qty);
      const fees=entryFee+cost*qty/total, funding=qty*lot.price*SG.funding/100;
      const pnl=(price-lot.price)*qty*dir-fees-funding;
      SG.cash+=pnl;
      SG.trades.push({e:lot.index,x:index,ep:lot.price,xp:price,q:qty*dir,pnl,fees,funding,id:lot.id,reason,
        entryTime:lot.time,exitTime:SG.fillBar.t,entryPhase:lot.phase,exitPhase:SG.phase,comment:order.comment||''});
      lot.qty-=qty;
      lot.fee-=entryFee;
    }
    rt.out.sigs.push({i:index,k:'exit',p:price,dir});
    syncPosition();
  }
  function addLot(order,qty,price,index,cost) {
    if (!(qty>0)) return;
    SG.lots.push({id:order.id,dir:order.dir,qty,price,index,fee:cost,time:SG.fillBar.t,phase:SG.phase});
    syncPosition();
    rt.out.sigs.push({i:index,k:'entry',p:price,dir:order.dir});
  }
  function pruneExits() {
    for (const [id,exit] of SG.exits) {
      if (exit.armed && !lotsFor(exit.from).length) SG.exits.delete(id);
    }
  }
  function fillEntry(order,price,index) {
    const opposite=SG.pos*order.dir<0;
    if (order.t==='entry' && !opposite && SG.entries>SG.pyr) return;
    const qty=fillQty(order,price);
    if (!(qty>0) || !Number.isFinite(qty)) return;
    const closing=opposite ? (order.t==='order' ? Math.min(qty,Math.abs(SG.pos)) : Math.abs(SG.pos)) : 0;
    const opening=order.t==='order'?qty-closing:qty;
    const total=closing+opening, cost=fee(total,price);
    if (closing) {
      const reason=opening?'reverse':'order';
      closeLots(allocate(SG.lots,closing),price,index,order,reason,cost*closing/total);
      pruneExits();
    }
    addLot(order,opening,price,index,cost*opening/total);
    noteOrder(index,order.dir,price,total,order);
  }
  function fillClose(parts,price,index,order,reason) {
    const qty=sizeOf(parts);
    if (!qty) return;
    const dir=-parts[0].lot.dir;
    closeLots(parts,price,index,order,reason,fee(qty,price));
    noteOrder(index,dir,price,qty,order);
    pruneExits();
  }
  function touch(from,to,level,up) {
    if (!Number.isFinite(level)) return null;
    const epsilon=tick()*1e-8;
    if (up ? from>=level-epsilon : from<=level+epsilon) return from;
    return (up ? to>=level-epsilon : to<=level+epsilon) ? level : null;
  }
  const limitTouch=(from,to,level,dir)=>touch(from,to,level-dir*SG.limitTicks*tick(),dir<0);
  const limitFill=(at,level,dir)=>SG.limitTicks ? level : dir>0 ? Math.min(at,level) : Math.max(at,level);

  function nextFill(from,to,marketTick) {
    let nearest=null, distance=Infinity;
    function offer(at,event) {
      if (at===null) return;
      const nextDistance=Math.abs(at-from);
      if (nextDistance<distance) {
        nearest={at,...event};
        distance=nextDistance;
      }
    }
    // Price orders active from a previous calculation get first claim at the opening tick.
    const reserved=new Map(), dir=-Math.sign(SG.pos);
    for (const exit of SG.exits.values()) {
      const lots=lotsFor(exit.from), available=sizeOf(lots);
      if (!available) continue;
      const avg=lots.reduce((sum,lot)=>sum+lot.qty*lot.price,0)/available;
      exit.armed=true;
      if (exit.quantity===undefined && (Number.isFinite(exit.qty)||Number.isFinite(exit.qty_percent))) {
        exit.quantity=closeSize(exit,available);
      }
      const stop=Number.isFinite(exit.stop)?exit.stop:avg+dir*exit.loss*tick();
      const limit=Number.isFinite(exit.limit)?exit.limit:avg-dir*exit.profit*tick();
      if (!Number.isFinite(stop) && !Number.isFinite(limit)) continue;
      const parts=allocate(lots,exit.quantity??Infinity,reserved);
      if (!parts.length) continue;
      const stopAt=touch(from,to,stop,dir>0), limitAt=limitTouch(from,to,limit,dir);
      if (stopAt!==null) offer(stopAt,{exit,parts,price:slipped(stopAt,dir),reason:'stop'});
      if (limitAt!==null) offer(limitAt,{exit,parts,price:limitFill(limitAt,limit,dir),reason:'limit'});
    }
    for (const order of SG.pend) {
      if (order.t==='close') {
        if (marketTick) offer(from,{order});
      } else if (Number.isFinite(order.stop) && !order.triggered) {
        const at=touch(from,to,order.stop,order.dir>0);
        if (at!==null) offer(at,Number.isFinite(order.limit) ? {order,activate:true}
          : {order,price:slipped(at,order.dir)});
      } else if (Number.isFinite(order.limit)) {
        const at=limitTouch(from,to,order.limit,order.dir);
        if (at!==null) offer(at,{order,price:limitFill(at,order.limit,order.dir)});
      } else if (marketTick) offer(from,{order,price:slipped(from,order.dir)});
    }
    return nearest;
  }
  function matchPath(index,from,to,marketTick=false) {
    let fill;
    while ((fill=nextFill(from,to,marketTick))) {
      from=fill.at;
      if (fill.activate) {
        fill.order.triggered=true;
      } else if (fill.exit) {
        SG.exits.delete(fill.exit.id);
        fillClose(fill.parts,fill.price,index,fill.exit,fill.reason);
      } else {
        const order=fill.order;
        SG.pend.splice(SG.pend.indexOf(order),1);
        if (order.t==='close') {
          const lots=lotsFor(order.id);
          const parts=allocate(lots,closeSize(order,sizeOf(lots)));
          fillClose(parts,slipped(from,-Math.sign(SG.pos)),index,order,'close');
        } else fillEntry(order,fill.price,index);
      }
    }
  }
  function walkCandle(index,bar) {
    SG.fillBar=bar;
    SG.phase='open';
    matchPath(index,bar.o,bar.o,true);
    const up=bar.h-bar.o, down=bar.o-bar.l;
    // The closer extreme leads. On a tie the adverse side of an open position leads.
    const highFirst=Math.abs(up-down)>tick()*1e-8 ? up<down : SG.pos<0;
    const first=highFirst?bar.h:bar.l, second=highFirst?bar.l:bar.h;
    SG.phase='intrabar';
    matchPath(index,bar.o,first);
    matchPath(index,first,second);
    matchPath(index,second,bar.c);
  }
  const stratPre=i=>{
    if (rt.out.meta.kind!=='strategy') return;
    const bar=rt.c.bars[i];
    if (!inStrategyRange(bar)) { SG.pend=[]; return; }
    if (!SG.pend.length && (!SG.pos || !SG.exits.size)) return;
    const children=opt.intrabarFills?.get(bar.t);
    if (children?.length) for (const child of children) walkCandle(i,child);
    else walkCandle(i,bar);
  };
  const stratPost=i=>{
    if (rt.out.meta.kind!=='strategy') return;
    const bar=rt.c.bars[i];
    if (inStrategyRange(bar)) {
      SG.coverage[opt.intrabarFills?.has(bar.t)?'intrabar':'ohlc']++;
      if (SG.onClose && $.barstate.isconfirmed) {
        SG.fillBar=bar; SG.phase='close';
        matchPath(i,bar.c,bar.c,true);
      }
    }
    SG.eq[i]=SG.cash+openNet(bar.c);
  };
  const strategy=stg;
  function queueEntry(type,id,direction,args) {
    const order=sig(['qty','limit','stop','oca_name','oca_type','comment','alert_message','when'],args);
    if (order.when===false || !inStrategyRange(cb())) return;
    if (order.oca_name) SG.warnings.add('Özel OCA emir grupları');
    const next={t:type,id,dir:direction==='long'||direction==='strategy.long'?1:-1,...order};
    const pending=SG.pend.findIndex(item=>item.t!=='close' && item.id===id);
    if (pending>=0) {
      const previous=SG.pend[pending];
      next.triggered=previous.triggered && previous.stop===next.stop && previous.dir===next.dir;
      SG.pend[pending]=next;
    } else SG.pend.push(next);
  }
  Object.assign(strategy,{long:'long',short:'short',fixed:'fixed',cash:'cash',percent_of_equity:'percent_of_equity',oca:KP({}),
    commission:KP({percent:'percent',cash_per_order:'cash_per_order',cash_per_contract:'cash_per_contract'}),
    entry:(id,dir,...args)=>queueEntry('entry',id,dir,args),
    order:(id,dir,...args)=>queueEntry('order',id,dir,args),
    close:(id,...args)=>{
      const order={t:'close',id,...sig(['comment','qty','qty_percent','alert_message','immediately','when'],args)};
      if (order.when===false || !inStrategyRange(cb())) return;
      if (order.immediately || order.immediate) {
        SG.fillBar=cb(); SG.phase='close';
        const lots=lotsFor(id);
        fillClose(allocate(lots,closeSize(order,sizeOf(lots))),slipped(cb().c,-Math.sign(SG.pos)),rt.i,order,'close');
      } else SG.pend.push(order);
    },
    close_all:(...args)=>{
      const o=sig(['comment','alert_message','immediately'],args);
      strategy.close('',{__n:1,...o});
    },
    exit:(id,from,...args)=>{
      if (from?.__n) { args.push(from); from=''; }
      const exit=sig(['qty','qty_percent','profit','limit','loss','stop','trail_price','trail_points','trail_offset','comment','alert_message','when'],args);
      if (exit.when===false || !inStrategyRange(cb())) return;
      if ([exit.trail_points,exit.trail_price,exit.trail_offset].some(Number.isFinite)) SG.warnings.add('Pine trailing emirleri');
      const prior=SG.exits.get(id), source=exit.from_entry||from||'';
      const same=prior?.from===source && prior.qty===exit.qty && prior.qty_percent===exit.qty_percent;
      SG.exits.set(id,{...exit,id,from:source,armed:same&&prior.armed,quantity:same?prior.quantity:undefined});
    },
    cancel:id=>{
      SG.pend=SG.pend.filter(order=>order.id!==id);
      SG.exits.delete(id);
    },
    cancel_all:()=>{SG.pend=[];SG.exits.clear();}
  });
  const strategyValues={
    position_size:()=>SG.pos,position_avg_price:()=>SG.avg||NaN,equity:()=>SG.cash+openNet(cb().c),netprofit:()=>SG.cash-SG.ic,
    initial_capital:()=>SG.ic,opentrades:()=>SG.entries,closedtrades:()=>SG.trades.length,openprofit:()=>openNet(cb().c),
    grossprofit:()=>SG.trades.reduce((s,t)=>s+Math.max(0,t.pnl),0),grossloss:()=>SG.trades.reduce((s,t)=>s-Math.min(0,t.pnl),0),
    wintrades:()=>SG.trades.filter(t=>t.pnl>0).length,losstrades:()=>SG.trades.filter(t=>t.pnl<0).length,
    fee_percent:()=>SG.cmt==='percent'?SG.cm:0,slippage_ticks:()=>SG.slip,funding_percent:()=>SG.funding
  };
  for (const [name,get] of Object.entries(strategyValues)) Object.defineProperty(strategy,name,{get});
  $.strategy=strategy;
  const finish=()=>{
    if (rt.out.meta.kind!=='strategy' || !n) return;
    const last=rt.c.bars[n-1],tr=SG.trades,wins=tr.filter(t=>t.pnl>1e-8);
    const grossWin=wins.reduce((s,t)=>s+t.pnl,0),grossLoss=tr.reduce((s,t)=>s-Math.min(t.pnl,0),0);
    const open=SG.pos?{avg:SG.avg,pnl:openNet(last.c),qty:SG.pos,e:SG.entryBar}:null;
    let peak=SG.ic,dd=0,ddPct=0;
    for (const value of SG.eq) {
      peak=Math.max(peak,value); dd=Math.max(dd,peak-value); ddPct=Math.max(ddPct,100*(peak-value)/peak);
    }
    const net=SG.cash-SG.ic+(open?.pnl||0);
    rt.out.strat={trades:tr,eq:SG.eq,ic:SG.ic,net,netPct:100*net/SG.ic,count:tr.length,
      win:tr.length?100*wins.length/tr.length:0,pf:grossLoss?grossWin/grossLoss:grossWin?Infinity:0,dd,ddPct,pos:SG.pos,open,
      realized:SG.cash-SG.ic,commission:tr.reduce((s,t)=>s+t.fees,0),funding:tr.reduce((s,t)=>s+t.funding,0),
      slip:SG.slip,onClose:SG.onClose,limitTicks:SG.limitTicks,execution:SG.coverage,
      commissionRate:SG.cm,commissionType:SG.cmt,fundingRate:SG.funding,warnings:[...SG.warnings]};
  };
  const flushPending=i=>{
    // Keep unfilled market intents available to the existing live alert UI.
    if (opt.strategyRange || !SG.pend.length || !rt.c.bars[i]) return;
    const bar=rt.c.bars[i];
    for (const o of SG.pend) {
      if (Number.isFinite(o.limit)||Number.isFinite(o.stop)) continue;
      const dir=o.t==='close' ? -Math.sign(SG.pos) : o.dir;
      const qty=o.t==='close' ? closeSize(o,sizeOf(lotsFor(o.id))) : fillQty(o,bar.c);
      if (!dir || !(qty>0)) continue;
      rt.out.orderAlerts.push({i,action:dir===1?'buy':'sell',id:o.id,qty,price:bar.c,
        pos:o.t==='close'?'flat':dir===1?'long':'short',comment:o.comment||'',alert_message:o.alert_message||'',pending:true});
    }
  };
  return {rt,$,stratPre,stratPost,flushPending,finish};
}

/* ---------- 6) ÇALIŞTIR ---------- */
const cache=new Map();
const missingPineData=new Set(['request.dividends','request.splits','request.earnings','request.economic',
  'request.financial','request.quandl','request.seed','request.currency_rate']);
const missingPineCommands=new Set(['ta.pivot_point_levels','log.info','log.warning','log.error']);
function pineCallSites(code){
  const generic=code.replace(/\b(array|matrix|map)\.new<[^(]*?>\s*\(/g,'$1.new(');
  const lines=logicalLines(generic), sites=[];
  const declarations=new Set(), types=new Set();
  for(const {txt} of lines){
    const fn=txt.match(/^(?:export\s+|method\s+)?([A-Za-z_]\w*)\s*\(([^)]*)\)\s*=>/);
    if(fn)declarations.add(fn[1]);
    const type=txt.match(/^(?:export\s+)?type\s+([A-Za-z_]\w*)$/);
    if(type)types.add(type[1]);
  }
  const keywords=new Set(['if','else','for','while','switch','and','or','not']);
  for(const {txt,line,parts} of lines){
    if(/^import\s/.test(txt)){sites.push({feature:'import',line});continue}
    if(/^varip\s/.test(txt))sites.push({feature:'varip',line});
    const tokens=tokenize(txt);
    for(let i=0;i<tokens.length-1;i++){
      const token=tokens[i],feature=token.v;
      if(token.k!=='i'||tokens[i+1].v!=='('||keywords.has(feature)||declarations.has(feature))continue;
      if(feature.endsWith('.new')&&types.has(feature.slice(0,-4)))continue;
      sites.push({feature,line:parts.findLast(([offset])=>offset<=token.at)?.[1]??line});
    }
  }
  return sites;
}
function checkPineSupport(sites,runtime){
  for(const site of sites){
    const {feature}=site, [head,...path]=feature.split('.');
    if(missingPineData.has(feature))return {...site,kind:'unsupported-data'};
    if(feature==='import'||feature==='varip'||missingPineCommands.has(feature))return {...site,kind:'unsupported'};
    // Calls on script variables are resolved by the runtime method dispatcher.
    if(path.length && !Object.hasOwn(runtime,head))continue;
    const name=TFN.includes(feature)?feature+'_f':feature==='syminfo.ticker'?'ticker_f':head;
    let entry=Object.getOwnPropertyDescriptor(runtime,name)?.value;
    for(const key of name===head ? path : []){
      entry=entry==null?undefined:Object.getOwnPropertyDescriptor(entry,key)?.value;
    }
    if(typeof entry!=='function')return {...site,kind:'unsupported'};
  }
  return null;
}
function build(code,compatV6){
  const key=compatV6?'v6:'+code:code;
  let entry=cache.get(key);
  if(entry)return entry;
  const nz=normalize(code);
  entry={ver:nz.ver,code:nz.code,sites:pineCallSites(nz.code),fac:null};
  cache.set(key,entry);
  return entry;
}
function scanAlertMeta(code,out){
  const clean=String(code||'').replace(/\/\/[^\n]*/g,'');
  const hasAlertFn=/\balert\s*\(/.test(clean);
  const hasStratOrders=(out.meta&&out.meta.kind==='strategy')||/\bstrategy\.(entry|order|close|close_all|exit)\s*\(/.test(clean);
  const stratOrderIds=[];
  let m;
  const rxOrd=/\bstrategy\.(?:entry|order|close|exit)\s*\(\s*(['"])([^'"]+)\1/g;
  while((m=rxOrd.exec(clean))){if(!stratOrderIds.includes(m[2]))stratOrderIds.push(m[2]);}
  // Statik alertcondition() taraması: if bloğu içinde çalışmamış olsa bile alarm penceresinde görünür
  const rxAc=/\balertcondition\s*\(([^\n]+)/g;
  let acIdx=0;
  while((m=rxAc.exec(clean))){
    acIdx++;
    const raw=m[1];
    const tm=raw.match(/title\s*=\s*(['"])([^'"]*)\1/)||raw.match(/,\s*(['"])([^'"]*)\1/);
    const mm=raw.match(/message\s*=\s*(['"])([^'"]*)\1/)||raw.match(/,\s*['"][^'"]*['"]\s*,\s*(['"])([^'"]*)\1/);
    const title=(tm&&tm[2])?tm[2]:('Koşul '+acIdx);
    const message=(mm&&mm[2])?mm[2]:'';
    if(!out.alertConds.some(x=>x.title===title)){
      out.alertConds.push({id:'static_'+acIdx,title,message,bars:[]});
    }
  }
  out.alertMeta={hasAlertFn,hasStratOrders,stratOrderIds,acCount:out.alertConds.length};
}
function* runPineBatches(code,bars,opt,batchSize){
  opt=opt||{};
  const oldArsi='ARSI 14 / TMA 2 uyumsuzluğu · erken LONG/SHORT',newArsi='ARSI 14 / TMA 3 uyumsuzluğu · erken LONG/SHORT';
  if(code.includes(newArsi)&&opt.inputs&&Object.hasOwn(opt.inputs,oldArsi)&&!Object.hasOwn(opt.inputs,newArsi))opt={...opt,inputs:{...opt.inputs,[newArsi]:opt.inputs[oldArsi]}};
  const R=makeRT(bars,opt);const out=R.rt.out;
  let built;
  try{
    built=build(code,opt.compatV6);out.ver=built.ver;
    if(built.support===undefined)built.support=checkPineSupport(built.sites,R.$);
    if(built.support){
      out.diagnostic=built.support;
      const {feature,line,kind}=built.support;
      out.err='Satır '+line+' · '+(kind==='unsupported-data'?'Pine veri kaynağı desteklenmiyor':'Pine komutu desteklenmiyor')+' · '+feature;
    }else{
      const f=built.fac||=revFactory;
      const step=f(R.$);
      for(let i=0;i<bars.length;i++){
        R.rt.i=i; R.rt.c={bars,i,tag:''}; R.stratPre(i); step(i); R.stratPost(i);
        if(batchSize && i+1<bars.length && (i+1)%batchSize===0) yield;
      }
      if(bars.length&&R.flushPending)R.flushPending(bars.length-1);
      R.finish();
    }
  }catch(e){out.err=(e&&e.message||String(e))+' (mum '+(R.rt.i+1)+')'}
  if(!out.meta.title&&!out.err)out.meta.title='Gösterge';
  scanAlertMeta(code,out);
  return out;
}
function run(code,bars,opt){return runPineBatches(code,bars,opt,0).next().value}
async function runPaced(code,bars,opt){
  const batches=runPineBatches(code,bars,opt,8);
  let result;
  while(true){
    const deadline=performance.now()+4;
    do {result=batches.next();if(result.done)return result.value;} while(performance.now()<deadline);
    // Give the renderer CPU time while the opening workers are active.
    await new Promise(resolve=>setTimeout(resolve,4));
  }
}
/* meta/giriş bilgisini bar çalıştırmadan çıkarmak için küçük deneme */
function inspect(code,bars,opt){const out=run(code,bars,opt);return {ver:out.ver||detectVer(code),kind:out.meta.kind,overlay:out.meta.overlay,title:out.meta.title,declared:!!out.meta.raw,inputs:out.inputs,err:out.err,diagnostic:out.diagnostic,plots:out.plots.length,alertConds:out.alertConds||[],alertMeta:out.alertMeta||{hasAlertFn:false,hasStratOrders:false,acCount:0}}}
return {run,runPaced,inspect,normalize,compile,detectVer,rgba,COL,resample,tfSec,groupStrategyIntrabars};
})();
if(typeof module!=='undefined')module.exports=PusulaPine;


const REV_SOURCE="//@version=6\nindicator(\"REV-CZF\", shorttitle=\"REV-CZF\", overlay=true, max_boxes_count=200, pc_keep_rbb_history=true)\n\n// Yeni, bağımsız dip/tepe çekirdeği. Sadece tamamlanmış mumlar.\ncolor longColor = input.color(color.teal, \"Long rengi\")\ncolor shortColor = input.color(color.purple, \"Short rengi\")\n\n// Visual-only legacy watch levels: never feed entry, flip or alert.\nbool showWatch = input.bool(true, \"Dönüş izleme seviyesi\")\nbool volumeSupport = input.bool(true, \"Hacim teyidi (önceki 3 mum ortalaması)\")\nbool shockConfirm = input.bool(true, \"1 Saat · Aşırı hacimli dönüş teyidi\")\nbool shockActive = shockConfirm and timeframe.isintraday and timeframe.multiplier == 60\nfloat tr = math.max(high - low, math.max(math.abs(high - nz(close[1], open)), math.abs(low - nz(close[1], open))))\nvar float rangeAtr = na\nrangeAtr := na(rangeAtr[1]) ? tr : (13 * rangeAtr[1] + tr) / 14\nfloat priorAtr = rangeAtr[1]\nfloat priorHigh = ta.highest(high[1], 12)\nfloat priorLow = ta.lowest(low[1], 12)\nfloat breakHigh = ta.highest(high[1], 2)\nfloat breakLow = ta.lowest(low[1], 2)\nfloat repeatHigh = ta.highest(high[1], 3)\nfloat repeatLow = ta.lowest(low[1], 3)\nfloat prevVol = ta.sma(volume[1], 3)\nbool volumeOK = not volumeSupport or (not na(prevVol) and prevVol > 0 and volume >= prevVol)\n\nvar int buyAt = na\nvar float buyExtreme = na\nvar float buyLevel = na\nvar float buyAtr = na\nvar int sellAt = na\nvar float sellExtreme = na\nvar float sellLevel = na\nvar float sellAtr = na\nvar int lastBuy = na\nvar int lastSell = na\nvar int confirmedSide = 0\nvar float confirmedExtreme = na\nvar bool confirmedFailed = false\nvar bool buyShock = false\nvar bool sellShock = false\nbool longException = false\nbool shortException = false\nvar int shockSide = 0\nvar int shockAt = na\nint buyAgeNow = 0\nint sellAgeNow = 0\nbool baseTriggeredLong = false\nbool baseTriggeredShort = false\nbool rawLong = false\nbool rawShort = false\n\nif barstate.isconfirmed and bar_index >= 20 and not na(priorAtr) and priorAtr > 0\n    // Önceki 12 mumun dibini süpüren ve 2 ATR'lik hareketi tamamlayan aday.\n    if low < priorLow and priorHigh - low >= 2 * priorAtr\n        buyAt := bar_index\n        buyExtreme := low\n        buyLevel := priorLow\n        buyAtr := priorAtr\n        buyShock := shockActive and not na(prevVol) and prevVol > 0 and volume >= 4 * prevVol and high - low >= 1.5 * priorAtr and close > buyLevel and close > open\n    if high > priorHigh and high - priorLow >= 2 * priorAtr\n        sellAt := bar_index\n        sellExtreme := high\n        sellLevel := priorHigh\n        sellAtr := priorAtr\n        sellShock := shockActive and not na(prevVol) and prevVol > 0 and volume >= 4 * prevVol and high - low >= 1.5 * priorAtr and close < sellLevel and close < open\n\n    longException := shockActive and buyShock and not na(buyAt) and bar_index - buyAt <= 3 and (close-open)/math.max(high-low, 0.000000001) >= 0.5\n    shortException := shockActive and sellShock and not na(sellAt) and bar_index - sellAt <= 3 and (open-close)/math.max(high-low, 0.000000001) >= 0.5\n    if not na(buyAt)\n        if bar_index - buyAt > 6\n            buyAt := na\n        else if close > buyLevel and close > breakHigh and close - buyExtreme >= 0.75 * buyAtr and (volumeOK or longException) and (na(lastBuy) or bar_index - lastBuy > 6)\n            buyAgeNow := bar_index - buyAt\n            rawLong := true\n            lastBuy := bar_index\n            buyAt := na\n    if not na(sellAt)\n        if bar_index - sellAt > 6\n            sellAt := na\n        else if close < sellLevel and close < breakLow and sellExtreme - close >= 0.75 * sellAtr and (volumeOK or shortException) and (na(lastSell) or bar_index - lastSell > 6)\n            sellAgeNow := bar_index - sellAt\n            rawShort := true\n            lastSell := bar_index\n            sellAt := na\n\n\n\n// Ana dönüş kuralı: Onaylı sağ/sol pivot kırılımı + 21 tamamlanmış mum içinde bölge sınırının kapanışla aşılması.\nbool rbbMainEnabled = input.bool(true, \"RBB ana dönüş kuralı (Pivot/21)\")\nint rbbMainConfirmBars = 21\nint rbbPivotBars = input.int(5, \"RBB pivot sağ/sol mum\", minval=1, maxval=30)\nbool rbbPivotShow = input.bool(true, \"RBB HH/LH/HL/LL pivotları göster\")\nbool rbbMainShow = input.bool(true, \"RBB bölgelerini göster\")\ncolor rbbMainBuyFill = input.color(color.new(#80BFFF, 70), \"RBB LONG dolgu\")\ncolor rbbMainSellFill = input.color(color.new(#F28B82, 70), \"RBB SHORT dolgu\")\nint rbbMainBoxLength = input.int(90, \"RBB bölge uzunluğu\", minval=1, maxval=90)\nvar array<box> rbbMainBoxes = array.new_box()\nvar array<box> rbbMainTailBoxes = array.new_box()\nvar array<float> rbbMainBoxTops = array.new_float()\nvar array<float> rbbMainBoxBottoms = array.new_float()\nvar array<int> rbbMainBoxCreated = array.new_int()\nf_rbbMainAddZone(int anchor, float zoneTop, float zoneBottom, color fill) =>\n    if array.size(rbbMainBoxes) > 0\n        for bx = array.size(rbbMainBoxes)-1 to 0 by 1\n            bool recent = bar_index-array.get(rbbMainBoxCreated, bx) <= 120\n            bool overlap = zoneBottom <= array.get(rbbMainBoxTops, bx) and zoneTop >= array.get(rbbMainBoxBottoms, bx)\n            if recent and overlap\n                box.delete(array.get(rbbMainBoxes, bx))\n                box.delete(array.get(rbbMainTailBoxes, bx))\n            if not recent or overlap\n                array.remove(rbbMainTailBoxes, bx)\n                array.remove(rbbMainBoxes, bx)\n                array.remove(rbbMainBoxTops, bx)\n                array.remove(rbbMainBoxBottoms, bx)\n                array.remove(rbbMainBoxCreated, bx)\n    box zone = box.new(left=anchor, right=anchor+rbbMainBoxLength, top=zoneTop, bottom=zoneBottom, extend=extend.none, border_color=na, border_width=0, bgcolor=fill)\n    box tail = box.new(left=anchor+rbbMainBoxLength, right=anchor+144, top=zoneTop, bottom=zoneBottom, extend=extend.none, border_color=na, border_width=0, bgcolor=color.new(fill, 50))\n    array.push(rbbMainBoxes, zone)\n    array.push(rbbMainTailBoxes, tail)\n    array.push(rbbMainBoxTops, zoneTop)\n    array.push(rbbMainBoxBottoms, zoneBottom)\n    array.push(rbbMainBoxCreated, bar_index)\n\nfloat rbbMainPH = ta.pivothigh(high, rbbPivotBars, rbbPivotBars)\nfloat rbbMainPL = ta.pivotlow(low, rbbPivotBars, rbbPivotBars)\nvar float rbbPreviousHH = na\nvar float rbbPreviousLL = na\nvar float rbbMainLastPeak = na\nvar float rbbMainLastTrough = na\nvar int rbbMainUpAnchor = na\nvar int rbbMainDownAnchor = na\nvar float rbbMainUpZoneLow = na\nvar float rbbMainUpZoneHigh = na\nvar float rbbMainDownZoneHigh = na\nvar float rbbMainDownZoneLow = na\nvar bool rbbMainUpBroke = false\nvar bool rbbMainDownBroke = false\nvar int rbbMainShortOrigin = na\nvar int rbbMainLongOrigin = na\nvar int rbbMainShortAnchor = na\nvar int rbbMainLongAnchor = na\nvar int rbbMainLastShortAnchor = na\nvar int rbbMainLastLongAnchor = na\nvar float rbbMainShortExtreme = na\nvar float rbbMainLongExtreme = na\nvar float rbbMainShortBoundary = na\nvar float rbbMainShortZoneHigh = na\nvar float rbbMainLongBoundary = na\nvar float rbbMainLongZoneLow = na\nbool rbbMainLong = false\nbool rbbMainShort = false\nint rbbMainLongConfirmedOrigin = na\nint rbbMainShortConfirmedOrigin = na\nvar float rbbMainUpRunExtreme = na\nvar float rbbMainDownRunExtreme = na\nbool rbbFlipLong = false\nbool rbbFlipShort = false\nif rbbMainEnabled and barstate.isconfirmed and bar_index >= 2*rbbPivotBars\n    bool rbbUp = close > open\n    bool rbbDown = close < open\n    bool rbbPriorUp = close[1] > open[1]\n    bool rbbPriorDown = close[1] < open[1]\n    // Opposite-color turning candle can print the fresh extreme of the preceding uninterrupted run.\n    bool rbbTurnLong = (na(rbbMainLongOrigin) or low < rbbMainLongExtreme) and rbbUp and rbbPriorDown and not na(rbbMainDownAnchor) and not na(rbbMainLastTrough) and low < rbbMainLastTrough and (low[1] >= rbbMainLastTrough or (not na(rbbMainLongExtreme) and low < rbbMainLongExtreme and rbbMainDownAnchor != rbbMainLongAnchor)) and (na(rbbMainLastLongAnchor) or rbbMainDownAnchor != rbbMainLastLongAnchor)\n    bool rbbTurnShort = (na(rbbMainShortOrigin) or high > rbbMainShortExtreme) and rbbDown and rbbPriorUp and not na(rbbMainUpAnchor) and not na(rbbMainLastPeak) and high > rbbMainLastPeak and (high[1] <= rbbMainLastPeak or (not na(rbbMainShortExtreme) and high > rbbMainShortExtreme and rbbMainUpAnchor != rbbMainShortAnchor)) and (na(rbbMainLastShortAnchor) or rbbMainUpAnchor != rbbMainLastShortAnchor)\n    int rbbTurnLongAnchor = rbbMainDownAnchor\n    int rbbTurnShortAnchor = rbbMainUpAnchor\n    float rbbTurnLongTop = rbbMainDownZoneHigh\n    float rbbTurnLongBottom = rbbMainDownZoneLow\n    float rbbTurnShortTop = rbbMainUpZoneHigh\n    float rbbTurnShortBottom = rbbMainUpZoneLow\n    if rbbUp\n        if not rbbPriorUp\n            rbbMainUpAnchor := rbbPriorDown ? bar_index-1 : na\n            rbbMainUpZoneLow := rbbPriorDown ? low[1] : na\n            rbbMainUpZoneHigh := rbbPriorDown ? high[1] : na\n            rbbMainUpBroke := false\n            rbbMainUpRunExtreme := na\n        if not na(rbbMainLastPeak) and high > rbbMainLastPeak and (high[1] <= rbbMainLastPeak or (not na(rbbMainShortExtreme) and high > rbbMainShortExtreme and not na(rbbMainUpAnchor) and rbbMainUpAnchor != rbbMainShortAnchor))\n            rbbMainUpBroke := true\n    else\n        rbbMainUpAnchor := na\n        rbbMainUpBroke := false\n    if rbbDown\n        if not rbbPriorDown\n            rbbMainDownAnchor := rbbPriorUp ? bar_index-1 : na\n            rbbMainDownZoneHigh := rbbPriorUp ? high[1] : na\n            rbbMainDownZoneLow := rbbPriorUp ? low[1] : na\n            rbbMainDownBroke := false\n            rbbMainDownRunExtreme := na\n        if not na(rbbMainLastTrough) and low < rbbMainLastTrough and (low[1] >= rbbMainLastTrough or (not na(rbbMainLongExtreme) and low < rbbMainLongExtreme and not na(rbbMainDownAnchor) and rbbMainDownAnchor != rbbMainLongAnchor))\n            rbbMainDownBroke := true\n    else\n        rbbMainDownAnchor := na\n        rbbMainDownBroke := false\n    // Each newly extended extreme restarts the 21-bar window of its uninterrupted run.\n    bool rbbNewShort = rbbUp and rbbMainUpBroke and not na(rbbMainUpAnchor) and not na(rbbMainLastPeak) and high > rbbMainLastPeak and (na(rbbMainLastShortAnchor) or rbbMainUpAnchor != rbbMainLastShortAnchor)\n    bool rbbNewLong = rbbDown and rbbMainDownBroke and not na(rbbMainDownAnchor) and not na(rbbMainLastTrough) and low < rbbMainLastTrough and (na(rbbMainLastLongAnchor) or rbbMainDownAnchor != rbbMainLastLongAnchor)\n    // A weaker high/low inside the run must never restart the clock.\n    rbbNewShort := rbbNewShort and (na(rbbMainUpRunExtreme) or high > rbbMainUpRunExtreme)\n    rbbNewLong := rbbNewLong and (na(rbbMainDownRunExtreme) or low < rbbMainDownRunExtreme)\n    if rbbNewShort\n        rbbMainUpRunExtreme := high\n    if rbbNewLong\n        rbbMainDownRunExtreme := low\n    if not na(rbbMainShortOrigin) and (bar_index-rbbMainShortOrigin > rbbMainConfirmBars or high > rbbMainShortExtreme)\n        if bar_index-rbbMainShortOrigin <= rbbMainConfirmBars and high > rbbMainShortExtreme and rbbDown and close < rbbMainShortExtreme and high > rbbMainLastPeak and not na(rbbMainShortAnchor)\n            rbbMainShortOrigin := bar_index\n            rbbMainShortExtreme := high\n        else\n            rbbMainShortOrigin := na\n    if not na(rbbMainLongOrigin) and (bar_index-rbbMainLongOrigin > rbbMainConfirmBars or low < rbbMainLongExtreme)\n        if bar_index-rbbMainLongOrigin <= rbbMainConfirmBars and low < rbbMainLongExtreme and rbbUp and close > rbbMainLongExtreme and low < rbbMainLastTrough and not na(rbbMainLongAnchor)\n            rbbMainLongOrigin := bar_index\n            rbbMainLongExtreme := low\n        else\n            rbbMainLongOrigin := na\n    if rbbNewShort and (na(rbbPreviousHH) or rbbMainUpZoneHigh <= rbbPreviousHH)\n        rbbMainShortOrigin := bar_index\n        rbbMainShortAnchor := rbbMainUpAnchor\n        rbbMainShortExtreme := high\n        rbbMainShortBoundary := rbbMainUpZoneLow\n        rbbMainShortZoneHigh := rbbMainUpZoneHigh\n    if rbbNewLong and (na(rbbPreviousLL) or rbbMainDownZoneLow >= rbbPreviousLL)\n        rbbMainLongOrigin := bar_index\n        rbbMainLongAnchor := rbbMainDownAnchor\n        rbbMainLongExtreme := low\n        rbbMainLongBoundary := rbbMainDownZoneHigh\n        rbbMainLongZoneLow := rbbMainDownZoneLow\n    if rbbTurnLong and (na(rbbPreviousLL) or rbbTurnLongBottom >= rbbPreviousLL)\n        rbbMainLongOrigin := bar_index\n        rbbMainLongAnchor := rbbTurnLongAnchor\n        rbbMainLongExtreme := low\n        rbbMainLongBoundary := rbbTurnLongTop\n        rbbMainLongZoneLow := rbbTurnLongBottom\n    if rbbTurnShort and (na(rbbPreviousHH) or rbbTurnShortTop <= rbbPreviousHH)\n        rbbMainShortOrigin := bar_index\n        rbbMainShortAnchor := rbbTurnShortAnchor\n        rbbMainShortExtreme := high\n        rbbMainShortBoundary := rbbTurnShortBottom\n        rbbMainShortZoneHigh := rbbTurnShortTop\n    if not na(rbbMainShortOrigin) and bar_index >= rbbMainShortOrigin and bar_index-rbbMainShortOrigin <= rbbMainConfirmBars and close < rbbMainShortBoundary\n        rbbMainShort := true\n        rbbMainShortConfirmedOrigin := rbbMainShortOrigin\n        rbbMainLastShortAnchor := rbbMainShortAnchor\n        rbbMainShortOrigin := na\n    if not na(rbbMainLongOrigin) and bar_index >= rbbMainLongOrigin and bar_index-rbbMainLongOrigin <= rbbMainConfirmBars and close > rbbMainLongBoundary\n        rbbMainLong := true\n        rbbMainLongConfirmedOrigin := rbbMainLongOrigin\n        rbbMainLastLongAnchor := rbbMainLongAnchor\n        rbbMainLongOrigin := na\n// Pivot classes are known only after right-side bars close; offset is visual, never entry timing.\nbool rbbPivotH = rbbMainEnabled and rbbPivotShow and barstate.isconfirmed and not na(rbbMainPH)\nbool rbbPivotL = rbbMainEnabled and rbbPivotShow and barstate.isconfirmed and not na(rbbMainPL)\nbool rbbHH = rbbPivotH and not na(rbbMainLastPeak) and rbbMainPH>rbbMainLastPeak\nbool rbbLH = rbbPivotH and not na(rbbMainLastPeak) and rbbMainPH<rbbMainLastPeak\nbool rbbEQH = rbbPivotH and not na(rbbMainLastPeak) and rbbMainPH==rbbMainLastPeak\nbool rbbLL = rbbPivotL and not na(rbbMainLastTrough) and rbbMainPL<rbbMainLastTrough\nbool rbbHL = rbbPivotL and not na(rbbMainLastTrough) and rbbMainPL>rbbMainLastTrough\nbool rbbEQL = rbbPivotL and not na(rbbMainLastTrough) and rbbMainPL==rbbMainLastTrough\nplotshape(rbbHH,title=\"RBB HH\",text=\"HH\",style=shape.triangledown,location=location.abovebar,color=color.new(#F28B82,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbLH,title=\"RBB LH\",text=\"LH\",style=shape.triangledown,location=location.abovebar,color=color.new(#F28B82,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbEQH,title=\"RBB EQH\",text=\"EQH\",style=shape.triangledown,location=location.abovebar,color=color.new(#F28B82,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbPivotH and na(rbbMainLastPeak),title=\"RBB ilk tepe\",text=\"H\",style=shape.triangledown,location=location.abovebar,color=color.new(#F28B82,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbLL,title=\"RBB LL\",text=\"LL\",style=shape.triangleup,location=location.belowbar,color=color.new(#80BFFF,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbHL,title=\"RBB HL\",text=\"HL\",style=shape.triangleup,location=location.belowbar,color=color.new(#80BFFF,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbEQL,title=\"RBB EQL\",text=\"EQL\",style=shape.triangleup,location=location.belowbar,color=color.new(#80BFFF,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbPivotL and na(rbbMainLastTrough),title=\"RBB ilk dip\",text=\"L\",style=shape.triangleup,location=location.belowbar,color=color.new(#80BFFF,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\n\n// Update known swing levels only after the current bar's decisions.\nif barstate.isconfirmed\n    if rbbHH\n        rbbPreviousHH := rbbMainPH\n    if rbbLL\n        rbbPreviousLL := rbbMainPL\n    if not na(rbbMainPH)\n        rbbMainLastPeak := rbbMainPH\n    if not na(rbbMainPL)\n        rbbMainLastTrough := rbbMainPL\n// Confirmed historical regions stay on the chart. Their right edge stops at 144 bars.\n// Only an overlapping region confirmed within the preceding 120 bars is deleted.\nif rbbMainShow and rbbMainLong and not rbbMainShort\n    f_rbbMainAddZone(rbbMainLongAnchor, rbbMainLongBoundary, rbbMainLongZoneLow, rbbMainBuyFill)\nif rbbMainShow and rbbMainShort and not rbbMainLong\n    f_rbbMainAddZone(rbbMainShortAnchor, rbbMainShortZoneHigh, rbbMainShortBoundary, rbbMainSellFill)\n// A live RBB candidate appears as soon as the qualifying peak/dip candle closes.\nvar box revPendingShortBox = na\nvar box revPendingLongBox = na\nvar int revPendingShortAnchor = na\nvar int revPendingLongAnchor = na\nbool revActiveShortRbb = not na(rbbMainShortOrigin) or rbbMainShort\nbool revActiveLongRbb = not na(rbbMainLongOrigin) or rbbMainLong\nif barstate.isconfirmed\n    if not rbbMainShow or na(rbbMainShortOrigin) or revPendingShortAnchor!=rbbMainShortAnchor\n        if not na(revPendingShortBox)\n            box.delete(revPendingShortBox)\n        revPendingShortBox := na\n        revPendingShortAnchor := na\n    if rbbMainShow and not na(rbbMainShortOrigin) and na(revPendingShortBox)\n        revPendingShortBox := box.new(left=rbbMainShortAnchor,right=rbbMainShortAnchor+rbbMainBoxLength,top=rbbMainShortZoneHigh,bottom=rbbMainShortBoundary,border_color=color.new(#F28B82,30),border_width=1,bgcolor=color.new(rbbMainSellFill,35))\n        revPendingShortAnchor := rbbMainShortAnchor\n    if not rbbMainShow or na(rbbMainLongOrigin) or revPendingLongAnchor!=rbbMainLongAnchor\n        if not na(revPendingLongBox)\n            box.delete(revPendingLongBox)\n        revPendingLongBox := na\n        revPendingLongAnchor := na\n    if rbbMainShow and not na(rbbMainLongOrigin) and na(revPendingLongBox)\n        revPendingLongBox := box.new(left=rbbMainLongAnchor,right=rbbMainLongAnchor+rbbMainBoxLength,top=rbbMainLongBoundary,bottom=rbbMainLongZoneLow,border_color=color.new(#80BFFF,30),border_width=1,bgcolor=color.new(rbbMainBuyFill,35))\n        revPendingLongAnchor := rbbMainLongAnchor\n// Latest fully confirmed HH/LL and the pivot candle's real body. No future data.\nvar float revHH = na\nvar float revLL = na\nvar float revHHBodyTop = na\nvar float revLLBodyBottom = na\nif barstate.isconfirmed\n    if rbbHH\n        revHH := rbbMainPH\n        revHHBodyTop := math.max(open[rbbPivotBars],close[rbbPivotBars])\n    if rbbLL\n        revLL := rbbMainPL\n        revLLBodyBottom := math.min(open[rbbPivotBars],close[rbbPivotBars])\n// MACD histogram lower-high versus confirmed HH; first failed high after the upward run.\n// No OI dependency. State is observed only at confirmed candle closes.\nbool revMacdEnabled = input.bool(true, \"MACD histogram uyumsuzluğu · erken LONG/SHORT\")\nbool revMomentumAllPeriods = input.bool(true, \"Momentum LONG/SHORT · tüm zaman dilimleri\")\nbool revMomentumScope = timeframe.isdaily or revMomentumAllPeriods\nbool revArsiEnabled = input.bool(true, \"ARSI 14 / TMA 3 uyumsuzluğu · erken LONG/SHORT\")\nfloat revArsiUpper = ta.highest(close,14)\nfloat revArsiLower = ta.lowest(close,14)\nfloat revArsiRange = revArsiUpper-revArsiLower\nfloat revArsiChange = revArsiUpper>revArsiUpper[1] ? revArsiRange : revArsiLower<revArsiLower[1] ? -revArsiRange : close-close[1]\nfloat revArsiNumerator = ta.rma(revArsiChange,14)\nfloat revArsiDenom = ta.rma(math.abs(revArsiChange),14)\nfloat revArsiRaw = revArsiDenom!=0 ? revArsiNumerator/revArsiDenom*50+50 : 50\nfloat revArsiTma = ta.rma(ta.ema(revArsiRaw,3),3)\nfloat revMacdLine = ta.ema(close,12)-ta.ema(close,26)\nfloat revMacdHist = revMacdLine-ta.ema(revMacdLine,9)\nvar float revMacdLastPivot = na\nvar float revMacdRefHigh = na\nvar float revMacdRefHist = na\nvar float revArsiRef = na\nvar float revMacdMaxHigh = na\nvar float revMacdRunHigh = na\nvar float revMacdRunHist = na\nvar float revMacdRunRefHist = na\nvar float revArsiRunRef = na\nbool revMacdCandidate = false\nbool revArsiCandidate = false\nfloat revMacdCandidateHigh = na\nif barstate.isconfirmed and rbbMainEnabled\n    if not na(rbbMainPH)\n        revMacdRefHigh := rbbMainPH\n        revMacdRefHist := revMacdHist[rbbPivotBars]\n        revArsiRef := revArsiTma[rbbPivotBars]\n        revMacdMaxHigh := rbbMainPH\n    if not na(rbbMainPH)\n        revMacdLastPivot := rbbMainPH\n    if not na(revMacdRunHigh)\n        if high > revMacdRunHigh\n            revMacdRunHigh := high\n            revMacdRunHist := revMacdHist\n            revMacdMaxHigh := math.max(nz(revMacdMaxHigh,high),high)\n        else\n            revMacdCandidate := revMomentumScope and revMacdEnabled and revMacdHist < revMacdRunRefHist\n            revArsiCandidate := revMomentumScope and revArsiEnabled and not na(revArsiRunRef) and revArsiTma < revArsiRunRef\n            revMacdCandidateHigh := revMacdRunHigh\n            revMacdRunHigh := na\n            revMacdRunHist := na\n            revMacdRunRefHist := na\n            revArsiRunRef := na\n    if na(revMacdRunHigh) and not na(revMacdRefHigh) and not na(revMacdRefHist) and close > open and high > math.max(revMacdRefHigh,nz(revMacdMaxHigh,revMacdRefHigh))\n        revMacdRunHigh := high\n        revMacdRunHist := revMacdHist\n        revMacdRunRefHist := revMacdRefHist\n        revArsiRunRef := revArsiRef\n        revMacdMaxHigh := high\n\n\n// Mirrored momentum reversal on first failed LL.\nvar float revMacdLongLastPivot = na\nvar float revMacdRefLow = na\nvar float revMacdLongRefHist = na\nvar float revArsiLongRef = na\nvar float revMacdMinLow = na\nvar float revMacdRunLow = na\nvar float revMacdLongRunHist = na\nvar float revMacdLongRunRefHist = na\nvar float revArsiLongRunRef = na\nbool revMacdLongCandidate = false\nbool revArsiLongCandidate = false\nfloat revMacdLongCandidateLow = na\nif barstate.isconfirmed and rbbMainEnabled\n    if not na(rbbMainPL)\n        revMacdRefLow := rbbMainPL\n        revMacdLongRefHist := revMacdHist[rbbPivotBars]\n        revArsiLongRef := revArsiTma[rbbPivotBars]\n        revMacdMinLow := rbbMainPL\n    if not na(rbbMainPL)\n        revMacdLongLastPivot := rbbMainPL\n    if not na(revMacdRunLow)\n        if low < revMacdRunLow\n            revMacdRunLow := low\n            revMacdLongRunHist := revMacdHist\n            revMacdMinLow := math.min(nz(revMacdMinLow,low),low)\n        else\n            revMacdLongCandidate := revMomentumScope and revMacdEnabled and revMacdHist > revMacdLongRunRefHist\n            revArsiLongCandidate := revMomentumScope and revArsiEnabled and not na(revArsiLongRunRef) and revArsiTma > revArsiLongRunRef\n            revMacdLongCandidateLow := revMacdRunLow\n            revMacdRunLow := na\n            revMacdLongRunHist := na\n            revMacdLongRunRefHist := na\n            revArsiLongRunRef := na\n    if na(revMacdRunLow) and not na(revMacdRefLow) and not na(revMacdLongRefHist) and close < open and low < math.min(revMacdRefLow,nz(revMacdMinLow,revMacdRefLow))\n        revMacdRunLow := low\n        revMacdLongRunHist := revMacdHist\n        revMacdLongRunRefHist := revMacdLongRefHist\n        revArsiLongRunRef := revArsiLongRef\n        revMacdMinLow := low\n\n\n// Rule 3: hidden divergence uses confirmed 5-bar reference pivots and a causal local 5-left/3-right candidate.\nbool revHiddenEnabled = input.bool(true, \"Gizli ARSI uyumsuzluğu · LONG/SHORT\")\nvar float hidRefLow=na\nvar float hidRefHigh=na\nvar float hidRefLowRsi=na\nvar float hidRefHighRsi=na\nvar int hidRefLowAt=na\nvar int hidRefHighAt=na\nvar float hidLongLow=na\nvar float hidLongRsi=na\nvar int hidLongAt=na\nvar float hidShortHigh=na\nvar float hidShortRsi=na\nvar int hidShortAt=na\nfloat hidPL=ta.pivotlow(low,5,3)\nfloat hidPH=ta.pivothigh(high,5,3)\nbool hidLong=false\nbool hidShort=false\nif barstate.isconfirmed\n    if not na(hidPL) and not na(hidRefLow) and bar_index-3>hidRefLowAt and hidPL>hidRefLow and revArsiTma[3]<hidRefLowRsi\n        hidLongAt := bar_index\n        hidLongLow := hidPL\n        hidLongRsi := hidRefLowRsi\n    if not na(hidPH) and not na(hidRefHigh) and bar_index-3>hidRefHighAt and hidPH<hidRefHigh and revArsiTma[3]>hidRefHighRsi\n        hidShortAt := bar_index\n        hidShortHigh := hidPH\n        hidShortRsi := hidRefHighRsi\n    if not na(hidLongAt)\n        if bar_index-hidLongAt>6 or low<hidLongLow\n            hidLongAt := na\n        else if revArsiTma>revArsiTma[1] and revArsiTma[1]<=revArsiTma[2] and revArsiTma<hidLongRsi\n            hidLong := true\n            hidLongAt := na\n    if not na(hidShortAt)\n        if bar_index-hidShortAt>6 or high>hidShortHigh\n            hidShortAt := na\n        else if revArsiTma<revArsiTma[1] and revArsiTma[1]>=revArsiTma[2] and revArsiTma>hidShortRsi\n            hidShort := true\n            hidShortAt := na\n    if not na(rbbMainPL)\n        hidRefLow := rbbMainPL\n        hidRefLowRsi := revArsiTma[rbbPivotBars]\n        hidRefLowAt := bar_index-rbbPivotBars\n    if not na(rbbMainPH)\n        hidRefHigh := rbbMainPH\n        hidRefHighRsi := revArsiTma[rbbPivotBars]\n        hidRefHighAt := bar_index-rbbPivotBars\n\n// A signal owns one 28-bar structural flip window and one 90-bar HH/LL window.\n// New independent main signals supersede old tracking; body invalidation is only for a 90-bar breakout.\nvar int revSide = 0\nvar int revAt = na\nvar float revFlipLevel = na\nvar float revFavorable = na\nvar int revBodySide = 0\nvar float revBodyLevel = na\nbool revBreakLong = false\nbool revBreakShort = false\nbool revBodyLong = false\nbool revBodyShort = false\n// Direct RBB boundary close; divergence momentum confirmation remains separate.\nbool revMainLongSignal = rbbMainLong and not rbbMainShort and revSide!=1\nbool revMainShortSignal = rbbMainShort and not rbbMainLong and revSide!=-1\nif rbbMainEnabled and barstate.isconfirmed\n    bool freshLong = revMainLongSignal\n    bool freshShort = revMainShortSignal\n    if freshLong or freshShort\n        revSide := freshLong ? 1 : -1\n        revAt := bar_index\n        revFlipLevel := freshLong ? rbbMainLongExtreme : rbbMainShortExtreme\n        revFavorable := freshLong ? high : low\n        if revBodySide != revSide\n            revBodySide := 0\n            revBodyLevel := na\n    else if revSide != 0 and not na(revAt)\n        int age = bar_index-revAt\n        float oldExtreme = revFavorable\n        revFavorable := revSide==1 ? math.max(revFavorable,high) : math.min(revFavorable,low)\n        int nextSide = 0\n        if revBodySide==1 and close<=revBodyLevel\n            revBodyShort := true\n            nextSide := -1\n        else if revBodySide==-1 and close>=revBodyLevel\n            revBodyLong := true\n            nextSide := 1\n        else if age>=1 and age<=90 and revSide==-1 and not na(revHH) and close[1]<=revHH and close>revHH\n            revBreakLong := true\n            nextSide := 1\n        else if age>=1 and age<=90 and revSide==1 and not na(revLL) and close[1]>=revLL and close<revLL\n            revBreakShort := true\n            nextSide := -1\n        else if age>=1 and age<=28 and revSide==-1 and not na(revFlipLevel) and close>revFlipLevel\n            rbbFlipLong := true\n            nextSide := 1\n        else if age>=1 and age<=28 and revSide==1 and not na(revFlipLevel) and close<revFlipLevel\n            rbbFlipShort := true\n            nextSide := -1\n        if nextSide!=0\n            revSide := nextSide\n            revAt := bar_index\n            // Freeze the preceding direction's actual extreme, known at signal close.\n            revFlipLevel := revFavorable\n            revFavorable := nextSide==1 ? high : low\n            revBodySide := revBreakLong ? 1 : revBreakShort ? -1 : 0\n            revBodyLevel := revBreakLong ? revHHBodyTop : revBreakShort ? revLLBodyBottom : na\nbool revDivergencePriceConfirm = input.bool(true, \"NU/GU · iki mum kırılımıyla üç mum teyit\")\nvar int pendingNULAt=na\nvar float pendingNULBound=na\nbool pendingNULGo=false\nif barstate.isconfirmed\n    if revSide==1 or revSide!=nz(revSide[1],0)\n        pendingNULAt := na\n    else\n        if revArsiLongCandidate and not revArsiCandidate\n            pendingNULAt := bar_index\n            pendingNULBound := revMacdLongCandidateLow\n            if not na(revLL) and close>revLL\n                pendingNULGo := true\n                pendingNULAt := na\n        if not na(pendingNULAt)\n            if bar_index-pendingNULAt>3 or low<pendingNULBound\n                pendingNULAt := na\n            else if close>breakHigh\n                pendingNULGo := true\n                pendingNULAt := na\nvar int pendingNUSAt=na\nvar float pendingNUSBound=na\nbool pendingNUSGo=false\nif barstate.isconfirmed\n    if revSide==-1 or revSide!=nz(revSide[1],0)\n        pendingNUSAt := na\n    else\n        if revArsiCandidate and not revArsiLongCandidate\n            pendingNUSAt := bar_index\n            pendingNUSBound := revMacdCandidateHigh\n            if not na(revHH) and close<revHH\n                pendingNUSGo := true\n                pendingNUSAt := na\n        if not na(pendingNUSAt)\n            if bar_index-pendingNUSAt>3 or high>pendingNUSBound\n                pendingNUSAt := na\n            else if close<breakLow\n                pendingNUSGo := true\n                pendingNUSAt := na\nvar int pendingGULAt=na\nvar float pendingGULBound=na\nbool pendingGULGo=false\nif barstate.isconfirmed\n    if revSide==1 or revSide!=nz(revSide[1],0)\n        pendingGULAt := na\n    else\n        if hidLong and not hidShort and revHiddenEnabled\n            pendingGULAt := bar_index\n            pendingGULBound := hidLongLow\n            if not na(revLL) and close>revLL\n                pendingGULGo := true\n                pendingGULAt := na\n        if not na(pendingGULAt)\n            if bar_index-pendingGULAt>3 or low<pendingGULBound\n                pendingGULAt := na\n            else if close>breakHigh\n                pendingGULGo := true\n                pendingGULAt := na\nvar int pendingGUSAt=na\nvar float pendingGUSBound=na\nbool pendingGUSGo=false\nif barstate.isconfirmed\n    if revSide==-1 or revSide!=nz(revSide[1],0)\n        pendingGUSAt := na\n    else\n        if hidShort and not hidLong and revHiddenEnabled\n            pendingGUSAt := bar_index\n            pendingGUSBound := hidShortHigh\n            if not na(revHH) and close<revHH\n                pendingGUSGo := true\n                pendingGUSAt := na\n        if not na(pendingGUSAt)\n            if bar_index-pendingGUSAt>3 or high>pendingGUSBound\n                pendingGUSAt := na\n            else if close<breakLow\n                pendingGUSGo := true\n                pendingGUSAt := na\nif revDivergencePriceConfirm\n    revArsiLongCandidate := pendingNULGo\n    revArsiCandidate := pendingNUSGo\n    revMacdLongCandidateLow := pendingNULGo ? pendingNULBound : revMacdLongCandidateLow\n    revMacdCandidateHigh := pendingNUSGo ? pendingNUSBound : revMacdCandidateHigh\n    hidLong := pendingGULGo\n    hidShort := pendingGUSGo\nbool revMacdShort = revArsiCandidate and not revArsiLongCandidate and revSide!=-1 and not rbbMainLong and not rbbMainShort and not rbbFlipLong and not rbbFlipShort and not revBreakLong and not revBreakShort and not revBodyLong and not revBodyShort\nbool revMacdLong = revArsiLongCandidate and not revArsiCandidate and revSide!=1 and not rbbMainLong and not rbbMainShort and not rbbFlipLong and not rbbFlipShort and not revBreakLong and not revBreakShort and not revBodyLong and not revBodyShort\n// The third rule cannot override or cancel any already-confirmed primary reversal.\nbool revHiddenFallback = revHiddenEnabled and revMomentumScope and barstate.isconfirmed and not revMainLongSignal and not revMainShortSignal and not rbbFlipLong and not rbbFlipShort and not revBreakLong and not revBreakShort and not revBodyLong and not revBodyShort and not revMacdLong and not revMacdShort\nbool revHiddenLong = revHiddenFallback and hidLong and not hidShort and revSide!=1\nbool revHiddenShort = revHiddenFallback and hidShort and not hidLong and revSide!=-1\nif revMacdShort or revMacdLong or revHiddenLong or revHiddenShort\n    revSide := revMacdLong or revHiddenLong ? 1 : -1\n    revAt := bar_index\n    revFlipLevel := revHiddenLong ? (revDivergencePriceConfirm ? pendingGULBound : hidLongLow) : revHiddenShort ? (revDivergencePriceConfirm ? pendingGUSBound : hidShortHigh) : revMacdLong ? revMacdLongCandidateLow : revMacdCandidateHigh\n    revFavorable := revMacdLong ? high : low\n    revBodySide := 0\n    revBodyLevel := na\nbool rbbOutputLong = revMainLongSignal or rbbFlipLong or revBreakLong or revBodyLong or revMacdLong or revHiddenLong\nbool rbbOutputShort = revMainShortSignal or rbbFlipShort or revBreakShort or revBodyShort or revMacdShort or revHiddenShort\n\n// Position management is driven by closed candles; the original RBB/28/90 formula above is unchanged.\nint revPartialPct = input.int(75, \"İzleme kırılımında ara kâr %\", options=[0,25,50,75])\nbool revShowProtection = input.bool(true, \"REV-CZF stop ve ara kâr işaretleri\")\nvar int revManagedSide = 0\nvar int revManagedAt = na\nvar float revManagedEntry = na\nvar float revSignalBound = na\nvar float revTpStop = na\nvar bool revManagedArmed = false\nvar float revManagedStop = na\nvar float revManagedWatch = na\nvar bool revManagedPartial = false\nbool revAddLong = false\nbool revAddShort = false\nbool revPartialLong = false\nbool revPartialShort = false\nbool revProtectLong = false\nbool revProtectShort = false\nint revStopReverse = 0\nfloat revLineSell = not na(sellAt) ? breakLow : na\nfloat revLineBuy = not na(buyAt) ? breakHigh : na\n// The threshold for this candle is known before it opens.\nfloat drawLong = revManagedSide==1 and not na(revManagedWatch) and not revManagedPartial ? breakLow : revLineSell\nfloat drawShort = revManagedSide==-1 and not na(revManagedWatch) and not revManagedPartial ? breakHigh : revLineBuy\nbool revDelayEntry = input.bool(true, \"REV · sonraki tek mum renk teyidi\")\n// Outer candidate: hold existing managed direction until exact signal wick break.\nvar int strictSide=0\nvar int strictAt=na\nvar float strictH=na\nvar float strictL=na\nvar int strictCause=0\nbool strictReady=false\nif revDelayEntry and barstate.isconfirmed\n    int outSide=rbbOutputLong and not rbbOutputShort ? 1 : rbbOutputShort and not rbbOutputLong ? -1 : 0\n    if strictSide!=0 and outSide==-strictSide\n        strictSide := 0\n        strictAt := na\n    if strictSide!=0 and bar_index>strictAt\n        if bar_index-strictAt<=6 and (strictSide==1 and close>strictH or strictSide==-1 and close<strictL)\n            rbbOutputLong := strictSide==1\n            rbbOutputShort := strictSide==-1\n            strictReady := true\n            strictSide := 0\n            strictAt := na\n        else if bar_index-strictAt>=6\n            strictSide := 0\n            strictAt := na\n    if not strictReady and outSide!=0 and revManagedSide==-outSide and (outSide==-1 and not na(revHH) and close>revHH or outSide==1 and not na(revLL) and close<revLL)\n        if strictSide==0\n            strictSide := outSide\n            strictAt := bar_index\n            strictH := high\n            strictL := low\n            strictCause := outSide==1 ? (revHiddenLong ? 2 : revMacdLong ? 1 : 0) : (revHiddenShort ? 2 : revMacdShort ? 1 : 0)\n        rbbOutputLong := false\n        rbbOutputShort := false\n\nif barstate.isconfirmed\n    int revNext = rbbOutputLong and not rbbOutputShort ? 1 : rbbOutputShort and not rbbOutputLong ? -1 : 0\n    if revManagedSide!=0 and revManagedArmed\n        revManagedStop := not na(revTpStop) ? revTpStop : revManagedSide==1 ? revLL : revHH\n    if revManagedSide!=0 and not na(revManagedStop) and revManagedSide*(close-revManagedStop)<0\n        revProtectLong := revManagedSide==1\n        revProtectShort := revManagedSide==-1\n        revStopReverse := -revManagedSide\n        revNext := revStopReverse\n        revManagedSide := 0\n        revManagedArmed := false\n        revManagedStop := na\n        revManagedWatch := na\n    if revNext!=0 and revNext!=revManagedSide\n        revManagedSide := revNext\n        revManagedAt := bar_index\n        revManagedEntry := close*(1+revNext*0.0002)\n        revSignalBound := revNext==1 ? low : high\n        revTpStop := na\n        revManagedArmed := false\n        revManagedStop := na\n        revManagedWatch := na\n        revManagedPartial := false\n    if revManagedSide!=0 and bar_index>revManagedAt and revPartialPct>0 and not revManagedPartial\n        float revLine = revManagedSide==1 ? revLineSell : revLineBuy\n        float revTrail = revManagedSide==1 ? breakLow : breakHigh\n        if not na(revManagedWatch) and revManagedSide*(close-revTrail)<0\n            float revExit = close*(1-revManagedSide*0.0002)\n            float revNet = revManagedSide*(revExit/revManagedEntry-1)-0.0005*(1+revExit/revManagedEntry)\n            if revNet>0\n                revPartialLong := revManagedSide==1\n                revPartialShort := revManagedSide==-1\n                revManagedPartial := true\n                revTpStop := na(revTpStop) ? revSignalBound : revManagedSide==1 ? math.max(revTpStop,revSignalBound) : math.min(revTpStop,revSignalBound)\n                revManagedStop := revTpStop\n                revManagedArmed := true\n            revManagedWatch := na\n        else if not na(revManagedWatch)\n            revManagedWatch := revTrail\n        if not revManagedPartial and na(revManagedWatch) and not na(revLine) and revManagedSide*(close-revLine)>0\n            revManagedArmed := true\n            float revBound = not na(revTpStop) ? revTpStop : revManagedSide==1 ? revLL : revHH\n            revManagedStop := revBound\n            if not na(revBound) and revManagedSide*(close-revBound)<0\n                revProtectLong := revManagedSide==1\n                revProtectShort := revManagedSide==-1\n                revStopReverse := -revManagedSide\n                revManagedSide := revStopReverse\n                revManagedAt := bar_index\n                revManagedEntry := close*(1+revStopReverse*0.0002)\n                revSignalBound := revStopReverse==1 ? low : high\n                revTpStop := na\n                revManagedArmed := false\n                revManagedStop := na\n                revManagedWatch := na\n                revManagedPartial := false\n            else\n                revManagedWatch := revLine\n    // Do not reinitialize a reversal already accepted by the strategy on this candle.\n    if revStopReverse!=0 and revSide!=revStopReverse\n        revSide := revStopReverse\n        revAt := bar_index\n        revFlipLevel := revFavorable\n        revFavorable := revStopReverse==1 ? high : low\n        revBodySide := 0\n        revBodyLevel := na\nbool longSignal = revStopReverse!=0 ? revStopReverse==1 : rbbOutputLong and nz(revManagedSide[1],0)!=1\nbool shortSignal = revStopReverse!=0 ? revStopReverse==-1 : rbbOutputShort and nz(revManagedSide[1],0)!=-1\n// Opposite signal closes first; confirmed HH/LL selects the entry waiting rule.\nvar int revExecSide = 0\nvar int revExecPendingSide = 0\nvar int revExecPendingAt = na\nvar float revExecPendingHigh = na\nvar float revExecPendingLow = na\nvar bool revExecFallback = false\nvar bool revExecInside = false\nvar int revExecPendingCause = 0\nint revExecCause = 0\nvar bool revExecStarted = false\nvar int revExecAt = na\nvar float revExecPrice = na\nvar bool revExecPartial = false\nbool revEntryLong = false\nbool revEntryShort = false\nbool revExitLong = false\nbool revExitShort = false\nbool revExecTpLong = false\nbool revExecTpShort = false\nif barstate.isconfirmed\n    int revRawSide = longSignal and not shortSignal ? 1 : shortSignal and not longSignal ? -1 : 0\n    if revRawSide!=0\n        int revRawCause = strictReady ? strictCause : revRawSide==1 ? (revHiddenLong ? 2 : revMacdLong ? 1 : 0) : (revHiddenShort ? 2 : revMacdShort ? 1 : 0)\n        if revExecSide!=0 and revExecSide!=revRawSide\n            revExitLong := revExecSide==1\n            revExitShort := revExecSide==-1\n            revExecSide := 0\n            revExecPartial := false\n        if revExecSide==0\n            if not revExecStarted or strictReady or (revRawCause==2 and revStopReverse==0)\n                revExecSide := revRawSide\n                revExecStarted := true\n                revExecPendingSide := 0\n                revExecPendingAt := na\n                revEntryLong := revRawSide==1\n                revEntryShort := revRawSide==-1\n                revExecCause := revRawCause\n            else\n                revExecPendingSide := revRawSide\n                revExecPendingAt := bar_index\n                revExecPendingHigh := high\n                revExecPendingLow := low\n                revExecFallback := revRawSide==-1 and not na(revHH) and close>revHH or revRawSide==1 and not na(revLL) and close<revLL\n                revExecInside := revRawSide==-1 and not na(revHH) and close<revHH or revRawSide==1 and not na(revLL) and close>revLL\n                revExecPendingCause := revRawCause\n    if revExecSide==0 and revExecPendingSide!=0 and not na(revExecPendingAt) and bar_index>revExecPendingAt\n        if (bar_index-revExecPendingAt<=6 or revExecInside) and (((bar_index==revExecPendingAt+1 or revExecInside) and revExecPendingSide*(close-open)>0) or (revExecFallback and bar_index >= revExecPendingAt+2 and (revExecPendingSide==1 and close>revExecPendingHigh or revExecPendingSide==-1 and close<revExecPendingLow)))\n            revExecSide := revExecPendingSide\n            revEntryLong := revExecSide==1\n            revEntryShort := revExecSide==-1\n            revExecCause := revExecPendingCause\n            revExecPendingSide := 0\n            revExecPendingAt := na\n        else if bar_index-revExecPendingAt>=6 and revExecFallback or not revExecInside and not revExecFallback\n            revExecPendingSide := 0\n            revExecPendingAt := na\n    if revEntryLong or revEntryShort\n        revExecAt := bar_index\n        revExecPrice := close*(1+revExecSide*0.0002)\n        revExecPartial := false\n    if revExecSide!=0 and not na(revExecAt) and bar_index>revExecAt and not revExecPartial and (revExecSide==1 and revPartialLong or revExecSide==-1 and revPartialShort)\n        float revExecExit = close*(1-revExecSide*0.0002)\n        float revExecNet = revExecSide*(revExecExit/revExecPrice-1)-0.0005*(1+revExecExit/revExecPrice)\n        if revExecNet>0\n            revExecTpLong := revExecSide==1\n            revExecTpShort := revExecSide==-1\n            revExecPartial := true\nplot(revDelayEntry and (revEntryLong or revEntryShort) ? revExecCause : na,title=\"REV gerçek giriş nedeni\",display=display.none)\nbool revVisibleLong = revDelayEntry ? revEntryLong : longSignal\nbool revVisibleShort = revDelayEntry ? revEntryShort : shortSignal\nplotshape(not revDelayEntry and longSignal, title=\"Long etiketi\", text=\"LONG\", color=#2563EB, textcolor=color.white, style=shape.labelup, location=location.belowbar, size=size.tiny)\nplotshape(not revDelayEntry and shortSignal, title=\"Short etiketi\", text=\"SHORT\", color=#EA580C, textcolor=color.white, style=shape.labeldown, location=location.abovebar, size=size.tiny)\nplotshape(revDelayEntry and revEntryLong,title=\"REV giriş LONG\",text=\"LO\",color=#2563EB,textcolor=color.white,style=shape.labelup,location=location.belowbar,size=size.tiny)\nplotshape(revDelayEntry and revEntryShort,title=\"REV giriş SHORT\",text=\"SH\",color=#EA580C,textcolor=color.white,style=shape.labeldown,location=location.abovebar,size=size.tiny)\nplotshape(revDelayEntry and revExitLong,title=\"REV çıkış LONG\",text=\"S\",color=color.new(#2563EB,55),textcolor=color.white,style=shape.labelup,location=location.belowbar,size=size.tiny)\nplotshape(revDelayEntry and revExitShort,title=\"REV çıkış SHORT\",text=\"S\",color=color.new(#EA580C,55),textcolor=color.white,style=shape.labeldown,location=location.abovebar,size=size.tiny)\nplot(revDelayEntry and revExitLong ? 1 : revDelayEntry and revExitShort ? -1 : na,title=\"REV gerçek çıkış\",display=display.none)\nplotshape(revDivergencePriceConfirm and barstate.isconfirmed and pendingNULAt==bar_index and not longSignal and not shortSignal,title=\"REV NU aday LONG\",text=\"NU?\",color=color.new(#0D9488,52),textcolor=color.white,style=shape.labelup,location=location.belowbar,size=size.tiny)\nplotshape(revDivergencePriceConfirm and barstate.isconfirmed and pendingNUSAt==bar_index and not longSignal and not shortSignal,title=\"REV NU aday SHORT\",text=\"NU?\",color=color.new(#D97706,52),textcolor=color.white,style=shape.labeldown,location=location.abovebar,size=size.tiny)\nplotshape(revDivergencePriceConfirm and barstate.isconfirmed and pendingGULAt==bar_index and (na(pendingNULAt) or pendingNULAt!=bar_index) and not longSignal and not shortSignal,title=\"REV GU aday LONG\",text=\"GU?\",color=color.new(#7C3AED,52),textcolor=color.white,style=shape.labelup,location=location.belowbar,size=size.tiny)\nplotshape(revDivergencePriceConfirm and barstate.isconfirmed and pendingGUSAt==bar_index and (na(pendingNUSAt) or pendingNUSAt!=bar_index) and not longSignal and not shortSignal,title=\"REV GU aday SHORT\",text=\"GU?\",color=color.new(#7C3AED,52),textcolor=color.white,style=shape.labeldown,location=location.abovebar,size=size.tiny)\nfloat revMomentumScore = (longSignal and revMacdLongCandidate and revArsiLongCandidate and revActiveLongRbb) or (shortSignal and revMacdCandidate and revArsiCandidate and revActiveShortRbb) ? 98 : (longSignal and revMacdLongCandidate and revArsiLongCandidate) or (shortSignal and revMacdCandidate and revArsiCandidate) ? 97 : na\nplot(revMomentumScore,title=\"REV momentum güven puanı\",display=display.none)\nplot(revHiddenLong and longSignal ? 1 : revHiddenShort and shortSignal ? -1 : na,title=\"REV gizli ARSI yönü\",display=display.none)\nplotshape(longSignal and not revHiddenLong and (revMacdLong or revMomentumScore==98),title=\"REV NU LONG\",text=\"NU\",color=#0D9488,textcolor=color.white,style=shape.labelup,location=location.belowbar,size=size.small)\nplotshape(shortSignal and not revHiddenShort and (revMacdShort or revMomentumScore==98),title=\"REV NU SHORT\",text=\"NU\",color=#D97706,textcolor=color.white,style=shape.labeldown,location=location.abovebar,size=size.small)\nplotshape(revHiddenLong and longSignal,title=\"REV GU LONG\",text=\"GU\",color=#7C3AED,textcolor=color.white,style=shape.labelup,location=location.belowbar,size=size.small)\nplotshape(revHiddenShort and shortSignal,title=\"REV GU SHORT\",text=\"GU\",color=#7C3AED,textcolor=color.white,style=shape.labeldown,location=location.abovebar,size=size.small)\nif shortSignal\n    sellAt := na\nif longSignal\n    buyAt := na\nalertcondition(revVisibleLong, title=\"Long\", message=\"LONG | {{ticker}} | {{interval}} | Kapanış: {{close}}\")\nalertcondition(revVisibleShort, title=\"Short\", message=\"SHORT | {{ticker}} | {{interval}} | Kapanış: {{close}}\")\nplot(showWatch and (revManagedSide!=1 or longSignal and nz(revManagedSide[1],0)==-1) ? drawShort : na, title=\"Dip dönüşü izleme\", color=color.new(longColor, 20), linewidth=1, style=plot.style_stepline)\nplot(showWatch and (revManagedSide!=-1 or shortSignal and nz(revManagedSide[1],0)==1) ? drawLong : na, title=\"Tepe dönüşü izleme\", color=color.new(shortColor, 20), linewidth=1, style=plot.style_stepline)\nplot(revLineSell,title=\"REV trend başlangıcı long\",display=display.none)\nplot(revLineBuy,title=\"REV trend başlangıcı short\",display=display.none)\nplot(breakLow,title=\"REV iki mum altı\",display=display.none)\nplot(breakHigh,title=\"REV iki mum üstü\",display=display.none)\nplot(revHH,title=\"REV teyitli HH\",display=display.none)\nplot(revHH,title=\"REV HH stop seviyesi\",color=#DC2626,linewidth=1,style=plot.style_stepline,linestyle=plot.linestyle_dashed)\nplot(revLL,title=\"REV teyitli LL\",display=display.none)\nplot(revLL,title=\"REV LL stop seviyesi\",color=#059669,linewidth=1,style=plot.style_stepline,linestyle=plot.linestyle_dashed)\nplot(revShowProtection and revManagedSide!=0 ? revManagedStop : na,title=\"REV koruyucu stop\",color=color.new(#DC2626,10),style=plot.style_stepline,linewidth=1,display=display.none)\nplot(revShowProtection and revManagedSide!=0 ? revTpStop : na,title=\"REV TP1 sonrası stop\",color=#DC2626,linewidth=1,style=plot.style_stepline,linestyle=plot.linestyle_dashed)\nplotshape(revShowProtection and (revDelayEntry ? revExecTpLong : revPartialLong),title=\"REV ara kâr LONG\",text=\"TP1\",color=#0E7490,textcolor=color.white,style=shape.labeldown,location=location.abovebar,size=size.tiny)\nplotshape(revShowProtection and (revDelayEntry ? revExecTpShort : revPartialShort),title=\"REV ara kâr SHORT\",text=\"TP1\",color=#0E7490,textcolor=color.white,style=shape.labelup,location=location.belowbar,size=size.tiny)\nplotshape(revShowProtection and revProtectLong and (not revDelayEntry or revExitLong),title=\"REV koruyucu stop LONG\",text=\"STOP\",color=#DC2626,textcolor=color.white,style=shape.labeldown,location=location.abovebar,size=size.tiny)\nplotshape(revShowProtection and revProtectShort and (not revDelayEntry or revExitShort),title=\"REV koruyucu stop SHORT\",text=\"STOP\",color=#DC2626,textcolor=color.white,style=shape.labelup,location=location.belowbar,size=size.tiny)\nplotshape(revShowProtection and revAddLong,title=\"REV ekleme LONG\",text=\"EKLE\",color=#2563EB,textcolor=color.white,style=shape.labelup,location=location.belowbar,size=size.tiny)\nplotshape(revShowProtection and revAddShort,title=\"REV ekleme SHORT\",text=\"EKLE\",color=#EA580C,textcolor=color.white,style=shape.labeldown,location=location.abovebar,size=size.tiny)\n\nplot(revExecSide==revManagedSide ? revExecSide : 0,title=\"REV ekleme yönü\",display=display.none)\nplot(revExecSide==1 ? sellAt : revExecSide==-1 ? buyAt : na,title=\"REV ekleme başlangıcı\",display=display.none)\nplot(revExecSide==1 ? revLineSell : revExecSide==-1 ? revLineBuy : na,title=\"REV ekleme çizgisi\",display=display.none)\nplot(revExecSide==1 ? breakLow : revExecSide==-1 ? breakHigh : na,title=\"REV ekleme takip sınırı\",display=display.none)\n";

export const REV_VERSION=202612280050;
export function revCzfSignals(candles,inputs,tf,symbol){
  const bars=candles.map(b=>({t:b.openTime,closeTime:b.closeTime,o:b.open,h:b.high,l:b.low,c:b.close,v:b.volume,confirmed:true}));
  const out=PusulaPine.run(REV_SOURCE,bars,{inputs,tf,sym:symbol,compatV6:true,lastConfirmed:true});
  if(out.err)throw Error(out.err);
  const result=new Array(bars.length).fill(0);
  for(const a of out.alertConds){
    const side=a.title==='Long'?1:a.title==='Short'?2:0;
    for(const i of a.bars)result[i]|=side;
  }
  return result;
}
export function revCzfInputs(){
  const out=PusulaPine.run(REV_SOURCE,[{t:0,closeTime:3600000,o:100,h:101,l:99,c:100,v:1,confirmed:true}],{tf:'60',sym:'BTCUSDT.P',compatV6:true,lastConfirmed:true});
  if(out.err)throw Error(out.err);
  return out.inputs;
}

// Exact approved closed-candle execution events for the independent paper bot.
// This consumes the same compiled source as the chart and alerts, not a second
// implementation of reversal/confirmation logic.
export function revCzfEvents(candles,tf,symbol,{calendar=false,volumeFree=false}={}){
 if(volumeFree&&!calendar)throw Error('Hacimsiz mod yalnız tarihsel takvim mumları içindir.');
 const bars=candles.map(b=>({t:b.openTime,closeTime:b.closeTime,o:b.open,h:b.high,l:b.low,c:b.close,v:b.volume,confirmed:true}));
 for(let i=0;i<bars.length;i++){const b=bars[i];if(![b.t,b.closeTime,b.o,b.h,b.l,b.c,b.v].every(Number.isFinite)||!(b.closeTime>b.t&&b.l>0&&b.l<=Math.min(b.o,b.c)&&b.h>=Math.max(b.o,b.c)&&b.v>=0)||i&&(calendar?bars[i-1].closeTime>b.t:bars[i-1].closeTime!==b.t))throw Error('REV-CZF mum verisi eksik veya geçersiz.');}
 const out=PusulaPine.run(REV_SOURCE,bars,{inputs:{'REV · sonraki tek mum renk teyidi':true,'İzleme kırılımında ara kâr %':75,...(volumeFree?{'Hacim teyidi (önceki 3 mum ortalaması)':false,'1 Saat · Aşırı hacimli dönüş teyidi':false}:{})},tf,sym:symbol,compatV6:true,lastConfirmed:true});
 if(out.err)throw Error(out.err);
 const exits=out.plots.find(p=>p.title==='REV gerçek çıkış')?.v;
 if(!exits)throw Error('REV-CZF gerçek çıkış serisi bulunamadı.');
 const protection=out.plots.find(p=>p.title==='REV koruyucu stop')?.v||[];
 const get=title=>out.plots.find(p=>p.title===title)?.v||[];
 const side=get('REV ekleme yönü'),anchor=get('REV ekleme başlangıcı'),line=get('REV ekleme çizgisi'),trail=get('REV ekleme takip sınırı');
 const result=bars.map((b,i)=>({reentry:side[i]===1||side[i]===-1?{side:side[i],anchor:Number.isInteger(anchor[i])?bars[anchor[i]]?.t??null:null,line:Number.isFinite(line[i])?line[i]:null,trail:Number.isFinite(trail[i])?trail[i]:null}:null,at:b.closeTime,entry:0,exit:exits[i]===1?1:exits[i]===-1?-1:0,tp:0,price:b.c,low:b.l,high:b.h,nativeStop:Number.isFinite(protection[i])&&protection[i]>0?protection[i]:null}));
 for(const a of out.alertConds){const dir=a.title==='Long'?1:a.title==='Short'?-1:0;if(!dir)continue;for(const i of a.bars){if(result[i].entry&&result[i].entry!==dir)throw Error('Çelişkili REV-CZF girişleri.');result[i].entry=dir;}}
 for(const shape of out.shapes||[]){if(shape.text!=='TP1')continue;const e=result[shape.i];if(e)e.tp=1;}
 return result;
}
