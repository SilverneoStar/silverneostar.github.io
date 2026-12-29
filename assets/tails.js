// Matcha's two tails: drawn lines that start behind her body and bend toward the tip, as on the team builders.
{
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const N=26,TAU=Math.PI*2;
const spine=pts=>{
 const fine=[];
 for(let k=0;k<=80;k++){
  const u=k/80*(pts.length-1),i=Math.min(pts.length-2,Math.floor(u)),f=u-i,[a,b,c,d]=[pts[Math.max(0,i-1)],pts[i],pts[i+1],pts[Math.min(pts.length-1,i+2)]];
  fine.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*f+(2*a[j]-5*b[j]+4*c[j]-d[j])*f*f+(3*b[j]-a[j]-3*c[j]+d[j])*f*f*f)));
 }
 const dist=[0];for(let i=1;i<fine.length;i++)dist.push(dist[i-1]+Math.hypot(fine[i][0]-fine[i-1][0],fine[i][1]-fine[i-1][1]));
 const total=dist[80],even=[];
 for(let k=0,i=0;k<=N;k++){const at=total*k/N;while(i<79&&dist[i+1]<at)i++;const f=(at-dist[i])/(dist[i+1]-dist[i]);even.push([0,1].map(j=>fine[i][j]+(fine[i+1][j]-fine[i][j])*f))}
 return{root:even[0],step:total/N,turns:even.slice(1).map((p,i)=>Math.atan2(p[1]-even[i][1],p[0]-even[i][0]))};
};
const tails=[
 {line:spine([[250,196],[279,174],[302,150],[312,122],[311,101]]),swing:.36,lag:0},
 {line:spine([[248,214],[284,211.5],[315,208],[336,196],[345,179],[345,161]]),swing:.42,lag:1.1}];
const path=p=>'M'+p.map(q=>q[0].toFixed(2)+' '+q[1].toFixed(2)).join('L');
const shapes=({line:{root,step,turns},swing,lag},phase)=>{
 let[x,y]=root;const all=[[x,y]];
 turns.forEach((t,i)=>{const free=Math.max(0,((i+1)/N-.22)/.78),a=t+swing*free*Math.sin(phase-lag-1.5*free);x+=Math.cos(a)*step;y+=Math.sin(a)*step;all.push([x,y])});
 const mid=all.slice(10,16),shine=mid.map(([x,y],i)=>{const a=mid[Math.max(0,i-1)],b=mid[Math.min(5,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[x+(b[1]-a[1])/l*4.2,y-(b[0]-a[0])/l*4.2]});
 return[path(all),path(all),path(all.slice(19)),path(shine)];
};
const ink=[['#1c281e',29.5],['#f0eee0',18.6],['#9ccb84',18.6],['#fffdf4',3.2]];
for(const svg of document.querySelectorAll('.tails')){
 const lines=tails.flatMap(()=>ink.map(([c,w])=>{const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('stroke',c);p.setAttribute('stroke-width',w);svg.append(p);return p}));
 const draw=phase=>tails.flatMap(t=>shapes(t,phase)).forEach((d,i)=>lines[i].setAttribute('d',d));
 draw(0);
 if(calm)continue;
 let phase=0,last=performance.now(),seen=true;
 const sway=now=>{if(!seen)return;phase=(phase+Math.min(100,now-last)/1000/(svg.closest('.on')?1.3:3.6)*TAU)%TAU;last=now;draw(phase);requestAnimationFrame(sway)};
 requestAnimationFrame(sway);
 // Rest while off screen.
 new IntersectionObserver(([e])=>{const was=seen;seen=e.isIntersecting;if(seen&&!was)requestAnimationFrame(sway)}).observe(svg);
}
}
