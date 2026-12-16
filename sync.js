const repo='https://api.github.com/repos/GabrielSpina/organizador-dados'
const base=repo+'/contents/karamazov/'
let queue=Promise.resolve(),later
let pulling=location.hash==='#nuvem',lastError=''
function status(t){$('#cloud').textContent=localStorage.karaKey?t:'Conectar'}
function valid(p){
 return p&&Number.isInteger(p.ch)&&all[p.ch]&&Number.isInteger(p.pos)&&p.pos>=0&&p.pos<all[p.ch].length
}
function merge(remote,force=false){
 if(!valid(remote)||!Number.isSafeInteger(remote.time)||!Number.isSafeInteger(remote.when)||remote.mark!==null&&!valid(remote.mark)||!Array.isArray(remote.progress)||remote.progress.length>96||remote.progress.some((v,k)=>v!=null&&(!Number.isInteger(v)||v<0||v>all[k].length)))throw Error('Dados incompatíveis')
 const resume=force||remote.when>s.when
 if(resume){s.ch=remote.ch;s.pos=remote.pos;s.when=remote.when}
 if(force||remote.time>s.time){s.time=remote.time;s.mark=remote.mark}
 remote.progress.forEach((v,k)=>{if(v!=null&&(s.progress[k]==null||v>s.progress[k]))s.progress[k]=v})
 save()
 if(resume){if(d.open)d.close();layout();reveal();notify('Leitura retomada')}
 else progress()
 if(d.open&&$('#mobile'))renderNav($('#mobile'))
}
function schedule(immediate){
 clearTimeout(later)
 if(!localStorage.karaKey)return
 status('Salvando…')
 if(immediate)sync()
 else later=setTimeout(sync,1200)
}
function sync(mode){
 if(mode==='pull')pulling=true
 const token=localStorage.karaKey
 if(!token)return
 queue=queue.then(async()=>{
 if(localStorage.karaKey!==token)return
 status('Sincronizando…')
 const request=async(path,opts={})=>{
 const res=await fetch(path,{headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(18000),keepalive:true,...opts})
 if(res.status===401)throw Error('Token inválido ou expirado. Desconecte e conecte novamente.')
 if(res.status===403)throw Error('Acesso negado. Confira as permissões do token para organizador-dados.')
 if(localStorage.karaKey!==token)throw Error()
 return res
 }
 const get=async name=>{
 const res=await request(base+name+'.json?ref=main&t='+Date.now())
 if(res.status===404)return null
 if(!res.ok)throw Error()
 const file=await res.json()
 return {sha:file.sha,value:JSON.parse(atob(file.content))}
 }
 for(let retry=0;retry<3;retry++){
 const file=await get('leitura')
 if(pulling){
 if(!file)throw Error('Leitura indisponível. Confira se o token tem acesso ao repositório organizador-dados.')
 merge(file.value,true)
 pulling=false
 if(location.hash==='#nuvem')history.replaceState(null,'',location.pathname+location.search)
 break
 }
 if(file){
 merge(file.value)
 if(['ch','pos','when','time','mark','progress'].every(k=>JSON.stringify(file.value[k])===JSON.stringify(s[k])))break
 }else{
 const old=await get('marcador')
 if(old)merge({ch:0,pos:0,when:0,progress:[],time:old.value.time,mark:old.value.mark==null?null:{ch:0,pos:old.value.mark}})
 }
 const check=await request(repo)
 if(!check.ok||(await check.json()).private!==true)throw Error('Confira o acesso do token ao repositório organizador-dados.')
 if(pulling)return
 const content=btoa(JSON.stringify(s))
 const put=await request(base+'leitura.json',{method:'PUT',body:JSON.stringify({branch:'main',sha:file?.sha,message:'Salva posição e progresso de leitura',content})})
 if([409,422].includes(put.status)&&retry<2)continue
 if(!put.ok)throw Error()
 if(content!==btoa(JSON.stringify(s))){status('Salvando…');return}
 break
 }
 lastError=''
 status('Sincronizado')
 }).catch(err=>{if(token===localStorage.karaKey){
 lastError=err.name==='Error'&&err.message?err.message:'Não foi possível sincronizar. Verifique a internet e tente novamente.'
 status('Falha · tentar');notify(lastError)
 }})
 return queue
}
$('#cloud').onclick=()=>{
 openPanel(`<h2>Leitura entre aparelhos</h2>A última posição, o progresso e o marcador ficam neste navegador e, quando conectado, no repositório privado <b>organizador-dados</b>. O número da página pode mudar com a tela.<br><br>Antes de trocar de aparelho, aguarde “Sincronizado”. No outro aparelho, conecte a mesma conta. Se houver leituras offline, prevalece a posição mais recente.<hr>${localStorage.karaKey?'<button id="retry">Sincronizar agora</button> <button id="remove">Desconectar</button>':'Use um <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">token fine-grained do GitHub</a> restrito ao repositório, com Contents em Read and write. Ele ficará salvo neste navegador no domínio gabrielspina.github.io. Use apenas em aparelho de confiança.<input id="key" aria-label="Token do GitHub" type="password" autocomplete="off" placeholder="Token do GitHub"><button id="connect" class="primary">Conectar e sincronizar</button>'}`)
 const info=document.createElement('p')
 info.textContent=lastError||(pulling?'Conecte este aparelho para carregar a posição salva no GitHub.':'')
 $('#panel').prepend(info)
 if(localStorage.karaKey){
 const pull=document.createElement('button')
 pull.id='pull';pull.textContent='Carregar posição da nuvem'
 pull.onclick=()=>{clearTimeout(later);d.close();sync('pull')}
 $('#retry').before(pull)
 }
 const backup=document.createElement('div')
 backup.innerHTML='<hr><h3>Cópia da leitura</h3>Transfira o arquivo entre aparelhos para restaurar a posição e o marcador. O progresso de cada capítulo será preservado pelo maior valor.<br><button id="export">Exportar leitura</button> <button id="import">Importar leitura</button><input id="restore" hidden type="file" accept=".json,application/json"><div id="result" role="status"></div>'
 $('#panel').append(backup)
 $('#export').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({version:'karamazov-1',reading:s})],{type:'application/json'}))
 link.download='karamazov-leitura.json'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 }
 $('#import').onclick=()=>$('#restore').click()
 $('#restore').onchange=async e=>{
 const f=e.target.files[0]
 if(!f)return
 try{
 if(f.size>16000)throw Error()
 const data=JSON.parse(await f.text())
 const r=data.reading
 if(data.version!=='karamazov-1'||!valid(r)||r.mark!==null&&!valid(r.mark))throw Error()
 const clean={ch:r.ch,pos:r.pos,progress:r.progress,mark:r.mark&&{ch:r.mark.ch,pos:r.mark.pos},when:Math.max(Date.now(),s.when+1),time:Math.max(Date.now(),s.time+1)}
 if(!confirm('Restaurar posição e marcador deste arquivo?'))return
 merge(clean);changed(true);notify('Leitura restaurada')
 }catch{$('#result').textContent='Arquivo inválido. Escolha uma cópia do leitor.'}
 }

 if($('#connect'))$('#connect').onclick=()=>{
 const value=$('#key').value.trim()
 if(!value.startsWith('github_pat_')){$('#key').value='';$('#key').placeholder='Use um token fine-grained';return}
 localStorage.karaKey=value;$('#key').value='';d.close();sync()
 }
 else{
 $('#retry').onclick=()=>{d.close();sync()}
 $('#remove').onclick=()=>{delete localStorage.karaKey;status('Conectar');d.close()}
 }
}
window.addEventListener('online',sync)
document.addEventListener('visibilitychange',()=>{clearTimeout(later);sync()})
window.addEventListener('storage',e=>{if(e.key==='karaBook'&&e.newValue)merge(JSON.parse(e.newValue))})
setInterval(()=>{if(!document.hidden)sync()},60000)
function onOpen(){
 if(location.hash==='#nuvem'){
 pulling=true
 if(!localStorage.karaKey){$('#cloud').click();return}
 }
 sync()
}
window.addEventListener('hashchange',onOpen)
window.addEventListener('pageshow',event=>{if(event.persisted)onOpen()})
start();onOpen()

