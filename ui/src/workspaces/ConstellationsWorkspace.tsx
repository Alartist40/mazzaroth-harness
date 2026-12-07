import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as api from '../api';
import { ThemedSelect } from '../components/ThemedSelect';
import type {
  DbNode, ConstellationStar, ConstellationDef, PlanetaryBody, StarSystemDef,
  OfflineMapPack, HabitTask, StepGoal, BibleVerseEntry, DevotionalItem, MapPlace
} from '../types';

const CONSTELLATIONS_DATA: ConstellationDef[] = [
  {
    id: 'ursa_minor',
    name: 'Ursa Minor',
    latin: 'Little Bear · Polar Anchor',
    hemisphere: 'north',
    season: 'circumpolar',
    seasonLabel: 'YEAR-ROUND (N)',
    latRange: '0° to +90° N',
    ra: '15h 00m',
    dec: '+77° 42′',
    guideRole: 'Polaris marks True North (000°). Its altitude above the horizon equals your exact Northern latitude.',
    color: '#facc15',
    stars: [
      { id: 'polaris', label: 'Polaris', r: 0.03, a: 0.0, primary: true },
      { id: 'yildun', label: 'Yildun', r: 0.12, a: 0.45 },
      { id: 'urodelus', label: 'ε UMi', r: 0.20, a: 0.62 },
      { id: 'kochab', label: 'Kochab', r: 0.29, a: 0.85, primary: true },
      { id: 'pherkad', label: 'Pherkad', r: 0.30, a: 0.68 },
      { id: 'zeta', label: 'ζ UMi', r: 0.23, a: 0.78 }
    ],
    lines: [[0, 1], [1, 2], [2, 5], [5, 3], [3, 4], [4, 2]],
    pointerTo: null
  },
  {
    id: 'ursa_major',
    name: 'Ursa Major',
    latin: 'Great Bear · Spring Zenith',
    hemisphere: 'north',
    season: 'spring',
    seasonLabel: 'SPRING PEAK',
    latRange: '-30° to +90° N',
    ra: '11h 18m',
    dec: '+55° 22′',
    guideRole: 'Merak & Dubhe point 5× their separation directly to Polaris.',
    color: '#38bdf8',
    stars: [
      { id: 'alkaid', label: 'Alkaid', r: 0.56, a: 1.48 },
      { id: 'mizar', label: 'Mizar', r: 0.49, a: 1.32 },
      { id: 'alioth', label: 'Alioth', r: 0.43, a: 1.15 },
      { id: 'megrez', label: 'Megrez', r: 0.38, a: 0.96 },
      { id: 'phecda', label: 'Phecda', r: 0.42, a: 0.80 },
      { id: 'merak', label: 'Merak', r: 0.36, a: 0.64, primary: true },
      { id: 'dubhe', label: 'Dubhe', r: 0.31, a: 0.78, primary: true }
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
    pointerTo: { targetConstellation: 'ursa_minor', targetStarIdx: 0, fromStarIdx: 6, label: '5× → POLARIS' }
  },
  {
    id: 'cassiopeia',
    name: 'Cassiopeia',
    latin: 'The Queen · Autumn Zenith',
    hemisphere: 'north',
    season: 'autumn',
    seasonLabel: 'AUTUMN PEAK',
    latRange: '-20° to +90° N',
    ra: '01h 19m',
    dec: '+60° 43′',
    guideRole: 'Opposes Ursa Major across Polaris; bisecting its W-angle points North.',
    color: '#c084fc',
    stars: [
      { id: 'caph', label: 'Caph', r: 0.34, a: 3.65 },
      { id: 'schedar', label: 'Schedar', r: 0.39, a: 3.84, primary: true },
      { id: 'gamma', label: 'Gamma Cas', r: 0.35, a: 4.02 },
      { id: 'ruchbah', label: 'Ruchbah', r: 0.40, a: 4.21 },
      { id: 'segin', label: 'Segin', r: 0.33, a: 4.42 }
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
    pointerTo: { targetConstellation: 'ursa_minor', targetStarIdx: 0, fromStarIdx: 2, label: 'BISECTOR → POLARIS' }
  },
  {
    id: 'orion',
    name: 'Orion',
    latin: 'The Hunter · Winter Equatorial',
    hemisphere: 'both',
    season: 'winter',
    seasonLabel: 'WINTER PEAK',
    latRange: '+85° N to -75° S',
    ra: '05h 35m',
    dec: '-01° 12′',
    guideRole: 'Mintaka on Orion’s Belt lies on the celestial equator, rising due East (090°) and setting due West (270°).',
    color: '#fb923c',
    stars: [
      { id: 'betelgeuse', label: 'Betelgeuse', r: 0.64, a: 2.35, primary: true },
      { id: 'bellatrix', label: 'Bellatrix', r: 0.66, a: 2.55 },
      { id: 'mintaka', label: 'Mintaka', r: 0.73, a: 2.49, primary: true },
      { id: 'alnilam', label: 'Alnilam', r: 0.74, a: 2.45 },
      { id: 'alnitak', label: 'Alnitak', r: 0.75, a: 2.41 },
      { id: 'saiph', label: 'Saiph', r: 0.84, a: 2.36 },
      { id: 'rigel', label: 'Rigel', r: 0.85, a: 2.56, primary: true }
    ],
    lines: [[0, 1], [0, 4], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [5, 6]],
    pointerTo: null
  },
  {
    id: 'cygnus',
    name: 'Cygnus',
    latin: 'Northern Cross · Summer',
    hemisphere: 'north',
    season: 'summer',
    seasonLabel: 'SUMMER PEAK',
    latRange: '-40° S to +90° N',
    ra: '20h 37m',
    dec: '+42° 02′',
    guideRole: 'Deneb anchors the Summer Triangle; the cross axis flies southwest along the Milky Way.',
    color: '#34d399',
    stars: [
      { id: 'deneb', label: 'Deneb', r: 0.44, a: 5.55, primary: true },
      { id: 'sadr', label: 'Sadr', r: 0.52, a: 5.65 },
      { id: 'albireo', label: 'Albireo', r: 0.65, a: 5.76, primary: true },
      { id: 'gienah', label: 'Gienah', r: 0.50, a: 5.48 },
      { id: 'fawaris', label: 'Fawaris', r: 0.55, a: 5.82 }
    ],
    lines: [[0, 1], [1, 2], [3, 1], [1, 4]],
    pointerTo: null
  },
  {
    id: 'crux',
    name: 'Crux',
    latin: 'Southern Cross · Australis',
    hemisphere: 'south',
    season: 'autumn',
    seasonLabel: 'AUTUMN PEAK',
    latRange: '+20° N to -90° S',
    ra: '12h 26m',
    dec: '-60° 11′',
    guideRole: 'Extend the long beam (Gacrux → Acrux) 4.5× southward to locate True South (180°).',
    color: '#f87171',
    stars: [
      { id: 'gacrux', label: 'Gacrux', r: 0.30, a: 1.15 },
      { id: 'acrux', label: 'Acrux', r: 0.21, a: 1.18, primary: true },
      { id: 'mimosa', label: 'Mimosa', r: 0.26, a: 1.04, primary: true },
      { id: 'imai', label: 'Imai', r: 0.27, a: 1.31 }
    ],
    lines: [[0, 1], [2, 3]],
    pointerTo: null
  },
  { id: 'pegasus', name: 'Pegasus', latin: 'Pegasus', hemisphere: 'north', season: 'autumn', seasonLabel: 'AUTUMN PEAK', latRange: '+90° N to -60° S', ra: '22h 41m', dec: '+19° 27′', guideRole: 'Great Square anchors autumn sky & points directly into Andromeda.', color: '#38bdf8', stars: [{ id: 'markab', label: 'Markab', r: 0.62, a: 5.75, primary: true }, { id: 'scheat', label: 'Scheat', r: 0.50, a: 5.82 }, { id: 'algenib', label: 'Algenib', r: 0.64, a: 6.02 }, { id: 'alpheratz', label: 'Alpheratz', r: 0.51, a: 6.05, primary: true }], lines: [[0, 1], [1, 3], [3, 2], [2, 0]], pointerTo: null },
  { id: 'andromeda', name: 'Andromeda', latin: 'Andromeda', hemisphere: 'north', season: 'autumn', seasonLabel: 'AUTUMN PEAK', latRange: '+90° N to -40° S', ra: '00h 48m', dec: '+37° 25′', guideRole: 'Hosts M31 Andromeda Galaxy, the farthest naked-eye object (2.5M LY).', color: '#c084fc', stars: [{ id: 'and1', label: 'Alpheratz', r: 0.51, a: 6.05, primary: true }, { id: 'and2', label: 'Mirach', r: 0.48, a: 0.14, primary: true }, { id: 'and3', label: 'Almach', r: 0.44, a: 0.36 }], lines: [[0, 1], [1, 2]], pointerTo: null },
  { id: 'perseus', name: 'Perseus', latin: 'Perseus', hemisphere: 'north', season: 'winter', seasonLabel: 'WINTER PEAK', latRange: '+90° N to -35° S', ra: '03h 10m', dec: '+45° 00′', guideRole: 'Follows Cassiopeia along the Milky Way; home to eclipsing binary Algol.', color: '#60a5fa', stars: [{ id: 'mirfak', label: 'Mirfak', r: 0.42, a: 0.68, primary: true }, { id: 'algol', label: 'Algol', r: 0.50, a: 0.60, primary: true }, { id: 'per3', label: 'Atik', r: 0.56, a: 0.78 }, { id: 'per4', label: 'Delta Per', r: 0.46, a: 0.76 }], lines: [[1, 0], [0, 3], [3, 2]], pointerTo: null },
  { id: 'taurus', name: 'Taurus', latin: 'Taurus', hemisphere: 'north', season: 'winter', seasonLabel: 'WINTER PEAK', latRange: '+90° N to -65° S', ra: '04h 42m', dec: '+14° 52′', guideRole: 'Orion’s Belt points northwest to fiery Aldebaran and the Pleiades (M45).', color: '#fb923c', stars: [{ id: 'aldebaran', label: 'Aldebaran', r: 0.68, a: 1.05, primary: true }, { id: 'elnath', label: 'Elnath', r: 0.58, a: 1.22, primary: true }, { id: 'hyades', label: 'Hyades', r: 0.70, a: 0.98 }, { id: 'pleiades', label: 'Pleiades', r: 0.62, a: 0.85 }], lines: [[3, 2], [2, 0], [0, 1]], pointerTo: null },
  { id: 'gemini', name: 'Gemini', latin: 'Gemini', hemisphere: 'north', season: 'winter', seasonLabel: 'WINTER PEAK', latRange: '+90° N to -60° S', ra: '07h 04m', dec: '+22° 36′', guideRole: 'Twin bright stars Castor & Pollux mark the winter ecliptic.', color: '#facc15', stars: [{ id: 'castor', label: 'Castor', r: 0.56, a: 1.72, primary: true }, { id: 'pollux', label: 'Pollux', r: 0.60, a: 1.80, primary: true }, { id: 'alhena', label: 'Alhena', r: 0.71, a: 1.62 }, { id: 'wasat', label: 'Wasat', r: 0.65, a: 1.74 }], lines: [[0, 1], [1, 3], [3, 2], [0, 2]], pointerTo: null },
  { id: 'auriga', name: 'Auriga', latin: 'Auriga', hemisphere: 'north', season: 'winter', seasonLabel: 'WINTER PEAK', latRange: '+90° N to -40° S', ra: '06h 04m', dec: '+42° 01′', guideRole: 'Capella is the 6th brightest star in the night sky and near-circumpolar in the north.', color: '#fde047', stars: [{ id: 'capella', label: 'Capella', r: 0.42, a: 1.26, primary: true }, { id: 'menkalinan', label: 'Menkalinan', r: 0.45, a: 1.42 }, { id: 'mahasim', label: 'Mahasim', r: 0.53, a: 1.44 }, { id: 'hassaleh', label: 'Hassaleh', r: 0.52, a: 1.18 }], lines: [[0, 1], [1, 2], [2, 3], [3, 0]], pointerTo: null },
  { id: 'canis_major', name: 'Canis Major', latin: 'Canis Major', hemisphere: 'both', season: 'winter', seasonLabel: 'WINTER PEAK', latRange: '+60° N to -90° S', ra: '06h 49m', dec: '-22° 08′', guideRole: 'Orion’s Belt points southeast directly to Sirius, the brightest star in Earth’s sky.', color: '#7dd3fc', stars: [{ id: 'sirius', label: 'Sirius', r: 0.85, a: 1.60, primary: true }, { id: 'adhara', label: 'Adhara', r: 0.91, a: 1.68 }, { id: 'wezen', label: 'Wezen', r: 0.89, a: 1.73 }, { id: 'mirzam', label: 'Mirzam', r: 0.86, a: 1.50 }], lines: [[3, 0], [0, 2], [2, 1]], pointerTo: null },
  { id: 'leo', name: 'Leo', latin: 'Leo', hemisphere: 'north', season: 'spring', seasonLabel: 'SPRING PEAK', latRange: '+90° N to -65° S', ra: '10h 40m', dec: '+13° 08′', guideRole: 'The Sickle asterism & Regulus anchor spring ecliptic navigation.', color: '#fbbf24', stars: [{ id: 'regulus', label: 'Regulus', r: 0.72, a: 2.52, primary: true }, { id: 'algieba', label: 'Algieba', r: 0.66, a: 2.58 }, { id: 'zosma', label: 'Zosma', r: 0.67, a: 2.80 }, { id: 'denebola', label: 'Denebola', r: 0.73, a: 2.94, primary: true }], lines: [[0, 1], [1, 2], [2, 3], [3, 0]], pointerTo: null },
  { id: 'bootes', name: 'Boötes', latin: 'Boötes', hemisphere: 'north', season: 'spring', seasonLabel: 'SPRING PEAK', latRange: '+90° N to -50° S', ra: '14h 42m', dec: '+31° 12′', guideRole: 'Follow the Big Dipper’s handle (“Arc to Arcturus”) to locate orange giant Arcturus.', color: '#fb923c', stars: [{ id: 'arcturus', label: 'Arcturus', r: 0.62, a: 3.62, primary: true }, { id: 'izar', label: 'Izar', r: 0.56, a: 3.70 }, { id: 'sgin', label: 'Seginus', r: 0.48, a: 3.66 }, { id: 'nekkar', label: 'Nekkar', r: 0.46, a: 3.82 }, { id: 'muphrid', label: 'Muphrid', r: 0.64, a: 3.52 }], lines: [[4, 0], [0, 1], [1, 3], [3, 2], [2, 0]], pointerTo: null },
  { id: 'virgo', name: 'Virgo', latin: 'Virgo', hemisphere: 'both', season: 'spring', seasonLabel: 'SPRING PEAK', latRange: '+80° N to -80° S', ra: '13h 24m', dec: '-04° 09′', guideRole: 'Continue past Arcturus (“Speed on to Spica”) to find blue-white binary Spica.', color: '#a78bfa', stars: [{ id: 'spica', label: 'Spica', r: 0.84, a: 3.40, primary: true }, { id: 'porrima', label: 'Porrima', r: 0.78, a: 3.22 }, { id: 'vindemiatrix', label: 'Vindemiatrix', r: 0.72, a: 3.28 }, { id: 'heze', label: 'Heze', r: 0.80, a: 3.46 }], lines: [[2, 1], [1, 0], [0, 3]], pointerTo: null },
  { id: 'hercules', name: 'Hercules', latin: 'Hercules', hemisphere: 'north', season: 'summer', seasonLabel: 'SUMMER PEAK', latRange: '+90° N to -50° S', ra: '17h 23m', dec: '+27° 29′', guideRole: 'The Keystone asterism holds M13 Great Globular Cluster between Boötes and Lyra.', color: '#34d399', stars: [{ id: 'kornephoros', label: 'Kornephoros', r: 0.56, a: 4.18 }, { id: 'zeta_her', label: 'Zeta Her', r: 0.50, a: 4.24 }, { id: 'eta_her', label: 'Eta Her', r: 0.45, a: 4.28 }, { id: 'pi_her', label: 'Pi Her', r: 0.47, a: 4.42, primary: true }, { id: 'rasalgethi', label: 'Rasalgethi', r: 0.62, a: 4.40 }], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]], pointerTo: null },
  { id: 'lyra', name: 'Lyra', latin: 'Lyra', hemisphere: 'north', season: 'summer', seasonLabel: 'SUMMER PEAK', latRange: '+90° N to -40° S', ra: '18h 51m', dec: '+36° 41′', guideRole: 'Vega is the brightest vertex of the Summer Triangle and primary zenith reference.', color: '#38bdf8', stars: [{ id: 'vega', label: 'Vega', r: 0.46, a: 4.76, primary: true }, { id: 'sheliak', label: 'Sheliak', r: 0.52, a: 4.82 }, { id: 'sulafat', label: 'Sulafat', r: 0.53, a: 4.89 }, { id: 'delta_lyr', label: 'Delta Lyr', r: 0.49, a: 4.88 }], lines: [[0, 1], [1, 2], [2, 3], [3, 0]], pointerTo: null },
  { id: 'aquila', name: 'Aquila', latin: 'Aquila', hemisphere: 'both', season: 'summer', seasonLabel: 'SUMMER PEAK', latRange: '+85° N to -75° S', ra: '19h 40m', dec: '+03° 24′', guideRole: 'Altair forms the southern apex of the Summer Triangle straddling the celestial equator.', color: '#22d3ee', stars: [{ id: 'altair', label: 'Altair', r: 0.74, a: 5.08, primary: true }, { id: 'tarazed', label: 'Tarazed', r: 0.71, a: 5.05 }, { id: 'alshain', label: 'Alshain', r: 0.77, a: 5.10 }, { id: 'deneb_okab', label: 'Deneb Okab', r: 0.78, a: 4.94 }], lines: [[1, 0], [0, 2], [0, 3]], pointerTo: null },
  { id: 'sagittarius', name: 'Sagittarius', latin: 'Sagittarius', hemisphere: 'both', season: 'summer', seasonLabel: 'SUMMER PEAK', latRange: '+55° N to -90° S', ra: '19h 05m', dec: '-28° 28′', guideRole: 'The Teapot spout points directly toward Sagittarius A*, the Galactic Center.', color: '#f472b6', stars: [{ id: 'kaus_aus', label: 'Kaus Australis', r: 0.90, a: 4.74, primary: true }, { id: 'nunki', label: 'Nunki', r: 0.87, a: 4.90, primary: true }, { id: 'ascella', label: 'Ascella', r: 0.91, a: 4.88 }, { id: 'kaus_bor', label: 'Kaus Borealis', r: 0.85, a: 4.76 }], lines: [[0, 3], [3, 1], [1, 2], [2, 0]], pointerTo: null },
  { id: 'draco', name: 'Draco', latin: 'Draco', hemisphere: 'north', season: 'summer', seasonLabel: 'CIRCUMPOLAR', latRange: '+90° N to -15° S', ra: '15h 08m', dec: '+67° 00′', guideRole: 'Winds between Ursa Major and Ursa Minor; Thuban was the ancient Egyptian Pole Star.', color: '#10b981', stars: [{ id: 'eltanin', label: 'Eltanin', r: 0.34, a: 4.55, primary: true }, { id: 'rastaban', label: 'Rastaban', r: 0.36, a: 4.46 }, { id: 'thuban', label: 'Thuban', r: 0.25, a: 3.55, primary: true }, { id: 'giausar', label: 'Giausar', r: 0.22, a: 2.95 }], lines: [[1, 0], [0, 2], [2, 3]], pointerTo: null },
  { id: 'cepheus', name: 'Cepheus', latin: 'Cepheus', hemisphere: 'north', season: 'autumn', seasonLabel: 'CIRCUMPOLAR', latRange: '+90° N to -10° S', ra: '22h 00m', dec: '+71° 00′', guideRole: 'House-shaped circumpolar constellation whose apex Errai points toward Polaris.', color: '#818cf8', stars: [{ id: 'alderamin', label: 'Alderamin', r: 0.28, a: 5.45, primary: true }, { id: 'alfirk', label: 'Alfirk', r: 0.21, a: 5.55 }, { id: 'errai', label: 'Errai', r: 0.14, a: 5.95, primary: true }, { id: 'zeta_cep', label: 'Zeta Cep', r: 0.31, a: 5.72 }], lines: [[0, 1], [1, 2], [2, 3], [3, 0]], pointerTo: null },
  { id: 'aquarius', name: 'Aquarius', latin: 'Aquarius', hemisphere: 'both', season: 'autumn', seasonLabel: 'AUTUMN PEAK', latRange: '+65° N to -90° S', ra: '22h 17m', dec: '-10° 47′', guideRole: 'Ancient equatorial water-bearer constellation south of the Great Square of Pegasus.', color: '#38bdf8', stars: [{ id: 'sadalsuud', label: 'Sadalsuud', r: 0.80, a: 5.58, primary: true }, { id: 'sadalmelik', label: 'Sadalmelik', r: 0.77, a: 5.72, primary: true }, { id: 'skat', label: 'Skat', r: 0.85, a: 5.88 }], lines: [[0, 1], [1, 2]], pointerTo: null },
  { id: 'pisces', name: 'Pisces', latin: 'Pisces', hemisphere: 'north', season: 'autumn', seasonLabel: 'AUTUMN PEAK', latRange: '+90° N to -65° S', ra: '00h 28m', dec: '+13° 41′', guideRole: 'Contains the Vernal Equinox (First Point of Aries) where RA = 0h 00m begins.', color: '#93c5fd', stars: [{ id: 'alrescha', label: 'Alrescha', r: 0.74, a: 0.45, primary: true }, { id: 'fumalsamakah', label: 'Circlet', r: 0.75, a: 6.08 }, { id: 'eta_psc', label: 'Kullat Nunu', r: 0.66, a: 0.32 }], lines: [[1, 0], [0, 2]], pointerTo: null },
  { id: 'aries', name: 'Aries', latin: 'Aries', hemisphere: 'north', season: 'autumn', seasonLabel: 'AUTUMN PEAK', latRange: '+90° N to -60° S', ra: '02h 38m', dec: '+20° 47′', guideRole: 'Compact navigational arc led by Hamal between Pisces and Taurus.', color: '#fca5a5', stars: [{ id: 'hamal', label: 'Hamal', r: 0.62, a: 0.52, primary: true }, { id: 'sheratan', label: 'Sheratan', r: 0.64, a: 0.47 }, { id: 'mesarthim', label: 'Mesarthim', r: 0.67, a: 0.45 }], lines: [[0, 1], [1, 2]], pointerTo: null },
  { id: 'libra', name: 'Libra', latin: 'Libra', hemisphere: 'both', season: 'spring', seasonLabel: 'SPRING PEAK', latRange: '+65° N to -90° S', ra: '15h 11m', dec: '-15° 14′', guideRole: 'The Balance scales bridge Virgo and Scorpius along the southern ecliptic.', color: '#a3e635', stars: [{ id: 'zubenelgenubi', label: 'Zubenelgenubi', r: 0.86, a: 3.82, primary: true }, { id: 'zubeneschamali', label: 'Zubeneschamali', r: 0.82, a: 3.92, primary: true }, { id: 'brachium', label: 'Brachium', r: 0.90, a: 3.90 }], lines: [[0, 1], [1, 2], [2, 0]], pointerTo: null },
  { id: 'centaurus', name: 'Centaurus', latin: 'Centaurus', hemisphere: 'south', season: 'spring', seasonLabel: 'SOUTHERN PEAK', latRange: '+25° N to -90° S', ra: '13h 04m', dec: '-47° 20′', guideRole: 'Alpha & Beta Centauri serve as the Southern Pointers straight to Crux.', color: '#facc15', stars: [{ id: 'alpha_cen', label: 'Rigil Kentaurus', r: 0.34, a: 1.48, primary: true }, { id: 'hadar', label: 'Hadar', r: 0.31, a: 1.38, primary: true }, { id: 'menkent', label: 'Menkent', r: 0.52, a: 1.42 }], lines: [[0, 1], [1, 2]], pointerTo: null },
  { id: 'carina', name: 'Carina', latin: 'Carina', hemisphere: 'south', season: 'winter', seasonLabel: 'SOUTHERN PEAK', latRange: '+20° N to -90° S', ra: '08h 41m', dec: '-63° 13′', guideRole: 'Canopus is the 2nd brightest star in the entire night sky — primary spacecraft attitude reference.', color: '#38bdf8', stars: [{ id: 'canopus', label: 'Canopus', r: 0.42, a: 0.42, primary: true }, { id: 'miaplacidus', label: 'Miaplacidus', r: 0.25, a: 0.78 }, { id: 'avior', label: 'Avior', r: 0.34, a: 0.62 }], lines: [[0, 2], [2, 1]], pointerTo: null }
];

const STAR_SYSTEMS: StarSystemDef[] = [
  {
    id: 'sol',
    name: 'SOL SYSTEM',
    subtitle: 'G2V Main Sequence · 8 Major Planets',
    x: 0.50,
    y: 0.48,
    starColor: '#facc15',
    glowColor: 'rgba(250, 204, 21, 0.34)',
    spectral: 'G2V · 5,778 K',
    distance: '0.00 LY',
    habitableZone: '0.95 – 1.37 AU',
    age: '4.60 Gyr',
    energyGhz: 245,
    bodies: [
      { id: 'mercury', name: 'Mercury', code: 'SOL-01', orbitR: 54, speed: 0.026, angle: 0.4, size: 4.5, color: '#a8a29e', au: '0.39 AU', period: '88 d', gravity: '0.38 g', moons: 0, moonNames: [], temp: '440 K', desc: 'Innermost silicate-iron terrestrial world.' },
      { id: 'venus', name: 'Venus', code: 'SOL-02', orbitR: 80, speed: 0.019, angle: 1.9, size: 6.4, color: '#fde047', au: '0.72 AU', period: '225 d', gravity: '0.90 g', moons: 0, moonNames: [], temp: '737 K', desc: 'Supercritical CO₂ greenhouse atmosphere.' },
      { id: 'earth', name: 'Earth', code: 'SOL-03', orbitR: 110, speed: 0.015, angle: 3.1, size: 7.4, color: '#38bdf8', au: '1.00 AU', period: '365.25 d', gravity: '1.00 g', moons: 1, moonNames: ['Luna'], temp: '288 K', desc: 'Liquid hydrosphere, N₂/O₂ atmosphere, and geomagnetic shield.' },
      { id: 'mars', name: 'Mars', code: 'SOL-04', orbitR: 140, speed: 0.012, angle: 4.7, size: 5.6, color: '#f97316', au: '1.52 AU', period: '687 d', gravity: '0.38 g', moons: 2, moonNames: ['Phobos', 'Deimos'], temp: '210 K', desc: 'Ferric-oxide world with Valles Marineris and polar ice caps.' },
      { id: 'jupiter', name: 'Jupiter', code: 'SOL-05', orbitR: 186, speed: 0.007, angle: 0.9, size: 12.2, color: '#fbbf24', au: '5.20 AU', period: '11.86 yr', gravity: '2.53 g', moons: 6, moonNames: ['Io', 'Europa', 'Ganymede', 'Callisto', 'Amalthea', 'Himalia'], temp: '165 K', desc: 'Banded hydrogen-helium gas giant with the Great Red Spot.' },
      { id: 'saturn', name: 'Saturn', code: 'SOL-06', orbitR: 230, speed: 0.005, angle: 2.5, size: 10.4, color: '#eab308', au: '9.58 AU', period: '29.45 yr', gravity: '1.07 g', moons: 8, moonNames: ['Titan', 'Enceladus', 'Rhea', 'Mimas', 'Dione', 'Tethys', 'Iapetus', 'Hyperion'], hasRings: true, temp: '134 K', desc: 'Ringed giant framed by multi-band ice & stone rings.' },
      { id: 'uranus', name: 'Uranus', code: 'SOL-07', orbitR: 268, speed: 0.0038, angle: 5.2, size: 8.0, color: '#22d3ee', au: '19.2 AU', period: '84.0 yr', gravity: '0.89 g', moons: 5, moonNames: ['Titania', 'Oberon', 'Umbriel', 'Ariel', 'Miranda'], hasRings: true, temp: '76 K', desc: 'Ice giant tilted 97.8° onto its orbital ecliptic plane.' },
      { id: 'neptune', name: 'Neptune', code: 'SOL-08', orbitR: 304, speed: 0.003, angle: 3.9, size: 7.8, color: '#6366f1', au: '30.1 AU', period: '164.8 yr', gravity: '1.14 g', moons: 3, moonNames: ['Triton', 'Proteus', 'Nereid'], temp: '72 K', desc: 'Supersonic methane winds and retrograde moon Triton.' }
    ]
  },
  {
    id: 'aethon',
    name: 'AETHON BINARY',
    subtitle: 'K2V / M1V Flare Pair · 3 Planets',
    x: 0.28,
    y: 0.28,
    starColor: '#fb7185',
    glowColor: 'rgba(251, 113, 133, 0.34)',
    spectral: 'K2V + M1V · 4,850 K',
    distance: '14.2 LY',
    habitableZone: '0.62 – 0.94 AU',
    age: '6.10 Gyr',
    energyGhz: 412,
    bodies: [
      { id: 'aet_1', name: 'Vespera', code: 'AET-01', orbitR: 118, speed: 0.015, angle: 1.4, size: 8.4, color: '#fbbf24', au: '0.78 AU', period: '241 d', gravity: '1.08 g', moons: 2, moonNames: ['Cinder', 'Ash'], temp: '295 K', desc: 'Temperate circumbinary ocean world.' },
      { id: 'aet_2', name: 'Boreas', code: 'AET-02', orbitR: 184, speed: 0.008, angle: 3.8, size: 11.2, color: '#c084fc', au: '2.40 AU', period: '3.9 yr', gravity: '1.90 g', moons: 3, moonNames: ['Krios', 'Nyx', 'Aether'], hasRings: true, temp: '140 K', desc: 'Ringed sub-Jovian outer giant.' }
    ]
  },
  {
    id: 'khione',
    name: 'KHIONE GIANT',
    subtitle: 'B8V Blue Giant · High-Flux Sector',
    x: 0.72,
    y: 0.26,
    starColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.36)',
    spectral: 'B8V · 11,400 K',
    distance: '48.6 LY',
    habitableZone: '6.40 – 9.80 AU',
    age: '0.28 Gyr',
    energyGhz: 890,
    bodies: [
      { id: 'khi_1', name: 'Cryos Major', code: 'KHI-01', orbitR: 148, speed: 0.011, angle: 2.1, size: 11.5, color: '#38bdf8', au: '7.50 AU', period: '11.4 yr', gravity: '2.15 g', moons: 3, moonNames: ['Rime', 'Frost', 'Halo'], hasRings: true, temp: '155 K', desc: 'Deep azure ice giant with shepherd rings.' }
    ]
  },
  {
    id: 'zharkov',
    name: 'ZHARKOV RING',
    subtitle: 'F8V Yellow-White Star · Concentric Belts',
    x: 0.74,
    y: 0.70,
    starColor: '#34d399',
    glowColor: 'rgba(52, 211, 153, 0.34)',
    spectral: 'F8V · 6,250 K',
    distance: '29.4 LY',
    habitableZone: '1.35 – 1.95 AU',
    age: '3.20 Gyr',
    energyGhz: 318,
    bodies: [
      { id: 'zha_1', name: 'Solstice', code: 'ZHA-01', orbitR: 128, speed: 0.014, angle: 2.7, size: 8.2, color: '#34d399', au: '1.58 AU', period: '660 d', gravity: '1.02 g', moons: 2, moonNames: ['Dawn', 'Dusk'], temp: '284 K', desc: 'Habitable-zone continent world.' }
    ]
  },
  {
    id: 'drake',
    name: 'DRAKE SECTOR',
    subtitle: 'A5V Astrometric Beacon',
    x: 0.25,
    y: 0.72,
    starColor: '#c084fc',
    glowColor: 'rgba(192, 132, 252, 0.34)',
    spectral: 'A5V · 8,200 K',
    distance: '36.1 LY',
    habitableZone: '2.80 – 4.10 AU',
    age: '0.95 Gyr',
    energyGhz: 530,
    bodies: [
      { id: 'drk_1', name: 'Meridian', code: 'DRK-01', orbitR: 136, speed: 0.013, angle: 3.8, size: 8.4, color: '#a78bfa', au: '3.25 AU', period: '4.4 yr', gravity: '0.98 g', moons: 2, moonNames: ['Compass', 'Vane'], temp: '276 K', desc: 'Archipelago ocean world.' }
    ]
  }
];

const ConstellationsWorkspace: React.FC<{ initialConstellation?: string }> = ({ initialConstellation }) => {
  const [view, setView] = useState<'dome' | 'systems' | 'orbital' | 'planet'>('dome');
  const [hemisphere, setHemisphere] = useState<'north' | 'south'>('north');
  const [season, setSeason] = useState<'all' | 'spring' | 'summer' | 'autumn' | 'winter'>('all');
  const [selectedConstId, setSelectedConstId] = useState<string>('ursa_major');
  const [hoveredConstId, setHoveredConstId] = useState<string | null>(null);
  const [selectedSysId, setSelectedSysId] = useState<string>('sol');
  const [hoveredSysId, setHoveredSysId] = useState<string | null>(null);
  const [selectedBodyId, setSelectedBodyId] = useState<string>('saturn');
  const [hoveredBodyId, setHoveredBodyId] = useState<string | null>(null);
  const [liveSky, setLiveSky] = useState<any>(null);
  const [skyMonth, setSkyMonth] = useState<number>(new Date().getMonth() + 1);
  const [skyHourOffset, setSkyHourOffset] = useState<number>(0);
  const [nightVision, setNightVision] = useState<boolean>(false);

  useEffect(() => {
    if (!initialConstellation) return;
    const ql = initialConstellation.toLowerCase();
    const match = CONSTELLATIONS_DATA.find((c) => c.name.toLowerCase().includes(ql) || c.id.includes(ql));
    if (match) {
      setView('dome');
      setSelectedConstId(match.id);
    }
  }, [initialConstellation]);

  useEffect(() => {
    const lat = hemisphere === 'north' ? 35.6762 : -33.8688;
    const now = new Date();
    const utHour = (now.getUTCHours() + now.getUTCMinutes() / 60 + skyHourOffset + 24) % 24;
    api
      .getSkyProjection(lat, 139.6503, {
        year: now.getUTCFullYear(),
        month: skyMonth,
        day: 15,
        hour: Number(utHour.toFixed(2)),
      })
      .then(setLiveSky)
      .catch(() => {});
  }, [hemisphere, skyMonth, skyHourOffset]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(0);
  const hitRef = useRef<{ type: 'const' | 'sys' | 'body'; id: string; x: number; y: number; r: number }[]>([]);

  const visibleConstellations = useMemo(
    () =>
      CONSTELLATIONS_DATA.filter((c) => {
        const hOk = c.hemisphere === hemisphere || c.hemisphere === 'both';
        const sOk = season === 'all' || c.season === season || c.season === 'circumpolar';
        return hOk && sOk;
      }),
    [hemisphere, season]
  );

  const activeConst = useMemo(
    () =>
      visibleConstellations.find((c) => c.id === (hoveredConstId || selectedConstId)) ||
      visibleConstellations[0] ||
      CONSTELLATIONS_DATA[0],
    [visibleConstellations, hoveredConstId, selectedConstId]
  );

  const activeSystem = useMemo(
    () => STAR_SYSTEMS.find((s) => s.id === (hoveredSysId || selectedSysId)) || STAR_SYSTEMS[0],
    [hoveredSysId, selectedSysId]
  );

  const activeBody = useMemo(() => {
    const sys = STAR_SYSTEMS.find((s) => s.id === selectedSysId) || STAR_SYSTEMS[0];
    return sys.bodies.find((b) => b.id === (hoveredBodyId || selectedBodyId)) || sys.bodies[0];
  }, [selectedSysId, hoveredBodyId, selectedBodyId]);

  const cycleFocusPlanet = (dir: number) => {
    const sys = STAR_SYSTEMS.find((s) => s.id === selectedSysId) || STAR_SYSTEMS[0];
    const idx = Math.max(0, sys.bodies.findIndex((b) => b.id === selectedBodyId));
    const next = sys.bodies[(idx + dir + sys.bodies.length) % sys.bodies.length];
    setSelectedBodyId(next.id);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const bgStars = Array.from({ length: 180 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.2 + 0.3,
      a: Math.random() * 0.5 + 0.15
    }));

    const ringStones = Array.from({ length: 190 }, (_, i) => ({
      ang: (i / 190) * Math.PI * 2 + Math.random() * 0.2,
      band: 1.52 + (i % 5) * 0.14 + Math.random() * 0.06,
      size: 1.1 + (i % 3) * 0.85,
      speed: 0.004 + (i % 4) * 0.0012
    }));

    const syncSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const draw = () => {
      syncSize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      hitRef.current = [];
      phaseRef.current += 0.015;

      for (const s of bgStars) {
        ctx.fillStyle = `rgba(226, 232, 240, ${s.a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (view === 'dome') {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const maxR = Math.min(w, h) * 0.42;

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
        ctx.lineWidth = 1;
        for (let r = 1; r <= 5; r++) {
          ctx.beginPath();
          ctx.arc(cx, cy, (maxR / 5) * r, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let sp = 0; sp < 12; sp++) {
          const ang = (sp / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
          ctx.stroke();
        }
        // Planisphere 12-Month & Cardinal Compass Rim (Image 3 style)
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, maxR + 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        months.forEach((m, i) => {
          const a = -Math.PI / 2 + (i + 0.5) * ((Math.PI * 2) / 12);
          ctx.fillText(m.toUpperCase().slice(0, 3), cx + Math.cos(a) * (maxR + 24), cy + Math.sin(a) * (maxR + 24));
        });
        [['N', -Math.PI / 2], ['E', 0], ['S', Math.PI / 2], ['W', Math.PI]].forEach(([lbl, a]) => {
          const x = cx + Math.cos(a as number) * (maxR + 12);
          const y = cy + Math.sin(a as number) * (maxR + 12);
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(x, y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#06040a';
          ctx.font = '800 9px "JetBrains Mono", monospace';
          ctx.fillText(lbl as string, x, y + 0.5);
        });
        ctx.restore();

        const coordsMap: Record<string, { x: number; y: number }[]> = {};
        const focusId = hoveredConstId || selectedConstId;

        // Layer full offline astrometry catalog from Rust /api/sky (normalized by server radius)
        if (liveSky) {
          const skyScale = maxR / (Number(liveSky.radius) || 300);
          (liveSky.background_stars || []).forEach((bs: any) => {
            if (!bs.is_visible) return;
            const bx = cx + bs.x * skyScale;
            const by = cy + bs.y * skyScale;
            ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
            ctx.fillRect(bx, by, bs.magnitude < 4.5 ? 1.6 : 1.1, bs.magnitude < 4.5 ? 1.6 : 1.1);
          });
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
          ctx.lineWidth = 0.9;
          (liveSky.lines || []).forEach((seg: any) => {
            const p1 = seg[0];
            const p2 = seg[1];
            if (!p1 || !p2) return;
            ctx.beginPath();
            ctx.moveTo(cx + p1[0] * skyScale, cy + p1[1] * skyScale);
            ctx.lineTo(cx + p2[0] * skyScale, cy + p2[1] * skyScale);
            ctx.stroke();
          });
          ctx.restore();
          (liveSky.visible_stars || []).forEach((st: any) => {
            if (!st.is_visible) return;
            const sx = cx + st.x * skyScale;
            const sy = cy + st.y * skyScale;
            const rad = st.magnitude < 1.5 ? 2.6 : 1.5;
            ctx.fillStyle = st.color || '#f8fafc';
            ctx.beginPath();
            ctx.arc(sx, sy, rad, 0, Math.PI * 2);
            ctx.fill();
            if (st.magnitude < 1.2) {
              ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
              ctx.lineWidth = 0.7;
              ctx.beginPath();
              ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
              ctx.stroke();
            }
          });
          ctx.font = '500 8.5px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
          (liveSky.constellation_labels || []).forEach((lbl: any) => {
            if (!lbl.is_visible) return;
            ctx.fillText(lbl.name, cx + lbl.x * skyScale + 4, cy + lbl.y * skyScale);
          });
        }

        visibleConstellations.forEach((c) => {
          const isPotent = c.id === focusId;
          const pts = c.stars.map((st) => ({
            x: cx + Math.cos(st.a + 0.25) * (st.r * maxR),
            y: cy + Math.sin(st.a + 0.25) * (st.r * maxR),
            star: st
          }));
          coordsMap[c.id] = pts;

          ctx.save();
          ctx.strokeStyle = c.color;
          ctx.globalAlpha = isPotent ? 0.95 : 0.28;
          ctx.lineWidth = isPotent ? 2.2 : 1.0;
          if (isPotent) {
            ctx.shadowColor = c.color;
            ctx.shadowBlur = 10;
          }
          c.lines.forEach(([i1, i2]) => {
            ctx.beginPath();
            ctx.moveTo(pts[i1].x, pts[i1].y);
            ctx.lineTo(pts[i2].x, pts[i2].y);
            ctx.stroke();
          });
          ctx.restore();

          pts.forEach((p) => {
            ctx.globalAlpha = isPotent ? 1.0 : 0.5;
            ctx.fillStyle = isPotent ? '#ffffff' : c.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.star.primary ? (isPotent ? 3.8 : 2.4) : 1.8, 0, Math.PI * 2);
            ctx.fill();

            if (isPotent && p.star.primary) {
              ctx.font = '500 10px "JetBrains Mono", monospace';
              ctx.fillStyle = '#cbd5e1';
              ctx.fillText(p.star.label, p.x + 7, p.y + 3);
            }
          });

          const avgX = pts.reduce((acc, p) => acc + p.x, 0) / pts.length;
          const avgY = pts.reduce((acc, p) => acc + p.y, 0) / pts.length;
          if (isPotent) {
            ctx.font = '700 11px "Inter", sans-serif';
            ctx.fillStyle = c.color;
            ctx.fillText(c.name.toUpperCase(), avgX + 10, avgY - 10);
          }

          hitRef.current.push({ type: 'const', id: c.id, x: avgX, y: avgY, r: 36 });
        });

        const focusedConst = visibleConstellations.find((c) => c.id === focusId);
        if (focusedConst?.pointerTo && coordsMap[focusedConst.id] && coordsMap[focusedConst.pointerTo.targetConstellation]) {
          const from = coordsMap[focusedConst.id][focusedConst.pointerTo.fromStarIdx];
          const to = coordsMap[focusedConst.pointerTo.targetConstellation][focusedConst.pointerTo.targetStarIdx];
          if (from && to) {
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(from.x, from.y);
            ctx.lineTo(to.x, to.y);
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.globalAlpha = 1;
      }

      if (view === 'systems') {
        const links: [string, string, string][] = [
          ['aethon', 'sol', '14.2 LY'],
          ['sol', 'khione', '48.6 LY'],
          ['sol', 'zharkov', '29.4 LY'],
          ['drake', 'sol', '36.1 LY']
        ];
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        links.forEach(([aId, bId, distTxt]) => {
          const a = STAR_SYSTEMS.find((s) => s.id === aId)!;
          const b = STAR_SYSTEMS.find((s) => s.id === bId)!;
          const ax = a.x * w;
          const ay = a.y * h;
          const bx = b.x * w;
          const by = b.y * h;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
          ctx.font = '400 9px "JetBrains Mono", monospace';
          ctx.fillStyle = '#7c7099';
          ctx.fillText(distTxt, (ax + bx) * 0.5 + 4, (ay + by) * 0.5 - 4);
        });

        STAR_SYSTEMS.forEach((sys) => {
          const sx = sys.x * w;
          const sy = sys.y * h;
          const isPotent = sys.id === (hoveredSysId || selectedSysId);
          const glowR = isPotent ? 74 : 52;

          const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, glowR);
          grad.addColorStop(0, sys.starColor);
          grad.addColorStop(0.35, sys.glowColor);
          grad.addColorStop(1, 'rgba(5, 3, 9, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, glowR, 0, Math.PI * 2);
          ctx.fill();

          // Cross-flare stellar diffraction spikes
          ctx.strokeStyle = sys.starColor;
          ctx.globalAlpha = isPotent ? 0.8 : 0.35;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(sx - glowR * 0.85, sy);
          ctx.lineTo(sx + glowR * 0.85, sy);
          ctx.moveTo(sx, sy - glowR * 0.55);
          ctx.lineTo(sx, sy + glowR * 0.55);
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Concentric planetary orbits + live mini-planets
          sys.bodies.slice(0, 4).forEach((b, idx) => {
            const orbitR = 20 + idx * 10;
            ctx.strokeStyle = isPotent ? 'rgba(250, 204, 21, 0.32)' : 'rgba(148, 163, 184, 0.16)';
            ctx.beginPath();
            ctx.arc(sx, sy, orbitR, 0, Math.PI * 2);
            ctx.stroke();

            const ang = b.angle + phaseRef.current * (1.2 - idx * 0.2);
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.arc(sx + Math.cos(ang) * orbitR, sy + Math.sin(ang) * orbitR, 2.5, 0, Math.PI * 2);
            ctx.fill();
          });

          if (isPotent) {
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(sx, sy, 62, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillStyle = isPotent ? '#facc15' : '#cbd5e1';
          ctx.textAlign = 'center';
          ctx.fillText(sys.name, sx, sy + 68);
          ctx.textAlign = 'left';

          hitRef.current.push({ type: 'sys', id: sys.id, x: sx, y: sy, r: 58 });
        });
      }

      if (view === 'orbital') {
        const sys = STAR_SYSTEMS.find((s) => s.id === selectedSysId) || STAR_SYSTEMS[0];
        const cx = w * 0.46;
        const cy = h * 0.50;
        const tilt = 0.45;
        const scale = (Math.min(w, h) / 680) * 1.05;

        const starGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 78 * scale);
        starGlow.addColorStop(0, '#ffffff');
        starGlow.addColorStop(0.28, sys.starColor);
        starGlow.addColorStop(0.68, sys.glowColor);
        starGlow.addColorStop(1, 'rgba(5, 3, 9, 0)');
        ctx.fillStyle = starGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, 78 * scale, 0, Math.PI * 2);
        ctx.fill();

        sys.bodies.forEach((b) => {
          const rx = b.orbitR * scale;
          const ry = b.orbitR * scale * tilt;
          const isPotent = b.id === (hoveredBodyId || selectedBodyId);

          ctx.strokeStyle = isPotent ? 'rgba(250, 204, 21, 0.7)' : 'rgba(148, 163, 184, 0.16)';
          ctx.lineWidth = isPotent ? 1.5 : 0.9;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          const ang = b.angle + phaseRef.current * b.speed * 18;
          const px = cx + Math.cos(ang) * rx;
          const py = cy + Math.sin(ang) * ry;
          const pr = b.size * Math.max(0.85, scale);

          if (b.hasRings) {
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(px, py, pr * 2.1, pr * 0.72, -0.25, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();

          if (isPotent) {
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(px, py, pr + 6, 0, Math.PI * 2);
            ctx.stroke();

            ctx.font = '700 10px "JetBrains Mono", monospace';
            ctx.fillStyle = '#facc15';
            ctx.fillText(`${b.name.toUpperCase()} · ${b.au}`, px + pr + 10, py + 3);
          }

          hitRef.current.push({ type: 'body', id: b.id, x: px, y: py, r: Math.max(18, pr + 10) });
        });
      }

      if (view === 'planet') {
        const sys = STAR_SYSTEMS.find((s) => s.id === selectedSysId) || STAR_SYSTEMS[0];
        const body = sys.bodies.find((b) => b.id === selectedBodyId) || sys.bodies[0];
        const cx = w * 0.50;
        const cy = h * 0.50;
        const pr = Math.min(w, h) * 0.24;
        const tiltRad = body.id === 'uranus' ? 1.15 : -0.24;
        const spin = phaseRef.current * 0.35;

        // Soft outer atmospheric scattering halo
        const atmo = ctx.createRadialGradient(cx - pr * 0.15, cy - pr * 0.15, pr * 0.86, cx, cy, pr * 1.34);
        atmo.addColorStop(0, body.color);
        atmo.addColorStop(0.45, body.id === 'earth' ? 'rgba(56, 189, 248, 0.24)' : 'rgba(250, 204, 21, 0.14)');
        atmo.addColorStop(1, 'rgba(5, 3, 9, 0)');
        ctx.fillStyle = atmo;
        ctx.beginPath();
        ctx.arc(cx, cy, pr * 1.34, 0, Math.PI * 2);
        ctx.fill();

        const drawRingArc = (frontHalf: boolean) => {
          const startA = frontHalf ? 0 : Math.PI;
          const endA = frontHalf ? Math.PI : Math.PI * 2;
          const bands = body.id === 'uranus'
            ? [
                { r: 1.48, w: 3, col: 'rgba(103, 232, 249, 0.35)' },
                { r: 1.68, w: 2, col: 'rgba(165, 243, 252, 0.25)' }
              ]
            : [
                { r: 1.32, w: pr * 0.12, col: 'rgba(203, 182, 138, 0.22)' }, // C-ring (crepe)
                { r: 1.56, w: pr * 0.26, col: 'rgba(246, 224, 158, 0.62)' }, // B-ring (dense bright)
                { r: 1.75, w: pr * 0.055, col: 'rgba(6, 4, 12, 0.88)' },     // Cassini Division gap
                { r: 1.94, w: pr * 0.20, col: 'rgba(226, 204, 150, 0.46)' }, // A-ring
                { r: 2.08, w: pr * 0.025, col: 'rgba(254, 240, 138, 0.35)' } // F-ring outer edge
              ];
          ctx.save();
          bands.forEach((b) => {
            ctx.strokeStyle = b.col;
            ctx.lineWidth = b.w;
            ctx.beginPath();
            ctx.ellipse(cx, cy, pr * b.r, pr * b.r * 0.29, tiltRad, startA, endA);
            ctx.stroke();
          });
          // Planet shadow cast across the rear rings
          if (!frontHalf) {
            ctx.fillStyle = 'rgba(4, 2, 10, 0.72)';
            ctx.beginPath();
            ctx.moveTo(cx + pr * 0.15, cy - pr * 0.2);
            ctx.lineTo(cx + pr * 2.25, cy - pr * 0.78);
            ctx.lineTo(cx + pr * 2.15, cy + pr * 0.12);
            ctx.lineTo(cx + pr * 0.25, cy + pr * 0.18);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // Orbiting backlit ice & stone ring particles
          ringStones.forEach((st) => {
            const a = st.ang + phaseRef.current * st.speed * 14;
            const isFront = Math.sin(a) >= 0;
            if (isFront !== frontHalf) return;
            const rx = Math.cos(a) * pr * (1.28 + (st.band - 1.2) * 1.15);
            const ry = Math.sin(a) * pr * (1.28 + (st.band - 1.2) * 1.15) * 0.29;
            const sx = cx + rx * Math.cos(tiltRad) - ry * Math.sin(tiltRad);
            const sy = cy + rx * Math.sin(tiltRad) + ry * Math.cos(tiltRad);
            ctx.fillStyle = frontHalf ? 'rgba(254, 249, 195, 0.85)' : 'rgba(226, 204, 150, 0.48)';
            ctx.beginPath();
            ctx.arc(sx, sy, st.size * 0.9, 0, Math.PI * 2);
            ctx.fill();
          });
        };

        if (body.hasRings) drawRingArc(false);

        // Detailed Procedural 3D Planet Sphere
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, pr, 0, Math.PI * 2);
        ctx.clip();

        // Base sunlit sphere gradient
        const baseGrad = ctx.createRadialGradient(
          cx - pr * 0.42, cy - pr * 0.36, pr * 0.06,
          cx + pr * 0.12, cy + pr * 0.14, pr * 1.28
        );
        if (body.id === 'saturn') {
          baseGrad.addColorStop(0, '#fef3c7');
          baseGrad.addColorStop(0.28, '#e7c67c');
          baseGrad.addColorStop(0.65, '#9f7a3d');
          baseGrad.addColorStop(1, '#1c1308');
        } else if (body.id === 'jupiter') {
          baseGrad.addColorStop(0, '#ffedd5');
          baseGrad.addColorStop(0.3, '#d99b66');
          baseGrad.addColorStop(0.68, '#7c3f23');
          baseGrad.addColorStop(1, '#1a0c08');
        } else if (body.id === 'earth') {
          baseGrad.addColorStop(0, '#7dd3fc');
          baseGrad.addColorStop(0.32, '#1d4ed8');
          baseGrad.addColorStop(0.7, '#0f2557');
          baseGrad.addColorStop(1, '#040814');
        } else if (body.id === 'mars') {
          baseGrad.addColorStop(0, '#fdba74');
          baseGrad.addColorStop(0.32, '#c2410c');
          baseGrad.addColorStop(0.7, '#5c1d0c');
          baseGrad.addColorStop(1, '#140604');
        } else {
          baseGrad.addColorStop(0, '#ffffff');
          baseGrad.addColorStop(0.28, body.color);
          baseGrad.addColorStop(0.7, '#1e1633');
          baseGrad.addColorStop(1, '#040208');
        }
        ctx.fillStyle = baseGrad;
        ctx.fillRect(cx - pr, cy - pr, pr * 2, pr * 2);

        // Curved spherical atmospheric belts & surface features
        if (body.id === 'saturn' || body.id === 'jupiter' || body.id === 'uranus' || body.id === 'neptune') {
          const bandColors = body.id === 'saturn'
            ? ['rgba(254,243,199,0.34)', 'rgba(180,132,68,0.32)', 'rgba(234,199,130,0.28)', 'rgba(120,86,40,0.30)', 'rgba(217,178,108,0.25)']
            : body.id === 'jupiter'
            ? ['rgba(255,247,237,0.38)', 'rgba(154,52,18,0.42)', 'rgba(251,191,136,0.32)', 'rgba(124,45,18,0.38)', 'rgba(254,215,170,0.30)']
            : ['rgba(165,243,252,0.26)', 'rgba(14,116,144,0.28)', 'rgba(224,242,254,0.22)'];
          for (let b = -6; b <= 6; b++) {
            const by = cy + b * (pr * 0.145);
            const wave = Math.sin(spin + b * 0.9) * pr * 0.03;
            ctx.strokeStyle = bandColors[Math.abs(b) % bandColors.length];
            ctx.lineWidth = pr * (0.075 + (Math.abs(b) % 3) * 0.025);
            ctx.beginPath();
            ctx.moveTo(cx - pr * 1.1, by + wave);
            ctx.quadraticCurveTo(cx, by - pr * 0.09 - wave, cx + pr * 1.1, by + wave);
            ctx.stroke();
          }
          // Jupiter Great Red Spot
          if (body.id === 'jupiter') {
            const spotX = cx + Math.sin(spin * 0.7) * pr * 0.48;
            const spotY = cy + pr * 0.28;
            ctx.fillStyle = 'rgba(185, 58, 28, 0.72)';
            ctx.beginPath();
            ctx.ellipse(spotX, spotY, pr * 0.19, pr * 0.11, -0.08, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(254, 215, 170, 0.55)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          // Saturn subtle polar hexagon tint
          if (body.id === 'saturn') {
            ctx.fillStyle = 'rgba(96, 125, 139, 0.28)';
            ctx.beginPath();
            ctx.ellipse(cx, cy - pr * 0.84, pr * 0.36, pr * 0.12, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (body.id === 'earth') {
          // Drifting continents & clouds
          ctx.fillStyle = 'rgba(34, 197, 94, 0.52)';
          const drift = ((spin * 32) % (pr * 2)) - pr;
          ctx.beginPath();
          ctx.ellipse(cx - pr * 0.25 + drift * 0.35, cy - pr * 0.18, pr * 0.34, pr * 0.22, 0.3, 0, Math.PI * 2);
          ctx.ellipse(cx + pr * 0.32 + drift * 0.35, cy + pr * 0.15, pr * 0.26, pr * 0.32, -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
          ctx.beginPath();
          ctx.ellipse(cx + drift * 0.5, cy - pr * 0.35, pr * 0.52, pr * 0.08, 0.1, 0, Math.PI * 2);
          ctx.ellipse(cx - drift * 0.4, cy + pr * 0.38, pr * 0.44, pr * 0.07, -0.1, 0, Math.PI * 2);
          ctx.ellipse(cx, cy - pr * 0.92, pr * 0.45, pr * 0.12, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (body.id === 'mars' || body.id === 'mercury') {
          // Surface craters & polar cap
          ctx.fillStyle = 'rgba(24, 12, 8, 0.28)';
          [[-0.3, -0.1, 0.14], [0.22, 0.24, 0.18], [-0.12, 0.42, 0.11], [0.35, -0.28, 0.10]].forEach(([ox, oy, rr]) => {
            ctx.beginPath();
            ctx.arc(cx + ox * pr, cy + oy * pr, rr * pr, 0, Math.PI * 2);
            ctx.fill();
          });
          if (body.id === 'mars') {
            ctx.fillStyle = 'rgba(255, 247, 237, 0.65)';
            ctx.beginPath();
            ctx.ellipse(cx, cy - pr * 0.92, pr * 0.32, pr * 0.09, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Crisp terminator night-side shadow & sunlit Fresnel rim
        const shadowGrad = ctx.createRadialGradient(
          cx - pr * 0.38, cy - pr * 0.32, pr * 0.45,
          cx + pr * 0.35, cy + pr * 0.30, pr * 1.15
        );
        shadowGrad.addColorStop(0, 'rgba(0,0,0,0)');
        shadowGrad.addColorStop(0.62, 'rgba(5,3,12,0.18)');
        shadowGrad.addColorStop(1, 'rgba(3,2,8,0.88)');
        ctx.fillStyle = shadowGrad;
        ctx.fillRect(cx - pr, cy - pr, pr * 2, pr * 2);
        ctx.restore();

        if (body.hasRings) drawRingArc(true);

        // Orbiting Named Moons
        const moons = body.moonNames.length ? body.moonNames : ['Survey Probe'];
        moons.forEach((mName, idx) => {
          const mAng = phaseRef.current * 0.45 + idx * ((Math.PI * 2) / moons.length) + 0.5;
          const ex = Math.cos(mAng) * pr * 1.65;
          const ey = Math.sin(mAng) * pr * 0.92;
          const rot = -0.3;
          const mx = cx + ex * Math.cos(rot) - ey * Math.sin(rot);
          const my = cy + ex * Math.sin(rot) + ey * Math.cos(rot);

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(mx, my, 3.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(mx, my, 8, 0, Math.PI * 2);
          ctx.stroke();

          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(mName, mx + 12, my + 3);
        });
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [view, visibleConstellations, hoveredConstId, selectedConstId, hoveredSysId, selectedSysId, hoveredBodyId, selectedBodyId, liveSky]);

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let cHit: string | null = null;
    let sHit: string | null = null;
    let bHit: string | null = null;
    for (const t of hitRef.current) {
      if (Math.hypot(t.x - mx, t.y - my) <= t.r) {
        if (t.type === 'const') cHit = t.id;
        if (t.type === 'sys') sHit = t.id;
        if (t.type === 'body') bHit = t.id;
      }
    }
    setHoveredConstId(cHit);
    setHoveredSysId(sHit);
    setHoveredBodyId(bHit);
  };

  const handleCanvasClick = () => {
    if (view === 'dome' && hoveredConstId) setSelectedConstId(hoveredConstId);
    if (view === 'systems' && hoveredSysId) {
      if (selectedSysId === hoveredSysId) setView('orbital');
      else setSelectedSysId(hoveredSysId);
    }
    if (view === 'orbital' && hoveredBodyId) {
      if (selectedBodyId === hoveredBodyId) setView('planet');
      else setSelectedBodyId(hoveredBodyId);
    }
  };

  const sysForPlanet = STAR_SYSTEMS.find((s) => s.id === selectedSysId) || STAR_SYSTEMS[0];
  const pIdx = Math.max(0, sysForPlanet.bodies.findIndex((b) => b.id === selectedBodyId));
  const focusBody = sysForPlanet.bodies[pIdx];
  const prevBody = sysForPlanet.bodies[(pIdx - 1 + sysForPlanet.bodies.length) % sysForPlanet.bodies.length];
  const nextBody = sysForPlanet.bodies[(pIdx + 1) % sysForPlanet.bodies.length];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#050309] text-[#f6f3ff]">
      <div className="px-4 py-2 border-b border-[#241b38] bg-[#0b0812] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="inline-flex border border-[#2c2244] bg-[#110d1b]">
          {(
            [
              ['dome', '01 · CELESTIAL DOME'],
              ['systems', '02 · STAR SYSTEMS'],
              ['orbital', '03 · PLANETARY ORBIT'],
              ['planet', '04 · PLANET FOCUS']
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1 font-mono text-[0.62rem] font-bold uppercase transition-colors ${
                view === v ? 'bg-[#facc15] text-[#0b0812]' : 'text-[#988eb0] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {view === 'dome' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex border border-[#2c2244] bg-[#110d1b]">
              <button
                onClick={() => setHemisphere('north')}
                className={`px-2.5 py-1 font-mono text-[0.6rem] uppercase ${
                  hemisphere === 'north' ? 'bg-[#38bdf8] text-[#0b0812] font-bold' : 'text-[#988eb0]'
                }`}
              >
                NORTH
              </button>
              <button
                onClick={() => setHemisphere('south')}
                className={`px-2.5 py-1 font-mono text-[0.6rem] uppercase ${
                  hemisphere === 'south' ? 'bg-[#38bdf8] text-[#0b0812] font-bold' : 'text-[#988eb0]'
                }`}
              >
                SOUTH
              </button>
            </div>
            <div className="flex items-center gap-2 px-2.5 py-1 border border-[#2c2244] bg-[#110d1b] font-mono text-[0.58rem] text-[#c4b8e0]">
              <span className="text-[#facc15]">MONTH {['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][skyMonth - 1]}</span>
              <input
                type="range"
                min={1}
                max={12}
                value={skyMonth}
                onChange={(e) => setSkyMonth(Number(e.target.value))}
                className="w-16 accent-[#facc15]"
              />
              <span className="text-[#38bdf8]">{skyHourOffset >= 0 ? `+${skyHourOffset}h` : `${skyHourOffset}h`}</span>
              <input
                type="range"
                min={-12}
                max={12}
                value={skyHourOffset}
                onChange={(e) => setSkyHourOffset(Number(e.target.value))}
                className="w-16 accent-[#38bdf8]"
              />
            </div>
            <button
              onClick={() => setNightVision((v) => !v)}
              className={`px-2.5 py-1 border font-mono text-[0.6rem] uppercase transition-colors ${
                nightVision
                  ? 'border-[#ef4444] bg-[#ef4444] text-[#0b0812] font-bold'
                  : 'border-[#2c2244] bg-[#110d1b] text-[#f87171] hover:border-[#ef4444]'
              }`}
            >
              RED NIGHT
            </button>
            <ThemedSelect
              value={season}
              onChange={(v) => setSeason(v as typeof season)}
              options={[
                { value: 'all', label: 'ALL SEASONS' },
                { value: 'spring', label: 'SPRING' },
                { value: 'summer', label: 'SUMMER' },
                { value: 'autumn', label: 'AUTUMN' },
                { value: 'winter', label: 'WINTER' },
              ]}
              btnClass="h-7 px-2.5 bg-[#110d1b] border border-[#2c2244] font-mono text-[0.6rem] text-white uppercase rounded"
              menuClass="bg-[#110d1b] border border-[#34284f] text-white font-mono text-[0.65rem] rounded-lg"
              align="right"
            />
          </div>
        )}
      </div>

      <div
        className="flex-1 relative min-h-0 overflow-hidden transition-all duration-300"
        style={nightVision ? { filter: 'sepia(1) hue-rotate(-52deg) saturate(3.2) brightness(0.72)' } : undefined}
      >
        <canvas
          ref={canvasRef}
          onMouseMove={handleCanvasMove}
          onClick={handleCanvasClick}
          className={`w-full h-full block ${
            hoveredConstId || hoveredSysId || hoveredBodyId ? 'cursor-pointer' : 'cursor-crosshair'
          }`}
        />

        {view === 'dome' && (
          <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between">
            <div className="flex justify-end">
              <div className="pointer-events-auto w-64 bg-[#0b0812]/90 border border-[#3a2d57] p-3 backdrop-blur-sm space-y-1">
                <div className="flex items-center justify-between font-mono text-[0.58rem] text-[#facc15]">
                  <span>{activeConst.seasonLabel}</span>
                  <span className="text-[#8f84ab]">RA {activeConst.ra}</span>
                </div>
                <div className="text-xs font-bold text-white">{activeConst.name}</div>
                <p className="text-[0.65rem] text-[#c4b8e0] leading-relaxed">{activeConst.guideRole}</p>
              </div>
            </div>
            <div className="pointer-events-auto self-start flex flex-wrap gap-1 bg-[#0b0812]/85 border border-[#241b38] p-2">
              {visibleConstellations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedConstId(c.id)}
                  onMouseEnter={() => setHoveredConstId(c.id)}
                  onMouseLeave={() => setHoveredConstId(null)}
                  className={`px-2 py-0.5 font-mono text-[0.6rem] uppercase border transition-colors ${
                    c.id === activeConst.id
                      ? 'border-[#facc15] bg-[#facc15] text-[#0b0812] font-bold'
                      : 'border-[#2c2244] text-[#c4b8e0] hover:border-[#facc15]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {view === 'systems' && (
          <div className="pointer-events-none absolute top-4 right-4 w-64 bg-[#0b0812]/90 border border-[#facc15]/70 p-3.5 backdrop-blur-sm space-y-2">
            <div className="font-mono text-[0.6rem] text-[#facc15]">{activeSystem.spectral}</div>
            <div className="text-sm font-bold text-white">{activeSystem.name}</div>
            <p className="text-[0.65rem] text-[#b8add1]">{activeSystem.subtitle}</p>
            <button
              onClick={() => setView('orbital')}
              className="pointer-events-auto w-full py-1.5 bg-[#facc15] text-[#0b0812] font-mono text-[0.6rem] font-bold uppercase"
            >
              ENTER ORBITAL VIEW ↗
            </button>
          </div>
        )}

        {view === 'orbital' && (
          <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between">
            <div className="flex justify-end">
              <div className="pointer-events-auto w-64 bg-[#0b0812]/90 border border-[#facc15]/70 p-3 backdrop-blur-sm space-y-1.5">
                <div className="font-mono text-[0.58rem] text-[#facc15]">
                  {activeBody.code} · {activeBody.au}
                </div>
                <div className="text-xs font-bold text-white">{activeBody.name}</div>
                <p className="text-[0.65rem] text-[#c4b8e0]">{activeBody.desc}</p>
                <button
                  onClick={() => setView('planet')}
                  className="w-full py-1.5 bg-[#facc15] text-[#0b0812] font-mono text-[0.6rem] font-bold uppercase"
                >
                  PLANET CLOSE-UP ↗
                </button>
              </div>
            </div>
            <div className="pointer-events-auto self-start flex flex-wrap gap-1 bg-[#0b0812]/85 border border-[#241b38] p-2">
              {sysForPlanet.bodies.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setSelectedBodyId(b.id)}
                  className={`px-2 py-0.5 font-mono text-[0.6rem] uppercase border ${
                    b.id === focusBody.id
                      ? 'border-[#facc15] bg-[#facc15] text-[#0b0812] font-bold'
                      : 'border-[#2c2244] text-[#c4b8e0]'
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {view === 'planet' && (
          <div className="pointer-events-none absolute inset-0 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setView('orbital')}
                className="pointer-events-auto px-3 py-1.5 border border-[#34284f] bg-[#0b0812]/90 font-mono text-[0.6rem] text-white hover:border-[#facc15]"
              >
                ← ORBITAL SYSTEM
              </button>
              <span className="font-mono text-[0.6rem] text-[#988eb0]">{sysForPlanet.name}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 items-center my-auto gap-4">
              <div className="hidden md:block md:col-span-3 space-y-1">
                <div className="font-mono text-[0.58rem] text-[#8f84ab]">NEARBY BODY</div>
                <div className="font-mono text-xs font-bold text-white">3201 JUNG · TROJAN</div>
                <div className="text-[0.65rem] text-[#988eb0]">Silicate-iron chondrite · 14.2 km</div>
              </div>

              <div className="md:col-span-6 text-center">
                <h2 className="text-4xl sm:text-5xl font-extrabold tracking-widest text-white uppercase drop-shadow">
                  {focusBody.name}
                </h2>
                <div className="font-mono text-[0.65rem] tracking-[0.22em] text-[#facc15] uppercase mt-1">
                  {focusBody.hasRings ? 'RINGED GIANT' : focusBody.au}
                </div>
                <button
                  onClick={() => setView('orbital')}
                  className="pointer-events-auto mt-5 px-5 py-1.5 rounded-full bg-[#facc15] text-[#0b0812] font-mono text-[0.62rem] font-bold uppercase"
                >
                  VIEW IN ORBIT
                </button>
              </div>

              <div className="md:col-span-3 text-right space-y-2.5">
                <div>
                  <div className="font-mono text-[0.55rem] text-[#8f84ab]">MOONS ({focusBody.moons})</div>
                  <div className="text-xs font-semibold text-white">
                    {focusBody.moonNames.length ? focusBody.moonNames.join(', ') : 'None'}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[0.55rem] text-[#8f84ab]">DISTANCE · TEMP</div>
                  <div className="font-mono text-xs text-white">
                    {focusBody.au} · {focusBody.temp}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-[0.55rem] text-[#8f84ab]">ORBITAL PERIOD</div>
                  <div className="font-mono text-xs text-white">{focusBody.period}</div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={() => cycleFocusPlanet(-1)}
                className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 border border-[#281f3d] bg-[#0b0812]/90 hover:border-[#facc15] font-mono text-[0.62rem] text-white"
              >
                <span className="text-[#facc15]">‹</span>
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: prevBody.color }} />
                <span>{prevBody.name.toUpperCase()}</span>
              </button>
              <button
                onClick={() => cycleFocusPlanet(1)}
                className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 border border-[#281f3d] bg-[#0b0812]/90 hover:border-[#facc15] font-mono text-[0.62rem] text-white"
              >
                <span>{nextBody.name.toUpperCase()}</span>
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: nextBody.color }} />
                <span className="text-[#facc15]">›</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 6. MODULE 3: LIBRARIAN WORKSPACE (MindCorpus 3-Pane + Claude-Office Tiny Agents)
// ============================================================================


export default ConstellationsWorkspace;
