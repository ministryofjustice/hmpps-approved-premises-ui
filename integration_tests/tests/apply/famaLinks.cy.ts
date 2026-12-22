import { setup } from './setup'
import { AND, GIVEN, THEN, WHEN } from '../../helpers'
import {
  cas1ApplicationSummaryFactory,
  risksFactory,
  tierDtoFactory,
  tierEnvelopeFactory,
} from '../../../server/testutils/factories'
import ApplyHelper from '../../helpers/apply'
import * as ApplyPages from '../../pages/apply'
import { mapApiPersonRisksForUi } from '../../../server/utils/utils'
import Page from '../../pages/page'

context('Apply', () => {
  beforeEach(setup)

  it('creates an application from a link in from FAMA', function test() {
    cy.wrap(['fama', 'fama-override']).each((applicationContext: string, index) => {
      GIVEN('the person does not have an eligible risk tier')
      this.application.risks = risksFactory.build({
        crn: this.person.crn,
        tier: tierEnvelopeFactory.build({ value: { level: 'E' } }),
      })
      const tier = tierDtoFactory.ineligible().build()
      this.person.sex = 'Male'
      this.person.tier = tier
      const application = { ...this.application, person: { ...this.person, tier } }
      cy.task('stubApplicationGet', { application })
      cy.task('stubApplications', [application])

      AND('I go to the FAMA landing page')
      const apply = new ApplyHelper(application, application.person, this.offences)
      apply.setupApplicationStubs()
      const confirmDetailsPage = ApplyPages.ConfirmDetailsPage.visit(
        this.person,
        applicationContext === 'fama-override',
      )

      WHEN('I click save and continue')
      confirmDetailsPage.clickSaveAndContinue()

      THEN('I can proceed with the application')
      apply.selectOffenceToCreation()

      AND('the correct context should be saved in the application')
      cy.task('verifyApplicationCreate').then(requests => {
        const body = JSON.parse(requests[index].body)
        expect(body.referralContext).equal(applicationContext)
      })
    })
  })

  it('handles the manage application page in the fama flow', function test() {
    const applications = cas1ApplicationSummaryFactory.buildList(2)
    cy.task('stubAllApplications', { applications, anyQuery: true })

    const helper = new ApplyHelper(this.application, this.person, this.offences)
    helper.setupApplicationStubs(mapApiPersonRisksForUi(this.application.risks))

    WHEN('I jump to the FAMA landing page')
    const confirmDetailsPage = ApplyPages.ConfirmDetailsPage.visit(this.person)
    confirmDetailsPage.clickSaveAndContinue()

    THEN('I should be redirected to the manage applications page with the context in the url')
    const managePage = Page.verifyOnPage(ApplyPages.ManageApplicationsPage, applications)
    managePage.verifyApplicationTable()
    cy.url().should('include', `applications/people/${this.application.person.crn}/fama`)

    WHEN('I click the back link')
    managePage.clickLink('Back to confirmation page')

    THEN('I am back on the confirmation page in FAMA mode')
    confirmDetailsPage.checkOnPage()
    cy.url().should('include', `applications/start/fama/${this.application.person.crn}`)
  })

  it('Follows the override specific details pages', function test() {
    GIVEN('I jump to the FAMA override landing page')
    const apply = new ApplyHelper(this.application, this.person, this.offences)

    apply.setupApplicationStubs()

    const confirmDetailsPage = ApplyPages.ConfirmDetailsPage.visit(this.person, true)
    confirmDetailsPage.clickSaveAndContinue()
    WHEN('I confirm and select the offence, creating the application')
    apply.selectOffenceToCreation()
    AND('I make update the context on the application record')
    cy.task('stubApplicationGet', { application: { ...this.application, referralContext: 'fama-override' } })

    THEN('I am on the override details page')
    const detailsPage = Page.verifyOnPage(ApplyPages.OverrideDetailsPage)
    detailsPage.validatePersonDetails(this.person)

    WHEN('I submit the form')
    detailsPage.clickButton('Save and continue')

    THEN('I see validation errors')
    detailsPage.checkErrors()

    WHEN('I complete the form and submit')
    detailsPage.completeForm()
    detailsPage.clickButton('Save and continue')

    THEN('I am on the "Confirm your details" page')
    const confirmYourDetails = Page.verifyOnPage(ApplyPages.ConfirmYourDetailsPage, this.application)

    WHEN('I follow the backlink')
    confirmYourDetails.clickBack()

    THEN('I am back on the override details page')
    detailsPage.checkOnPage()
  })
})
