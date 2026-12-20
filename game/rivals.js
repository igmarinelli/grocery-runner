import { remainingSeconds } from "./clock.js";
import { review } from "./market-data.js";
// Use a consistent representative list for each practice target.
export function practiceRows(size, targets){
  const example=Array.from({length:size},(_,i)=>({
    family:["Steak","Bread","Apples","Cheese"][i] ?? i, kind:i===4?"can":"box"
  }));
  // Some older seeds predate the deadline. Even with both time pickups,
  // runs past seven minutes cannot finish.
  return targets.filter(t => remainingSeconds(t.ms / 1000, 2) > 0).map(({nickname,ms})=>({
    nickname, ms, size, rival:true,points:review(example,example,ms/1000).score
  }));
}
export function localRivals(n) {
  return ["RocketPear","SalsaSam","BeanThere","LoafCoach","SlowKiwi"].map((nickname,i)=>({
    nickname,ms:Math.round(Math.min(410000,(31+n*4.9)*[1.3,1.9,3.1,4.4,5][i]*1000)+Math.random()*3900)
  }));
}
