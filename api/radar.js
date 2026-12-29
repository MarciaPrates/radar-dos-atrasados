// Vercel Function: /api/radar?days=15
// O parser procura o padrão textual de 1º prêmio nas páginas públicas.
// Se o site mudar o HTML, o parser poderá precisar de ajuste.
const BASE="https://www.radardobicho.com.br";
const LOTS=[["rio-de-janeiro","Rio de Janeiro"],["goias","Look Goiás"],["nacional","Nacional"],["sao-paulo","São Paulo"],["bahia","Bahia"],["federal","Federal"]];
function plain(s){return String(s||"").replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/&nbsp;|&#160;/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ").trim()}
function parse(html,date){const t=plain(html),out=[],re=/(?:1º|1°|1o)\s*(?:pr[eê]mio)?\s*[:\-]?\s*(\d{4})\s+([A-Za-zÀ-ÿ]+)\s+(?:grupo\s*)?(\d{1,2})/gi;let m;while((m=re.exec(t))){let g=+m[3];if(g>=1&&g<=25)out.push({date,time:"",milhar:m[1],group:g})}return out}
const pad=n=>String(n).padStart(2,"0");
function fmt(d){return `${pad(d.getDate())}-${pad(d.getMonth()+1)}-${d.getFullYear()}`}
function iso(d){return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}
async function fetchText(url){let r=await fetch(url,{headers:{"User-Agent":"Mozilla/5.0","Accept":"text/html"}});if(!r.ok)throw Error("HTTP "+r.status);return r.text()}
function stats(results){let a=[...results].sort((x,y)=>(x.date+x.time).localeCompare(y.date+y.time)),n=a.length,counts=Array(26).fill(0),last=Array(26).fill(-1),lc=Array(6).fill(0),ll=Array(6).fill(-1);
a.forEach((x,i)=>{counts[x.group]++;last[x.group]=i;let l=Math.ceil(x.group/5);lc[l]++;ll[l]=i});
let lines=[1,2,3,4,5].map(l=>({name:"Linha "+l,count:lc[l],last:ll[l]>=0?a[ll[l]].date:"",time:ll[l]>=0?a[ll[l]].time:"",since:ll[l]>=0?n-1-ll[l]:n})).sort((x,y)=>x.count-y.count);
let late=Array.from({length:25},(_,i)=>i+1).map(g=>({group:g,since:last[g]>=0?n-1-last[g]:n,days:last[g]>=0?Math.max(0,Math.floor((Date.now()-new Date(a[last[g]].date+"T12:00:00").getTime())/86400000)):15})).sort((x,y)=>y.since-x.since||y.days-x.days);
let head=a[n-1]||null,pulls=[];if(head){let c=Array(26).fill(0);for(let i=0;i<a.length-1;i++)if(a[i].group===head.group)c[a[i+1].group]++;for(let g=1;g<=25;g++)if(c[g])pulls.push({group:g,count:c[g]});pulls.sort((x,y)=>y.count-x.count);pulls=pulls.slice(0,5)}
let math="Sem milhar disponível.";if(head){let v=+head.milhar,sum=head.milhar.split("").reduce((s,d)=>s+(+d),0),dez=+head.milhar.slice(-2);math=`Milhar ${head.milhar} • soma dos algarismos ${sum} • dezena ${pad(dez)} • ×2 ${pad4(v*2)} • +25 ${pad4(v+25)} • −25 ${pad4(v-25)}.`}
return {lines,lateGroups:late,lastHead:head,pulls,math}}
function pad4(n){return String(((n%10000)+10000)%10000).padStart(4,"0")}
module.exports=async(req,res)=>{res.setHeader("Access-Control-Allow-Origin","*");res.setHeader("Cache-Control","no-store");let days=Math.min(15,Math.max(1,Number(req.query.days)||15)),now=new Date(),lotteries={};
await Promise.all(LOTS.map(async([slug,name])=>{let rows=[];for(let i=0;i<days;i++){let d=new Date(now);d.setDate(now.getDate()-i);let url=i===0?`${BASE}/resultados/${slug}`:`${BASE}/resultados/${slug}/${fmt(d)}`;try{rows.push(...parse(await fetchText(url),iso(d)))}catch(e){}}
let map=new Map();rows.forEach(x=>map.set(x.date+"|"+x.milhar,x));let results=[...map.values()].sort((x,y)=>(y.date+y.time).localeCompare(x.date+x.time));lotteries[slug]={name,results,stats:stats(results)}}));
res.status(200).json({updatedAt:new Date().toISOString(),days,source:BASE,lotteries})};
