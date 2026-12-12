const SKYTECH_URL = 'https://skytechbr.vercel.app/';
const SKYTECH_BIO_URL = '';
const WHATSAPP_NUMBER = '5563991073145';
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;

const CONFIG = Object.freeze({
  analytics: Object.freeze({ googleAnalyticsId: '', metaPixelId: '' }),
  socials: {
    instagram: 'https://www.instagram.com/myller_my',
    tiktok: 'https://www.tiktok.com/@myller_my',
    whatsapp: WHATSAPP_URL,
  },
  skytechUrl: SKYTECH_URL,
  skytechBioUrl: SKYTECH_BIO_URL,
  links: [
    {
      title: 'nosso site;)',
      hint: 'Conheça a loja Myller',
      url: 'https://myller-site.vercel.app/#home',
      kind: 'store',
      icon: 'bag',
      image: 'assets/img/vestido-mavi-108.webp',
      imageSrcset:
        'assets/img/vestido-mavi-108.webp 108w, assets/img/vestido-mavi-azul-degrade-480.webp 480w',
    },
    {
      title: 'Nosso WhatsApp 🌀',
      hint: 'Fale com a Myller',
      url: WHATSAPP_URL,
      kind: 'whatsapp',
      icon: 'whatsapp',
    },
    {
      title: 'Instagram',
      hint: 'Novidades e looks',
      url: 'https://www.instagram.com/myller_my',
      kind: 'instagram',
      icon: 'instagram',
    },
    {
      title: 'Girls myller 💋',
      hint: 'Entre para o grupo',
      url: 'https://chat.whatsapp.com/GygVvCUfcaLH4f5D1X6rP3',
      kind: 'community',
      icon: 'people',
      image: 'assets/img/conjunto-lyris-108.webp',
      imageSrcset:
        'assets/img/conjunto-lyris-108.webp 108w, assets/img/conjunto-lyris-480.webp 480w',
    },
    {
      title: 'Skytech',
      hint: 'Tecnologia que move o futuro',
      url: SKYTECH_URL,
      kind: 'skytech',
      image: 'assets/img/skytech-logo-horizontal.png',
    },
  ],
});

const icons = {
  bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 12H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>',
  whatsapp:
    '<svg class="brand-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967c-.273-.099-.471-.148-.67.15c-.197.297-.767.966-.94 1.164c-.173.199-.347.223-.644.075c-.297-.15-1.255-.463-2.39-1.475c-.883-.788-1.48-1.761-1.653-2.059c-.173-.297-.018-.458.13-.606c.134-.133.298-.347.446-.52s.198-.298.298-.497c.099-.198.05-.371-.025-.52s-.669-1.612-.916-2.207c-.242-.579-.487-.5-.669-.51a13 13 0 0 0-.57-.01c-.198 0-.52.074-.792.372c-.272.297-1.04 1.016-1.04 2.479c0 1.462 1.065 2.875 1.213 3.074s2.096 3.2 5.077 4.487c.709.306 1.262.489 1.694.625c.712.227 1.36.195 1.871.118c.571-.085 1.758-.719 2.006-1.413s.248-1.289.173-1.413c-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214l-3.741.982l.998-3.648l-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884c2.64 0 5.122 1.03 6.988 2.898a9.82 9.82 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.82 11.82 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.9 11.9 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 0 0-3.48-8.413"/></svg>',
  instagram:
    '<svg class="brand-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7.03.084c-1.277.06-2.149.264-2.91.563a5.9 5.9 0 0 0-2.124 1.388a5.9 5.9 0 0 0-1.38 2.127C.321 4.926.12 5.8.064 7.076s-.069 1.688-.063 4.947s.021 3.667.083 4.947c.061 1.277.264 2.149.563 2.911c.308.789.72 1.457 1.388 2.123a5.9 5.9 0 0 0 2.129 1.38c.763.295 1.636.496 2.913.552c1.278.056 1.689.069 4.947.063s3.668-.021 4.947-.082c1.28-.06 2.147-.265 2.91-.563a5.9 5.9 0 0 0 2.123-1.388a5.9 5.9 0 0 0 1.38-2.129c.295-.763.496-1.636.551-2.912c.056-1.28.07-1.69.063-4.948c-.006-3.258-.02-3.667-.081-4.947c-.06-1.28-.264-2.148-.564-2.911a5.9 5.9 0 0 0-1.387-2.123a5.9 5.9 0 0 0-2.128-1.38c-.764-.294-1.636-.496-2.914-.55C15.647.009 15.236-.006 11.977 0S8.31.021 7.03.084m.14 21.693c-1.17-.05-1.805-.245-2.228-.408a3.7 3.7 0 0 1-1.382-.895a3.7 3.7 0 0 1-.9-1.378c-.165-.423-.363-1.058-.417-2.228c-.06-1.264-.072-1.644-.08-4.848c-.006-3.204.006-3.583.061-4.848c.05-1.169.246-1.805.408-2.228c.216-.561.477-.96.895-1.382a3.7 3.7 0 0 1 1.379-.9c.423-.165 1.057-.361 2.227-.417c1.265-.06 1.644-.072 4.848-.08c3.203-.006 3.583.006 4.85.062c1.168.05 1.804.244 2.227.408c.56.216.96.475 1.382.895s.681.817.9 1.378c.165.422.362 1.056.417 2.227c.06 1.265.074 1.645.08 4.848c.005 3.203-.006 3.583-.061 4.848c-.051 1.17-.245 1.805-.408 2.23c-.216.56-.477.96-.896 1.38a3.7 3.7 0 0 1-1.378.9c-.422.165-1.058.362-2.226.418c-1.266.06-1.645.072-4.85.079s-3.582-.006-4.848-.06m9.783-16.192a1.44 1.44 0 1 0 1.437-1.442a1.44 1.44 0 0 0-1.437 1.442M5.839 12.012a6.161 6.161 0 1 0 12.323-.024a6.162 6.162 0 0 0-12.323.024M8 12.008A4 4 0 1 1 12.008 16A4 4 0 0 1 8 12.008"/></svg>',
  people:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 3.5 4.8"/></svg>',
};

const linksHost = document.querySelector('#links');
for (const link of CONFIG.links) {
  const item = document.createElement('li');
  item.className = 'links__item';
  const card = document.createElement('a');
  card.className = 'link-card';
  card.dataset.kind = link.kind;
  card.href = link.url;
  card.target = '_blank';
  card.rel = 'noopener noreferrer';
  const thumbnail = link.image
    ? '<img src="' +
      link.image +
      '"' +
      (link.imageSrcset ? ' srcset="' + link.imageSrcset + '"' : '') +
      ' sizes="54px" alt="" width="54" height="54" loading="lazy" decoding="async">'
    : icons[link.icon];
  card.innerHTML =
    '<span class="link-card__thumb">' +
    thumbnail +
    '</span><span class="link-card__copy"><span class="link-card__title"></span><span class="link-card__hint"></span></span>';
  card.querySelector('.link-card__title').textContent = link.title;
  card.querySelector('.link-card__hint').textContent = link.hint;
  item.append(card);
  linksHost.append(item);
}

for (const social of document.querySelectorAll('[data-social]')) {
  social.href = CONFIG.socials[social.dataset.social];
}

const skytechCredit = document.querySelector('[data-skytech-credit]');
const skytechUrl = CONFIG.skytechUrl || CONFIG.skytechBioUrl;
if (skytechUrl) {
  const skytech = document.createElement('a');
  skytech.className = 'skytech-link';
  const creditLabel = document.createElement('span');
  creditLabel.id = 'skytech-credit-label';
  creditLabel.textContent = 'Feito por Skytech';
  skytech.append(creditLabel);
  skytech.setAttribute('aria-label', 'Site da Skytech');
  skytech.setAttribute('aria-labelledby', creditLabel.id);
  const url = new URL(skytechUrl);
  url.searchParams.set('utm_source', 'bio-myller');
  url.searchParams.set('utm_medium', 'watermark');
  skytech.href = url.href;
  skytech.target = '_blank';
  skytech.rel = 'noopener noreferrer';
  skytechCredit.replaceChildren(skytech);
}
