/* Shared UI helpers used by CineScope pages. */
(function (global) {
  'use strict';
  function movieCard(movie) {
    const article = document.createElement('article');
    article.className = 'movie-card';
    const art = document.createElement('div');
    art.className = 'movie-art';
    if (movie.poster) {
      const img = document.createElement('img');
      img.src = movie.poster; img.alt = (movie.title || 'Movie') + ' poster'; img.loading = 'lazy';
      art.append(img);
    } else art.textContent = movie.title || 'Untitled movie';
    const body = document.createElement('div'); body.className = 'movie-body';
    const meta = document.createElement('p'); meta.className = 'help';
    meta.textContent = [movie.genre, movie.releaseYear].filter(Boolean).join(' · ');
    const title = document.createElement('h3'); title.className = 'movie-heading'; title.textContent = movie.title || 'Untitled movie';
    const director = document.createElement('p'); director.className = 'help';
    director.textContent = movie.director ? 'Directed by ' + movie.director : '';
    const actions = document.createElement('div'); actions.className = 'card-actions';
    const link = document.createElement('a'); link.className = 'btn btn-primary btn-small';
    link.href = 'movie-details.html?id=' + encodeURIComponent(movie.id); link.textContent = 'View details';
    actions.append(link); body.append(meta, title, director, actions); article.append(art, body);
    return article;
  }
  global.CineUI = Object.freeze({ movieCard });
})(window);
