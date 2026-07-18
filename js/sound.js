function playSound(fileName) {
  var audio = new Audio('Sounds/' + fileName);
  audio.play().catch(function () {});
}
