import type { Request, RequestHandler, Response } from 'express'

import { addYears } from 'date-fns'
import {
  ApplicationSortField,
  Cas1Assessment,
  Cas1TimelineEvent,
  FullPerson,
  RequestForPlacement,
} from '@approved-premises/api'
import { statusesLimitedToOne } from '../../utils/applications/statusTag'
import {
  getApplicationsHeading,
  getApplicationTableHeader,
  getApplicationTableRows,
} from '../../utils/applications/manageApplications'
import TasklistService from '../../services/tasklistService'
import ApplicationService from '../../services/applicationService'
import { AssessmentService, PersonService } from '../../services'
import { addErrorMessageToFlash, fetchErrorsAndUserInput } from '../../utils/validation'
import paths from '../../paths/apply'
import adminPaths from '../../paths/admin'
import { DateFormats } from '../../utils/dateUtils'
import {
  ApplicationShowPageTab,
  applicationsTabs,
  applicationStatusSelectOptions,
  getApplicationShowPageTabs,
  firstPageOfApplicationJourney,
  externalLinks,
  startApplicationLink,
} from '../../utils/applications/utils'
import { getResponses } from '../../utils/applications/getResponses'
import { isFullPerson } from '../../utils/personUtils'
import { getPaginationDetails } from '../../utils/getPaginationDetails'
import { ApplicationContext, ApplicationDashboardSearchOptions } from '../../@types/ui'
import { getSearchOptions } from '../../utils/getSearchOptions'
import { NoTierError, RestrictedPersonError } from '../../utils/errors'
import peoplePaths from '../../paths/people'
import { applicationKeyDetails, personKeyDetails } from '../../utils/applications/helpers'
import { getPageBackLink } from '../../utils/backlinks'
import config from '../../config'

interface ShowRequest extends Request {
  query: { tab: ApplicationShowPageTab }
}

export const tasklistPageHeading = 'Apply for an Approved Premises (AP) placement'

export default class ApplicationsController {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly assessmentService: AssessmentService,
    private readonly personService: PersonService,
  ) {}

  index(): RequestHandler {
    return async (req: Request, res: Response) => {
      const applications = await this.applicationService.getAllForLoggedInUser(req.user.token)

      res.render('applications/index', {
        pageHeading: 'Approved Premises applications',
        applicationTabs: applicationsTabs(applications),
      })
    }
  }

  dashboard(): RequestHandler {
    return async (req: Request, res: Response) => {
      const searchOptions = getSearchOptions<ApplicationDashboardSearchOptions>(req, ['crnOrName', 'status'])

      const paginationDetails = getPaginationDetails<ApplicationSortField>(
        req,
        paths.applications.dashboard({}),
        searchOptions,
      )

      const { pageNumber, hrefPrefix, sortBy } = paginationDetails
      let { sortDirection } = paginationDetails

      if (!sortBy || (sortBy === 'createdAt' && !sortDirection)) {
        sortDirection = 'desc'
      }

      const result = await this.applicationService.getAll(
        req.user.token,
        pageNumber,
        sortBy,
        sortDirection,
        searchOptions,
      )

      res.render('applications/dashboard', {
        pageHeading: 'Approved Premises applications',
        statuses: applicationStatusSelectOptions(searchOptions.status),
        crnOrName: searchOptions.crnOrName,
        applications: result.data,
        pageNumber: Number(result.pageNumber),
        totalPages: Number(result.totalPages),
        hrefPrefix,
        sortBy,
        sortDirection,
      })
    }
  }

  start(): RequestHandler {
    return (_req: Request, res: Response) => {
      res.render('applications/start', {
        pageHeading: tasklistPageHeading,
      })
    }
  }

  startWarning(): RequestHandler {
    return async (req: Request, res: Response) => {
      return res.render('applications/startWarning', {
        pageHeading: 'Applications for Approved Premises based on accommodation need only will be rejected',
        continueLink: paths.applications.new({}),
        backLink: paths.applications.start({}),
        backToDashboardLink: paths.applications.index({}),
        ...externalLinks('cas1_warning'),
      })
    }
  }

  show(): RequestHandler {
    return async (req: ShowRequest, res: Response) => {
      const application = await this.applicationService.findApplication(req.user.token, req.params.id)

      const backLink = getPageBackLink(paths.applications.show.pattern, req, [
        paths.applications.index.pattern,
        paths.applications.dashboard.pattern,
        peoplePaths.timeline.show.pattern,
        paths.applications.people.manageApplications.pattern,
        adminPaths.admin.placementRequests.show.pattern,
      ])

      const taskList = new TasklistService(application)
      const { errors, errorSummary } = fetchErrorsAndUserInput(req)

      if (application.status !== 'started') {
        const {
          query: { tab = 'application' },
          user: { token },
          headers: { referer },
        } = req

        const renderParams: {
          timelineEvents?: Array<Cas1TimelineEvent>
          requestsForPlacement?: Array<RequestForPlacement>
          assessment?: Cas1Assessment
        } = {}

        if (tab === 'timeline') {
          renderParams.timelineEvents = await this.applicationService.timeline(token, application.id)
        }
        if (tab === 'placementRequests') {
          renderParams.requestsForPlacement = await this.applicationService.getRequestsForPlacement(
            token,
            application.id,
          )
        }
        if (tab === 'assessment' && application.assessmentId) {
          renderParams.assessment = await this.assessmentService.findAssessment(token, application.assessmentId)
        }

        return res.render('applications/show', {
          backLink,
          contextKeyDetails: applicationKeyDetails(application),
          referrer: referer,
          pageHeading: 'Approved Premises application',
          application,
          ...renderParams,
          tab: tab || 'application',
          tabs: getApplicationShowPageTabs(application.id, tab),
          applicationExpiryDate:
            application.assessmentDecisionDate &&
            DateFormats.dateObjtoUIDate(addYears(application.assessmentDecisionDate, 1)),
        })
      }

      const risks = config.flags.useLiveTiers
        ? await this.personService.riskProfile(req.user.token, application.person.crn)
        : application.risks

      return res.render('applications/tasklist', { application, taskList, errorSummary, errors, risks })
    }
  }

  manageApplications(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { crn, applicationContext } = req.params

      const { data: applicationList } = await this.applicationService.getAll(
        req.user.token,
        1,
        undefined,
        undefined,
        {
          crnOrName: crn,
          status: statusesLimitedToOne,
        },
        1000,
      )

      const person =
        applicationList.length > 0 ? applicationList[0].person : await this.personService.findByCrn(req.user.token, crn)

      return res.render('applications/manageApplications', {
        contextKeyDetails: personKeyDetails(person, applicationList[0] && applicationList[0].risks?.tier?.value),
        continuePath:
          applicationList.length > 0 ? undefined : paths.applications.people.selectOffence({ crn, applicationContext }),
        pageHeading: getApplicationsHeading(applicationList),
        applicationsHeader: getApplicationTableHeader(),
        applicationsRows: getApplicationTableRows(applicationList, req.session.user.id),
        applicationCount: applicationList.length,
        backLink: startApplicationLink(crn, applicationContext),
        applicationContext,
      })
    }
  }

  new(famaOverride = false): RequestHandler {
    return async (req: Request, res: Response) => {
      const { errors, errorSummary, userInput } = fetchErrorsAndUserInput(req)

      const { crn: famaCrn } = req.params || {}

      const famaContext: Partial<ApplicationContext> = famaOverride ? 'fama-override' : 'fama'
      const applicationContext: ApplicationContext = famaCrn ? famaContext : 'cas'
      console.log('****. application context', applicationContext)
      const crnArr = [...req.flash('crn'), ...[famaCrn]].filter(Boolean)

      if (crnArr.length) {
        const crn = crnArr[0]
        const person = await this.personService.findByCrn(req.user.token, crn)

        if (isFullPerson(person)) {
          const offences = await this.personService.getOffences(req.user.token, crn)
          const offencesLength = offences.length

          if (offencesLength === 0) {
            const bodyTextParam = 'an Approved Premises application'
            const backTextParam = 'dashboard'
            return res.render(`applications/people/noOffence`, {
              pageHeading: 'There are no offences for this person',
              bodyTextParam,
              backTextParam,
              href: paths.applications.index({}),
            })
          }
          const offenceId = offencesLength === 1 ? offences[0].offenceId : null

          const continueLink = famaCrn
            ? paths.applications.people.selectOffence({ crn, applicationContext })
            : paths.applications.people.eligibilityCheck({ crn: person.crn })

          const backLink =
            applicationContext === 'cas'
              ? paths.applications.new({})
              : new URL(`cases/${encodeURIComponent(crn)}`, config.paths.findAndManageAccommodationUrl).toString()

          return res.render(`applications/people/confirm`, {
            applicationContext,
            pageHeading:
              applicationContext === 'cas'
                ? `Confirm ${person.name}'s details`
                : `Refer ${person.name} for CAS1 accommodation`,
            secondaryHeading: `Confirm ${person.name}'s details`,
            person,
            date: DateFormats.dateObjtoUIDate(new Date()),
            dateOfBirth: DateFormats.isoDateToUIDate(person.dateOfBirth, { format: 'short' }),
            offenceId,
            errors,
            errorSummary,
            continueLink,
            backLink,
            ...userInput,
          })
        }
      }
      const restrictedPerson = req.flash('restrictedPerson')[0]
      return res.render('applications/new', {
        pageHeading: "Enter the person's CRN",
        errors,
        errorSummary,
        ...userInput,
        restrictedPerson,
      })
    }
  }

  eligibilityCheck(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { crn, applicationContext } = req.params
      const person = (await this.personService.findByCrn(req.user.token, crn)) as FullPerson

      const { tierScore } = person.tier || {}

      // TODO: do we need this check in V3 only world?
      if (!tierScore) {
        throw new NoTierError(person.crn)
      }

      if (tierScore === 'A') return res.redirect(paths.applications.people.selectOffence({ crn, applicationContext }))

      return res.render('applications/people/eligibilityCheck', {
        person,
        tierScore,
        showStopPage: false,
        continuePath: paths.applications.people.cas2Option({ crn }),
        backLink: paths.applications.new({}),
        dashboardPath: paths.applications.dashboard({}),
      })
    }
  }

  cas2Option(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { crn } = req.params

      return res.render('applications/people/cas2Option', {
        continuePath: paths.applications.people.selectOffence({ crn, applicationContext: 'cas' }),
        backLink: paths.applications.people.eligibilityCheck({ crn }),
        cas2Link: externalLinks('cas1_interstitial').cas2Link,
      })
    }
  }

  create(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { crn, offenceId, applicationContext } = req.body

      if (!offenceId) {
        addErrorMessageToFlash(req, 'You must select the index offence', 'offenceId')
        return res.redirect(paths.applications.people.selectOffence({ crn, applicationContext }))
      }

      const person = await this.personService.findByCrn(req.user.token, crn)
      if (!isFullPerson(person)) throw new RestrictedPersonError(crn)

      const offences = await this.personService.getOffences(req.user.token, crn)
      const indexOffence = offences.find(o => o.offenceId === offenceId)
      const outcome = await this.applicationService.createApplication(req.user.token, crn, indexOffence)

      // If this is a new CRN, it's possible that the tier is in the person requested earlier is not populated - however it should be populated in the create-application response
      // So we substitute the later and more-reliable version
      person.tier = outcome.tier
      await this.applicationService.initializeData({ applicationContext }, req, outcome.applicationId)

      return res.redirect(firstPageOfApplicationJourney(outcome.applicationId, person, applicationContext))
    }
  }

  submit(): RequestHandler {
    return async (req: Request, res: Response) => {
      const application = await this.applicationService.findApplication(req.user.token, req.params.id)
      application.document = getResponses(application)

      if (req.body?.confirmation !== 'submit') {
        addErrorMessageToFlash(
          req,
          'You must confirm the information provided is complete, accurate and up to date.',
          'confirmation',
        )
        return res.redirect(paths.applications.show({ id: application.id }))
      }
      await this.applicationService.submit(req.user.token, application)
      return res.render('applications/confirm', { pageHeading: 'Application confirmation' })
    }
  }
}
