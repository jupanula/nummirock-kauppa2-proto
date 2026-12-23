'use strict';
// One shared source per promo, used by all prototype pages. In the CMS these
// become linked/shared section instances, not copied per-page content.
// This file contains editorial promotion only: no SDK, prices or cart calls.
(()=>{
 const content={
  "tickets": "<h2>Onhan lippu jo taskussa?</h2><p>Vieläkö festariliput puuttuvat? Lisää liput samaan Liveton ostoskoriin muiden ostostesi kanssa.</p><a href=\"liput.html\">Katso liput →</a>",
  "shop": "<h2>Osta samalla viralliset Nummirock-tuotteet</h2><p>Pue Nummi päälle ja nappaa festarimuisto mukaan. Löydät Shopista vaatteet, asusteet ja muut viralliset Nummirock-tuotteet.</p><div class=\"shop-promo__images\"><img src=\"https://storage.googleapis.com/liveto-api/uploads/product_images/5aea5419098d3768f1a0359c1b4153663406d9f2335ba19f52949564b83ae1ca.png\" alt=\"Nummirock-huppari\" loading=\"lazy\" width=\"120\" height=\"120\"><img src=\"https://storage.googleapis.com/liveto-api/uploads/product_images/e5d60a338b0101bcbd601f3ce7da828916c12ca746bd08ca8b0b468add192a22.png\" alt=\"Nummirock-kollaripaita\" loading=\"lazy\" width=\"120\" height=\"120\"><img src=\"https://storage.googleapis.com/liveto-api/uploads/product_images/f896076266100cf9d844dfa205af7432a3c9cd29cede7805dd2ff235f2d316c6.png\" alt=\"Nummirock-sukat\" loading=\"lazy\" width=\"120\" height=\"120\"><img src=\"https://storage.googleapis.com/liveto-api/uploads/product_images/233172088196a15d184920b37790559cf8e9d7b62f6534e847928b291beba2ff.png\" alt=\"Nummirock-juomapullo\" loading=\"lazy\" width=\"120\" height=\"120\"></div><a href=\"shop.html\">Tutustu Shopiin →</a>",
  "extras": "<h2>Nummirockin lisäpalvelut</h2><p>Oma Hevimaja, glamping tai sähköpaikka matkakodille? Tutustu vaihtoehtoihin ja suunnittele oma festarikesäsi.</p><a href=\"lisapalvelut.html\">Tutustu lisäpalveluihin →</a>"
};
 document.querySelectorAll('[data-shared-promo]').forEach(section=>{
  const key=section.dataset.sharedPromo;
  if(!Object.prototype.hasOwnProperty.call(content,key))return;
  section.classList.add('shared-promo',key==='tickets'?'tickets-promo':key==='shop'?'shop-promo':'extras-promo');
  section.innerHTML=content[key];
  const heading=section.querySelector('h2');
  heading.id=section.id+'-title';section.setAttribute('aria-labelledby',heading.id);
 });
})();
