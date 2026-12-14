const $=sel=>document.querySelector(sel),a=$('article'),d=$('dialog'),pg=$('#pages')
const all=chapters.map(c=>c.body.split(/ +|(?=\n\n)/))
const legacy=JSON.parse(localStorage.kara||'{}')
let s=JSON.parse(localStorage.karaBook||'null')||{
 ch:0,pos:legacy.pos||0,when:legacy.pos||legacy.read?1:0,
 progress:[legacy.read||0],mark:legacy.mark==null?null:{ch:0,pos:legacy.mark},
 time:legacy.time||(legacy.mark==null?0:1)
}
let prefs=JSON.parse(localStorage.karaStyle||'null')||{size:legacy.size||19,dark:legacy.dark||false}
let cuts=[],i=0,timer
const save=()=>localStorage.karaBook=JSON.stringify(s)
function notify(t){$('#notice').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',2800)}
function escapeText(t){return t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
function paint(b,e){
 const c=chapters[s.ch]
 a.innerHTML=(b?'':'<h1><small>'+c.book+' · Capítulo '+c.num+'</small>'+c.title+'</h1>')+'<p>'+escapeText(all[s.ch].slice(b,e).join(' ').trim()).replaceAll(/\s*\n\n/g,'</p><p>')+'</p>'
}
const at=pos=>cuts.findLastIndex(v=>v<=pos)
function layout(){
 document.body.classList.toggle('dark',!!prefs.dark)
 a.style.fontSize=prefs.size+'px'
 a.style.overflow='hidden'
 const n=all[s.ch].length
 cuts=[]
 for(let b=0;b<n;){
  cuts.push(b)
  let lo=b,hi=Math.min(n,b+520)
  while(lo<hi){
   const mid=Math.ceil((lo+hi)/2)
   paint(b,mid)
   if(a.scrollHeight<=a.clientHeight)lo=mid
   else hi=mid-1
  }
  if(lo===b){a.style.overflow='auto';lo=Math.min(n,b+12)}
  b=lo
 }
 show(at(s.pos),false)
}
function ratio(id){return Math.min(1,(s.progress[id]||0)/all[id].length)}
function progress(){
 const r=ratio(s.ch),total=chapters.reduce((v,_,j)=>v+ratio(j),0)/chapters.length
 document.querySelectorAll('progress').forEach((bar,j)=>{
 const val=j?total:r
 bar.value=val
 $(j?'#pb':'#pc').textContent=val.toLocaleString('pt-BR',{style:'percent',maximumFractionDigits:j?2:1})
 })
 const c=chapters[s.ch]
 $('#chapter').textContent=c.book+' · '+c.num+' · '+c.title
 $('#prev').disabled=!i&&!s.ch
 $('#next').textContent=i<cuts.length-1?'Próxima ›':r<1?'Concluir':s.ch===95?'Fim':'Avançar ›'
 $('#next').disabled=s.ch===95&&r===1&&i===cuts.length-1
 pg.innerHTML='<b>Ir para página</b><span>'+(i+1)+' de '+cuts.length+'</span>'
 const marked=s.mark?.ch===s.ch&&at(s.mark.pos)===i
 $('#mark').setAttribute('aria-pressed',String(marked))
 $('#mark').setAttribute('aria-label',marked?'Remover marcador':'Marcar página')
 $('#jump').disabled=!s.mark
 $('#jump').textContent=!s.mark?'Sem marcador':s.mark.ch===s.ch?'Ir ao marcador · pág. '+(at(s.mark.pos)+1):'Ir ao marcador ↗'
 renderNav($('#shelf'))
}
function changed(immediate=false){
 save()
 schedule(immediate)
}
function moved(){
 s.when=Math.max(Date.now(),s.when+1)
 s.progress[s.ch]=Math.max(s.progress[s.ch]||0,s.pos)
 changed()
}
function show(j,move=true){
 if(j<0||j>=cuts.length)return
 i=j
 if(move){s.pos=cuts[i];moved()}
 paint(cuts[i],cuts[i+1]??all[s.ch].length);a.scrollTop=0
 progress()
}
function go(ch,pos=0){
 if(d.open)d.close()
 const different=ch!==s.ch
 s.ch=ch;s.pos=pos;moved()
 if(different)layout()
 else show(at(pos),false)
 reveal()
}
function reveal(){
 const current=$('#shelf [aria-current=true]')
 if(current&&$('#shelf').offsetWidth)current.scrollIntoView({block:'nearest'})
}
function renderNav(nav){
 const open=new Set([...nav.querySelectorAll('details[open]')].map(el=>el.dataset.book))
 const switched=nav.dataset.current!==String(s.ch)
 const scroll=nav.scrollTop
 const mark=s.mark&&chapters[s.mark.ch]
 nav.innerHTML='<h2>Sumário</h2><small>Fiódor Dostoiévski · '+chapters.filter((_,j)=>ratio(j)===1).length+' / 96</small>'
 if(mark)nav.innerHTML+='<button class="marked">Ir ao marcador · '+mark.book+' · '+mark.num+'</button>'
 let group
 chapters.forEach((c,id)=>{
 if(c.num==='I'){
 group=document.createElement('details')
 group.dataset.book=c.book
 group.open=switched?c.book===chapters[s.ch].book:open.has(c.book)
 const ids=chapters.map((k,j)=>k.book===c.book?j:-1).filter(j=>j>=0)
 group.innerHTML='<summary><span><small>'+c.book+'</small>'+(c.book==='Epílogo'?'Desfecho':c.group)+'</span><em>'+ids.filter(j=>ratio(j)===1).length+'/'+ids.length+'</em></summary>'
 nav.append(group)
 }
 const b=document.createElement('button')
 b.innerHTML='<span>'+c.num+'</span>'+c.title+'<i>'+(s.mark?.ch===id?'◆ ':'')+(ratio(id)===1?'✓':ratio(id)?Math.floor(100*ratio(id))+'%':'')+'</i>'
 b.setAttribute('aria-current',id===s.ch?'true':'false')
 b.dataset.id=id
 b.onclick=()=>go(id)
 group.append(b)
 })
 nav.dataset.current=s.ch
 nav.querySelector('.marked')?.addEventListener('click',jump)
 nav.insertAdjacentHTML('beforeend','<aside>Tradução automática para português a partir da versão inglesa de Constance Garnett. <a href="https://www.gutenberg.org/ebooks/28054" target="_blank" rel="noopener">Fonte</a> · <a href="creditos.txt" target="_blank">Créditos</a></aside>')
 nav.scrollTop=scroll
}
function jump(){if(s.mark)go(s.mark.ch,s.mark.pos)}
$('#jump').onclick=jump
function openPanel(html,drawer=false){
 d.classList.toggle('drawer',drawer)
 $('#panel').innerHTML=html;d.showModal();d.scrollTop=0
}
$('#close').onclick=()=>d.close()
$('#guide').onclick=()=>{
 openPanel('<nav id="mobile"></nav>',true)
 renderNav($('#mobile'))
 $('#mobile [aria-current=true]').scrollIntoView({block:'center'})
}
$('#settings').onclick=()=>{
 openPanel('<h2>Leitura</h2><button id="less">A−</button> <button id="more">A+</button> <button id="theme">Tema '+(prefs.dark?'claro':'escuro')+'</button>')
 function update(){localStorage.karaStyle=JSON.stringify(prefs);layout()}
 $('#less').onclick=()=>{prefs.size=Math.max(16,prefs.size-1);update()}
 $('#more').onclick=()=>{prefs.size=Math.min(26,prefs.size+1);update()}
 $('#theme').onclick=()=>{prefs.dark=!prefs.dark;update();d.close()}
}
$('#mark').onclick=()=>{
 s.mark=s.mark?.ch===s.ch&&at(s.mark.pos)===i?null:{ch:s.ch,pos:cuts[i]}
 s.time=Math.max(Date.now(),s.time+1)
 changed(true);progress();notify(s.mark?'Página marcada':'Marcador removido')
}
pg.onclick=()=>{
 openPanel('<h2>Ir para página</h2><form id="go"><label style="width:100%">Página de 1 a '+cuts.length+'<input required id="number" type="number" inputmode="numeric" min="1" max="'+cuts.length+'" value="'+(i+1)+'"></label><button class="primary">Ir para página</button></form>')
 $('#go').onsubmit=e=>{e.preventDefault();show(Number($('#number').value)-1);d.close()}
 $('#number').focus();$('#number').select()
}
function prev(){
 if(i)show(i-1)
 else if(s.ch)go(s.ch-1,all[s.ch-1].length-1)
}
function next(){
 if(i<cuts.length-1)show(i+1)
 else if(ratio(s.ch)<1){
 s.progress[s.ch]=all[s.ch].length
 s.when=Math.max(Date.now(),s.when+1)
 changed(true);progress();notify('Capítulo concluído')
 }else if(s.ch<95)go(s.ch+1)
}
$('#prev').onclick=prev;$('#next').onclick=next
document.onkeydown=e=>{if(!d.open){if(e.key==='ArrowRight')next();if(e.key==='ArrowLeft')prev()}}
let x
a.ontouchstart=e=>x=e.touches[0].clientX
a.ontouchend=e=>{let dx=x-e.changedTouches[0].clientX;if(Math.abs(dx)>60&&!getSelection().toString())dx>0?next():prev()}
function start(){
 save();layout();reveal()
 new ResizeObserver(layout).observe(a)
 if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js')
}
