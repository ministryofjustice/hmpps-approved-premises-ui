import type { Request, RequestHandler, Response } from 'express'

import { ApplicationContext } from '@approved-premises/ui'
import { ApplicationService, PersonService } from '../../../services'
import { isFullPerson } from '../../../utils/personUtils'
import { RestrictedPersonError } from '../../../utils/errors'
import { fetchErrorsAndUserInput } from '../../../utils/validation'
import paths from '../../../paths/apply'
import { statusesLimitedToOne } from '../../../utils/applications/statusTag'
import { startApplicationLink } from '../../../utils/applications/utils'

/** A list of CRNs that skip the 'one application per CRN rule'
 * This is to allow e2e tests to create multiple applications for these CRNs which are needed
 * both for e2e testing and generation of test data for match and manage
 */
export const testCrnList = [
  'X371199',
  'Y091465',
  'Y091466',
  'Y091469',
  'Y091470',
  'Y090305',
  'Y089118',
  'Y089119',
  'Y086749',
  'Y083751',
  'Y081279',
  'Y080673',
  'Y077962',
  'Y076354',
  'Y074363',
  'Y076762',
]

export default class OffencesController {
  constructor(
    private readonly personService: PersonService,
    private readonly applicationService: ApplicationService,
  ) {}

  selectOffence(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { crn, applicationContext } = req.params
      const { errors, errorSummary } = fetchErrorsAndUserInput(req)

      if (!testCrnList.includes(crn)) {
        const { data: applicationList } = await this.applicationService.getAll(
          req.user.token,
          1,
          undefined,
          undefined,
          {
            crnOrName: crn,
            status: statusesLimitedToOne,
          },
          1,
        )

        if (applicationList.length > 0)
          return res.redirect(paths.applications.people.manageApplications({ crn, applicationContext }))
      }
      const person = await this.personService.findByCrn(req.user.token, crn)
      if (!isFullPerson(person)) throw new RestrictedPersonError(crn)

      const offences = await this.personService.getOffences(req.user.token, crn)

      return res.render('applications/people/selectOffence', {
        pageHeading: `Select index offence for ${person.name}`,
        errors,
        errorSummary,
        person,
        offences,
        ...startApplicationLink(crn, applicationContext as ApplicationContext),
        applicationContext,
      })
    }
  }
}
