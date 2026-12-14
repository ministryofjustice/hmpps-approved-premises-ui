import type { ObjectWithDateParts, TaskListErrors } from '@approved-premises/ui'
import { Page } from '../../../utils/decorators'

import TasklistPage from '../../../tasklistPage'

export type ExceptionDetailsBody = {
  overrideReason: keyof typeof overrideReasons
  agreementSummary: string
  managerName: string
}

const overrideReasons = {
  rotl: 'Release on temporary licence (ROTL)',
  atcr: 'Alternative to custodial recall (ATCR)',
  public: 'Convicted of a sexual offence and publicly identified',
  highProfile: 'High national media profile',
  wrongTier: 'Current tier does not reflect the public protection need',
  unavailableTier: 'RoSH or tier not available because they are unconvicted or awaiting sentence',
  other: 'Other'
}

@Page({
  name: 'fama-override-details',
  bodyProperties: ['overrideReason', 'agreementSummary', 'managerName'],
  mergeBody: true,
})
export default class ExceptionDetails implements TasklistPage {
  title = 'Eligibility exception for an Approved Premises (CAS1) placement'

  questions = {
    overrideReason: 'Why are you applying for a CAS1 placement?',
    agreementSummary: 'Provide details to support the reasons for requesting this placement',
    managerName: 'Name of senior manager who approved the placement',
  }

  body: ExceptionDetailsBody

  constructor(_body: Partial<ExceptionDetailsBody>) {
    this.body = {
      overrideReason: _body.overrideReason,
      agreementSummary: _body.agreementSummary,
      managerName: _body.managerName,
    }
  }

  response() {
    return {
      [this.questions.overrideReason]: this.body.overrideReason,
      [this.questions.agreementSummary]: this.body.agreementSummary,
      [this.questions.managerName]: this.body.managerName,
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
      errors.overrideReason = 'Select a reason for applying for a CAS placement'
    }

    if (!this.body.agreementSummary) {
      errors.agreementSummary = 'Enter details about selected reasons'
    }

    if (!this.body.managerName) {
      errors.managerName = "Enter senior manager's name"
    }

    return errors
  }

  items() {
    return Object.entries(overrideReasons).map(([value, text]) => ({
      value,
      text,
      checked: this.body.overrideReason === value,
    }))
  }
}
