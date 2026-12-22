import { DateFormats } from '../../../../utils/dateUtils'
import { displayName } from '../../../../utils/personUtils'
import { itShouldHaveNextValue, itShouldHavePreviousValue } from '../../../shared'
import { applicationFactory, personFactory } from '../../../../testutils/factories'

import FamaOverrideDetails, { FamaOverrideDetailsBody } from './famaOverrideDetails'

describe('FamaOverrideDetails', () => {
  const person = personFactory.build()
  const application = applicationFactory.build({ person })

  const body = {
    overrideReason: 'rotl',
    approvalSummary: 'Some Summary',
    managerName: 'Mr Manager',
    'approvalDate-year': '2023',
    'approvalDate-month': '12',
    'approvalDate-day': '1',
  } as FamaOverrideDetailsBody

  describe('body', () => {
    it('should set the body', () => {
      const page = new FamaOverrideDetails(body, application)

      expect(page.body).toEqual({
        overrideReason: 'rotl',
        approvalSummary: 'Some Summary',
        managerName: 'Mr Manager',
        'approvalDate-year': '2023',
        'approvalDate-month': '12',
        'approvalDate-day': '1',
        approvalDate: '2023-12-01',
      })
    })
  })

  itShouldHavePreviousValue(new FamaOverrideDetails({}, application), 'dashboard')

  itShouldHaveNextValue(new FamaOverrideDetails({}, application), 'confirm-your-details')

  describe('errors', () => {
    it('should return an empty object if the body is provided correctly', () => {
      const page = new FamaOverrideDetails(body, application)
      expect(page.errors()).toEqual({})
    })

    it('should return errors if the required fields are blank', () => {
      const page = new FamaOverrideDetails(
        {
          ...body,
          overrideReason: undefined,
          approvalSummary: '',
          managerName: '',
          'approvalDate-year': '',
          'approvalDate-month': '',
          'approvalDate-day': '',
        },
        application,
      )
      expect(page.errors()).toEqual({
        overrideReason: 'Select a reason for applying for a CAS1 placement',
        approvalSummary: 'Enter details about selected reasons',
        managerName: "Enter senior manager's name",
        approvalDate: 'Enter a date of approval',
      })
    })

    it('should return errors if the approval date is invalid', () => {
      const page = new FamaOverrideDetails(
        {
          ...body,
          'approvalDate-year': '99999',
          'approvalDate-month': '99999',
          'approvalDate-day': '199999',
        },
        application,
      )
      expect(page.errors()).toEqual({
        approvalDate: 'Enter a date of approval',
      })
    })
  })

  describe('response', () => {
    it('should return a translated version of the response', () => {
      const page = new FamaOverrideDetails(body, application)

      expect(page.response()).toEqual({
        'Why are you applying for a CAS1 placement?': 'Release on temporary licence (ROTL)',
        'Provide details to support the reasons for requesting this placement': 'Some Summary',
        'Name of senior manager who approved the placement': 'Mr Manager',
        'Date of approval': DateFormats.dateAndTimeInputsToUiDate(body, 'approvalDate'),
      })
    })
  })

  describe('items', () => {
    it('should return the override reasons as radio items with an "or" divider before the last item', () => {
      const page = new FamaOverrideDetails(body, application)

      expect(page.items()).toEqual([
        { value: 'rotl', text: 'Release on temporary licence (ROTL)', checked: true },
        { value: 'atcr', text: 'Alternative to custodial recall (ATCR)', checked: false },
        { value: 'public', text: 'Convicted of a sexual offence and publicly identified', checked: false },
        { value: 'highProfile', text: 'High national media profile', checked: false },
        { value: 'wrongTier', text: 'Current tier does not reflect the public protection need', checked: false },
        {
          value: 'unavailableTier',
          text: 'RoSH or tier not available because they are unconvicted or awaiting sentence',
          checked: false,
        },
        { divider: 'or' },
        { value: 'other', text: 'Other', checked: false },
      ])
    })

    it('should not check any item if no reason is selected', () => {
      const page = new FamaOverrideDetails({}, application)

      expect(page.items().some(item => 'checked' in item && item.checked)).toBe(false)
    })
  })

  describe('summaryList', () => {
    it("should return the person's details", () => {
      const page = new FamaOverrideDetails(body, application)

      expect(page.summaryList()).toEqual({
        rows: [
          { key: { text: 'Name' }, value: { text: displayName(person) } },
          { key: { text: 'Date of birth' }, value: { text: DateFormats.isoDateToUIDate(person.dateOfBirth) } },
          { key: { text: 'CRN' }, value: { text: person.crn } },
        ],
      })
    })
  })
})
