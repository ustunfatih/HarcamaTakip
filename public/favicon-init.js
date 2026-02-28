(function () {
  var size = 180;
  var canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  var ctx = canvas.getContext('2d');

  var grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(1, '#4ade80');
  ctx.fillStyle = grad;

  var radius = 40;
  ctx.beginPath();
  ctx.moveTo(radius, 0);
  ctx.lineTo(size - radius, 0);
  ctx.quadraticCurveTo(size, 0, size, radius);
  ctx.lineTo(size, size - radius);
  ctx.quadraticCurveTo(size, size, size - radius, size);
  ctx.lineTo(radius, size);
  ctx.quadraticCurveTo(0, size, 0, size - radius);
  ctx.lineTo(0, radius);
  ctx.quadraticCurveTo(0, 0, radius, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'white';
  ctx.font = 'bold 110px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('\u20BA', size / 2, size / 1.85);

  var dataUrl = canvas.toDataURL('image/png');

  var linkFavicon = document.createElement('link');
  linkFavicon.rel = 'icon';
  linkFavicon.href = dataUrl;
  document.head.appendChild(linkFavicon);

  var linkApple = document.createElement('link');
  linkApple.rel = 'apple-touch-icon';
  linkApple.href = dataUrl;
  document.head.appendChild(linkApple);
})();
