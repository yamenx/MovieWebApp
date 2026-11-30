/* Front-end demo CRUD for catalog and reviews. */
(function(){
 'use strict';
 const db=window.CineStorage, auth=window.CineAuth, ui=window.CineUI;
 const page=document.body.dataset.page, user=auth.currentUser();
 const $=id=>document.getElementById(id);
 function note(form,msg){let n=form.querySelector('[data-feedback]');if(!n){n=document.createElement('p');n.dataset.feedback='';n.className='notice';form.prepend(n);}n.textContent=msg;}
 function movieFromForm(f){return {title:f.elements.title.value.trim(),genre:f.elements.genre.value,releaseYear:Number(f.elements.year.value),director:f.elements.director.value.trim(),description:f.elements.description.value.trim(),createdBy:user.id};}
 if(page==='add-movie'||page==='edit-movie'){
  const f=document.querySelector('form.form-card');const id=new URLSearchParams(location.search).get('id');
  if(page==='edit-movie'){
   const m=db.getById('movies',id);if(!m){note(f,'Movie not found.');f.querySelector('button[type=submit]').disabled=true;}
   else {f.elements.movieId.value=m.id;f.elements.title.value=m.title;f.elements.genre.value=m.genre;f.elements.year.value=m.releaseYear;f.elements.director.value=m.director;f.elements.description.value=m.description;}
   f.elements.movieId.readOnly=true;
   const del=$('delete-movie');del.href='#';del.addEventListener('click',e=>{e.preventDefault();if(confirm('Delete this movie and its reviews?')){db.remove('movies',id);db.find('reviews',r=>r.movieId===Number(id)).forEach(r=>db.remove('reviews',r.id));location.href='movies.html';}});
  }else{f.elements.movieId.closest('.field')?.remove();}
  f.addEventListener('submit',e=>{e.preventDefault();if(!f.reportValidity())return;try{const data=movieFromForm(f);if(page==='add-movie')db.insert('movies',data);else db.update('movies',id,data);location.href='movies.html';}catch(err){note(f,err.message);}});
 }
 if(page==='movies'){
  const grid=document.querySelector('.grid');if(grid){grid.replaceChildren();let rows=db.getAll('movies');
   const p=new URLSearchParams(location.search),q={id:p.get('id'),title:p.get('title'),genre:p.get('genre'),year:p.get('year'),director:p.get('director')};
   rows=rows.filter(m=>(!q.id||String(m.id).toLowerCase().includes(q.id.toLowerCase()))&&(!q.title||m.title.toLowerCase().includes(q.title.toLowerCase()))&&(!q.genre||m.genre===q.genre)&&(!q.year||String(m.releaseYear)===q.year)&&(!q.director||m.director.toLowerCase().includes(q.director.toLowerCase())));
   rows.forEach(m=>{const card=ui.movieCard(m);if(user?.role==='admin'){const a=document.createElement('a');a.className='btn btn-secondary btn-small';a.href='edit-movie.html?id='+m.id;a.textContent='Edit';card.querySelector('.card-actions').append(a);}grid.append(card);});
   const count=document.querySelector('.section-head p');if(count)count.textContent=rows.length+' titles';
   if(!rows.length){const empty=document.createElement('p');empty.className='empty-state';empty.textContent='No movies found.';grid.append(empty);}
  }
 }
 if(page==='submit-review'){
  const f=document.querySelector('form.form-card'),select=f.elements.movie;
  select.replaceChildren(new Option('Choose a movie',''));db.getAll('movies').forEach(m=>select.add(new Option(m.title+' ('+m.releaseYear+')',String(m.id))));
  const requested=new URLSearchParams(location.search).get('movie');if(requested)select.value=requested;
  f.addEventListener('submit',e=>{e.preventDefault();if(!f.reportValidity())return;try{db.insert('reviews',{userId:user.id,movieId:Number(select.value),rating:Number(f.elements.rating.value),title:f.elements.reviewTitle.value.trim(),text:f.elements.reviewText.value.trim(),status:'pending',adminMessage:'',createdAt:new Date().toISOString()});location.href='my-reviews.html';}catch(err){note(f,err.message);}});
 }
 if(page==='my-reviews'){
  const tbody=document.querySelector('tbody');if(tbody){tbody.replaceChildren();db.find('reviews',r=>r.userId===user.id).forEach(r=>{const m=db.getById('movies',r.movieId),tr=document.createElement('tr');[m?.title||'Deleted movie',r.rating+'/10',r.text,r.status,r.adminMessage||'—'].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td);});tbody.append(tr);});}
 }
 if(page==='manage-reviews'){
  const tbody=document.querySelector('tbody'),form=document.querySelector('form');
  function render(){tbody.replaceChildren();db.getAll('reviews').forEach(r=>{const m=db.getById('movies',r.movieId),u=db.getById('users',r.userId),tr=document.createElement('tr');[ (u?.username||'User')+' / '+(m?.title||'Deleted movie'),r.rating+'/10',r.text,r.status,r.adminMessage||'—'].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td);});const td=document.createElement('td');['approved','rejected'].forEach(status=>{const b=document.createElement('button');b.type='button';b.className='btn btn-small '+(status==='approved'?'btn-primary':'btn-danger');b.textContent=status==='approved'?'Accept':'Reject';b.addEventListener('click',()=>{const message=prompt('Optional message to user:',status==='approved'?'Published successfully.':'Please revise your review.')||'';db.update('reviews',r.id,{status,adminMessage:message});render();});td.append(b);});tr.append(td);tbody.append(tr);});}
  render();form.addEventListener('submit',e=>{e.preventDefault();const id=Number(form.elements.reviewId.value),status=form.elements.decision.value,msg=form.elements.message.value.trim();const r=db.getById('reviews',id);if(!r){alert('Review ID not found.');return;}if(!['approved','rejected'].includes(status)){alert('Choose a decision.');return;}if(status==='rejected'&&!msg){alert('A rejection message is required.');return;}db.update('reviews',id,{status,adminMessage:msg});form.reset();render();});
 }
})();
