import './app.css';
import { MotionConfig } from 'motion/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createHashRouter, redirect } from 'react-router';
import type { ComponentType } from 'react';
import { useStore } from './data/store';
import { homeOf } from './ui/kit';
import { Notes, Oops, Shell } from './ui/shell';

const parts = {
  home: () => import('./family/Home'),
  rent: () => import('./family/Rent'),
  icu: () => import('./family/Icu'),
  book: () => import('./family/Book'),
  rentals: () => import('./family/Rentals'),
  track: () => import('./family/Track'),
  care: () => import('./family/Care'),
  medicines: () => import('./family/Medicines'),
  ambulance: () => import('./family/Ambulance'),
  ask: () => import('./ask/Ask'),
  teamToday: () => import('./team/Today'),
  job: () => import('./team/Job'),
  unit: () => import('./team/Unit'),
  duty: () => import('./team/Duty'),
  trip: () => import('./team/Trip'),
  ownerToday: () => import('./owner/Today'),
  ownerRentals: () => import('./owner/Rentals'),
  stock: () => import('./owner/Stock'),
  dispatch: () => import('./owner/Dispatch'),
  roster: () => import('./owner/Roster'),
  money: () => import('./owner/Money'),
  more: () => import('./owner/More'),
};
type Part = Awaited<ReturnType<(typeof parts)[keyof typeof parts]>>;

/** Loads a screen's file the first time it is opened. */
const at = (path: string, part: keyof typeof parts, name: string) => ({ path, lazy: async () => ({ Component: ((await parts[part]()) as unknown as Record<string, ComponentType>)[name]! }) });
export type { Part };

const router = createHashRouter([
  {
    path: '/',
    Component: Shell,
    ErrorBoundary: Oops,
    HydrateFallback: () => null,
    children: [
      { index: true, loader: () => redirect(useStore.getState().started ? homeOf(useStore.getState().mode) : '/welcome') },
      at('welcome', 'home', 'Welcome'),
      at('home', 'home', 'Home'),
      at('rent', 'rent', 'Rent'),
      at('rent/:kind', 'rent', 'MachinePage'),
      at('icu', 'icu', 'Icu'),
      at('book', 'book', 'Book'),
      at('rentals', 'rentals', 'Rentals'),
      at('rentals/:id', 'rentals', 'RentalPage'),
      at('track/:id', 'track', 'Track'),
      at('care', 'care', 'Care'),
      at('care/:service', 'care', 'ServicePage'),
      at('card', 'care', 'MedicalCard'),
      at('medicines', 'medicines', 'Medicines'),
      at('ambulance', 'ambulance', 'Ambulance'),
      at('ambulance/:id', 'ambulance', 'TripPage'),
      at('ask', 'ask', 'Ask'),
      at('team', 'teamToday', 'Today'),
      at('team/job/:id', 'job', 'JobPage'),
      at('team/scan', 'unit', 'Scan'),
      at('team/unit/:id', 'unit', 'UnitPage'),
      at('team/duty', 'duty', 'Duty'),
      at('team/trip/:id', 'trip', 'Trip'),
      at('owner', 'ownerToday', 'Today'),
      at('owner/rentals', 'ownerRentals', 'Rentals'),
      at('owner/rentals/:id', 'ownerRentals', 'RentalPage'),
      at('owner/unit/:id', 'unit', 'UnitPage'),
      at('owner/stock', 'stock', 'Stock'),
      at('owner/stickers', 'stock', 'Stickers'),
      at('owner/dispatch', 'dispatch', 'Dispatch'),
      at('owner/roster', 'roster', 'Roster'),
      at('owner/access', 'roster', 'Access'),
      at('owner/payments', 'money', 'Payments'),
      at('owner/reports', 'money', 'Reports'),
      at('owner/more', 'more', 'More'),
      at('owner/automations', 'more', 'Automations'),
      at('owner/service', 'more', 'Service'),
      { path: 'notes', Component: Notes },
      { path: '*', loader: () => redirect('/') },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
    </MotionConfig>
  </StrictMode>,
);

// Fetch the remaining screens once the first one is up, so later taps open at once.
setTimeout(() => Object.values(parts).forEach((p) => void p()), 1500);
