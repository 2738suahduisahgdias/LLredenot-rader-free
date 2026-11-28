'use strict';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={queued:'等待执行',running:'正在读取',partial:'部分完成',done:'已完成',failed:'读取失败',verification:'需要验证',cancelled:'已取消'};
const features=[
 ['工作台与关键词策略','按业务目标安排下一轮搜索','从一句业务需求预览关键词、篇数、排序、类型、时间和地区条件。','接着上次的搜索，查看待跟进线索和近期任务。'],
 ['作品与采集队列','从多篇作品形成一批客户线索','回看搜索快照、查看本地卡片和真实采集详情，勾选作品批量补全互动数。','按篇设置评论上限，批量排队、暂停和续采，从批次回查原评论。'],
 ['客户与持续跟进','把评论关联到同一个客户','按批次、作品、地区、意向及评论或私信进度筛选，回看原帖和评论附件。','查看用户沟通时间线，记录回应、下次跟进与实际到店结果。'],
 ['评论与私信草稿','结合原帖和对方原话拟稿','按首次回应、了解需求或后续跟进等目的单条或批量拟稿，查看生成进度。','按原话、作品或看板审阅文案，编辑、保存和复制；发送逐条确认，结果看回执。'],
 ['内容克隆与创作','将参考作品整理成自己的稿件','保存原始图文和视频素材，管理克隆记录，编辑标题、正文和图片。','按配置使用 AI 改写或出图；可填入创作页，最终发布由本人确认。'],
 ['评论库与目标分析','从评论原文回溯判断依据','按作品、任务和筛选条件分析评论、下钻明细，导出当前范围。','为不同业务目标分别保存分析报告，保留原文、匹配理由和来源。'],
 ['作者库与用户档案','了解用户在已采数据里说过什么','按稳定用户 ID 汇总发帖与评论，查看来源及历史属地。','维护阶段、标签、内部备注并加入跟进。'],
 ['账号与任务记录','管理执行状态、异常和回执','查看账号与插件连接、模型和图像服务配置，按任务状态查看进度。','按支持的任务类型处理验证、暂停、恢复或重试，核对执行结果。'],
 ['手机工作台','在手机上继续查看和安排任务','同一 Wi-Fi 下扫码连接，手机端查看已有资料和任务进度。','手机发起支持的操作，由桌面执行器运行并同步结果。']
];
let tasks=[], paired=false,online=false,activeId='',signature='',page=1;
const filters='<label>查找任务<input id="query" placeholder="输入关键词或作品标题"></label><label>状态<select id="filter"><option value="">全部状态</option>'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><span id="total"></span>';
const panel=document.querySelector('.panel');
panel.innerHTML='<div class="tools">'+filters+'</div><div id="list"></div><div id="pages" class="actions"></div>';
const time=t=>new Date(t*1000).toLocaleString('zh-CN',{hour12:false});
const kind=t=>t.kind==='search'?'作品搜索':'原帖评论';
const stateBadge=t=>'<span class="status" data-state="'+esc(t.state)+'">'+esc(labels[t.state]||t.state)+'</span>';
function list(){
 const text=$('#query').value.trim().toLowerCase(), state=$('#filter').value;
 const rows=tasks.filter(t=>(!state||t.state===state)&&t.query.toLowerCase().includes(text));
 $('#total').textContent=rows.length+' 个任务';
 const pages=Math.max(1,Math.ceil(rows.length/20));page=Math.min(page,pages);
 const empty=tasks.length?'<h2>没有匹配的任务</h2><p>换一个关键词或状态试试。</p>':'<h2>还没有 Agent 任务</h2><p>把下面这句话发给已安装研究 Skill 的 Agent。</p><p class="sample">帮我搜「滨江周末放松」，列出 10 篇作品。</p><p>任务提交后会自动出现在这里。</p>';
 $('#list').innerHTML=rows.length?rows.slice((page-1)*20,page*20).map(t=>'<div class="row"><div><b>'+esc(t.query)+'</b><small>'+kind(t)+' · '+time(t.created)+'</small></div>'+stateBadge(t)+'<span>已读 '+t.count+' / '+t.target+'</span><button data-task="'+t.id+'">查看任务</button></div>').join(''):'<div class="empty">'+empty+'</div>';
 $('#pages').innerHTML=pages>1?'<button data-page="-1" '+(page===1?'disabled':'')+'>上一页</button><span>'+page+' / '+pages+'</span><button data-page="1" '+(page===pages?'disabled':'')+'>下一页</button>':'';
}
function route(){
 const pro=location.hash==='#pro';$('#pro').hidden=!pro;$('#tasks').hidden=pro;
 document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash===(pro?'#pro':'#tasks')?'page':'false'));
}
function modal(title,content){
 $('#dialog-title').textContent=title;$('#detail').innerHTML=content;
 if(!$('#dialog').open)$('#dialog').showModal();
}
async function connect(){
 activeId='';modal('连接社区插件','<p>正在读取本机安装位置…</p>');
 try{
  const setup=await read('/api/setup');
  if(!$('#dialog').open||$('#dialog-title').textContent!=='连接社区插件')return;
  modal('连接社区插件','<p>'+ (online?'插件在线':paired?'已配对，等待 Chrome 上线':'尚未配对') +'</p><ol><li>把下面的提示交给本机 Agent。</li><li>在 Chrome 扩展管理页开启开发者模式，点「加载已解压的扩展程序」，选择下面的目录。</li><li>将 Agent 给出的一次性配对码粘贴到插件弹窗，并在同一浏览器资料中登录小红书。</li></ol><p>插件目录<br><code>'+esc(setup.extension)+'</code></p><p>给 Agent 的提示</p><p id="agent-prompt" class="sample">请读取 '+esc(setup.skill)+'，首次使用时运行配对命令。我提出小红书调研任务时，用这个 Skill 执行并返回任务链接和结果。</p><button id="copy-prompt">复制 Agent 提示</button><span role="status" id="copied"></span>');
 }catch(e){modal('连接社区插件','<p>'+esc(e.message)+'</p>')}
}
function consult(){
 activeId='';modal('联系山鬼 · 咨询专业版','<p>微信扫码或搜索微信号，备注「获客雷达专业版」。可以一起看演示、确认适合的功能和开通方式。</p><img class="qr" src="/media/wechat.jpg" alt="山鬼的微信二维码"><p>微信号 <code>yiriqianlioO</code>（末位为大写 O）</p><button id="copy">复制微信号</button><span id="copied" role="status"></span>');
}
async function read(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('读取失败，请检查本地工作台是否运行。');return r.json()}
const exportMessages=new Map();
async function detail(id){
 activeId=id;const {task:t,rows,folder}=await read('/api/tasks/'+id);if(activeId!==id)return;
 const old=$('#dialog').scrollTop;
 modal(t.query,'<p>'+kind(t)+' · '+time(t.created)+'　'+stateBadge(t)+'</p><p>已读 '+t.count+' 条，目标 '+t.target+' 条。'+esc(t.reason||((t.state==='queued'&&!online)?'等待插件连接并领取任务。':''))+'</p><p>任务编号 <code>'+esc(t.id)+'</code></p>'+(rows.length?'<p>保存位置<br><code style="overflow-wrap:anywhere">'+esc(folder)+'</code></p><div class="actions"><button data-export="'+esc(id)+'">保存 CSV 和 JSONL 到安装目录</button></div><p role="status" id="export-status">'+esc(exportMessages.get(id)||'')+'</p><h3>结果预览</h3>'+rows.slice(0,20).map((r,i)=>'<div class="hit"><strong>'+esc(i+1)+'. '+esc(r.title||r.text||'原帖')+'</strong><p>'+esc(r.author||'作者未展示')+' · <a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">打开原帖</a></p></div>').join('')+(rows.length>20?'<p>预览前 20 条，下载文件包含当前全部结果。</p>':''):'<p>有结果后即可预览和下载。</p>'));
 $('#dialog').scrollTop=old;
}
async function refresh(){
 try{const d=await read('/api/tasks'), sig=JSON.stringify(d);$('#error').hidden=true;
 if(sig!==signature){signature=sig;tasks=d.tasks;paired=d.paired;online=d.online;list();if(activeId&&$('#dialog').open)await detail(activeId)}
 }catch(e){$('#error').textContent=e.message;$('#error').hidden=false}
}
$('#features').innerHTML=features.map(([name,summary],i)=>'<button class="feature" data-feature="'+i+'"><strong>'+name+'</strong><small>'+summary+'</small><span>查看专业版功能 ↗</span></button>').join('');
$('#query').oninput=$('#filter').onchange=()=>{page=1;list()};
document.addEventListener('click',async e=>{
 const t=e.target.closest('button');if(!t)return;
 if(t.dataset.export){
  const id=t.dataset.export;
  t.disabled=true;
  const message=text=>{exportMessages.set(id,text);if(activeId===id&&$('#export-status'))$('#export-status').textContent=text};
  message('正在保存…');
  try{
   const response=await fetch('/api/tasks/'+id+'/export',{method:'POST'});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'保存失败，请重试。');
   message('已保存 results.csv 和 results.jsonl。');
  }catch(err){message(err.message)}finally{t.disabled=false}
 }
 if(t.dataset.task){try{await detail(t.dataset.task)}catch(err){modal('读取任务失败','<p>'+esc(err.message)+'</p>')}}
 if(t.dataset.page){page+=Number(t.dataset.page);list()}
 if(t.dataset.feature!==undefined){activeId='';const [name,summary,...items]=features[Number(t.dataset.feature)];modal(name+' · 专业版','<p>'+summary+'</p><ul>'+items.map(x=>'<li>'+x+'</li>').join('')+'</ul><button class="primary consult">加微信咨询此功能</button>')}
 if(t.classList.contains('consult'))consult();
 if(t.id==='connect')connect();
 if(t.id==='close')$('#dialog').close();
 if(t.id==='copy-prompt'){try{await navigator.clipboard.writeText($('#agent-prompt').textContent);$('#copied').textContent=' 已复制'}catch{$('#copied').textContent=' 请选中上方提示复制'}}
 if(t.id==='copy'){try{await navigator.clipboard.writeText('yiriqianlioO');$('#copied').textContent=' 已复制'}catch{$('#copied').textContent=' 请选中上方微信号复制'}}
});
$('#dialog').addEventListener('close',()=>{activeId=''});
$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}});
addEventListener('hashchange',route);route();list();
(async function poll(){await refresh();setTimeout(poll,3000)})();

const linkedTask=new URLSearchParams(location.search).get('task');
if(location.hash!=='#pro'&&/^[a-f0-9]{16}$/.test(linkedTask||'')){
 detail(linkedTask).catch(()=>modal('找不到这次任务','<p>请关闭详情，核对 Agent 返回的任务编号和本地工作台地址。</p>'));
}
