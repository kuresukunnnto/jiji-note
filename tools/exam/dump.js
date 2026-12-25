const fs=require('fs'),vm=require('vm');const L='/home/claude/lite/';
const h=fs.readFileSync(L+'index.html','utf8');
const grab=(s,a,b)=>{const i=s.indexOf(a);return s.slice(i,s.indexOf(b,i)+b.length);};
let c='';for(const f of ['euro-data.js','events-more.js','people.js','east-events.js','east-data.js'].concat(fs.existsSync(L+'am-data.js')?['am-data.js']:[]))c+=fs.readFileSync(L+f,'utf8')+'\n';
const h2=h.replace(/\r/g,'');const m=grab(h2,'const EV_EU=[','\n];')+'\n'+h2.slice(h2.indexOf('const EV_AS=['),h2.indexOf('\n];',h2.indexOf('ファショダ（南スーダン）'))+3);
const ctx={window:{},document:{}};ctx.window=ctx;vm.createContext(ctx);
vm.runInContext((c+m).replace(/\bconst /g,'var ')+';',ctx);
module.exports=ctx;
if(require.main===module){const E=[...ctx.EV_EU,...(ctx.EV_EU2||[]),...ctx.EV_AS,...ctx.EV_MORE,...ctx.EV_EAST];console.log(E.length);console.log(E.map(e=>e[0]+e[1]).sort((a,b)=>parseInt(a)-parseInt(b)).join('|'));console.log([...ctx.PEOPLE,...ctx.PEOPLE_EAST].map(p=>p[0]).join('|'));}
