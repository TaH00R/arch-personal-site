(() => {
 const D = window.SEARCHGO_DATA;
 if (!D) return;
 const el = (tag, text, cls) => { const e=document.createElement(tag); if(text!==undefined)e.textContent=text; if(cls)e.className=cls; return e; };
 const counts=[1,4,12,24,48], sizes=['60k','100k','250k','500k','1M'];
 const fmt=(n,metric)=>metric==='qps'?Math.round(n).toLocaleString():n.toLocaleString(undefined,{maximumFractionDigits:3});
 document.querySelectorAll('[data-chart]').forEach(host=>{
  const kind=host.dataset.chart, state={metric:'qps',count:48,exact:'true',mode:'or',size:'1M'}, controls=el('div',undefined,'sg-controls'), bars=el('div',undefined,'sg-bars'), table=el('div',undefined,'sg-values'), status=el('p',undefined,'sg-caption');
  const config={http:['HTTP search comparison','AG News · 60k docs · strict AND · top 10 · median round values'],library:['Library retrieval comparison','AG News · 60k docs · 20 AND/OR workloads · top 10 · medians'],scale:['Wikipedia scaling','16 repeated queries · top 10 · three short rounds per configuration · median round values'],storage:['GOB versus SGIDX','AG News · 60k documents · historical Windows measurements'],index:['Serialized index size','AG News · 60k documents · stored features differ']};
  host.append(el('h3',config[kind][0]),el('p',config[kind][1],'sg-caption'),controls,bars,status,table);
  const details = el('details');
  const valuesTable = el('table');
  const heading = valuesTable.createTHead().insertRow();
  const unitHeading = el('th');
  heading.append(el('th', kind === 'scale' ? 'Corpus' : 'Engine / format'), unitHeading);
  const rows = valuesTable.createTBody();
  details.append(el('summary', 'Measured values'), valuesTable);
  table.append(details);
  let timer=null;const selections={};
  function select(key,label,options){const wrap=el('label',label+' '),s=el('select');for(const [v,name] of options){const o=el('option',name);o.value=v;s.append(o)}s.value=String(state[key]);s.addEventListener('change',()=>{stop();state[key]=key==='count'?Number(s.value):s.value;render()});wrap.append(s);controls.append(wrap);selections[key]=s;}
  function stop() {
    clearInterval(timer);
    timer = null;
    if (replay) replay.textContent = 'Replay sweep';
  }
  let replay;
  if(['http','library','scale'].includes(kind)){
   select('metric','Metric',[['qps','Throughput (QPS)'],['p99','P99 (ms)']]);select('count',kind==='library'?'Workers':'Clients',counts.map(x=>[x,String(x)]));
   if(kind!=='http')select('exact','Count',[['true','Exact'],['false','Optional']]);
   if(kind==='scale')select('mode','Mode',[['and','AND'],['or','OR']]);
   replay = el('button', 'Replay sweep');
   replay.type = 'button';
   controls.append(replay);
   replay.addEventListener('click', () => {
     if (timer !== null) return stop();
     let index = 0;
     function advance() {
       state.count = counts[index++];
       selections.count.value = String(state.count);
       render();
       if (index === counts.length) stop();
     }
     replay.textContent = 'Stop replay';
     timer = setInterval(advance, 1000);
     advance();
   });
  }else if(kind==='storage'){state.metric='size';select('metric','Metric',[['size','Index size (MiB)'],['load','Reader load (ms)'],['alloc','Load allocations/op']]);}
  function render(){let values,unit,better,scaleMax;
   if(kind==='http'){const r=D.http.find(r=>r[0]===state.count), off=state.metric==='qps'?1:5;values=['SearchGO','Meilisearch','Elasticsearch','Typesense'].map((n,i)=>[n,r[off+i]]);scaleMax=Math.max(...D.http.flatMap(r=>r.slice(off,off+4)));}
   if(kind==='library'){const r=D.library.find(r=>r[0]===state.exact&&r[1]===state.count),off=state.metric==='qps'?2:5;values=['SearchGO','Tantivy','Lucene'].map((n,i)=>[n,r[off+i]]);scaleMax=Math.max(...D.library.filter(r=>r[0]===state.exact).flatMap(r=>r.slice(off,off+3)));}
   if(kind==='scale'){const off=state.metric==='qps'?4:5;values=sizes.map(n=>[n,D.scale.find(r=>r[0]===n.toLowerCase()&&r[1]===state.mode&&r[2]===state.exact&&r[3]===state.count)[off]]);scaleMax=Math.max(...D.scale.filter(r=>r[1]===state.mode&&r[2]===state.exact).map(r=>r[off]));}
   if(kind==='storage'){values=state.metric==='size'?[['GOB',16.273],['SGIDX',7.256]]:state.metric==='load'?[['GOB',82.119],['SGIDX',11.137]]:[['GOB',254421],['SGIDX',160]];}
   if(kind==='index'){state.metric='size';values=[['SearchGO',7.256],['Bleve',14.427],['Tantivy',3.881],['Lucene',3.531]];}
   unit=kind==='index'||state.metric==='size'?'MiB':state.metric==='alloc'?'allocations':state.metric==='qps'?'QPS':'ms';better=state.metric==='qps'&&kind!=='index'?'Higher':'Lower';scaleMax=scaleMax||Math.max(...values.map(v=>v[1]));
   status.textContent=`${better} is better · ${['http','library','scale'].includes(kind)?state.count+' '+(kind==='library'?'workers':'clients')+' · ':''}recorded data, not a live load test`;
   if(bars.children.length!==values.length){bars.replaceChildren();for(const [name] of values){const row=el('div',undefined,'sg-bar-row'),head=el('div',undefined,'sg-bar-head'),nameEl=el('span',name),valueEl=el('strong'),track=el('div',undefined,'sg-track'),fill=el('div',undefined,'sg-fill'+(['SearchGO','SGIDX'].includes(name)?' sg-highlight':''));head.append(nameEl,valueEl);track.append(fill);row.append(head,track);bars.append(row);}}
   values.forEach(([name,v],i)=>{const row=bars.children[i];row.querySelector('strong').textContent=fmt(v,state.metric)+' '+unit;row.querySelector('.sg-fill').style.width=(v/scaleMax*100)+'%';row.querySelector('.sg-track').title=`${name}: ${v} ${unit}`;});
   unitHeading.textContent = unit;
   rows.replaceChildren();
   for (const [name, value] of values) {
     rows.insertRow().append(el('td', name), el('td', String(value)));
   }
  }
  render();
 });
 document.querySelectorAll('[data-ids]').forEach(input=>{const out=input.closest('.sg-compress').querySelector('[data-compression]');function update(){const parts=input.value.split(',').map(x=>x.trim()),ids=parts.map(Number);if(!parts.every(x=>/^\d+$/.test(x))||!ids.every((x,i)=>Number.isSafeInteger(x)&&x>=0&&x<=4294967295&&(!i||x>ids[i-1]))){out.textContent='Use strictly increasing uint32 document IDs.';return}const gaps=ids.map((n,i)=>i?n-ids[i-1]:n),bytes=[];for(let n of gaps){while(n>=128){bytes.push(n%128+128);n=Math.floor(n/128)}bytes.push(n)}out.textContent=`Gaps: ${gaps.join(', ')} | Hex: ${bytes.map(n=>n.toString(16).padStart(2,'0').toUpperCase()).join(' ')} | ${ids.length*4} → ${bytes.length} bytes (IDs only, excluding frequencies and metadata).`;}input.addEventListener('input',update);update();});
 document.querySelectorAll('[data-video-load]').forEach(button=>{const host=button.closest('.sg-video'),video=host.querySelector('video'),status=host.querySelector('[data-video-status]');button.addEventListener('click',()=>{status.textContent='Loading showcase…';video.src='/assets/videos/searchgo-demo.mp4';video.load();});video.addEventListener('loadedmetadata',()=>{video.hidden=false;host.querySelector('.sg-video-placeholder').hidden=true;});video.addEventListener('error',()=>{video.hidden=true;host.querySelector('.sg-video-placeholder').hidden=false;status.textContent='The recording has not been added yet.';});});
})();

(() => {
 const ns='http://www.w3.org/2000/svg';
 document.querySelectorAll('[data-bm25]').forEach(host=>{
  const get=k=>host.querySelector(`[data-${k}]`), svg=get('bm25-plot');
  function draw(){
   const k=Number(get('k1').value),b=Number(get('b').value),dl=Number(get('dl').value);
   get('k1-value').textContent=k.toFixed(1);get('b-value').textContent=b.toFixed(2);get('dl-value').textContent=String(dl);
   const score=f=>f*(k+1)/(f+k*(1-b+b*dl/100));
   const add=(tag,attrs,txt)=>{const e=document.createElementNS(ns,tag);for(const [a,v] of Object.entries(attrs))e.setAttribute(a,v);if(txt!==undefined)e.textContent=txt;svg.append(e);};
   svg.replaceChildren();
   for(let i=0;i<=4;i++){const y=160-i*33;add('line',{x1:32,y1:y,x2:344,y2:y,stroke:'currentColor',opacity:'.18'});add('text',{x:24,y:y+4,'text-anchor':'end','font-size':10,fill:'currentColor'},i);}
   for(let i=0;i<=30;i+=5)add('text',{x:32+i*10.4,y:177,'text-anchor':'middle','font-size':10,fill:'currentColor'},i);
   add('path',{d:'M32 14V160H344',stroke:'currentColor',fill:'none',opacity:'.6'});
   add('path',{d:Array.from({length:121},(_,i)=>`${i?'L':'M'}${32+i*2.6} ${160-score(i/4)*33}`).join(' '),stroke:'#94e2d5','stroke-width':2.5,fill:'none'});
   add('text',{x:185,y:195,'text-anchor':'middle','font-size':11,fill:'currentColor'},'term frequency');
   get('bm25-summary').textContent=`TF 1: ${score(1).toFixed(3)} · TF 10: ${score(10).toFixed(3)} · TF 100: ${score(100).toFixed(3)} · asymptote: ${(k+1).toFixed(3)}`;
  }
  for(const key of ['k1','b','dl'])get(key).addEventListener('input',draw);draw();
 });
})();
