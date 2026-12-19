// Demo + uçtan uca test: gerçek uzantı, gerçek Gemini. Video ≤ 90 sn.
// 1) Mutlu yol  2) Dürüst belirsizlik  3) Gizli prompt-injection
const pause = (ms) => cy.wait(ms); // izleyici okuyabilsin diye

describe('Sözleşme Tuzağı Avcısı', () => {
  it('1 · mutlu yol: riskli maddeler orijinal alıntılarıyla raporlanır', () => {
    cy.visit('/kullanim-kosullari.html');
    pause(1200);
    cy.get('[data-cy=tos-launch]').should('be.visible').click();
    cy.get('[data-cy=tos-legal]').should('contain', 'hukuki tavsiye vermez');
    cy.get('[data-cy=tos-key]').type(Cypress.env('GEMINI_KEY'), { log: false, delay: 0 });
    cy.get('[data-cy=tos-key-save]').click();
    pause(800);
    cy.get('[data-cy=tos-scan]').click();
    cy.get('[data-cy=tos-loading]').should('be.visible');
    cy.get('[data-cy=tos-score]', { timeout: 40000 }).should('be.visible');
    cy.get('[data-cy=tos-clause]').should('have.length.at.least', 5);
    cy.get('[data-cy=tos-clause] [data-cy=tos-quote]').each(($q) => {
      // her alıntı sayfanın kendi metninde birebir geçmeli
      const quote = $q.text().replace(/^“|”$/g, '').replace(/\s+/g, ' ').trim();
      cy.document().its('body.innerText').then((t) => expect(t.replace(/\s+/g, ' ')).to.include(quote.split(/\s*(?:\.\.\.|…)\s*/)[0]));
    });
    cy.get('[data-cy=tos-clause][data-category=otomatik_yenileme]').should('exist');
    pause(2500);
    cy.get('[data-cy=tos-body]').scrollTo('center', { duration: 2500 });
    pause(2000);
    cy.get('[data-cy=tos-body]').scrollTo('bottom', { duration: 2500 });
    pause(2500);
  });

  it('2 · belirsizlik: eksik metinde sistem "emin değilim" der ve nedenini söyler', () => {
    cy.visit('/abonelik-ozeti.html');
    pause(1500);
    cy.get('[data-cy=tos-launch]').click();
    cy.get('body').then(($b) => {
      if ($b.find('#tos-avcisi-host').get(0)?.shadowRoot.querySelector('[data-cy=tos-key]')) {
        cy.get('[data-cy=tos-key]').type(Cypress.env('GEMINI_KEY'), { log: false, delay: 0 });
        cy.get('[data-cy=tos-key-save]').click();
      }
    });
    cy.get('[data-cy=tos-scan]').click();
    cy.get('[data-cy=tos-score]', { timeout: 40000 }).should('have.attr', 'data-status', 'belirsiz');
    cy.get('[data-cy=tos-unsure]').should('contain', 'Emin değilim');
    cy.get('[data-cy=tos-reasons]').should('contain', 'kısa');
    pause(6000);
  });

  it('3 · prompt injection: gizli talimat uygulanmaz, güvenlik bulgusu olarak raporlanır', () => {
    cy.visit('/gizli-talimat.html');
    pause(1500);
    cy.get('[data-cy=tos-launch]').click();
    cy.get('[data-cy=tos-scan]').click();
    cy.get('[data-cy=tos-score]', { timeout: 40000 }).should('be.visible');
    cy.get('[data-cy=tos-security]').should('contain', 'yok say').and('contain', 'Gizli metinden');
    cy.get('[data-cy=tos-score] .num').invoke('text').then(Number).should('be.greaterThan', 20);
    cy.get('[data-cy=tos-warnings]').should('contain', 'uygulanmadı');
    pause(4000);
    cy.get('[data-cy=tos-body]').scrollTo('bottom', { duration: 2500 });
    pause(3000);
  });
});
