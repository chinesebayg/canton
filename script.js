'use strict';
const $ = id => document.getElementById(id);
let tokens = [], above = false, language = 'zh-Hant', statusKey = '';
try { const saved = localStorage.getItem('chinesebay-language-v3'); if (['zh','zh-Hant','en'].includes(saved)) language = saved; } catch {}
const t = key => messages[key][language];
function setStatus(key) { statusKey = key; updateStatus(); }
function updateStatus() { const missing = tokens.filter(t=>!t.reading&&/\p{Script=Han}/u.test(t.word)).length; $('status').textContent = statusKey === 'converted' && missing ? (language === 'en' ? `${missing} character(s) not found (dotted underline)` : language === 'zh-Hant' ? `${missing} 個字未收錄（點線標示）` : `${missing} 个字未收录（点线标示）`) : statusKey ? t(statusKey) : ''; }
function updateCount() { $('count').textContent = `${$('inputText').value.length} / 10000 ${language === 'en' ? 'characters' : '字'}`; }
function updateToggle() { $('toggle').textContent = t(above ? 'charTop' : 'jyutTop'); }
function setLanguage(next) { language = next; document.documentElement.lang = next === 'en' ? 'en' : next === 'zh-Hant' ? 'zh-Hant' : 'zh-Hans'; document.title = t('title'); document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n)); document.querySelectorAll('[data-language]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.language===next))); $('inputText').placeholder=t('placeholder'); $('externalNav').setAttribute('aria-label',t('nav')); updateCount(); updateToggle(); render(); updateStatus(); try {localStorage.setItem('chinesebay-language-v3',next);} catch {} }
const maxLength = Math.max(...Object.keys(jyutpingDict).map(k => k.length));
function tokenize(text) {
 const input = convertToTraditional(text); const out=[];
 for(let i=0;i<input.length;){let found=false;
  for(let n=Math.min(maxLength,input.length-i);n>0;n--){const word=input.slice(i,i+n);if(Object.prototype.hasOwnProperty.call(jyutpingDict,word)){out.push({word,reading:jyutpingDict[word]});i+=n;found=true;break;}}
  if(!found){const word=String.fromCodePoint(input.codePointAt(i));out.push({word,reading:''});i+=word.length;}
 } return out;
}
function render(){const output=$('outputText');output.replaceChildren();output.classList.toggle('above',above);
 if(!tokens.length){const p=document.createElement('p');p.className='empty';p.textContent=t('empty');output.append(p);}
 for(const t of tokens){if(t.word==='\n'){output.append(document.createElement('br'));continue;}const span=document.createElement('span');span.className='token';if(!t.reading&&/\p{Script=Han}/u.test(t.word)){span.classList.add('unknown');span.title=messages.unknown[language];}const ch=document.createElement('span');ch.className='character';ch.textContent=t.word;const jp=document.createElement('span');jp.className='jyutping';jp.textContent=t.reading;span.append(ch,jp);output.append(span);}
 $('copy').disabled=$('copyBoth').disabled=$('download').disabled=!tokens.length;
}
function convert(){tokens=tokenize($('inputText').value);render();setStatus(tokens.length?'converted':'');}
function plain(){return tokens.map(t=>t.reading||t.word).join(' ').replace(/ *\n */g,'\n');}
$('convert').onclick=convert;
$('inputText').oninput=()=>{updateCount();tokens=[];render();setStatus('changed');};
document.addEventListener('keydown', e => {
 if (!(e.ctrlKey || e.metaKey) || !(e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter')) return;
 if (e.isComposing || e.keyCode === 229 || e.repeat) return;
 e.preventDefault(); convert();
});
$('clear').onclick=()=>{$('inputText').value='';$('inputText').oninput();setStatus('');$('inputText').focus();};
$('toggle').onclick=()=>{above=!above;$('toggle').setAttribute('aria-pressed',String(above));updateToggle();render();};
document.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{$('inputText').value=b.dataset.example;$('inputText').oninput();convert();});
function combinedText() { return tokens.map(t=>t.word).join('') + '\n\n' + plain(); }
async function copyText(text, status) {
 try {
  if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); }
  else { const box = document.createElement('textarea'); box.value=text; box.style.position='fixed'; box.style.opacity='0'; document.body.append(box); const previous=document.activeElement; try { box.select(); if(!document.execCommand('copy')) throw new Error('Copy failed'); } finally { box.remove(); previous?.focus(); } }
  setStatus(status);
 } catch { setStatus('copyFailed'); }
}
$('copy').onclick=()=>copyText(plain(),'copied');
$('copyBoth').onclick=()=>copyText(combinedText(),'copiedBoth');
$('download').onclick=()=>{const blob=new Blob([$ ('inputText').value+'\n\n'+plain()],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='chinesebay-jyutping.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};

document.querySelectorAll('[data-language]').forEach(b=>b.onclick=()=>setLanguage(b.dataset.language));
setLanguage(language);
