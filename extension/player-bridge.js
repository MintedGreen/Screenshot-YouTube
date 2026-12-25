(function() {
	'use strict';

	document.addEventListener('syt-set-rate', function(event) {
		var rate = event.detail;
		if (typeof rate !== 'number' || !isFinite(rate) || rate <= 0) {
			return;
		}

		var video = event.target;
		var player = video && video.closest && video.closest('.html5-video-player');
		if (player && typeof player.setPlaybackRate === 'function') {
			player.setPlaybackRate(rate);
		}
	});

	document.addEventListener('syt-get-title', function(event) {
		var video = event.target;
		var player = video && video.closest && video.closest('.html5-video-player');
		if (!player || typeof player.getVideoData !== 'function') {
			return;
		}

		var data = player.getVideoData();
		if (data && data.title) {
			video.dispatchEvent(new CustomEvent('syt-title', { detail: String(data.title) }));
		}
	});
})();
