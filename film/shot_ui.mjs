import { chromium } from 'playwright';(async()=>{const b=await chromium.launch();
for (const [w,sel] of [[390,'.demo-compact'],[390,'.demo-full']]){const p=await b.newPage({viewport:{width:w,height:1400},deviceScaleFactor:4});
await p.goto('http://localhost:3111/',{waitUntil:'load',timeout:90000});await p.waitForTimeout(1500);
await p.addStyleTag({content:sel+'{display:block!important}'+(sel=='.demo-full'?'.demo-compact{display:none!important}':'')+' nextjs-portal{display:none!important}'});
const e=p.locator(sel).first();await e.scrollIntoViewIfNeeded();await p.waitForTimeout(6000);
await p.evaluate(s=>{const k=document.querySelector(s);let n=k;while(n&&n!==document.body){for(const c of n.parentElement.children)if(c!==n)c.style.visibility='hidden';n=n.parentElement}},sel);
await e.screenshot({path:import.meta.dirname+'/test/ui'+sel.slice(1)+'.png'});await p.close()}
await b.close()})()
