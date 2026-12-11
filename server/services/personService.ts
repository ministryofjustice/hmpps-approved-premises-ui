import type { Response } from 'express'
import type {
  ActiveOffence,
  Adjudication,
  Cas1OASysGroup,
  Cas1OASysGroupName,
  Cas1OASysMetadata,
  Cas1PersonalTimeline,
  Cas1SpaceBookingShortSummary,
  Licence,
  Cas1CsraHistoryEntryDto,
  Person,
  PersonAcctAlert,
  PersonRisks,
  PrisonCaseNote,
  CaseDetail,
  Cas1OASysAssessmentSuitabilityStrategyDto,
  Cas1SmokerStatusDto,
} from '@approved-premises/api'
import { HttpError } from 'http-errors'
import type { PersonClient, RestClientBuilder } from '../data'

export class OasysNotFoundError extends Error {
  constructor(
    message?: string,
    private readonly data?: Record<string, unknown>,
  ) {
    super(message)
  }
}

export default class PersonService {
  constructor(private readonly personClientFactory: RestClientBuilder<PersonClient>) {}

  async findByCrn(token: string, crn: string, checkCaseload = false): Promise<Person> {
    return this.personClientFactory(token).search(crn, checkCaseload)
  }

  async getOffences(token: string, crn: string): Promise<Array<ActiveOffence>> {
    return this.personClientFactory(token).offences(crn)
  }

  async getPrisonCaseNotes(token: string, crn: string): Promise<Array<PrisonCaseNote>> {
    return this.personClientFactory(token).prisonCaseNotes(crn)
  }

  async getAdjudications(token: string, crn: string): Promise<Array<Adjudication>> {
    return this.personClientFactory(token).adjudications(crn)
  }

  async getAcctAlerts(token: string, crn: string): Promise<Array<PersonAcctAlert>> {
    return this.personClientFactory(token).acctAlerts(crn)
  }

  async getOasysMetadata(
    token: string,
    crn: string,
    suitabilityStrategy: Cas1OASysAssessmentSuitabilityStrategyDto = 'completed_in_last_six_months',
  ): Promise<Cas1OASysMetadata> {
    const personClient = this.personClientFactory(token)

    try {
      return await personClient.oasysMetadata(crn, suitabilityStrategy)
    } catch (error) {
      if ((error as HttpError)?.data?.status === 404) {
        throw new OasysNotFoundError(`Oasys record not found for CRN: ${crn}`, { status: 404 })
      }
      throw error
    }
  }

  async getOasysAnswers(
    token: string,
    crn: string,
    group: Cas1OASysGroupName,
    suitabilityStrategy: Cas1OASysAssessmentSuitabilityStrategyDto,
    selectedSections: Array<number> = [],
  ): Promise<Cas1OASysGroup> {
    const personClient = this.personClientFactory(token)
    try {
      return await personClient.oasysAnswers(crn, group, suitabilityStrategy, selectedSections)
    } catch (error) {
      if ((error as HttpError)?.data?.status === 404) {
        throw new OasysNotFoundError(`Oasys record not found for CRN: ${crn}`, { status: 404 })
      }
      throw error
    }
  }

  async riskProfile(token: string, crn: string): Promise<PersonRisks> {
    return this.personClientFactory(token).riskProfile(crn)
  }

  async csraHistory(token: string, crn: string): Promise<Array<Cas1CsraHistoryEntryDto>> {
    return this.personClientFactory(token).csraHistory(crn)
  }

  async getDocument(token: string, crn: string, documentId: string, response: Response): Promise<void> {
    return this.personClientFactory(token).document(crn, documentId, response)
  }

  async getTimeline(token: string, crn: string): Promise<Cas1PersonalTimeline> {
    return this.personClientFactory(token).timeline(crn)
  }

  async licenceDetails(token: string, crn: string): Promise<Licence> {
    return this.personClientFactory(token).licenceDetails(crn)
  }

  async getSpaceBookings(
    token: string,
    crn: string,
    includeCancelled: boolean = true,
  ): Promise<Array<Cas1SpaceBookingShortSummary>> {
    return this.personClientFactory(token).spaceBookings(crn, includeCancelled)
  }

  async getSmokerStatus(token: string, crn: string): Promise<Cas1SmokerStatusDto> {
    return this.personClientFactory(token).smokerStatus(crn)
  }

  async getCaseDetail(token: string, crn: string): Promise<CaseDetail> {
    return this.personClientFactory(token).caseDetail(crn)
  }

  async getDietAndAllergyDetails(token: string, crn: string) {
    return this.personClientFactory(token).dietAndAllergy(crn)
  }
}
