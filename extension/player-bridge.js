(function() {
	'use strict';

	window.addEventListener('message', function(event) {
		if (event.source !== window || event.origin !== window.location.origin) {
			return;
		}

		var data = event.data;
		if (!data || data.source !== 'screenshot-youtube' || data.type !== 'setPlaybackRate') {
			return;
		}

		var rate = data.rate;
		if (typeof rate !== 'number' || !isFinite(rate) || rate <= 0) {
			return;
		}

		var player = document.querySelector('#movie_player, #shorts-player, .html5-video-player');
		if (player && typeof player.setPlaybackRate === 'function') {
			player.setPlaybackRate(rate);
			return;
		}

		var video = document.querySelector('video.html5-main-video, video');
		if (video) {
			video.playbackRate = rate;
		}
	});
})();
