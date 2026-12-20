'use strict';
window.NummirockLivetoConfig = {
  // VALCO-TUOTTEIDEN ID:T - myytävän variantin variants[].id, EI tuotekategoria.
  // Nämä ovat Nummirock Shopin TESTI-tuotteita; omaa Valco-kategoriaa ei tarvita.
  // Kun testituote korvataan tai luodaan uudelleen, päivitä vastaava ID TÄSSÄ
  // ja julkaise asetustiedosto. Valco-sivu ja Shopin lisatietolinkit käyttävät
  // samaa määritystä. Puuttuvaa ID:ta ei korvata nimihakuun perustuvalla arvauksella.
  featuredProductIds: { valcoHeadphones: 81091, valcoSpeaker: 81092 },

  dropId: 'b5eb84b4-a09c-4192-a9ae-0d8dbf535ae0',

  // ================================================================
  // SUORA KASSASIIRTYMÄ — ETSI: directCheckoutEnabled
  // POISTA KÄYTÖSTÄ: vaihda alla true -> false ja julkaise tämä tiedosto.
  // Tällöin Jatka ostoskoriin käyttää vain Liveton virallista open/event-
  // komentoa. Tuotelistauksiin, koriinlisäykseen tai CMS-sectioneihin
  // ei tarvitse koskea. Jos jätät direct-checkout.js:n lataamatta,
  // aseta myös tämä kytkin false.
  //
  // true käyttää Liveton SISÄISTÄ /checkout-reittiä. Tämä EI ole Liveton
  // dokumentoitu API-sopimus ja saattaa muuttua Liveton päivityksissä.
  // Jos kassa ei enää avaudu oikein, aseta heti false. True-tilan avausvirhe
  // näyttää virheilmoituksen, ei tapahtumavalintaa. Sisäisen näkymän
  // muutosta ei aina voi havaita cross-origin-kehyksen ulkopuolelta.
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
