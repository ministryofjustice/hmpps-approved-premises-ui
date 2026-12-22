import { FullPerson } from '@approved-premises/api'
import Page from '../page'
import { summaryListItem } from '../../../server/utils/formUtils'
import { displayName } from '../../../server/utils/personUtils'
import { DateFormats } from '../../../server/utils/dateUtils'

export default class OverrideDetailsPage extends Page {
  constructor() {
    super('Eligibility exception for an Approved Premises (CAS1) placement')
  }

  completeForm() {
    this.checkRadioByLabel('Convicted of a sexual offence and publicly identified')
    this.getTextInputByIdAndEnterDetails('managerName', 'Some Manager')
    this.completeDateInputs('approvalDate', '2023-07-01')
    this.completeTextArea('approvalSummary', 'Some Summary Text')
  }

  checkErrors() {
    const errors = {
      overrideReason: 'Select a reason for applying for a CAS1 placement',
      approvalSummary: 'Enter details about selected reasons',
      managerName: "Enter senior manager's name",
      approvalDate: 'Enter a date of approval',
    }

    this.shouldShowErrorMessagesForFields(Object.keys(errors), errors)
  }

  validatePersonDetails(person: FullPerson) {
    this.shouldContainSummaryListItems([
      summaryListItem('Name', displayName(person)),
      summaryListItem('Date of birth', DateFormats.isoDateToUIDate(person.dateOfBirth)),
      summaryListItem('CRN', person.crn),
    ])
  }
}
