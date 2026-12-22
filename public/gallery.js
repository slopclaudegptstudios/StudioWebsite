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
if (location.protocol !== 'file:') {
  const form = document.createElement('form')
  form.innerHTML = `<h2>Send feedback</h2>
  <label>Topic <select name="category"><option>Bug</option><option>Suggestion</option><option>Balance</option><option>Other</option></select></label>
  <label hidden>Website <input name="website" tabindex="-1" autocomplete="off"></label>
  <p><label>Your feedback<textarea required minlength="8" maxlength="1200" name="text" rows="5" placeholder="What happened? What would you change?"></textarea></label></p>
  <p>Keep personal details and links out of your message. One submission per game every five minutes per network address.</p>
  <button class="cta">Send feedback</button> <output role="status"></output>`
  document.querySelector('main').append(form)
  form.onsubmit = async e => {
    e.preventDefault()
    const button = form.querySelector('button')
    const output = form.querySelector('output')
    button.disabled = true
    output.textContent = 'Sending…'
    try {
      const data = Object.fromEntries(new FormData(form))
      data.game = location.pathname.split('/')[1]
      const response = await fetch('/.netlify/functions/feedback', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      output.textContent = (await response.json()).message
      if(response.ok) form.reset()
    } catch {output.textContent = 'Could not send. Please try again later.'}
    finally {button.disabled = false}
  }
}
