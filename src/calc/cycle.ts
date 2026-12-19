import type {
  BirdProfile,
  CycleTask,
  CycleTemplate,
  FeedPhase,
  SpeciesData,
  Stage,
  Vaccination,
} from '../data/schema'
import { valueAt, stepAt, type Ranged } from './interp'
import { dailyFeedG, dailyWaterL, feedPhaseAt } from './feed'
import { broodingArea, marketAgeDays } from './planner'

export interface DayPlan {
  day: number
  stage: Stage | undefined
  isPrep: boolean
  temperature?: Ranged
  spotTemperature?: Ranged
  humidity?: Ranged
  lightHours?: number
  lightLux?: number
  feedPhase?: FeedPhase
  feedGPerBird?: number
  feedKgFlock?: number
  waterLFlock?: number
  targetWeightG?: Ranged
  broodAreaM2?: number
  vaccinations: Vaccination[]
  tasks: CycleTask[]
  signs: CycleTemplate['signs']
}

export function stageAt(tpl: CycleTemplate, day: number): Stage | undefined {
  return tpl.stages.find((s) => day >= s.fromDay && day <= s.toDay)
}

export function tasksOn(tpl: CycleTemplate, day: number): CycleTask[] {
  return tpl.tasks.filter((t) => (t.daily ? day >= t.fromDay && day <= t.toDay : day === t.fromDay))
}

/** Complete plan for one day of the cycle. `birds` = live birds expected that day. */
export function dayPlan(
  sp: SpeciesData,
  tpl: CycleTemplate,
  day: number,
  birds: number,
  floorM2?: number,
): DayPlan {
  const base = {
    day,
    stage: stageAt(tpl, day),
    tasks: tasksOn(tpl, day),
    signs: tpl.signs.filter((s) => day >= s.fromDay && day <= s.toDay),
    vaccinations: sp.health.vaccinations.filter((v) => v.day === day),
  }
  if (day < 0) return { ...base, isPrep: true }
  const feedG = dailyFeedG(sp, day)
  return {
    ...base,
    isPrep: false,
    temperature: valueAt(sp.environment.temperature, day),
    spotTemperature:
      day <= sp.environment.spotBroodingTemperature.points.at(-1)!.day
        ? valueAt(sp.environment.spotBroodingTemperature, day)
        : undefined,
    humidity: valueAt(sp.environment.humidity, day),
    lightHours: stepAt(sp.environment.lightHours, day),
    lightLux: stepAt(sp.environment.lightIntensity, day),
    feedPhase: feedPhaseAt(sp, day),
    feedGPerBird: feedG,
    feedKgFlock: (feedG * birds) / 1000,
    waterLFlock: dailyWaterL(sp, day) * birds,
    targetWeightG: valueAt(sp.growth.bodyWeight, day),
    broodAreaM2: floorM2 !== undefined ? broodingArea(sp, birds, day, floorM2).areaM2 : undefined,
  }
}

/**
 * Last day the cycle covers: the usual end age, or later when the template's stages go
 * further (days for keepers who raise the birds longer than the usual market age).
 */
export function cycleLastDay(tpl: Pick<CycleTemplate, 'stages'>, endAge: number): number {
  return Math.max(Math.round(endAge), tpl.stages.at(-1)?.toDay ?? 0)
}

/** Days shown after the flock's age when it is older than the tables. */
export const CYCLE_LOOKAHEAD_DAYS = 7
/** Upper bound for an open-ended (long) cycle: one year. */
export const CYCLE_MAX_DAY = 365

/**
 * All days from preparation through the last day the template covers. When the flock is
 * older than that (raised for a long time), the list keeps going a week past its age,
 * up to one year; those days carry the last day's targets.
 */
export function cycleDays(sp: SpeciesData, tpl: CycleTemplate, age = 0): number[] {
  const dataLast = cycleLastDay(tpl, marketAgeDays(sp))
  const last = Math.max(dataLast, Math.min(CYCLE_MAX_DAY, Math.round(age) + CYCLE_LOOKAHEAD_DAYS))
  const out: number[] = []
  for (let d = -tpl.prepDays; d <= last; d++) out.push(d)
  return out
}

export interface CycleEnd {
  /** Usual end age (market age), in days. */
  endAge: number
  /** Last day the schedule has data for (>= endAge). */
  lastDay: number
  /** The usual cycle time is complete (age >= endAge). */
  done: boolean
  /** Days past the usual end (0 on the end day, negative before it). */
  daysOver: number
  /** Older than the last day in the tables: targets stay at the last day's values. */
  beyondData: boolean
}

export function cycleEnd(endAge: number, lastDay: number, age: number): CycleEnd {
  const end = Math.round(endAge)
  return {
    endAge: end,
    lastDay: Math.max(end, lastDay),
    done: age >= end,
    daysOver: age - end,
    beyondData: age > Math.max(end, lastDay),
  }
}

/** Cycle end for a meat group (null for layers and pigeons: their endpoint isn't an end). */
export function profileCycleEnd(p: BirdProfile, age: number): CycleEnd | null {
  if (p.cycle.endpoint !== 'market') return null
  const end = p.cycle.endpointAge.value
  return cycleEnd(end, cycleLastDay(p.cycle.template, end), age)
}
