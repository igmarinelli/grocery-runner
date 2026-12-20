import { chromium } from "playwright-core";

// macOS speech can bypass the browser's audio mixer. Stub it before navigation
// and disconnect Web Audio outputs while keeping the animation clock live.
export async function silentBrowser(options={}) {
  const browser = await chromium.launch({channel:"chrome",...options,args:["--mute-audio",...(options.args??[])]});
  return {
    close:()=>browser.close(),
    async newPage(options) {
      const page = await browser.newPage(options);
      await page.addInitScript(()=>{
        window.spoken=[];
        window.clipStarts=[];
        if(window.speechSynthesis){
          window.speechSynthesis.speak = utterance => {window.spoken.push(utterance.text);queueMicrotask(()=>{utterance.onstart?.();utterance.onend?.()})};
          if(!Object.hasOwn(window.speechSynthesis,"speak")) throw Error("Speech output active");
        }
        const connect=AudioNode.prototype.connect;
        AudioNode.prototype.connect=function(destination,...args){
          if(destination instanceof AudioDestinationNode) return destination;
          return connect.call(this,destination,...args);
        };
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
          this.muted=true;
          this.addEventListener("playing",()=>window.clipStarts.push(this.getAttribute("aria-label")),{once:true});
          return play.call(this);
        };
      });
      return page;
    }
  };
}
