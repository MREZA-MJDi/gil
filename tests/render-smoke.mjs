const base=new URL('../resources/js/gil/',import.meta.url).href;
for(const preview of [true,false]){
 let main={innerHTML:'',addEventListener(){}};let rail={innerHTML:'',addEventListener(){}};let root={dataset:{preview:preview?'1':'0'},dispatchEvent(){},addEventListener(){}};
 globalThis.document={querySelector:s=>s==='#main'?main:s==='#rail'?rail:root,getElementById:()=>({textContent:'{}'}),querySelectorAll:()=>[]};globalThis.location={hash:''};globalThis.addEventListener=()=>{};globalThis.scrollTo=()=>{};globalThis.setInterval=()=>{};
 await import(base+'index.js?'+preview);await new Promise(r=>setTimeout(r,100));
 for(const k of ['home','pos','ord','online','floor','menu','box','chart']){rail.onclick({target:{closest:()=>({dataset:{p:k}})}});if(!main.innerHTML.includes('<h1>'))throw Error(k);console.log(preview,k,main.innerHTML.length);}
}
