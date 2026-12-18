import type { NextFunction, Request, Response } from 'express'
import { DeepMocked, createMock } from '@golevelup/ts-jest'

import type {
  ApplicationDashboardSearchOptions,
  ErrorsAndUserInput,
  GroupedApplications,
  PaginatedResponse,
} from '@approved-premises/ui'
import { addYears } from 'date-fns'
import { type Cas1ApplicationSummary } from '@approved-premises/api'
import { faker } from '@faker-js/faker'
import TasklistService from '../../services/tasklistService'
import ApplicationsController from './applicationsController'
import { ApplicationService, AssessmentService, PersonService } from '../../services'
import { addErrorMessageToFlash, fetchErrorsAndUserInput } from '../../utils/validation'
import * as backLinkUtils from '../../utils/backlinks'
import {
  activeOffenceFactory,
  applicationFactory,
  assessmentFactory,
  cas1ApplicationSummaryFactory,
  cas1CreateApplicationOutcomeFactory,
  cas1TimelineEventFactory,
  paginatedResponseFactory,
  personFactory,
  requestForPlacementFactory,
  restrictedPersonFactory,
  risksFactory,
  tierDtoFactory,
} from '../../testutils/factories'

import paths from '../../paths/apply'
import { DateFormats } from '../../utils/dateUtils'
import * as applicationUtils from '../../utils/applications/utils'
import { getResponses } from '../../utils/applications/getResponses'
import { getPaginationDetails } from '../../utils/getPaginationDetails'
import { getSearchOptions } from '../../utils/getSearchOptions'
import { getApplicationShowPageTabs } from '../../utils/applications/utils'
import { getApplicationTableHeader, getApplicationTableRows } from '../../utils/applications/manageApplications'
import { applicationKeyDetails, personKeyDetails } from '../../utils/applications/helpers'
import { statusesLimitedToOne } from '../../utils/applications/statusTag'
import config from '../../config'
import { fullPersonFactory } from '../../testutils/factories/person'
import { displayName } from '../../utils/personUtils'

jest.mock('../../utils/validation')
jest.mock('../../utils/applications/getResponses')
jest.mock('../../services/tasklistService')
jest.mock('../../utils/getPaginationDetails')
jest.mock('../../utils/getSearchOptions')

describe('applicationsController', () => {
  const token = 'SOME_TOKEN'
  const crn: string = '00112233'
  const applicationContext = 'cas'

  let request: DeepMocked<Request> = createMock<Request>({ user: { token } })
  let response: DeepMocked<Response> = createMock<Response>({})
  const next: DeepMocked<NextFunction> = jest.fn()

  const applicationService = createMock<ApplicationService>({})
  const assessmentService = createMock<AssessmentService>({})
  const personService = createMock<PersonService>({})

  let applicationsController: ApplicationsController

  beforeEach(() => {
    applicationsController = new ApplicationsController(applicationService, assessmentService, personService)
    request = createMock<Request>({ user: { token } })
    response = createMock<Response>({})
    jest.clearAllMocks()
    jest.spyOn(backLinkUtils, 'getPageBackLink').mockReturnValue('back-link')
  })

  describe('index', () => {
    it('renders the index view', async () => {
      const applications: GroupedApplications = {
        inProgress: [],
        requestedFurtherInformation: [],
        submitted: [],
        inactive: [],
      }

      applicationService.getAllForLoggedInUser.mockResolvedValue(applications)

      const requestHandler = applicationsController.index()

      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/index', {
        pageHeading: 'Approved Premises applications',
        applicationTabs: applicationUtils.applicationsTabs(applications),
      })
      expect(applicationService.getAllForLoggedInUser).toHaveBeenCalled()
    })
  })

  describe('start', () => {
    it('renders the start page', () => {
      const requestHandler = applicationsController.start()

      requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/start', {
        pageHeading: 'Apply for an Approved Premises (AP) placement',
      })
    })
  })

  describe('startWarning', () => {
    it('renders the warning page that follows the start page', () => {
      applicationsController.startWarning()(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/startWarning', {
        backLink: '/applications/start',
        backToDashboardLink: '/applications',
        continueLink: '/applications/new',
        pageHeading: 'Applications for Approved Premises based on accommodation need only will be rejected',
        cas2Link:
          'https://community-accommodation-tier-2-bail-dev.hmpps.service.justice.gov.uk/new-cohorts/applications/before-you-start?referred_by=cas1_warning',
        cas3Link:
          'https://transitional-accommodation-dev.hmpps.service.justice.gov.uk/referrals/start?referred_by=cas1_warning',
      })
    })
  })

  describe('dashboard', () => {
    it('calls the dashboard service with the page number and renders the results', async () => {
      const searchOptions = createMock<ApplicationDashboardSearchOptions>()
      const paginatedResponse = paginatedResponseFactory.build({
        data: applicationFactory.buildList(2),
      }) as PaginatedResponse<Cas1ApplicationSummary>

      const paginationDetails = {
        hrefPrefix: paths.applications.dashboard({}),
        pageNumber: 1,
        sortBy: 'arrivalDate',
        sortDirection: 'desc',
      }

      applicationService.getAll.mockResolvedValue(paginatedResponse)
      ;(getSearchOptions as jest.Mock).mockReturnValue(searchOptions)
      ;(getPaginationDetails as jest.Mock).mockReturnValue(paginationDetails)

      const requestHandler = applicationsController.dashboard()

      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/dashboard', {
        pageHeading: 'Approved Premises applications',
        crnOrName: searchOptions.crnOrName,
        statuses: applicationUtils.applicationStatusSelectOptions(searchOptions.status),
        applications: paginatedResponse.data,
        pageNumber: Number(paginationDetails.pageNumber),
        totalPages: Number(paginatedResponse.totalPages),
        hrefPrefix: paginationDetails.hrefPrefix,
        sortBy: paginationDetails.sortBy,
        sortDirection: paginationDetails.sortDirection,
      })

      expect(applicationService.getAll).toHaveBeenCalledWith(
        token,
        paginationDetails.pageNumber,
        paginationDetails.sortBy,
        paginationDetails.sortDirection,
        searchOptions,
      )
      expect(getSearchOptions).toHaveBeenCalledWith(request, ['crnOrName', 'status'])
      expect(getPaginationDetails).toHaveBeenCalledWith(request, paths.applications.dashboard({}), searchOptions)
    })

    it('if sort by and sort direction not provided, calls the dashboard service with the sort direction desc', async () => {
      const searchOptions = createMock<ApplicationDashboardSearchOptions>()
      const paginatedResponse = paginatedResponseFactory.build({
        data: applicationFactory.buildList(2),
      }) as PaginatedResponse<Cas1ApplicationSummary>

      const paginationDetails = {
        hrefPrefix: paths.applications.dashboard({}),
        pageNumber: 1,
      }

      applicationService.getAll.mockResolvedValue(paginatedResponse)
      ;(getSearchOptions as jest.Mock).mockReturnValue(searchOptions)
      ;(getPaginationDetails as jest.Mock).mockReturnValue(paginationDetails)

      const requestHandler = applicationsController.dashboard()

      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith(
        'applications/dashboard',
        expect.objectContaining({
          sortBy: undefined,
          sortDirection: 'desc',
        }),
      )

      expect(applicationService.getAll).toHaveBeenCalledWith(
        token,
        paginationDetails.pageNumber,
        undefined,
        'desc',
        searchOptions,
      )
    })

    it('if sort by created at and sort direction not provided, calls the dashboard service with the sort direction desc', async () => {
      const searchOptions = createMock<ApplicationDashboardSearchOptions>()
      const paginatedResponse = paginatedResponseFactory.build({
        data: applicationFactory.buildList(2),
      }) as PaginatedResponse<Cas1ApplicationSummary>

      const paginationDetails = {
        hrefPrefix: paths.applications.dashboard({}),
        pageNumber: 1,
        sortBy: 'createdAt',
      }

      applicationService.getAll.mockResolvedValue(paginatedResponse)
      ;(getSearchOptions as jest.Mock).mockReturnValue(searchOptions)
      ;(getPaginationDetails as jest.Mock).mockReturnValue(paginationDetails)

      const requestHandler = applicationsController.dashboard()

      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith(
        'applications/dashboard',
        expect.objectContaining({
          sortBy: paginationDetails.sortBy,
          sortDirection: 'desc',
        }),
      )

      expect(applicationService.getAll).toHaveBeenCalledWith(
        token,
        paginationDetails.pageNumber,
        paginationDetails.sortBy,
        'desc',
        searchOptions,
      )
    })
  })

  describe('show', () => {
    const application = applicationFactory.build({ person: { crn: 'some-crn' } })
    const referrer = 'http://localhost/foo/bar'

    beforeEach(() => {
      ;(fetchErrorsAndUserInput as jest.Mock).mockImplementation(() => {
        return { errors: {}, errorSummary: [] }
      })
      request = createMock<Request>({
        params: { id: application.id },
        user: {
          token,
        },
        headers: {
          referer: referrer,
        },
        query: {},
      })
    })

    const defaultRenderParams = {
      application,
      referrer,
      pageHeading: 'Approved Premises application',
      backLink: 'back-link',
      contextKeyDetails: applicationKeyDetails(application),
    }

    describe('the application is started and hence, the timeline shows', () => {
      const stubTaskList = jest.fn()

      beforeEach(() => {
        application.status = 'started'
        applicationService.findApplication.mockResolvedValue(application)
        ;(TasklistService as jest.Mock).mockImplementation(() => {
          return stubTaskList
        })
      })

      afterEach(() => {
        config.flags.useLiveTiers = false
      })

      it('fetches the application and live person risks from the API and renders the task list if the application is started and the the useLiveTiers feature flag is set', async () => {
        config.flags.useLiveTiers = true

        const risks = risksFactory.build()

        personService.riskProfile.mockResolvedValue(risks)

        await applicationsController.show()(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/tasklist', {
          application,
          taskList: stubTaskList,
          errors: {},
          errorSummary: [],
          risks,
        })

        expect(applicationService.findApplication).toHaveBeenCalledWith(token, application.id)
        expect(personService.riskProfile).toHaveBeenCalledWith(token, application.person.crn)
      })

      it('uses the risk information from the application if the useLiveTiers feature flag is not set', async () => {
        config.flags.useLiveTiers = false

        await applicationsController.show()(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/tasklist', {
          application,
          taskList: stubTaskList,
          errors: {},
          errorSummary: [],
          risks: application.risks,
        })

        expect(personService.riskProfile).not.toHaveBeenCalled()
      })
    })

    it('renders the readonly view if the application has been submitted', async () => {
      application.status = 'awaitingAssesment'

      applicationService.findApplication.mockResolvedValue(application)

      await applicationsController.show()(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/show', {
        ...defaultRenderParams,
        tab: 'application',
        tabs: getApplicationShowPageTabs(application.id, 'application'),
      })
    })

    describe('when the tab=timeline query param is present', () => {
      it('calls the timeline method on the application service and passes the tab: "timeline" property', async () => {
        const timelineEvents = cas1TimelineEventFactory.buildList(1)
        application.status = 'awaitingAssesment'

        const requestHandler = applicationsController.show()

        applicationService.findApplication.mockResolvedValue(application)
        applicationService.timeline.mockResolvedValue(timelineEvents)

        await requestHandler(
          {
            ...request,
            query: { tab: 'timeline' },
          },
          response,
          next,
        )

        expect(response.render).toHaveBeenCalledWith('applications/show', {
          ...defaultRenderParams,
          tab: 'timeline',
          tabs: getApplicationShowPageTabs(application.id, 'timeline'),
          timelineEvents,
        })

        expect(applicationService.findApplication).toHaveBeenCalledWith(token, application.id)
        expect(applicationService.timeline).toHaveBeenCalledWith(token, application.id)
      })
    })

    describe('when the tab=placementRequests query param is present', () => {
      it('calls the getPlacementApplications method on the application service and passes the tab: "placementRequests" property', async () => {
        const requestsForPlacement = requestForPlacementFactory.buildList(1)
        application.status = 'awaitingAssesment'

        const requestHandler = applicationsController.show()

        applicationService.findApplication.mockResolvedValue(application)
        applicationService.getRequestsForPlacement.mockResolvedValue(requestsForPlacement)

        await requestHandler(
          {
            ...request,
            query: { tab: 'placementRequests' },
          },
          response,
          next,
        )

        expect(response.render).toHaveBeenCalledWith('applications/show', {
          ...defaultRenderParams,
          tab: 'placementRequests',
          tabs: getApplicationShowPageTabs(application.id, 'placementRequests'),
          requestsForPlacement,
        })

        expect(applicationService.findApplication).toHaveBeenCalledWith(token, application.id)
        expect(applicationService.getRequestsForPlacement).toHaveBeenCalledWith(token, application.id)
      })
    })

    describe('when the tab=assessment query param is present', () => {
      it('calls the findAssessment method on the assessment service', async () => {
        const assessment = assessmentFactory.build()
        application.status = 'awaitingPlacement'
        application.assessmentId = assessment.id
        application.assessmentDecisionDate = DateFormats.dateObjToIsoDate(faker.date.recent({ days: 50 }))

        applicationService.findApplication.mockResolvedValue(application)
        assessmentService.findAssessment.mockResolvedValue(assessment)

        await applicationsController.show()(
          {
            ...request,
            query: { tab: 'assessment' },
          },
          response,
          next,
        )

        expect(response.render).toHaveBeenCalledWith('applications/show', {
          ...defaultRenderParams,
          tab: 'assessment',
          tabs: getApplicationShowPageTabs(application.id, 'assessment'),
          assessment,
          applicationExpiryDate: DateFormats.dateObjtoUIDate(addYears(application.assessmentDecisionDate, 1)),
        })

        expect(applicationService.findApplication).toHaveBeenCalledWith(token, application.id)
        expect(assessmentService.findAssessment).toHaveBeenCalledWith(token, application.assessmentId)
      })
    })

    describe('when there is an error in the flash', () => {
      const errorsAndUserInput = createMock<ErrorsAndUserInput>()

      beforeEach(() => {
        ;(fetchErrorsAndUserInput as jest.Mock).mockImplementation(() => {
          return errorsAndUserInput
        })
      })

      it('sends the errors to the template', async () => {
        application.status = 'started'

        const requestHandler = applicationsController.show()
        const stubTaskList = jest.fn()

        applicationService.findApplication.mockResolvedValue(application)
        ;(TasklistService as jest.Mock).mockImplementation(() => {
          return stubTaskList
        })

        await requestHandler(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/tasklist', {
          application,
          taskList: stubTaskList,
          errors: errorsAndUserInput.errors,
          errorSummary: errorsAndUserInput.errorSummary,
          risks: application.risks,
        })

        expect(applicationService.findApplication).toHaveBeenCalledWith(token, application.id)
      })
    })
  })

  describe('new', () => {
    const person = personFactory.build()
    const offence = activeOffenceFactory.build()
    const expectedRenderParameters = {
      pageHeading: `Confirm ${person.name}'s details`,
      person,
      date: DateFormats.dateObjtoUIDate(new Date()),
      dateOfBirth: DateFormats.isoDateToUIDate(person.dateOfBirth, { format: 'short' }),
      offenceId: offence.offenceId,
      errors: {},
      errorSummary: [] as unknown[],
      applicationContext: 'cas',
      backLink: '/applications/new',
      continueLink: `/applications/people/${person.crn}/eligibility-check`,
      secondaryHeading: `Confirm ${displayName(person)}'s details`,
    }

    beforeEach(() => {
      jest.restoreAllMocks()
    })

    describe('If there is a CRN in the flash', () => {
      beforeEach(() => {
        request = createMock<Request>({
          user: { token },
          flash: jest.fn().mockReturnValueOnce([person.crn]).mockReturnValueOnce(['true']),
          params: {},
        })
        personService.findByCrn.mockResolvedValue(person)
        personService.getOffences.mockResolvedValue([offence])
      })

      describe('if an error has not been sent to the flash', () => {
        beforeEach(() => {
          ;(fetchErrorsAndUserInput as jest.Mock).mockImplementation(() => {
            return { errors: {}, errorSummary: [], userInput: {} }
          })
        })

        it('it should render the start of the application form', async () => {
          await applicationsController.new()(request, response, next)

          expect(response.render).toHaveBeenCalledWith('applications/people/confirm', {
            ...expectedRenderParameters,
          })
          expect(personService.findByCrn).toHaveBeenCalledWith(token, person.crn)
          expect(request.flash).toHaveBeenCalledWith('crn')
        })

        it('should not send an offence ID to the view if there are more than one offences returned', async () => {
          const offences = activeOffenceFactory.buildList(2)
          personService.getOffences.mockResolvedValue(offences)

          const requestHandler = applicationsController.new()
          await requestHandler(request, response, next)

          expect(response.render).toHaveBeenCalledWith('applications/people/confirm', {
            ...expectedRenderParameters,
            offenceId: null,
          })
        })
      })

      it('renders the form with errors and user input if an error has been sent to the flash', async () => {
        personService.findByCrn.mockResolvedValue(person)
        const errorsAndUserInput = createMock<ErrorsAndUserInput>()
        ;(fetchErrorsAndUserInput as jest.Mock).mockReturnValue(errorsAndUserInput)

        const requestHandler = applicationsController.new()

        await requestHandler(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/people/confirm', {
          ...expectedRenderParameters,
          errors: errorsAndUserInput.errors,
          errorSummary: errorsAndUserInput.errorSummary,
          ...errorsAndUserInput.userInput,
        })
        expect(request.flash).toHaveBeenCalledWith('crn')
      })

      it('renders the form with an error if the CRN is for a restricted person', async () => {
        const restrictedPerson = restrictedPersonFactory.build()
        personService.findByCrn.mockResolvedValue(restrictedPerson)
        const errorsAndUserInput = createMock<ErrorsAndUserInput>()
        ;(fetchErrorsAndUserInput as jest.Mock).mockReturnValue(errorsAndUserInput)

        const requestHandler = applicationsController.new()

        await requestHandler(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/new', {
          pageHeading: `Enter the person's CRN`,
          errors: errorsAndUserInput.errors,
          errorSummary: errorsAndUserInput.errorSummary,
          ...errorsAndUserInput.userInput,
          restrictedPerson: 'true',
        })
        expect(request.flash).toHaveBeenCalledWith('crn')
      })

      it('calls render with the noOffence view when the person dont have any offences', async () => {
        const offences = activeOffenceFactory.buildList(0)
        personService.getOffences.mockResolvedValue(offences)

        const requestHandler = applicationsController.new()

        await requestHandler(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/people/noOffence', {
          pageHeading: 'There are no offences for this person',
          bodyTextParam: 'an Approved Premises application',
          backTextParam: 'dashboard',
          href: paths.applications.index({}),
        })
      })
    })

    describe('if there is a crn in the url (deeplink from FAMA)', () => {
      beforeEach(() => {
        request = createMock<Request>({
          user: { token },
          params: { crn: person.crn },
        })
        personService.findByCrn.mockResolvedValue(person)
        personService.getOffences.mockResolvedValue([offence])
        ;(fetchErrorsAndUserInput as jest.Mock).mockImplementation(() => {
          return { errors: {}, errorSummary: [], userInput: {} }
        })
      })

      it('it should render the person confirmation page for a FAMA deeplink', async () => {
        await applicationsController.new()(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/people/confirm', {
          ...expectedRenderParameters,
          pageHeading: `Refer ${displayName(person)} for CAS1 accommodation`,
          applicationContext: 'fama',
          backLink: `http://localhost:3000/cases/${person.crn}`,
          continueLink: paths.applications.people.selectOffence({ crn: person.crn, applicationContext: 'fama' }),
        })
        expect(personService.findByCrn).toHaveBeenCalledWith(token, person.crn)
      })

      it('it should render the person confirmation page for a FAMA override', async () => {
        await applicationsController.new(true)(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/people/confirm', {
          ...expectedRenderParameters,
          pageHeading: `Refer ${displayName(person)} for CAS1 accommodation`,
          applicationContext: 'fama-override',
          backLink: `http://localhost:3000/cases/${person.crn}`, // default FAMA backlink
          continueLink: paths.applications.people.selectOffence({
            crn: person.crn,
            applicationContext: 'fama-override',
          }),
        })
        expect(personService.findByCrn).toHaveBeenCalledWith(token, person.crn)
      })
    })

    describe('if there isnt a CRN present in the flash', () => {
      beforeEach(() => {
        request = createMock<Request>({
          user: { token },
          flash: jest.fn().mockReturnValue([]),
          params: {},
        })
      })

      it('renders the CRN lookup page', async () => {
        ;(fetchErrorsAndUserInput as jest.Mock).mockImplementation(() => {
          return { errors: {}, errorSummary: [], userInput: {} }
        })

        await applicationsController.new()(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/new', {
          pageHeading: "Enter the person's CRN",
          errors: {},
          errorSummary: [],
        })
      })

      it('renders the form with errors and user input if an error has been sent to the flash', async () => {
        const errorsAndUserInput = createMock<ErrorsAndUserInput>()
        ;(fetchErrorsAndUserInput as jest.Mock).mockReturnValue(errorsAndUserInput)

        await applicationsController.new()(request, response, next)

        expect(response.render).toHaveBeenCalledWith('applications/new', {
          pageHeading: "Enter the person's CRN",
          errors: errorsAndUserInput.errors,
          errorSummary: errorsAndUserInput.errorSummary,
          ...errorsAndUserInput.userInput,
        })
      })
    })
  })

  describe('eligibilityCheck', () => {
    const mockPerson = (tierScore: string) => {
      const tierDto = tierDtoFactory.build({ tierScore })
      const person = fullPersonFactory.build({ crn, tier: tierDto })
      personService.findByCrn.mockResolvedValue(person)
      return { person }
    }

    beforeEach(() => {
      request = createMock<Request>({
        params: { crn, applicationContext: 'cas' },
        user: { token },
      })
    })

    it('should redirect to the offences page, if the tier is V3 and the person is eligible for AP', async () => {
      mockPerson('A')

      await applicationsController.eligibilityCheck()(request, response, next)

      expect(personService.findByCrn).toHaveBeenCalledWith(token, crn)
      expect(response.redirect).toHaveBeenCalledWith(
        paths.applications.people.selectOffence({ crn, applicationContext }),
      )
    })

    it('should render the CAS2 warning page if the person is not eligible for AP', async () => {
      const { person } = mockPerson('E')

      await applicationsController.eligibilityCheck()(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/people/eligibilityCheck', {
        showStopPage: false,
        backLink: paths.applications.new({}),
        continuePath: paths.applications.people.cas2Option({ crn }),
        dashboardPath: paths.applications.dashboard({}),
        person,
        tierScore: 'E',
      })
    })

    it('should not render the Stop page, even if the person has a MISSING tier (SAS-1715)', async () => {
      const { person } = mockPerson('MISSING')

      await applicationsController.eligibilityCheck()(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/people/eligibilityCheck', {
        showStopPage: false,
        backLink: paths.applications.new({}),
        continuePath: paths.applications.people.cas2Option({ crn }),
        dashboardPath: paths.applications.dashboard({}),
        person,
        tierScore: 'MISSING',
      })
    })

    it('should throw if the person has a tier that is null', () => {
      mockPerson(null)

      expect(async () => {
        await applicationsController.eligibilityCheck()(request, response, next)
      }).rejects.toThrowError(`CRN: ${crn} has no tier`)
    })
  })

  describe('cas2Option', () => {
    const originalEnvironment = config.environment
    beforeEach(() => {
      request = createMock<Request>({
        params: { crn },
        user: { token },
      })
    })

    afterEach(() => {
      config.environment = originalEnvironment
    })

    it('should render the CAS2 option page', async () => {
      await applicationsController.cas2Option()(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/people/cas2Option', {
        continuePath: paths.applications.people.selectOffence({ crn, applicationContext }),
        backLink: paths.applications.people.eligibilityCheck({ crn }),
        cas2Link:
          'https://community-accommodation-tier-2-bail-dev.hmpps.service.justice.gov.uk/new-cohorts/applications/before-you-start?referred_by=cas1_interstitial',
      })
    })

    it('should use the CAS2 link from the environment', async () => {
      config.paths.cas2StartLink = 'cas2-link'

      await applicationsController.cas2Option()(request, response, next)

      expect(response.render).toHaveBeenCalledWith(
        'applications/people/cas2Option',
        expect.objectContaining({
          cas2Link: 'cas2-link?referred_by=cas1_interstitial',
        }),
      )
    })
  })

  describe('manageApplications', () => {
    const referrer = 'http://localhost/foo/bar'

    const mockGetAll = (list: Array<Cas1ApplicationSummary>) => {
      const paginatedResponse = paginatedResponseFactory.build({
        data: list,
      }) as PaginatedResponse<Cas1ApplicationSummary>
      applicationService.getAll.mockResolvedValue(paginatedResponse)
    }

    const person = personFactory.build({ crn })

    const expectedRenderParams = {
      contextKeyDetails: personKeyDetails(person, undefined),
      applicationContext: 'cas',
      applicationCount: 0,
      applicationsHeader: getApplicationTableHeader(),
      applicationsRows: getApplicationTableRows([], ''),
      pageHeading: 'There are no existing applications for this CRN',
      continuePath: paths.applications.people.selectOffence({ crn, applicationContext }),
      backLink: '/applications/new',
    }

    beforeEach(() => {
      ;(fetchErrorsAndUserInput as jest.Mock).mockImplementation(() => {
        return { errors: {}, errorSummary: [] }
      })
      personService.findByCrn.mockResolvedValue(person)

      request = createMock<Request>({
        params: { crn, applicationContext: 'cas' },
        session: { user: { id: 'user-id' } },
        user: {
          token,
        },
        headers: {
          referer: referrer,
        },
      })
    })

    it('should render the page with a continue button if there are no existing applications', async () => {
      mockGetAll([])

      await applicationsController.manageApplications()(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/manageApplications', {
        ...expectedRenderParams,
      })

      expect(applicationService.getAll).toHaveBeenCalledWith(
        token,
        1,
        undefined,
        undefined,
        {
          crnOrName: crn,
          status: statusesLimitedToOne,
        },
        1000,
      )

      expect(personService.findByCrn).toHaveBeenCalledWith(token, crn)
    })

    it('should render the content if the application list is not empty', async () => {
      const applicationList = [cas1ApplicationSummaryFactory.build({ person })]
      mockGetAll(applicationList)

      await applicationsController.manageApplications()(request, response, next)

      expect(response.render).toHaveBeenCalledWith('applications/manageApplications', {
        ...expectedRenderParams,
        contextKeyDetails: personKeyDetails(person, applicationList[0].risks.tier.value),
        applicationCount: applicationList.length,
        applicationsRows: getApplicationTableRows(applicationList, ''),
        pageHeading: 'There is 1 existing application for this CRN',
        continuePath: undefined,
      })
      expect(applicationService.getAll).toHaveBeenCalledWith(
        token,
        1,
        undefined,
        undefined,
        {
          crnOrName: crn,
          status: statusesLimitedToOne,
        },
        1000,
      )
    })
  })

  describe('create', () => {
    const outcome = cas1CreateApplicationOutcomeFactory.build()
    const firstPage = '/foo/bar'
    const offences = activeOffenceFactory.buildList(2)
    const person = personFactory.build()

    beforeEach(() => {
      request = createMock<Request>({
        user: { token },
      })
      request.body.crn = 'some-crn'
      request.body.offenceId = offences[0].offenceId
      request.body.applicationContext = 'cas'

      personService.getOffences.mockResolvedValue(offences)
      personService.findByCrn.mockResolvedValue(person)
      applicationService.createApplication.mockResolvedValue(outcome)

      jest.spyOn(applicationUtils, 'firstPageOfApplicationJourney').mockReturnValue(firstPage)
    })

    it('creates an application and redirects to the first page of the first step', async () => {
      const requestHandler = applicationsController.create()

      await requestHandler(request, response, next)

      expect(applicationService.createApplication).toHaveBeenCalledWith('SOME_TOKEN', 'some-crn', offences[0])
      expect(applicationUtils.firstPageOfApplicationJourney).toHaveBeenCalledWith(outcome.applicationId, person, 'cas')
      expect(response.redirect).toHaveBeenCalledWith(firstPage)
    })

    it('sets errors and redirects if the offence not selected', async () => {
      const requestHandler = applicationsController.create()

      await requestHandler(request, response, next)

      expect(applicationService.createApplication).toHaveBeenCalledWith('SOME_TOKEN', 'some-crn', offences[0])
      expect(applicationUtils.firstPageOfApplicationJourney).toHaveBeenCalledWith(outcome.applicationId, person, 'cas')
      expect(response.redirect).toHaveBeenCalledWith(firstPage)
    })

    it('add errors to flash and redirects to offence not selected', async () => {
      request.body.offenceId = undefined

      const requestHandler = applicationsController.create()

      await requestHandler(request, response, next)

      expect(response.redirect).toHaveBeenCalledWith(
        paths.applications.people.selectOffence({ crn: request.body.crn, applicationContext }),
      )
      expect(addErrorMessageToFlash).toHaveBeenCalledWith(request, 'You must select the index offence', 'offenceId')
    })
  })

  describe('submit', () => {
    it('calls the application service with the application id if the checkbox is ticked', async () => {
      const application = applicationFactory.build()
      application.data = { 'basic-information': { 'sentence-type': '' } }
      applicationService.findApplication.mockResolvedValue(application)

      const requestHandler = applicationsController.submit()

      request.params.id = 'some-id'
      request.body.confirmation = 'submit'

      await requestHandler(request, response, next)

      expect(applicationService.findApplication).toHaveBeenCalledWith(token, 'some-id')
      expect(getResponses).toHaveBeenCalledWith(application)
      expect(applicationService.submit).toHaveBeenCalledWith(token, application)
      expect(response.render).toHaveBeenCalledWith('applications/confirm', {
        pageHeading: 'Application confirmation',
      })
    })

    it('sets errors and redirects if the confirmation checkbox is not ticked', async () => {
      const application = applicationFactory.build()

      applicationService.findApplication.mockResolvedValue(application)
      const indexRequest = { ...request, params: { id: 'some-id' }, body: { confirmation: 'some-id' } }

      await applicationsController.submit()(indexRequest, response, next)

      expect(applicationService.findApplication).toHaveBeenCalledWith(token, 'some-id')
      expect(addErrorMessageToFlash).toHaveBeenCalledWith(
        indexRequest,
        'You must confirm the information provided is complete, accurate and up to date.',
        'confirmation',
      )
      expect(response.redirect).toHaveBeenCalledWith(paths.applications.show({ id: application.id }))
    })
  })
})
