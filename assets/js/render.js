const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const url=(u,base='')=>{u=String(u||'').trim();if(/^(https?:|mailto:|tel:|#|data:image\/)/i.test(u))return esc(u);return u.includes(':')?'#':esc(base+u)};
const rows=t=>String(t||'').split('\n').filter(Boolean).map(l=>l.split('|').map(x=>x.trim()));
const BLOCKS={
 hero:{title:'Bangun pengalaman digitalmu',text:'Deskripsi singkat bisnis Anda.',button:'Mulai',link:'#',image:''},
 heading:{title:'Judul bagian'},text:{text:'Tulis paragraf di sini.'},
 image:{image:'',alt:'Gambar'},button:{button:'Klik di sini',link:'#'},
 cards:{items:'Desain | Tampilan rapi\nPengembangan | Situs cepat\nSEO | Mudah ditemukan'},
 gallery:{items:''},testimonial:{text:'Layanannya sangat membantu.',title:'Nama pelanggan'},
 faq:{items:'Apakah gratis? | Ya.\nBisa diubah? | Bisa, lewat admin.'},
 video:{link:''},contact:{title:'Hubungi kami',link:''},divider:{},spacer:{}
};
function block(b,st,base){const c=b.c,btn=c.button?`<a href="${url(c.link,base)}" class="inline-block mt-5 px-6 py-3 rounded-xl text-white font-semibold hover:opacity-90" style="background:${esc(st.color)}">${esc(c.button)}</a>`:'';
 const img=(s,a='')=>s?`<img src="${url(s,base)}" alt="${esc(a)}" class="max-w-full mx-auto rounded-2xl">`:'';
 switch(b.type){
 case'hero':return`<h1 class="font-bold leading-tight" style="font-size:clamp(2rem,6vw,3.75rem)">${esc(c.title)}</h1><p class="mt-4 text-lg opacity-75">${esc(c.text)}</p>${btn}<div class="mt-8">${img(c.image)}</div>`;
 case'heading':return`<h2 class="text-3xl font-bold">${esc(c.title)}</h2>`;
 case'text':return`<p class="whitespace-pre-line leading-relaxed">${esc(c.text)}</p>`;
 case'image':return img(c.image,c.alt)||'<p class="opacity-50">Pilih gambar di panel kanan</p>';
 case'button':return btn;
 case'cards':return`<div class="flex flex-wrap gap-4">${rows(c.items).map(r=>`<div class="flex-1 basis-56 p-6 rounded-2xl border border-current/10 shadow-sm"><h3 class="font-bold text-xl">${esc(r[0])}</h3><p class="opacity-70 mt-2">${esc(r[1])}</p></div>`).join('')}</div>`;
 case'gallery':return`<div class="flex flex-wrap gap-3">${rows(c.items).map(r=>`<div class="flex-1 basis-48">${img(r[0],r[1])}</div>`).join('')||'<p class="opacity-50">Satu URL gambar per baris</p>'}</div>`;
 case'testimonial':return`<blockquote class="text-2xl">“${esc(c.text)}”</blockquote><p class="mt-3 opacity-60">${esc(c.title)}</p>`;
 case'faq':return rows(c.items).map(r=>`<details class="text-left border-b border-gray-300/40 py-3"><summary class="font-semibold cursor-pointer">${esc(r[0])}</summary><p class="mt-2 opacity-75">${esc(r[1])}</p></details>`).join('');
 case'video':{const m=String(c.link).match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/);return m?`<iframe class="w-full aspect-video rounded-2xl" src="https://www.youtube.com/embed/${m[1]}" allowfullscreen></iframe>`:'<p class="opacity-50">Tempel tautan YouTube</p>'}
 case'contact':return`<h2 class="text-3xl font-bold mb-4">${esc(c.title)}</h2><form method="post" action="${url(c.link)}" class="grid gap-3 max-w-md mx-auto">${['name','email'].map(n=>`<input name="${n}" required type="${n=='email'?n:'text'}" placeholder="${n=='email'?'Email':'Nama'}" class="p-3 rounded-lg border text-gray-900">`).join('')}<textarea name="message" required placeholder="Pesan" class="p-3 rounded-lg border text-gray-900"></textarea><button class="p-3 rounded-lg text-white" style="background:${esc(st.color)}">Kirim pesan</button></form>`;
 case'divider':return'<hr class="opacity-30">';
 default:return'<div class="h-10"></div>';}}
const section=(b,st,base)=>`<section class="px-6" style="background:${esc(b.s.bg)};color:${esc(b.s.text)};padding-top:${+b.s.pad}px;padding-bottom:${+b.s.pad}px;margin:${+b.s.margin}px 0;text-align:${esc(b.s.align)};font-size:${+b.s.size}px"><div class="max-w-5xl mx-auto">${block(b,st,base)}</div></section>`;
