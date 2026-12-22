import { Cas1Application as Application, Cas1EligibilityOverrideDto } from '../../@types/shared'
import FamaOverrideDetails from '../../form-pages/apply/reasons-for-placement/basic-information/famaOverrideDetails'
import { pageDataFromApplicationOrAssessment } from '../../form-pages/utils'

export const eligibilityOverrideFromApplication = (application: Application): Cas1EligibilityOverrideDto => {
  const { overrideReason, approvalSummary, managerName, approvalDate } =
    pageDataFromApplicationOrAssessment(FamaOverrideDetails, application) || {}

  const data: Cas1EligibilityOverrideDto = {
    approvalDate,
    approvingManagerName: managerName,
    reason: overrideReason,
    supportingInformation: approvalSummary,
  }
  return overrideReason ? data : undefined
}
