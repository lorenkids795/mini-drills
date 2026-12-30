/* Redesign batch 2: tokens, base typography and components, and the layout bugs seen in the screenshots.
   Run: node tests/redesign-2.test.js */
var fs=require('fs'),path=require('path'),assert=require('assert');
var H=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replace(/\r\n/g,'\n');
var CSS=(H.match(/<style>[\s\S]*?<\/style>/g)||[]).join('\n');
var failed=0;
function t(name,fn){try{fn();console.log('PASS '+name)}catch(e){failed++;console.log('FAIL '+name+': '+e.message)}}
function has(x){assert.ok(CSS.indexOf(x)>=0,'missing CSS: '+x)}
function no(x){assert.ok(CSS.indexOf(x)<0,'CSS still there: '+x)}
/* every "selector{body}" whose selector list holds sel exactly */
function rules(sel){var out=[],re=/([^{}]+)\{([^{}]*)\}/g,m,c=CSS.replace(/\/\*[\s\S]*?\*\//g,'');while((m=re.exec(c)))if(m[1].split(',').some(function(x){return x.trim()===sel}))out.push(m[2]);return out}
function lum(h){var c=[1,3,5].map(function(i){var v=parseInt(h.substr(i,2),16)/255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]}
function ratio(a,b){var x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)}

t('type scale and line heights are tokens',function(){
  has('--fs-xs:.75rem; --fs-sm:.875rem; --fs-md:1rem; --fs-lg:1.25rem; --fs-xl:1.5rem; --fs-2xl:2rem; --fs-body:var(--fs-sm);');
  has('--lh-tight:1.25; --lh-ui:1.45; --lh-read:1.65;');
  has('font-size:var(--fs-md);line-height:var(--lh-read)');
  has('button,input,select{line-height:var(--lh-ui)}');
});
t('no 800 weight left, mono 600 is loaded',function(){
  assert.ok(!/font-weight:800|font:800 /.test(H),'800 weight left');
  assert.ok(H.indexOf('IBM+Plex+Mono:wght@400;500;600&')>0);
});
t('labels and column heads are not upper case',function(){
  ['.field','.chip','th','.brand small','.lbl','h4.tk','.cstats span','.ens span','.enb','.enlbl','.rs-last .lbl2','.stform .field','.engn1'].forEach(function(s){
    var r=rules(s);assert.ok(r.length,'no rule '+s);r.forEach(function(b){assert.ok(b.indexOf('uppercase')<0,s+' is upper case')})});
});
t('the big faces keep their size',function(){
  has('clamp(2rem,5.5vw,3.6rem)');has('clamp(1.9rem,4.4vw,3rem)');has('calc(1rem * var(--rmfs,1))');
});
t('buttons and cards',function(){
  has('.btn{border:1px solid var(--line-2);');
  ['.hw','.daily','.lpanel','.rs'].forEach(function(s){var r=rules(s).join(';');assert.ok(/padding:var\(--sp-4\)/.test(r),s+' padding');assert.ok(!/padding:(14|18|20)px/.test(r),s+' old padding')});
  has('@media (min-width:1024px){.card,.hw,.daily,.lpanel,.rs{padding:var(--sp-5)}}');
  no('border-left:4px solid var(--accent);padding-left:12px;margin:6px 0 16px');
  no('.lock,.brand b');
});
t('header stays on one row at 390: the student name is for screen readers only',function(){
  has('#whoName>:not(b)+b{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}');
  no('.brand b{font-size:1.5rem}');has('.top{flex-wrap:wrap;align-items:center;gap:var(--sp-2)}');
});
t('sub tabs scroll sideways instead of widening the page',function(){
  var r=rules('.subtabs').join(';');assert.ok(/overflow-x:auto/.test(r)&&/min-width:0/.test(r));
  assert.ok(/flex:none;white-space:nowrap/.test(rules('.subtabs button').join(';')));
  has('.subtabs button{padding-inline:var(--sp-1)}.libtabs button{flex:1 1 0;white-space:normal}');
});
t('reading tools fit at 390 and the tip sits at the bottom of the screen',function(){
  has('.rmtools{width:100%;flex-wrap:wrap}.rmstepsel{flex:1 1 100%;min-width:0}'); /* the step name gets its own row, so it reads in full */
  has('.rmtip{position:fixed;left:var(--sp-4);right:var(--sp-4);width:auto;top:auto;bottom:calc(var(--sp-4) + env(safe-area-inset-bottom))}');
  assert.ok(CSS.indexOf('.rmtip{position:absolute')<CSS.indexOf('.rmtip{position:fixed'),'the phone rule must come after the base rule');
});
t('a score is not coloured as right or wrong',function(){
  has('.pane .result .score b{color:var(--ink);');
});
t('dashboard: the unfinished part of a homework bar is light and striped',function(){
  has('.dseg i.wip,.dt.wip{background:repeating-linear-gradient(');
  assert.ok(H.indexOf('<i class="wip" style="width:')>0&&H.indexOf('<i class="dt wip"></i>')>0);
  assert.ok(H.indexOf("wip/n*100+'%;background:var(--accent)")<0);
});
t('white text on the new badge colours is at least 4.5:1',function(){
  ['#0b7a55','#b1500d','#0f766e','#b45309'].forEach(function(c){assert.ok(CSS.indexOf('background:'+c)>0,'unused '+c);assert.ok(ratio('#ffffff',c)>=4.5,c+' '+ratio('#ffffff',c).toFixed(2))});
});
t('stateHTML escapes its text',function(){
  var src=H.match(/function stateHTML\([^\n]*/)[0];
  var f=new Function('esc',src+';return stateHTML')(function(x){return String(x).replace(/</g,'&lt;')});
  assert.strictEqual(f('<a>','<b>'),'<div class="state"><h3>&lt;a></h3><p>&lt;b></p></div>');
});
t('page titles are one step bigger than the logo; block titles are not',function(){
  has('.pad>.sechead h2{font-size:var(--fs-xl)}');has('.sechead h2{font-size:var(--fs-lg)}');
  assert.ok(/font-size:var\(--fs-lg\)/.test(rules('.brand b').join(';')));
  ['Flashcards','Error Notebook','Settings'].forEach(function(n){assert.ok(new RegExp('class="pad"><div class="sechead[^>]*>(<div>)?<h2>'+n).test(H),n+' is not a page title')});
});
if(failed){console.log(failed+' failed');process.exit(1)}
console.log('All redesign-2 tests passed');
