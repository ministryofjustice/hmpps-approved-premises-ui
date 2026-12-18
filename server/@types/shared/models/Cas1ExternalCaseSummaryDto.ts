/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Cas1ExternalApplicationDto } from './Cas1ExternalApplicationDto';
import type { Cas1ExternalPlacementV2Dto } from './Cas1ExternalPlacementV2Dto';
import type { Cas1ExternalRequestForPlacementOutcomeDto } from './Cas1ExternalRequestForPlacementOutcomeDto';
export type Cas1ExternalCaseSummaryDto = {
    applications: Array<Cas1ExternalApplicationDto>;
    requestForPlacements: Array<Cas1ExternalRequestForPlacementOutcomeDto>;
    residence?: Cas1ExternalPlacementV2Dto;
};

