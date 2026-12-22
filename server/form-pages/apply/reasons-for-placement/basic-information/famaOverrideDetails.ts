import type { Divider, ObjectWithDateParts, RadioItemButton, TaskListErrors } from '@approved-premises/ui'
import { Cas1Application as Application, FullPerson } from '@approved-premises/api'
import { displayName } from '../../../../utils/personUtils'
import { Page } from '../../../utils/decorators'

import TasklistPage from '../../../tasklistPage'
import { dateBodyProperties } from '../../../utils/dateBodyProperties'
import { dateAndTimeInputsAreValidDates, DateFormats } from '../../../../utils/dateUtils'
import { summaryListItem } from '../../../../utils/formUtils'

export type FamaOverrideDetailsBody = ObjectWithDateParts<'approvalDate'> & {
  overrideReason: keyof typeof overrideReasons
  approvalSummary: string
  managerName: string
}

const overrideReasons = {
  rotl: 'Release on temporary licence (ROTL)',
  atcr: 'Alternative to custodial recall (ATCR)',
  public: 'Convicted of a sexual offence and publicly identified',
  highProfile: 'High national media profile',
  wrongTier: 'Current tier does not reflect the public protection need',
  unavailableTier: 'RoSH or tier not available because they are unconvicted or awaiting sentence',
  other: 'Other',
}

@Page({
  name: 'fama-override-details',
  bodyProperties: ['overrideReason', 'approvalSummary', 'managerName', ...dateBodyProperties('approvalDate')],
  mergeBody: true,
})
export default class ExceptionDetails implements TasklistPage {
  title = 'Eligibility exception for an Approved Premises (CAS1) placement'

  questions = {
    overrideReason: 'Why are you applying for a CAS1 placement?',
    approvalSummary: 'Provide details to support the reasons for requesting this placement',
    managerName: 'Name of senior manager who approved the placement',
    approvalDate: 'Date of approval',
  }

  body: FamaOverrideDetailsBody

  constructor(
    _body: Partial<FamaOverrideDetailsBody>,
    readonly application: Application,
  ) {
    this.body = {
      overrideReason: _body.overrideReason,
      approvalSummary: _body.approvalSummary,
      managerName: _body.managerName,
      'approvalDate-year': _body['approvalDate-year'],
      'approvalDate-month': _body['approvalDate-month'],
      'approvalDate-day': _body['approvalDate-day'],
      approvalDate: DateFormats.dateAndTimeInputsToIsoString(
        _body as ObjectWithDateParts<'approvalDate'>,
        'approvalDate',
      ).approvalDate,
    }
  }

  response() {
    return {
      [this.questions.overrideReason]: overrideReasons[this.body.overrideReason] || this.body.overrideReason,
      [this.questions.approvalSummary]: this.body.approvalSummary,
      [this.questions.managerName]: this.body.managerName,
      [this.questions.approvalDate]: DateFormats.isoDateToUIDate(this.body.approvalDate),
    }
  }

  previous() {
    return 'dashboard'
  }

  next() {
    return 'confirm-your-details'
  }

  errors() {
    const errors: TaskListErrors<this> = {}

    if (!this.body.overrideReason) {
      errors.overrideReason = 'Select a reason for applying for a CAS1 placement'
    }

    if (!this.body.approvalSummary) {
      errors.approvalSummary = 'Enter details about selected reasons'
    }

    if (!this.body.managerName) {
      errors.managerName = "Enter senior manager's name"
    }

    if (
      !this.body.approvalDate ||
      !dateAndTimeInputsAreValidDates(this.body as FamaOverrideDetailsBody, 'approvalDate')
    ) {
      errors.approvalDate = 'Enter a date of approval'
    }

    return errors
  }

  items() {
    const items: Array<RadioItemButton | Divider> = Object.entries(overrideReasons).map(([value, text]) => ({
      value,
      text,
      checked: this.body.overrideReason === value,
    }))
    items.splice(-1, 0, { divider: 'or' })
    return items
  }

  summaryList() {
    const { person } = this.application as { person: FullPerson }
    return {
      rows: [
        summaryListItem('Name', displayName(person)),
        summaryListItem('Date of birth', DateFormats.isoDateToUIDate(person.dateOfBirth)),
        summaryListItem('CRN', person.crn),
      ],
    }
  }
}
