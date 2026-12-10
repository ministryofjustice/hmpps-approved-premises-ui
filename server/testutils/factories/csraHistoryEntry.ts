import { Factory } from 'fishery'
import { faker } from '@faker-js/faker/locale/en_GB'
import { Cas1CsraHistoryEntryDto } from '@approved-premises/api'
import { DateFormats } from '../../utils/dateUtils'
import { csraClassificationMapping } from '../../utils/resident'

export default Factory.define<Cas1CsraHistoryEntryDto>(() => ({
  assessmentComment: faker.lorem.words(20),
  assessmentDate: DateFormats.dateObjToIsoDate(faker.date.recent({ days: 365 })),
  classificationCode: faker.helpers.arrayElement(Object.keys(csraClassificationMapping)),
}))
