import type { Campaign } from '../types/campaign'

export const galapaCampaigns: Campaign[] = [
  {
    id: 'galapa-villa-olimpica-juguetes',
    title: '60 juguetes para la novena',
    municipality: 'Galapa',
    neighborhood: 'Villa Olímpica',
    itemLabel: 'juguetes',
    itemCurrent: 42,
    itemTarget: 60,
    goalCop: 1_800_000,
    raisedCop: 1_260_000,
    status: 'recaudando',
    coordinates: { lat: 10.8967, lng: -74.8592 },
    milestones: [
      {
        id: 'galapa-m1-cotizacion',
        label: 'Cotización',
        percent: 40,
        completed: true,
        evidence: [
          {
            id: 'galapa-ev-cotizacion',
            kind: 'factura',
            label: 'Cotización de juguetes',
            url: '/mocks/evidence/galapa-cotizacion.pdf',
          },
        ],
      },
      {
        id: 'galapa-m2-entrega',
        label: 'Entrega',
        percent: 60,
        completed: false,
        evidence: [
          {
            id: 'galapa-ev-foto-entrega',
            kind: 'foto',
            label: 'Foto de entrega',
            url: '/mocks/evidence/galapa-entrega.jpg',
          },
          {
            id: 'galapa-ev-factura-entrega',
            kind: 'factura',
            label: 'Factura de compra',
            url: '/mocks/evidence/galapa-factura.pdf',
          },
        ],
      },
    ],
  },
  {
    id: 'soledad-centro-kits',
    title: '40 kits escolares',
    municipality: 'Soledad',
    neighborhood: 'Centro',
    itemLabel: 'kits escolares',
    itemCurrent: 40,
    itemTarget: 40,
    goalCop: 2_400_000,
    raisedCop: 2_400_000,
    status: 'resguardo',
    coordinates: { lat: 10.9184, lng: -74.7673 },
    milestones: [
      {
        id: 'soledad-m1-cotizacion',
        label: 'Cotización',
        percent: 40,
        completed: true,
        evidence: [
          {
            id: 'soledad-ev-cotizacion',
            kind: 'factura',
            label: 'Cotización de kits',
            url: '/mocks/evidence/soledad-cotizacion.pdf',
          },
        ],
      },
      {
        id: 'soledad-m2-compra',
        label: 'Compra en caja segura',
        percent: 60,
        completed: true,
        evidence: [
          {
            id: 'soledad-ev-factura',
            kind: 'factura',
            label: 'Factura de compra',
            url: '/mocks/evidence/soledad-factura.pdf',
          },
        ],
      },
    ],
  },
  {
    id: 'barranquilla-suroccidente-mercados',
    title: '30 mercados familiares',
    municipality: 'Barranquilla',
    neighborhood: 'Suroccidente',
    itemLabel: 'mercados familiares',
    itemCurrent: 30,
    itemTarget: 30,
    goalCop: 3_000_000,
    raisedCop: 3_000_000,
    status: 'verificado',
    coordinates: { lat: 10.9639, lng: -74.7964 },
    milestones: [
      {
        id: 'baq-m1-cotizacion',
        label: 'Cotización',
        percent: 40,
        completed: true,
        evidence: [
          {
            id: 'baq-ev-cotizacion',
            kind: 'factura',
            label: 'Cotización de mercados',
            url: '/mocks/evidence/baq-cotizacion.pdf',
          },
        ],
      },
      {
        id: 'baq-m2-entrega',
        label: 'Entrega verificada',
        percent: 60,
        completed: true,
        evidence: [
          {
            id: 'baq-ev-foto',
            kind: 'foto',
            label: 'Foto de entrega',
            url: '/mocks/evidence/baq-entrega.jpg',
          },
          {
            id: 'baq-ev-factura',
            kind: 'factura',
            label: 'Factura de compra',
            url: '/mocks/evidence/baq-factura.pdf',
          },
        ],
      },
    ],
  },
]
