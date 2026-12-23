/* The reviewer's first look (24 December 2026): one undisturbed run a cell. A start for boost.js, not its measure. */
const B=new URL('../../', import.meta.url).href;
const {createWorld,STEP}=await import(B+'src/physics/world.js');const {createScoring}=await import(B+'src/scoring/drift.js');const {createProgress}=await import(B+'src/loop/progress.js');
const {TUNE}=await import(B+'src/tune.js');
const {createPlayer}=await import(B+'src/rivals/players.js');const {carTune}=await import(B+'src/garage/roster.js');const {trackFor}=await import(B+'src/ground/source.js');const {careerSpec}=await import(B+'src/loop/modes.js');const {createRace}=await import(B+'src/scoring/race.js');
const q=r=>({steer:Math.round(r.steer*1000)/1000,throttle:Math.round(r.throttle*100)/100,brake:Math.round(r.brake*100)/100,handbrake:r.handbrake?1:0});
const UP={0:0,4:0,8:1,12:1,16:2,20:2};
function run(i,kind,bst){const track=trackFor(careerSpec(i)),laps=track.kind==='circuit'?2:1,u=UP[i],up=u?{power:u,grip:u,steer:u}:null;const tune=carTune('starter',up);Object.assign(TUNE.VEHICLE,{BOOST_MAX:bst[0],BOOST_PER_S:bst[1],BOOST_ACCEL:bst[2]});
 const world=createWorld(track,tune?{tune}:undefined),sc=createScoring(),pr=createProgress(track,laps),rc=createRace(track,laps,sc),p=createPlayer(track,kind,null,null,{index:i,car:'starter',up});
 let t=0,b=0,res=0;while(t<300){world.stepWorld(q(p.input(world)));if(world.respawned)res++;sc.step(world,STEP,{mult:1,counted:false});pr.step(world);rc.step(world,pr.state);t+=STEP;if(world.car.boost>0)b+=STEP;if(pr.state.finished){sc.bank();rc.finish(t);break;}}
 return {t,pts:Math.round(sc.state.total),hits:world.hits,res,b};}
const S={off:[0,.7,9],'1.5s':[1.5,.7,9],'2.5s strong':[2.5,1,12]};
for(const i of Object.keys(UP).map(Number)){console.log('track',i+1);for(const [n,s] of Object.entries(S))console.log('  '+n.padEnd(12),['grip','slide','mixed'].map(k=>{const r=run(i,k,s);return k+' '+r.t.toFixed(1)+'s '+r.pts+'p h'+r.hits+(r.res?' R'+r.res:'')+' b'+r.b.toFixed(0)}).join('  |  '));}
