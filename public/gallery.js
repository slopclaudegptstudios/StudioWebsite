const dialog = document.querySelector('dialog')
const images = [...document.querySelectorAll('.shots img')]
let current = 0
function show(i) {
  current = (i + images.length) % images.length
  const image = images[current]
  dialog.querySelector('img').src = image.src
  dialog.querySelector('img').alt = image.alt
  dialog.querySelector('span').textContent = image.alt
  if (!dialog.open) dialog.showModal()
}
images.forEach((image,i) => image.parentNode.onclick = () => show(i))
document.querySelector('#prev').onclick = () => show(current - 1)
document.querySelector('#next').onclick = () => show(current + 1)
document.querySelector('#close').onclick = () => dialog.close()
dialog.onkeydown = e => {
  if (e.key === 'ArrowRight') show(current + 1)
  if (e.key === 'ArrowLeft') show(current - 1)
}
