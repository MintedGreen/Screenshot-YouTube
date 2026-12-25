'use strict';

var activePBRButton;
var screenshotKey = false;
var playbackSpeedButtons = false;
var playerExtrasVisible = true;
var screenshotFunctionality = 0;
var screenshotFormat = "jpeg";
var extension = 'jpg';

function SanitizeFilename(name) {
	if (!name) {
		return '';
	}
	return name
		.replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
		.replace(/\s+/g, ' ')
		.trim()
		.replace(/[. ]+$/g, '')
		.substring(0, 180);
}

function FormatTimestamp(seconds) {
	var total = Math.floor(seconds);
	if (!isFinite(total) || total < 0) {
		total = 0;
	}

	var hours = Math.floor(total / 3600);
	var minutes = Math.floor((total % 3600) / 60);
	var secs = total % 60;

	function pad2(n) {
		return String(n).padStart(2, '0');
	}

	if (hours > 0) {
		return hours + '-' + pad2(minutes) + '-' + pad2(secs);
	}
	return pad2(minutes) + '-' + pad2(secs);
}

function GetVideoTitle() {
	var players = document.querySelectorAll('#movie_player, #shorts-player, .html5-video-player');
	for (var i = 0; i < players.length; i++) {
		var player = players[i];
		if (typeof player.getVideoData !== 'function') {
			continue;
		}
		try {
			var data = player.getVideoData();
			if (data && data.title) {
				return String(data.title).trim();
			}
		} catch (e) {
		}
	}

	var heading = document.querySelector('h1.ytd-watch-metadata yt-formatted-string, ytd-watch-metadata h1 yt-formatted-string, h1.ytd-watch-metadata');
	if (heading && heading.textContent) {
		return heading.textContent.trim();
	}

	return '';
}

function ApplyFileFormat(format) {
	screenshotFormat = format === undefined ? 'jpeg' : format;
	extension = screenshotFormat === 'jpeg' ? 'jpg' : screenshotFormat;
}

function ApplyFunctionality(value) {
	screenshotFunctionality = value === undefined ? 0 : value;
}

function RemoveSpeedButtons() {
	for (var i = 0; i < speedButtons.length; i++) {
		speedButtons[i].remove();
	}
}

function GetSpeedButtonForRate(rate) {
	if (speedButtonsByRate[rate]) {
		return speedButtonsByRate[rate];
	}
	for (var i = 0; i < SPEED_PRESETS.length; i++) {
		if (Math.abs(SPEED_PRESETS[i].rate - rate) < 0.001) {
			return speedButtons[i];
		}
	}
	return null;
}

function HighlightActiveSpeed() {
	var video = document.getElementsByTagName('video')[0];
	var nextActive = video ? GetSpeedButtonForRate(video.playbackRate) : null;

	if (activePBRButton && activePBRButton !== nextActive) {
		activePBRButton.classList.remove('SYTactive');
	}
	if (nextActive) {
		nextActive.classList.add('SYTactive');
	}
	activePBRButton = nextActive;
}

function SetPlaybackRate(rate) {
	window.postMessage({
		source: 'screenshot-youtube',
		type: 'setPlaybackRate',
		rate: rate
	}, window.location.origin);

	var video = document.getElementsByTagName('video')[0];
	if (video && video.playbackRate !== rate) {
		video.playbackRate = rate;
	}
}

function AddScreenshotButton() {
	var ytpRightControls = document.getElementsByClassName("ytp-right-controls")[0];
	if (!ytpRightControls) {
		return;
	}

	var toggleAttached = ytpRightControls.contains(extrasToggleButton);
	var screenshotAttached = ytpRightControls.contains(screenshotButton);
	var speedAttached = speedButtons.length > 0 && ytpRightControls.contains(speedButtons[0]);
	var wantScreenshot = playerExtrasVisible;
	var wantSpeed = playerExtrasVisible && playbackSpeedButtons;
	if (toggleAttached && screenshotAttached === wantScreenshot && speedAttached === wantSpeed) {
		return;
	}

	if (wantScreenshot) {
		ytpRightControls.prepend(screenshotButton);
	} else {
		screenshotButton.remove();
	}

	if (wantSpeed) {
		for (var i = speedButtons.length - 1; i >= 0; i--) {
			ytpRightControls.prepend(speedButtons[i]);
		}
		HighlightActiveSpeed();
	} else {
		RemoveSpeedButtons();
	}

	ytpRightControls.prepend(extrasToggleButton);
}

var captureNoticeTimer = null;

function ShowCaptureNotice(message) {
	var notice = document.getElementById('syt-capture-notice');
	if (!notice) {
		notice = document.createElement('div');
		notice.id = 'syt-capture-notice';
		notice.setAttribute('role', 'status');
		document.documentElement.appendChild(notice);
	}
	notice.textContent = message;
	notice.classList.add('syt-capture-notice-visible');
	if (captureNoticeTimer !== null) {
		clearTimeout(captureNoticeTimer);
	}
	captureNoticeTimer = setTimeout(function() {
		notice.classList.remove('syt-capture-notice-visible');
		captureNoticeTimer = null;
	}, 2500);
}

function CaptureScreenshot() {
	var player = document.getElementsByClassName("video-stream")[0];
	if (!player || !player.videoWidth || !player.videoHeight) {
		return;
	}

	var title = SanitizeFilename(GetVideoTitle());
	var filename = (title ? title + ' ' : '') + FormatTimestamp(player.currentTime) + '.' + extension;

	var canvas = document.createElement("canvas");
	canvas.width = player.videoWidth;
	canvas.height = player.videoHeight;
	canvas.getContext('2d').drawImage(player, 0, 0, canvas.width, canvas.height);

	var downloadLink = document.createElement("a");
	downloadLink.download = filename;

	function DownloadBlob(blob) {
		if (!blob) {
			ShowCaptureNotice('Could not save screenshot');
			return;
		}
		var objectUrl = URL.createObjectURL(blob);
		downloadLink.href = objectUrl;
		downloadLink.click();
		setTimeout(function() {
			URL.revokeObjectURL(objectUrl);
		}, 1000);
	}

	async function ClipboardBlob(blob) {
		if (!blob) {
			ShowCaptureNotice('Could not copy screenshot to clipboard');
			return;
		}
		try {
			await navigator.clipboard.write([
				new ClipboardItem({ 'image/png': blob })
			]);
		} catch (e) {
			ShowCaptureNotice('Could not copy screenshot to clipboard');
		}
	}

	// If clipboard copy is needed generate png (clipboard only supports png)
	if (screenshotFunctionality == 1 || screenshotFunctionality == 2) {
		canvas.toBlob(async function (blob) {
			await ClipboardBlob(blob);
			// Also download it if it's needed and it's in the correct format
			if (screenshotFunctionality == 2 && screenshotFormat === 'png') {
				DownloadBlob(blob);
			}
		}, 'image/png');
	}

	// Create and download image in the selected format if needed
	if (screenshotFunctionality == 0 || (screenshotFunctionality == 2 && screenshotFormat !== 'png')) {
		canvas.toBlob(async function (blob) {
			DownloadBlob(blob);
		}, 'image/' + screenshotFormat);
	}
}

var screenshotButton = document.createElement("button");
screenshotButton.className = "screenshotButton ytp-button";
screenshotButton.title = "Screenshot";
screenshotButton.setAttribute("aria-label", "Take screenshot");
screenshotButton.innerHTML =
	'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">' +
		'<path fill="#fff" d="M12 15.5A3.5 3.5 0 1 0 12 8.5a3.5 3.5 0 0 0 0 7zM9 3l-1.83 2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2h-3.17L15 3H9z"></path>' +
	'</svg>';
screenshotButton.onclick = CaptureScreenshot;

function UpdateExtrasToggle() {
	var label = playerExtrasVisible ? "Hide extra controls" : "Show extra controls";
	extrasToggleButton.title = label;
	extrasToggleButton.setAttribute("aria-label", label);
	extrasToggleButton.setAttribute("aria-expanded", playerExtrasVisible ? "true" : "false");
	extrasToggleButton.classList.toggle("syt-extras-collapsed", !playerExtrasVisible);
}

var extrasToggleButton = document.createElement("button");
extrasToggleButton.className = "syt-extras-toggle ytp-button";
extrasToggleButton.type = "button";
extrasToggleButton.innerHTML =
	'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">' +
		'<path fill="#fff" d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"></path>' +
	'</svg>';
extrasToggleButton.onclick = function(e) {
	e.preventDefault();
	e.stopPropagation();
	playerExtrasVisible = !playerExtrasVisible;
	chrome.storage.sync.set({ playerExtrasVisible: playerExtrasVisible });
	UpdateExtrasToggle();
	AddScreenshotButton();
};
UpdateExtrasToggle();

function createSpeedButton(rate, label) {
	var button = document.createElement("button");
	button.className = "ytp-button SYText";
	button.textContent = label;
	button.title = label;
	button.setAttribute("aria-label", label + " playback speed");
	button.onclick = function() {
		SetPlaybackRate(rate);
	};
	return button;
}

var SPEED_PRESETS = [
	{ rate: 1, label: "1x", key: "q" },
	{ rate: 1.25, label: "1.25x", key: "a" },
	{ rate: 1.5, label: "1.5x", key: "s" },
	{ rate: 2, label: "2x", key: "w" }
];

var speedButtons = [];
var speedButtonsByRate = {};
var speedButtonsByKey = {};

for (var i = 0; i < SPEED_PRESETS.length; i++) {
	var preset = SPEED_PRESETS[i];
	var speedButton = createSpeedButton(preset.rate, preset.label);
	speedButtons.push(speedButton);
	speedButtonsByRate[preset.rate] = speedButton;
	speedButtonsByKey[preset.key] = speedButton;
}

document.addEventListener('ratechange', function(e) {
	if (e.target && e.target.tagName === 'VIDEO') {
		HighlightActiveSpeed();
	}
}, true);

chrome.storage.sync.get(['screenshotKey', 'playbackSpeedButtons', 'screenshotFunctionality', 'screenshotFileFormat', 'playerExtrasVisible'], function(result) {
	screenshotKey = !!result.screenshotKey;
	playbackSpeedButtons = !!result.playbackSpeedButtons;
	if (result.playerExtrasVisible !== undefined) {
		playerExtrasVisible = !!result.playerExtrasVisible;
	}
	ApplyFileFormat(result.screenshotFileFormat);
	ApplyFunctionality(result.screenshotFunctionality);
	UpdateExtrasToggle();
	AddScreenshotButton();
});

chrome.storage.onChanged.addListener(function(changes, area) {
	if (area !== 'sync') {
		return;
	}

	if (changes.screenshotKey) {
		screenshotKey = !!changes.screenshotKey.newValue;
	}
	if (changes.screenshotFileFormat) {
		ApplyFileFormat(changes.screenshotFileFormat.newValue);
	}
	if (changes.screenshotFunctionality) {
		ApplyFunctionality(changes.screenshotFunctionality.newValue);
	}
	if (changes.playbackSpeedButtons) {
		playbackSpeedButtons = !!changes.playbackSpeedButtons.newValue;
		AddScreenshotButton();
	}
	if (changes.playerExtrasVisible) {
		playerExtrasVisible = changes.playerExtrasVisible.newValue !== false;
		UpdateExtrasToggle();
		AddScreenshotButton();
	}
});

document.addEventListener('keydown', function(e) {
	// Leave browser and system shortcuts such as Ctrl+S alone
	if (e.ctrlKey || e.altKey || e.metaKey) {
		return;
	}

	if (document.activeElement.contentEditable === 'true' || document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA' || document.activeElement.contentEditable === 'plaintext')
		return true;

	if (playbackSpeedButtons) {
		var speedShortcut = speedButtonsByKey[e.key];
		if (speedShortcut) {
			speedShortcut.click();
			e.preventDefault();
			return false;
		}
	}

	if (screenshotKey && e.key === 'p') {
		CaptureScreenshot();
		e.preventDefault();
		return false;
	}
});

var observedPlayer = null;
var attachTimer = null;
var playerObserver = new MutationObserver(ScheduleAttachButton);
var finderObserver = new MutationObserver(function() {
	if (GetPlayerRoot()) {
		finderObserver.disconnect();
		ScheduleAttachButton();
	}
});

function GetPlayerRoot() {
	return document.querySelector('#movie_player, #shorts-player, ytd-player, .html5-video-player');
}

function ScheduleAttachButton() {
	if (attachTimer !== null) {
		return;
	}
	attachTimer = setTimeout(function() {
		attachTimer = null;
		AddScreenshotButton();
		WatchPlayer();
	}, 80);
}

function WatchPlayer() {
	var root = GetPlayerRoot();
	if (!root) {
		if (observedPlayer) {
			playerObserver.disconnect();
			observedPlayer = null;
		}
		var app = document.querySelector('ytd-app') || document.body;
		finderObserver.observe(app, {
			childList: true,
			subtree: true
		});
		return;
	}

	finderObserver.disconnect();

	if (root === observedPlayer && observedPlayer.isConnected) {
		return;
	}

	playerObserver.disconnect();
	observedPlayer = root;
	playerObserver.observe(root, {
		childList: true,
		subtree: true
	});
}

document.addEventListener('yt-navigate-finish', ScheduleAttachButton);
document.addEventListener('yt-page-data-updated', ScheduleAttachButton);

AddScreenshotButton();
WatchPlayer();
