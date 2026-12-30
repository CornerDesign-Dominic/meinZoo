// Display-only. Never import these counters as a save or a command.
export function overviewCache(session,storage){
  const key='meinzoo-overview-v1:'+encodeURIComponent(session.uid);
  let current;
  function read(){
    if(!session.current())return null;
    try{
      const data=JSON.parse(storage.getItem(key));
      if(data?.uid===session.uid&&Number.isSafeInteger(data.revision)&&
        [data.cash,data.tokens,data.updated,data.animals,data.pens].every(Number.isFinite)&&
        Number.isFinite(new Date(data.updated).valueOf())&&
        (!current||data.revision>current.revision))current=data;
    }catch{/* Memory still works with full or unavailable storage. */}
    return current??null;
  }
  function confirm(z){
    if(!session.current()||z.ownerUid!==session.uid)throw Error('Account changed');
    if(read()?.revision>z.revision)return false;
    current={uid:session.uid,revision:z.revision,updated:z.updated,cash:z.cash,
      tokens:z.tokens,animals:z.animals.length,pens:z.pens.length};
    try{storage.setItem(key,JSON.stringify(current))}catch{ /* Bei vollem Speicher bleibt die bestätigte Übersicht im Arbeitsspeicher. */ }
    return true;
  }
  return {read,confirm,clear(){current=null;try{storage.removeItem(key)}catch{ /* Bei gesperrtem Speicher wurde zumindest die lokale Ansicht geleert. */ }}};
}

export function connectionScreen(read,recover,autoRetry=true){
  const panel=document.createElement('dialog');
  panel.id='cloud-status';
  panel.setAttribute('aria-labelledby','connection-title');
  panel.innerHTML='<h2 id="connection-title"></h2><p role="status"></p>'+
    '<section><h3>Zuletzt bestätigt</h3><time></time><dl></dl></section>'+
    '<button type="button" class="primary wide">Erneut verbinden</button>';
  document.body.append(panel);
  const title=panel.querySelector('h2'),note=panel.querySelector('p'),retry=panel.querySelector('button');
  let timer,delay=3000,running=false,uncertain=false,reason;
  function paint(){
    title.textContent=running?'Zoo wird abgeglichen …':!navigator.onLine?'Du bist offline':
      reason==='functions/aborted'?'Neuerer Spielstand':'Verbindung unterbrochen';
    note.textContent=uncertain?'Die letzte Aktion ist unbestätigt. Prüfe nach dem Abgleich, ob sie gebucht wurde.':
      'Du kannst weiterspielen, sobald dein Zoo synchronisiert ist.';
    const saved=read();
    panel.querySelector('section').hidden=!saved;
    if(saved){
      panel.querySelector('time').textContent=new Date(saved.updated).toLocaleString('de-DE');
      const list=panel.querySelector('dl');
      list.replaceChildren();
      for(const [label,value] of [['Zoogeld',saved.cash],['Tiermünzen',saved.tokens],['Tiere',saved.animals],['Gehege',saved.pens]]){
        const dt=document.createElement('dt'),dd=document.createElement('dd');
        dt.textContent=label;
        dd.textContent=value.toLocaleString('de-DE');
        list.append(dt,dd);
      }
    }
    retry.disabled=running;
  }
  function schedule(){
    clearTimeout(timer);
    if(!navigator.onLine||document.hidden||running||!panel.open||!autoRetry)return;
    timer=setTimeout(attempt,delay);
    delay=Math.min(delay*2,60000);
  }
  async function attempt(){
    if(!panel.open||running)return;
    clearTimeout(timer);
    if(!navigator.onLine){paint();return;}
    running=true;
    paint();
    try{
      const done=await recover(uncertain);
      if(done&&navigator.onLine){
        panel.close();
        delay=3000;
        uncertain=false;
        return;
      }
    }catch(error){reason=error.code;}
    finally{running=false;if(panel.open){paint();schedule();}}
  }
  function show(code,pending=false){
    reason=code;
    uncertain ||= pending;
    if(!panel.open)panel.showModal();
    paint();
    schedule();
  }
  panel.oncancel=e=>e.preventDefault();
  retry.onclick=attempt;
  window.addEventListener('online',attempt);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)attempt()});
  return {show,attempt,get locked(){return panel.open}};
}
