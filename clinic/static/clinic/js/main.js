const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],R=document.documentElement;
const tb=$('.theme-btn'),dm=matchMedia('(prefers-color-scheme: dark)');
let t=null;try{t=localStorage.getItem('bc-theme')}catch(e){}
if(t)R.dataset.theme=t;
const cur=()=>R.dataset.theme||(dm.matches?'dark':'light');
const paint=()=>{if(tb)tb.textContent=cur()==='dark'?'☀️':'🌙'};
paint();
if(tb)tb.onclick=()=>{const n=cur()==='dark'?'light':'dark';R.dataset.theme=n;try{localStorage.setItem('bc-theme',n)}catch(e){}paint()};

const mb=$('.menu-toggle'),nav=$('.nav');
const setMenu=o=>{if(!nav||!mb)return;nav.classList.toggle('open',o);mb.setAttribute('aria-expanded',o);mb.setAttribute('aria-label',o?'Close menu':'Open menu');mb.textContent=o?'✕':'☰'};
if(mb)mb.onclick=()=>setMenu(!nav.classList.contains('open'));
$$('.nav a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});

document.addEventListener('click',e=>{const a=e.target.closest('[data-service]');if(a){const s=$('select[name=service]');if(s)s.value=a.dataset.service}});
$$('.chips button').forEach(b=>b.onclick=()=>{
  $$('.chips button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  const s=b.dataset.s,out=$('.finder-out');
  if(!out)return;
  out.replaceChildren('A good place to start: ',Object.assign(document.createElement('b'),{textContent:s}),'. ',Object.assign(document.createElement('a'),{href:'#appointment',textContent:'Ask about this ↗'}));
  out.lastChild.dataset.service=s;
  out.append(document.createElement('br'),Object.assign(document.createElement('small'),{textContent:'Only an assessment can confirm what’s right for your child.'}));
});
const yr=$('#year');if(yr)yr.textContent=new Date().getFullYear();
const di=$('#dateInput')||$('input[name="date"]'),now=new Date();
if(di)di.min=new Date(now-now.getTimezoneOffset()*6e4).toISOString().split('T')[0];
const pg=$('.prog');if(pg)addEventListener('scroll',()=>{pg.style.width=R.scrollTop/(R.scrollHeight-R.clientHeight)*100+'%'},{passive:true});