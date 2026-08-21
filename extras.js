/* ===== Честная корзина: карта (сверху, по кнопке) + вход/регистрация ===== */
(function(){
'use strict';
const YANDEX_KEY = 'ВАШ_API_КЛЮЧ'; // developer.tech.yandex.ru → JavaScript API

/* ---------- стили модалки ---------- */
const css=document.createElement('style');
css.textContent=`
.hb-modal{position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.45);backdrop-filter:blur(4px)}
.hb-modal.open{display:flex}
.hb-card{width:340px;background:#fff;border-radius:20px;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,.3);position:relative}
.hb-close{position:absolute;top:10px;right:14px;border:none;background:none;font-size:22px;cursor:pointer;color:#999}
.hb-tabs{display:flex;gap:8px;margin-bottom:16px}
.hb-tab{flex:1;padding:10px;border:none;border-radius:12px;background:#f0f0f0;font:600 14px 'Segoe UI';cursor:pointer}
.hb-tab.active{background:#34c759;color:#fff}
.hb-form{display:none;flex-direction:column;gap:12px}
.hb-form.active{display:flex}
.hb-form label{display:flex;flex-direction:column;gap:6px;font:600 13px 'Segoe UI';color:#555}
.hb-form input{padding:12px;border:1px solid #ddd;border-radius:12px;font:14px 'Segoe UI'}
.hb-btn{padding:12px;border:none;border-radius:12px;background:#34c759;color:#fff;font:600 15px 'Segoe UI';cursor:pointer}
.hb-err{color:#e53935;font:13px 'Segoe UI';min-height:16px}
`;
document.head.appendChild(css);

/* ---------- модалка ---------- */
const modal=document.createElement('div');modal.className='hb-modal';
modal.innerHTML=`<div class="hb-card">
 <button class="hb-close" id="hbClose">×</button>
 <div class="hb-tabs">
   <button class="hb-tab active" data-tab="login">Вход</button>
   <button class="hb-tab" data-tab="reg">Регистрация</button>
 </div>
 <form id="hbLogin" class="hb-form active">
   <label>Email<input type="email" id="liEmail" required placeholder="you@mail.ru"></label>
   <label>Пароль<input type="password" id="liPass" required placeholder="••••••••"></label>
   <div class="hb-err" id="liErr"></div>
   <button class="hb-btn" type="submit">Войти</button>
 </form>
 <form id="hbReg" class="hb-form">
   <label>Email<input type="email" id="rgEmail" required placeholder="you@mail.ru"></label>
   <label>Пароль<input type="password" id="rgPass" required minlength="6" placeholder="минимум 6 символов"></label>
   <div class="hb-err" id="rgErr"></div>
   <button class="hb-btn" type="submit">Создать аккаунт</button>
 </form>
</div>`;
document.body.appendChild(modal);

/* ---------- auth ---------- */
const $=id=>document.getElementById(id);
const authBtn=$('hbAuthBtn');
async function sha256(t){const b=new TextEncoder().encode(t);const d=await crypto.subtle.digest('SHA-256',b);return[...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function getUsers(){try{return JSON.parse(localStorage.getItem('hb_users')||'{}')}catch(e){return{}}}
function renderAuth(){
  const s=localStorage.getItem('hb_session');
  if(s){authBtn.textContent=s+' · Выйти';authBtn.onclick=()=>{localStorage.removeItem('hb_session');renderAuth();}}
  else{authBtn.textContent='Войти';authBtn.onclick=()=>modal.classList.add('open');}
}
modal.querySelectorAll('.hb-tab').forEach(t=>t.onclick=()=>{
  modal.querySelectorAll('.hb-tab').forEach(x=>x.classList.remove('active'));
  modal.querySelectorAll('.hb-form').forEach(x=>x.classList.remove('active'));
  t.classList.add('active');$(t.dataset.tab==='login'?'hbLogin':'hbReg').classList.add('active');
});
$('hbClose').onclick=()=>modal.classList.remove('open');
modal.onclick=e=>{if(e.target===modal)modal.classList.remove('open')};
$('hbReg').onsubmit=async e=>{e.preventDefault();
  const email=$('rgEmail').value.trim().toLowerCase(),pass=$('rgPass').value,err=$('rgErr');err.textContent='';
  const u=getUsers();if(u[email]){err.textContent='Этот email уже зарегистрирован';return;}
  u[email]={hash:await sha256(pass+email)};localStorage.setItem('hb_users',JSON.stringify(u));
  localStorage.setItem('hb_session',email);modal.classList.remove('open');renderAuth();};
$('hbLogin').onsubmit=async e=>{e.preventDefault();
  const email=$('liEmail').value.trim().toLowerCase(),pass=$('liPass').value,err=$('liErr');err.textContent='';
  const u=getUsers();if(!u[email]){err.textContent='Аккаунт не найден — зарегистрируйтесь';return;}
  if(u[email].hash!==await sha256(pass+email)){err.textContent='Неверный пароль';return;}
  localStorage.setItem('hb_session',email);modal.classList.remove('open');renderAuth();};
renderAuth();

/* ---------- карта: сверху, открывается по кнопке ---------- */
let map=null,myMark=null;
const panel=$('mapPanel');
function loadApi(cb){
  if(window.ymaps){cb();return;}
  const s=document.createElement('script');
  s.src=`https://api-maps.yandex.ru/2.1/?apikey=${YANDEX_KEY}&lang=ru_RU`;
  s.onload=cb;document.head.appendChild(s);
}
function initMap(){
  if(map)return;
  window.ymaps.ready(()=>{
    map=new window.ymaps.Map('hbMap',{center:[55.7510,37.6180],zoom:10,controls:['zoomControl']},{suppressObsoleteVersionCheck:true});
  });
}
$('addrBtn').onclick=()=>{
  const open=panel.classList.toggle('open');
  if(open)loadApi(initMap);
};
$('mapClose').onclick=()=>panel.classList.remove('open');
function setPoint(coords,label){
  if(!map)return;
  if(myMark)map.geoObjects.remove(myMark);
  myMark=new window.ymaps.Placemark(coords,{balloonContentHeader:'<b>Вы здесь</b>',balloonContentBody:label||''},{preset:'islands#greenDotIcon'});
  map.geoObjects.add(myMark);map.setCenter(coords,14);
}
$('geoBtn').onclick=()=>loadApi(()=>window.ymaps.ready(()=>{
  window.ymaps.geolocation.get({provider:'browser',mapState:false}).then(r=>{
    const c=r.geoObjects.get(0).geometry.getCoordinates();setPoint(c,'Ваше местоположение');
  }).catch(()=>alert('Не удалось определить местоположение'));
}));
$('addrFind').onclick=()=>{
  const q=$('addrInput').value.trim();if(!q)return;
  loadApi(()=>window.ymaps.ready(()=>{
    window.ymaps.geocode(q).then(res=>{
      const first=res.geoObjects.get(0);
      if(first)setPoint(first.geometry.getCoordinates(),first.getAddressLine());
      else alert('Адрес не найден');
    });
  }));
};
})();