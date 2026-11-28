'use strict';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={queued:'等待执行',running:'正在读取',partial:'部分完成',done:'已完成',failed:'读取失败',verification:'需要验证',cancelled:'已取消'};
const features=[
 ['按目标找作品','说清想找谁，先看关键词和搜索条件，再开始搜。','例如输入「找杭州想做肩颈放松的人」，先核对关键词、篇数、排序和发布时间。','在作品页看本轮结果。点击网页给出的推荐词可以继续搜，之后还能从搜索历史找回这一批作品。'],
 ['选作品、分批读评论','勾选值得看的帖子，同一批评论可以一起回查。','浏览作品卡时可单独补全点赞、评论和收藏数，再决定哪些值得读评论。','把选中的作品加入待采集队列，设置每篇评论上限。采完点「查看本批线索」，可按批次或单篇看读到的评论。'],
 ['筛线索、记跟进','找出问过价格、地址或预约方式的人，接着上一次沟通往下聊。','先选批次和作品，再按地区、客户分类、评论回复进度或私信进度筛选；点评论可回看原话和原帖。','在同一用户的沟通时间线记录对方的回应、下次跟进时间。预约或到店后，由经办人更新跟进记录。'],
 ['拟评论回复和私信','AI 结合原帖、对方的评论和本次沟通目的拟稿。','选「首次回应」或后续跟进目的，可以单条拟稿，也可以批量生成，再逐条编辑、保存或复制。','公开回复对应原评论，私信对应用户。要发送时先核对账号、对象和正文，确认后在任务回执里看结果。'],
 ['参考热门作品做内容','一键克隆保存原始素材，再编辑自己的标题、正文和配图。','图文作品保留原文和图片；视频作品走视频下载流程。已克隆的作品可以在克隆列表中再次打开。','按配置使用 AI 改写文案或生成图片。准备好后可将内容填入小红书创作页，由本人检查并发布。'],
 ['按目标分析评论','同一批评论，既能找潜在客户，也能分析用户对产品的顾虑。','为分析批次填写「这次想找谁、解决什么需求」。评论原意和是否符合本次目标分开记录。','例如把想预约的提问和普通感想分开，或查看某个产品的购买顾虑。可回查判断依据、评论原话和来源作品。'],
 ['查看同一用户的历史','把一个人在不同帖子里的发帖和评论放在同一份本地档案里。','按平台用户 ID 关联记录。点开档案可查发过哪些作品、在哪些作品下评论过，以及属地的来源和观察时间。','用标签、阶段和内部备注保存你的判断，下次跟进时仍可回到原帖核对。'],
 ['核对账号和任务结果','查看哪个账号在执行、任务停在哪一步，以及是否有发送回执。','账号页可看浏览器插件连接状态，配置拟稿模型和图像服务。','任务记录区分排队、执行、失败和结果待核实；可查看失败原因，并对支持恢复或重试的任务继续处理。'],
 ['手机查看和安排任务','同一 Wi-Fi 下配对电脑，用手机看进度、查结果。','扫描工作台二维码完成配对，手机可查看已有作品、评论、客户资料和任务记录。','手机发起支持的任务，由电脑上的工作台和插件执行，结果同步回手机。']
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
const acquisitionNeeds = [
  {
    question: '帮你找到客户常看的帖子',
    match: '告诉工作台你卖什么、想找谁，它帮你想搜索词、找相关帖子。挑中几篇，就能把评论一起收回来。',
    features: [0, 1]
  },
  {
    question: '帮你想下一篇发什么',
    match: '看看热门帖子下面大家反复问什么。挑一篇做参考，用一键克隆存下素材，让 AI 起草标题和正文，再换上你自己的产品和图片。',
    features: [4]
  },
  {
    question: '帮你挑出值得先聊的人',
    match: '让 AI 按你的目标挑出问价格、地址、预约的人。每个人为什么值得跟，都能点回去看他在哪篇帖子下说了什么。',
    features: [5]
  },
  {
    question: '帮你写好第一句回复',
    match: 'AI 看过原帖和对方的留言，再帮你写评论回复或私信。你可以改，确认后再发；发没发出去，看回执就知道。',
    features: [3, 7]
  }
];
const managementNeeds = [
  {
    question: '帮你记住每个客户聊过什么',
    match: '把值得跟的人加入「跟进中的客户」。同一账号在不同帖子下问过什么、你回过什么，都能在一份档案里看。你可以给客户打标签、写备注，把对方后来的回应记进去。',
    features: [6]
  },
  {
    question: '告诉你今天该跟谁、该聊什么',
    match: '聊完记下「下次什么时候联系、要做什么」。今天打开客户列表，选「到期跟进」就能逐个处理；选「待我回复」或「等对方回应」，就知道轮到谁开口。',
    features: [2, 8]
  },
  {
    question: '帮你记清谁加了微信、谁约了、谁到店了',
    match: '客户加了微信或约了时间，就在档案里记一笔；到店、成交后，由你更新实际结果。以后按客户阶段找人，也能查回这个客户最早来自哪篇帖子。',
    features: [6]
  }
];
function renderNeeds(needs) {
  return needs.map(need => `
  <article class="need-row">
    <h3>${esc(need.question)}</h3>
    <div class="need-answer">
      <p>${esc(need.match)}</p>
      <div class="need-links">${need.features.map(i =>
        `<button type="button" aria-haspopup="dialog" data-feature="${i}">${esc(features[i][0])}</button>`
      ).join('')}</div>
    </div>
  </article>`).join('');
}
$('#need-list').innerHTML = renderNeeds(acquisitionNeeds);
$('#manage-list').innerHTML = renderNeeds(managementNeeds);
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
 if(t.dataset.feature!==undefined){activeId='';const [name,summary,...items]=features[Number(t.dataset.feature)];modal(name+' · 专业版','<p>'+summary+'</p><ul>'+items.map(x=>'<li>'+x+'</li>').join('')+'</ul>')}
 if(t.id==='connect')connect();
 if(t.id==='close')$('#dialog').close();
 if(t.id==='copy-prompt'){try{await navigator.clipboard.writeText($('#agent-prompt').textContent);$('#copied').textContent=' 已复制'}catch{$('#copied').textContent=' 请选中上方提示复制'}}
 if(t.id==='copy-wechat'){
   const message=$('#wechat-status');
   try {
     await navigator.clipboard.writeText($('.wechat-id strong').textContent);
     message.textContent='已复制微信号';
   } catch {
     message.textContent='可长按或选中微信号复制';
   }
 }
});
$('#dialog').addEventListener('close',()=>{activeId=''});
$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}});
addEventListener('hashchange',route);route();list();
(async function poll(){await refresh();setTimeout(poll,3000)})();

const linkedTask=new URLSearchParams(location.search).get('task');
if(location.hash!=='#pro'&&/^[a-f0-9]{16}$/.test(linkedTask||'')){
 detail(linkedTask).catch(()=>modal('找不到这次任务','<p>请关闭详情，核对 Agent 返回的任务编号和本地工作台地址。</p>'));
}
