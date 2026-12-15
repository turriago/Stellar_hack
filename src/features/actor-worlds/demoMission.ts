import type { Campaign, Role } from '../../shared/types/campaign'

/** Campaña hilo de la demo jurado (Villa Olímpica). */
export const HERO_CAMPAIGN_ID = 'galapa-villa-olimpica-juguetes'

export interface DemoMission {
  chapter: 1 | 2 | 3
  total: 3
  done: boolean
  /** Título corto del capítulo */
  chapterTitle: string
  /** Instrucción de una línea: qué hacer ahora */
  now: string
  /** Rol que debería actuar */
  suggestedRole: Role
  heroId: string
  heroTitle: string
  remainingItems: number
}

function goalReached(c: Campaign): boolean {
  return c.raisedCop >= c.goalCop || c.itemCurrent >= c.itemTarget
}

function deliveryEvidenceReady(c: Campaign): boolean {
  const evidence = c.milestones[1]?.evidence ?? []
  const hasFoto = evidence.some((e) => e.kind === 'foto')
  const hasFactura = evidence.some((e) => e.kind === 'factura')
  return hasFoto && hasFactura
}

export function findHeroCampaign(campaigns: Campaign[]): Campaign | undefined {
  return campaigns.find((c) => c.id === HERO_CAMPAIGN_ID) ?? campaigns[0]
}

/** Deriva el capítulo de la historia Galapa según el estado real. */
export function deriveDemoMission(campaigns: Campaign[]): DemoMission {
  const hero = findHeroCampaign(campaigns)
  const heroId = hero?.id ?? HERO_CAMPAIGN_ID
  const heroTitle = hero?.title ?? '60 juguetes para la novena'
  const remaining = hero
    ? Math.max(0, hero.itemTarget - hero.itemCurrent)
    : 18

  if (!hero) {
    return {
      chapter: 1,
      total: 3,
      done: false,
      chapterTitle: 'Aportar',
      now: 'Entra como ciudadano y aporta en Galapa.',
      suggestedRole: 'ciudadano',
      heroId,
      heroTitle,
      remainingItems: remaining,
    }
  }

  if (hero.status === 'verificado') {
    return {
      chapter: 3,
      total: 3,
      done: true,
      chapterTitle: 'Cerrado',
      now: 'Historia completa. En Ciudadano revisa la bitácora y los comprobantes.',
      suggestedRole: 'ciudadano',
      heroId,
      heroTitle,
      remainingItems: 0,
    }
  }

  if (hero.status === 'resguardo') {
    if (deliveryEvidenceReady(hero)) {
      return {
        chapter: 3,
        total: 3,
        done: false,
        chapterTitle: 'Veeduría',
        now: `Doña Rosa: confirma foto y factura de «${heroTitle}» en el barrio.`,
        suggestedRole: 'veedor',
        heroId,
        heroTitle,
        remainingItems: 0,
      }
    }
    return {
      chapter: 2,
      total: 3,
      done: false,
      chapterTitle: 'Operar',
      now: 'Fundación: sube la foto de entrega (sin rostros de niños) y la factura.',
      suggestedRole: 'fundacion',
      heroId,
      heroTitle,
      remainingItems: 0,
    }
  }

  // recaudando
  if (goalReached(hero)) {
    return {
      chapter: 2,
      total: 3,
      done: false,
      chapterTitle: 'Operar',
      now: 'Meta reunida. Fundación: envía la cotización y pide el anticipo 40%.',
      suggestedRole: 'fundacion',
      heroId,
      heroTitle,
      remainingItems: 0,
    }
  }

  return {
    chapter: 1,
    total: 3,
    done: false,
    chapterTitle: 'Aportar',
    now:
      remaining > 0
        ? `Ciudadano: aporta en Galapa. Faltan ${remaining} ${hero.itemLabel}.`
        : 'Ciudadano: abre Galapa y aporta juguetes.',
    suggestedRole: 'ciudadano',
    heroId,
    heroTitle,
    remainingItems: remaining,
  }
}

export function roleLabelEs(role: Role): string {
  if (role === 'ciudadano') return 'Ciudadano'
  if (role === 'fundacion') return 'Fundación'
  return 'Veedor'
}
