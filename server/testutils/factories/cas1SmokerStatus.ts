import { Factory } from 'fishery'
import { faker } from '@faker-js/faker/locale/en_GB'
import type { Cas1SmokerStatusDto } from '@approved-premises/api'

export default Factory.define<Cas1SmokerStatusDto>(() => ({
  status: faker.helpers.arrayElement(['smoker', 'nonSmoker', 'vaper']),
}))
