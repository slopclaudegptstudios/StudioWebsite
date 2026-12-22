if(location.protocol==='file:'){
  const link=document.createElement('a')
  link.className='cta'
  link.href='https://studiowebsite-a70i.netlify.app/'+(document.currentScript.dataset.game==='ideas'?'suggestions.html':document.currentScript.dataset.game+'/')+'#submit'
  link.textContent='Open the live submission form ↗'
  document.querySelector('main').append(link)
} else {
const game = document.currentScript.dataset.game
const idea = game === 'ideas'
const form = document.createElement('form')
form.id='submit'
form.innerHTML = `<h2>${idea ? 'Your game idea' : 'Send feedback'}</h2>
  ${idea ? '<label>Working title<input type="text" name="title" required maxlength="80"></label>' :
  '<label>Topic <select name="category"><option>Bug</option><option>Suggestion</option><option>Balance</option><option>Other</option></select></label>'}
  <label hidden>Website <input name="website" tabindex="-1" autocomplete="off"></label>
  <p><label>${idea ? 'How would the game work?' : 'Your feedback'}<textarea required minlength="8" maxlength="1200" name="text" rows="5" placeholder="${idea ? 'Imagine a game where…' : 'What happened? What would you change?'}"></textarea></label></p>
  <label>Optional photo or screenshot<br><input type="file" accept="image/jpeg,image/png,image/webp"></label>
  <img alt="Attachment preview" hidden>
  <p>JPG, PNG or WebP up to 8 MB. Images are resized and metadata is removed. Only the studio can review submissions. Leave out links and personal information, including anything visible in the image.</p>
  <p>One ${idea ? 'idea' : 'message per game'} every five minutes per network address.</p>
  <button class="cta">${idea ? 'Submit game idea' : 'Send feedback'}</button> <output role="status"></output>`
document.querySelector('main').append(form)
const file = form.querySelector('[type=file]')
const preview = form.querySelector('img')
const output = form.querySelector('output')
const submit = form.querySelector('button')
let photo = ''
file.onchange = async () => {
  photo = ''
  preview.hidden = true
  output.textContent = ''
  const image = file.files[0]
  if (!image) return
  file.disabled = submit.disabled = true
  try {
    if (!['image/jpeg','image/png','image/webp'].includes(image.type) || image.size > 8000000) throw Error()
    const bitmap = await createImageBitmap(image)
    const canvas = document.createElement('canvas')
    const scale = Math.min(1,1280/Math.max(bitmap.width,bitmap.height))
    canvas.width = Math.max(1,Math.round(bitmap.width*scale))
    canvas.height = Math.max(1,Math.round(bitmap.height*scale))
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
    bitmap.close()
    const encoded = canvas.toDataURL('image/jpeg',0.76)
    if (encoded.length > 950000) throw Error()
    preview.src = encoded
    preview.hidden = false
    photo = encoded.split(',')[1]
  } catch {
    file.value = ''
    output.textContent = 'Attachment removed. Choose a smaller JPG, PNG or WebP image.'
  } finally {file.disabled = submit.disabled = false}
}
form.onsubmit = async event => {
  event.preventDefault()
  if (submit.disabled) return
  submit.disabled = file.disabled = true
  output.textContent = 'Sending…'
  try {
    const data = Object.fromEntries(new FormData(form))
    const endpoint = '/.netlify/functions/feedback'
    const response = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,game,photo})})
    output.textContent = (await response.json()).message
    if (response.ok) {form.reset(); photo=''; preview.hidden=true}
  } catch {output.textContent = 'Could not send. Please try again on the live website.'}
  finally {submit.disabled = file.disabled = false}
}
}
