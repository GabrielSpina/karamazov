const endpoint='https://api.github.com/repos/GabrielSpina/organizador-dados/contents/karamazov/marcador.json'
let state='',queue=Promise.resolve()
function refresh(){
 const has=s.mark!=null
 $('#jump').textContent=has?'Ir ao marcador · pág. '+(at(s.mark)+1):'Sem marcador'
 $('#jump').disabled=!has
 $('#cloud').textContent=localStorage.karaKey?state||'Sincronizar':'Conectar'
 $('#mark').setAttribute('aria-pressed',String(at(s.mark)===i))
 if($('#back')){$('#back').disabled=!has;$('#back').textContent=$('#jump').textContent}
}
function sync(){
 const token=localStorage.karaKey
 if(!token)return
 queue=queue.then(async()=>{
 if(token!==localStorage.karaKey)return
 state='Sincronizando…';refresh()
 const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'}
 const request=(url,params={})=>fetch(url,{headers,cache:'no-store',signal:AbortSignal.timeout(15000),...params})
 for(let retry=0;retry<3;retry++){
 const res=await request(endpoint+'?ref=main&t='+Date.now())
 if(!res.ok&&res.status!==404)throw Error()
 const file=res.ok?await res.json():null
 const other=file?JSON.parse(atob(file.content)):null
 if(token!==localStorage.karaKey)return
 if(other){
 if(!Number.isSafeInteger(other.time)||!(other.mark===null||Number.isInteger(other.mark)&&other.mark>=0&&other.mark<n))throw Error()
 if(other.time>=(s.time||0)){
 s.mark=other.mark;s.time=other.time;save();break
 }
 }
 {
 const check=await request(endpoint.split('/contents/')[0])
 if(!check.ok||(await check.json()).private!==true)throw Error()
 if(!file&&!s.time&&s.mark==null)break
 if(token!==localStorage.karaKey)return
 }
 const time=s.time||1
 const put=await request(endpoint,{method:'PUT',body:JSON.stringify({branch:'main',sha:file?.sha,message:'Atualiza marcador de leitura',content:btoa(JSON.stringify({mark:s.mark??null,time}))})})
 if([409,422].includes(put.status)&&retry<2)continue
 if(!put.ok)throw Error()
 if(!s.time)s.time=time
 save();break
 }
 if(token===localStorage.karaKey){state='Sincronizado';refresh()}
 }).catch(()=>{if(token===localStorage.karaKey){state='Falha · tentar';refresh();notify('Marcador local. Confira a conexão e o token.')}})
 return queue
}
$('#cloud').onclick=()=>{
 openPanel(`<h2>Sincronizar marcador</h2>Conecte primeiro o celular com a página marcada. Depois, conecte o PC. O marcador mais recente substitui o anterior. A numeração varia com a tela.<hr>Somente a posição e a data da marcação vão para o repositório privado <b>organizador-dados</b>. O progresso permanece local.<br><br>${localStorage.karaKey?'<button id="retry">Sincronizar agora</button> <button id="remove">Desconectar</button>':'Use um <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">token fine-grained do GitHub</a> limitado a esse repositório, com Contents em Read and write. Ele ficará salvo neste navegador, no domínio gabrielspina.github.io. Use apenas em aparelho de confiança.<input id="key" aria-label="Token do GitHub" type="password" autocomplete="off" placeholder="Token do GitHub"><button id="connect" class="primary">Conectar e sincronizar</button>'}`)
 if($('#connect'))$('#connect').onclick=()=>{
 const value=$('#key').value.trim()
 if(!value.startsWith('github_pat_')){$('#key').value='';$('#key').placeholder='Use um token fine-grained';return}
 localStorage.karaKey=value;$('#key').value='';d.close();sync()
 }
 else{
 $('#retry').onclick=()=>{d.close();sync()}
 $('#remove').onclick=()=>{delete localStorage.karaKey;state='';refresh();d.close()}
 }
}
$('#jump').onclick=()=>show(at(s.mark))
window.addEventListener('online',sync)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
setInterval(()=>{if(!document.hidden)sync()},60000)
refresh();sync()

