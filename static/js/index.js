window.HELP_IMPROVE_VIDEOJS = false;

var INTERP_BASE = "./static/interpolation/stacked";
var NUM_INTERP_FRAMES = 240;

var interp_images = [];
function preloadInterpolationImages() {
  for (var i = 0; i < NUM_INTERP_FRAMES; i++) {
    var path = INTERP_BASE + '/' + String(i).padStart(6, '0') + '.jpg';
    interp_images[i] = new Image();
    interp_images[i].src = path;
  }
}

function setInterpolationImage(i) {
  var image = interp_images[i];
  image.ondragstart = function() { return false; };
  image.oncontextmenu = function() { return false; };
  $('#interpolation-image-wrapper').empty().append(image);
}


document.addEventListener('DOMContentLoaded', function() {
  var samples = [
    '00016_00001_00', '00019_00091_03', '00021_00001_03', '00024_00083_00',
    '00028_00001_00', '00034_00031_01', '00036_00001_01', '00087_00001_02', 
    '00122_Inner_00041_01', '00135_Inner_00006_00', '00136_Inner_00051_01', 
    '00136_Outer_00021_01', '00137_Inner_00071_00', '00147_Inner_00021_00', 
    '00152_Inner_00011_00', '00154_Inner_00041_00', '00160_Inner_00101_02', 
    '00160_Outer_00131_00', '00163_Inner_00081_01', '00163_Outer_00011_00', 
    '00168_Inner_00081_01', '00175_Inner_00071_01', '00176_Inner_00071_00',
    '00180_Inner_00021_01', '00188_Inner_00051_00'
  ];
  var table = document.querySelector('.comparison-table');
  var body = table.tBodies[0];
  var methods = Array.from(table.querySelectorAll('th[data-method]'), function(header) {
    return header.dataset.method;
  });
  var gtIndex = methods.indexOf('GT');
  var rowPlayback = new WeakMap();
  var rowObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      rowPlayback.get(entry.target)(entry.isIntersecting);
    });
  });

  samples.forEach(function(sample) {
    var row = body.insertRow();
    var image = document.createElement('img');
    image.alt = 'Input image for ' + sample;
    image.loading = 'lazy';
    image.src = './static/images/3D/' + sample + '.png';
    row.insertCell().appendChild(image);

    var videos = methods.map(function(method) {
      var video = document.createElement('video');
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.setAttribute('aria-label', method + ' result for ' + sample);
      video.dataset.src = './static/videos/3D/' + method + '/' + sample + '_video.mp4';
      row.insertCell().appendChild(video);
      return video;
    });

    var leader = videos[gtIndex];
    var followers = videos.filter(function(video) { return video !== leader; });
    var ready;
    var visible;

    function alignFollowers(tolerance) {
      var time = leader.currentTime;
      followers.forEach(function(video) {
        if (!video.seeking && Math.abs(video.currentTime - time) > tolerance) {
          video.currentTime = time;
        }
      });
    }

    function trackPlayback() {
      if (leader.paused || leader.seeking) return;

      followers.forEach(function(video) {
        if (video.seeking) return;

        var drift = leader.currentTime - video.currentTime;
        // The end and start of a loop are adjacent on the playback timeline.
        drift -= Math.round(drift / leader.duration) * leader.duration;
        if (Math.abs(drift) > 0.3) {
          video.currentTime = leader.currentTime;
        }
        // Correct small differences without a seek, which requires decoding from a keyframe.
        var correction = Math.abs(drift) > 0.04 ? Math.sign(drift) * 0.1 : 0;
        var rate = leader.playbackRate * (1 + correction);
        if (video.playbackRate !== rate) video.playbackRate = rate;
      });
    }

    function pauseFollowers() {
      followers.forEach(function(video) { video.pause(); });
    }

    leader.addEventListener('playing', function() {
      alignFollowers(0.12);
      followers.forEach(function(video) { video.play().catch(function() {}); });
    });
    leader.addEventListener('timeupdate', trackPlayback);
    leader.addEventListener('pause', pauseFollowers);
    leader.addEventListener('waiting', pauseFollowers);
    leader.addEventListener('seeked', function() { alignFollowers(1 / 30); });

    rowPlayback.set(row, async function(isVisible) {
      visible = isVisible;
      if (!visible) {
        leader.pause();
        return;
      }
      if (!ready) {
        ready = Promise.all(videos.map(function(video) {
          return new Promise(function(resolve) {
            video.addEventListener('canplay', resolve, { once: true });
            video.src = video.dataset.src;
          });
        }));
      }
      await ready;
      if (visible) leader.play().catch(function() {});
    });
    rowObserver.observe(row);
  });
});


$(document).ready(function() {
    // Check for click events on the navbar burger icon
    $(".navbar-burger").click(function() {
      // Toggle the "is-active" class on both the "navbar-burger" and the "navbar-menu"
      $(".navbar-burger").toggleClass("is-active");
      $(".navbar-menu").toggleClass("is-active");

    });

    var options = {
			slidesToScroll: 1,
			slidesToShow: 3,
			loop: true,
			infinite: true,
			autoplay: false,
			autoplaySpeed: 3000,
    }

		// Initialize all div with carousel class
    var carousels = bulmaCarousel.attach('.carousel', options);

    // Loop on each carousel initialized
    for(var i = 0; i < carousels.length; i++) {
    	// Add listener to  event
    	carousels[i].on('before:show', state => {
    		console.log(state);
    	});
    }

    // Access to bulmaCarousel instance of an element
    var element = document.querySelector('#my-element');
    if (element && element.bulmaCarousel) {
    	// bulmaCarousel instance is available as element.bulmaCarousel
    	element.bulmaCarousel.on('before-show', function(state) {
    		console.log(state);
    	});
    }

    /*var player = document.getElementById('interpolation-video');
    player.addEventListener('loadedmetadata', function() {
      $('#interpolation-slider').on('input', function(event) {
        console.log(this.value, player.duration);
        player.currentTime = player.duration / 100 * this.value;
      })
    }, false);*/
    preloadInterpolationImages();

    $('#interpolation-slider').on('input', function(event) {
      setInterpolationImage(this.value);
    });
    setInterpolationImage(0);
    $('#interpolation-slider').prop('max', NUM_INTERP_FRAMES - 1);

    bulmaSlider.attach();

})
