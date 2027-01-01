import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

function activity(){
  const query = `query {
    user(login:"TRevanth29"){
      contributionsCollection { contributionCalendar {
        totalContributions weeks { contributionDays { date contributionCount } }
      }}
    }
    search(type:ISSUE,query:"is:pr author:TRevanth29 is:merged"){issueCount}
  }`;
  const {data}=JSON.parse(execFileSync('gh',['api','graphql','-f','query='+query]));
  const cal=data.user.contributionsCollection.contributionCalendar;
  const days=new Map(cal.weeks.flatMap(w=>w.contributionDays.map(d=>[d.date,d.contributionCount])));
  // Allow today to remain unfinished in India.
  let t=Date.now()+330*60000, streak=0;
  const active=()=>days.get(new Date(t).toISOString().slice(0,10))>0;
  if(!active()) t-=86400000;
  while(active()){streak++;t-=86400000}
  return [streak,data.search.issueCount,cal.totalContributions];
}
const [streak,prs,total]=process.argv.includes('--preview')?[22,4,105]:activity();
let seed=29;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
let svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1800" height="480" viewBox="0 0 1800 480">
<title>Revanth — ${streak} day streak, ${prs} merged PRs, ${total} contributions in the last year</title>
<defs>
<radialGradient id="bg"><stop stop-color="#222830"/><stop offset="1" stop-color="#0d1117"/></radialGradient>
<filter id="blur" x="-60%" y="-100%" width="220%" height="300%"><feGaussianBlur stdDeviation="12"/></filter>
<g id="cube" stroke="#10151a" stroke-width=".55" stroke-linejoin="round"><path d="M0 0h10v10H0z"/><path d="M10 0l3 3v10l-3-3" fill="#50565b"/><path d="M0 10l3 3h10l-3-3" fill="#303438"/><path d="M1 9V1h8" stroke="#fff" opacity=".32" fill="none"/></g>
<radialGradient id="light"><stop stop-color="white"/><stop offset=".25" stop-color="#70ffcf" stop-opacity=".85"/><stop offset="1" stop-color="#00ff99" stop-opacity="0"/></radialGradient>
</defs>
<style>
@keyframes flash{0%,100%{opacity:1}12%,88%{opacity:0}}
.p{animation:flash 5s linear infinite}
@media(prefers-reduced-motion:reduce){.p{animation:none;opacity:0}}
</style>
<path fill="url(#bg)" d="M0 0h1800v480H0z"/>`;
const cube=(x,y,c)=>`<use xlink:href="#cube" x="${Math.round(x)}" y="${Math.round(y)}" fill="${c}"/>`;
const glyphs=[
 (x,y)=>x<5||(y<5&&x<16)||(y>=12&&y<17&&x<16)||(y<16&&x>=14&&Math.abs(y-8)+x<24)||(y>=15&&Math.abs(x-9-(y-15)*.57)<2.9),
 (x,y)=>x<5||y<5||y>=25||(y>=12&&y<17&&x<17),
 (x,y)=>Math.abs(Math.abs(x-9.5)-(8-y*.24))<2.65,
 (x,y)=>Math.abs(Math.abs(x-9.5)-(1+y*.24))<2.65||(y>=18&&y<23&&x>=5&&x<=14),
 (x,y)=>x<5||x>=15||Math.abs(x-2-y*.52)<2.8,
 (x,y)=>y<5||x>=7&&x<13,
 (x,y)=>x<5||x>=15||y>=12&&y<17
];
let letters='',shadow='',back='',front='';
for(let i=0;i<7;i++) for(let y=29;y>=0;y--) for(let x=19;x>=0;x--){
 if(!glyphs[i](x,y)) continue;
 const h=rand()<.19?rand()*5:0,X=140+i*220+x*10-h,Y=82+y*10-h;
 const g=Math.round(223-y*.9-rand()*29-(rand()<.09?63:0));
 letters+=cube(X,Y,`rgb(${g},${g+3},${g+5})`);
 shadow+=`M${Math.round(X)} ${Math.round(Y)}h11v11h-11z`;
}
for(let s=0;s<2;s++) for(let x=34;x<1760;x+=9){
 const a=(x-30)*Math.PI/248.57+s*Math.PI,y=228-68*Math.cos(a);
 const near=Math.sin(a)>0;
 const violet=Math.abs(x-900)<123;
 const green=Math.cos(a*1.5+x/180+s*2)>.54;
 const c=violet?'#a17aff':green?'#37e69e':near?'#d3d8d9':'#737b80';
 const pulse=`<g opacity="0" class="p" style="animation-delay:-${(5-(x-34)/1730*4.4).toFixed(2)}s"><circle cx="${x+5}" cy="${Math.round(y)+5}" r="26" fill="url(#light)" opacity=".45"/>${cube(x,y,violet?'#efe1ff':'#baffde')}</g>`;
 const block=cube(x,y,c)+pulse;
 if(near)front+=block;else back+=block;
}
svg+=`<path d="${shadow}" transform="translate(-10 22)" fill="#000" filter="url(#blur)"/>`+back+letters+front;
function label(x,y,value,color){
 const w=value.length*8.5+14;
 return `<g transform="translate(${x} ${y})"><path d="M-${w} 0h${2*w}" stroke="${color}" stroke-width="25" filter="url(#blur)" opacity=".8"/><text text-anchor="middle" y="10" font-family="Arial, sans-serif" font-size="30" font-weight="bold" fill="${color}" stroke="#0a1016" stroke-width="11" stroke-linejoin="round" >${value}</text><text text-anchor="middle" y="10" font-family="Arial, sans-serif" font-size="30" font-weight="bold" fill="${color}">${value}</text></g>`;
}
svg+=label(459,357,streak+'d streak','#73ffc1')+label(900,233,prs+' merged PRs','#d4bbff')+label(1450,231,total+' contributions','#acffe4');
writeFileSync('dna.svg',svg+'</svg>');
