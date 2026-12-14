const $=s=>document.querySelector(s), a=$('article'), d=$('dialog'), pg=$('#pages'), words=texto.split(/ +|(?=\n\n)/), n=words.length
let s=JSON.parse(localStorage.kara||'{"pos":0,"read":0,"size":19}'), cuts=[],i=0,timer
function save(){localStorage.kara=JSON.stringify(s)}
function notify(t){$('#notice').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',2400)}
function paint(b,e){
a.innerHTML=(b?'':'<h1><small>Livro I · Capítulo I</small>Fiódor Pávlovitch Karamázov</h1>')+'<p>'+words.slice(b,e).join(' ').trim().replaceAll('\n\n','</p><p>')+'</p>'
}
function at(pos){return cuts.findLastIndex(v=>v<=pos)}
function layout(){
document.body.classList.toggle('dark',!!s.dark)
a.style.fontSize=s.size+'px'
cuts=[]
for(let b=0;b<n;){
cuts.push(b)
let lo=b,hi=Math.min(n,b+400)
while(lo<hi){
let mid=Math.ceil((lo+hi)/2)
paint(b,mid)
if(a.scrollHeight<=a.clientHeight)lo=mid
else hi=mid-1
}
if(lo===b){a.style.overflow='auto';lo=Math.min(n,b+25)}
b=lo
}

show(at(s.pos),false)
}
function show(j,move=true){
if(j<0||j>=cuts.length)return
i=j
if(move){s.pos=cuts[i];s.read=Math.max(s.read,s.pos)}
save()
paint(cuts[i],cuts[i+1]??n);a.scrollTop=0
pg.innerHTML='<b>Ir para página</b><span>'+(i+1)+' de '+cuts.length+'</span>'
if(typeof window.refresh==="function")refresh()
$('#prev').disabled=!i
$('#next').textContent=i===cuts.length-1?(s.read===n?'Discussão':'Concluir'):'Próxima ›'
$('#mark').setAttribute('aria-pressed',String(at(s.mark)===i))
let r=s.read/n
;[r,r/96].forEach((v,k)=>{
$('section').querySelectorAll('progress')[k].value=v
$(k?'#pb':'#pc').textContent=v.toLocaleString('pt-BR',{style:'percent',maximumFractionDigits:k?2:1})
})
}
function openPanel(html){$('#panel').innerHTML=html;d.showModal()}
$('#close').onclick=()=>d.close()
$('#guide').onclick=()=>{openPanel(`<small>Fiódor Dostoiévski</small><h2>História de uma família</h2>Parte I · Livro I · 1 de 96 capítulos disponível<br><button id="start">I · Fiódor Pávlovitch Karamázov</button><br><button id="back">${s.mark==null?'Nenhuma página marcada':'Ir ao marcador · pág. '+(at(s.mark)+1)}</button><h2>Antes de ler</h2>Observe quando o narrador conta algo que sabe e quando repete o que ouviu. Que diferença isso faz no seu julgamento?<br><br>Procure um gesto que pareça egoísta. Que outra explicação você daria a ele? Que palavras do texto sustentam cada leitura?<hr>Tradução em português feita por IA a partir da <a href="https://www.gutenberg.org/ebooks/28054" target="_blank">versão inglesa de Constance Garnett</a>.<br>Retomada automática neste navegador. O livro avança por capítulos de peso igual, incluindo o epílogo.`)
$('#start').onclick=()=>{show(0);d.close()}
$('#back').disabled=s.mark==null
$('#back').onclick=()=>{show(at(s.mark));d.close()}
}
$('#settings').onclick=()=>{openPanel('<h2>Leitura</h2><button id="less">A−</button> <button id="more">A+</button> <button id="theme">Tema '+(s.dark?'claro':'escuro')+'</button>')
$('#less').onclick=()=>{s.size=Math.max(16,s.size-1);layout()}
$('#more').onclick=()=>{s.size=Math.min(26,s.size+1);layout()}
$('#theme').onclick=()=>{s.dark=!s.dark;layout();d.close()}
}
$('#mark').onclick=()=>{s.mark=at(s.mark)===i?null:cuts[i];s.time=Math.max(Date.now(),(s.time||0)+1);show(i,false);sync();notify(s.mark==null?'Marcador removido':'Página marcada')}
pg.onclick=()=>{
openPanel('<h2>Ir para página</h2><form id="go"><label style="width:100%">Página de 1 a '+cuts.length+'<input required id="number" type="number" inputmode="numeric" min="1" max="'+cuts.length+'" value="'+(i+1)+'"></label><button class="primary">Ir para página</button></form>')
$('#go').onsubmit=e=>{e.preventDefault();show(Number($('#number').value)-1);d.close()}
$('#number').focus();$('#number').select()
}
$('#prev').onclick=()=>show(i-1)
$('#next').onclick=()=>{
if(i<cuts.length-1)return show(i+1)
s.read=n;show(i,false)
openPanel('<small>Capítulo I · Concluído</small><h2>Para nossa conversa</h2>Qual foi sua primeira impressão de Fiódor Pávlovitch? Em que momento você mais duvidou dela?<br><br>Volte à nossa conversa e traga o trecho que mais chamou sua atenção.')
}
document.onkeydown=e=>{if(!d.open){if(e.key==='ArrowRight')show(i+1);if(e.key==='ArrowLeft')show(i-1)}}
let x
a.ontouchstart=e=>x=e.touches[0].clientX
a.ontouchend=e=>{let dx=x-e.changedTouches[0].clientX;if(Math.abs(dx)>60&&!getSelection().toString())show(i+Math.sign(dx))}
layout()
new ResizeObserver(()=>{a.style.overflow='hidden';layout()}).observe(a)
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js')
