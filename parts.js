(() => {
  'use strict';
  const base='assets/works/';
  const media=base+'media/';
  const projects=[
    ['sect-films','《剑世4》门派短片','SEASUN','实习影像','我在西山居制作了四段门派换脸短片，用持笛、执剑、挥刃和驭鹰四组镜头表现不同门派的气质。'],
    ['minimind','Minimind 箱庭解谜','MINIMIND','游戏原型','我用 Unity 把探索、搜集线索和解谜串成可玩的 Demo，让玩家从现实空间走进迷宫与糖果梦境。'],
    ['abyss','Made in Abyss','MADE IN ABYSS','游戏企划','我以海王星文明的兴衰为背景设计横版战斗游戏，并用飞空船、断崖和工业城区勾勒它的世界。'],
    ['deep-call','深渊召唤','ABYSS CALLING','三维场景','我在 Blender 中搭建云层间的机械废墟，让俯瞰镜头沿着金色光束掠过钟盘与散落的建筑。'],
    ['stardust','星尘回响','STARDUST ECHOES','科幻剧本','救援船舰长凯跟随机械犬「回声」寻找失联的勘探队，逐步揭开星尘矿业掩埋的秘密。'],
    ['operations','运营作品集','OPERATIONS','游戏运营','在西山居实习期间，我参与了周年版本规划、线下玩家见面会、周年视觉与视频需求，以及面向老玩家的礼盒邀约。'],
    ['articles','文章博客','FIELD NOTES','游戏写作','四篇游戏文章，从虚拟角色与玩家的关系，写到经营玩法、随机机制与风险判断。'],
    ['ai-films','AI 短片集','SHORT FILMS','AI 影像','《海王星》用两章影像讲述一段文明的兴衰；《沧海一梦·薪火长明》记录我指导学生把容闳的故事做成动画的实践。']
  ];
  const catalogue=projects.map(([slug,name,title,category,lead])=>({
    slug,name,title,category,lead,cover:base+'covers/'+slug+'.webp',href:'#work/'+slug
  }));
  const groups={
    'minimind':['可玩原型','Unity / Blender','策划 · 美术 · 程序'],
    'abyss':['横版战斗','世界观与场景','概念设定 · 视觉企划'],
    'deep-call':['场景渲染','Blender','第十届渲染大赛'],
    'stardust':['原创剧本','五个章节','鹰角网络游戏文案创作大赛'],
    'sect-films':['门派系列','四段短片','西山居实习'],
    'operations':['四个案例','版本 · 活动 · 内容 · 用户','西山居实习'],
    'articles':['四篇文章','评论 · 分析 · 研究','刘明昊'],
    'ai-films':['动画短片','个人创作 · 教育实践','刘明昊']
  };
  const details=[
    ['三周年版本运营规划','我把老玩家召回、周年共创和节日活动排进四个阶段，从核心玩家邀请一直排到周年庆后的节日联动。','围绕「剑啸三秋，共赴此约」，为活跃、流失和核心玩家分别安排内容。工作覆盖公众号、官网、社群及渠道的发布时间和素材需求，《起源江湖词典》则向玩家征集游戏黑话和术语。','原方案 · 周年版本四阶段排期图'],
    ['「剑啸三秋，江湖再叙」核心玩家见面会','我参与筹备三周年玩家见面会，把五行门派对战写成现场规则和主持台本，并整理时光回廊的展陈与拍摄需求。','台本把组队、选门派、翻牌、答题、计分和晋级逐步展开。见面会还设置玩家故事分享、制作组答疑与合影环节，针对人数不足、发言超时等情况准备场务提示。','团队视觉方案 · 见面会走廊布置效果图'],
    ['三周年主视觉与视频分镜','我整理了茶馆老友对弈与新门派剪影两套主视觉方案，并为从临安纸船到周年烟花的回顾短片编写分镜。','将人物、场景和文字需求拆给视觉制作，另用分镜说明镜头切换与素材参考。桃花源、竹林和临安夜景都出现在原始分镜表中。','原分镜表 · 镜号 03 与 08 场景参考选排'],
    ['中秋礼盒与老玩家邀约文案','我为两个剑侠系列的老玩家分别写下中秋邀约，用临安旧友与并肩团战的记忆，邀请他们在新作里重聚。','礼卡以中秋相聚为题，为不同玩家写各自熟悉的江湖记忆，再落到《剑侠世界4：无限》的新作邀约。','原案图文 · 礼卡终稿节选与图案面局部']
  ];
  const essays=[
    ['从 Galgame 到二游：游戏性与对角色观念的演变','游戏评论','从《CLANNAD》的个人路线谈到《明日方舟》的战斗与养成，梳理玩家与虚拟角色建立感情的方式如何变化。'],
    ['东方夜雀食堂：完美的同人游戏','游戏评论','从记住熟客口味、搭配食材到触发奖励，分析《东方夜雀食堂》如何把东方角色的性格写进经营玩法。'],
    ['Roguelike 是如何让你上瘾的（机制深度分析）','机制分析','从随机种子、死亡后保留的成长和稀有掉落入手，讨论一次失败怎样变成玩家再开一局的理由。'],
    ['游戏概率如何影响玩家的判断与行为','机制研究','结合《暗黑地牢》《杀戮尖塔》等十款游戏与概率模型，分析玩家如何依据局势、损失和保障规则决定是否继续冒险。']
  ];
  let loading;
  function read(){
    if(window.PortfolioReadings)return Promise.resolve(window.PortfolioReadings);
    if(!loading)loading=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=base+'readings.js';
      script.onload=()=>resolve(window.PortfolioReadings);
      script.onerror=()=>{script.remove();loading=null;reject(new Error('load'));};
      document.head.append(script);
    });
    return loading;
  }
  function reader(id,label){
    return '<details class="pp-reader" data-reading="'+id+'"><summary>'+label+'<span aria-hidden="true">＋</span></summary><div class="pp-text"></div></details>';
  }
  function player(file,poster,title){
    return '<video class="pp-video" controls playsinline preload="none" aria-label="'+title+'" poster="'+media+poster+'.webp"><source src="'+media+file+'.mp4" type="video/mp4"></video>';
  }
  function figure(file,label){
    return '<figure class="pp-figure"><img loading="lazy" src="'+media+file+'.webp" alt="'+label+'"><figcaption>'+label+'</figcaption></figure>';
  }
  function section(title,contents){return '<section class="pp-block"><h2>'+title+'</h2>'+contents+'</section>';}
  const bodies={
    'sect-films':()=>section('四段门派短片','<div class="pp-reels">'+['8月31日 (2)','8月31日','931421','941039'].map((name,i)=>'<figure>'+player('sect-'+(i+1),'sect-'+(i+1),'门派换脸短片 '+(i+1))+'<figcaption>门派换脸短片 '+String(i+1).padStart(2,'0')+'</figcaption></figure>').join('')+'</div>'),
    'minimind':()=>section('Demo 实录',player('minimind','minimind','Minimind 可玩原型实录')+'<p class="pp-desc">玩家从探索中找到线索，再用线索解开关卡。原型中实现了物体识别、点击和触发逻辑，场景使用 Blender 建模，以统一的简化造型串起不同区域。</p>'),
    'abyss':()=>'<section class="pp-block"><h2>动画成片与制作过程</h2><a class="pp-workflow" href="animation-workflow/index.html"><img src="animation-workflow/media/art-04.jpg" alt="" loading="lazy"><span><small lang="en">ANIMATION WORKFLOW</small><strong>观看成片与英文制作展示　↗</strong><span>4 分 05 秒成片 · 分镜、配音配乐与剪辑</span></span></a></section>'+section('海王星场景演示',player('abyss','made-in-abyss','横版战斗企划场景演示')+'<p class="pp-credit">场景概念演示 · Seedance 2.0</p><p class="pp-desc">在这套设定里，恒光带为城市提供能量，零点锚定器让建筑脱离地面。场景企划沿着这种技术留下的痕迹，呈现文明巅峰与崩解后的地貌。</p><a class="pp-source" href="'+media+'abyss-visual.pdf" target="_blank" rel="noopener">阅读视觉设定图册（PDF） ↗</a>'+reader('abyss-world','展开世界观原文')),
    'deep-call':()=>section('场景渲染',player('deep-call','deep-render','Blender 场景渲染短片')+'<p class="pp-credit">第十届渲染大赛 · Blender 场景短片</p>'),
    'stardust':()=>section('剧本原文',['沙尘死域','矿脉深渊','猎杀','摇篮','残响孤单'].map((chapter,i)=>reader('stardust-'+(i+1),'第'+['一','二','三','四','五'][i]+'章　'+chapter)).join('')),
    'operations':()=>section('四个运营案例',details.map(([title,caption,body,credit],i)=>'<article class="pp-case">'+figure('ops-0'+(i+1),credit)+'<div><p class="pp-credit">CASE '+String(i+1).padStart(2,'0')+'</p><h3>'+title+'</h3><p>'+caption+'</p><p>'+body+'</p></div></article>').join('')),
    'articles':()=>section('文章目录',essays.map(([title,category,lead],i)=>'<article class="pp-essay"><div class="pp-essay-intro"><img loading="lazy" src="'+media+'article'+(i+1)+'.webp" alt=""><div><p class="pp-credit">'+category+'</p><h3>'+title+'</h3><p>'+lead+'</p></div></div>'+reader('essay-'+(i+1),'阅读全文')+'</article>').join('')),
    'ai-films':()=>section('海王星','<p class="pp-desc">这部个人 AI 短片以海王星文明为背景，从恒光带的辉煌，写到文明衰落后留下的深渊。</p><div class="pp-duo"><figure>'+player('neptune-1','neptune-1','海王星第一章')+'<figcaption>海王星 · 第一章</figcaption></figure><figure>'+player('neptune-2','neptune-2','海王星第二章 深渊诞生')+'<figcaption>海王星 · 第二章《深渊诞生》</figcaption></figure></div>')+section('沧海一梦·薪火长明',player('ronghong','ronghong','容闳主题学生动画')+'<p class="pp-desc">在这个动画教育项目中，我指导学生把容闳求学与兴学的史料写成剧本、画成分镜，再制作成原创 AI 动画。</p>')
  };
  function render(root,slug){
    const idx=catalogue.findIndex(p=>p.slug===slug), work=catalogue[idx];
    if(!work)throw new Error('Unknown portfolio item');
    const next=catalogue[(idx+1)%catalogue.length];
    const coverNote={minimind:'原型主题概念封面',abyss:'世界观氛围概念封面',stardust:'根据剧本第一章生成的场景意象',articles:'游戏写作主题概念封面'}[slug];
    root.innerHTML='<article class="pp-page" data-part="'+slug+'"><div class="pp-shell"><a class="pp-back" href="#home" data-gallery-return="'+slug+'">←　返回作品展场</a><header class="pp-hero"><div class="pp-heading"><p class="pp-kicker">'+String(idx+1).padStart(2,'0')+' / 08　·　'+work.category+'</p><h1>'+work.name+'</h1><p class="pp-lead">'+work.lead+'</p><div class="pp-tags">'+groups[slug].map(t=>'<span>'+t+'</span>').join('')+'</div></div><figure class="pp-cover"><img src="'+work.cover+'" alt="'+work.name+'封面">'+(coverNote?'<figcaption>'+coverNote+'</figcaption>':'')+'</figure></header>'+bodies[slug]()+'<a class="pp-next" href="'+next.href+'"><span>下一部分</span><strong>'+next.name+'</strong>　↗</a></div></article>';
    const controller=new AbortController();
    for(const node of root.querySelectorAll('.pp-reader')){
      node.addEventListener('toggle',async()=>{
        if(!node.open || node.dataset.loaded)return;
        const area=node.querySelector('.pp-text');
        try{
          const texts=await read();area.innerHTML=texts[node.dataset.reading];node.dataset.loaded='1';
        }catch{area.textContent='原文载入失败，请收起后重新打开。';}
      },{signal:controller.signal});
    }
    const videos=[...root.querySelectorAll('video')];
    const score=document.querySelector('#folio-score');
    let scoreVolume;
    function mixSound(){
      if(!score)return;
      const hasFilmSound=videos.some(v=>!v.paused && !v.ended && !v.muted && v.volume>0);
      if(hasFilmSound && scoreVolume===undefined){scoreVolume=score.volume;score.volume=0;}
      if(!hasFilmSound && scoreVolume!==undefined){score.volume=scoreVolume;scoreVolume=undefined;}
    }
    for(const video of videos){
      video.addEventListener('play',()=>{
        for(const other of videos)if(other!==video && !other.paused)other.pause();
        mixSound();
      },{signal:controller.signal});
      for(const event of ['pause','ended','volumechange'])video.addEventListener(event,mixSound,{signal:controller.signal});
    }
    return ()=>{
      controller.abort();
      for(const video of videos)video.pause();
      if(score && scoreVolume!==undefined)score.volume=scoreVolume;
    };
  }
  window.PortfolioParts={catalogue,render};
})();
