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
  // TILA 15.12.2026: POIS KÄYTÖSTÄ. Selaintesti havaitsi lisäyskomennon
  // toistumisen ja sivunvaihdon jälkeisen paluun lippunäkymään.
  // Älä aseta true ennen adapterin korjausta ja uutta kokonaistestiä.
  directCheckoutEnabled: false
};
