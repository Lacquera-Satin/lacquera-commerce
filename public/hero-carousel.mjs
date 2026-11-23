/* Timing is independent of the DOM so pause reasons and image races stay explicit. */
export function createCarousel({count,dwell=5500,load,show,clock=globalThis}){
  const pauses=new Set(['opening']);
  let current=0,cursor=0,timer=0,epoch=0,destroyed=false;
  function cancel(){clock.clearTimeout(timer);timer=0;epoch++;}
  function schedule(){
    clock.clearTimeout(timer);timer=0;
    if(!destroyed&&!pauses.size&&count>1)timer=clock.setTimeout(()=>select((cursor+1)%count,true),dwell);
  }
  async function select(index,automatic=false){
    if(destroyed||automatic&&pauses.size)return;
    cancel();const ticket=epoch;index=(index+count)%count;cursor=index;
    let ready=false;try{ready=await load(index);}catch{}
    if(destroyed||ticket!==epoch)return;
    if(ready){current=index;show(current);}
    schedule();
  }
  return {
    select,
    pause(reason){pauses.add(reason);cancel();},
    resume(reason){if(pauses.delete(reason))schedule();},
    play(){['user','focus','hover'].forEach(reason=>pauses.delete(reason));schedule();},
    destroy(){destroyed=true;cancel();},
  };
}
