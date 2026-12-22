import type { FullPerson } from '@approved-premises/api'

import Page from '../page'
import paths from '../../../server/paths/apply'

export default class ConfirmDetailsPage extends Page {
  constructor(
    private person: FullPerson,
    title?: string,
  ) {
    super(title || `Confirm ${person.name}'s details`)
  }

  static visit(person: FullPerson, isOverride = false): ConfirmDetailsPage {
    if (isOverride) {
      cy.visit(paths.applications.startFamaOverride({ crn: person.crn }))
    } else {
      cy.visit(paths.applications.startFama({ crn: person.crn }))
    }
    return new ConfirmDetailsPage(person, `Refer ${person.name} for CAS1 accommodation`)
  }

  verifyRestrictedPersonMessaging() {
    cy.get('p').contains('This person is a limited access offender (LAO).')
    cy.get('a').contains('Guidance on managing user access to LAOs is available on EQuiP.')
  }

  clickSaveAndContinue() {
    this.clickLink('Save and continue')
  }
}
