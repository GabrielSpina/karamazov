const repo='https://api.github.com/repos/GabrielSpina/organizador-dados'
const base=repo+'/contents/karamazov/'
let queue=Promise.resolve(),later
function status(t){$('#cloud').textContent=localStorage.karaKey?t:'Conectar'}
function valid(p){
 return p&&Number.isInteger(p.ch)&&all[p.ch]&&Number.isInteger(p.pos)&&p.pos>=0&&p.pos<all[p.ch].length
}
function merge(remote){
 if(!valid(remote)||!Number.isSafeInteger(remote.time)||!Number.isSafeInteger(remote.when)||remote.mark!==null&&!valid(remote.mark)||!Array.isArray(remote.progress)||remote.progress.length>96||remote.progress.some((v,k)=>v!=null&&(!Number.isInteger(v)||v<0||v>all[k].length)))throw Error('Dados incompatíveis')
 const resume=remote.when>s.when
 if(resume){s.ch=remote.ch;s.pos=remote.pos;s.when=remote.when}
 if(remote.time>s.time){s.time=remote.time;s.mark=remote.mark}
 remote.progress.forEach((v,k)=>{if(v>(s.progress[k]||0))s.progress[k]=v})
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
function sync(){
 const token=localStorage.karaKey
 if(!token)return
 queue=queue.then(async()=>{
 if(localStorage.karaKey!==token)return
 status('Sincronizando…')
 const request=async(path,opts={})=>{
 const res=await fetch(path,{headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},cache:'no-store',signal:AbortSignal.timeout(18000),keepalive:true,...opts})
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
 if(file){
 merge(file.value)
 if(JSON.stringify(file.value)===JSON.stringify(s))break
 }else{
 const old=await get('marcador')
 if(old)merge({ch:0,pos:0,when:0,progress:[],time:old.value.time,mark:old.value.mark==null?null:{ch:0,pos:old.value.mark}})
 }
 const check=await request(repo)
 if(!check.ok||(await check.json()).private!==true)throw Error()
 const content=btoa(JSON.stringify(s))
 const put=await request(base+'leitura.json',{method:'PUT',body:JSON.stringify({branch:'main',sha:file?.sha,message:'Salva posição e progresso de leitura',content})})
 if([409,422].includes(put.status)&&retry<2)continue
 if(!put.ok)throw Error()
 if(content!==btoa(JSON.stringify(s))){status('Salvando…');return}
 break
 }
 status('Sincronizado')
 }).catch(()=>{if(token===localStorage.karaKey)status('Falha · tentar')})
 return queue
}
$('#cloud').onclick=()=>{
 openPanel(`<h2>Leitura entre aparelhos</h2>A última posição, o progresso e o marcador ficam neste navegador e, quando conectado, no repositório privado <b>organizador-dados</b>. O número da página pode mudar com a tela.<br><br>Antes de trocar de aparelho, aguarde “Sincronizado”. No outro aparelho, conecte a mesma conta. Se houver leituras offline, prevalece a posição mais recente.<hr>${localStorage.karaKey?'<button id="retry">Sincronizar agora</button> <button id="remove">Desconectar</button>':'Use um <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">token fine-grained do GitHub</a> restrito ao repositório, com Contents em Read and write. Ele ficará salvo neste navegador no domínio gabrielspina.github.io. Use apenas em aparelho de confiança.<input id="key" aria-label="Token do GitHub" type="password" autocomplete="off" placeholder="Token do GitHub"><button id="connect" class="primary">Conectar e sincronizar</button>'}`)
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
start();sync()

