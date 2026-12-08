(() => {
  'use strict';

  const works = [
    {
      slug:'lunaria', title:'Lunaria', name:'银叶', format:'拼贴图像', english:'BOTANICAL COLLAGE', year:'01',
      coverAlt:'逆光下的透明银叶果荚，种子在细密的白色纤维上投出暗影。',
      lead:'银叶的果荚薄得像纸，种子却能留下一枚几乎不透光的影子。把亮部收到边缘，薄膜上原本不起眼的细丝就浮了出来。',
      medium:'植物图像、程序纹理、分层合成', method:'将生成的植物微距图像抠成独立图层，再用径向纹理构成圆盘。枝条前后分别有一条轨道，两段线的遮挡让深度落到纸面上。',
      control:'揭开标本', controlEnd:'完整标本', controlStart:'结构底稿', instruction:'推动分隔线，比较枝条加入前后的画面重心。',
      details:[
        ['dial.webp','圆盘','车纹从圆心向外递进，切口给叶脉让出一道亮边。'],
        ['lunaria.webp','枝叶','透明荚果边缘的细丝保留在独立图层，轮廓压到圆盘前方。']
      ],
    },
    {
      slug:'phase', title:'Phase Shift', name:'相位', format:'光学构成', english:'OPTICAL FIELD', year:'02',
      coverAlt:'玻璃棱面和一排抛光金属薄片相接，右侧切边折出钴蓝色的光。',
      lead:'同一道亮边进入玻璃之后，被折成了一串明暗相间的窄片。沿着蓝色反光看过去，最靠前的那块切面会从背景里凸出来。',
      medium:'程序条纹、椭圆轨迹、色阶映射', method:'将连续波形映射成明暗条带。窄条的最亮处保留近白色，谷部收回蓝黑色；让环线保持相同间距，条纹的倾斜就有了可比较的尺度。',
      control:'移动相位', controlEnd:'向右偏移', controlStart:'向左偏移', instruction:'左右拖动相位，观察条带的周期怎样滑过固定的圆弧。',
      details:[
        ['phase.webp','波面','沿横轴加入周期扰动，让连续曲线保持同一组锋利的边。'],
        ['phase-cover.webp','叠印','将近白细环压在高饱和蓝上，保留两组线各自的方向。']
      ],
    },
    {
      slug:'strata', title:'Strata', name:'层理', format:'生成图形', english:'CONTOUR STUDY', year:'03',
      coverAlt:'高处俯瞰的银灰色雪山，雪线斜切岩壁，山谷沉入蓝黑色的阴影。',
      lead:'从高处看，山脊的走向比山峰的轮廓更清楚。一道雪线在峭壁尽头消失，另一道在谷底接上，山体的高低便有了尺度。',
      medium:'程序剖面线、地形遮挡、局部放大', method:'为每一排线计算山脊的高度和细小褶皱，再以前排的暗面遮住后排。最后叠上一条蓝色切线，把视线从谷底带到更远的峰脊。',
      control:'检查剖面', controlEnd:'右侧山脊', controlStart:'左侧山脊', instruction:'移动圆形放大镜，沿着山脊检查前后层次。',
      details:[
        ['strata.webp','地形','单排线有轻微的不规则起伏，叠加时显出相邻剖面的高度差。'],
        ['strata-cover.webp','切线','蓝线横穿整个灰阶地形，把局部纹理接回整张构图。']
      ],
    },
  ];

  const getWork = slug => works.find(work => work.slug === slug);
  const cover = work => work.cover || 'assets/folio-' + work.slug + '.webp';
  const catalogue = works.map(work => ({
    slug:work.slug, title:work.title, name:work.name, category:work.format,
    cover:cover(work), href:'#work/'+work.slug
  }));
  const count = String(works.length).padStart(2, '0');
  function link(work, contents, className=''){
    return '<a class="'+className+'" data-work="'+work.slug+'" href="#work/'+work.slug+'">'+contents+'</a>';
  }
  function label(text){return '<span class="rv-label">'+text+'</span>';}
  function topTitle(english, name, detail=''){
    return '<header class="rv-heading"><div>'+label(english)+'<h1>'+name+'</h1></div>'+detail+'</header>';
  }

  function renderIndex(root){
    const rows=works.map(work=>link(work,
      '<span class="rv-idx-num">'+work.year+'</span><span class="rv-idx-copy"><strong lang="en">'+work.title+'</strong><span>'+work.name+'　/　'+work.format+'</span></span>'+
      '<span class="rv-index-thumb"><img src="'+cover(work)+'" alt=""></span><span class="rv-idx-arrow" aria-hidden="true">↗</span>', 'rv-index-row')
    ).join('');
    root.innerHTML='<div class="rv-page rv-index">'+topTitle('WORK INDEX','作品目录', '<span class="rv-count">'+count+' <i>件作品</i></span>')+
      '<div class="rv-index-grid"><div class="rv-index-list">'+rows+'</div><figure class="rv-index-preview" aria-hidden="true"><img alt="" src="'+cover(works[0])+'"><figcaption><b>Lunaria</b><span>BOTANICAL COLLAGE</span></figcaption></figure></div></div>';
    const preview=root.querySelector('.rv-index-preview'), image=preview.querySelector('img');
    const title=preview.querySelector('b'), medium=preview.querySelector('figcaption span');
    const select=anchor=>{
      if(!anchor||anchor.classList.contains('rv-preview-active'))return;
      const w=getWork(anchor.dataset.work);
      root.querySelector('.rv-preview-active')?.classList.remove('rv-preview-active');anchor.classList.add('rv-preview-active');
      image.src=cover(w);title.textContent=w.title;medium.textContent=w.english;
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)image.animate([{clipPath:'inset(0 42% 0 0)'},{clipPath:'inset(0)'}],{duration:260,easing:'cubic-bezier(.18,.8,.25,1)'});
    };
    root.querySelectorAll('.rv-index-row').forEach(a=>{
      a.onpointerenter=()=>select(a);a.onfocus=()=>select(a);
    });
    select(root.querySelector('.rv-index-row'));return ()=>{};
  }

  const studio = {
    lunaria:'用透光的膜与种子比较明暗。',
    phase:'让折射的亮边遇见固定的线。',
    strata:'从最远的山脊开始描线。'
  };
  const processPlate = work => 'assets/process-' + work.slug + '.webp';
  const etch = (kind,more='') => '<canvas aria-hidden="true" data-engrave="'+kind+'" class="rv-etch '+more+'"></canvas>';
  const swatches = () => '<span class="rv-swatches" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';

  function detailMarkup(work){
    const next=works[(works.indexOf(work)+1)%works.length];
    const parts=work.details.map(([file,title,desc],i)=>'<figure class="rv-material"><div class="rv-matimg rv-mat-'+work.slug+'-'+i+'"><img data-print-lens loading="lazy" src="assets/'+file+'" alt="'+title+'局部"></div><figcaption><strong>'+title+'</strong><span>'+desc+'</span></figcaption></figure>').join('');
    return '<article class="rv-page rv-detail" data-material="'+work.slug+'"><header class="rv-project-head">'+
      '<div class="rv-project-type">'+etch(work.slug)+'<a class="rv-back" href="#home" data-gallery-return="'+work.slug+'">←　返回展场</a><div class="rv-project-titles">'+
      label(work.english)+'<h1 lang="en">'+(work.slug==='phase'?'Phase<br> Shift':work.title)+'</h1><div class="rv-cn"><b>'+work.name+'</b><small>'+work.format+'</small></div>'+
      '</div><div class="rv-imprint">'+swatches()+'<span>图版 '+work.year+' / '+count+'</span></div></div>'+
      '<div class="rv-hero-print"><figure class="rv-cover"><img data-hero data-print-lens src="'+cover(work)+'" alt="'+work.coverAlt+'" fetchpriority="high"></figure>'+
      '<div class="rv-image-slip" aria-hidden="true" style="background-image:url('+cover(work)+')"></div><span class="rv-plate-caption">Rén　/　'+work.title+'</span></div></header>'+
      '<section class="rv-overview"><div class="rv-overview-type">'+label('FIELD NOTE')+'<h2>作品笔记</h2><p class="rv-lead">'+work.lead+'</p>'+
      '<dl><div><dt>封面</dt><dd>AI 生成影像</dd></div><div><dt>交互习作</dt><dd>'+work.medium+'</dd></div></dl></div>'+
      '<figure class="rv-study-photo"><img data-print-lens loading="lazy" src="'+processPlate(work)+'" alt="'+work.name+'的工作台意象"><figcaption>'+studio[work.slug]+'<small>工作台意象 · AI 生成</small></figcaption></figure></section>'+
      '<section class="rv-lab" aria-labelledby="rv-lab-title"><header><div>'+label('INTERACTIVE STUDY')+'<h2 id="rv-lab-title">'+work.control+'</h2></div><p>'+work.instruction+'</p></header>'+
      '<div class="rv-viewer"><canvas aria-label="'+work.control+'的可调节画面" role="img"></canvas></div>'+
      '<div class="rv-controls"><label for="rv-adjust">'+work.control+'</label><span>'+work.controlStart+'</span><input id="rv-adjust" type="range" min="0" max="100" value="50"><span>'+work.controlEnd+'</span><button type="button" class="rv-reset">复位 ↶</button></div></section>'+
      '<section class="rv-process"><div class="rv-process-top"><div>'+label('MATERIAL STUDIES')+'<h2>制作过程</h2></div><p>'+work.method+'</p></div><div class="rv-materials">'+parts+'</div></section>'+
      link(next,'<img loading="lazy" src="'+cover(next)+'" alt=""><span>'+label('NEXT WORK')+'<strong>下一件作品 · '+next.name+'</strong></span><b>'+next.title+'</b><span aria-hidden="true">↗</span>','rv-next')+'</article>';
  }
  function interactiveStudy(root,work){
    const canvas=root.querySelector('.rv-viewer canvas'), input=root.querySelector('#rv-adjust');
    const art=window.RefArt, ctx=canvas.getContext('2d');
    const base=document.createElement('canvas'), raw=document.createElement('canvas');
    let width=0,height=0,dpr=1,rendered=false,disposed=false,requested=0;
    const write=(c)=>{c.setTransform(dpr,0,0,dpr,0,0);};
    function rebuild(){
      const box=canvas.getBoundingClientRect();
      width=Math.round(box.width);height=Math.round(box.height);
      if(!width||!height)return;
      dpr=Math.min(1.5,window.devicePixelRatio||1,1400/width);
      for(const surface of [canvas,base,raw]){surface.width=Math.round(width*dpr);surface.height=Math.round(height*dpr);}
      const b=base.getContext('2d'),r=raw.getContext('2d');write(b);write(r);
      if(work.slug==='lunaria'){
        const g=art.frame(width,height,.28);g.cx=width*.53;g.cy=height*.5;g.d=Math.min(width*.87,height*1.05);
        art.field(r,g);art.flatDisc(r,g);art.front(r,g);
      }
      art.artPlate(b,work.slug,width,height,0);rendered=true;paint();
    }
    function paint(){
      if(disposed||!rendered)return;
      const p=Number(input.value)/100;write(ctx);ctx.clearRect(0,0,width,height);
      const pos=width*p;
      if(work.slug==='lunaria'){
        ctx.drawImage(raw,0,0,width,height);ctx.save();ctx.beginPath();ctx.rect(0,0,pos,height);ctx.clip();
        ctx.drawImage(base,0,0,width,height);ctx.restore();ctx.fillStyle='#b9c6ff';ctx.fillRect(pos-1,0,2,height);
      } else if(work.slug==='phase'){
        ctx.fillStyle=art.ink;ctx.fillRect(0,0,width,height);
        ctx.save();ctx.translate(width*(.5+(p-.5)*.24),height*.5);
        ctx.rotate(-.18+(p-.5)*.12);art.imageBox(ctx,'phase',-width*.83,-height*.86,width*1.66,height*1.72,'cover');ctx.restore();
        for(let i=0;i<5;i++)art.ellipse(ctx,width*.56,height*.49,height*(.17+i*.032),height*(.14+i*.031),-.6,'#c6d2ff',.9);
      } else {
        ctx.drawImage(base,0,0,width,height);
        const x=(.14+p*.72)*width,y=height*.69,rad=Math.min(width*.14,height*.23), zoom=2.15;
        ctx.save();ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.clip();
        ctx.drawImage(base,x*(1-zoom),y*(1-zoom),width*zoom,height*zoom);ctx.restore();
        ctx.strokeStyle='#9dacff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.stroke();
      }
    }
    function requestPaint(){if(!requested)requested=requestAnimationFrame(()=>{requested=0;paint();});}
    const update=event=>{
      const box=canvas.getBoundingClientRect(),relative=Math.max(0,Math.min(1,(event.clientX-box.left)/box.width));
      input.value=Math.round(relative*100);requestPaint();
    };
    canvas.onpointerdown=event=>{canvas.setPointerCapture(event.pointerId);update(event);};
    canvas.onpointermove=event=>{if(canvas.hasPointerCapture(event.pointerId))update(event);};
    input.oninput=requestPaint;
    root.querySelector('.rv-reset').onclick=()=>{input.value=50;requestPaint();};
    const observer=new ResizeObserver(()=>{if(rendered)rebuild();});
    observer.observe(canvas);
    art.ready.then(()=>{if(!disposed)rebuild();});
    return ()=>{disposed=true;cancelAnimationFrame(requested);observer.disconnect();};
  }

  const notes=[
    ['银叶','Lunaria','在薄膜上留一块黑','银叶受光之后几乎透明，果荚中心的种子成了最重的形。裁去边缘的一部分枝条，目光会顺着细丝回到这个暗点。','lunaria'],
    ['相位','Phase Shift','让亮边错开半步','金属片间距整齐，玻璃里的倒影却一节比一节窄。在条纹习作里保留几道静止的弧线，拖动波面就能看清两者错开的瞬间。','phase'],
    ['层理','Strata','顺着雪线读山谷','雪线沿山脊延伸，进到背阴面就断开。线刻习作从最远处起笔，一排叠一排，前一层的暗面恰好遮住后一层的线脚。','strata']
  ];
  function renderNotes(root){
    const notedWorks=notes.map(note=>getWork(note[4]));
    const tabs=notedWorks.map((w,i)=>'<button type="button" data-note="'+i+'"><span>'+w.name+'</span><i>'+w.title+'</i><b aria-hidden="true">↘</b></button>').join('');
    const proofs=notedWorks.map((w,i)=>'<button type="button" data-note="'+i+'" class="rv-looseprint note-photo-'+i+'" aria-label="阅读'+w.name+'手记"><img src="'+processPlate(w)+'" alt=""><span>'+w.title+'<i>'+w.name+'</i></span></button>').join('');
    const entries=notes.map(([name,english,title,body,slug],i)=>{
      const w=getWork(slug);
      return '<section class="rv-note" tabindex="-1" id="rv-note-'+i+'" data-material="'+slug+'">'+
        '<div class="rv-journal-type">'+label(english)+'<h2>'+title+'</h2><p>'+body+'</p>'+
        link(w,'查看作品 · '+name+'　↗','rv-journal-link')+'</div>'+
        '<div class="rv-journal-art"><a href="#work/'+slug+'" data-work="'+slug+'" class="rv-note-image"><img data-print-lens loading="lazy" src="'+cover(w)+'" alt="'+w.coverAlt+'"></a>'+
        '<figure class="rv-scrap"><img loading="lazy" data-print-lens src="'+processPlate(w)+'" alt="'+name+'工作台意象"><figcaption>工作台意象 · AI 生成</figcaption></figure></div></section>';
    }).join('');
    root.innerHTML='<article class="rv-page rv-notes"><header class="rv-journal-cover">'+etch('notes')+
      '<div class="rv-journal-title">'+label('RÉN / 视觉习作')+'<h1>创作手记<span lang="en">Field<br> <em>Notes.</em></span></h1></div>'+
      '<div class="rv-proof-stack">'+proofs+'</div><nav class="rv-note-nav" aria-label="手记章节">'+tabs+'</nav></header>'+
      '<div class="rv-notes-grid">'+entries+'</div></article>';
    root.querySelectorAll('[data-note]').forEach(button=>button.onclick=()=>{
      const section=root.querySelector('#rv-note-'+button.dataset.note);
      section.focus({preventScroll:true});
      section.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
    });
  }

  const spaceUrl = 'https://space.bilibili.com/432601448';
  function renderAbout(root) {
    root.innerHTML = `<article class="personal profile">
      <div class="profile-layout">
        <figure class="portrait-mount"><div class="portrait-frame">
          <img width="1024" height="1279" src="assets/liu-minghao.webp" alt="刘明昊的夜景肖像">
        </div></figure>
        <section class="profile-copy">
          <p class="personal-label" lang="en">About me</p>
          <h1 lang="en">Liu<br>Minghao<span>.</span></h1>
          <h2>刘明昊</h2>
          <p class="bio">我在北师香港浸会大学学习动画与互动媒体，喜欢做游戏，也喜欢写故事。在箱庭解谜游戏《minimind》中，我负责玩法策划、场景美术和 Unity 交互，把「探索、找线索、解谜」做成了可玩的 Demo。我也在 B 站分享游戏内容，累计播放超过 20 万。</p>
          <div class="personal-actions"><a href="${spaceUrl}" target="_blank" rel="noopener">看我的 B 站作品 ↗</a><a href="#contact">联系我 ↗</a></div>
        </section>
      </div></article>`;
    const mount = root.querySelector('.portrait-mount');
    const motion = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
    mount.onpointermove = e => {
      if (!motion.matches) return;
      const r = mount.getBoundingClientRect();
      mount.style.setProperty('--tilt-x', (0.5-(e.clientY-r.top)/r.height)*5+'deg');
      mount.style.setProperty('--tilt-y', ((e.clientX-r.left)/r.width-0.5)*7+'deg');
    };
    mount.onpointerleave = () => {mount.style.removeProperty('--tilt-x'); mount.style.removeProperty('--tilt-y');};
  }

  function renderContact(root) {
    const info = [
      ['微信','Jerry929394'], ['邮箱','1376365204@qq.com','mailto:1376365204@qq.com'],
      ['电话','13318988756','tel:13318988756'], ['QQ','1376365204']
    ];
    const cards = [
      {key:'wechat',title:'微信',name:'Jerry929394',action:'放大二维码'},
      {key:'bilibili',title:'B 站',name:'Neptune19',action:'打开个人空间 ↗'}
    ];
    root.innerHTML = `<article class="personal contact"><div class="contact-layout">
      <section><p class="personal-label" lang="en">Contact</p><h1>联系我<span>.</span></h1>
        <dl class="contact-list">${info.map(([key,value,href])=>`<div><dt>${key}</dt><dd>${href?`<a href="${href}">${value}</a>`:value}</dd>${key==='电话'?'':`<button type="button" data-copy="${value}" aria-label="复制${key}">复制</button>`}</div>`).join('')}</dl>
        <p class="contact-status" role="status"></p></section>
      <div class="qr-pair">${cards.map((c,i)=>`<section class="qr-card">
        <div class="qr-heading"><h2>${c.title}</h2><span lang="en">${i?'BILIBILI':'WECHAT'}</span></div>
        <button type="button" class="qr-picture" data-qr="${i}" aria-label="放大${c.title}二维码"><img src="assets/${c.key}-qr.png" alt="${c.name} 的${c.title}二维码"></button>
        <p>${c.name}</p>${i?`<a href="${spaceUrl}" target="_blank" rel="noopener">${c.action}</a>`:`<button type="button" data-qr="0">${c.action}</button>`}
      </section>`).join('')}</div></div>
      <dialog class="qr-dialog" aria-labelledby="qr-title"><div><h2 id="qr-title"></h2><form method="dialog"><button aria-label="关闭二维码">关闭 ×</button></form></div><img alt=""><p>手机可长按保存二维码</p></dialog></article>`;
    const dialog = root.querySelector('dialog');
    root.querySelectorAll('[data-qr]').forEach(button => button.onclick = () => {
      const card = cards[Number(button.dataset.qr)];
      dialog.querySelector('h2').textContent = card.title+' · '+card.name;
      const img = dialog.querySelector('img');
      img.src = 'assets/'+card.key+'-qr.png'; img.alt = card.name+' 的'+card.title+'二维码';
      dialog.showModal();
    });
    dialog.onclick = event => { if(event.target===dialog){const r=dialog.getBoundingClientRect(); if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();} };
    root.querySelectorAll('[data-copy]').forEach(button => button.onclick = async () => {
      const value=button.dataset.copy, status=root.querySelector('.contact-status');
      try {
        if(!navigator.clipboard) throw Error();
        await navigator.clipboard.writeText(value);
        status.textContent='已'+button.getAttribute('aria-label');
      } catch {
        const t=document.createElement('textarea'); t.value=value;
        t.style.cssText='position:fixed;top:0;left:0;opacity:0';root.append(t);t.select();
        let copied=false;try{copied=document.execCommand('copy');}finally{t.remove();button.focus({preventScroll:true});}
        status.textContent=copied?'已'+button.getAttribute('aria-label'):'请长按或选中号码、地址复制';
      }
    });
  }
  /* Each engraving is inked once at the screen's scale. Moving the sheet and
     its transparent overlay independently preserves the very thin pen lines. */
  function mountsForSheet(canvas){
    const kind=canvas.dataset.engrave, owner=canvas.parentElement;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const layers=[document.createElement('canvas'),document.createElement('canvas')];
    const ink=getComputedStyle(canvas).getPropertyValue('--etch-ink').trim();
    let width=0,height=0,pixel=1,visible=false,raf=0,dead=false;
    let x=0,y=0,targetX=0,targetY=0;

    function compose(){
      if(dead||!width||!height)return;
      const ctx=canvas.getContext('2d');
      ctx.setTransform(pixel,0,0,pixel,0,0);ctx.clearRect(0,0,width,height);
      layers.forEach((layer,i)=>{
        const strength=i===0?.32:1;
        ctx.drawImage(layer,x*strength,y*strength,width,height);
      });
    }
    function frame(){
      raf=0;
      if(dead||!visible)return;
      x+=(targetX-x)*.16;y+=(targetY-y)*.16;compose();
      if(Math.abs(x-targetX)+Math.abs(y-targetY)>.06)raf=requestAnimationFrame(frame);
    }
    function schedule(){if(!raf&&visible&&!dead)raf=requestAnimationFrame(frame);}
    function pointer(e){
      if(reduced.matches||e.pointerType==='touch')return;
      const r=owner.getBoundingClientRect();
      targetX=((e.clientX-r.left)/r.width-.5)*36;
      targetY=((e.clientY-r.top)/r.height-.5)*25;schedule();
    }
    function centre(){targetX=targetY=0;schedule();}

    function rebuild(){
      if(dead)return;
      const bounds=canvas.getBoundingClientRect();
      width=Math.round(bounds.width);height=Math.round(bounds.height);if(!width||!height)return;
      pixel=Math.min(2,window.devicePixelRatio||1,1700/Math.max(width,height));
      [canvas,...layers].forEach(c=>{c.width=Math.ceil(width*pixel);c.height=Math.ceil(height*pixel);});
      const scale=Math.min(width/980,height/875);
      const logicalW=width/scale,logicalH=height/scale,centreX=logicalW*.51,centreY=logicalH*.52;
      const pens=layers.map(layer=>{
        const ctx=layer.getContext('2d');
        ctx.setTransform(scale*pixel,0,0,scale*pixel,centreX*scale*pixel,centreY*scale*pixel);
        ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=ink;return ctx;
      });
      let count=0;
      const tau=2*Math.PI;
      function line(plate,segments,curve,opacity=.62,weight=1.45){
        const ctx=pens[plate];ctx.beginPath();ctx.globalAlpha=opacity;ctx.lineWidth=weight;
        let onPage=false;
        for(let n=0;n<=segments;n++){
          const [px,py]=curve(n/segments);
          if(px>=-centreX&&px<=logicalW-centreX&&py>=-centreY&&py<=logicalH-centreY)onPage=true;
          if(n)ctx.lineTo(px,py);else ctx.moveTo(px,py);
        }
        if(onPage){ctx.stroke();count++;}
      }
      if(kind==='lunaria'||kind==='notes'){
        const pods=kind==='notes'?[[-126,25,174,232,-.29],[165,-115,118,166,.77]]:[[-126,34,159,231,-.55],[136,-122,122,167,.49],[202,136,90,117,.92]];
        pods.forEach(([ox,oy,a,b,angle],j)=>{
          function place(px,py){return [ox+px*Math.cos(angle)-py*Math.sin(angle),oy+px*Math.sin(angle)+py*Math.cos(angle)];}
          // A thin oval husk, a detached inner seed and fibres on both faces.
          for(let k=0;k<6;k++)line(1,112,t=>{const u=t*tau,r=1-k*.006;return place(r*a*Math.cos(u)*(1+.095*Math.sin(u)),r*b*Math.sin(u));},k===0?.86:.44,k===0?2.6:.8);
          for(let k=0;k<76;k++){
            const t=k/75, base=(t-.5)*b*1.73;
            for(const side of [-1,1])line(j%2,23,s=>{
              const dx=side*a*.96*Math.sin(Math.acos(Math.max(-1,Math.min(1,base/b))))*s;
              const dy=base-(.12+.23*t)*b*Math.sin(s*Math.PI*.8)+b*.022*Math.sin(s*8+t*5);
              const q=Math.sqrt(Math.max(0,1-(dx/a)**2));
              return place(dx,Math.max(-b*q,Math.min(b*q,dy)));
            },.29+.17*(k%5===0),k%7===0?1.95:1.17);
          }
          for(let k=1;k<=24;k++)line(1,58,t=>{const u=t*tau,r=Math.sqrt(k/24);return place(a*.12+r*a*.125*Math.cos(u)+.055*b*Math.sin(u),.13*b+r*b*.16*Math.sin(u));},.66,1.5);
          line(1,80,s=>place(.045*b*Math.sin(s*Math.PI*2),b*(s*2-1)),.85,2);
          line(0,55,s=>place(-32*s*s,b+140*s),.7,2.4);
        });
      }else if(kind==='phase'){
        for(let side=0;side<2;side++){
          for(let k=0;k<138;k++){
            const u=k/137;
            line(side,83,t=>{
              const xx=(t-.5)*880+(u-.5)*82;
              const yy=-185+u*370+103*Math.sin(t*5.7+u*2.5+side*.61)+35*Math.sin(t*9.5-u*5.9);
              return [xx+(side===1?25:0),yy+(side===1?-30:0)-xx*.22];
            },side===0?.62:.41,k%14===0?2.8:1.32);
          }
        }
        for(let k=0;k<47;k++)line(1,96,t=>{const u=t*tau;return [97+(115+k*1.9)*Math.cos(u),-72+(67+k*1.68)*Math.sin(u)-19*Math.cos(u)];},k%8===0?.84:.4,1.3);
      }else if(kind==='strata'){
        // Nested contour bands are connected by sloping fault lines between the peaks.
        const peaks=[[-93,-36,245,169,-.37],[175,-139,102,88,-.7],[-223,173,95,57,-.16]];
        peaks.forEach(([ox,oy,a,b,angle],j)=>{
          const ca=Math.cos(angle),sa=Math.sin(angle);
          for(let n=1;n<89;n++){
            const q=n/88;
            line(j%2,120,t=>{
              const u=t*tau,noise=.12*Math.sin(u*3+q*2+j)+.069*Math.cos(u*7-q*2)+.036*Math.sin(u*12+q*4);
              const ax=Math.cos(u)*(1+noise)*a*q,by=Math.sin(u)*(1+noise)*b*q;
              return [ox+ax*ca-by*sa+q*31,oy+ax*sa+by*ca-q*13];
            },n%8===0?.84:.47,n%8===0?2.65:1.22);
          }
        });
        for(let n=0;n<94;n++){
          const p=n/93;
          line(1,21,t=>[30+p*318+42*Math.sin(t*1.6+p*2.5)+t*28,90+p*82-t*44-32*Math.cos(p*4.5)],n%4===0?.6:.32,1.3);
        }
      }else{
        // Folded guilloche, drawn in three overprinting families around a shared seam.
        for(let j=0;j<3;j++){
          for(let n=0;n<107;n++){
            const q=n/106;
            line(j%2,126,t=>{
              const u=t*tau,p=q*1.12+j*.26;
              const aa=183+117*q+22*j;
              let px=aa*Math.cos(u)+75*Math.cos(2*u+p)+20*Math.sin(3*u-q*2);
              let py=(150+62*q)*Math.sin(u*.999)+74*Math.sin(2*u+p)-39*Math.cos(3*u+p*1.4);
              return [px*.87-py*.44+31,px*.44+py*.87-41];
            },j===0?.70:j===1?.39:.24,n%13===0?2.1:1.25);
          }
        }
      }
      canvas.dataset.inkStrokes=count;
      compose();
    }
    const resize=new ResizeObserver(rebuild);resize.observe(canvas);
    const viewport=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)schedule();});viewport.observe(canvas);
    owner.addEventListener('pointermove',pointer,{passive:true});owner.addEventListener('pointerleave',centre);
    reduced.addEventListener('change',centre);rebuild();
    return ()=>{
      dead=true;cancelAnimationFrame(raf);resize.disconnect();viewport.disconnect();
      owner.removeEventListener('pointermove',pointer);owner.removeEventListener('pointerleave',centre);reduced.removeEventListener('change',centre);
    };
  }
  function mountEngravings(root){
    const stops=Array.from(root.querySelectorAll('[data-engrave]'),mountsForSheet);
    return ()=>stops.forEach(stop=>stop());
  }

  window.RefPages={catalogue,render(root,route){
    route=String(route||'').replace(/^#/,'');
    if(route==='about') return renderAbout(root);
    if(route==='contact') return renderContact(root);
    if(route==='notes'){renderNotes(root);return mountEngravings(root);}
    const work=route.startsWith('work/')&&getWork(route.slice(5));
    if(work && !work.details){
      const entry=document.createElement('article');
      entry.className='rv-page rv-index-entry';
      const back=document.createElement('a');
      back.className='rv-back';back.href='#home';back.dataset.galleryReturn=work.slug;
      back.textContent='←　返回作品目录';
      const title=document.createElement('h1');title.textContent=work.name || work.title;
      const category=document.createElement('p');category.className='rv-label';category.textContent=work.format;
      const visual=new Image();visual.src=cover(work);visual.alt=work.coverAlt || work.name || work.title;
      const summary=document.createElement('p');summary.className='rv-lead';summary.textContent=work.lead || '';
      entry.append(back,category,title,visual,summary);root.replaceChildren(entry);
      return;
    }
    if(work){root.innerHTML=detailMarkup(work);const stopStudy=interactiveStudy(root,work),stopInk=mountEngravings(root);return ()=>{stopStudy();stopInk();};}
    return renderIndex(root);
  }};
})();

