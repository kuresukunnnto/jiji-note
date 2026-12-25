// 地図に出るすべての出来事を ev_e.json に書き出す（年表の国と結びつけるため）
const ctx=require('/tmp/dump.js'),fs=require('fs');const E=[...ctx.EV_EU,...(ctx.EV_EU2||[]),...ctx.EV_AS,...ctx.EV_MORE,...ctx.EV_EAST,...(ctx.EV_AM||[])];
fs.writeFileSync('/home/claude/build/ev_e.json',JSON.stringify(E.map(e=>e.slice(0,5))));console.log(E.length);
