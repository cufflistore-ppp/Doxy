/* Shared maintenance state for the site. Admin page remains accessible to manage status. */
(function(){
 const cfg={apiKey:"AIzaSyCtjrrkTeXpCobS2z-7ykN8A9XpO0dPfx4",authDomain:"doxyjoki-5605a.firebaseapp.com",databaseURL:"https://doxyjoki-5605a-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"doxyjoki-5605a"};
 function init(){try{if(!firebase.apps.length)firebase.initializeApp(cfg);return firebase.database().ref("siteSettings/maintenance")}catch(e){return null}}
 const admin=/admin\.html/i.test(location.pathname);
 function apply(offline){
  if(admin)return;
  let el=document.getElementById("maintenanceOverlay");
  if(offline){
   if(!el){el=document.createElement("div");el.id="maintenanceOverlay";el.style.cssText="position:fixed;inset:0;z-index:2147483647;background:#101010;color:#fff;display:grid;place-items:center;text-align:center;padding:24px;font-family:system-ui";
    el.innerHTML='<div><div style="font-size:30px;font-weight:900">SEDANG MAINTENANCE</div><p>Website sedang diperbarui. Silakan kembali beberapa saat lagi.</p><div class="maint-pulse" style="width:36px;height:36px;border:4px solid #f90;border-top-color:transparent;border-radius:50%;margin:20px auto;animation:maintspin 1s linear infinite"></div></div>';
    document.body.appendChild(el);const st=document.createElement("style");st.textContent="@keyframes maintspin{to{transform:rotate(360deg)}}";document.head.appendChild(st);
   }
  }else if(el)el.remove();
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{});
 const ref=init();
 if(ref)ref.on("value",s=>apply(!!(s.val()&&s.val().offline)),()=>{});
})();
