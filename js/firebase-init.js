(async()=>{ try{
  const V=(window.ARCTIC_CONFIG&&window.ARCTIC_CONFIG.sdkVersion)||'10.12.2', B='https://www.gstatic.com/firebasejs/'+V+'/';
  const [a,A,D]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-database.js')]);
  window.FBLib={...A,...D,initializeApp:a.initializeApp,getApp:a.getApp};
  window.__fbResolve();
}catch(e){ console.error('Firebase SDK failed to load',e); } })();
