import {readFileSync,writeFileSync} from 'node:fs';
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

// The original 3:1 artwork stays fixed. Positions here use a 2048-unit grid.
const [streak,prs,total] = process.argv.includes('--preview')
  ? process.argv.slice(3).map(Number) : activity();
if (![streak,prs,total].every(n=>Number.isSafeInteger(n) && n>=0)) throw Error('Missing stats');
const art=readFileSync(new URL('./art.webp.b64',import.meta.url),'ascii').replace(/\s/g,'');
if (!art.startsWith('UklG') || art.length<10000) throw Error('Missing source art');

// Match each pulse to a lit voxel cluster in the original render.
const lights=[
  [280,282],[424,356],[825,413],[956,300],[1008,277],
  [1091,309],[1072,405],[1199,294],[1396,350],[1539,410],[1711,285],[1885,355]
];
const dots=lights.map(([x,y])=>
  `<circle cx="${x}" cy="${y}" r="42" opacity=".06" fill="url(#${x>1040&&x<1240?'violet':'jade'})" class="beat" style="animation-delay:-${(6-x/365).toFixed(2)}s"/>`
).join('\n');

const grid=[.45,.85,.55,.8,.5,1,.55,1,.8].map((opacity,i)=>
  `<rect x="${i%3*7}" y="${Math.floor(i/3)*7}" width="6" height="6" opacity="${opacity}"/>`
).join('');
const digits=n=>String(n).length;
const sw=Math.max(61,29+16*digits(streak));
const pw=Math.max(94,62+16*digits(prs));
const cw=40+16*digits(total);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="3384" height="756" viewBox="21.333333 119 2005.333334 448" overflow="hidden">
<title>Revanth — ${streak} day streak, ${prs} merged PRs, ${total} contributions in the last year</title>
<defs>
  <radialGradient id="jade"><stop stop-color="#89ffdf"/><stop offset=".4" stop-color="#02eb95" stop-opacity=".50"/><stop offset="1" stop-color="#00d892" stop-opacity="0"/></radialGradient>
  <radialGradient id="violet"><stop stop-color="#ebd8ff"/><stop offset=".4" stop-color="#a27aff" stop-opacity=".65"/><stop offset="1" stop-color="#7844ed" stop-opacity="0"/></radialGradient>
  <linearGradient id="green" x2="0" y2="1"><stop stop-color="#096a4a"/><stop offset=".55" stop-color="#097552"/><stop offset="1" stop-color="#06583e"/></linearGradient>
  <linearGradient id="purple" x2="0" y2="1"><stop stop-color="#392478"/><stop offset=".55" stop-color="#5934a4"/><stop offset="1" stop-color="#34206f"/></linearGradient>

</defs>
<style>
  .beat{opacity:.07;animation:pulse 6s ease-in-out infinite}
  @keyframes pulse{0%,100%{opacity:.72}8%,92%{opacity:.04}}
  @media (prefers-reduced-motion:reduce){.motion{display:none}}
</style>
<image width="2048" height="682.666667" xlink:href="data:image/webp;base64,${art}"/>
<g class="motion" style="mix-blend-mode:screen">
  ${dots}
</g>
<g font-family="Arial,Helvetica,sans-serif" font-weight="600" font-size="28" text-anchor="middle">
  <g transform="translate(${642-sw/2} 463)">
    <rect x="${-sw/2}" y="-16.5" width="${sw}" height="33" fill="url(#green)"/>
    <text y="10.5" fill="#9dffdb">${streak}d</text>
  </g>
  <g transform="translate(1151.5 343)">
    <rect x="${-pw/2}" y="-17" width="${pw}" height="34" fill="url(#purple)"/>
    <text y="9.5" fill="#e4d6ff" font-size="27">${prs} PRs</text>
  </g>
  <g transform="translate(1736 338.5)" fill="#abffdf">
    <title>${total} contributions in the past 12 months</title>
    <rect x="${-cw/2}" y="-16.5" width="${cw}" height="33" fill="url(#green)"/>
    <g transform="translate(${-cw/2+7} -10)">${grid}</g>
    <text x="13" y="10">${total}</text>
  </g>
</g>
</svg>`;
writeFileSync('dna.svg',svg);
