'use strict';
window.NummirockLivetoConfig = {
  dropId: 'b5eb84b4-a09c-4192-a9ae-0d8dbf535ae0',

  // ================================================================
  // SUORA KASSASIIRTYMÄ — ETSI: directCheckoutEnabled
  // POISTA KÄYTÖSTÄ: vaihda alla true -> false ja julkaise tämä tiedosto.
  // Tällöin Jatka ostoskoriin käyttää vain Liveton virallista open/event-
  // komentoa. Tuotelistauksiin, koriinlisäykseen tai CMS-sectioneihin
  // ei tarvitse koskea. Myös direct-checkout.js:n voi jättää lataamatta.
  //
  // true käyttää Liveton SISÄISTÄ /checkout-reittiä. Tämä EI ole Liveton
  // dokumentoitu API-sopimus ja saattaa muuttua Liveton päivityksissä.
  // Jos kassa ei enää avaudu oikein, aseta heti false. Latausvirheeseen
  // on varatapa, mutta muuttunutta sisäistä näkymää ei aina voi havaita
  // automaattisesti eri alkuperässä olevan iframen ulkopuolelta.
  //
  // CMS: lataa tämä yhteinen asetustiedosto kerran sivupohjassa ennen
  // direct-checkout.js:ää ja app.js:ää. Älä kopioi kytkintä sectioneihin.
  // Tämä on julkinen kauppatunniste; älä lisää tähän salaisia avaimia.
  // ================================================================
  // Käyttöönotettu 15.12.2026: vain aktiivinen, palvelimelta vahvistettu kori
  // näyttää kassapainikkeen. Adapteri vaihtaa saman upotuksen hash-näkymää.
  // Ei upotuksen uudelleenlatausta tai tuotteiden uudelleenlisäystä.
  directCheckoutEnabled: true,

  // TESTATTU LIVETO-VERSIO SUORALLE KASSASIIRTYMÄLLE.
  // Pin lukitaan ennen upotuksen alustusta. Näin @master-uudelleenohjaus
  // ei tee uutta dokumenttilatausta kassaa avattaessa. Tämä pin koskee
  // vain true-tilaa; false käyttää Liveton normaalia @master-upotusta.
  // Liveto-päivityksen yhteydessä testaa uusi versio tai poista kytkin.
  checkoutEmbedUrl: 'https://cdnpub.liveto.io/js/mfe/dropEmbed/4c535f6/index.html'
};
