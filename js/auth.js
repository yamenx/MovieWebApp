/* Front-end demonstration authentication. Never use for production accounts. */
(function (global) {
 'use strict';
 const db=global.CineStorage, SESSION_KEY='cinescope_session', TTL=8*60*60*1000;
 const norm=v=>String(v??'').trim().toLowerCase();
 function clearSession(){sessionStorage.removeItem(SESSION_KEY);}
 function currentUser(){
  let s;try{s=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null');}catch(_){clearSession();return null;}
  if(!s||!Number.isSafeInteger(Number(s.userId))||!Number.isFinite(s.createdAt)||Date.now()-s.createdAt>TTL||s.createdAt>Date.now()+60000){clearSession();return null;}
  const u=db.getById('users',Number(s.userId));if(!u||!['user','admin'].includes(u.role)){clearSession();return null;}return u;
 }
 function homeFor(role){return role==='admin'?'admin-dashboard.html':'movies.html';}
 function register({username,email,password,confirmPassword,role='user'}){
  username=String(username??'').trim();email=String(email??'').trim();password=String(password??'');confirmPassword=String(confirmPassword??'');role=String(role||'user').toLowerCase();
  if(!/^[A-Za-z0-9_]{3,20}$/.test(username))throw Error('Username must be 3–20 characters: letters, numbers or underscores.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Enter a valid email address.');
  if(!/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}$/.test(password))throw Error('Password must have 8+ characters with uppercase, lowercase and a number.');
  if(password!==confirmPassword)throw Error('Passwords do not match.');
  if(!['user','admin'].includes(role))throw Error('Choose a valid account type.');
  if(db.find('users',u=>norm(u.username)===norm(username)).length)throw Error('Username is already taken.');
  if(db.find('users',u=>norm(u.email)===norm(email)).length)throw Error('Email is already registered.');
  return db.insert('users',{username,email,password,role});
 }
 function login(username,password){const u=db.find('users',x=>norm(x.username)===norm(username)&&x.password===String(password??''))[0];if(!u)throw Error('Invalid username or password.');sessionStorage.setItem(SESSION_KEY,JSON.stringify({userId:u.id,createdAt:Date.now()}));return u;}
 function logout(){clearSession();location.replace('login.html');}
 function guard(role){const u=currentUser();if(!u){location.replace('login.html');return null;}if(role&&role!=='authenticated'&&u.role!==role){location.replace(homeFor(u.role));return null;}return u;}
 function message(id,msg,isError=true){const e=document.getElementById(id);if(e){e.textContent=msg;e.hidden=!msg;e.setAttribute('role',isError?'alert':'status');}}
 global.CineAuth=Object.freeze({currentUser,homeFor,register,login,logout,guard,message});
})(window);