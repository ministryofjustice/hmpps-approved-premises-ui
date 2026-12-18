import { path } from 'static-path'

const applicationsPath = path('/applications')
const applicationPath = applicationsPath.path(':id')

const pagesPath = applicationPath.path('tasks/:task/pages/:page')
const peoplePath = applicationsPath.path('people')
const personPath = peoplePath.path(':crn')
const personContextPath = personPath.path(':applicationContext')
const withdrawalsPath = applicationPath.path('withdrawals')
const withdrawablesPath = applicationPath.path('withdrawables')
const appealsPath = applicationPath.path('appeals')

const paths = {
  applications: {
    new: applicationsPath.path('new'),
    startFama: applicationsPath.path('start/fama/:crn'),
    startFamaOverride: applicationsPath.path('start/fama-override/:crn'),
    start: applicationsPath.path('start'),
    startWarning: applicationsPath.path('start-warning'),
    dashboard: applicationsPath.path('dashboard'),
    people: {
      find: peoplePath.path('find'),
      selectOffence: personContextPath.path('select-offence'),
      manageApplications: personContextPath.path('manage-applications'),
      documents: personPath.path('documents/:documentId'),
      eligibilityCheck: personPath.path('eligibility-check'),
      cas2Option: personPath.path('cas2-option'),
    },
    create: applicationsPath,
    index: applicationsPath,
    show: applicationPath,
    update: applicationPath,
    checkYourAnswers: applicationPath.path('check-your-answers'),
    submission: applicationPath.path('submission'),
    withdrawables: {
      show: withdrawablesPath.path('show'),
      create: withdrawablesPath.path('create'),
    },
    withdraw: {
      new: withdrawalsPath.path('new'),
      create: withdrawalsPath,
    },
    expire: applicationPath.path('expire'),
    pages: {
      show: pagesPath,
      update: pagesPath,
    },
    notes: {
      new: applicationPath.path('notes/new'),
      create: applicationPath.path('notes/create'),
    },
    appeals: {
      create: appealsPath,
      new: appealsPath.path('new'),
      show: appealsPath.path(':appealId'),
    },
  },
}

export default paths
