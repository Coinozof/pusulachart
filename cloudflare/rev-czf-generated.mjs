// Frozen PusulaPine runtime and statically compiled REV-CZF release 202612231955. No eval or dynamic scripts.
function revFactory($){const {H,HX,na,nz,$unequal,$localAt,$localPut,$uf,$contextSource,$rememberSource,ta,math,array,box,line,color,plot,label,request,alertcondition,barstate}=$;const v_longColor=[],v_shortColor=[],v_showWatch=[],v_volumeSupport=[],v_repeatConfirm=[],v_hourConfirm=[],v_shockConfirm=[],v_structureConfirm=[],v_lateConfirm=[],v_qualityConfirm=[],v_researchConfirm=[],v_researchReject=[],v_researchRejectActive=[],v_researchActive=[],v_instantConfirm=[],v_rangeConfirm=[],v_qualityActive=[],v_instantActive=[],v_rangeActive=[],v_baseConfirm=[],v_lateActive=[],v_baseActive=[],v_structureActive=[],v_shockActive=[],v_tr=[],v_rangeAtr=[],v_priorAtr=[],v_priorHigh=[],v_priorLow=[],v_breakHigh=[],v_breakLow=[],v_repeatHigh=[],v_repeatLow=[],v_prevVol=[],v_volumeOK=[],v_buyAt=[],v_buyExtreme=[],v_buyLevel=[],v_buyAtr=[],v_sellAt=[],v_sellExtreme=[],v_sellLevel=[],v_sellAtr=[],v_lastBuy=[],v_lastSell=[],v_confirmedSide=[],v_confirmedExtreme=[],v_confirmedFailed=[],v_buyShock=[],v_sellShock=[],v_longException=[],v_shortException=[],v_shockSide=[],v_shockAt=[],v_buyAgeNow=[],v_sellAgeNow=[],v_baseTriggeredLong=[],v_baseTriggeredShort=[],v_rawLong=[],v_rawShort=[],v_longSignal=[],v_shortSignal=[],v_hourActive=[],v_bucketMs=[],v_hourMs=[],v_bucketAt=[],v_curBucket=[],v_curCount=[],v_bucketHi=[],v_bucketLo=[],v_lastBucketHi=[],v_lastBucketLo=[],v_prevBucketHi=[],v_prevBucketLo=[],v_olderBucketHi=[],v_olderBucketLo=[],v_lastBucketAt=[],v_prevBucketAt=[],v_olderBucketAt=[],v_fourDir=[],v_old12Hi=[],v_old12Lo=[],v_sixHi=[],v_sixLo=[],v_persistentDown=[],v_persistentUp=[],v_candleSpan=[],v_strongVolume=[],v_strongBullBody=[],v_strongBearBody=[],v_oldSixHi=[],v_oldSixLo=[],v_sixFalling=[],v_sixRising=[],v_validFour1=[],v_validFour2=[],v_fourLower1=[],v_fourHigher1=[],v_fourLower2=[],v_fourHigher2=[],v_shallowLong=[],v_shallowShort=[],v_staleLong=[],v_staleShort=[],v_doubleVolume=[],v_sixDown=[],v_sixUp=[],v_weakLateVol=[],v_baseBuyAt=[],v_baseBuyExt=[],v_baseBuyAtr=[],v_baseBuyRet=[],v_baseSellAt=[],v_baseSellExt=[],v_baseSellAtr=[],v_baseSellRet=[],v_baseLastLong=[],v_baseLastShort=[],v_baseVolume=[],v_retestVolume=[],v_buySweepNorm=[],v_sellSweepNorm=[],v_buyRecoveryNorm=[],v_sellRecoveryNorm=[],v_falling6=[],v_rising6=[],v_volRatio=[],v_buyClear4=[],v_sellClear4=[],v_buyBreak6=[],v_sellBreak6=[],v_weakBuyA=[],v_weakSellA=[],v_weakBuyB=[],v_weakSellB=[],v_high24=[],v_low24=[],v_priorVol3=[],v_prevSpan=[],v_rangeBuyAt=[],v_rangeBuyExt=[],v_rangeBuyAtr=[],v_rangeBuyBreakAt=[],v_rangeBuyBreakLevel=[],v_rangeBuyBreakAtr=[],v_rangeBuyBreakClose=[],v_rangeSellAt=[],v_rangeSellExt=[],v_rangeSellAtr=[],v_rangeSellBreakAt=[],v_rangeSellBreakLevel=[],v_rangeSellBreakAtr=[],v_rangeSellBreakClose=[],v_rangeLastLong=[],v_rangeLastShort=[],v_sixRange=[],v_olderSixRange=[],v_vol6=[],v_vol24=[],v_rangeImpulse=[],v_compression=[],v_auditBuyAge=[],v_auditSellAge=[],v_auditBuyExtreme=[],v_auditSellExtreme=[],v_auditBuyPrior=[],v_auditSellPrior=[],v_auditBuyLeg=[],v_auditSellLeg=[],v_auditLastLong=[],v_auditLastShort=[],v_auditVol=[],v_auditSpan=[],v_auditBuy=[],v_auditSell=[],v_stagedConfirm=[],v_stagedActive=[],v_stagedLow=[],v_stagedHigh=[],v_stagedBuyAt=[],v_stagedSellAt=[],v_stagedBuyHigh=[],v_stagedBuyLow=[],v_stagedSellHigh=[],v_stagedSellLow=[],v_stagedBuyReady=[],v_stagedSellReady=[],v_geometryConfirm=[],v_geometryActive=[],v_geoLeftLow=[],v_geoLeftHigh=[],v_geoPastCloseHigh=[],v_geoPastCloseLow=[],v_rightPivotConfirm=[],v_rightPivotActive=[],v_geoWaitBuy0=[],v_geoWaitBuy1=[],v_geoWaitBuy2=[],v_geoWaitSell0=[],v_geoWaitSell1=[],v_geoWaitSell2=[],v_rightBuyConfirmed=[],v_rightSellConfirmed=[],v_geoLong=[],v_geoShort=[],v_matureBuy=[],v_matureSell=[],v_anchorBuy0=[],v_anchorBuy1=[],v_anchorBuy2=[],v_anchorSell0=[],v_anchorSell1=[],v_anchorSell2=[],v_geoLow=[],v_geoHigh=[],v_geoBuy=[],v_geoSell=[],v_confirmBuy=[],v_confirmSell=[],v_followConfirm=[],v_followMin=[],v_followActive=[],v_rearmConfirm=[],v_rearmActive=[],v_rearmBuyStart=[],v_rearmSellStart=[],v_rearmBuyAt=[],v_rearmSellAt=[],v_rearmBuyExtreme=[],v_rearmSellExtreme=[],v_followBuy3=[],v_followBuy4=[],v_followBuy5=[],v_followSell3=[],v_followSell4=[],v_followSell5=[],v_lastFollowBuy=[],v_lastFollowSell=[],v_anyBuy=[],v_anySell=[],v_strongBuy=[],v_strongSell=[],v_followAnchorLow=[],v_followAnchorHigh=[],v_followLow=[],v_followHigh=[],v_buyAnchor=[],v_sellAnchor=[],v_afterHigh=[],v_afterLow=[],v_pendingLong4=[],v_pendingLong5=[],v_pendingLong6=[],v_pendingShort4=[],v_pendingShort5=[],v_pendingShort6=[],v_fireBuy=[],v_fireSell=[],v_pendingBuy=[],v_pendingSell=[],v_waitingLow=[],v_waitingHigh=[],v_intactBuy=[],v_intactSell=[],v_rebuyAge=[],v_resellAge=[],v_usedLongPivot=[],v_prevUsedLongPivot=[],v_usedShortPivot=[],v_prevUsedShortPivot=[],v_eligibleBuyNow=[],v_eligibleSellNow=[],v_chosenBuy=[],v_chosenSell=[],v_seenLow=[],v_seenHigh=[],v_seenBuy=[],v_seenSell=[],v_seenMax=[],v_seenMin=[],v_seenIndex=[],v_rbbMainEnabled=[],v_rbbMainConfirmBars=[],v_rbbPivotBars=[],v_rbbPivotShow=[],v_rbbMainShow=[],v_rbbMainBuyFill=[],v_rbbMainSellFill=[],v_rbbMainBoxLength=[],v_rbbMainBoxes=[],v_rbbMainTailBoxes=[],v_rbbMainBoxTops=[],v_rbbMainBoxBottoms=[],v_rbbMainBoxCreated=[],v_rbbMainPH=[],v_rbbMainPL=[],v_rbbMainLastPeak=[],v_rbbMainLastTrough=[],v_rbbMainUpAnchor=[],v_rbbMainDownAnchor=[],v_rbbMainUpZoneLow=[],v_rbbMainUpZoneHigh=[],v_rbbMainDownZoneHigh=[],v_rbbMainDownZoneLow=[],v_rbbMainUpBroke=[],v_rbbMainDownBroke=[],v_rbbMainShortOrigin=[],v_rbbMainLongOrigin=[],v_rbbMainShortAnchor=[],v_rbbMainLongAnchor=[],v_rbbMainLastShortAnchor=[],v_rbbMainLastLongAnchor=[],v_rbbMainShortExtreme=[],v_rbbMainLongExtreme=[],v_rbbMainShortBoundary=[],v_rbbMainShortZoneHigh=[],v_rbbMainLongBoundary=[],v_rbbMainLongZoneLow=[],v_rbbMainLong=[],v_rbbMainShort=[],v_rbbMainLongConfirmedOrigin=[],v_rbbMainShortConfirmedOrigin=[],v_rbbMainUpRunExtreme=[],v_rbbMainDownRunExtreme=[],v_rbbFlipAt=[],v_rbbFlipSide=[],v_rbbFlipTop=[],v_rbbFlipBottom=[],v_rbbFlipLong=[],v_rbbFlipShort=[],v_rbbUp=[],v_rbbDown=[],v_rbbPriorUp=[],v_rbbPriorDown=[],v_rbbNewShort=[],v_rbbNewLong=[],v_rbbPivotH=[],v_rbbPivotL=[],v_rbbHH=[],v_rbbLH=[],v_rbbEQH=[],v_rbbLL=[],v_rbbHL=[],v_rbbEQL=[],v_rbbFreshLong=[],v_rbbFreshShort=[],v_rbbFresh=[],v_rbbFreshTop=[],v_rbbFreshBottom=[],v_fTop=[],v_fBottom=[],v_fOverlap=[],v_fSide=[],v_rbbOutputLong=[],v_rbbOutputShort=[],v_tierEnabled=[],v_tierBoxes=[],v_tierActive=[],v_tierMedVol=[],v_tierSixHi=[],v_tierSixLo=[],v_tierStrongL=[],v_tierStrongS=[],v_tierDay=[],v_tierCount=[],v_tierDHi=[],v_tierDLo=[],v_tierPrevHi=[],v_tierPrevLo=[],v_tierDir=[],v_tierWeakL=[],v_tierWeakS=[],v_tierLastL=[],v_tierLastS=[],v_tierCrossL=[],v_tierCrossS=[],v_tierCrossLHi=[],v_tierCrossLLo=[],v_tierCrossSHi=[],v_tierCrossSLo=[],v_tierArmed=[],v_tierArmedSide=[],v_tierOBHi=[],v_tierOBLo=[],v_tierTouched=[],v_tierBox=[],v_tierRbbL=[],v_tierRbbS=[],v_tierDirectL=[],v_tierDirectS=[],v_tierRetestL=[],v_tierRetestS=[],v_tierD=[],v_oldLong=[],v_oldShort=[],v_invalidTier=[],v_tierNextDir=[];const $init={};let i=0;function f_f_rbbMainAddZone(l_anchor,l_zoneTop,l_zoneBottom,l_fill){var l_recent,l_overlap,l_zone,l_tail;var $rv2=NaN;if(array.size(v_rbbMainBoxes[i] ) > 0 ){for(let l_bx=(array.size(v_rbbMainBoxes[i] ) - 1 ),$e=(0 ),$s=Math.abs(1 )*(l_bx>$e?-1:1);$s>0?l_bx<=$e:$s<0&&l_bx>=$e;l_bx+=$s,$e=(0 )){l_recent=$.bar_index - array.get(v_rbbMainBoxCreated[i] , l_bx ) <= 120 ;l_overlap=l_zoneBottom <= array.get(v_rbbMainBoxTops[i] , l_bx ) && l_zoneTop >= array.get(v_rbbMainBoxBottoms[i] , l_bx ) ;if(l_recent && l_overlap ){box.delete(array.get(v_rbbMainBoxes[i] , l_bx ) ) ;box.delete(array.get(v_rbbMainTailBoxes[i] , l_bx ) ) ;}if(! l_recent || l_overlap ){array.remove(v_rbbMainTailBoxes[i] , l_bx ) ;array.remove(v_rbbMainBoxes[i] , l_bx ) ;array.remove(v_rbbMainBoxTops[i] , l_bx ) ;array.remove(v_rbbMainBoxBottoms[i] , l_bx ) ;array.remove(v_rbbMainBoxCreated[i] , l_bx ) ;}}}l_zone=box.new({__n:1,left:l_anchor , right:l_anchor + v_rbbMainBoxLength[i] , top:l_zoneTop , bottom:l_zoneBottom , extend:$.extend.none , border_color:NaN , border_width:0 , bgcolor:l_fill }) ;l_tail=box.new({__n:1,left:l_anchor + v_rbbMainBoxLength[i] , right:l_anchor + 144 , top:l_zoneTop , bottom:l_zoneBottom , extend:$.extend.none , border_color:NaN , border_width:0 , bgcolor:color.new(l_fill , 50 ) }) ;array.push(v_rbbMainBoxes[i] , l_zone ) ;array.push(v_rbbMainTailBoxes[i] , l_tail ) ;array.push(v_rbbMainBoxTops[i] , l_zoneTop ) ;array.push(v_rbbMainBoxBottoms[i] , l_zoneBottom ) ;return (array.push(v_rbbMainBoxCreated[i] , $.bar_index ) );}$.$u={f_rbbMainAddZone:f_f_rbbMainAddZone};return function($i){i=$i;if(i>0){v_rangeAtr[i]=v_rangeAtr[i-1];v_buyAt[i]=v_buyAt[i-1];v_buyExtreme[i]=v_buyExtreme[i-1];v_buyLevel[i]=v_buyLevel[i-1];v_buyAtr[i]=v_buyAtr[i-1];v_sellAt[i]=v_sellAt[i-1];v_sellExtreme[i]=v_sellExtreme[i-1];v_sellLevel[i]=v_sellLevel[i-1];v_sellAtr[i]=v_sellAtr[i-1];v_lastBuy[i]=v_lastBuy[i-1];v_lastSell[i]=v_lastSell[i-1];v_confirmedSide[i]=v_confirmedSide[i-1];v_confirmedExtreme[i]=v_confirmedExtreme[i-1];v_confirmedFailed[i]=v_confirmedFailed[i-1];v_buyShock[i]=v_buyShock[i-1];v_sellShock[i]=v_sellShock[i-1];v_shockSide[i]=v_shockSide[i-1];v_shockAt[i]=v_shockAt[i-1];v_curBucket[i]=v_curBucket[i-1];v_curCount[i]=v_curCount[i-1];v_bucketHi[i]=v_bucketHi[i-1];v_bucketLo[i]=v_bucketLo[i-1];v_lastBucketHi[i]=v_lastBucketHi[i-1];v_lastBucketLo[i]=v_lastBucketLo[i-1];v_prevBucketHi[i]=v_prevBucketHi[i-1];v_prevBucketLo[i]=v_prevBucketLo[i-1];v_olderBucketHi[i]=v_olderBucketHi[i-1];v_olderBucketLo[i]=v_olderBucketLo[i-1];v_lastBucketAt[i]=v_lastBucketAt[i-1];v_prevBucketAt[i]=v_prevBucketAt[i-1];v_olderBucketAt[i]=v_olderBucketAt[i-1];v_fourDir[i]=v_fourDir[i-1];v_baseBuyAt[i]=v_baseBuyAt[i-1];v_baseBuyExt[i]=v_baseBuyExt[i-1];v_baseBuyAtr[i]=v_baseBuyAtr[i-1];v_baseBuyRet[i]=v_baseBuyRet[i-1];v_baseSellAt[i]=v_baseSellAt[i-1];v_baseSellExt[i]=v_baseSellExt[i-1];v_baseSellAtr[i]=v_baseSellAtr[i-1];v_baseSellRet[i]=v_baseSellRet[i-1];v_baseLastLong[i]=v_baseLastLong[i-1];v_baseLastShort[i]=v_baseLastShort[i-1];v_rangeBuyAt[i]=v_rangeBuyAt[i-1];v_rangeBuyExt[i]=v_rangeBuyExt[i-1];v_rangeBuyAtr[i]=v_rangeBuyAtr[i-1];v_rangeBuyBreakAt[i]=v_rangeBuyBreakAt[i-1];v_rangeBuyBreakLevel[i]=v_rangeBuyBreakLevel[i-1];v_rangeBuyBreakAtr[i]=v_rangeBuyBreakAtr[i-1];v_rangeBuyBreakClose[i]=v_rangeBuyBreakClose[i-1];v_rangeSellAt[i]=v_rangeSellAt[i-1];v_rangeSellExt[i]=v_rangeSellExt[i-1];v_rangeSellAtr[i]=v_rangeSellAtr[i-1];v_rangeSellBreakAt[i]=v_rangeSellBreakAt[i-1];v_rangeSellBreakLevel[i]=v_rangeSellBreakLevel[i-1];v_rangeSellBreakAtr[i]=v_rangeSellBreakAtr[i-1];v_rangeSellBreakClose[i]=v_rangeSellBreakClose[i-1];v_rangeLastLong[i]=v_rangeLastLong[i-1];v_rangeLastShort[i]=v_rangeLastShort[i-1];v_auditLastLong[i]=v_auditLastLong[i-1];v_auditLastShort[i]=v_auditLastShort[i-1];v_stagedBuyAt[i]=v_stagedBuyAt[i-1];v_stagedSellAt[i]=v_stagedSellAt[i-1];v_stagedBuyHigh[i]=v_stagedBuyHigh[i-1];v_stagedBuyLow[i]=v_stagedBuyLow[i-1];v_stagedSellHigh[i]=v_stagedSellHigh[i-1];v_stagedSellLow[i]=v_stagedSellLow[i-1];v_rearmBuyStart[i]=v_rearmBuyStart[i-1];v_rearmSellStart[i]=v_rearmSellStart[i-1];v_rearmBuyAt[i]=v_rearmBuyAt[i-1];v_rearmSellAt[i]=v_rearmSellAt[i-1];v_rearmBuyExtreme[i]=v_rearmBuyExtreme[i-1];v_rearmSellExtreme[i]=v_rearmSellExtreme[i-1];v_lastFollowBuy[i]=v_lastFollowBuy[i-1];v_lastFollowSell[i]=v_lastFollowSell[i-1];v_usedLongPivot[i]=v_usedLongPivot[i-1];v_prevUsedLongPivot[i]=v_prevUsedLongPivot[i-1];v_usedShortPivot[i]=v_usedShortPivot[i-1];v_prevUsedShortPivot[i]=v_prevUsedShortPivot[i-1];v_rbbMainBoxes[i]=v_rbbMainBoxes[i-1];v_rbbMainTailBoxes[i]=v_rbbMainTailBoxes[i-1];v_rbbMainBoxTops[i]=v_rbbMainBoxTops[i-1];v_rbbMainBoxBottoms[i]=v_rbbMainBoxBottoms[i-1];v_rbbMainBoxCreated[i]=v_rbbMainBoxCreated[i-1];v_rbbMainLastPeak[i]=v_rbbMainLastPeak[i-1];v_rbbMainLastTrough[i]=v_rbbMainLastTrough[i-1];v_rbbMainUpAnchor[i]=v_rbbMainUpAnchor[i-1];v_rbbMainDownAnchor[i]=v_rbbMainDownAnchor[i-1];v_rbbMainUpZoneLow[i]=v_rbbMainUpZoneLow[i-1];v_rbbMainUpZoneHigh[i]=v_rbbMainUpZoneHigh[i-1];v_rbbMainDownZoneHigh[i]=v_rbbMainDownZoneHigh[i-1];v_rbbMainDownZoneLow[i]=v_rbbMainDownZoneLow[i-1];v_rbbMainUpBroke[i]=v_rbbMainUpBroke[i-1];v_rbbMainDownBroke[i]=v_rbbMainDownBroke[i-1];v_rbbMainShortOrigin[i]=v_rbbMainShortOrigin[i-1];v_rbbMainLongOrigin[i]=v_rbbMainLongOrigin[i-1];v_rbbMainShortAnchor[i]=v_rbbMainShortAnchor[i-1];v_rbbMainLongAnchor[i]=v_rbbMainLongAnchor[i-1];v_rbbMainLastShortAnchor[i]=v_rbbMainLastShortAnchor[i-1];v_rbbMainLastLongAnchor[i]=v_rbbMainLastLongAnchor[i-1];v_rbbMainShortExtreme[i]=v_rbbMainShortExtreme[i-1];v_rbbMainLongExtreme[i]=v_rbbMainLongExtreme[i-1];v_rbbMainShortBoundary[i]=v_rbbMainShortBoundary[i-1];v_rbbMainShortZoneHigh[i]=v_rbbMainShortZoneHigh[i-1];v_rbbMainLongBoundary[i]=v_rbbMainLongBoundary[i-1];v_rbbMainLongZoneLow[i]=v_rbbMainLongZoneLow[i-1];v_rbbMainUpRunExtreme[i]=v_rbbMainUpRunExtreme[i-1];v_rbbMainDownRunExtreme[i]=v_rbbMainDownRunExtreme[i-1];v_rbbFlipAt[i]=v_rbbFlipAt[i-1];v_rbbFlipSide[i]=v_rbbFlipSide[i-1];v_rbbFlipTop[i]=v_rbbFlipTop[i-1];v_rbbFlipBottom[i]=v_rbbFlipBottom[i-1];v_tierDay[i]=v_tierDay[i-1];v_tierCount[i]=v_tierCount[i-1];v_tierDHi[i]=v_tierDHi[i-1];v_tierDLo[i]=v_tierDLo[i-1];v_tierPrevHi[i]=v_tierPrevHi[i-1];v_tierPrevLo[i]=v_tierPrevLo[i-1];v_tierDir[i]=v_tierDir[i-1];v_tierWeakL[i]=v_tierWeakL[i-1];v_tierWeakS[i]=v_tierWeakS[i-1];v_tierLastL[i]=v_tierLastL[i-1];v_tierLastS[i]=v_tierLastS[i-1];v_tierCrossL[i]=v_tierCrossL[i-1];v_tierCrossS[i]=v_tierCrossS[i-1];v_tierCrossLHi[i]=v_tierCrossLHi[i-1];v_tierCrossLLo[i]=v_tierCrossLLo[i-1];v_tierCrossSHi[i]=v_tierCrossSHi[i-1];v_tierCrossSLo[i]=v_tierCrossSLo[i-1];v_tierArmed[i]=v_tierArmed[i-1];v_tierArmedSide[i]=v_tierArmedSide[i-1];v_tierOBHi[i]=v_tierOBHi[i-1];v_tierOBLo[i]=v_tierOBLo[i-1];v_tierTouched[i]=v_tierTouched[i-1];v_tierBox[i]=v_tierBox[i-1];}$.indicator("REV-CZF" , {__n:1,shorttitle:"REV-CZF" , overlay:true , max_boxes_count:200 , pc_keep_rbb_history:true }) ;v_longColor[i]=$.input.color(1,color.teal , "Long rengi" ) ;v_shortColor[i]=$.input.color(2,color.purple , "Short rengi" ) ;v_showWatch[i]=$.input.bool(3,true , "Dönüş izleme seviyesi" ) ;v_volumeSupport[i]=$.input.bool(4,true , "Hacim teyidi (önceki 3 mum ortalaması)" ) ;v_repeatConfirm[i]=$.input.bool(5,true , "Başarısız dönüşte yeniden yapı teyidi" ) ;v_hourConfirm[i]=$.input.bool(6,true , "1 Saat · Güçlü karşı trend teyidi" ) ;v_shockConfirm[i]=$.input.bool(7,true , "1 Saat · Aşırı hacimli dönüş teyidi" ) ;v_structureConfirm[i]=$.input.bool(8,true , "1 Saat · Sığ ve gecikmiş dönüş teyidi" ) ;v_lateConfirm[i]=$.input.bool(9,true , "1 Saat · Zayıf son teyit filtresi" ) ;v_qualityConfirm[i]=$.input.bool(10,true , "1 Saat · Karşı trend zayıf yapı filtresi" ) ;v_researchConfirm[i]=$.input.bool(11,true , "1 Saat · İki yıllık güçlü dönüş teyidi" ) ;v_researchReject[i]=$.input.bool(12,true , "1 Saat · İki yıllık zayıf dönüş filtresi" ) ;v_researchRejectActive[i]=v_researchReject[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_researchActive[i]=v_researchConfirm[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_instantConfirm[i]=$.input.bool(13,true , "1 Saat · Sert iki mum dönüşü" ) ;v_rangeConfirm[i]=$.input.bool(14,false , "1 Saat · Sıkışma sonrası kırılım (deneysel)" ) ;v_qualityActive[i]=v_qualityConfirm[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_instantActive[i]=v_instantConfirm[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_rangeActive[i]=v_rangeConfirm[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_baseConfirm[i]=$.input.bool(15,true , "1 Saat · Çift dip/tepe taban dönüşü" ) ;v_lateActive[i]=v_lateConfirm[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_baseActive[i]=v_baseConfirm[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_structureActive[i]=v_structureConfirm[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_shockActive[i]=v_shockConfirm[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_tr[i]=math.max($.high - $.low , math.max(math.abs($.high - nz(H("close",(1 )) , $.open ) ) , math.abs($.low - nz(H("close",(1 )) , $.open ) ) ) ) ;if(i===0){v_rangeAtr[i]=NaN ;}v_rangeAtr[i]=na(v_rangeAtr[i-(1 )] ) ? v_tr[i] : (13 * v_rangeAtr[i-(1 )] + v_tr[i] ) / 14 ;v_priorAtr[i]=v_rangeAtr[i-(1 )] ;v_priorHigh[i]=ta.highest(16,H("high",(1 )) , 12 ) ;v_priorLow[i]=ta.lowest(17,H("low",(1 )) , 12 ) ;v_breakHigh[i]=ta.highest(18,H("high",(1 )) , 2 ) ;v_breakLow[i]=ta.lowest(19,H("low",(1 )) , 2 ) ;v_repeatHigh[i]=ta.highest(20,H("high",(1 )) , 3 ) ;v_repeatLow[i]=ta.lowest(21,H("low",(1 )) , 3 ) ;v_prevVol[i]=ta.sma(22,H("volume",(1 )) , 3 ) ;v_volumeOK[i]=! v_volumeSupport[i] || (! na(v_prevVol[i] ) && v_prevVol[i] > 0 && $.volume >= v_prevVol[i] ) ;if(i===0){v_buyAt[i]=NaN ;}if(i===0){v_buyExtreme[i]=NaN ;}if(i===0){v_buyLevel[i]=NaN ;}if(i===0){v_buyAtr[i]=NaN ;}if(i===0){v_sellAt[i]=NaN ;}if(i===0){v_sellExtreme[i]=NaN ;}if(i===0){v_sellLevel[i]=NaN ;}if(i===0){v_sellAtr[i]=NaN ;}if(i===0){v_lastBuy[i]=NaN ;}if(i===0){v_lastSell[i]=NaN ;}if(i===0){v_confirmedSide[i]=0 ;}if(i===0){v_confirmedExtreme[i]=NaN ;}if(i===0){v_confirmedFailed[i]=false ;}if(i===0){v_buyShock[i]=false ;}if(i===0){v_sellShock[i]=false ;}v_longException[i]=false ;v_shortException[i]=false ;if(i===0){v_shockSide[i]=0 ;}if(i===0){v_shockAt[i]=NaN ;}v_buyAgeNow[i]=0 ;v_sellAgeNow[i]=0 ;v_baseTriggeredLong[i]=false ;v_baseTriggeredShort[i]=false ;v_rawLong[i]=false ;v_rawShort[i]=false ;v_longSignal[i]=false ;v_shortSignal[i]=false ;if(barstate.isconfirmed && $.bar_index >= 20 && ! na(v_priorAtr[i] ) && v_priorAtr[i] > 0 ){if($.low < v_priorLow[i] && v_priorHigh[i] - $.low >= 3 * v_priorAtr[i] ){v_buyAt[i]=$.bar_index ;v_buyExtreme[i]=$.low ;v_buyLevel[i]=v_priorLow[i] ;v_buyAtr[i]=v_priorAtr[i] ;v_buyShock[i]=v_shockActive[i] && ! na(v_prevVol[i] ) && v_prevVol[i] > 0 && $.volume >= 4 * v_prevVol[i] && $.high - $.low >= 1.5 * v_priorAtr[i] && $.close > v_buyLevel[i] && $.close > $.open ;}if($.high > v_priorHigh[i] && $.high - v_priorLow[i] >= 3 * v_priorAtr[i] ){v_sellAt[i]=$.bar_index ;v_sellExtreme[i]=$.high ;v_sellLevel[i]=v_priorHigh[i] ;v_sellAtr[i]=v_priorAtr[i] ;v_sellShock[i]=v_shockActive[i] && ! na(v_prevVol[i] ) && v_prevVol[i] > 0 && $.volume >= 4 * v_prevVol[i] && $.high - $.low >= 1.5 * v_priorAtr[i] && $.close < v_sellLevel[i] && $.close < $.open ;}v_longException[i]=v_shockActive[i] && v_buyShock[i] && ! na(v_buyAt[i] ) && $.bar_index - v_buyAt[i] <= 3 && ($.close - $.open ) / math.max($.high - $.low , 0.000000001 ) >= 0.5 ;v_shortException[i]=v_shockActive[i] && v_sellShock[i] && ! na(v_sellAt[i] ) && $.bar_index - v_sellAt[i] <= 3 && ($.open - $.close ) / math.max($.high - $.low , 0.000000001 ) >= 0.5 ;if(! na(v_buyAt[i] ) ){if($.bar_index - v_buyAt[i] > 6 ){v_buyAt[i]=NaN ;}else if($.close > v_buyLevel[i] && $.close > v_breakHigh[i] && $.close - v_buyExtreme[i] >= 0.75 * v_buyAtr[i] && (v_volumeOK[i] || v_longException[i] ) && (na(v_lastBuy[i] ) || $.bar_index - v_lastBuy[i] > 6 ) ){v_buyAgeNow[i]=$.bar_index - v_buyAt[i] ;v_rawLong[i]=true ;v_lastBuy[i]=$.bar_index ;v_buyAt[i]=NaN ;}}if(! na(v_sellAt[i] ) ){if($.bar_index - v_sellAt[i] > 6 ){v_sellAt[i]=NaN ;}else if($.close < v_sellLevel[i] && $.close < v_breakLow[i] && v_sellExtreme[i] - $.close >= 0.75 * v_sellAtr[i] && (v_volumeOK[i] || v_shortException[i] ) && (na(v_lastSell[i] ) || $.bar_index - v_lastSell[i] > 6 ) ){v_sellAgeNow[i]=$.bar_index - v_sellAt[i] ;v_rawShort[i]=true ;v_lastSell[i]=$.bar_index ;v_sellAt[i]=NaN ;}}if(v_confirmedSide[i] == 1 && $.close < v_confirmedExtreme[i] ){v_confirmedFailed[i]=true ;}if(v_confirmedSide[i] == - 1 && $.close > v_confirmedExtreme[i] ){v_confirmedFailed[i]=true ;}if(v_rawLong[i] && (! v_repeatConfirm[i] || $unequal(v_confirmedSide[i],1) || ! v_confirmedFailed[i] || $.close > v_repeatHigh[i] ) ){v_longSignal[i]=true ;v_confirmedSide[i]=1 ;v_confirmedExtreme[i]=v_buyExtreme[i] ;v_confirmedFailed[i]=false ;}if(v_rawShort[i] && (! v_repeatConfirm[i] || $unequal(v_confirmedSide[i],- 1) || ! v_confirmedFailed[i] || $.close < v_repeatLow[i] ) ){v_shortSignal[i]=true ;v_confirmedSide[i]=- 1 ;v_confirmedExtreme[i]=v_sellExtreme[i] ;v_confirmedFailed[i]=false ;}}v_hourActive[i]=v_hourConfirm[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_bucketMs[i]=14400000 ;v_hourMs[i]=3600000 ;v_bucketAt[i]=$.int(math.floor($.time / v_bucketMs[i] ) ) * v_bucketMs[i] ;if(i===0){v_curBucket[i]=NaN ;}if(i===0){v_curCount[i]=0 ;}if(i===0){v_bucketHi[i]=NaN ;}if(i===0){v_bucketLo[i]=NaN ;}if(i===0){v_lastBucketHi[i]=NaN ;}if(i===0){v_lastBucketLo[i]=NaN ;}if(i===0){v_prevBucketHi[i]=NaN ;}if(i===0){v_prevBucketLo[i]=NaN ;}if(i===0){v_olderBucketHi[i]=NaN ;}if(i===0){v_olderBucketLo[i]=NaN ;}if(i===0){v_lastBucketAt[i]=NaN ;}if(i===0){v_prevBucketAt[i]=NaN ;}if(i===0){v_olderBucketAt[i]=NaN ;}if(i===0){v_fourDir[i]=0 ;}if(barstate.isconfirmed && (v_hourActive[i] || v_structureActive[i] || v_lateActive[i] || v_qualityActive[i] || v_rangeActive[i] ) ){if(na(v_curBucket[i] ) || $unequal(v_bucketAt[i],v_curBucket[i]) ){if(v_curCount[i] == 4 && ! na(v_curBucket[i] ) && v_bucketAt[i] == v_curBucket[i] + v_bucketMs[i] ){if(! na(v_lastBucketHi[i] ) && v_bucketHi[i] < v_lastBucketHi[i] && v_bucketLo[i] < v_lastBucketLo[i] ){v_fourDir[i]=- 1 ;}if(! na(v_lastBucketHi[i] ) && v_bucketHi[i] > v_lastBucketHi[i] && v_bucketLo[i] > v_lastBucketLo[i] ){v_fourDir[i]=1 ;}v_olderBucketHi[i]=v_prevBucketHi[i] ;v_olderBucketLo[i]=v_prevBucketLo[i] ;v_olderBucketAt[i]=v_prevBucketAt[i] ;v_prevBucketHi[i]=v_lastBucketHi[i] ;v_prevBucketLo[i]=v_lastBucketLo[i] ;v_prevBucketAt[i]=v_lastBucketAt[i] ;v_lastBucketAt[i]=v_curBucket[i] ;v_lastBucketHi[i]=v_bucketHi[i] ;v_lastBucketLo[i]=v_bucketLo[i] ;}v_curBucket[i]=v_bucketAt[i] ;v_curCount[i]=0 ;v_bucketHi[i]=$.high ;v_bucketLo[i]=$.low ;}if($.time == v_curBucket[i] + v_curCount[i] * v_hourMs[i] ){v_curCount[i]=v_curCount[i]+(1 );v_bucketHi[i]=math.max(v_bucketHi[i] , $.high ) ;v_bucketLo[i]=math.min(v_bucketLo[i] , $.low ) ;}}v_old12Hi[i]=ta.highest(23,H("high",(13 )) , 12 ) ;v_old12Lo[i]=ta.lowest(24,H("low",(13 )) , 12 ) ;v_sixHi[i]=ta.highest(25,H("high",(1 )) , 6 ) ;v_sixLo[i]=ta.lowest(26,H("low",(1 )) , 6 ) ;v_persistentDown[i]=v_priorHigh[i] < v_old12Hi[i] && v_priorLow[i] < v_old12Lo[i] ;v_persistentUp[i]=v_priorHigh[i] > v_old12Hi[i] && v_priorLow[i] > v_old12Lo[i] ;v_candleSpan[i]=math.max($.high - $.low , 0.000000001 ) ;v_strongVolume[i]=! na(v_prevVol[i] ) && v_prevVol[i] > 0 && $.volume >= 1.25 * v_prevVol[i] ;v_strongBullBody[i]=($.close - $.open ) / v_candleSpan[i] >= 0.65 ;v_strongBearBody[i]=($.open - $.close ) / v_candleSpan[i] >= 0.65 ;if(v_hourActive[i] && barstate.isconfirmed ){if(v_longSignal[i] && v_fourDir[i] == - 1 && v_persistentDown[i] && $.close <= v_sixHi[i] && ! v_strongVolume[i] && ! v_strongBullBody[i] && ! v_longException[i] ){v_longSignal[i]=false ;}if(v_shortSignal[i] && v_fourDir[i] == 1 && v_persistentUp[i] && $.close >= v_sixLo[i] && ! v_strongVolume[i] && ! v_strongBearBody[i] && ! v_shortException[i] ){v_shortSignal[i]=false ;}}if(v_shockActive[i] && barstate.isconfirmed ){if(v_longSignal[i] ){if(v_shockSide[i] == - 1 && ! na(v_shockAt[i] ) && $.bar_index - v_shockAt[i] <= 48 ){if($.close <= v_sixHi[i] ){v_longSignal[i]=false ;}else{v_shockSide[i]=0 ;}}if(v_longSignal[i] && v_buyShock[i] ){v_shockSide[i]=1 ;v_shockAt[i]=$.bar_index ;}}if(v_shortSignal[i] ){if(v_shockSide[i] == 1 && ! na(v_shockAt[i] ) && $.bar_index - v_shockAt[i] <= 48 ){if($.close >= v_sixLo[i] ){v_shortSignal[i]=false ;}else{v_shockSide[i]=0 ;}}if(v_shortSignal[i] && v_sellShock[i] ){v_shockSide[i]=- 1 ;v_shockAt[i]=$.bar_index ;}}}v_oldSixHi[i]=ta.highest(27,H("high",(7 )) , 6 ) ;v_oldSixLo[i]=ta.lowest(28,H("low",(7 )) , 6 ) ;v_sixFalling[i]=v_oldSixHi[i] - v_sixHi[i] >= 0.4 * v_priorAtr[i] && v_oldSixLo[i] - v_sixLo[i] >= 0.4 * v_priorAtr[i] ;v_sixRising[i]=v_sixHi[i] - v_oldSixHi[i] >= 0.4 * v_priorAtr[i] && v_sixLo[i] - v_oldSixLo[i] >= 0.4 * v_priorAtr[i] ;v_validFour1[i]=! na(v_lastBucketAt[i] ) && ! na(v_prevBucketAt[i] ) && v_lastBucketAt[i] - v_prevBucketAt[i] == v_bucketMs[i] && v_bucketAt[i] - v_lastBucketAt[i] == v_bucketMs[i] ;v_validFour2[i]=v_validFour1[i] && ! na(v_olderBucketAt[i] ) && v_prevBucketAt[i] - v_olderBucketAt[i] == v_bucketMs[i] ;v_fourLower1[i]=v_validFour1[i] && v_lastBucketHi[i] < v_prevBucketHi[i] ;v_fourHigher1[i]=v_validFour1[i] && v_lastBucketLo[i] > v_prevBucketLo[i] ;v_fourLower2[i]=v_validFour2[i] && v_fourLower1[i] && v_prevBucketHi[i] < v_olderBucketHi[i] ;v_fourHigher2[i]=v_validFour2[i] && v_fourHigher1[i] && v_prevBucketLo[i] > v_olderBucketLo[i] ;v_shallowLong[i]=! na(v_buyAtr[i] ) && v_buyAtr[i] > 0 && (v_buyLevel[i] - v_buyExtreme[i] ) / v_buyAtr[i] < 0.25 && v_buyAgeNow[i] >= 1 && v_fourLower2[i] ;v_shallowShort[i]=! na(v_sellAtr[i] ) && v_sellAtr[i] > 0 && (v_sellExtreme[i] - v_sellLevel[i] ) / v_sellAtr[i] < 0.25 && v_sellAgeNow[i] >= 1 && v_fourHigher2[i] ;v_staleLong[i]=v_buyAgeNow[i] >= 6 && v_fourLower1[i] ;v_staleShort[i]=v_sellAgeNow[i] >= 6 && v_fourHigher1[i] ;v_doubleVolume[i]=! na(v_prevVol[i] ) && v_prevVol[i] > 0 && $.volume >= 2 * v_prevVol[i] ;if(v_structureActive[i] && barstate.isconfirmed && ! na(v_priorAtr[i] ) && v_priorAtr[i] > 0 ){if(v_longSignal[i] && v_fourDir[i] == - 1 && v_sixFalling[i] && $.close <= v_sixHi[i] && ! v_longException[i] && $.close < v_lastBucketHi[i] + 0.1 * v_priorAtr[i] && ! v_doubleVolume[i] && $.close - v_buyExtreme[i] < 3 * v_buyAtr[i] && (v_shallowLong[i] || v_staleLong[i] ) ){v_longSignal[i]=false ;}if(v_shortSignal[i] && v_fourDir[i] == 1 && v_sixRising[i] && $.close >= v_sixLo[i] && ! v_shortException[i] && $.close > v_lastBucketLo[i] - 0.1 * v_priorAtr[i] && ! v_doubleVolume[i] && v_sellExtreme[i] - $.close < 3 * v_sellAtr[i] && (v_shallowShort[i] || v_staleShort[i] ) ){v_shortSignal[i]=false ;}}v_sixDown[i]=v_sixHi[i] < v_oldSixHi[i] && v_sixLo[i] < v_oldSixLo[i] ;v_sixUp[i]=v_sixHi[i] > v_oldSixHi[i] && v_sixLo[i] > v_oldSixLo[i] ;v_weakLateVol[i]=! na(v_prevVol[i] ) && v_prevVol[i] > 0 && $.volume < 1.2 * v_prevVol[i] ;if(v_lateActive[i] && barstate.isconfirmed && ! na(v_priorAtr[i] ) && v_priorAtr[i] > 0 ){if(v_longSignal[i] && v_fourDir[i] == - 1 && v_sixDown[i] && $.close <= v_sixHi[i] && ! v_longException[i] && v_buyAgeNow[i] >= 5 && $.close - v_buyExtreme[i] < 2.5 * v_buyAtr[i] && $.close < v_lastBucketHi[i] + 0.25 * v_priorAtr[i] && v_weakLateVol[i] ){v_longSignal[i]=false ;}if(v_shortSignal[i] && v_fourDir[i] == 1 && v_sixUp[i] && $.close >= v_sixLo[i] && ! v_shortException[i] && v_sellAgeNow[i] >= 5 && v_sellExtreme[i] - $.close < 2.5 * v_sellAtr[i] && $.close > v_lastBucketLo[i] - 0.25 * v_priorAtr[i] && v_weakLateVol[i] ){v_shortSignal[i]=false ;}}if(i===0){v_baseBuyAt[i]=NaN ;}if(i===0){v_baseBuyExt[i]=NaN ;}if(i===0){v_baseBuyAtr[i]=NaN ;}if(i===0){v_baseBuyRet[i]=NaN ;}if(i===0){v_baseSellAt[i]=NaN ;}if(i===0){v_baseSellExt[i]=NaN ;}if(i===0){v_baseSellAtr[i]=NaN ;}if(i===0){v_baseSellRet[i]=NaN ;}if(i===0){v_baseLastLong[i]=NaN ;}if(i===0){v_baseLastShort[i]=NaN ;}v_baseVolume[i]=! na(v_prevVol[i] ) && v_prevVol[i] > 0 && $.volume >= 2 * v_prevVol[i] ;v_retestVolume[i]=! na(v_prevVol[i] ) && v_prevVol[i] > 0 && $.volume >= 3 * v_prevVol[i] ;if(v_baseActive[i] && barstate.isconfirmed && $.bar_index >= 72 && ! na(v_priorAtr[i] ) && v_priorAtr[i] > 0 ){if(! na(H("time",(1 )) ) && $.time - H("time",(1 )) != v_hourMs[i] ){v_baseBuyAt[i]=NaN ;v_baseSellAt[i]=NaN ;v_baseBuyRet[i]=NaN ;v_baseSellRet[i]=NaN ;}if(! na(v_baseBuyAt[i] ) && ($.bar_index - v_baseBuyAt[i] > 84 || $.low < v_baseBuyExt[i] ) ){v_baseBuyAt[i]=NaN ;v_baseBuyRet[i]=NaN ;}if(! na(v_baseSellAt[i] ) && ($.bar_index - v_baseSellAt[i] > 84 || $.high > v_baseSellExt[i] ) ){v_baseSellAt[i]=NaN ;v_baseSellRet[i]=NaN ;}if(na(v_baseBuyAt[i] ) && $.low < v_priorLow[i] && v_priorHigh[i] - $.low >= 5 * v_priorAtr[i] ){v_baseBuyAt[i]=$.bar_index ;v_baseBuyExt[i]=$.low ;v_baseBuyAtr[i]=v_priorAtr[i] ;v_baseBuyRet[i]=NaN ;}if(na(v_baseSellAt[i] ) && $.high > v_priorHigh[i] && $.high - v_priorLow[i] >= 5 * v_priorAtr[i] ){v_baseSellAt[i]=$.bar_index ;v_baseSellExt[i]=$.high ;v_baseSellAtr[i]=v_priorAtr[i] ;v_baseSellRet[i]=NaN ;}if(! na(v_baseBuyAt[i] ) ){if(v_longSignal[i] ){v_baseBuyAt[i]=NaN ;v_baseBuyRet[i]=NaN ;v_baseLastLong[i]=$.bar_index ;}else{if($.bar_index - v_baseBuyAt[i] >= 8 && $.bar_index - v_baseBuyAt[i] <= 36 && $.low < v_sixLo[i] && $.low - v_baseBuyExt[i] <= 0.75 * v_baseBuyAtr[i] && v_retestVolume[i] && $.high - $.low >= 1.25 * v_priorAtr[i] ){v_baseBuyRet[i]=$.bar_index ;}if(! na(v_baseBuyRet[i] ) && $.bar_index - v_baseBuyRet[i] >= 6 && $.bar_index - v_baseBuyRet[i] <= 48 && $.close - v_sixHi[i] >= 0.2 * v_priorAtr[i] && v_baseVolume[i] && ($.close - $.open ) / v_candleSpan[i] >= 0.5 && $.close - v_baseBuyExt[i] >= 2 * v_baseBuyAtr[i] && (na(v_baseLastLong[i] ) || $.bar_index - v_baseLastLong[i] > 12 ) ){v_longSignal[i]=true ;v_baseTriggeredLong[i]=true ;v_baseLastLong[i]=$.bar_index ;v_baseBuyAt[i]=NaN ;v_baseBuyRet[i]=NaN ;}}}if(! na(v_baseSellAt[i] ) ){if(v_shortSignal[i] ){v_baseSellAt[i]=NaN ;v_baseSellRet[i]=NaN ;v_baseLastShort[i]=$.bar_index ;}else{if($.bar_index - v_baseSellAt[i] >= 8 && $.bar_index - v_baseSellAt[i] <= 36 && $.high > v_sixHi[i] && v_baseSellExt[i] - $.high <= 0.75 * v_baseSellAtr[i] && v_retestVolume[i] && $.high - $.low >= 1.25 * v_priorAtr[i] ){v_baseSellRet[i]=$.bar_index ;}if(! na(v_baseSellRet[i] ) && $.bar_index - v_baseSellRet[i] >= 6 && $.bar_index - v_baseSellRet[i] <= 48 && v_sixLo[i] - $.close >= 0.2 * v_priorAtr[i] && v_baseVolume[i] && ($.open - $.close ) / v_candleSpan[i] >= 0.5 && v_baseSellExt[i] - $.close >= 2 * v_baseSellAtr[i] && (na(v_baseLastShort[i] ) || $.bar_index - v_baseLastShort[i] > 12 ) ){v_shortSignal[i]=true ;v_baseTriggeredShort[i]=true ;v_baseLastShort[i]=$.bar_index ;v_baseSellAt[i]=NaN ;v_baseSellRet[i]=NaN ;}}}}v_buySweepNorm[i]=(v_buyLevel[i] - v_buyExtreme[i] ) / v_buyAtr[i] ;v_sellSweepNorm[i]=(v_sellExtreme[i] - v_sellLevel[i] ) / v_sellAtr[i] ;v_buyRecoveryNorm[i]=($.close - v_buyExtreme[i] ) / v_buyAtr[i] ;v_sellRecoveryNorm[i]=(v_sellExtreme[i] - $.close ) / v_sellAtr[i] ;v_falling6[i]=math.min(v_oldSixHi[i] - v_sixHi[i] , v_oldSixLo[i] - v_sixLo[i] ) / v_priorAtr[i] ;v_rising6[i]=math.min(v_sixHi[i] - v_oldSixHi[i] , v_sixLo[i] - v_oldSixLo[i] ) / v_priorAtr[i] ;v_volRatio[i]=$.volume / math.max(nz(v_prevVol[i] , 0 ) , 0.000000001 ) ;v_buyClear4[i]=($.close - v_lastBucketHi[i] ) / v_priorAtr[i] ;v_sellClear4[i]=(v_lastBucketLo[i] - $.close ) / v_priorAtr[i] ;v_buyBreak6[i]=($.close - v_sixHi[i] ) / v_priorAtr[i] ;v_sellBreak6[i]=(v_sixLo[i] - $.close ) / v_priorAtr[i] ;v_weakBuyA[i]=v_buyClear4[i] < 0.1 && v_buyRecoveryNorm[i] < 2 && ((v_buySweepNorm[i] < 0.2 && v_buyRecoveryNorm[i] < 1.5 ) || (v_buyAgeNow[i] >= 5 && ($.close - $.open ) / v_candleSpan[i] < 0.35 ) ) ;v_weakSellA[i]=v_sellClear4[i] < 0.1 && v_sellRecoveryNorm[i] < 2 && ((v_sellSweepNorm[i] < 0.2 && v_sellRecoveryNorm[i] < 1.5 ) || (v_sellAgeNow[i] >= 5 && ($.open - $.close ) / v_candleSpan[i] < 0.35 ) ) ;v_weakBuyB[i]=(v_buySweepNorm[i] < 0.25 && v_buyRecoveryNorm[i] < 2 && v_buyClear4[i] < 0.1 && v_buyBreak6[i] < 0.1 && v_volRatio[i] < 1.5 ) || (v_buyRecoveryNorm[i] < 2 && v_buySweepNorm[i] < 0.6 && v_falling6[i] >= 0.8 && v_buyBreak6[i] < 0 && v_buyClear4[i] < 0 && v_volRatio[i] < 1.5 ) || (v_buyAgeNow[i] >= 6 && v_buyBreak6[i] < 0 && v_buyClear4[i] < 0 && v_volRatio[i] < 1.5 ) ;v_weakSellB[i]=(v_sellSweepNorm[i] < 0.25 && v_sellRecoveryNorm[i] < 2 && v_sellClear4[i] < 0.1 && v_sellBreak6[i] < 0.1 && v_volRatio[i] < 1.5 ) || (v_sellRecoveryNorm[i] < 2 && v_sellSweepNorm[i] < 0.6 && v_rising6[i] >= 0.8 && v_sellBreak6[i] < 0 && v_sellClear4[i] < 0 && v_volRatio[i] < 1.5 ) || (v_sellAgeNow[i] >= 6 && v_sellBreak6[i] < 0 && v_sellClear4[i] < 0 && v_volRatio[i] < 1.5 ) ;if(v_qualityActive[i] && barstate.isconfirmed && ! na(v_priorAtr[i] ) && v_priorAtr[i] > 0 && v_validFour1[i] ){if(v_longSignal[i] && ! v_baseTriggeredLong[i] && ! v_longException[i] && v_fourDir[i] == - 1 && v_falling6[i] >= 0.15 && $.close < v_priorHigh[i] && (v_weakBuyA[i] || v_weakBuyB[i] ) ){v_longSignal[i]=false ;}if(v_shortSignal[i] && ! v_baseTriggeredShort[i] && ! v_shortException[i] && v_fourDir[i] == 1 && v_rising6[i] >= 0.15 && $.close > v_priorLow[i] && (v_weakSellA[i] || v_weakSellB[i] ) ){v_shortSignal[i]=false ;}}v_high24[i]=ta.highest(29,H("high",(1 )) , 24 ) ;v_low24[i]=ta.lowest(30,H("low",(1 )) , 24 ) ;v_priorVol3[i]=ta.sma(31,H("volume",(2 )) , 3 ) ;v_prevSpan[i]=math.max(H("high",(1 )) - H("low",(1 )) , 0.000000001 ) ;if(v_instantActive[i] && barstate.isconfirmed && $.bar_index >= 24 && ! na(v_priorAtr[i] ) && v_priorAtr[i] > 0 && ! na(v_priorVol3[i] ) && v_priorVol3[i] > 0 && H("volume",(1 )) >= 3 * v_priorVol3[i] && v_volRatio[i] >= 2 && $.high - $.low >= 2.5 * v_priorAtr[i] ){if(! v_longSignal[i] && (H("open",(1 )) - H("close",(1 )) ) / v_prevSpan[i] >= 0.6 && ($.close - $.open ) / v_candleSpan[i] >= 0.65 && $.close > H("open",(1 )) && $.low < v_low24[i] && $.close - $.low >= 2 * v_priorAtr[i] && v_high24[i] - $.low >= 4 * v_priorAtr[i] ){v_longSignal[i]=true ;}if(! v_shortSignal[i] && (H("close",(1 )) - H("open",(1 )) ) / v_prevSpan[i] >= 0.6 && ($.open - $.close ) / v_candleSpan[i] >= 0.65 && $.close < H("open",(1 )) && $.high > v_high24[i] && $.high - $.close >= 2 * v_priorAtr[i] && $.high - v_low24[i] >= 4 * v_priorAtr[i] ){v_shortSignal[i]=true ;}}if(i===0){v_rangeBuyAt[i]=NaN ;}if(i===0){v_rangeBuyExt[i]=NaN ;}if(i===0){v_rangeBuyAtr[i]=NaN ;}if(i===0){v_rangeBuyBreakAt[i]=NaN ;}if(i===0){v_rangeBuyBreakLevel[i]=NaN ;}if(i===0){v_rangeBuyBreakAtr[i]=NaN ;}if(i===0){v_rangeBuyBreakClose[i]=NaN ;}if(i===0){v_rangeSellAt[i]=NaN ;}if(i===0){v_rangeSellExt[i]=NaN ;}if(i===0){v_rangeSellAtr[i]=NaN ;}if(i===0){v_rangeSellBreakAt[i]=NaN ;}if(i===0){v_rangeSellBreakLevel[i]=NaN ;}if(i===0){v_rangeSellBreakAtr[i]=NaN ;}if(i===0){v_rangeSellBreakClose[i]=NaN ;}if(i===0){v_rangeLastLong[i]=NaN ;}if(i===0){v_rangeLastShort[i]=NaN ;}v_sixRange[i]=v_sixHi[i] - v_sixLo[i] ;v_olderSixRange[i]=v_oldSixHi[i] - v_oldSixLo[i] ;v_vol6[i]=ta.sma(32,H("volume",(1 )) , 6 ) ;v_vol24[i]=ta.sma(33,H("volume",(1 )) , 24 ) ;v_rangeImpulse[i]=! na(v_vol6[i] ) && v_vol6[i] > 0 && ! na(v_vol24[i] ) && v_vol24[i] > 0 && $.volume >= 2.5 * v_vol6[i] && $.high - $.low >= 1.5 * v_priorAtr[i] && ($.volume >= 1.5 * v_vol24[i] || (v_sixRange[i] <= v_priorAtr[i] && $.volume >= 4 * v_vol6[i] ) ) ;v_compression[i]=v_sixRange[i] <= 2.1 * v_priorAtr[i] && v_sixRange[i] <= 0.85 * v_olderSixRange[i] ;if(v_rangeActive[i] && barstate.isconfirmed && $.bar_index >= 48 && ! na(v_priorAtr[i] ) && v_priorAtr[i] > 0 ){if(! na(H("time",(1 )) ) && $.time - H("time",(1 )) != v_hourMs[i] ){v_rangeBuyAt[i]=NaN ;v_rangeSellAt[i]=NaN ;v_rangeBuyBreakAt[i]=NaN ;v_rangeSellBreakAt[i]=NaN ;}if(! na(v_rangeBuyAt[i] ) && ($.bar_index - v_rangeBuyAt[i] > 24 || $.low < v_rangeBuyExt[i] ) ){v_rangeBuyAt[i]=NaN ;v_rangeBuyBreakAt[i]=NaN ;}if(! na(v_rangeSellAt[i] ) && ($.bar_index - v_rangeSellAt[i] > 24 || $.high > v_rangeSellExt[i] ) ){v_rangeSellAt[i]=NaN ;v_rangeSellBreakAt[i]=NaN ;}if(na(v_rangeBuyAt[i] ) && $.low < v_priorLow[i] && v_high24[i] - $.low >= 5 * v_priorAtr[i] ){v_rangeBuyAt[i]=$.bar_index ;v_rangeBuyExt[i]=$.low ;v_rangeBuyAtr[i]=v_priorAtr[i] ;}if(na(v_rangeSellAt[i] ) && $.high > v_priorHigh[i] && $.high - v_low24[i] >= 5 * v_priorAtr[i] ){v_rangeSellAt[i]=$.bar_index ;v_rangeSellExt[i]=$.high ;v_rangeSellAtr[i]=v_priorAtr[i] ;}if(! na(v_rangeBuyAt[i] ) ){if(v_longSignal[i] ){v_rangeBuyAt[i]=NaN ;v_rangeBuyBreakAt[i]=NaN ;v_rangeLastLong[i]=$.bar_index ;}else{if(! na(v_rangeBuyBreakAt[i] ) ){if($.bar_index == v_rangeBuyBreakAt[i] + 1 && $.close - v_rangeBuyBreakLevel[i] >= 0.1 * v_rangeBuyBreakAtr[i] && $.close - v_rangeBuyBreakClose[i] >= - 0.5 * v_rangeBuyBreakAtr[i] && $.low >= v_rangeBuyExt[i] ){v_longSignal[i]=true ;v_rangeLastLong[i]=$.bar_index ;v_rangeBuyAt[i]=NaN ;}v_rangeBuyBreakAt[i]=NaN ;}if(! na(v_rangeBuyAt[i] ) && $.bar_index - v_rangeBuyAt[i] >= 7 && v_compression[i] && v_rangeImpulse[i] && v_validFour1[i] && $.close - v_lastBucketHi[i] >= 0.5 * v_priorAtr[i] && $.close - v_sixHi[i] >= 0.2 * v_priorAtr[i] && v_volRatio[i] >= 2 && ($.close - $.open ) / v_candleSpan[i] >= 0.5 && $.close - v_rangeBuyExt[i] >= 1.75 * v_rangeBuyAtr[i] && (na(v_rangeLastLong[i] ) || $.bar_index - v_rangeLastLong[i] > 12 ) ){v_rangeBuyBreakAt[i]=$.bar_index ;v_rangeBuyBreakLevel[i]=v_sixHi[i] ;v_rangeBuyBreakAtr[i]=v_priorAtr[i] ;v_rangeBuyBreakClose[i]=$.close ;}}}if(! na(v_rangeSellAt[i] ) ){if(v_shortSignal[i] ){v_rangeSellAt[i]=NaN ;v_rangeSellBreakAt[i]=NaN ;v_rangeLastShort[i]=$.bar_index ;}else{if(! na(v_rangeSellBreakAt[i] ) ){if($.bar_index == v_rangeSellBreakAt[i] + 1 && v_rangeSellBreakLevel[i] - $.close >= 0.1 * v_rangeSellBreakAtr[i] && v_rangeSellBreakClose[i] - $.close >= - 0.5 * v_rangeSellBreakAtr[i] && $.high <= v_rangeSellExt[i] ){v_shortSignal[i]=true ;v_rangeLastShort[i]=$.bar_index ;v_rangeSellAt[i]=NaN ;}v_rangeSellBreakAt[i]=NaN ;}if(! na(v_rangeSellAt[i] ) && $.bar_index - v_rangeSellAt[i] >= 7 && v_compression[i] && v_rangeImpulse[i] && v_validFour1[i] && v_lastBucketLo[i] - $.close >= 0.5 * v_priorAtr[i] && v_sixLo[i] - $.close >= 0.2 * v_priorAtr[i] && v_volRatio[i] >= 2 && ($.open - $.close ) / v_candleSpan[i] >= 0.5 && v_rangeSellExt[i] - $.close >= 1.75 * v_rangeSellAtr[i] && (na(v_rangeLastShort[i] ) || $.bar_index - v_rangeLastShort[i] > 12 ) ){v_rangeSellBreakAt[i]=$.bar_index ;v_rangeSellBreakLevel[i]=v_sixLo[i] ;v_rangeSellBreakAtr[i]=v_priorAtr[i] ;v_rangeSellBreakClose[i]=$.close ;}}}}if(v_researchRejectActive[i] && barstate.isconfirmed && ! na(v_priorAtr[i] ) && v_priorAtr[i] > 0 ){if(v_longSignal[i] && v_rawLong[i] && ! v_longException[i] && ! v_baseTriggeredLong[i] && ! na(v_buyAtr[i] ) && v_buyAtr[i] > 0 && $.close - v_buyExtreme[i] <= 1.25 * v_buyAtr[i] && $.close <= v_sixHi[i] && v_falling6[i] >= 0.25 ){v_longSignal[i]=false ;}if(v_shortSignal[i] && v_rawShort[i] && ! v_shortException[i] && ! v_baseTriggeredShort[i] && ! na(v_sellAtr[i] ) && v_sellAtr[i] > 0 && v_sellExtreme[i] - $.close <= 1.25 * v_sellAtr[i] && $.close >= v_sixLo[i] && v_rising6[i] >= 0.25 ){v_shortSignal[i]=false ;}}v_auditBuyAge[i]=- ta.lowestbars(34,$.low , 7 ) ;v_auditSellAge[i]=- ta.highestbars(35,$.high , 7 ) ;v_auditBuyExtreme[i]=ta.lowest(36,$.low , 7 ) ;v_auditSellExtreme[i]=ta.highest(37,$.high , 7 ) ;v_auditBuyPrior[i]=v_priorLow[i-(v_auditBuyAge[i] )] ;v_auditSellPrior[i]=v_priorHigh[i-(v_auditSellAge[i] )] ;v_auditBuyLeg[i]=v_high24[i-(v_auditBuyAge[i] )] - v_auditBuyExtreme[i] ;v_auditSellLeg[i]=v_auditSellExtreme[i] - v_low24[i-(v_auditSellAge[i] )] ;if(i===0){v_auditLastLong[i]=NaN ;}if(i===0){v_auditLastShort[i]=NaN ;}if(v_researchActive[i] && barstate.isconfirmed && $.bar_index >= 48 && ! na(v_priorAtr[i] ) && v_priorAtr[i] > 0 && ! na(v_prevVol[i] ) && v_prevVol[i] > 0 ){v_auditVol[i]=$.volume >= v_prevVol[i] ;v_auditSpan[i]=v_priorHigh[i] - v_priorLow[i] >= 2.6 * v_priorAtr[i] ;v_auditBuy[i]=! na(v_auditBuyPrior[i] ) && v_auditBuyExtreme[i] <= v_auditBuyPrior[i] && v_auditBuyLeg[i] >= 2.5 * v_priorAtr[i] && $.close - v_auditBuyExtreme[i] >= 2.25 * v_priorAtr[i] && $.close >= v_sixHi[i] && v_auditSpan[i] && v_auditVol[i] ;v_auditSell[i]=! na(v_auditSellPrior[i] ) && v_auditSellExtreme[i] >= v_auditSellPrior[i] && v_auditSellLeg[i] >= 2.5 * v_priorAtr[i] && v_auditSellExtreme[i] - $.close >= 2.25 * v_priorAtr[i] && $.close <= v_sixLo[i] && v_auditSpan[i] && v_auditVol[i] ;if(! v_longSignal[i] && ! v_rawLong[i] && v_auditBuy[i] && (na(v_auditLastLong[i] ) || $.bar_index - v_auditLastLong[i] > 6 ) ){v_longSignal[i]=true ;}if(! v_shortSignal[i] && ! v_rawShort[i] && v_auditSell[i] && (na(v_auditLastShort[i] ) || $.bar_index - v_auditLastShort[i] > 6 ) ){v_shortSignal[i]=true ;}if(v_longSignal[i] ){v_auditLastLong[i]=$.bar_index ;}if(v_shortSignal[i] ){v_auditLastShort[i]=$.bar_index ;}}plot(38,v_showWatch[i] && ! na(v_buyAt[i] ) ? v_buyLevel[i] : NaN , {__n:1,title:"Dip dönüşü izleme" , color:color.new(v_longColor[i] , 20 ) , linewidth:1 , style:plot.style_stepline }) ;plot(39,v_showWatch[i] && ! na(v_sellAt[i] ) ? v_sellLevel[i] : NaN , {__n:1,title:"Tepe dönüşü izleme" , color:color.new(v_shortColor[i] , 20 ) , linewidth:1 , style:plot.style_stepline }) ;v_stagedConfirm[i]=$.input.bool(40,true , "1 Saat · Seçici ikinci dönüş onayı" ) ;v_stagedActive[i]=v_stagedConfirm[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_stagedLow[i]=ta.lowest(41,$.low , 6 ) ;v_stagedHigh[i]=ta.highest(42,$.high , 6 ) ;if(i===0){v_stagedBuyAt[i]=NaN ;}if(i===0){v_stagedSellAt[i]=NaN ;}if(i===0){v_stagedBuyHigh[i]=NaN ;}if(i===0){v_stagedBuyLow[i]=NaN ;}if(i===0){v_stagedSellHigh[i]=NaN ;}if(i===0){v_stagedSellLow[i]=NaN ;}if(v_stagedActive[i] && barstate.isconfirmed && $.bar_index >= 20 && ! na(v_priorAtr[i] ) && v_priorAtr[i] > 0 ){v_stagedBuyReady[i]=false ;v_stagedSellReady[i]=false ;if(! na(v_stagedBuyAt[i] ) ){if($.bar_index - v_stagedBuyAt[i] > 3 || $.low < v_stagedBuyLow[i] ){v_stagedBuyAt[i]=NaN ;}else if($.close > v_stagedBuyHigh[i] ){v_stagedBuyAt[i]=NaN ;v_stagedBuyReady[i]=true ;}}if(! na(v_stagedSellAt[i] ) ){if($.bar_index - v_stagedSellAt[i] > 3 || $.high > v_stagedSellHigh[i] ){v_stagedSellAt[i]=NaN ;}else if($.close < v_stagedSellLow[i] ){v_stagedSellAt[i]=NaN ;v_stagedSellReady[i]=true ;}}if(v_longSignal[i] && $.close - v_stagedLow[i] < 1.75 * v_priorAtr[i] && $.close - H("close",(6 )) < 0.5 * v_priorAtr[i] ){v_longSignal[i]=false ;v_stagedBuyAt[i]=$.bar_index ;v_stagedBuyHigh[i]=$.high ;v_stagedBuyLow[i]=v_stagedLow[i] ;}if(v_shortSignal[i] && v_stagedHigh[i] - $.close < 1.75 * v_priorAtr[i] && H("close",(6 )) - $.close < 0.5 * v_priorAtr[i] ){v_shortSignal[i]=false ;v_stagedSellAt[i]=$.bar_index ;v_stagedSellHigh[i]=v_stagedHigh[i] ;v_stagedSellLow[i]=$.low ;}v_longSignal[i]=v_longSignal[i] || v_stagedBuyReady[i] ;v_shortSignal[i]=v_shortSignal[i] || v_stagedSellReady[i] ;}v_geometryConfirm[i]=$.input.bool(43,true , "1 Saat · Anlamlı dönüş yapısı" ) ;v_geometryActive[i]=v_geometryConfirm[i] && $.timeframe.isintraday && $.timeframe.multiplier == 60 ;v_geoLeftLow[i]=ta.lowest(44,H("low",(1 )) , 3 ) ;v_geoLeftHigh[i]=ta.highest(45,H("high",(1 )) , 3 ) ;v_geoPastCloseHigh[i]=ta.highest(46,H("close",(1 )) , 12 ) ;v_geoPastCloseLow[i]=ta.lowest(47,H("close",(1 )) , 12 ) ;v_rightPivotConfirm[i]=$.input.bool(48,true , "1 Saat · Tamamlanmış dip/tepe teyidi" ) ;v_rightPivotActive[i]=v_rightPivotConfirm[i] && v_geometryActive[i] ;v_geoWaitBuy0[i]=false ;v_geoWaitBuy1[i]=false ;v_geoWaitBuy2[i]=false ;v_geoWaitSell0[i]=false ;v_geoWaitSell1[i]=false ;v_geoWaitSell2[i]=false ;v_rightBuyConfirmed[i]=H("low",(3 )) < ta.lowest(49,$.low , 3 ) ;v_rightSellConfirmed[i]=H("high",(3 )) > ta.highest(50,$.high , 3 ) ;if(v_geometryActive[i] && barstate.isconfirmed && $.bar_index >= 30 && (v_longSignal[i] || v_shortSignal[i] ) ){v_geoLong[i]=false ;v_geoShort[i]=false ;v_matureBuy[i]=false ;v_matureSell[i]=false ;v_anchorBuy0[i]=false ;v_anchorBuy1[i]=false ;v_anchorBuy2[i]=false ;v_anchorSell0[i]=false ;v_anchorSell1[i]=false ;v_anchorSell2[i]=false ;for(let l_geoAge=(0 ),$e=(6 ),$s=Math.abs(1)*(l_geoAge>$e?-1:1);$s>0?l_geoAge<=$e:$s<0&&l_geoAge>=$e;l_geoAge+=$s,$e=(6 )){v_geoLow[i]=H("low",(l_geoAge )) ;v_geoHigh[i]=H("high",(l_geoAge )) ;v_geoBuy[i]=v_geoLow[i] < v_geoLeftLow[i-(l_geoAge )] && v_geoPastCloseHigh[i-(l_geoAge )] - v_geoLow[i] >= 2 * v_priorAtr[i-(l_geoAge )] ;v_geoSell[i]=v_geoHigh[i] > v_geoLeftHigh[i-(l_geoAge )] && v_geoHigh[i] - v_geoPastCloseLow[i-(l_geoAge )] >= 2 * v_priorAtr[i-(l_geoAge )] ;for(let l_geoStep=(1 ),$e=(3 ),$s=Math.abs(1)*(l_geoStep>$e?-1:1);$s>0?l_geoStep<=$e:$s<0&&l_geoStep>=$e;l_geoStep+=$s,$e=(3 )){if(l_geoStep <= l_geoAge ){if(H("low",(l_geoAge - l_geoStep )) <= v_geoLow[i] ){v_geoBuy[i]=false ;}if(H("high",(l_geoAge - l_geoStep )) >= v_geoHigh[i] ){v_geoSell[i]=false ;}}}v_geoLong[i]=v_geoLong[i] || v_geoBuy[i] ;v_geoShort[i]=v_geoShort[i] || v_geoSell[i] ;if(l_geoAge >= 3 ){v_matureBuy[i]=v_matureBuy[i] || v_geoBuy[i] ;v_matureSell[i]=v_matureSell[i] || v_geoSell[i] ;}if(l_geoAge == 0 ){v_anchorBuy0[i]=v_geoBuy[i] ;v_anchorSell0[i]=v_geoSell[i] ;}if(l_geoAge == 1 ){v_anchorBuy1[i]=v_geoBuy[i] ;v_anchorSell1[i]=v_geoSell[i] ;}if(l_geoAge == 2 ){v_anchorBuy2[i]=v_geoBuy[i] ;v_anchorSell2[i]=v_geoSell[i] ;}}v_longSignal[i]=v_longSignal[i] && (v_geoLong[i] || v_baseTriggeredLong[i] ) ;v_shortSignal[i]=v_shortSignal[i] && (v_geoShort[i] || v_baseTriggeredShort[i] ) ;if(v_rightPivotActive[i] && v_longSignal[i] && v_geoLong[i] && ! v_matureBuy[i] ){v_geoWaitBuy0[i]=v_anchorBuy0[i] ;v_geoWaitBuy1[i]=v_anchorBuy1[i] ;v_geoWaitBuy2[i]=v_anchorBuy2[i] ;v_longSignal[i]=false ;}if(v_rightPivotActive[i] && v_shortSignal[i] && v_geoShort[i] && ! v_matureSell[i] ){v_geoWaitSell0[i]=v_anchorSell0[i] ;v_geoWaitSell1[i]=v_anchorSell1[i] ;v_geoWaitSell2[i]=v_anchorSell2[i] ;v_shortSignal[i]=false ;}}if(v_rightPivotActive[i] && barstate.isconfirmed && $.bar_index >= 33 ){v_confirmBuy[i]=v_rightBuyConfirmed[i] && (v_geoWaitBuy2[i-(1 )] || (v_geoWaitBuy1[i-(2 )] && ! (v_geoWaitBuy2[i-(2 )] && v_rightBuyConfirmed[i-(1 )] ) ) || (v_geoWaitBuy0[i-(3 )] && ! (v_geoWaitBuy2[i-(3 )] && v_rightBuyConfirmed[i-(2 )] ) && ! (v_geoWaitBuy1[i-(3 )] && v_rightBuyConfirmed[i-(1 )] ) ) ) ;v_confirmSell[i]=v_rightSellConfirmed[i] && (v_geoWaitSell2[i-(1 )] || (v_geoWaitSell1[i-(2 )] && ! (v_geoWaitSell2[i-(2 )] && v_rightSellConfirmed[i-(1 )] ) ) || (v_geoWaitSell0[i-(3 )] && ! (v_geoWaitSell2[i-(3 )] && v_rightSellConfirmed[i-(2 )] ) && ! (v_geoWaitSell1[i-(3 )] && v_rightSellConfirmed[i-(1 )] ) ) ) ;v_longSignal[i]=v_longSignal[i] || v_confirmBuy[i] ;v_shortSignal[i]=v_shortSignal[i] || v_confirmSell[i] ;}v_followConfirm[i]=$.input.bool(51,true , "1 Saat · Hareket gücü teyidi (seçici)" ) ;v_followMin[i]=$.input.float(52,2.0 , "Hareket gücü (ATR)" , {__n:1,minval:1.25 , maxval:2.0 , step:0.25 }) ;v_followActive[i]=v_followConfirm[i] && v_rightPivotActive[i] ;v_rearmConfirm[i]=$.input.bool(53,true , "1 Saat · Bozulan dönüşü yeniden izle" ) ;v_rearmActive[i]=v_rearmConfirm[i] && v_followActive[i] && v_followMin[i] == 2.0 ;if(i===0){v_rearmBuyStart[i]=NaN ;}if(i===0){v_rearmSellStart[i]=NaN ;}if(i===0){v_rearmBuyAt[i]=NaN ;}if(i===0){v_rearmSellAt[i]=NaN ;}if(i===0){v_rearmBuyExtreme[i]=NaN ;}if(i===0){v_rearmSellExtreme[i]=NaN ;}v_followBuy3[i]=false ;v_followBuy4[i]=false ;v_followBuy5[i]=false ;v_followSell3[i]=false ;v_followSell4[i]=false ;v_followSell5[i]=false ;if(i===0){v_lastFollowBuy[i]=NaN ;}if(i===0){v_lastFollowSell[i]=NaN ;}if(v_followActive[i] && barstate.isconfirmed && $.bar_index >= 40 && (v_longSignal[i] || v_shortSignal[i] ) ){v_anyBuy[i]=false ;v_anySell[i]=false ;v_strongBuy[i]=false ;v_strongSell[i]=false ;v_followAnchorLow[i]=NaN ;v_followAnchorHigh[i]=NaN ;for(let l_followAge=(3 ),$e=(6 ),$s=Math.abs(1)*(l_followAge>$e?-1:1);$s>0?l_followAge<=$e:$s<0&&l_followAge>=$e;l_followAge+=$s,$e=(6 )){v_followLow[i]=H("low",(l_followAge )) ;v_followHigh[i]=H("high",(l_followAge )) ;v_buyAnchor[i]=v_followLow[i] < v_geoLeftLow[i-(l_followAge )] && v_geoPastCloseHigh[i-(l_followAge )] - v_followLow[i] >= 2 * v_priorAtr[i-(l_followAge )] ;v_sellAnchor[i]=v_followHigh[i] > v_geoLeftHigh[i-(l_followAge )] && v_followHigh[i] - v_geoPastCloseLow[i-(l_followAge )] >= 2 * v_priorAtr[i-(l_followAge )] ;for(let l_rightStep=(1 ),$e=(3 ),$s=Math.abs(1)*(l_rightStep>$e?-1:1);$s>0?l_rightStep<=$e:$s<0&&l_rightStep>=$e;l_rightStep+=$s,$e=(3 )){if(H("low",(l_followAge - l_rightStep )) <= v_followLow[i] ){v_buyAnchor[i]=false ;}if(H("high",(l_followAge - l_rightStep )) >= v_followHigh[i] ){v_sellAnchor[i]=false ;}}v_afterHigh[i]=$.close ;v_afterLow[i]=$.close ;for(let l_afterStep=(1 ),$e=(5 ),$s=Math.abs(1)*(l_afterStep>$e?-1:1);$s>0?l_afterStep<=$e:$s<0&&l_afterStep>=$e;l_afterStep+=$s,$e=(5 )){if(l_afterStep < l_followAge ){v_afterHigh[i]=math.max(v_afterHigh[i] , H("close",(l_afterStep )) ) ;v_afterLow[i]=math.min(v_afterLow[i] , H("close",(l_afterStep )) ) ;}}v_anyBuy[i]=v_anyBuy[i] || v_buyAnchor[i] ;v_anySell[i]=v_anySell[i] || v_sellAnchor[i] ;if(v_buyAnchor[i] ){v_followAnchorLow[i]=na(v_followAnchorLow[i] ) ? v_followLow[i] : math.min(v_followAnchorLow[i] , v_followLow[i] ) ;}if(v_sellAnchor[i] ){v_followAnchorHigh[i]=na(v_followAnchorHigh[i] ) ? v_followHigh[i] : math.max(v_followAnchorHigh[i] , v_followHigh[i] ) ;}v_strongBuy[i]=v_strongBuy[i] || (v_buyAnchor[i] && v_afterHigh[i] - v_followLow[i] >= v_followMin[i] * v_priorAtr[i-(l_followAge )] ) ;v_strongSell[i]=v_strongSell[i] || (v_sellAnchor[i] && v_followHigh[i] - v_afterLow[i] >= v_followMin[i] * v_priorAtr[i-(l_followAge )] ) ;if(l_followAge == 3 ){v_followBuy3[i]=v_buyAnchor[i] && v_longSignal[i] ;v_followSell3[i]=v_sellAnchor[i] && v_shortSignal[i] ;}if(l_followAge == 4 ){v_followBuy4[i]=v_buyAnchor[i] && v_longSignal[i] ;v_followSell4[i]=v_sellAnchor[i] && v_shortSignal[i] ;}if(l_followAge == 5 ){v_followBuy5[i]=v_buyAnchor[i] && v_longSignal[i] ;v_followSell5[i]=v_sellAnchor[i] && v_shortSignal[i] ;}}if(v_longSignal[i] && v_anyBuy[i] && ! v_strongBuy[i] ){v_longSignal[i]=false ;if(v_rearmActive[i] ){v_rearmBuyStart[i]=$.bar_index ;v_rearmBuyAt[i]=NaN ;v_rearmBuyExtreme[i]=v_followAnchorLow[i] ;}}else{v_followBuy3[i]=false ;v_followBuy4[i]=false ;v_followBuy5[i]=false ;}if(v_shortSignal[i] && v_anySell[i] && ! v_strongSell[i] ){v_shortSignal[i]=false ;if(v_rearmActive[i] ){v_rearmSellStart[i]=$.bar_index ;v_rearmSellAt[i]=NaN ;v_rearmSellExtreme[i]=v_followAnchorHigh[i] ;}}else{v_followSell3[i]=false ;v_followSell4[i]=false ;v_followSell5[i]=false ;}}if(v_followActive[i] && barstate.isconfirmed && $.bar_index >= 43 ){v_pendingLong4[i]=v_followBuy3[i-(1 )] && (na(v_lastFollowBuy[i] ) || v_lastFollowBuy[i] <= $.bar_index - 1 ) ;v_pendingLong5[i]=(v_followBuy3[i-(2 )] && (na(v_lastFollowBuy[i] ) || v_lastFollowBuy[i] <= $.bar_index - 2 ) ) || (v_followBuy4[i-(1 )] && (na(v_lastFollowBuy[i] ) || v_lastFollowBuy[i] <= $.bar_index - 1 ) ) ;v_pendingLong6[i]=(v_followBuy3[i-(3 )] && (na(v_lastFollowBuy[i] ) || v_lastFollowBuy[i] <= $.bar_index - 3 ) ) || (v_followBuy4[i-(2 )] && (na(v_lastFollowBuy[i] ) || v_lastFollowBuy[i] <= $.bar_index - 2 ) ) || (v_followBuy5[i-(1 )] && (na(v_lastFollowBuy[i] ) || v_lastFollowBuy[i] <= $.bar_index - 1 ) ) ;v_pendingShort4[i]=v_followSell3[i-(1 )] && (na(v_lastFollowSell[i] ) || v_lastFollowSell[i] <= $.bar_index - 1 ) ;v_pendingShort5[i]=(v_followSell3[i-(2 )] && (na(v_lastFollowSell[i] ) || v_lastFollowSell[i] <= $.bar_index - 2 ) ) || (v_followSell4[i-(1 )] && (na(v_lastFollowSell[i] ) || v_lastFollowSell[i] <= $.bar_index - 1 ) ) ;v_pendingShort6[i]=(v_followSell3[i-(3 )] && (na(v_lastFollowSell[i] ) || v_lastFollowSell[i] <= $.bar_index - 3 ) ) || (v_followSell4[i-(2 )] && (na(v_lastFollowSell[i] ) || v_lastFollowSell[i] <= $.bar_index - 2 ) ) || (v_followSell5[i-(1 )] && (na(v_lastFollowSell[i] ) || v_lastFollowSell[i] <= $.bar_index - 1 ) ) ;v_fireBuy[i]=false ;v_fireSell[i]=false ;if(v_pendingLong4[i] || v_pendingLong5[i] || v_pendingLong6[i] || v_pendingShort4[i] || v_pendingShort5[i] || v_pendingShort6[i] ){for(let l_waitAge=(4 ),$e=(6 ),$s=Math.abs(1)*(l_waitAge>$e?-1:1);$s>0?l_waitAge<=$e:$s<0&&l_waitAge>=$e;l_waitAge+=$s,$e=(6 )){v_pendingBuy[i]=(l_waitAge == 4 && v_pendingLong4[i] ) || (l_waitAge == 5 && v_pendingLong5[i] ) || (l_waitAge == 6 && v_pendingLong6[i] ) ;v_pendingSell[i]=(l_waitAge == 4 && v_pendingShort4[i] ) || (l_waitAge == 5 && v_pendingShort5[i] ) || (l_waitAge == 6 && v_pendingShort6[i] ) ;if(v_pendingBuy[i] || v_pendingSell[i] ){v_waitingLow[i]=H("low",(l_waitAge )) ;v_waitingHigh[i]=H("high",(l_waitAge )) ;v_intactBuy[i]=true ;v_intactSell[i]=true ;for(let l_watchStep=(0 ),$e=(5 ),$s=Math.abs(1)*(l_watchStep>$e?-1:1);$s>0?l_watchStep<=$e:$s<0&&l_watchStep>=$e;l_watchStep+=$s,$e=(5 )){if(l_watchStep < l_waitAge ){if(H("low",(l_watchStep )) <= v_waitingLow[i] ){v_intactBuy[i]=false ;}if(H("high",(l_watchStep )) >= v_waitingHigh[i] ){v_intactSell[i]=false ;}}}v_fireBuy[i]=v_fireBuy[i] || (v_pendingBuy[i] && v_intactBuy[i] && $.close - v_waitingLow[i] >= v_followMin[i] * v_priorAtr[i-(l_waitAge )] ) ;v_fireSell[i]=v_fireSell[i] || (v_pendingSell[i] && v_intactSell[i] && v_waitingHigh[i] - $.close >= v_followMin[i] * v_priorAtr[i-(l_waitAge )] ) ;}}}if(v_fireBuy[i] ){v_lastFollowBuy[i]=$.bar_index ;v_longSignal[i]=true ;v_rearmBuyStart[i]=NaN ;v_rearmBuyAt[i]=NaN ;}if(v_fireSell[i] ){v_lastFollowSell[i]=$.bar_index ;v_shortSignal[i]=true ;v_rearmSellStart[i]=NaN ;v_rearmSellAt[i]=NaN ;}}if(v_rearmActive[i] && barstate.isconfirmed && $.bar_index >= 43 ){if(! na(v_rearmBuyStart[i] ) && $.bar_index > v_rearmBuyStart[i] ){if($.bar_index - v_rearmBuyStart[i] > 12 ){v_rearmBuyStart[i]=NaN ;v_rearmBuyAt[i]=NaN ;}else{if($.bar_index - v_rearmBuyStart[i] <= 6 && $.low < v_rearmBuyExtreme[i] ){v_rearmBuyExtreme[i]=$.low ;v_rearmBuyAt[i]=($.low < v_geoLeftLow[i] && v_geoPastCloseHigh[i] - $.low >= 2 * v_priorAtr[i] ) ? $.bar_index : NaN ;}else if(! na(v_rearmBuyAt[i] ) && $.low <= v_rearmBuyExtreme[i] ){v_rearmBuyAt[i]=NaN ;}if(! na(v_rearmBuyAt[i] ) ){v_rebuyAge[i]=$.bar_index - v_rearmBuyAt[i] ;if(v_rebuyAge[i] >= 3 && v_rebuyAge[i] <= 6 && $.close - v_rearmBuyExtreme[i] >= 2 * v_priorAtr[i-(v_rebuyAge[i] )] ){v_longSignal[i]=true ;v_rearmBuyStart[i]=NaN ;v_rearmBuyAt[i]=NaN ;}}}}if(! na(v_rearmSellStart[i] ) && $.bar_index > v_rearmSellStart[i] ){if($.bar_index - v_rearmSellStart[i] > 12 ){v_rearmSellStart[i]=NaN ;v_rearmSellAt[i]=NaN ;}else{if($.bar_index - v_rearmSellStart[i] <= 6 && $.high > v_rearmSellExtreme[i] ){v_rearmSellExtreme[i]=$.high ;v_rearmSellAt[i]=($.high > v_geoLeftHigh[i] && $.high - v_geoPastCloseLow[i] >= 2 * v_priorAtr[i] ) ? $.bar_index : NaN ;}else if(! na(v_rearmSellAt[i] ) && $.high >= v_rearmSellExtreme[i] ){v_rearmSellAt[i]=NaN ;}if(! na(v_rearmSellAt[i] ) ){v_resellAge[i]=$.bar_index - v_rearmSellAt[i] ;if(v_resellAge[i] >= 3 && v_resellAge[i] <= 6 && v_rearmSellExtreme[i] - $.close >= 2 * v_priorAtr[i-(v_resellAge[i] )] ){v_shortSignal[i]=true ;v_rearmSellStart[i]=NaN ;v_rearmSellAt[i]=NaN ;}}}}}if(i===0){v_usedLongPivot[i]=NaN ;}if(i===0){v_prevUsedLongPivot[i]=NaN ;}if(i===0){v_usedShortPivot[i]=NaN ;}if(i===0){v_prevUsedShortPivot[i]=NaN ;}if(v_rearmActive[i] && barstate.isconfirmed && $.bar_index >= 43 && (v_longSignal[i] || v_shortSignal[i] ) ){v_eligibleBuyNow[i]=false ;v_eligibleSellNow[i]=false ;v_chosenBuy[i]=NaN ;v_chosenSell[i]=NaN ;for(let l_seenAge=(3 ),$e=(6 ),$s=Math.abs(1)*(l_seenAge>$e?-1:1);$s>0?l_seenAge<=$e:$s<0&&l_seenAge>=$e;l_seenAge+=$s,$e=(6 )){v_seenLow[i]=H("low",(l_seenAge )) ;v_seenHigh[i]=H("high",(l_seenAge )) ;v_seenBuy[i]=v_seenLow[i] < v_geoLeftLow[i-(l_seenAge )] && v_geoPastCloseHigh[i-(l_seenAge )] - v_seenLow[i] >= 2 * v_priorAtr[i-(l_seenAge )] ;v_seenSell[i]=v_seenHigh[i] > v_geoLeftHigh[i-(l_seenAge )] && v_seenHigh[i] - v_geoPastCloseLow[i-(l_seenAge )] >= 2 * v_priorAtr[i-(l_seenAge )] ;v_seenMax[i]=$.close ;v_seenMin[i]=$.close ;for(let l_seenStep=(0 ),$e=(5 ),$s=Math.abs(1)*(l_seenStep>$e?-1:1);$s>0?l_seenStep<=$e:$s<0&&l_seenStep>=$e;l_seenStep+=$s,$e=(5 )){if(l_seenStep < 3 ){if(H("low",(l_seenAge - l_seenStep - 1 )) <= v_seenLow[i] ){v_seenBuy[i]=false ;}if(H("high",(l_seenAge - l_seenStep - 1 )) >= v_seenHigh[i] ){v_seenSell[i]=false ;}}if(l_seenStep < l_seenAge ){v_seenMax[i]=math.max(v_seenMax[i] , H("close",(l_seenStep )) ) ;v_seenMin[i]=math.min(v_seenMin[i] , H("close",(l_seenStep )) ) ;}}v_seenBuy[i]=v_seenBuy[i] && v_seenMax[i] - v_seenLow[i] >= 2 * v_priorAtr[i-(l_seenAge )] ;v_seenSell[i]=v_seenSell[i] && v_seenHigh[i] - v_seenMin[i] >= 2 * v_priorAtr[i-(l_seenAge )] ;v_eligibleBuyNow[i]=v_eligibleBuyNow[i] || v_seenBuy[i] ;v_eligibleSellNow[i]=v_eligibleSellNow[i] || v_seenSell[i] ;v_seenIndex[i]=$.bar_index - l_seenAge ;if(v_seenBuy[i] && na(v_chosenBuy[i] ) && (na(v_usedLongPivot[i] ) || $unequal(v_seenIndex[i],v_usedLongPivot[i]) ) && (na(v_prevUsedLongPivot[i] ) || v_seenIndex[i] != v_prevUsedLongPivot[i] ) ){v_chosenBuy[i]=v_seenIndex[i] ;}if(v_seenSell[i] && na(v_chosenSell[i] ) && (na(v_usedShortPivot[i] ) || $unequal(v_seenIndex[i],v_usedShortPivot[i]) ) && (na(v_prevUsedShortPivot[i] ) || v_seenIndex[i] != v_prevUsedShortPivot[i] ) ){v_chosenSell[i]=v_seenIndex[i] ;}}if(v_longSignal[i] && v_eligibleBuyNow[i] ){if(na(v_chosenBuy[i] ) ){v_longSignal[i]=false ;}else{v_prevUsedLongPivot[i]=v_usedLongPivot[i] ;v_usedLongPivot[i]=v_chosenBuy[i] ;}}if(v_shortSignal[i] && v_eligibleSellNow[i] ){if(na(v_chosenSell[i] ) ){v_shortSignal[i]=false ;}else{v_prevUsedShortPivot[i]=v_usedShortPivot[i] ;v_usedShortPivot[i]=v_chosenSell[i] ;}}}v_rbbMainEnabled[i]=$.input.bool(54,true , "RBB ana dönüş kuralı (Pivot/12)" ) ;v_rbbMainConfirmBars[i]=12 ;v_rbbPivotBars[i]=$.input.int(55,6 , "RBB pivot sağ/sol mum" , {__n:1,minval:1 , maxval:30 }) ;v_rbbPivotShow[i]=$.input.bool(56,true , "RBB HH/LH/HL/LL pivotları göster" ) ;v_rbbMainShow[i]=$.input.bool(57,true , "RBB bölgelerini göster" ) ;v_rbbMainBuyFill[i]=$.input.color(58,color.new("#80BFFF" , 70 ) , "RBB LONG dolgu" ) ;v_rbbMainSellFill[i]=$.input.color(59,color.new("#F28B82" , 70 ) , "RBB SHORT dolgu" ) ;v_rbbMainBoxLength[i]=$.input.int(60,90 , "RBB bölge uzunluğu" , {__n:1,minval:1 , maxval:90 }) ;if(i===0){v_rbbMainBoxes[i]=array.new_box() ;}if(i===0){v_rbbMainTailBoxes[i]=array.new_box() ;}if(i===0){v_rbbMainBoxTops[i]=array.new_float() ;}if(i===0){v_rbbMainBoxBottoms[i]=array.new_float() ;}if(i===0){v_rbbMainBoxCreated[i]=array.new_int() ;}v_rbbMainPH[i]=ta.pivothigh(61,$.high , v_rbbPivotBars[i] , v_rbbPivotBars[i] ) ;v_rbbMainPL[i]=ta.pivotlow(62,$.low , v_rbbPivotBars[i] , v_rbbPivotBars[i] ) ;if(i===0){v_rbbMainLastPeak[i]=NaN ;}if(i===0){v_rbbMainLastTrough[i]=NaN ;}if(i===0){v_rbbMainUpAnchor[i]=NaN ;}if(i===0){v_rbbMainDownAnchor[i]=NaN ;}if(i===0){v_rbbMainUpZoneLow[i]=NaN ;}if(i===0){v_rbbMainUpZoneHigh[i]=NaN ;}if(i===0){v_rbbMainDownZoneHigh[i]=NaN ;}if(i===0){v_rbbMainDownZoneLow[i]=NaN ;}if(i===0){v_rbbMainUpBroke[i]=false ;}if(i===0){v_rbbMainDownBroke[i]=false ;}if(i===0){v_rbbMainShortOrigin[i]=NaN ;}if(i===0){v_rbbMainLongOrigin[i]=NaN ;}if(i===0){v_rbbMainShortAnchor[i]=NaN ;}if(i===0){v_rbbMainLongAnchor[i]=NaN ;}if(i===0){v_rbbMainLastShortAnchor[i]=NaN ;}if(i===0){v_rbbMainLastLongAnchor[i]=NaN ;}if(i===0){v_rbbMainShortExtreme[i]=NaN ;}if(i===0){v_rbbMainLongExtreme[i]=NaN ;}if(i===0){v_rbbMainShortBoundary[i]=NaN ;}if(i===0){v_rbbMainShortZoneHigh[i]=NaN ;}if(i===0){v_rbbMainLongBoundary[i]=NaN ;}if(i===0){v_rbbMainLongZoneLow[i]=NaN ;}v_rbbMainLong[i]=false ;v_rbbMainShort[i]=false ;v_rbbMainLongConfirmedOrigin[i]=NaN ;v_rbbMainShortConfirmedOrigin[i]=NaN ;if(i===0){v_rbbMainUpRunExtreme[i]=NaN ;}if(i===0){v_rbbMainDownRunExtreme[i]=NaN ;}if(i===0){v_rbbFlipAt[i]=array.new_int() ;}if(i===0){v_rbbFlipSide[i]=array.new_int() ;}if(i===0){v_rbbFlipTop[i]=array.new_float() ;}if(i===0){v_rbbFlipBottom[i]=array.new_float() ;}v_rbbFlipLong[i]=false ;v_rbbFlipShort[i]=false ;if(v_rbbMainEnabled[i] && barstate.isconfirmed && $.bar_index >= 2 * v_rbbPivotBars[i] ){v_rbbUp[i]=$.close > $.open ;v_rbbDown[i]=$.close < $.open ;v_rbbPriorUp[i]=H("close",(1 )) > H("open",(1 )) ;v_rbbPriorDown[i]=H("close",(1 )) < H("open",(1 )) ;if(v_rbbUp[i] ){if(! v_rbbPriorUp[i] ){v_rbbMainUpAnchor[i]=v_rbbPriorDown[i] ? $.bar_index - 1 : NaN ;v_rbbMainUpZoneLow[i]=v_rbbPriorDown[i] ? H("low",(1 )) : NaN ;v_rbbMainUpZoneHigh[i]=v_rbbPriorDown[i] ? H("high",(1 )) : NaN ;v_rbbMainUpBroke[i]=false ;v_rbbMainUpRunExtreme[i]=NaN ;}if(! na(v_rbbMainLastPeak[i] ) && $.high > v_rbbMainLastPeak[i] && H("high",(1 )) <= v_rbbMainLastPeak[i] ){v_rbbMainUpBroke[i]=true ;}}else{v_rbbMainUpAnchor[i]=NaN ;v_rbbMainUpBroke[i]=false ;}if(v_rbbDown[i] ){if(! v_rbbPriorDown[i] ){v_rbbMainDownAnchor[i]=v_rbbPriorUp[i] ? $.bar_index - 1 : NaN ;v_rbbMainDownZoneHigh[i]=v_rbbPriorUp[i] ? H("high",(1 )) : NaN ;v_rbbMainDownZoneLow[i]=v_rbbPriorUp[i] ? H("low",(1 )) : NaN ;v_rbbMainDownBroke[i]=false ;v_rbbMainDownRunExtreme[i]=NaN ;}if(! na(v_rbbMainLastTrough[i] ) && $.low < v_rbbMainLastTrough[i] && H("low",(1 )) >= v_rbbMainLastTrough[i] ){v_rbbMainDownBroke[i]=true ;}}else{v_rbbMainDownAnchor[i]=NaN ;v_rbbMainDownBroke[i]=false ;}v_rbbNewShort[i]=v_rbbUp[i] && v_rbbMainUpBroke[i] && ! na(v_rbbMainUpAnchor[i] ) && ! na(v_rbbMainLastPeak[i] ) && $.high > v_rbbMainLastPeak[i] && (na(v_rbbMainLastShortAnchor[i] ) || $unequal(v_rbbMainUpAnchor[i],v_rbbMainLastShortAnchor[i]) ) ;v_rbbNewLong[i]=v_rbbDown[i] && v_rbbMainDownBroke[i] && ! na(v_rbbMainDownAnchor[i] ) && ! na(v_rbbMainLastTrough[i] ) && $.low < v_rbbMainLastTrough[i] && (na(v_rbbMainLastLongAnchor[i] ) || $unequal(v_rbbMainDownAnchor[i],v_rbbMainLastLongAnchor[i]) ) ;v_rbbNewShort[i]=v_rbbNewShort[i] && (na(v_rbbMainUpRunExtreme[i] ) || $.high > v_rbbMainUpRunExtreme[i] ) ;v_rbbNewLong[i]=v_rbbNewLong[i] && (na(v_rbbMainDownRunExtreme[i] ) || $.low < v_rbbMainDownRunExtreme[i] ) ;if(v_rbbNewShort[i] ){v_rbbMainUpRunExtreme[i]=$.high ;}if(v_rbbNewLong[i] ){v_rbbMainDownRunExtreme[i]=$.low ;}if(! na(v_rbbMainShortOrigin[i] ) && ($.bar_index - v_rbbMainShortOrigin[i] > v_rbbMainConfirmBars[i] || $.high > v_rbbMainShortExtreme[i] ) ){if($.bar_index - v_rbbMainShortOrigin[i] <= v_rbbMainConfirmBars[i] && $.high > v_rbbMainShortExtreme[i] && v_rbbDown[i] && $.close < v_rbbMainShortExtreme[i] && $.high > v_rbbMainLastPeak[i] && ! na(v_rbbMainShortAnchor[i] ) ){v_rbbMainShortOrigin[i]=$.bar_index ;v_rbbMainShortExtreme[i]=$.high ;}else{v_rbbMainShortOrigin[i]=NaN ;}}if(! na(v_rbbMainLongOrigin[i] ) && ($.bar_index - v_rbbMainLongOrigin[i] > v_rbbMainConfirmBars[i] || $.low < v_rbbMainLongExtreme[i] ) ){if($.bar_index - v_rbbMainLongOrigin[i] <= v_rbbMainConfirmBars[i] && $.low < v_rbbMainLongExtreme[i] && v_rbbUp[i] && $.close > v_rbbMainLongExtreme[i] && $.low < v_rbbMainLastTrough[i] && ! na(v_rbbMainLongAnchor[i] ) ){v_rbbMainLongOrigin[i]=$.bar_index ;v_rbbMainLongExtreme[i]=$.low ;}else{v_rbbMainLongOrigin[i]=NaN ;}}if(v_rbbNewShort[i] ){v_rbbMainShortOrigin[i]=$.bar_index ;v_rbbMainShortAnchor[i]=v_rbbMainUpAnchor[i] ;v_rbbMainShortExtreme[i]=$.high ;v_rbbMainShortBoundary[i]=v_rbbMainUpZoneLow[i] ;v_rbbMainShortZoneHigh[i]=v_rbbMainUpZoneHigh[i] ;}if(v_rbbNewLong[i] ){v_rbbMainLongOrigin[i]=$.bar_index ;v_rbbMainLongAnchor[i]=v_rbbMainDownAnchor[i] ;v_rbbMainLongExtreme[i]=$.low ;v_rbbMainLongBoundary[i]=v_rbbMainDownZoneHigh[i] ;v_rbbMainLongZoneLow[i]=v_rbbMainDownZoneLow[i] ;}if(! na(v_rbbMainShortOrigin[i] ) && $.bar_index > v_rbbMainShortOrigin[i] && $.bar_index - v_rbbMainShortOrigin[i] <= v_rbbMainConfirmBars[i] && $.low < v_rbbMainShortBoundary[i] ){v_rbbMainShort[i]=true ;v_rbbMainShortConfirmedOrigin[i]=v_rbbMainShortOrigin[i] ;v_rbbMainLastShortAnchor[i]=v_rbbMainShortAnchor[i] ;v_rbbMainShortOrigin[i]=NaN ;}if(! na(v_rbbMainLongOrigin[i] ) && $.bar_index > v_rbbMainLongOrigin[i] && $.bar_index - v_rbbMainLongOrigin[i] <= v_rbbMainConfirmBars[i] && $.high > v_rbbMainLongBoundary[i] ){v_rbbMainLong[i]=true ;v_rbbMainLongConfirmedOrigin[i]=v_rbbMainLongOrigin[i] ;v_rbbMainLastLongAnchor[i]=v_rbbMainLongAnchor[i] ;v_rbbMainLongOrigin[i]=NaN ;}}v_rbbPivotH[i]=v_rbbMainEnabled[i] && v_rbbPivotShow[i] && barstate.isconfirmed && ! na(v_rbbMainPH[i] ) ;v_rbbPivotL[i]=v_rbbMainEnabled[i] && v_rbbPivotShow[i] && barstate.isconfirmed && ! na(v_rbbMainPL[i] ) ;v_rbbHH[i]=v_rbbPivotH[i] && ! na(v_rbbMainLastPeak[i] ) && v_rbbMainPH[i] > v_rbbMainLastPeak[i] ;v_rbbLH[i]=v_rbbPivotH[i] && ! na(v_rbbMainLastPeak[i] ) && v_rbbMainPH[i] < v_rbbMainLastPeak[i] ;v_rbbEQH[i]=v_rbbPivotH[i] && ! na(v_rbbMainLastPeak[i] ) && v_rbbMainPH[i] == v_rbbMainLastPeak[i] ;v_rbbLL[i]=v_rbbPivotL[i] && ! na(v_rbbMainLastTrough[i] ) && v_rbbMainPL[i] < v_rbbMainLastTrough[i] ;v_rbbHL[i]=v_rbbPivotL[i] && ! na(v_rbbMainLastTrough[i] ) && v_rbbMainPL[i] > v_rbbMainLastTrough[i] ;v_rbbEQL[i]=v_rbbPivotL[i] && ! na(v_rbbMainLastTrough[i] ) && v_rbbMainPL[i] == v_rbbMainLastTrough[i] ;$.plotshape(63,v_rbbHH[i] , {__n:1,title:"RBB HH" , text:"HH" , style:$.shape.triangledown , location:$.location.abovebar , color:color.new("#F28B82" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(64,v_rbbLH[i] , {__n:1,title:"RBB LH" , text:"LH" , style:$.shape.triangledown , location:$.location.abovebar , color:color.new("#F28B82" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(65,v_rbbEQH[i] , {__n:1,title:"RBB EQH" , text:"EQH" , style:$.shape.triangledown , location:$.location.abovebar , color:color.new("#F28B82" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(66,v_rbbPivotH[i] && na(v_rbbMainLastPeak[i] ) , {__n:1,title:"RBB ilk tepe" , text:"H" , style:$.shape.triangledown , location:$.location.abovebar , color:color.new("#F28B82" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(67,v_rbbLL[i] , {__n:1,title:"RBB LL" , text:"LL" , style:$.shape.triangleup , location:$.location.belowbar , color:color.new("#80BFFF" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(68,v_rbbHL[i] , {__n:1,title:"RBB HL" , text:"HL" , style:$.shape.triangleup , location:$.location.belowbar , color:color.new("#80BFFF" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(69,v_rbbEQL[i] , {__n:1,title:"RBB EQL" , text:"EQL" , style:$.shape.triangleup , location:$.location.belowbar , color:color.new("#80BFFF" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;$.plotshape(70,v_rbbPivotL[i] && na(v_rbbMainLastTrough[i] ) , {__n:1,title:"RBB ilk dip" , text:"L" , style:$.shape.triangleup , location:$.location.belowbar , color:color.new("#80BFFF" , 25 ) , textcolor:color.gray , size:$.size.tiny , offset:- v_rbbPivotBars[i] }) ;if(barstate.isconfirmed ){if(! na(v_rbbMainPH[i] ) ){v_rbbMainLastPeak[i]=v_rbbMainPH[i] ;}if(! na(v_rbbMainPL[i] ) ){v_rbbMainLastTrough[i]=v_rbbMainPL[i] ;}}if(v_rbbMainShow[i] && v_rbbMainLong[i] && ! v_rbbMainShort[i] ){$uf(71,f_f_rbbMainAddZone,v_rbbMainLongAnchor[i] , v_rbbMainLongBoundary[i] , v_rbbMainLongZoneLow[i] , v_rbbMainBuyFill[i] ) ;}if(v_rbbMainShow[i] && v_rbbMainShort[i] && ! v_rbbMainLong[i] ){$uf(72,f_f_rbbMainAddZone,v_rbbMainShortAnchor[i] , v_rbbMainShortZoneHigh[i] , v_rbbMainShortBoundary[i] , v_rbbMainSellFill[i] ) ;}if(v_rbbMainEnabled[i] && barstate.isconfirmed ){v_rbbFreshLong[i]=v_rbbMainLong[i] && ! v_rbbMainShort[i] ;v_rbbFreshShort[i]=v_rbbMainShort[i] && ! v_rbbMainLong[i] ;v_rbbFresh[i]=v_rbbFreshLong[i] || v_rbbFreshShort[i] ;v_rbbFreshTop[i]=v_rbbFreshLong[i] ? v_rbbMainLongBoundary[i] : v_rbbMainShortZoneHigh[i] ;v_rbbFreshBottom[i]=v_rbbFreshLong[i] ? v_rbbMainLongZoneLow[i] : v_rbbMainShortBoundary[i] ;if(array.size(v_rbbFlipAt[i] ) > 0 ){for(let l_fi=(array.size(v_rbbFlipAt[i] ) - 1 ),$e=(0 ),$s=Math.abs(1 )*(l_fi>$e?-1:1);$s>0?l_fi<=$e:$s<0&&l_fi>=$e;l_fi+=$s,$e=(0 )){v_fTop[i]=array.get(v_rbbFlipTop[i] , l_fi ) ;v_fBottom[i]=array.get(v_rbbFlipBottom[i] , l_fi ) ;v_fOverlap[i]=v_rbbFresh[i] && v_rbbFreshBottom[i] <= v_fTop[i] && v_rbbFreshTop[i] >= v_fBottom[i] ;if($.bar_index - array.get(v_rbbFlipAt[i] , l_fi ) > 90 || v_fOverlap[i] ){array.remove(v_rbbFlipAt[i] , l_fi ) ;array.remove(v_rbbFlipSide[i] , l_fi ) ;array.remove(v_rbbFlipTop[i] , l_fi ) ;array.remove(v_rbbFlipBottom[i] , l_fi ) ;}else{v_fSide[i]=array.get(v_rbbFlipSide[i] , l_fi ) ;if(v_fSide[i] == - 1 && $.close > v_fTop[i] ){array.set(v_rbbFlipSide[i] , l_fi , 1 ) ;if(! v_rbbFresh[i] && ! v_rbbFlipLong[i] && ! v_rbbFlipShort[i] ){v_rbbFlipLong[i]=true ;}}else if(v_fSide[i] == 1 && $.close < v_fBottom[i] ){array.set(v_rbbFlipSide[i] , l_fi , - 1 ) ;if(! v_rbbFresh[i] && ! v_rbbFlipLong[i] && ! v_rbbFlipShort[i] ){v_rbbFlipShort[i]=true ;}}}}}if(v_rbbFresh[i] ){array.push(v_rbbFlipAt[i] , $.bar_index ) ;array.push(v_rbbFlipSide[i] , v_rbbFreshLong[i] ? 1 : - 1 ) ;array.push(v_rbbFlipTop[i] , v_rbbFreshTop[i] ) ;array.push(v_rbbFlipBottom[i] , v_rbbFreshBottom[i] ) ;}}v_rbbOutputLong[i]=(v_rbbMainLong[i] && ! v_rbbMainShort[i] ) || v_rbbFlipLong[i] ;v_rbbOutputShort[i]=(v_rbbMainShort[i] && ! v_rbbMainLong[i] ) || v_rbbFlipShort[i] ;if(v_rbbOutputLong[i] ){v_longSignal[i]=true ;v_shortSignal[i]=false ;}else if(v_rbbOutputShort[i] ){v_longSignal[i]=false ;v_shortSignal[i]=true ;}v_tierEnabled[i]=$.input.bool(73,true , "30 Dk · Güçlü / günlük OB teyidi" ) ;v_tierBoxes[i]=$.input.bool(74,true , "30 Dk · Günlük teyit emir bölgeleri" ) ;v_tierActive[i]=v_tierEnabled[i] && $.timeframe.isintraday && $.timeframe.multiplier == 30 ;v_tierMedVol[i]=ta.median(75,H("volume",(1 )) , 20 ) ;v_tierSixHi[i]=ta.highest(76,H("high",(1 )) , 6 ) ;v_tierSixLo[i]=ta.lowest(77,H("low",(1 )) , 6 ) ;v_tierStrongL[i]=! na(v_tierMedVol[i] ) && v_tierMedVol[i] > 0 && $.volume >= 1.5 * v_tierMedVol[i] && ($.close - $.open ) / v_candleSpan[i] >= 0.6 && $.high - $.low >= 0.8 * v_priorAtr[i] && $.close > v_tierSixHi[i] ;v_tierStrongS[i]=! na(v_tierMedVol[i] ) && v_tierMedVol[i] > 0 && $.volume >= 1.5 * v_tierMedVol[i] && ($.open - $.close ) / v_candleSpan[i] >= 0.6 && $.high - $.low >= 0.8 * v_priorAtr[i] && $.close < v_tierSixLo[i] ;if(i===0){v_tierDay[i]=NaN ;}if(i===0){v_tierCount[i]=0 ;}if(i===0){v_tierDHi[i]=NaN ;}if(i===0){v_tierDLo[i]=NaN ;}if(i===0){v_tierPrevHi[i]=NaN ;}if(i===0){v_tierPrevLo[i]=NaN ;}if(i===0){v_tierDir[i]=0 ;}if(i===0){v_tierWeakL[i]=NaN ;}if(i===0){v_tierWeakS[i]=NaN ;}if(i===0){v_tierLastL[i]=NaN ;}if(i===0){v_tierLastS[i]=NaN ;}if(i===0){v_tierCrossL[i]=NaN ;}if(i===0){v_tierCrossS[i]=NaN ;}if(i===0){v_tierCrossLHi[i]=NaN ;}if(i===0){v_tierCrossLLo[i]=NaN ;}if(i===0){v_tierCrossSHi[i]=NaN ;}if(i===0){v_tierCrossSLo[i]=NaN ;}if(i===0){v_tierArmed[i]=NaN ;}if(i===0){v_tierArmedSide[i]=0 ;}if(i===0){v_tierOBHi[i]=NaN ;}if(i===0){v_tierOBLo[i]=NaN ;}if(i===0){v_tierTouched[i]=false ;}if(i===0){v_tierBox[i]=NaN ;}v_tierRbbL[i]=false ;v_tierRbbS[i]=false ;v_tierDirectL[i]=false ;v_tierDirectS[i]=false ;v_tierRetestL[i]=false ;v_tierRetestS[i]=false ;if(v_tierActive[i] && barstate.isconfirmed ){v_tierD[i]=$.int(math.floor($.time / 86400000 ) ) * 86400000 ;if(na(v_tierDay[i] ) || $unequal(v_tierD[i],v_tierDay[i]) ){if(! na(v_tierDay[i] ) && (v_tierD[i] - v_tierDay[i] > 86400000 || v_tierCount[i] < 48 ) ){v_tierPrevHi[i]=NaN ;v_tierPrevLo[i]=NaN ;v_tierDir[i]=0 ;v_tierArmedSide[i]=0 ;if(! na(v_tierBox[i] ) ){box.set_right(v_tierBox[i] , $.bar_index ) ;v_tierBox[i]=NaN ;}}v_tierDay[i]=v_tierD[i] ;v_tierCount[i]=0 ;v_tierDHi[i]=$.high ;v_tierDLo[i]=$.low ;v_tierCrossL[i]=NaN ;v_tierCrossS[i]=NaN ;}if($.time == v_tierDay[i] + v_tierCount[i] * 1800000 ){v_tierCount[i]=v_tierCount[i]+(1 );v_tierDHi[i]=math.max(v_tierDHi[i] , $.high ) ;v_tierDLo[i]=math.min(v_tierDLo[i] , $.low ) ;}if(! na(v_tierWeakL[i] ) && $.bar_index - v_tierWeakL[i] > 336 ){v_tierWeakL[i]=NaN ;}if(! na(v_tierWeakS[i] ) && $.bar_index - v_tierWeakS[i] > 336 ){v_tierWeakS[i]=NaN ;}v_oldLong[i]=v_longSignal[i] ;v_oldShort[i]=v_shortSignal[i] ;v_longSignal[i]=false ;v_shortSignal[i]=false ;if(v_rbbOutputLong[i] ){v_tierRbbL[i]=true ;}else if(v_rbbOutputShort[i] ){v_tierRbbS[i]=true ;}if(! v_tierRbbL[i] && ! v_tierRbbS[i] ){v_tierDirectL[i]=v_oldLong[i] && ! v_oldShort[i] && ! v_rbbMainLong[i] && v_tierStrongL[i] && (na(v_tierLastL[i] ) || $.bar_index - v_tierLastL[i] > 3 ) ;v_tierDirectS[i]=v_oldShort[i] && ! v_oldLong[i] && ! v_rbbMainShort[i] && v_tierStrongS[i] && (na(v_tierLastS[i] ) || $.bar_index - v_tierLastS[i] > 3 ) ;if(v_oldLong[i] && ! v_rbbMainLong[i] && ! v_tierStrongL[i] && (na(v_tierLastL[i] ) || $.bar_index - v_tierLastL[i] > 3 ) ){v_tierWeakL[i]=$.bar_index ;}if(v_oldShort[i] && ! v_rbbMainShort[i] && ! v_tierStrongS[i] && (na(v_tierLastS[i] ) || $.bar_index - v_tierLastS[i] > 3 ) ){v_tierWeakS[i]=$.bar_index ;}}if($unequal(v_tierArmedSide[i],0) ){v_invalidTier[i]=$.bar_index - v_tierArmed[i] > 336 || (v_tierArmedSide[i] == 1 && $.close < v_tierOBLo[i] ) || (v_tierArmedSide[i] == - 1 && $.close > v_tierOBHi[i] ) ;if(v_invalidTier[i] ){v_tierArmedSide[i]=0 ;if(! na(v_tierBox[i] ) ){box.set_right(v_tierBox[i] , $.bar_index ) ;v_tierBox[i]=NaN ;}}else if($.bar_index > v_tierArmed[i] ){if($.low <= v_tierOBHi[i] && $.high >= v_tierOBLo[i] ){v_tierTouched[i]=true ;}if(v_tierTouched[i] && ! v_tierRbbL[i] && ! v_tierRbbS[i] && ! v_tierDirectL[i] && ! v_tierDirectS[i] ){v_tierRetestL[i]=v_tierArmedSide[i] == 1 && $.close > v_tierOBHi[i] && $.close > v_breakHigh[i] && $.close > $.open && (na(v_tierLastL[i] ) || $.bar_index - v_tierLastL[i] > 3 ) ;v_tierRetestS[i]=v_tierArmedSide[i] == - 1 && $.close < v_tierOBLo[i] && $.close < v_breakLow[i] && $.close < $.open && (na(v_tierLastS[i] ) || $.bar_index - v_tierLastS[i] > 3 ) ;}}}v_longSignal[i]=v_tierRbbL[i] || v_tierDirectL[i] || v_tierRetestL[i] ;v_shortSignal[i]=v_tierRbbS[i] || v_tierDirectS[i] || v_tierRetestS[i] ;if(v_longSignal[i] || v_shortSignal[i] ){if(v_longSignal[i] ){v_tierLastL[i]=$.bar_index ;}if(v_shortSignal[i] ){v_tierLastS[i]=$.bar_index ;}v_tierWeakL[i]=NaN ;v_tierWeakS[i]=NaN ;v_tierArmedSide[i]=0 ;if(! na(v_tierBox[i] ) ){box.set_right(v_tierBox[i] , $.bar_index ) ;v_tierBox[i]=NaN ;}}if(! na(v_tierPrevHi[i] ) && v_tierCount[i] > 1 ){if(H("close",(1 )) <= v_tierPrevHi[i] && $.close > v_tierPrevHi[i] ){v_tierCrossL[i]=NaN ;for(let l_tierJ=(1 ),$e=(12 ),$s=Math.abs(1)*(l_tierJ>$e?-1:1);$s>0?l_tierJ<=$e:$s<0&&l_tierJ>=$e;l_tierJ+=$s,$e=(12 )){if(H("close",(l_tierJ )) < H("open",(l_tierJ )) && na(v_tierCrossL[i] ) ){v_tierCrossL[i]=$.bar_index - l_tierJ ;v_tierCrossLHi[i]=H("high",(l_tierJ )) ;v_tierCrossLLo[i]=H("low",(l_tierJ )) ;}}if(! na(v_tierCrossL[i] ) && $.close - v_tierCrossLHi[i] < 0.5 * v_priorAtr[i] ){v_tierCrossL[i]=NaN ;}}if(H("close",(1 )) >= v_tierPrevLo[i] && $.close < v_tierPrevLo[i] ){v_tierCrossS[i]=NaN ;for(let l_tierK=(1 ),$e=(12 ),$s=Math.abs(1)*(l_tierK>$e?-1:1);$s>0?l_tierK<=$e:$s<0&&l_tierK>=$e;l_tierK+=$s,$e=(12 )){if(H("close",(l_tierK )) > H("open",(l_tierK )) && na(v_tierCrossS[i] ) ){v_tierCrossS[i]=$.bar_index - l_tierK ;v_tierCrossSHi[i]=H("high",(l_tierK )) ;v_tierCrossSLo[i]=H("low",(l_tierK )) ;}}if(! na(v_tierCrossS[i] ) && v_tierCrossSLo[i] - $.close < 0.5 * v_priorAtr[i] ){v_tierCrossS[i]=NaN ;}}}if($.time == v_tierDay[i] + 84600000 && v_tierCount[i] == 48 ){if(! na(v_tierPrevHi[i] ) && ! na(v_tierPrevLo[i] ) ){v_tierNextDir[i]=$.close > v_tierPrevHi[i] ? 1 : $.close < v_tierPrevLo[i] ? - 1 : v_tierDir[i] ;if($unequal(v_tierNextDir[i],v_tierDir[i]) && v_tierDir[i] != 0 ){if($unequal(v_tierArmedSide[i],0) ){v_tierArmedSide[i]=0 ;if(! na(v_tierBox[i] ) ){box.set_right(v_tierBox[i] , $.bar_index ) ;v_tierBox[i]=NaN ;}}if(v_tierNextDir[i] == 1 && ! na(v_tierWeakL[i] ) && ! na(v_tierCrossL[i] ) ){v_tierArmed[i]=$.bar_index ;v_tierArmedSide[i]=1 ;v_tierOBHi[i]=v_tierCrossLHi[i] ;v_tierOBLo[i]=v_tierCrossLLo[i] ;v_tierTouched[i]=false ;v_tierWeakL[i]=NaN ;if(v_tierBoxes[i] ){v_tierBox[i]=box.new({__n:1,left:v_tierCrossL[i] , right:$.bar_index + 336 , top:v_tierOBHi[i] , bottom:v_tierOBLo[i] , border_width:1 , border_color:color.new("#80BFFF" , 30 ) , bgcolor:color.new("#80BFFF" , 90 ) }) ;}}if(v_tierNextDir[i] == - 1 && ! na(v_tierWeakS[i] ) && ! na(v_tierCrossS[i] ) ){v_tierArmed[i]=$.bar_index ;v_tierArmedSide[i]=- 1 ;v_tierOBHi[i]=v_tierCrossSHi[i] ;v_tierOBLo[i]=v_tierCrossSLo[i] ;v_tierTouched[i]=false ;v_tierWeakS[i]=NaN ;if(v_tierBoxes[i] ){v_tierBox[i]=box.new({__n:1,left:v_tierCrossS[i] , right:$.bar_index + 336 , top:v_tierOBHi[i] , bottom:v_tierOBLo[i] , border_width:1 , border_color:color.new("#F28B82" , 30 ) , bgcolor:color.new("#F28B82" , 90 ) }) ;}}}if(v_tierDir[i] == 0 && v_tierNextDir[i] == 0 ){v_tierNextDir[i]=v_tierDHi[i] > v_tierPrevHi[i] && v_tierDLo[i] > v_tierPrevLo[i] ? 1 : v_tierDHi[i] < v_tierPrevHi[i] && v_tierDLo[i] < v_tierPrevLo[i] ? - 1 : 0 ;}v_tierDir[i]=v_tierNextDir[i] ;}v_tierPrevHi[i]=v_tierDHi[i] ;v_tierPrevLo[i]=v_tierDLo[i] ;}}$.plotshape(78,v_longSignal[i] , {__n:1,title:"Long etiketi" , text:"LONG" , color:v_rbbOutputLong[i] ? "#2563EB" : v_longColor[i] , textcolor:color.white , style:$.shape.labelup , location:$.location.belowbar , size:$.size.tiny }) ;$.plotshape(79,v_shortSignal[i] , {__n:1,title:"Short etiketi" , text:"SHORT" , color:v_rbbOutputShort[i] ? "#EA580C" : v_shortColor[i] , textcolor:color.white , style:$.shape.labeldown , location:$.location.abovebar , size:$.size.tiny }) ;alertcondition(80,v_longSignal[i] , {__n:1,title:"Long" , message:"LONG | {{ticker}} | {{interval}} | Kapanış: {{close}}" }) ;alertcondition(81,v_shortSignal[i] , {__n:1,title:"Short" , message:"SHORT | {{ticker}} | {{interval}} | Kapanış: {{close}}" }) ;};}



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
    const key=rt.out.meta.title==='REV-CZF'&&(title==='RBB ana dönüş kuralı (34/12)'||title==='RBB ana dönüş kuralı (Pivot/12)')?'RBB ana dönüş kuralı (34/8)':compatV6&&o.group?o.group+' / '+(title||o.inline||'girdi')+(title?'':' / '+id):title;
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
  opt=opt||{};const R=makeRT(bars,opt);const out=R.rt.out;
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


const REV_SOURCE="//@version=6\nindicator(\"REV-CZF\", shorttitle=\"REV-CZF\", overlay=true, max_boxes_count=200, pc_keep_rbb_history=true)\n\n// Yeni, bağımsız dip/tepe çekirdeği. Sadece tamamlanmış mumlar.\ncolor longColor = input.color(color.teal, \"Long rengi\")\ncolor shortColor = input.color(color.purple, \"Short rengi\")\nbool showWatch = input.bool(true, \"Dönüş izleme seviyesi\")\nbool volumeSupport = input.bool(true, \"Hacim teyidi (önceki 3 mum ortalaması)\")\nbool repeatConfirm = input.bool(true, \"Başarısız dönüşte yeniden yapı teyidi\")\nbool hourConfirm = input.bool(true, \"1 Saat · Güçlü karşı trend teyidi\")\nbool shockConfirm = input.bool(true, \"1 Saat · Aşırı hacimli dönüş teyidi\")\nbool structureConfirm = input.bool(true, \"1 Saat · Sığ ve gecikmiş dönüş teyidi\")\nbool lateConfirm = input.bool(true, \"1 Saat · Zayıf son teyit filtresi\")\nbool qualityConfirm = input.bool(true, \"1 Saat · Karşı trend zayıf yapı filtresi\")\nbool researchConfirm = input.bool(true, \"1 Saat · İki yıllık güçlü dönüş teyidi\")\nbool researchReject = input.bool(true, \"1 Saat · İki yıllık zayıf dönüş filtresi\")\nbool researchRejectActive = researchReject and timeframe.isintraday and timeframe.multiplier == 60\nbool researchActive = researchConfirm and timeframe.isintraday and timeframe.multiplier == 60\nbool instantConfirm = input.bool(true, \"1 Saat · Sert iki mum dönüşü\")\nbool rangeConfirm = input.bool(false, \"1 Saat · Sıkışma sonrası kırılım (deneysel)\")\nbool qualityActive = qualityConfirm and timeframe.isintraday and timeframe.multiplier == 60\nbool instantActive = instantConfirm and timeframe.isintraday and timeframe.multiplier == 60\nbool rangeActive = rangeConfirm and timeframe.isintraday and timeframe.multiplier == 60\nbool baseConfirm = input.bool(true, \"1 Saat · Çift dip/tepe taban dönüşü\")\nbool lateActive = lateConfirm and timeframe.isintraday and timeframe.multiplier == 60\nbool baseActive = baseConfirm and timeframe.isintraday and timeframe.multiplier == 60\nbool structureActive = structureConfirm and timeframe.isintraday and timeframe.multiplier == 60\nbool shockActive = shockConfirm and timeframe.isintraday and timeframe.multiplier == 60\n\nfloat tr = math.max(high - low, math.max(math.abs(high - nz(close[1], open)), math.abs(low - nz(close[1], open))))\nvar float rangeAtr = na\nrangeAtr := na(rangeAtr[1]) ? tr : (13 * rangeAtr[1] + tr) / 14\nfloat priorAtr = rangeAtr[1]\nfloat priorHigh = ta.highest(high[1], 12)\nfloat priorLow = ta.lowest(low[1], 12)\nfloat breakHigh = ta.highest(high[1], 2)\nfloat breakLow = ta.lowest(low[1], 2)\nfloat repeatHigh = ta.highest(high[1], 3)\nfloat repeatLow = ta.lowest(low[1], 3)\nfloat prevVol = ta.sma(volume[1], 3)\nbool volumeOK = not volumeSupport or (not na(prevVol) and prevVol > 0 and volume >= prevVol)\n\nvar int buyAt = na\nvar float buyExtreme = na\nvar float buyLevel = na\nvar float buyAtr = na\nvar int sellAt = na\nvar float sellExtreme = na\nvar float sellLevel = na\nvar float sellAtr = na\nvar int lastBuy = na\nvar int lastSell = na\nvar int confirmedSide = 0\nvar float confirmedExtreme = na\nvar bool confirmedFailed = false\nvar bool buyShock = false\nvar bool sellShock = false\nbool longException = false\nbool shortException = false\nvar int shockSide = 0\nvar int shockAt = na\nint buyAgeNow = 0\nint sellAgeNow = 0\nbool baseTriggeredLong = false\nbool baseTriggeredShort = false\nbool rawLong = false\nbool rawShort = false\nbool longSignal = false\nbool shortSignal = false\n\nif barstate.isconfirmed and bar_index >= 20 and not na(priorAtr) and priorAtr > 0\n    // Önceki 12 mumun dibini süpüren ve 3 ATR'lik hareketi tamamlayan aday.\n    if low < priorLow and priorHigh - low >= 3 * priorAtr\n        buyAt := bar_index\n        buyExtreme := low\n        buyLevel := priorLow\n        buyAtr := priorAtr\n        buyShock := shockActive and not na(prevVol) and prevVol > 0 and volume >= 4 * prevVol and high - low >= 1.5 * priorAtr and close > buyLevel and close > open\n    if high > priorHigh and high - priorLow >= 3 * priorAtr\n        sellAt := bar_index\n        sellExtreme := high\n        sellLevel := priorHigh\n        sellAtr := priorAtr\n        sellShock := shockActive and not na(prevVol) and prevVol > 0 and volume >= 4 * prevVol and high - low >= 1.5 * priorAtr and close < sellLevel and close < open\n\n    longException := shockActive and buyShock and not na(buyAt) and bar_index - buyAt <= 3 and (close-open)/math.max(high-low, 0.000000001) >= 0.5\n    shortException := shockActive and sellShock and not na(sellAt) and bar_index - sellAt <= 3 and (open-close)/math.max(high-low, 0.000000001) >= 0.5\n    if not na(buyAt)\n        if bar_index - buyAt > 6\n            buyAt := na\n        else if close > buyLevel and close > breakHigh and close - buyExtreme >= 0.75 * buyAtr and (volumeOK or longException) and (na(lastBuy) or bar_index - lastBuy > 6)\n            buyAgeNow := bar_index - buyAt\n            rawLong := true\n            lastBuy := bar_index\n            buyAt := na\n    if not na(sellAt)\n        if bar_index - sellAt > 6\n            sellAt := na\n        else if close < sellLevel and close < breakLow and sellExtreme - close >= 0.75 * sellAtr and (volumeOK or shortException) and (na(lastSell) or bar_index - lastSell > 6)\n            sellAgeNow := bar_index - sellAt\n            rawShort := true\n            lastSell := bar_index\n            sellAt := na\n\n    // A failed accepted reversal may not issue another same-direction signal\n    // unless the new confirmed close clears a wider (three-candle) structure.\n    // The first reversal and the opposite-direction signal are unchanged.\n    if confirmedSide == 1 and close < confirmedExtreme\n        confirmedFailed := true\n    if confirmedSide == -1 and close > confirmedExtreme\n        confirmedFailed := true\n    if rawLong and (not repeatConfirm or confirmedSide != 1 or not confirmedFailed or close > repeatHigh)\n        longSignal := true\n        confirmedSide := 1\n        confirmedExtreme := buyExtreme\n        confirmedFailed := false\n    if rawShort and (not repeatConfirm or confirmedSide != -1 or not confirmedFailed or close < repeatLow)\n        shortSignal := true\n        confirmedSide := -1\n        confirmedExtreme := sellExtreme\n        confirmedFailed := false\n\n           \n// One-hour only: don't call a weak counter-trend bounce a confirmed turn.\n// 4H direction is computed from completed, contiguous one-hour buckets;\n// the active 4H candle is never used to decide its own prior trend.\nbool hourActive = hourConfirm and timeframe.isintraday and timeframe.multiplier == 60\nint bucketMs = 14400000\nint hourMs = 3600000\nint bucketAt = int(math.floor(time / bucketMs)) * bucketMs\nvar int curBucket = na\nvar int curCount = 0\nvar float bucketHi = na\nvar float bucketLo = na\nvar float lastBucketHi = na\nvar float lastBucketLo = na\nvar float prevBucketHi = na\nvar float prevBucketLo = na\nvar float olderBucketHi = na\nvar float olderBucketLo = na\nvar int lastBucketAt = na\nvar int prevBucketAt = na\nvar int olderBucketAt = na\nvar int fourDir = 0\nif barstate.isconfirmed and (hourActive or structureActive or lateActive or qualityActive or rangeActive)\n    if na(curBucket) or bucketAt != curBucket\n        if curCount == 4 and not na(curBucket) and bucketAt == curBucket + bucketMs\n            if not na(lastBucketHi) and bucketHi < lastBucketHi and bucketLo < lastBucketLo\n                fourDir := -1\n            if not na(lastBucketHi) and bucketHi > lastBucketHi and bucketLo > lastBucketLo\n                fourDir := 1\n            olderBucketHi := prevBucketHi\n            olderBucketLo := prevBucketLo\n            olderBucketAt := prevBucketAt\n            prevBucketHi := lastBucketHi\n            prevBucketLo := lastBucketLo\n            prevBucketAt := lastBucketAt\n            lastBucketAt := curBucket\n            lastBucketHi := bucketHi\n            lastBucketLo := bucketLo\n        curBucket := bucketAt\n        curCount := 0\n        bucketHi := high\n        bucketLo := low\n    if time == curBucket + curCount * hourMs\n        curCount += 1\n        bucketHi := math.max(bucketHi, high)\n        bucketLo := math.min(bucketLo, low)\n\nfloat old12Hi = ta.highest(high[13], 12)\nfloat old12Lo = ta.lowest(low[13], 12)\nfloat sixHi = ta.highest(high[1], 6)\nfloat sixLo = ta.lowest(low[1], 6)\nbool persistentDown = priorHigh < old12Hi and priorLow < old12Lo\nbool persistentUp = priorHigh > old12Hi and priorLow > old12Lo\nfloat candleSpan = math.max(high-low, 0.000000001)\nbool strongVolume = not na(prevVol) and prevVol > 0 and volume >= 1.25 * prevVol\nbool strongBullBody = (close-open)/candleSpan >= 0.65\nbool strongBearBody = (open-close)/candleSpan >= 0.65\nif hourActive and barstate.isconfirmed\n    if longSignal and fourDir == -1 and persistentDown and close <= sixHi and not strongVolume and not strongBullBody and not longException\n        longSignal := false\n    if shortSignal and fourDir == 1 and persistentUp and close >= sixLo and not strongVolume and not strongBearBody and not shortException\n        shortSignal := false\n\n// Exceptional sweep rejection: allow the full-body structural break even when the\n// shock candle inflated the trailing volume average. For up to 48 closed hourly\n// bars, an opposite signal must clear the prior six bars before being accepted.\nif shockActive and barstate.isconfirmed\n    if longSignal\n        if shockSide == -1 and not na(shockAt) and bar_index - shockAt <= 48\n            if close <= sixHi\n                longSignal := false\n            else\n                shockSide := 0\n        if longSignal and buyShock\n            shockSide := 1\n            shockAt := bar_index\n    if shortSignal\n        if shockSide == 1 and not na(shockAt) and bar_index - shockAt <= 48\n            if close >= sixLo\n                shortSignal := false\n            else\n                shockSide := 0\n        if shortSignal and sellShock\n            shockSide := -1\n            shockAt := bar_index\n\n// Only suppress shallow or stale reversals within a pronounced opposing 6h\n// structure. Require contiguous closed 4h candles; strong recoveries and\n// exceptional sweep confirmations remain valid. This is a signal quality\n// gate, not a stop-loss or a guarantee of reversal profitability.\nfloat oldSixHi = ta.highest(high[7], 6)\nfloat oldSixLo = ta.lowest(low[7], 6)\nbool sixFalling = oldSixHi - sixHi >= 0.4 * priorAtr and oldSixLo - sixLo >= 0.4 * priorAtr\nbool sixRising = sixHi - oldSixHi >= 0.4 * priorAtr and sixLo - oldSixLo >= 0.4 * priorAtr\nbool validFour1 = not na(lastBucketAt) and not na(prevBucketAt) and lastBucketAt - prevBucketAt == bucketMs and bucketAt - lastBucketAt == bucketMs\nbool validFour2 = validFour1 and not na(olderBucketAt) and prevBucketAt - olderBucketAt == bucketMs\nbool fourLower1 = validFour1 and lastBucketHi < prevBucketHi\nbool fourHigher1 = validFour1 and lastBucketLo > prevBucketLo\nbool fourLower2 = validFour2 and fourLower1 and prevBucketHi < olderBucketHi\nbool fourHigher2 = validFour2 and fourHigher1 and prevBucketLo > olderBucketLo\nbool shallowLong = not na(buyAtr) and buyAtr > 0 and (buyLevel-buyExtreme)/buyAtr < 0.25 and buyAgeNow >= 1 and fourLower2\nbool shallowShort = not na(sellAtr) and sellAtr > 0 and (sellExtreme-sellLevel)/sellAtr < 0.25 and sellAgeNow >= 1 and fourHigher2\nbool staleLong = buyAgeNow >= 6 and fourLower1\nbool staleShort = sellAgeNow >= 6 and fourHigher1\nbool doubleVolume = not na(prevVol) and prevVol > 0 and volume >= 2 * prevVol\nif structureActive and barstate.isconfirmed and not na(priorAtr) and priorAtr > 0\n    if longSignal and fourDir == -1 and sixFalling and close <= sixHi and not longException and close < lastBucketHi + 0.1 * priorAtr and not doubleVolume and close-buyExtreme < 3 * buyAtr and (shallowLong or staleLong)\n        longSignal := false\n    if shortSignal and fourDir == 1 and sixRising and close >= sixLo and not shortException and close > lastBucketLo - 0.1 * priorAtr and not doubleVolume and sellExtreme-close < 3 * sellAtr and (shallowShort or staleShort)\n        shortSignal := false\n\n// A sweep near expiry with barely any volume and only a marginal recovery\n// of the prior closed 4h boundary is insufficient within falling/rising 6h structure.\nbool sixDown = sixHi < oldSixHi and sixLo < oldSixLo\nbool sixUp = sixHi > oldSixHi and sixLo > oldSixLo\nbool weakLateVol = not na(prevVol) and prevVol > 0 and volume < 1.2 * prevVol\nif lateActive and barstate.isconfirmed and not na(priorAtr) and priorAtr > 0\n    if longSignal and fourDir == -1 and sixDown and close <= sixHi and not longException and buyAgeNow >= 5 and close-buyExtreme < 2.5 * buyAtr and close < lastBucketHi + 0.25 * priorAtr and weakLateVol\n        longSignal := false\n    if shortSignal and fourDir == 1 and sixUp and close >= sixLo and not shortException and sellAgeNow >= 5 and sellExtreme-close < 2.5 * sellAtr and close > lastBucketLo - 0.25 * priorAtr and weakLateVol\n        shortSignal := false\n\n// Distinct, rare delayed base pattern. Initial severe sweep remains watched\n// if its extreme is intact, and a near-level high-volume retest develops.\n// Then only a confirmed directional closing break is allowed.\nvar int baseBuyAt = na\nvar float baseBuyExt = na\nvar float baseBuyAtr = na\nvar int baseBuyRet = na\nvar int baseSellAt = na\nvar float baseSellExt = na\nvar float baseSellAtr = na\nvar int baseSellRet = na\nvar int baseLastLong = na\nvar int baseLastShort = na\nbool baseVolume = not na(prevVol) and prevVol > 0 and volume >= 2 * prevVol\nbool retestVolume = not na(prevVol) and prevVol > 0 and volume >= 3 * prevVol\nif baseActive and barstate.isconfirmed and bar_index >= 72 and not na(priorAtr) and priorAtr > 0\n    if not na(time[1]) and time - time[1] != hourMs\n        baseBuyAt := na\n        baseSellAt := na\n        baseBuyRet := na\n        baseSellRet := na\n    if not na(baseBuyAt) and (bar_index-baseBuyAt > 84 or low < baseBuyExt)\n        baseBuyAt := na\n        baseBuyRet := na\n    if not na(baseSellAt) and (bar_index-baseSellAt > 84 or high > baseSellExt)\n        baseSellAt := na\n        baseSellRet := na\n    if na(baseBuyAt) and low < priorLow and priorHigh-low >= 5 * priorAtr\n        baseBuyAt := bar_index\n        baseBuyExt := low\n        baseBuyAtr := priorAtr\n        baseBuyRet := na\n    if na(baseSellAt) and high > priorHigh and high-priorLow >= 5 * priorAtr\n        baseSellAt := bar_index\n        baseSellExt := high\n        baseSellAtr := priorAtr\n        baseSellRet := na\n    if not na(baseBuyAt)\n        if longSignal\n            baseBuyAt := na\n            baseBuyRet := na\n            baseLastLong := bar_index\n        else\n            if bar_index-baseBuyAt >= 8 and bar_index-baseBuyAt <= 36 and low < sixLo and low-baseBuyExt <= 0.75*baseBuyAtr and retestVolume and high-low >= 1.25*priorAtr\n                baseBuyRet := bar_index\n            if not na(baseBuyRet) and bar_index-baseBuyRet >= 6 and bar_index-baseBuyRet <= 48 and close-sixHi >= 0.2*priorAtr and baseVolume and (close-open)/candleSpan >= 0.5 and close-baseBuyExt >= 2*baseBuyAtr and (na(baseLastLong) or bar_index-baseLastLong > 12)\n                longSignal := true\n                baseTriggeredLong := true\n                baseLastLong := bar_index\n                baseBuyAt := na\n                baseBuyRet := na\n    if not na(baseSellAt)\n        if shortSignal\n            baseSellAt := na\n            baseSellRet := na\n            baseLastShort := bar_index\n        else\n            if bar_index-baseSellAt >= 8 and bar_index-baseSellAt <= 36 and high > sixHi and baseSellExt-high <= 0.75*baseSellAtr and retestVolume and high-low >= 1.25*priorAtr\n                baseSellRet := bar_index\n            if not na(baseSellRet) and bar_index-baseSellRet >= 6 and bar_index-baseSellRet <= 48 and sixLo-close >= 0.2*priorAtr and baseVolume and (open-close)/candleSpan >= 0.5 and baseSellExt-close >= 2*baseSellAtr and (na(baseLastShort) or bar_index-baseLastShort > 12)\n                shortSignal := true\n                baseTriggeredShort := true\n                baseLastShort := bar_index\n                baseSellAt := na\n                baseSellRet := na\n\n// Weak counter-trend micro reactions are not full reversals. Keep the\n// previous exceptional-base and strong confirmed reversal paths intact.\nfloat buySweepNorm = (buyLevel-buyExtreme)/buyAtr\nfloat sellSweepNorm = (sellExtreme-sellLevel)/sellAtr\nfloat buyRecoveryNorm = (close-buyExtreme)/buyAtr\nfloat sellRecoveryNorm = (sellExtreme-close)/sellAtr\nfloat falling6 = math.min(oldSixHi-sixHi,oldSixLo-sixLo)/priorAtr\nfloat rising6 = math.min(sixHi-oldSixHi,sixLo-oldSixLo)/priorAtr\nfloat volRatio = volume/math.max(nz(prevVol,0),0.000000001)\nfloat buyClear4 = (close-lastBucketHi)/priorAtr\nfloat sellClear4 = (lastBucketLo-close)/priorAtr\nfloat buyBreak6 = (close-sixHi)/priorAtr\nfloat sellBreak6 = (sixLo-close)/priorAtr\nbool weakBuyA = buyClear4 < 0.1 and buyRecoveryNorm < 2 and ((buySweepNorm < 0.2 and buyRecoveryNorm < 1.5) or (buyAgeNow >= 5 and (close-open)/candleSpan < 0.35))\nbool weakSellA = sellClear4 < 0.1 and sellRecoveryNorm < 2 and ((sellSweepNorm < 0.2 and sellRecoveryNorm < 1.5) or (sellAgeNow >= 5 and (open-close)/candleSpan < 0.35))\nbool weakBuyB = (buySweepNorm < 0.25 and buyRecoveryNorm < 2 and buyClear4 < 0.1 and buyBreak6 < 0.1 and volRatio < 1.5) or (buyRecoveryNorm < 2 and buySweepNorm < 0.6 and falling6 >= 0.8 and buyBreak6 < 0 and buyClear4 < 0 and volRatio < 1.5) or (buyAgeNow >= 6 and buyBreak6 < 0 and buyClear4 < 0 and volRatio < 1.5)\nbool weakSellB = (sellSweepNorm < 0.25 and sellRecoveryNorm < 2 and sellClear4 < 0.1 and sellBreak6 < 0.1 and volRatio < 1.5) or (sellRecoveryNorm < 2 and sellSweepNorm < 0.6 and rising6 >= 0.8 and sellBreak6 < 0 and sellClear4 < 0 and volRatio < 1.5) or (sellAgeNow >= 6 and sellBreak6 < 0 and sellClear4 < 0 and volRatio < 1.5)\nif qualityActive and barstate.isconfirmed and not na(priorAtr) and priorAtr > 0 and validFour1\n    if longSignal and not baseTriggeredLong and not longException and fourDir == -1 and falling6 >= 0.15 and close < priorHigh and (weakBuyA or weakBuyB)\n        longSignal := false\n    if shortSignal and not baseTriggeredShort and not shortException and fourDir == 1 and rising6 >= 0.15 and close > priorLow and (weakSellA or weakSellB)\n        shortSignal := false\n\n// Rare two-candle reversal following a capitulation impulse. Strong\n// opposite candle must engulf the body and sweep the 24h extreme.\nfloat high24 = ta.highest(high[1],24)\nfloat low24 = ta.lowest(low[1],24)\nfloat priorVol3 = ta.sma(volume[2],3)\nfloat prevSpan = math.max(high[1]-low[1],0.000000001)\nif instantActive and barstate.isconfirmed and bar_index >= 24 and not na(priorAtr) and priorAtr > 0 and not na(priorVol3) and priorVol3 > 0 and volume[1] >= 3*priorVol3 and volRatio >= 2 and high-low >= 2.5*priorAtr\n    if not longSignal and (open[1]-close[1])/prevSpan >= 0.6 and (close-open)/candleSpan >= 0.65 and close > open[1] and low < low24 and close-low >= 2*priorAtr and high24-low >= 4*priorAtr\n        longSignal := true\n    if not shortSignal and (close[1]-open[1])/prevSpan >= 0.6 and (open-close)/candleSpan >= 0.65 and close < open[1] and high > high24 and high-close >= 2*priorAtr and high-low24 >= 4*priorAtr\n        shortSignal := true\n\n// Experimental delayed range escape. Kept off by default because broader\n// cross-pair evidence is mixed. The original swing must stay intact and\n// compression, volume, structural breakout and next close must all confirm.\nvar int rangeBuyAt = na\nvar float rangeBuyExt = na\nvar float rangeBuyAtr = na\nvar int rangeBuyBreakAt = na\nvar float rangeBuyBreakLevel = na\nvar float rangeBuyBreakAtr = na\nvar float rangeBuyBreakClose = na\nvar int rangeSellAt = na\nvar float rangeSellExt = na\nvar float rangeSellAtr = na\nvar int rangeSellBreakAt = na\nvar float rangeSellBreakLevel = na\nvar float rangeSellBreakAtr = na\nvar float rangeSellBreakClose = na\nvar int rangeLastLong = na\nvar int rangeLastShort = na\nfloat sixRange = sixHi-sixLo\nfloat olderSixRange = oldSixHi-oldSixLo\nfloat vol6 = ta.sma(volume[1],6)\nfloat vol24 = ta.sma(volume[1],24)\nbool rangeImpulse = not na(vol6) and vol6 > 0 and not na(vol24) and vol24 > 0 and volume >= 2.5*vol6 and high-low >= 1.5*priorAtr and (volume >= 1.5*vol24 or (sixRange <= priorAtr and volume >= 4*vol6))\nbool compression = sixRange <= 2.1*priorAtr and sixRange <= 0.85*olderSixRange\nif rangeActive and barstate.isconfirmed and bar_index >= 48 and not na(priorAtr) and priorAtr > 0\n    if not na(time[1]) and time-time[1] != hourMs\n        rangeBuyAt := na\n        rangeSellAt := na\n        rangeBuyBreakAt := na\n        rangeSellBreakAt := na\n    if not na(rangeBuyAt) and (bar_index-rangeBuyAt > 24 or low < rangeBuyExt)\n        rangeBuyAt := na\n        rangeBuyBreakAt := na\n    if not na(rangeSellAt) and (bar_index-rangeSellAt > 24 or high > rangeSellExt)\n        rangeSellAt := na\n        rangeSellBreakAt := na\n    if na(rangeBuyAt) and low < priorLow and high24-low >= 5*priorAtr\n        rangeBuyAt := bar_index\n        rangeBuyExt := low\n        rangeBuyAtr := priorAtr\n    if na(rangeSellAt) and high > priorHigh and high-low24 >= 5*priorAtr\n        rangeSellAt := bar_index\n        rangeSellExt := high\n        rangeSellAtr := priorAtr\n    if not na(rangeBuyAt)\n        if longSignal\n            rangeBuyAt := na\n            rangeBuyBreakAt := na\n            rangeLastLong := bar_index\n        else\n            if not na(rangeBuyBreakAt)\n                if bar_index == rangeBuyBreakAt+1 and close-rangeBuyBreakLevel >= 0.1*rangeBuyBreakAtr and close-rangeBuyBreakClose >= -0.5*rangeBuyBreakAtr and low >= rangeBuyExt\n                    longSignal := true\n                    rangeLastLong := bar_index\n                    rangeBuyAt := na\n                rangeBuyBreakAt := na\n            if not na(rangeBuyAt) and bar_index-rangeBuyAt >= 7 and compression and rangeImpulse and validFour1 and close-lastBucketHi >= 0.5*priorAtr and close-sixHi >= 0.2*priorAtr and volRatio >= 2 and (close-open)/candleSpan >= 0.5 and close-rangeBuyExt >= 1.75*rangeBuyAtr and (na(rangeLastLong) or bar_index-rangeLastLong > 12)\n                rangeBuyBreakAt := bar_index\n                rangeBuyBreakLevel := sixHi\n                rangeBuyBreakAtr := priorAtr\n                rangeBuyBreakClose := close\n    if not na(rangeSellAt)\n        if shortSignal\n            rangeSellAt := na\n            rangeSellBreakAt := na\n            rangeLastShort := bar_index\n        else\n            if not na(rangeSellBreakAt)\n                if bar_index == rangeSellBreakAt+1 and rangeSellBreakLevel-close >= 0.1*rangeSellBreakAtr and rangeSellBreakClose-close >= -0.5*rangeSellBreakAtr and high <= rangeSellExt\n                    shortSignal := true\n                    rangeLastShort := bar_index\n                    rangeSellAt := na\n                rangeSellBreakAt := na\n            if not na(rangeSellAt) and bar_index-rangeSellAt >= 7 and compression and rangeImpulse and validFour1 and lastBucketLo-close >= 0.5*priorAtr and sixLo-close >= 0.2*priorAtr and volRatio >= 2 and (open-close)/candleSpan >= 0.5 and rangeSellExt-close >= 1.75*rangeSellAtr and (na(rangeLastShort) or bar_index-rangeLastShort > 12)\n                rangeSellBreakAt := bar_index\n                rangeSellBreakLevel := sixLo\n                rangeSellBreakAtr := priorAtr\n                rangeSellBreakClose := close\n\n// A small recovery within a persistent opposing six-bar range, without\n// a real six-bar closing break, is a weak original raw reversal. Learned\n// on the earlier development sample and tested on separate periods.\nif researchRejectActive and barstate.isconfirmed and not na(priorAtr) and priorAtr > 0\n    if longSignal and rawLong and not longException and not baseTriggeredLong and not na(buyAtr) and buyAtr > 0 and close-buyExtreme <= 1.25*buyAtr and close <= sixHi and falling6 >= 0.25\n        longSignal := false\n    if shortSignal and rawShort and not shortException and not baseTriggeredShort and not na(sellAtr) and sellAtr > 0 and sellExtreme-close <= 1.25*sellAtr and close >= sixLo and rising6 >= 0.25\n        shortSignal := false\n\n// Causal discovery from the 2025 development sample; validated on both\n// 2026 halves and symbols not used to choose the rule. A recent actual\n// sweep, sizable prior move, recovery and six-candle closing break.\nint auditBuyAge = -ta.lowestbars(low,7)\nint auditSellAge = -ta.highestbars(high,7)\nfloat auditBuyExtreme = ta.lowest(low,7)\nfloat auditSellExtreme = ta.highest(high,7)\nfloat auditBuyPrior = priorLow[auditBuyAge]\nfloat auditSellPrior = priorHigh[auditSellAge]\nfloat auditBuyLeg = high24[auditBuyAge] - auditBuyExtreme\nfloat auditSellLeg = auditSellExtreme - low24[auditSellAge]\nvar int auditLastLong = na\nvar int auditLastShort = na\nif researchActive and barstate.isconfirmed and bar_index >= 48 and not na(priorAtr) and priorAtr > 0 and not na(prevVol) and prevVol > 0\n    bool auditVol = volume >= prevVol\n    bool auditSpan = priorHigh-priorLow >= 2.6*priorAtr\n    bool auditBuy = not na(auditBuyPrior) and auditBuyExtreme <= auditBuyPrior and auditBuyLeg >= 2.5*priorAtr and close-auditBuyExtreme >= 2.25*priorAtr and close >= sixHi and auditSpan and auditVol\n    bool auditSell = not na(auditSellPrior) and auditSellExtreme >= auditSellPrior and auditSellLeg >= 2.5*priorAtr and auditSellExtreme-close >= 2.25*priorAtr and close <= sixLo and auditSpan and auditVol\n    if not longSignal and not rawLong and auditBuy and (na(auditLastLong) or bar_index-auditLastLong > 6)\n        longSignal := true\n    if not shortSignal and not rawShort and auditSell and (na(auditLastShort) or bar_index-auditLastShort > 6)\n        shortSignal := true\n    if longSignal\n        auditLastLong := bar_index\n    if shortSignal\n        auditLastShort := bar_index\n\nplot(showWatch and not na(buyAt) ? buyLevel : na, title=\"Dip dönüşü izleme\", color=color.new(longColor, 20), linewidth=1, style=plot.style_stepline)\nplot(showWatch and not na(sellAt) ? sellLevel : na, title=\"Tepe dönüşü izleme\", color=color.new(shortColor, 20), linewidth=1, style=plot.style_stepline)\n// Seçici aşama: zayıf dönüşlerde kapanmış yeni yapı teyidini bekle.\nbool stagedConfirm = input.bool(true, \"1 Saat · Seçici ikinci dönüş onayı\")\nbool stagedActive = stagedConfirm and timeframe.isintraday and timeframe.multiplier == 60\nfloat stagedLow = ta.lowest(low, 6)\nfloat stagedHigh = ta.highest(high, 6)\nvar int stagedBuyAt = na\nvar int stagedSellAt = na\nvar float stagedBuyHigh = na\nvar float stagedBuyLow = na\nvar float stagedSellHigh = na\nvar float stagedSellLow = na\nif stagedActive and barstate.isconfirmed and bar_index >= 20 and not na(priorAtr) and priorAtr > 0\n    bool stagedBuyReady = false\n    bool stagedSellReady = false\n    if not na(stagedBuyAt)\n        if bar_index - stagedBuyAt > 3 or low < stagedBuyLow\n            stagedBuyAt := na\n        else if close > stagedBuyHigh\n            stagedBuyAt := na\n            stagedBuyReady := true\n    if not na(stagedSellAt)\n        if bar_index - stagedSellAt > 3 or high > stagedSellHigh\n            stagedSellAt := na\n        else if close < stagedSellLow\n            stagedSellAt := na\n            stagedSellReady := true\n    if longSignal and close - stagedLow < 1.75 * priorAtr and close - close[6] < 0.5 * priorAtr\n        longSignal := false\n        stagedBuyAt := bar_index\n        stagedBuyHigh := high\n        stagedBuyLow := stagedLow\n    if shortSignal and stagedHigh - close < 1.75 * priorAtr and close[6] - close < 0.5 * priorAtr\n        shortSignal := false\n        stagedSellAt := bar_index\n        stagedSellHigh := stagedHigh\n        stagedSellLow := low\n    longSignal := longSignal or stagedBuyReady\n    shortSignal := shortSignal or stagedSellReady\n\n// Genel dönüş geometrisi: sinyalden önce anlamlı hareket ve o ana kadar oluşmuş dönüm adayı.\nbool geometryConfirm = input.bool(true, \"1 Saat · Anlamlı dönüş yapısı\")\nbool geometryActive = geometryConfirm and timeframe.isintraday and timeframe.multiplier == 60\nfloat geoLeftLow = ta.lowest(low[1], 3)\nfloat geoLeftHigh = ta.highest(high[1], 3)\nfloat geoPastCloseHigh = ta.highest(close[1], 12)\nfloat geoPastCloseLow = ta.lowest(close[1], 12)\nbool rightPivotConfirm = input.bool(true, \"1 Saat · Tamamlanmış dip/tepe teyidi\")\nbool rightPivotActive = rightPivotConfirm and geometryActive\nbool geoWaitBuy0 = false\nbool geoWaitBuy1 = false\nbool geoWaitBuy2 = false\nbool geoWaitSell0 = false\nbool geoWaitSell1 = false\nbool geoWaitSell2 = false\nbool rightBuyConfirmed = low[3] < ta.lowest(low, 3)\nbool rightSellConfirmed = high[3] > ta.highest(high, 3)\nif geometryActive and barstate.isconfirmed and bar_index >= 30 and (longSignal or shortSignal)\n    bool geoLong = false\n    bool geoShort = false\n    bool matureBuy = false\n    bool matureSell = false\n    bool anchorBuy0 = false\n    bool anchorBuy1 = false\n    bool anchorBuy2 = false\n    bool anchorSell0 = false\n    bool anchorSell1 = false\n    bool anchorSell2 = false\n    for geoAge = 0 to 6\n        float geoLow = low[geoAge]\n        float geoHigh = high[geoAge]\n        bool geoBuy = geoLow < geoLeftLow[geoAge] and geoPastCloseHigh[geoAge] - geoLow >= 2 * priorAtr[geoAge]\n        bool geoSell = geoHigh > geoLeftHigh[geoAge] and geoHigh - geoPastCloseLow[geoAge] >= 2 * priorAtr[geoAge]\n        for geoStep = 1 to 3\n            if geoStep <= geoAge\n                if low[geoAge-geoStep] <= geoLow\n                    geoBuy := false\n                if high[geoAge-geoStep] >= geoHigh\n                    geoSell := false\n        geoLong := geoLong or geoBuy\n        geoShort := geoShort or geoSell\n        if geoAge >= 3\n            matureBuy := matureBuy or geoBuy\n            matureSell := matureSell or geoSell\n        if geoAge == 0\n            anchorBuy0 := geoBuy\n            anchorSell0 := geoSell\n        if geoAge == 1\n            anchorBuy1 := geoBuy\n            anchorSell1 := geoSell\n        if geoAge == 2\n            anchorBuy2 := geoBuy\n            anchorSell2 := geoSell\n    // Taban/çift dip-tepe dönüşleri farklı bir yapıdır; kendi doğrulamalarıyla korunur.\n    longSignal := longSignal and (geoLong or baseTriggeredLong)\n    shortSignal := shortSignal and (geoShort or baseTriggeredShort)\n    if rightPivotActive and longSignal and geoLong and not matureBuy\n        geoWaitBuy0 := anchorBuy0\n        geoWaitBuy1 := anchorBuy1\n        geoWaitBuy2 := anchorBuy2\n        longSignal := false\n    if rightPivotActive and shortSignal and geoShort and not matureSell\n        geoWaitSell0 := anchorSell0\n        geoWaitSell1 := anchorSell1\n        geoWaitSell2 := anchorSell2\n        shortSignal := false\nif rightPivotActive and barstate.isconfirmed and bar_index >= 33\n    bool confirmBuy = rightBuyConfirmed and (geoWaitBuy2[1] or (geoWaitBuy1[2] and not (geoWaitBuy2[2] and rightBuyConfirmed[1])) or (geoWaitBuy0[3] and not (geoWaitBuy2[3] and rightBuyConfirmed[2]) and not (geoWaitBuy1[3] and rightBuyConfirmed[1])))\n    bool confirmSell = rightSellConfirmed and (geoWaitSell2[1] or (geoWaitSell1[2] and not (geoWaitSell2[2] and rightSellConfirmed[1])) or (geoWaitSell0[3] and not (geoWaitSell2[3] and rightSellConfirmed[2]) and not (geoWaitSell1[3] and rightSellConfirmed[1])))\n    longSignal := longSignal or confirmBuy\n    shortSignal := shortSignal or confirmSell\n\n// Devam teyidi: dönüşün gerçek fiyat hareketiyle desteklenmesini bekle.\nbool followConfirm = input.bool(true, \"1 Saat · Hareket gücü teyidi (seçici)\")\nfloat followMin = input.float(2.0, \"Hareket gücü (ATR)\", minval=1.25, maxval=2.0, step=0.25)\nbool followActive = followConfirm and rightPivotActive\nbool rearmConfirm = input.bool(true, \"1 Saat · Bozulan dönüşü yeniden izle\")\nbool rearmActive = rearmConfirm and followActive and followMin == 2.0\nvar int rearmBuyStart = na\nvar int rearmSellStart = na\nvar int rearmBuyAt = na\nvar int rearmSellAt = na\nvar float rearmBuyExtreme = na\nvar float rearmSellExtreme = na\nbool followBuy3 = false\nbool followBuy4 = false\nbool followBuy5 = false\nbool followSell3 = false\nbool followSell4 = false\nbool followSell5 = false\nvar int lastFollowBuy = na\nvar int lastFollowSell = na\nif followActive and barstate.isconfirmed and bar_index >= 40 and (longSignal or shortSignal)\n    bool anyBuy = false\n    bool anySell = false\n    bool strongBuy = false\n    bool strongSell = false\n    float followAnchorLow = na\n    float followAnchorHigh = na\n    for followAge = 3 to 6\n        float followLow = low[followAge]\n        float followHigh = high[followAge]\n        bool buyAnchor = followLow < geoLeftLow[followAge] and geoPastCloseHigh[followAge]-followLow >= 2*priorAtr[followAge]\n        bool sellAnchor = followHigh > geoLeftHigh[followAge] and followHigh-geoPastCloseLow[followAge] >= 2*priorAtr[followAge]\n        for rightStep = 1 to 3\n            if low[followAge-rightStep] <= followLow\n                buyAnchor := false\n            if high[followAge-rightStep] >= followHigh\n                sellAnchor := false\n        float afterHigh = close\n        float afterLow = close\n        for afterStep = 1 to 5\n            if afterStep < followAge\n                afterHigh := math.max(afterHigh, close[afterStep])\n                afterLow := math.min(afterLow, close[afterStep])\n        anyBuy := anyBuy or buyAnchor\n        anySell := anySell or sellAnchor\n        if buyAnchor\n            followAnchorLow := na(followAnchorLow) ? followLow : math.min(followAnchorLow,followLow)\n        if sellAnchor\n            followAnchorHigh := na(followAnchorHigh) ? followHigh : math.max(followAnchorHigh,followHigh)\n        strongBuy := strongBuy or (buyAnchor and afterHigh-followLow >= followMin*priorAtr[followAge])\n        strongSell := strongSell or (sellAnchor and followHigh-afterLow >= followMin*priorAtr[followAge])\n        if followAge == 3\n            followBuy3 := buyAnchor and longSignal\n            followSell3 := sellAnchor and shortSignal\n        if followAge == 4\n            followBuy4 := buyAnchor and longSignal\n            followSell4 := sellAnchor and shortSignal\n        if followAge == 5\n            followBuy5 := buyAnchor and longSignal\n            followSell5 := sellAnchor and shortSignal\n    if longSignal and anyBuy and not strongBuy\n        longSignal := false\n        if rearmActive\n            rearmBuyStart := bar_index\n            rearmBuyAt := na\n            rearmBuyExtreme := followAnchorLow\n    else\n        followBuy3 := false\n        followBuy4 := false\n        followBuy5 := false\n    if shortSignal and anySell and not strongSell\n        shortSignal := false\n        if rearmActive\n            rearmSellStart := bar_index\n            rearmSellAt := na\n            rearmSellExtreme := followAnchorHigh\n    else\n        followSell3 := false\n        followSell4 := false\n        followSell5 := false\nif followActive and barstate.isconfirmed and bar_index >= 43\n    bool pendingLong4 = followBuy3[1] and (na(lastFollowBuy) or lastFollowBuy <= bar_index-1)\n    bool pendingLong5 = (followBuy3[2] and (na(lastFollowBuy) or lastFollowBuy <= bar_index-2)) or (followBuy4[1] and (na(lastFollowBuy) or lastFollowBuy <= bar_index-1))\n    bool pendingLong6 = (followBuy3[3] and (na(lastFollowBuy) or lastFollowBuy <= bar_index-3)) or (followBuy4[2] and (na(lastFollowBuy) or lastFollowBuy <= bar_index-2)) or (followBuy5[1] and (na(lastFollowBuy) or lastFollowBuy <= bar_index-1))\n    bool pendingShort4 = followSell3[1] and (na(lastFollowSell) or lastFollowSell <= bar_index-1)\n    bool pendingShort5 = (followSell3[2] and (na(lastFollowSell) or lastFollowSell <= bar_index-2)) or (followSell4[1] and (na(lastFollowSell) or lastFollowSell <= bar_index-1))\n    bool pendingShort6 = (followSell3[3] and (na(lastFollowSell) or lastFollowSell <= bar_index-3)) or (followSell4[2] and (na(lastFollowSell) or lastFollowSell <= bar_index-2)) or (followSell5[1] and (na(lastFollowSell) or lastFollowSell <= bar_index-1))\n    bool fireBuy = false\n    bool fireSell = false\n    if pendingLong4 or pendingLong5 or pendingLong6 or pendingShort4 or pendingShort5 or pendingShort6\n        for waitAge = 4 to 6\n            bool pendingBuy = (waitAge==4 and pendingLong4) or (waitAge==5 and pendingLong5) or (waitAge==6 and pendingLong6)\n            bool pendingSell = (waitAge==4 and pendingShort4) or (waitAge==5 and pendingShort5) or (waitAge==6 and pendingShort6)\n            if pendingBuy or pendingSell\n                float waitingLow = low[waitAge]\n                float waitingHigh = high[waitAge]\n                bool intactBuy = true\n                bool intactSell = true\n                for watchStep = 0 to 5\n                    if watchStep < waitAge\n                        if low[watchStep] <= waitingLow\n                            intactBuy := false\n                        if high[watchStep] >= waitingHigh\n                            intactSell := false\n                fireBuy := fireBuy or (pendingBuy and intactBuy and close-waitingLow >= followMin*priorAtr[waitAge])\n                fireSell := fireSell or (pendingSell and intactSell and waitingHigh-close >= followMin*priorAtr[waitAge])\n    if fireBuy\n        lastFollowBuy := bar_index\n        longSignal := true\n        rearmBuyStart := na\n        rearmBuyAt := na\n    if fireSell\n        lastFollowSell := bar_index\n        shortSignal := true\n        rearmSellStart := na\n        rearmSellAt := na\n\n// Yeniden izleme: ilk aday zayıf kaldığında sonraki 6 mumda yeni bir ekstremi izle.\nif rearmActive and barstate.isconfirmed and bar_index >= 43\n    if not na(rearmBuyStart) and bar_index > rearmBuyStart\n        if bar_index - rearmBuyStart > 12\n            rearmBuyStart := na\n            rearmBuyAt := na\n        else\n            if bar_index - rearmBuyStart <= 6 and low < rearmBuyExtreme\n                rearmBuyExtreme := low\n                rearmBuyAt := (low < geoLeftLow and geoPastCloseHigh-low >= 2*priorAtr) ? bar_index : na\n            else if not na(rearmBuyAt) and low <= rearmBuyExtreme\n                rearmBuyAt := na\n            if not na(rearmBuyAt)\n                int rebuyAge = bar_index-rearmBuyAt\n                if rebuyAge >= 3 and rebuyAge <= 6 and close-rearmBuyExtreme >= 2*priorAtr[rebuyAge]\n                    longSignal := true\n                    rearmBuyStart := na\n                    rearmBuyAt := na\n    if not na(rearmSellStart) and bar_index > rearmSellStart\n        if bar_index - rearmSellStart > 12\n            rearmSellStart := na\n            rearmSellAt := na\n        else\n            if bar_index-rearmSellStart <= 6 and high > rearmSellExtreme\n                rearmSellExtreme := high\n                rearmSellAt := (high > geoLeftHigh and high-geoPastCloseLow >= 2*priorAtr) ? bar_index : na\n            else if not na(rearmSellAt) and high >= rearmSellExtreme\n                rearmSellAt := na\n            if not na(rearmSellAt)\n                int resellAge = bar_index-rearmSellAt\n                if resellAge >= 3 and resellAge <= 6 and rearmSellExtreme-close >= 2*priorAtr[resellAge]\n                    shortSignal := true\n                    rearmSellStart := na\n                    rearmSellAt := na\n\n// Aynı tamamlanmış dönüm noktasından ikinci sinyal üretme.\nvar int usedLongPivot = na\nvar int prevUsedLongPivot = na\nvar int usedShortPivot = na\nvar int prevUsedShortPivot = na\nif rearmActive and barstate.isconfirmed and bar_index >= 43 and (longSignal or shortSignal)\n    bool eligibleBuyNow = false\n    bool eligibleSellNow = false\n    int chosenBuy = na\n    int chosenSell = na\n    for seenAge = 3 to 6\n        float seenLow = low[seenAge]\n        float seenHigh = high[seenAge]\n        bool seenBuy = seenLow < geoLeftLow[seenAge] and geoPastCloseHigh[seenAge]-seenLow >= 2*priorAtr[seenAge]\n        bool seenSell = seenHigh > geoLeftHigh[seenAge] and seenHigh-geoPastCloseLow[seenAge] >= 2*priorAtr[seenAge]\n        float seenMax = close\n        float seenMin = close\n        for seenStep = 0 to 5\n            if seenStep < 3\n                if low[seenAge-seenStep-1] <= seenLow\n                    seenBuy := false\n                if high[seenAge-seenStep-1] >= seenHigh\n                    seenSell := false\n            if seenStep < seenAge\n                seenMax := math.max(seenMax,close[seenStep])\n                seenMin := math.min(seenMin,close[seenStep])\n        seenBuy := seenBuy and seenMax-seenLow >= 2*priorAtr[seenAge]\n        seenSell := seenSell and seenHigh-seenMin >= 2*priorAtr[seenAge]\n        eligibleBuyNow := eligibleBuyNow or seenBuy\n        eligibleSellNow := eligibleSellNow or seenSell\n        int seenIndex = bar_index-seenAge\n        if seenBuy and na(chosenBuy) and (na(usedLongPivot) or seenIndex!=usedLongPivot) and (na(prevUsedLongPivot) or seenIndex!=prevUsedLongPivot)\n            chosenBuy := seenIndex\n        if seenSell and na(chosenSell) and (na(usedShortPivot) or seenIndex!=usedShortPivot) and (na(prevUsedShortPivot) or seenIndex!=prevUsedShortPivot)\n            chosenSell := seenIndex\n    if longSignal and eligibleBuyNow\n        if na(chosenBuy)\n            longSignal := false\n        else\n            prevUsedLongPivot := usedLongPivot\n            usedLongPivot := chosenBuy\n    if shortSignal and eligibleSellNow\n        if na(chosenSell)\n            shortSignal := false\n        else\n            prevUsedShortPivot := usedShortPivot\n            usedShortPivot := chosenSell\n\n// Ana dönüş kuralı: Onaylı sağ/sol pivot kırılımı + 12 tamamlanmış mum içinde bölge sınırının fitille aşılması.\nbool rbbMainEnabled = input.bool(true, \"RBB ana dönüş kuralı (Pivot/12)\")\nint rbbMainConfirmBars = 12\nint rbbPivotBars = input.int(6, \"RBB pivot sağ/sol mum\", minval=1, maxval=30)\nbool rbbPivotShow = input.bool(true, \"RBB HH/LH/HL/LL pivotları göster\")\nbool rbbMainShow = input.bool(true, \"RBB bölgelerini göster\")\ncolor rbbMainBuyFill = input.color(color.new(#80BFFF, 70), \"RBB LONG dolgu\")\ncolor rbbMainSellFill = input.color(color.new(#F28B82, 70), \"RBB SHORT dolgu\")\nint rbbMainBoxLength = input.int(90, \"RBB bölge uzunluğu\", minval=1, maxval=90)\nvar array<box> rbbMainBoxes = array.new_box()\nvar array<box> rbbMainTailBoxes = array.new_box()\nvar array<float> rbbMainBoxTops = array.new_float()\nvar array<float> rbbMainBoxBottoms = array.new_float()\nvar array<int> rbbMainBoxCreated = array.new_int()\nf_rbbMainAddZone(int anchor, float zoneTop, float zoneBottom, color fill) =>\n    if array.size(rbbMainBoxes) > 0\n        for bx = array.size(rbbMainBoxes)-1 to 0 by 1\n            bool recent = bar_index-array.get(rbbMainBoxCreated, bx) <= 120\n            bool overlap = zoneBottom <= array.get(rbbMainBoxTops, bx) and zoneTop >= array.get(rbbMainBoxBottoms, bx)\n            if recent and overlap\n                box.delete(array.get(rbbMainBoxes, bx))\n                box.delete(array.get(rbbMainTailBoxes, bx))\n            if not recent or overlap\n                array.remove(rbbMainTailBoxes, bx)\n                array.remove(rbbMainBoxes, bx)\n                array.remove(rbbMainBoxTops, bx)\n                array.remove(rbbMainBoxBottoms, bx)\n                array.remove(rbbMainBoxCreated, bx)\n    box zone = box.new(left=anchor, right=anchor+rbbMainBoxLength, top=zoneTop, bottom=zoneBottom, extend=extend.none, border_color=na, border_width=0, bgcolor=fill)\n    box tail = box.new(left=anchor+rbbMainBoxLength, right=anchor+144, top=zoneTop, bottom=zoneBottom, extend=extend.none, border_color=na, border_width=0, bgcolor=color.new(fill, 50))\n    array.push(rbbMainBoxes, zone)\n    array.push(rbbMainTailBoxes, tail)\n    array.push(rbbMainBoxTops, zoneTop)\n    array.push(rbbMainBoxBottoms, zoneBottom)\n    array.push(rbbMainBoxCreated, bar_index)\n\nfloat rbbMainPH = ta.pivothigh(high, rbbPivotBars, rbbPivotBars)\nfloat rbbMainPL = ta.pivotlow(low, rbbPivotBars, rbbPivotBars)\nvar float rbbMainLastPeak = na\nvar float rbbMainLastTrough = na\nvar int rbbMainUpAnchor = na\nvar int rbbMainDownAnchor = na\nvar float rbbMainUpZoneLow = na\nvar float rbbMainUpZoneHigh = na\nvar float rbbMainDownZoneHigh = na\nvar float rbbMainDownZoneLow = na\nvar bool rbbMainUpBroke = false\nvar bool rbbMainDownBroke = false\nvar int rbbMainShortOrigin = na\nvar int rbbMainLongOrigin = na\nvar int rbbMainShortAnchor = na\nvar int rbbMainLongAnchor = na\nvar int rbbMainLastShortAnchor = na\nvar int rbbMainLastLongAnchor = na\nvar float rbbMainShortExtreme = na\nvar float rbbMainLongExtreme = na\nvar float rbbMainShortBoundary = na\nvar float rbbMainShortZoneHigh = na\nvar float rbbMainLongBoundary = na\nvar float rbbMainLongZoneLow = na\nbool rbbMainLong = false\nbool rbbMainShort = false\nint rbbMainLongConfirmedOrigin = na\nint rbbMainShortConfirmedOrigin = na\nvar float rbbMainUpRunExtreme = na\nvar float rbbMainDownRunExtreme = na\nvar array<int> rbbFlipAt = array.new_int()\nvar array<int> rbbFlipSide = array.new_int()\nvar array<float> rbbFlipTop = array.new_float()\nvar array<float> rbbFlipBottom = array.new_float()\nbool rbbFlipLong = false\nbool rbbFlipShort = false\nif rbbMainEnabled and barstate.isconfirmed and bar_index >= 2*rbbPivotBars\n    bool rbbUp = close > open\n    bool rbbDown = close < open\n    bool rbbPriorUp = close[1] > open[1]\n    bool rbbPriorDown = close[1] < open[1]\n    if rbbUp\n        if not rbbPriorUp\n            rbbMainUpAnchor := rbbPriorDown ? bar_index-1 : na\n            rbbMainUpZoneLow := rbbPriorDown ? low[1] : na\n            rbbMainUpZoneHigh := rbbPriorDown ? high[1] : na\n            rbbMainUpBroke := false\n            rbbMainUpRunExtreme := na\n        if not na(rbbMainLastPeak) and high > rbbMainLastPeak and high[1] <= rbbMainLastPeak\n            rbbMainUpBroke := true\n    else\n        rbbMainUpAnchor := na\n        rbbMainUpBroke := false\n    if rbbDown\n        if not rbbPriorDown\n            rbbMainDownAnchor := rbbPriorUp ? bar_index-1 : na\n            rbbMainDownZoneHigh := rbbPriorUp ? high[1] : na\n            rbbMainDownZoneLow := rbbPriorUp ? low[1] : na\n            rbbMainDownBroke := false\n            rbbMainDownRunExtreme := na\n        if not na(rbbMainLastTrough) and low < rbbMainLastTrough and low[1] >= rbbMainLastTrough\n            rbbMainDownBroke := true\n    else\n        rbbMainDownAnchor := na\n        rbbMainDownBroke := false\n    // Each newly extended extreme restarts the 12-bar window of its uninterrupted run.\n    bool rbbNewShort = rbbUp and rbbMainUpBroke and not na(rbbMainUpAnchor) and not na(rbbMainLastPeak) and high > rbbMainLastPeak and (na(rbbMainLastShortAnchor) or rbbMainUpAnchor != rbbMainLastShortAnchor)\n    bool rbbNewLong = rbbDown and rbbMainDownBroke and not na(rbbMainDownAnchor) and not na(rbbMainLastTrough) and low < rbbMainLastTrough and (na(rbbMainLastLongAnchor) or rbbMainDownAnchor != rbbMainLastLongAnchor)\n    // A weaker high/low inside the run must never restart the clock.\n    rbbNewShort := rbbNewShort and (na(rbbMainUpRunExtreme) or high > rbbMainUpRunExtreme)\n    rbbNewLong := rbbNewLong and (na(rbbMainDownRunExtreme) or low < rbbMainDownRunExtreme)\n    if rbbNewShort\n        rbbMainUpRunExtreme := high\n    if rbbNewLong\n        rbbMainDownRunExtreme := low\n    if not na(rbbMainShortOrigin) and (bar_index-rbbMainShortOrigin > rbbMainConfirmBars or high > rbbMainShortExtreme)\n        if bar_index-rbbMainShortOrigin <= rbbMainConfirmBars and high > rbbMainShortExtreme and rbbDown and close < rbbMainShortExtreme and high > rbbMainLastPeak and not na(rbbMainShortAnchor)\n            rbbMainShortOrigin := bar_index\n            rbbMainShortExtreme := high\n        else\n            rbbMainShortOrigin := na\n    if not na(rbbMainLongOrigin) and (bar_index-rbbMainLongOrigin > rbbMainConfirmBars or low < rbbMainLongExtreme)\n        if bar_index-rbbMainLongOrigin <= rbbMainConfirmBars and low < rbbMainLongExtreme and rbbUp and close > rbbMainLongExtreme and low < rbbMainLastTrough and not na(rbbMainLongAnchor)\n            rbbMainLongOrigin := bar_index\n            rbbMainLongExtreme := low\n        else\n            rbbMainLongOrigin := na\n    if rbbNewShort\n        rbbMainShortOrigin := bar_index\n        rbbMainShortAnchor := rbbMainUpAnchor\n        rbbMainShortExtreme := high\n        rbbMainShortBoundary := rbbMainUpZoneLow\n        rbbMainShortZoneHigh := rbbMainUpZoneHigh\n    if rbbNewLong\n        rbbMainLongOrigin := bar_index\n        rbbMainLongAnchor := rbbMainDownAnchor\n        rbbMainLongExtreme := low\n        rbbMainLongBoundary := rbbMainDownZoneHigh\n        rbbMainLongZoneLow := rbbMainDownZoneLow\n    if not na(rbbMainShortOrigin) and bar_index > rbbMainShortOrigin and bar_index-rbbMainShortOrigin <= rbbMainConfirmBars and low < rbbMainShortBoundary\n        rbbMainShort := true\n        rbbMainShortConfirmedOrigin := rbbMainShortOrigin\n        rbbMainLastShortAnchor := rbbMainShortAnchor\n        rbbMainShortOrigin := na\n    if not na(rbbMainLongOrigin) and bar_index > rbbMainLongOrigin and bar_index-rbbMainLongOrigin <= rbbMainConfirmBars and high > rbbMainLongBoundary\n        rbbMainLong := true\n        rbbMainLongConfirmedOrigin := rbbMainLongOrigin\n        rbbMainLastLongAnchor := rbbMainLongAnchor\n        rbbMainLongOrigin := na\n// Pivot classes are known only after right-side bars close; offset is visual, never entry timing.\nbool rbbPivotH = rbbMainEnabled and rbbPivotShow and barstate.isconfirmed and not na(rbbMainPH)\nbool rbbPivotL = rbbMainEnabled and rbbPivotShow and barstate.isconfirmed and not na(rbbMainPL)\nbool rbbHH = rbbPivotH and not na(rbbMainLastPeak) and rbbMainPH>rbbMainLastPeak\nbool rbbLH = rbbPivotH and not na(rbbMainLastPeak) and rbbMainPH<rbbMainLastPeak\nbool rbbEQH = rbbPivotH and not na(rbbMainLastPeak) and rbbMainPH==rbbMainLastPeak\nbool rbbLL = rbbPivotL and not na(rbbMainLastTrough) and rbbMainPL<rbbMainLastTrough\nbool rbbHL = rbbPivotL and not na(rbbMainLastTrough) and rbbMainPL>rbbMainLastTrough\nbool rbbEQL = rbbPivotL and not na(rbbMainLastTrough) and rbbMainPL==rbbMainLastTrough\nplotshape(rbbHH,title=\"RBB HH\",text=\"HH\",style=shape.triangledown,location=location.abovebar,color=color.new(#F28B82,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbLH,title=\"RBB LH\",text=\"LH\",style=shape.triangledown,location=location.abovebar,color=color.new(#F28B82,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbEQH,title=\"RBB EQH\",text=\"EQH\",style=shape.triangledown,location=location.abovebar,color=color.new(#F28B82,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbPivotH and na(rbbMainLastPeak),title=\"RBB ilk tepe\",text=\"H\",style=shape.triangledown,location=location.abovebar,color=color.new(#F28B82,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbLL,title=\"RBB LL\",text=\"LL\",style=shape.triangleup,location=location.belowbar,color=color.new(#80BFFF,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbHL,title=\"RBB HL\",text=\"HL\",style=shape.triangleup,location=location.belowbar,color=color.new(#80BFFF,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbEQL,title=\"RBB EQL\",text=\"EQL\",style=shape.triangleup,location=location.belowbar,color=color.new(#80BFFF,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\nplotshape(rbbPivotL and na(rbbMainLastTrough),title=\"RBB ilk dip\",text=\"L\",style=shape.triangleup,location=location.belowbar,color=color.new(#80BFFF,25),textcolor=color.gray,size=size.tiny,offset=-rbbPivotBars)\n\n// Update known swing levels only after the current bar's decisions.\nif barstate.isconfirmed\n    if not na(rbbMainPH)\n        rbbMainLastPeak := rbbMainPH\n    if not na(rbbMainPL)\n        rbbMainLastTrough := rbbMainPL\n// Confirmed historical regions stay on the chart. Their right edge stops at 144 bars.\n// Only an overlapping region confirmed within the preceding 120 bars is deleted.\nif rbbMainShow and rbbMainLong and not rbbMainShort\n    f_rbbMainAddZone(rbbMainLongAnchor, rbbMainLongBoundary, rbbMainLongZoneLow, rbbMainBuyFill)\nif rbbMainShow and rbbMainShort and not rbbMainLong\n    f_rbbMainAddZone(rbbMainShortAnchor, rbbMainShortZoneHigh, rbbMainShortBoundary, rbbMainSellFill)\n// Every unexpired RBB retains independent flip state, even if a later non-overlapping zone forms.\n// A new overlapping zone supersedes the older region, just as the historical drawing does.\nif rbbMainEnabled and barstate.isconfirmed\n    bool rbbFreshLong = rbbMainLong and not rbbMainShort\n    bool rbbFreshShort = rbbMainShort and not rbbMainLong\n    bool rbbFresh = rbbFreshLong or rbbFreshShort\n    float rbbFreshTop = rbbFreshLong ? rbbMainLongBoundary : rbbMainShortZoneHigh\n    float rbbFreshBottom = rbbFreshLong ? rbbMainLongZoneLow : rbbMainShortBoundary\n    if array.size(rbbFlipAt) > 0\n        for fi = array.size(rbbFlipAt)-1 to 0 by 1\n            float fTop = array.get(rbbFlipTop, fi)\n            float fBottom = array.get(rbbFlipBottom, fi)\n            bool fOverlap = rbbFresh and rbbFreshBottom <= fTop and rbbFreshTop >= fBottom\n            if bar_index-array.get(rbbFlipAt, fi)>90 or fOverlap\n                array.remove(rbbFlipAt, fi)\n                array.remove(rbbFlipSide, fi)\n                array.remove(rbbFlipTop, fi)\n                array.remove(rbbFlipBottom, fi)\n            else\n                int fSide = array.get(rbbFlipSide, fi)\n                if fSide == -1 and close>fTop\n                    array.set(rbbFlipSide,fi,1)\n                    if not rbbFresh and not rbbFlipLong and not rbbFlipShort\n                        rbbFlipLong := true\n                else if fSide == 1 and close<fBottom\n                    array.set(rbbFlipSide,fi,-1)\n                    if not rbbFresh and not rbbFlipLong and not rbbFlipShort\n                        rbbFlipShort := true\n    if rbbFresh\n        array.push(rbbFlipAt,bar_index)\n        array.push(rbbFlipSide,rbbFreshLong ? 1 : -1)\n        array.push(rbbFlipTop,rbbFreshTop)\n        array.push(rbbFlipBottom,rbbFreshBottom)\nbool rbbOutputLong = (rbbMainLong and not rbbMainShort) or rbbFlipLong\nbool rbbOutputShort = (rbbMainShort and not rbbMainLong) or rbbFlipShort\nif rbbOutputLong\n    longSignal := true\n    shortSignal := false\nelse if rbbOutputShort\n    longSignal := false\n    shortSignal := true\n\n// 30m: strong reversal immediately, weak candidate only after a closed daily break and OB retest.\nbool tierEnabled = input.bool(true, \"30 Dk · Güçlü / günlük OB teyidi\")\nbool tierBoxes = input.bool(true, \"30 Dk · Günlük teyit emir bölgeleri\")\nbool tierActive = tierEnabled and timeframe.isintraday and timeframe.multiplier == 30\nfloat tierMedVol = ta.median(volume[1],20)\nfloat tierSixHi = ta.highest(high[1],6)\nfloat tierSixLo = ta.lowest(low[1],6)\nbool tierStrongL = not na(tierMedVol) and tierMedVol>0 and volume>=1.5*tierMedVol and (close-open)/candleSpan>=0.6 and high-low>=0.8*priorAtr and close>tierSixHi\nbool tierStrongS = not na(tierMedVol) and tierMedVol>0 and volume>=1.5*tierMedVol and (open-close)/candleSpan>=0.6 and high-low>=0.8*priorAtr and close<tierSixLo\nvar int tierDay = na\nvar int tierCount = 0\nvar float tierDHi = na\nvar float tierDLo = na\nvar float tierPrevHi = na\nvar float tierPrevLo = na\nvar int tierDir = 0\nvar int tierWeakL = na\nvar int tierWeakS = na\nvar int tierLastL = na\nvar int tierLastS = na\nvar int tierCrossL = na\nvar int tierCrossS = na\nvar float tierCrossLHi = na\nvar float tierCrossLLo = na\nvar float tierCrossSHi = na\nvar float tierCrossSLo = na\nvar int tierArmed = na\nvar int tierArmedSide = 0\nvar float tierOBHi = na\nvar float tierOBLo = na\nvar bool tierTouched = false\nvar box tierBox = na\nbool tierRbbL = false\nbool tierRbbS = false\nbool tierDirectL = false\nbool tierDirectS = false\nbool tierRetestL = false\nbool tierRetestS = false\nif tierActive and barstate.isconfirmed\n    int tierD = int(math.floor(time/86400000))*86400000\n    if na(tierDay) or tierD != tierDay\n        if not na(tierDay) and (tierD-tierDay > 86400000 or tierCount < 48)\n            tierPrevHi := na\n            tierPrevLo := na\n            tierDir := 0\n            tierArmedSide := 0\n            if not na(tierBox)\n                box.set_right(tierBox,bar_index)\n                tierBox := na\n        tierDay := tierD\n        tierCount := 0\n        tierDHi := high\n        tierDLo := low\n        tierCrossL := na\n        tierCrossS := na\n    if time == tierDay+tierCount*1800000\n        tierCount += 1\n        tierDHi := math.max(tierDHi,high)\n        tierDLo := math.min(tierDLo,low)\n    if not na(tierWeakL) and bar_index-tierWeakL>336\n        tierWeakL := na\n    if not na(tierWeakS) and bar_index-tierWeakS>336\n        tierWeakS := na\n    bool oldLong = longSignal\n    bool oldShort = shortSignal\n    longSignal := false\n    shortSignal := false\n    // All actual RBB confirmations and flips bypass weak-signal filters.\n    if rbbOutputLong\n        tierRbbL := true\n    else if rbbOutputShort\n        tierRbbS := true\n    if not tierRbbL and not tierRbbS\n        tierDirectL := oldLong and not oldShort and not rbbMainLong and tierStrongL and (na(tierLastL) or bar_index-tierLastL>3)\n        tierDirectS := oldShort and not oldLong and not rbbMainShort and tierStrongS and (na(tierLastS) or bar_index-tierLastS>3)\n        if oldLong and not rbbMainLong and not tierStrongL and (na(tierLastL) or bar_index-tierLastL>3)\n            tierWeakL := bar_index\n        if oldShort and not rbbMainShort and not tierStrongS and (na(tierLastS) or bar_index-tierLastS>3)\n            tierWeakS := bar_index\n    if tierArmedSide != 0\n        bool invalidTier = bar_index-tierArmed>336 or (tierArmedSide==1 and close<tierOBLo) or (tierArmedSide==-1 and close>tierOBHi)\n        if invalidTier\n            tierArmedSide := 0\n            if not na(tierBox)\n                box.set_right(tierBox,bar_index)\n                tierBox := na\n        else if bar_index>tierArmed\n            if low<=tierOBHi and high>=tierOBLo\n                tierTouched := true\n            if tierTouched and not tierRbbL and not tierRbbS and not tierDirectL and not tierDirectS\n                tierRetestL := tierArmedSide==1 and close>tierOBHi and close>breakHigh and close>open and (na(tierLastL) or bar_index-tierLastL>3)\n                tierRetestS := tierArmedSide==-1 and close<tierOBLo and close<breakLow and close<open and (na(tierLastS) or bar_index-tierLastS>3)\n    longSignal := tierRbbL or tierDirectL or tierRetestL\n    shortSignal := tierRbbS or tierDirectS or tierRetestS\n    if longSignal or shortSignal\n        if longSignal\n            tierLastL := bar_index\n        if shortSignal\n            tierLastS := bar_index\n        tierWeakL := na\n        tierWeakS := na\n        tierArmedSide := 0\n        if not na(tierBox)\n            box.set_right(tierBox,bar_index)\n            tierBox := na\n    // The order block is the nearest opposing candle before the actual break of yesterday's boundary.\n    if not na(tierPrevHi) and tierCount>1\n        if close[1]<=tierPrevHi and close>tierPrevHi\n            tierCrossL := na\n            for tierJ = 1 to 12\n                if close[tierJ]<open[tierJ] and na(tierCrossL)\n                    tierCrossL := bar_index-tierJ\n                    tierCrossLHi := high[tierJ]\n                    tierCrossLLo := low[tierJ]\n            if not na(tierCrossL) and close-tierCrossLHi<0.5*priorAtr\n                tierCrossL := na\n        if close[1]>=tierPrevLo and close<tierPrevLo\n            tierCrossS := na\n            for tierK = 1 to 12\n                if close[tierK]>open[tierK] and na(tierCrossS)\n                    tierCrossS := bar_index-tierK\n                    tierCrossSHi := high[tierK]\n                    tierCrossSLo := low[tierK]\n            if not na(tierCrossS) and tierCrossSLo-close<0.5*priorAtr\n                tierCrossS := na\n    // Only the very last confirmed 30m candle of a contiguous UTC trading day may confirm the break.\n    if time==tierDay+84600000 and tierCount==48\n        if not na(tierPrevHi) and not na(tierPrevLo)\n            int tierNextDir = close>tierPrevHi ? 1 : close<tierPrevLo ? -1 : tierDir\n            if tierNextDir!=tierDir and tierDir!=0\n                if tierArmedSide!=0\n                    tierArmedSide := 0\n                    if not na(tierBox)\n                        box.set_right(tierBox,bar_index)\n                        tierBox := na\n                if tierNextDir==1 and not na(tierWeakL) and not na(tierCrossL)\n                    tierArmed := bar_index\n                    tierArmedSide := 1\n                    tierOBHi := tierCrossLHi\n                    tierOBLo := tierCrossLLo\n                    tierTouched := false\n                    tierWeakL := na\n                    if tierBoxes\n                        tierBox := box.new(left=tierCrossL,right=bar_index+336,top=tierOBHi,bottom=tierOBLo,border_width=1,border_color=color.new(#80BFFF,30),bgcolor=color.new(#80BFFF,90))\n                if tierNextDir==-1 and not na(tierWeakS) and not na(tierCrossS)\n                    tierArmed := bar_index\n                    tierArmedSide := -1\n                    tierOBHi := tierCrossSHi\n                    tierOBLo := tierCrossSLo\n                    tierTouched := false\n                    tierWeakS := na\n                    if tierBoxes\n                        tierBox := box.new(left=tierCrossS,right=bar_index+336,top=tierOBHi,bottom=tierOBLo,border_width=1,border_color=color.new(#F28B82,30),bgcolor=color.new(#F28B82,90))\n            if tierDir==0 and tierNextDir==0\n                tierNextDir := tierDHi>tierPrevHi and tierDLo>tierPrevLo ? 1 : tierDHi<tierPrevHi and tierDLo<tierPrevLo ? -1 : 0\n            tierDir := tierNextDir\n        tierPrevHi := tierDHi\n        tierPrevLo := tierDLo\n\n\nplotshape(longSignal, title=\"Long etiketi\", text=\"LONG\", color=rbbOutputLong ? #2563EB : longColor, textcolor=color.white, style=shape.labelup, location=location.belowbar, size=size.tiny)\nplotshape(shortSignal, title=\"Short etiketi\", text=\"SHORT\", color=rbbOutputShort ? #EA580C : shortColor, textcolor=color.white, style=shape.labeldown, location=location.abovebar, size=size.tiny)\nalertcondition(longSignal, title=\"Long\", message=\"LONG | {{ticker}} | {{interval}} | Kapanış: {{close}}\")\nalertcondition(shortSignal, title=\"Short\", message=\"SHORT | {{ticker}} | {{interval}} | Kapanış: {{close}}\")\n";

export const REV_VERSION=202612231955;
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
