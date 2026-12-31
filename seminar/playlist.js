document.querySelectorAll('.seminar-video').forEach(button => {
  button.addEventListener('click', () => {
    const player = document.createElement('iframe');
    player.title = button.getAttribute('aria-label');
    player.allow = 'autoplay; encrypted-media; picture-in-picture';
    player.allowFullscreen = true;
    player.src = 'https://www.youtube-nocookie.com/embed/' + button.dataset.id + '?autoplay=1';
    button.replaceWith(player);
    player.focus();
  });
});
