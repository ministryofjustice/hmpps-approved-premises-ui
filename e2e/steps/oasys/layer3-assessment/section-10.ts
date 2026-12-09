import { expect, Page } from '@playwright/test'

type OasysTierProfile = 'A' | 'B' | 'C'
type RiskScore = 'Low' | 'Medium' | 'High' | 'Very High'

const dismissTierBasedOnRiskDialogIfPresent = async (page: Page) => {
  const yesButton = page.locator('div[role="alertdialog"] #YES')
  const dialogAppeared = await yesButton
    .waitFor({ state: 'visible', timeout: 2_000 })
    .then(() => true)
    .catch(() => false)
  if (dialogAppeared) {
    await yesButton.click()
  }
}

const roshSummaryScoresByTier: Record<OasysTierProfile, Record<string, RiskScore>> = {
  A: {
    itm_SUM6_1_1: 'Very High',
    itm_SUM6_2_1: 'Very High',
    itm_SUM6_3_1: 'Very High',
    itm_SUM6_4_1: 'Very High',
    itm_SUM6_1_2: 'High',
    itm_SUM6_2_2: 'High',
    itm_SUM6_3_2: 'High',
    itm_SUM6_4_2: 'High',
    itm_SUM6_5_2: 'High',
  },
  B: {
    itm_SUM6_1_1: 'Very High',
    itm_SUM6_2_1: 'Medium',
    itm_SUM6_3_1: 'High',
    itm_SUM6_4_1: 'Medium',
    itm_SUM6_1_2: 'Medium',
    itm_SUM6_2_2: 'Medium',
    itm_SUM6_3_2: 'Medium',
    itm_SUM6_4_2: 'Medium',
    itm_SUM6_5_2: 'Medium',
  },
  C: {
    itm_SUM6_1_1: 'Medium',
    itm_SUM6_2_1: 'Medium',
    itm_SUM6_3_1: 'Medium',
    itm_SUM6_4_1: 'Medium',
    itm_SUM6_1_2: 'Medium',
    itm_SUM6_2_2: 'Medium',
    itm_SUM6_3_2: 'Medium',
    itm_SUM6_4_2: 'Medium',
    itm_SUM6_5_2: 'Medium',
  },
}

const setRoSHSummaryScores = async (page: Page, tier: OasysTierProfile, includeSexualOffence: boolean) => {
  const scores = { ...roshSummaryScoresByTier[tier] }
  if (!includeSexualOffence) {
    Object.keys(scores)
      .filter(fieldId => fieldId.startsWith('itm_SUM6_1_'))
      .forEach(fieldId => {
        scores[fieldId] = 'Low'
      })
  }

  await Promise.all(
    Object.entries(scores).map(async ([fieldId, score]) => {
      const select = page.locator(`#${fieldId}`)
      if ((await select.count()) === 0) return
      await select.selectOption({ label: score })
    }),
  )
}

export const completeRoSHSection10RoSHSummary = async (
  page: Page,
  tier: OasysTierProfile = 'A',
  includeSexualOffence: boolean = true,
) => {
  await page.fill(
    '#textarea_SUM1',
    `OASys Question - 'R10.1 Who is at risk.' - Answer Input - '${includeSexualOffence ? 'Child' : 'Known Adult'}'`,
  )
  await page.fill(
    '#textarea_SUM2',
    "OASys Question - 'R10.2 - What is the nature of the risk' - Answer Input - 'Test Nature'",
  )
  await page.fill(
    '#textarea_SUM9',
    "OASys Question - 'Further analysis of risk factors' - Answer Input - 'Test Risk Greatest'",
  )
  await page.fill(
    '#textarea_SUM10',
    "OASys Question - 'R10.5 - What strengths and protective factors are actively present or could be developed and how will they mitigate the risk factors?' - Answer Input - 'Test Factors to mitigate the risk'",
  )
  await page.fill(
    '#textarea_SUM11',
    "OASys Question - 'R10.3 - In what circumstances or situations would offending be most likely to occur and are any of these currently present' - Answer Input - ' Test lifestyle deterioration & victim proximity circumstances'",
  )
  await page.fill(
    '#textarea_SUM8',
    "OASys Question - 'If necessary record the details of any key documents or reports used in this analysis:' - Answer Input - ' Test documents'",
  )

  await page.locator('select[id^="itm_SUM6_"]').first().waitFor()
  await setRoSHSummaryScores(page, tier, includeSexualOffence)

  await page.keyboard.press('End')
  await page.click('input[value="Save"]')
  await dismissTierBasedOnRiskDialogIfPresent(page)
  await page.click('input[value="Next"]')
  await dismissTierBasedOnRiskDialogIfPresent(page)
  await expect(page.locator('#contextleft > h3')).toHaveText('Risk Management Plan (Layer 3)')
}
