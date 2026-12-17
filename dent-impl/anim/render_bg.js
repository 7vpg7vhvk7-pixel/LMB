// Рендер графики поверх кадров исходника.
// node render_bg.js <папка anim> <папка кадров> <out.mp4|snap:dir> <from> <to|список,времён>
const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs');
const [dir,fr,out,from,to]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+dir+'/index.html',{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
const draw=async f=>{await p.evaluate(async([src,t])=>{const im=document.getElementById('bg');im.src=src;await im.decode();window.render(t)},
  ['file://'+fr+'/'+String(f+1).padStart(5,'0')+'.jpg',f/30]);return p.screenshot({type:'jpeg',quality:100})};
if(out.startsWith('snap:')){const od=out.slice(5);fs.mkdirSync(od,{recursive:true});
  for(const t of to.split(',')){const f=Math.round(+t*30);fs.writeFileSync(`${od}/${t}.jpg`,await draw(f))}await b.close();return}
const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','12','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-r','30',out]);
const t0=Date.now();
for(let f=+from;f<+to;f++){const buf=await draw(f);if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('done',out,((Date.now()-t0)/(to-from)).toFixed(0),'ms/frame')})();
