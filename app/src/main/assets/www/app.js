'use strict';
const $=id=>document.getElementById(id),v=$('video');
let seq=0;const pending=new Map();
window.nativeReply=(id,result)=>{const task=pending.get(id);if(!task)return;clearTimeout(task.timer);pending.delete(id);result.ok?task.resolve(result.value):task.reject(new Error(result.error));};
function api(method,args={},timeout=65000){return new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(new Error(t('offline')));},timeout);pending.set(id,{resolve,reject,timer});try{Android.request(String(id),method,JSON.stringify(args));}catch(e){clearTimeout(timer);pending.delete(id);reject(new Error('Android bridge unavailable'));}});}
let env={},account={},source='',mode='xtream',tab='live',categories=[],items=[],filtered=[],shown=60,current=null,engine=null,engineName='native',attempt=0,loadGeneration=0,playGeneration=0,loading=false,seriesData=null,seriesName='',bufferTimer,pendingResume=null;
let publicSource='',connectionGeneration=0;
const videoHealth=new VideoHealth();
// Native host visibility is separate from WebView visibility kept alive for audio.
let carHostVisible=false;
function setHostVisible(value){const next=value===true;if(next!==carHostVisible){carHostVisible=next;videoHealth.reset();}}
let activeMedia=null,recoveryPending=false,automaticRecoveries=0,playIntent=false;
let streamRetries=0,streamRetryTimer,resumeCover=null;
function coverResume(){if(!resumeCover)resumeCover={muted:v.muted};v.muted=true;v.classList.add("resume-pending");}
function uncoverResume(){if(!resumeCover)return;const muted=resumeCover.muted;resumeCover=null;v.classList.remove("resume-pending");v.muted=muted;}
let pendingSeek=null,seekTimer,seekIssue='',seekDragging=false;
const cache=new Map();let playlistItems=[],favorites=[],recent=[],positions={};
let playbackFault=false,playbackPhase='idle',feedbackTimer,seriesGeneration=0,seriesLoading=false,openingSeriesKey='';
function readStore(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}}
function persist(kind='playback'){try{if(kind==='favorites')localStorage.setItem(source+':favorites',JSON.stringify(favorites));else {localStorage.setItem(source+':recent',JSON.stringify(recent.slice(0,60)));localStorage.setItem(source+':positions',JSON.stringify(positions));}}catch{notice(language==='ar'?'مساحة حفظ السجل ممتلئة.':'History storage is full.');}}
function key(item){return item.type+':'+item.id;}
function notice(text){$('notice').textContent=text||'';$('notice').hidden=!text;}
function message(text){$('playback-message').textContent=text||'';$('playback-message').hidden=!text;}
function errorText(e){return language==='ar'?t('offline')+'\n'+e.message:e.message;}
function busy(button,value){button.disabled=value;}
async function initialize(){applyLanguage();try{env=await api('environment');$('app-version').textContent=env.version||'';Controller.configure(env);EmbeddedKeyboard.configure(!!env.car);$('keyboard').hidden=!env.car;$('search').readOnly=!!env.car;$('background').checked=env.background;$('setup-auto').hidden=!!env.car;$('log-sessions').hidden=!!env.car;if(!env.car)await api('restoreAccount');account=await api('config');$('welcome-state').textContent=t(account.configured?'ready':'noAccount');await api('ready');if(account.configured&&!env.car&&!Offline.active())await connectAccount();}catch(e){notice(errorText(e));}}
let addingAccount=false,accountBusy=false;
function renderAccountForm(){
 const picker=$('saved-accounts');
 picker.replaceChildren();
 (account.profiles||[]).forEach((profile,index)=>{
  picker.add(new Option(profile.name||t('accountName')+' '+(index+1),profile.id));
 });
 picker.value=account.activeId||'';
 if(!picker.options.length)picker.add(new Option(t('noSavedAccounts'),''));
 const fields=addingAccount?{}:account;
 $('account-name').value=fields.label||'';$('host').value=fields.host||'';$('username').value=fields.username||'';
 $('password').value='';$('password').placeholder=fields.hasPassword?'••••••••':'';$('password-saved').hidden=!fields.hasPassword;
 $('playlist').value=fields.playlist||'';$('source-mode').value=fields.mode||'xtream';
 $('forget').disabled=addingAccount||!account.configured;
 updateAccountSwitch();sourceMode();
}
function updateAccountSwitch(){
 $('switch-account').disabled=accountBusy||!$('saved-accounts').value;
 EmbeddedSelects.refresh();
}
async function openSettings(){
 if(accountBusy)return;
 account=await api('config');addingAccount=false;renderAccountForm();$('form-status').textContent='';
 if(!$('settings-dialog').open)$('settings-dialog').showModal();
}
function sourceMode(){EmbeddedSelects.refresh();const m=$('source-mode').value;$('xtream-fields').hidden=m==='m3u';$('m3u-fields').hidden=m!=='m3u';}
function clearSubscriptionView(){
 ++connectionGeneration;++loadGeneration;++seriesGeneration;
 stop();cache.clear();source='';publicSource='';items=[];filtered=[];categories=[];playlistItems=[];
 seriesData=null;favorites=[];recent=[];positions={};
 $('workspace').hidden=true;$('welcome').hidden=false;$('welcome-state').textContent=t(account.configured?'ready':'noAccount');
 connectionBusy(false);
}
async function changeAccount(method,args,connect=false){
 if(accountBusy)return;
 accountBusy=true;$('saved-accounts').disabled=true;
 const submit=document.querySelector('#account-form button[type=submit]');
 for(const button of [submit,$('save-only'),$('add-account'),$('forget'),$('switch-account')])button.disabled=true;
 try{
  await api(method,args);account=await api('config');addingAccount=false;clearSubscriptionView();renderAccountForm();
  $('form-status').textContent=t(method==='forget'?'forgotten':'saved');
  if(connect&&account.configured){$('settings-dialog').close();await connectAccount(true);}
 }catch(e){$('form-status').textContent=errorText(e);}
 finally{
  accountBusy=false;$('saved-accounts').disabled=false;submit.disabled=false;$('save-only').disabled=false;$('add-account').disabled=false;
  $('forget').disabled=addingAccount||!account.configured;updateAccountSwitch();
 }
}
async function save(connect){
 await changeAccount('save',{activeId:account.activeId||'',adding:addingAccount,label:$('account-name').value,
 mode:$('source-mode').value,host:$('host').value.trim(),username:$('username').value.trim(),
 password:$('password').value,playlist:$('playlist').value.trim()},connect);
}
async function connectAccount(offerHttp=false){$('tabs').hidden=false;if(!account.configured){await openSettings();return;}const connection=++connectionGeneration;connectionBusy(true);stop();$('workspace').hidden=true;$('welcome').hidden=false;busy($('connect'),true);notice('');$('welcome-state').textContent=t('connecting');try{
 const args={activeId:account.activeId||''};
 let info;
 try{info=await api('connect',args,130000);}
 catch(e){
  if(e.message!=='HTTPS connection failed. HTTP retry requires confirmation.')throw e;
  if(connection!==connectionGeneration)return;
  if(offerHttp!==true||!confirm(t('confirmHttpRetry')))throw new Error(t('httpsRetryHint'));
  info=await api('connect',{...args,retryHttp:true});
 }
 if(connection!==connectionGeneration)return;stop();publicSource='';source=info.source;mode=info.mode;favorites=readStore(source+':favorites',[]);recent=readStore(source+':recent',[]);positions=readStore(source+':positions',{});cache.clear();if(mode==='m3u'){playlistItems=await LibraryRefresh.read('playlist',()=>api('playlist').then(LibraryRefresh.playlist));if(connection!==connectionGeneration)return;}
 await api('rememberAccount',args).catch(()=>{});const refreshed=await api('config');if(connection!==connectionGeneration)return;account=refreshed;
 ++loadGeneration;updateSourceLabel();$('welcome').hidden=true;$('workspace').hidden=false;document.querySelectorAll('[data-tab=vod],[data-tab=series]').forEach(e=>e.hidden=mode==='m3u');await changeTab('live');
 }catch(e){if(connection===connectionGeneration){$('welcome-state').textContent=t('offline');notice(errorText(e));}}finally{if(connection===connectionGeneration)connectionBusy(false);}}
function connectionBusy(value){for(const id of ['connect','configure','settings','public-open','public-switch','subscription-switch','change-subscription','public-load','refresh'])busy($(id),value);$('public-preset').disabled=value;EmbeddedSelects.refresh();}
function activeAccountName(){
 const index=(account.profiles||[]).findIndex(profile=>profile.id===account.activeId);
 return account.label||(index>=0?t('accountName')+' '+(index+1):t('mySubscription'));
}
function updateSourceLabel(){if(source==='offline'){$('active-source').textContent=t('downloads');$('subscription-switch').hidden=false;return;}$('active-source').textContent=publicSource?t({world:'publicWorld',egypt:'publicEgypt',saudi:'publicSaudi'}[publicSource]):activeAccountName();$('subscription-switch').hidden=!publicSource;}
function openPublic(){if(publicSource)$('public-preset').value=publicSource;$('public-status').textContent='';EmbeddedSelects.refresh();if(!$('public-dialog').open)$('public-dialog').showModal();}
function cancelPublic(){++connectionGeneration;connectionBusy(false);$('public-dialog').close();}
async function connectPublic(){$('tabs').hidden=false;const preset=$('public-preset').value,connection=++connectionGeneration;connectionBusy(true);$('public-status').textContent=t('publicLoading');
 try{const data=await api('publicplaylist',{preset});if(connection!==connectionGeneration)return;
  if(!Array.isArray(data.playlist?.items)||!data.playlist.items.length)throw new Error('Empty public playlist');
  const next=data.playlist.items.map((c,i)=>({id:c.url,type:'live',name:String(c.name||'Channel '+(i+1)),...Metadata.fields(c),group:String(c.group?.title||c.group||''),url:c.url,ext:/\.ts(?:\?|$)/i.test(c.url)?'ts':/\.mp4(?:\?|$)/i.test(c.url)?'mp4':'m3u8'}));
  stop();++loadGeneration;publicSource=preset;source='public:'+preset;mode='m3u';playlistItems=next;cache.clear();
  favorites=readStore(source+':favorites',[]);recent=readStore(source+':recent',[]);positions={};
  $('welcome').hidden=true;$('workspace').hidden=false;document.querySelectorAll('[data-tab=vod],[data-tab=series]').forEach(e=>e.hidden=true);updateSourceLabel();await changeTab('live');$('public-dialog').close();
 }catch(e){if(connection===connectionGeneration)$('public-status').textContent=t('publicError');}
 finally{if(connection===connectionGeneration)connectionBusy(false);}
}
function hash(s){let h=0;for(let i=0;i<s.length;i++)h=((h<<5)-h+s.charCodeAt(i))|0;return (h>>>0).toString(16);}
function normalize(c,type){return {id:String(c.stream_id??c.series_id??c.id),type,name:String(c.name||c.title||'Untitled'),category:String(c.category_id||''),ext:c.container_extension||'mp4',added:CatalogOrder.added(c),updated:CatalogOrder.updated(c),...Metadata.fields(c)};}
async function changeTab(next){tab=next;const generation=++loadGeneration;LibraryRefresh.status();$('section-title').textContent=t(tab);$('search').value='';document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.tab===tab));$('category').replaceChildren();$('list').replaceChildren();empty(t('loading'));notice('');try{
 if(next==='favorites'||next==='recent'){categories=[];renderCategories();items=next==='favorites'?favorites:recent;filter();LibraryRefresh.status();return;}
 if(mode==='m3u'){categories=[...new Set(playlistItems.map(i=>String(i.group)))].filter(Boolean).map(x=>({category_id:x,category_name:x}));renderCategories();items=playlistItems;filter();LibraryRefresh.entered();return;}
 const k=next+':categories';const data=await LibraryRefresh.read(k,()=>api('catalog',{type:next,categories:true}));if(generation!==loadGeneration)return;if(!Array.isArray(data))throw new Error('Invalid catalog response');categories=data;renderCategories();await loadItems();
 }catch(e){if(generation===loadGeneration){empty(t('offline'));notice(errorText(e));}}}
function renderCategories(){const select=$('category');select.replaceChildren();select.add(new Option(t('all'),''));for(const c of categories)select.add(new Option(String(c.category_name||c.name||''),String(c.category_id)));select.disabled=tab==='favorites'||tab==='recent';}
async function loadItems(){const type=tab,category=$('category').value,generation=++loadGeneration;loading=true;empty(t('loading'));$('more').hidden=true;try{
 if(mode==='m3u'){items=playlistItems;filter();return;}const k=type+':'+category;const data=await LibraryRefresh.read(k,()=>api('catalog',{type,category_id:category}));if(generation!==loadGeneration)return;items=data.map(c=>normalize(c,type));filter();LibraryRefresh.entered();
 }catch(e){if(generation===loadGeneration){empty(t('offline'));notice(errorText(e));}}finally{if(generation===loadGeneration)loading=false;}}
function filter(){const q=$('search').value.trim().toLocaleLowerCase(),cat=$('category').value;filtered=items.filter(i=>(!q||i.name.toLocaleLowerCase().includes(q))&&(mode!=='m3u'||!cat||String(i.group)===cat));CatalogOrder.sync();filtered=CatalogOrder.sort(filtered,CatalogOrder.selection(),language);shown=60;render();}
function empty(text){const div=document.createElement('div');div.className='empty';div.textContent=text;$('list').replaceChildren(div);$('count').textContent='';}
function render(){const list=$('list');list.replaceChildren();$('count').textContent=filtered.length.toLocaleString();if(!filtered.length)empty(t(tab==='favorites'?'emptyFav':tab==='recent'?'emptyRecent':'empty'));for(const item of filtered.slice(0,shown))list.append(card(item));$('more').hidden=filtered.length<=shown;Metadata.prune();}
function phaseLabel(phase){return t({seeking:'seekingVideo',recovering:'recoveringVideo',loading:'starting',buffering:'buffering',playing:'playingNow',paused:'pausedState',error:'retrySelection',ended:'endedState'}[phase]||'starting');}
function updateCard(row){const active=!!current&&row.dataset.key===key(current),opening=seriesLoading&&row.dataset.key===openingSeriesKey,phase=opening?'loading':active?playbackPhase:'idle';row.classList.toggle('active',active||opening);row.classList.toggle('is-loading',['loading','recovering','seeking'].includes(phase));row.classList.toggle('is-error',phase==='error');const status=row.querySelector('.selection-status'),pick=row.querySelector('.pick');status.hidden=phase==='idle';status.textContent=opening?t('loadingEpisodes'):phaseLabel(phase);pick.setAttribute('aria-busy',String(['loading','recovering'].includes(phase)));if(active)pick.setAttribute('aria-current','true');else pick.removeAttribute('aria-current');}
function updateCards(){document.querySelectorAll('.card[data-key]').forEach(updateCard);}
function setPlaybackPhase(phase){document.body.classList.toggle("has-media",!!current);if(phase==='error')playbackFault=true;$('restart-start').hidden=Controller.isPhone()||!['loading','buffering','seeking','recovering','error'].includes(phase)||!current||current.type==='live';playbackPhase=phase;Controller.publish();updateCards();const feedback=$('selection-feedback');if(!current||feedback.hidden)return;clearTimeout(feedbackTimer);feedback.classList.toggle('is-loading',['loading','recovering'].includes(phase));feedback.classList.toggle('is-error',phase==='error');$('selection-state').textContent=phaseLabel(phase);if(!['loading','recovering','seeking','error'].includes(phase))feedbackTimer=setTimeout(()=>{feedback.hidden=true;},3000);}
function showSelection(){if(!current)return;$('selection-title').textContent=current.name;$('selection-feedback').hidden=false;setPlaybackPhase(playbackPhase);}
function selectItem(item){if(item.type==='series'){openSeries(item);return;}if($('episodes-dialog').open)$('episodes-dialog').close();if(current&&key(current)===key(item)&&['loading','recovering','playing','paused'].includes(playbackPhase)){showSelection();if(playbackPhase==='paused')resume();return;}Controller.localSelection();play(item);}
function pressFeedback(button){let start;const clear=()=>{button.classList.remove('pressed');start=null;};button.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0){start={x:e.clientX,y:e.clientY};button.classList.add('pressed');}},{passive:true});button.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)clear();},{passive:true});for(const name of ['pointerup','pointercancel','pointerleave','lostpointercapture','blur'])button.addEventListener(name,clear);}
function card(item){const row=document.createElement('article');row.className='card';row.dataset.key=key(item);const tile=Metadata.tile(item);const pick=document.createElement('button');pick.type='button';pick.className='pick';pressFeedback(pick);const copy=document.createElement('span');copy.className='card-copy';const title=document.createElement('strong');title.dir='auto';title.textContent=item.name;const sub=document.createElement('small');sub.className='card-meta';sub.textContent=[t(item.type==='episode'?'episode':item.type),item.year,item.rating?'★ '+item.rating:''].filter(Boolean).join(' · ');const status=document.createElement('small');status.className='selection-status';status.hidden=true;copy.append(title,sub,status);pick.append(tile,copy);pick.onclick=()=>item.type==='vod'&&!item.offline?Metadata.open(item):selectItem(item);const star=document.createElement('button');star.type='button';star.className='star';star.textContent=isFavorite(item)?'★':'☆';star.setAttribute('aria-label',t('favorites'));star.onclick=()=>toggleFavorite(item);row.append(pick);if(item.type==='episode'||(item.type==='live'&&item.description)){const info=document.createElement('button');info.className='info-button';info.textContent='ⓘ';info.setAttribute('aria-label',t('contentDetails'));info.onclick=()=>Metadata.open(item);row.append(info);}row.append(star);if(window.Offline)Offline.decorate(row,item);updateCard(row);return row;}
function isFavorite(item){return favorites.some(x=>key(x)===key(item));}
function toggleFavorite(item){if(isFavorite(item))favorites=favorites.filter(x=>key(x)!==key(item));else favorites.unshift(item);persist('favorites');if(tab==='favorites'){items=favorites;filter();}else render();updateStar();}
function updateStar(){$('favorite-current').hidden=!current;if(current)$('favorite-current').textContent=isFavorite(current)?'★':'☆';}
async function openSeries(item){if(seriesLoading&&openingSeriesKey===key(item)&&$('episodes-dialog').open)return;const generation=++seriesGeneration;seriesLoading=true;openingSeriesKey=key(item);seriesData=null;seriesName=item.name;updateCards();$('series-title').textContent=item.name;Metadata.summary($('series-summary'),item);$('episodes').replaceChildren();$('season').replaceChildren();$('season').disabled=true;const loading=document.createElement('div');loading.className='empty episode-loading';loading.setAttribute('role','status');const spinner=document.createElement('span');spinner.className='feedback-indicator';spinner.setAttribute('aria-hidden','true');loading.append(spinner,document.createTextNode(t('loadingEpisodes')));$('episodes').append(loading);if(!$('episodes-dialog').open)$('episodes-dialog').showModal();try{const data=await LibraryRefresh.episodes(item.id);if(generation!==seriesGeneration||!$('episodes-dialog').open)return;seriesData=data.episodes||{};Metadata.summary($('series-summary'),Metadata.merge(item,data.info||{}));const seasons=Object.keys(seriesData).filter(s=>Array.isArray(seriesData[s])).sort((a,b)=>Number(a)-Number(b));for(const season of seasons)$('season').add(new Option(t('season')+' '+season,season));$('season').disabled=!seasons.length;renderEpisodes();}catch(e){if(generation!==seriesGeneration||!$('episodes-dialog').open)return;const p=document.createElement('p');p.textContent=errorText(e);const retry=document.createElement('button');retry.textContent=t('retry');retry.onclick=()=>openSeries(item);$('episodes').replaceChildren(p,retry);}finally{if(generation===seriesGeneration){seriesLoading=false;updateCards();}}}
function renderEpisodes(){Offline.seasonState();$('episodes').replaceChildren();for(const e of (seriesData?.[$('season').value]||[])){const item={id:String(e.id),type:'episode',name:e.title||seriesName+' · '+t('episode')+' '+e.episode_num,ext:e.container_extension||'mp4',group:seriesName+' · '+t('season')+' '+$('season').value,series:seriesName,season:t('season')+' '+$('season').value,...Metadata.fields(e.info||e)};$('episodes').append(card(item));}if(!$('episodes').children.length){const p=document.createElement('p');p.className='empty';p.textContent=t('noEpisodes');$('episodes').append(p);}Metadata.prune();}
let carPrefs={},nextTimer,networkResume;
window.addEventListener('online',()=>{
 const retry=networkResume;networkResume=null;
 if(retry)retry();
});
function cancelNext(){
 clearInterval(nextTimer);
 document.getElementById('next-episode-cancel')?.remove();
}
function offerNext(){
 cancelNext();
 if(!carPrefs.nextEpisode||current?.type!=='episode'||current.offline||Controller.isPhone())return;
 const index=filtered.findIndex(x=>key(x)===key(current)),next=filtered[index+1];
 if(index<0||next?.type!=='episode'||next.series!==current.series||next.season!==current.season)return;
 const generation=playGeneration,session=Controller.credentials();
 const button=document.createElement('button');
 button.id='next-episode-cancel';
 button.style.cssText='position:absolute;z-index:9999;bottom:22%;left:10%;width:80%;min-height:52px;background:#163543;color:white';
 let seconds=10;
 const show=()=>button.textContent=(document.documentElement.lang==='ar'?'إلغاء تشغيل الحلقة التالية • ':'Cancel next episode • ')+seconds;
 show();button.onclick=cancelNext;$('player-box').append(button);
 nextTimer=setInterval(()=>{
  if(generation!==playGeneration||!v.ended||!Controller.matches(session.epoch,session.request))return cancelNext();
  if(--seconds>0)return show();
  cancelNext();play(next);
 },1000);
}
function destroyEngine(){cancelNext();networkResume=null;clearTimeout(streamRetryTimer);cancelSeek();seekIssue='';activeMedia=null;recoveryPending=false;playIntent=false;videoHealth.reset();v.onerror=null;pendingResume=null;clearTimeout(bufferTimer);if(window.__magdiPlayback)window.__magdiPlayback.stop();if(engine){try{engine.destroy();}catch{}engine=null;}v.pause();v.removeAttribute('src');v.load();uncoverResume();}
async function play(item,forced,startAtBeginning=false){if(Controller.isPhone())return Controller.select(item);const began=Controller.begin(item);automaticRecoveries=0;streamRetries=0;savePosition();playbackFault=false;if(startAtBeginning){delete positions[key(item)];persist();}const generation=++playGeneration;destroyEngine();playIntent=true;current=item;attempt=forced?1:0;$('player-placeholder').hidden=true;$('video-controls').hidden=false;$('now-title').textContent=item.name;$('now-meta').textContent=t(item.type==='episode'?'episode':item.type);$('format').disabled=item.type!=='live'||mode==='m3u';$('seek').hidden=item.type==='live';$('epg').hidden=true;updateStar();setPlaybackPhase('loading');showSelection();message(t('buffering'));notice('');
 try{if(!await began||generation!==playGeneration)return;let ext=forced||(item.type==='live'&&mode!=='m3u'?($('format').value==='auto'?'m3u8':$('format').value):item.ext||'mp4');let url;
 if(item.offline){url=await api('offlineplay',{...Controller.credentials(),id:item.id});}else if(item.demo){url=item.url;ext=item.ext;}else url=await api(publicSource?'publicplay':'play',{...Controller.credentials(),preset:publicSource,type:item.type==='episode'?'series':item.type==='vod'?'movie':'live',id:item.id,ext,url:item.url||''});
 const prefs=await api('playprefs');if(generation!==playGeneration)return;carPrefs=prefs;
 const remembered=prefs.rememberScreen?localStorage.getItem('mm.screen'):null;
 if(remembered===null?prefs.fullscreen:remembered==='full')full(true);attach(url,ext,item.type==='live',generation,startAtBeginning?0:null);recent=[item,...recent.filter(x=>key(x)!==key(item))].slice(0,60);persist();
 if(item.type==='live'&&mode==='xtream'&&!item.demo)loadEpg(item,generation);
 }catch(e){if(generation===playGeneration){setPlaybackPhase('error');message(errorText(e));emit('error',1);}}}
function attach(url,ext,live,generation,resumeAt=null){if(Controller.isPhone())return;
 const saved=resumeAt??(!live&&current?positions[key(current)]:null);
 activeMedia={url,ext,live,generation,resumeAt:saved,resumeApplied:false,...Controller.credentials()};
 pendingResume=!live&&Number.isFinite(saved)&&saved>5?saved:null;
 if(pendingResume!==null)coverResume();
 let failed=false;const onFailure=(reason='buffer-timeout')=>{
  if(failed||generation!==playGeneration)return;failed=true;clearTimeout(bufferTimer);
  if(pendingSeek){retrySeek(pendingSeek,reason);return;}
  if(playIntent&&live&&mode==='xtream'&&ext==='m3u8'&&$('format').value==='auto'&&attempt===0){message(t('tryTs'));play(current,'ts');return;}
  const media=activeMedia,wanted=playIntent;
  playbackDiagnostic('playback-failed',reason);
  emit('error',2);
  const unsupported=ext==='avi'&&engineName==='native'&&(v.error?.code===4||reason==='not-supported');
  savePosition();
  const position=!live?(pendingResume??(current?positions[key(current)]:null)):null;
  destroyEngine();playIntent=wanted;
  if(wanted&&media&&!current?.offline&&navigator.onLine===false&&!unsupported){
   recoveryPending=true;setPlaybackPhase('recovering');message(t('recoveringVideo'));
   networkResume=()=>{
    if(generation!==playGeneration||!playIntent||!current||!Controller.matches(media.epoch,media.request))return;
    recoveryPending=false;playbackFault=false;attach(url,ext,live,++playGeneration,position);
   };
  }else if(wanted&&streamRetries<2&&media){
   streamRetries++;recoveryPending=true;setPlaybackPhase('recovering');message(t('recoveringVideo'));
   streamRetryTimer=setTimeout(()=>{
    if(generation!==playGeneration||!playIntent||!current||!Controller.matches(media.epoch,media.request))return;
    recoveryPending=false;playbackFault=false;attach(url,ext,live,++playGeneration,position);
   },1500*streamRetries);
  }else{playIntent=false;recoveryPending=false;setPlaybackPhase('error');message(t(unsupported?'aviUnsupported':current?.offline?'offlineCodec':'playError'));}
 };

 activeMedia.fail=onFailure;
 const onPlayRejected=e=>{if(generation!==playGeneration||e?.name==='AbortError')return;if(e?.name==='NotAllowedError'){cancelVideoRecovery();playIntent=false;setPlaybackPhase('paused');message(t('retry'));}else onFailure(e?.name==='NotSupportedError'?'not-supported':'play-rejected');};
 bufferTimer=setTimeout(()=>{if(!pendingSeek&&(v.readyState<2||recoveryPending||pendingResume!==null))onFailure('startup-timeout');},30000);
 if(['avi','mkv'].includes(ext)&&!current?.offline&&window.AviPlayback){
  engineName='native';engine=AviPlayback.start(url,Controller.credentials());if(playIntent)v.play().catch(onPlayRejected);
 }else if(ext==='m3u8'&&window.Hls?.isSupported()){
  engineName='hls';const hls=new Hls({enableWorker:false,maxBufferLength:25,backBufferLength:15,manifestLoadingMaxRetry:2,levelLoadingMaxRetry:2,fragLoadingMaxRetry:2});engine=hls;hls.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)onFailure('hls-fatal');});hls.on(Hls.Events.MANIFEST_PARSED,()=>{if(generation!==playGeneration||engine!==hls)return;
   if(carPrefs.qualityCap){
    const levels=hls.levels;
    let cap=-1;
    for(let n=0;n<levels.length;n++)if(levels[n].height>0&&levels[n].height<=carPrefs.qualityCap)cap=n;
    if(cap>=0)hls.autoLevelCapping=cap;
   }
   if(playIntent)v.play().catch(onPlayRejected);});hls.attachMedia(v);hls.loadSource(url);
 }else if(ext==='ts'&&window.mpegts?.isSupported()){
  // Prefer continuity over minimum live latency: retain the adaptive IO buffer
  // and do not repeatedly seek to within 0.5 seconds of the live edge.
  // Keep the same policy for direct/offline TS without changing pause or seek intent.
  engineName='ts';const ts=mpegts.createPlayer({type:'mpegts',isLive:live,url},{enableWorker:false,enableStashBuffer:true,liveBufferLatencyChasing:false,autoCleanupSourceBuffer:true});engine=ts;ts.on(mpegts.Events.ERROR,()=>onFailure('ts-fatal'));ts.attachMediaElement(v);ts.load();if(playIntent)ts.play().catch(onPlayRejected);
 }else {engineName='native';v.src=url;if(playIntent)v.play().catch(onPlayRejected);else v.load();}
 v.onerror=()=>{if(v.error)onFailure('media-error');};
}


function liveStatus(){return LiveEdge.status(v,current,activeMedia,engineName,engine,playbackFault);}
function updateLiveControl(){const s=liveStatus(),button=$('go-live');$('time').hidden=s.live;button.hidden=Controller.isPhone()||!s.live;button.disabled=!s.enabled||s.atLive;button.textContent=t(s.atLive?'atLive':'goLive');}
function goLive(){
 if(Controller.isPhone())return Controller.command('goLive');
 const s=liveStatus(),media=activeMedia;
 if(!s.enabled||!media||media.generation!==playGeneration||!Controller.matches(media.epoch,media.request))return;
 cancelVideoRecovery();cancelSeek();
 // TS fetches may have stopped while paused; reconnect rather than seek into stale data.
 // A fresh playback lease cancels any obsolete channel/connection work.
 if(s.target===null){play(current,media.ext);return;}
 try{v.currentTime=s.target;resume();}catch{play(current,media.ext);}
}
function cancelSeek(){clearTimeout(seekTimer);pendingSeek=null;}
function canSeek(){return !Controller.isPhone()&&!!current&&current.type!=='live'&&!!activeMedia&&!playbackFault&&v.readyState>0&&Number.isFinite(v.duration)&&v.duration>0&&v.seekable.length>0;}
function updateSeekControls(){updateLiveControl();const enabled=canSeek();for(const id of ['seek','seek-back','seek-forward']){$(id).disabled=!enabled;$(id).hidden=!current||current.type==='live'||Controller.isPhone();}}
function seekValid(op){return pendingSeek===op&&activeMedia&&op.generation===playGeneration&&Controller.matches(op.epoch,op.request);}
function failSeek(reason='seek-assignment'){if(!pendingSeek)return;const origin=pendingSeek.origin;playbackDiagnostic('seek-failed',reason,pendingSeek);emit('seek-failed',origin==='saved'?1:0);++playGeneration;destroyEngine();seekIssue=origin==='saved'?'resumeError':'seekError';setPlaybackPhase('error');message(t(seekIssue));}
// A range request can spend 15s connecting and 25s awaiting data. Do not
// tear it down at 18s and overlap it with a second provider connection.
const SEEK_ATTEMPT_MS=45000;
function retrySeek(op,reason='seek-timeout'){
 if(!seekValid(op))return;if(op.reloaded){failSeek(reason);return;}
 playbackDiagnostic('seek-retry',reason,op);emit('seek-retry');
 const media=activeMedia,generation=++playGeneration;destroyEngine();op.probe=null;op.generation=generation;op.reloaded=true;pendingSeek=op;playIntent=op.wasPlaying;playbackFault=false;
 setPlaybackPhase('seeking');message(t('seekingVideo'));attach(media.url,media.ext,false,generation,op.target);armSeek(op);
}
// Metadata may change repeatedly while the demuxer is reading its index.
// Assign once per attachment: repeated assignments restart the same network seek.
function applySeek(op){if(!seekValid(op)||op.appliedGeneration===playGeneration)return;op.appliedGeneration=playGeneration;try{v.currentTime=op.target;}catch{failSeek();}}
function armSeek(op){clearTimeout(seekTimer);seekTimer=setTimeout(()=>retrySeek(op),SEEK_ATTEMPT_MS);}
function trackSeek(target,wasPlaying,origin='native'){cancelVideoRecovery();cancelSeek();pendingResume=null;videoHealth.reset();seekIssue='';const op={target,wasPlaying,origin,generation:playGeneration,...Controller.credentials(),reloaded:false};if(origin==='native')op.appliedGeneration=playGeneration;pendingSeek=op;clearTimeout(bufferTimer);setPlaybackPhase('seeking');message(t('seekingVideo'));emit('seek-start',origin==='saved'?1:origin==='manual'?2:0);armSeek(op);return op;}
function seekTo(target){
 if(!canSeek()||!Number.isFinite(target))return false;
 target=Math.max(0,Math.min(v.duration-.05,target));
 // Seekable is not the same as buffered: do not silently turn a half-film jump into a short jump.
 let allowed=false;for(let i=0;i<v.seekable.length;i++)if(target>=v.seekable.start(i)&&target<=v.seekable.end(i)){allowed=true;break;}
 if(!allowed){seekIssue='seekUnavailable';message(t('seekUnavailable'));Controller.publish();return false;}
 const wanted=pendingSeek?.wasPlaying??(!v.paused&&!v.ended);const op=trackSeek(target,wanted,'manual');applySeek(op);return !!pendingSeek;
}
function seekBy(seconds){if(Controller.isPhone())return Controller.command('seekBy',{seconds});return seekTo((pendingSeek?.target??v.currentTime)+seconds);}
function seekHasProgress(op,video){
 const time=video.currentTime;
 if(video.seeking||video.readyState<2||!Number.isFinite(time)||Math.abs(time-op.target)>(video.__aviPlayback===true?5:2)){op.probe=null;return false;}
 if(!op.wasPlaying||video.ended)return true;
 if(video.paused||video.readyState<3)return false;
 const quality=video.getVideoPlaybackQuality?.(),frames=quality?quality.totalVideoFrames-quality.droppedVideoFrames:null;
 if(!op.probe||time<op.probe.time||(frames!==null&&op.probe.frames!==null&&frames<op.probe.frames)){op.probe={time,frames};return false;}
 return time-op.probe.time>=.08&&(!carHostVisible||!video.videoWidth||frames===null||(op.probe.frames!==null&&frames>op.probe.frames));
}
function finishSeek(){const op=pendingSeek;if(!op||!seekValid(op)||!seekHasProgress(op,v))return;playbackDiagnostic('seek-complete','ok',op);cancelSeek();uncoverResume();clearTimeout(bufferTimer);seekIssue='';message('');setPlaybackPhase(v.paused?'paused':v.ended?'ended':'playing');savePosition();emit('seek-complete');}
v.addEventListener('seeking',()=>{if(!recoveryPending&&current?.type!=='live'&&activeMedia&&Number.isFinite(v.currentTime)&&(pendingResume===null)&&(!pendingSeek||(pendingSeek.appliedGeneration===playGeneration&&Math.abs(v.currentTime-pendingSeek.target)>2&&!v.__aviPlayback)))trackSeek(v.currentTime,pendingSeek?.wasPlaying??(!v.paused&&!v.ended));});
for(const event of ['seeked','canplay','playing','timeupdate'])v.addEventListener(event,finishSeek);
v.addEventListener('pause',()=>{if(pendingSeek&&v.paused){pendingSeek.wasPlaying=false;finishSeek();}});

function cancelVideoRecovery(){if(recoveryPending){recoveryPending=false;clearTimeout(bufferTimer);message('');emit('video-recovery-cancelled',automaticRecoveries);}videoHealth.reset();}
function recoverFrozenVideo(position){
 const media=activeMedia;if(!carHostVisible||!media||!current||!playIntent||v.paused||v.ended||v.seeking||media.generation!==playGeneration||!Controller.matches(media.epoch,media.request))return;
 emit('video-frozen',automaticRecoveries);
 if(automaticRecoveries>=2){playIntent=false;recoveryPending=false;videoHealth.reset();v.pause();setPlaybackPhase('error');message(t('videoFrozenError'));emit('video-recovery-exhausted',automaticRecoveries);return;}
 automaticRecoveries++;const generation=++playGeneration,muted=v.muted;
 // Keep the native connection/request lease and the same video element/fullscreen surface.
 // Resume VOD at the last frame-progress position, not the advancing audio clock.
 const resumeAt=!media.live&&Number.isFinite(position)?Math.max(0,position):null;
 if(resumeAt!==null){positions[key(current)]=resumeAt;persist();}
 destroyEngine();playIntent=true;recoveryPending=true;playbackFault=false;v.muted=muted;
 setPlaybackPhase('recovering');message(t('recoveringVideo'));emit('video-recovery-start',automaticRecoveries);
 attach(media.url,media.ext,media.live,generation,resumeAt);
}
function sampleVideoHealth(now=performance.now()){
 const media=activeMedia,rect=v.getBoundingClientRect(),visible=!!document.fullscreenElement||(rect.width>0&&rect.height>0&&rect.bottom>0&&rect.right>0&&rect.top<innerHeight&&rect.left<innerWidth&&getComputedStyle(v).visibility==='visible');let frames;try{const quality=v.getVideoPlaybackQuality?.();frames=quality?quality.totalVideoFrames-quality.droppedVideoFrames:NaN;}catch{frames=NaN;}
 const result=videoHealth.sample({active:carHostVisible&&!pendingSeek&&visible&&!Controller.isPhone()&&!!current&&!!media&&media.generation===playGeneration&&Controller.matches(media.epoch,media.request)&&(!document.hidden||!!document.fullscreenElement)&&playIntent,paused:v.paused,ended:v.ended,seeking:v.seeking,error:playbackFault||!!v.error,ready:v.readyState,width:v.videoWidth,height:v.videoHeight,frames,time:v.currentTime},now);
 if(result?.kind==='frozen')recoverFrozenVideo(result.position);
 else if(result?.kind==='progress'&&recoveryPending&&pendingResume===null){recoveryPending=false;clearTimeout(bufferTimer);setPlaybackPhase('playing');message('');emit('video-recovered',automaticRecoveries);}
}
for(const event of ['seeking','pause','ended'])v.addEventListener(event,()=>{videoHealth.reset();if(recoveryPending&&((event==='pause'&&v.paused)||(event==='ended'&&v.ended))){cancelVideoRecovery();playIntent=false;}});
setInterval(sampleVideoHealth,2000);

function playbackDiagnostic(state,reason,op){
 try{Android.event('playback-diagnostic',JSON.stringify({state,reason,container:activeMedia?.ext,content:current?.type,engine:engineName,request:activeMedia?.request,attempt:op?.reloaded?2:1,ready:v.readyState,frames:v.getVideoPlaybackQuality?.().totalVideoFrames||0,mediaCode:v.error?.code||0,origin:op?.origin||'none'}));}catch{}
}
function emit(kind,code=0){try{Android.event(kind,JSON.stringify({time:Math.floor(v.currentTime||0),ready:v.readyState,frames:v.getVideoPlaybackQuality?.().totalVideoFrames||0,engine:engineName,code}));}catch{}}
function savePosition(){if(Controller.isPhone()||recoveryPending||pendingSeek||pendingResume!==null||playbackFault)return;if(!activeMedia||activeMedia.generation!==playGeneration||v.seeking||!current||current.type==='live'||v.readyState<2||!Number.isFinite(v.currentTime)||v.currentTime<5)return;positions[key(current)]=v.ended||(Number.isFinite(v.duration)&&v.duration-v.currentTime<15)?0:v.currentTime;const keys=Object.keys(positions);if(keys.length>300)delete positions[keys[0]];persist();}
function stop(){savePosition();playbackFault=false;++playGeneration;destroyEngine();message('');$('player-placeholder').hidden=false;$('video-controls').hidden=true;$('epg').hidden=true;$('now-title').textContent=t('noSelection');$('now-meta').textContent='';current=null;clearTimeout(feedbackTimer);$('selection-feedback').hidden=true;setPlaybackPhase('idle');updateStar();full(false);}
function restartFromBeginning(){if(Controller.isPhone())return Controller.command('restart');if(current&&current.type!=='live')play(current,undefined,true);}
function pause(){if(Controller.isPhone())return Controller.command('pause');cancelVideoRecovery();playIntent=false;if(pendingSeek)pendingSeek.wasPlaying=false;Controller.localSelection();window.__magdiPlayback?.stop();v.pause();if(current)setPlaybackPhase('paused');savePosition();}
function resume(){if(Controller.isPhone())return Controller.command('resume');if(current&&(!activeMedia||playbackFault))return play(current);if(current){playIntent=true;if(pendingSeek)pendingSeek.wasPlaying=true;if(!resumeCover)v.muted=false;v.play().catch(()=>{message(t('retry'));Controller.publish();});}}
const fullscreenControls=new FullscreenControls($('player-box'),v,$('video-controls'),$('exit-full'));
let fullscreenBackground=[];
function full(value){value=!!value;if(value&&Controller.isPhone())return false;const changed=$('player-box').classList.contains('full')!==value;
 if(value&&changed){for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();fullscreenBackground=Array.from(document.querySelectorAll('.top,.workspace-top,.source-bar,.tabs,.browse,.now,.play-options,.epg,footer,#notice,#offline-open')).map(el=>[el,el.inert]);for(const [el] of fullscreenBackground)el.inert=true;}
 if(!value){for(const [el,wasInert] of fullscreenBackground)el.inert=wasInert;fullscreenBackground=[];}
 $('full').setAttribute('aria-pressed',String(value));$('player-box').classList.toggle('full',value);document.body.classList.toggle('fullscreen',value);$('exit-full').hidden=!value;MMVideoFit.inline(value);updateVideoFit();fullscreenControls.sync();if(changed){if(current&&carPrefs.rememberScreen)localStorage.setItem('mm.screen',value?'full':'inline');window.dispatchEvent(new Event('resize'));emit('fullscreen');}return true;}
function updateVideoFit(){const fit=MMVideoFit.state();$('picture-fit').hidden=!fit.fullscreen;$('picture-fit').textContent=t(fit.fill?'fullPicture':'fillScreen');$('picture-fit').title=t('fillHint');$('picture-fit').setAttribute('aria-label',t('fillHint'));}
function setVideoFill(value){if(Controller.isPhone())return false;const accepted=MMVideoFit.set(value);updateVideoFit();Controller.publish();return accepted;}
function toggleVideoFill(){return setVideoFill(!MMVideoFit.state().fill);}
$('picture-fit').onclick=toggleVideoFill;window.addEventListener('mmvideofit',updateVideoFit);
function toggleFullscreen(){if(document.fullscreenElement){document.exitFullscreen().catch(()=>{});return;}full(!$('player-box').classList.contains('full'));}
function skip(delta){if(Controller.isPhone())return Controller.command(delta>0?'next':'previous');const playable=filtered.filter(i=>i.type!=='series');const i=playable.findIndex(x=>current&&key(x)===key(current));if(playable.length)play(playable[(i+delta+playable.length)%playable.length]);}
async function loadEpg(item,generation){try{const data=await api('epg',{stream_id:item.id,limit:'2'});if(generation!==playGeneration)return;const entries=data.epg_listings;if(!Array.isArray(entries)||!entries.length)return;$('epg').replaceChildren();for(const e of entries){const p=document.createElement('p');let title=e.title||'';try{title=new TextDecoder().decode(Uint8Array.from(atob(title),c=>c.charCodeAt(0)));}catch{}p.textContent=title;$('epg').append(p);}$('epg').hidden=false;}catch{}}
v.addEventListener('playing',()=>{if(Controller.isPhone()){v.pause();v.removeAttribute('src');return;}if(current&&!v.paused&&!v.error)setPlaybackPhase(pendingSeek?'seeking':recoveryPending?'recovering':'playing');if(!recoveryPending&&!pendingSeek&&pendingResume===null){clearTimeout(bufferTimer);message('');}$('play-pause').textContent='Ⅱ';emit('playing');});
v.addEventListener('pause',()=>{if(current&&v.paused&&!v.ended&&!v.error&&['playing','recovering'].includes(playbackPhase))setPlaybackPhase('paused');$('play-pause').textContent='▶';emit('pause');});v.addEventListener('play',()=>{if(activeMedia&&!v.paused){playIntent=true;if(pendingSeek)pendingSeek.wasPlaying=true;}emit('play');});
v.addEventListener('waiting',()=>{if(activeMedia&&playIntent&&!pendingSeek&&!recoveryPending&&!playbackFault){const media=activeMedia;clearTimeout(bufferTimer);bufferTimer=setTimeout(()=>{if(activeMedia===media&&playIntent&&!v.paused&&v.readyState<3)media.fail('buffer-timeout');},30000);}if(current&&playbackPhase!=='error'){setPlaybackPhase(pendingSeek?'seeking':recoveryPending?'recovering':'loading');message(t(pendingSeek?'seekingVideo':recoveryPending?'recoveringVideo':'buffering'));}emit('waiting');});v.addEventListener('ended',()=>{if(current)setPlaybackPhase('ended');savePosition();emit('ended');offerNext();});
function prepareResume(){
 const media=activeMedia;
 if(!media||media.generation!==playGeneration||!current||current.type==='live'||v.readyState<1)return;
 if(pendingSeek){media.resumeApplied=true;pendingResume=null;applySeek(pendingSeek);return;}
 if(media.resumeApplied)return;
 if(!Number.isFinite(v.duration)||v.duration<=0)return;
 media.resumeApplied=true;
 const position=media.resumeAt;
 pendingResume=Number.isFinite(position)&&position>5&&position<v.duration-15?position:null;
 if(pendingResume===null){uncoverResume();return;}
 const target=pendingResume;pendingResume=null;const op=trackSeek(target,playIntent,'saved');applySeek(op);
}
for(const event of ['loadedmetadata','durationchange'])v.addEventListener(event,prepareResume);
function clock(s){if(!Number.isFinite(s))return '--:--';return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');}
v.addEventListener('timeupdate',()=>{if(!current)return;$('time').textContent=current.type==='live'?'':clock(v.currentTime)+' / '+clock(v.duration);if(Number.isFinite(v.duration))if(!seekDragging)$('seek').value=String(v.currentTime/v.duration*100);});
setInterval(()=>{if(current)emit('telemetry');},10000);
setInterval(savePosition,5000);
v.addEventListener('pause',savePosition);
window.addEventListener('pagehide',savePosition);
document.addEventListener('visibilitychange',()=>{if(document.hidden)savePosition();});
setInterval(updateSeekControls,500);
$('restart-start').onclick=restartFromBeginning;$('play-pause').onclick=()=>v.paused?resume():pause();$('stop').onclick=()=>Controller.stopLocal();$('retry').onclick=()=>{if(current)play(current);};$('previous').onclick=()=>skip(-1);$('next').onclick=()=>skip(1);$('mute').onclick=()=>{v.muted=!v.muted;$('mute').textContent=v.muted?'×♪':'♪';};$('full').onclick=toggleFullscreen;$('exit-full').onclick=()=>full(false);$('seek').onpointerdown=()=>seekDragging=true;$('seek').onpointercancel=$('seek').onpointerup=()=>seekDragging=false;$('seek').onchange=()=>{seekDragging=false;seekTo(Number($('seek').value)/100*v.duration);};$('seek-back').onclick=()=>seekBy(-10);$('seek-forward').onclick=()=>seekBy(10);$('go-live').onclick=goLive;$('format').onchange=()=>{if(current)play(current);};$('favorite-current').onclick=()=>{if(current)toggleFavorite(current);};
$('public-open').onclick=openPublic;$('public-switch').onclick=openPublic;$('public-close').onclick=cancelPublic;$('public-load').onclick=connectPublic;$('subscription-switch').onclick=connectAccount;
$('settings').onclick=()=>openSettings().catch(e=>notice(errorText(e)));$('configure').onclick=$('settings').onclick;$('connect').onclick=()=>connectAccount(true);$('change-subscription').onclick=$('settings').onclick;$('close-settings').onclick=()=>$('settings-dialog').close();$('account-form').onsubmit=e=>{e.preventDefault();save(true);};$('save-only').onclick=()=>save(false);$('source-mode').onchange=sourceMode;
$('background').onchange=()=>api('background',{enabled:$('background').checked}).catch(e=>notice(errorText(e)));$('setup-auto').onclick=()=>api('setup',{language});$('log-sessions').onclick=()=>api('logSessions',{language});
$('saved-accounts').onchange=()=>{
 const id=$('saved-accounts').value;
 if(accountBusy||!id)return;
 if(id===account.activeId){addingAccount=false;renderAccountForm();return;}
 void changeAccount('switchAccount',{id},false);
};
$('add-account').onclick=()=>{if(accountBusy)return;addingAccount=true;renderAccountForm();$('form-status').textContent=t('addingAccount');};
$('switch-account').onclick=()=>{
 const id=$('saved-accounts').value;
 if(!id)return;
 if(id===account.activeId){addingAccount=false;renderAccountForm();$('form-status').textContent='';$('settings-dialog').close();void connectAccount(true);return;}
 void changeAccount('switchAccount',{id},true);
};
$('forget').onclick=()=>{if(!accountBusy&&!addingAccount&&account.configured&&confirm(t('confirmForget')))void changeAccount('forget',{activeId:account.activeId});};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>changeTab(b.dataset.tab));$('category').onchange=()=>{if(mode==='m3u'){filter();LibraryRefresh.entered();}else loadItems();};$('search').oninput=filter;$('more').onclick=()=>{shown+=60;render();};$('refresh').onclick=()=>{if(Offline.active()){Offline.activate();return;}if(publicSource){openPublic();connectPublic();return;}void LibraryRefresh.refresh(true);};$('close-episodes').onclick=()=>$('episodes-dialog').close();$('season').onchange=renderEpisodes;
$('public-dialog').addEventListener('cancel',e=>{e.preventDefault();cancelPublic();});
$('episodes-dialog').addEventListener('close',()=>{if(!$('episodes-dialog').open){++seriesGeneration;seriesLoading=false;openingSeriesKey='';updateCards();}});
$('show-player').onclick=()=>{$(Controller.isPhone()?'controller-panel':'player-box').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});};
$('language').onclick=()=>{language=language==='ar'?'en':'ar';localStorage.setItem('language',language);applyLanguage();LibraryRefresh.status();Controller.refresh();updateSourceLabel();EmbeddedSelects.refresh();$('section-title').textContent=t(tab);if(source){renderCategories();filter();}else $('welcome-state').textContent=t(account.configured?'ready':'noAccount');};
function openKeyboard(){EmbeddedKeyboard.open();}
window.app={doubleSeek:seconds=>{if(MMVideoFit.state().fullscreen&&canSeek())seekBy(seconds);},setHostVisible,pause,resume,toggleFit:toggleVideoFill,fullscreen:full,state:()=>Controller.snapshot(),search:q=>{$('search').value=q;filter();},back:()=>{if(EmbeddedKeyboard.back())return;if(EmbeddedSelects.back())return;if($('public-dialog').open){cancelPublic();return;}const modal=document.querySelector('dialog[open]');if(modal){modal.close();return;}if(Offline.back())return;if($('player-box').classList.contains('full')){full(false);return;}if(current){Controller.stopLocal();return;}notice(t('backHint'));},demo:(url,ext='m3u8')=>{if(Controller.isPhone())return false;$('welcome').hidden=true;$('workspace').hidden=false;source='demo';mode='m3u';play({id:'demo',name:'Playback verification',type:'live',ext,url,demo:true});}};
$('show-licenses').onclick=async()=>{const out=$('license-text');out.textContent=await(await fetch('licenses.txt')).text();out.hidden=!out.hidden;};
EmbeddedSelects.install();EmbeddedKeyboard.install();Controller.init();Metadata.init();
Offline.init();initialize();

LibraryRefresh.init();
