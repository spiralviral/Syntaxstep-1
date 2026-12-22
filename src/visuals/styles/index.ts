import { VisualMode } from '../../types';
import * as f1 from './fieldFlow';
import * as f2 from './fieldFlow2';
import * as f3 from './fieldFlow3';
import * as g1 from './geometric';
import * as g2 from './geometric2';
import * as g3 from './geometric3';
import * as d1 from './glitchData';
import * as d2 from './glitchData2';
import * as d3 from './glitchData3';
import * as dt from './ditherOptics';
import * as en from './entheoVisionary';
import * as kn1 from './keneTribal1';
import * as kn2 from './keneTribal2';
import * as km from './kineticMechanics';
import * as l1 from './lattice';
import * as l2 from './lattice2';
import * as l3 from './lattice3';
import * as o1 from './oscilloscope';
import * as o2 from './oscilloscope2';
import * as o3 from './oscilloscope3';
import * as s1 from './scanCode';
import * as s2 from './scanCode2';
import * as s3 from './scanCode3';
import * as sc1 from './sculptural1';
import * as sc2 from './sculptural2';
import * as p1 from './spectral';
import * as p2 from './spectral2';
import * as p3 from './spectral3';
import * as sy1 from './symbolic1';
import * as sy2 from './symbolic2';
import * as sx from './syntaxAutomata';
import * as mt from './material';
import * as mt2 from './material2';
import * as mt3 from './material3';
import { ARCS } from './arcs';
import { MORE } from './material4';
import { drawForFormat } from './portrait';
import { PINS } from './pins';
import { MOIRE } from './moire';
import { TEXTURE } from './texture';
import { drawPinExodus, drawPinCast } from './pins2';
import { setLayerScale } from './material2';
import { StyleRenderCtx } from './types';

type StyleRenderer = (rc: StyleRenderCtx) => void;

const STYLE_RENDERERS: Partial<Record<VisualMode, StyleRenderer>> = {
  // Material
  marbled_ink: mt.drawMarbledInk,
  pinscreen: mt.drawPinscreen,
  hinged_sheet: mt.drawHingedSheet,
  painted_bar: mt2.drawPaintedBar,
  torn_collage: mt3.drawTornCollage,
  ...(Object.fromEntries(MORE.map(([id, , , draw]) => [id, draw])) as Record<'drip_wall' | 'crackle_glaze' | 'plumage' | 'shibori' | 'domino_run' | 'louvre_wall' | 'scratchboard' | 'cross_stitch' | 'growth_rings' | 'tall_grass' | 'cut_grid' | 'scrawl' | 'string_loom' | 'quarry' | 'velvet_curtain', (rc: StyleRenderCtx) => void>),
  ...(Object.fromEntries(PINS.map(([id, , , draw]) => [id, draw])) as Record<'pin_vortex' | 'pin_tide' | 'pin_studs' | 'pin_fur' | 'pin_craters' | 'pin_mandala' | 'pin_eye' | 'pin_hatch' | 'pin_cross' | 'pin_tower', (rc: StyleRenderCtx) => void>),
  ...(Object.fromEntries(MOIRE.map(([id, , , draw]) => [id, draw])) as Record<'mo_twin_rings' | 'mo_cross_grid' | 'mo_fans' | 'mo_vortex' | 'mo_halftone' | 'mo_liquid' | 'mo_box_orbit' | 'mo_zone_plate' | 'mo_red_tide' | 'mo_iris', (rc: StyleRenderCtx) => void>),
  ...(Object.fromEntries(TEXTURE.map(([id, , , draw]) => [id, draw])) as Record<'tx_facets' | 'tx_spheres' | 'tx_dial' | 'tx_pursuit' | 'tx_ledger' | 'tx_scales' | 'tx_quilt' | 'tx_spiral' | 'tx_monolith' | 'tx_plates', (rc: StyleRenderCtx) => void>),
  pin_fur: drawPinExodus,
  pin_hatch: drawPinCast,
  ...(Object.fromEntries(ARCS.map(([id, , , draw]) => [id, draw])) as Record<'differential_growth' | 'leaf_venation' | 'frost_bloom' | 'maze_carver' | 'circuit_collapse' | 'turing_skin' | 'strange_attractor' | 'crystal_city' | 'ring_packing' | 'flow_ribbons', (rc: StyleRenderCtx) => void>),
  one_beat_alignment: mt3.drawAlignment,
  sandpile: mt3.drawSandpile,
  living_network: mt3.drawLivingNetwork,
  wind_silk: mt2.drawWindSilk,

  // Scan & Code (28)
  qr_telemetry: s1.drawQrTelemetry,
  radar_scanline: s1.drawRadarScanline,
  slit_scan: s1.drawSlitScan,
  piano_roll_bars: s1.drawPianoRollBars,
  telegraph_tape: s1.drawTelegraphTape,
  vernier_gauge: s1.drawVernierGauge,
  morse_cascade: s1.drawMorseCascade,
  laser_curtain: s1.drawLaserCurtain,
  aztec_bullseye: s2.drawAztecBullseye,
  pdf417_stack: s2.drawPdf417Stack,
  data_matrix_grid: s2.drawDataMatrixGrid,
  radial_barcode: s2.drawRadialBarcode,
  dna_gel_lanes: s2.drawDnaGelLanes,
  lidar_slice: s2.drawLidarSlice,
  seismo_drum: s2.drawSeismoDrum,
  film_sprocket_gate: s2.drawFilmSprocketGate,
  reticle_sight: s2.drawReticleSight,
  biochip_array: s2.drawBiochipArray,
  atc_sector_radar: s3.drawAtcSectorRadar,
  satellite_track: s3.drawSatelliteTrack,
  semaphore_grid: s3.drawSemaphoreGrid,
  magstripe_flux: s3.drawMagstripeFlux,
  sonar_ping_arc: s3.drawSonarPingArc,
  split_flap_board: s3.drawSplitFlapBoard,
  registration_sheet: s3.drawRegistrationSheet,
  braille_matrix: s3.drawBrailleMatrix,
  microfilm_grid: s3.drawMicrofilmGrid,
  strobe_wheel: s3.drawStrobeWheel,

  // Oscilloscope & Phase (27)
  lissajous_knot: o1.drawLissajousKnot,
  phase_goniometer: o1.drawPhaseGoniometer,
  polar_oscilloscope: o1.drawPolarOscilloscope,
  joy_division: o1.drawJoyDivision,
  mirror_ribbons: o1.drawMirrorRibbons,
  harmonic_pendulum: o1.drawHarmonicPendulum,
  phase_portrait: o1.drawPhasePortrait,
  maurer_rose: o2.drawMaurerRose,
  lorenz_orbit: o2.drawLorenzOrbit,
  fourier_epicycles: o2.drawFourierEpicycles,
  dual_trace_scope: o2.drawDualTraceScope,
  z_mod_ring: o2.drawZModRing,
  ecg_telemetry: o2.drawEcgTelemetry,
  rossler_ribbon: o2.drawRosslerRibbon,
  butterfly_curve: o2.drawButterflyCurve,
  correlation_arc: o2.drawCorrelationArc,
  torus_knot_scope: o2.drawTorusKnotScope,
  spirograph_gear: o3.drawSpirographGear,
  aizawa_orbit: o3.drawAizawaOrbit,
  eeg_bands: o3.drawEegBands,
  superformula: o3.drawSuperformula,
  waveform_ribbons: o3.drawWaveformRibbons,
  velocity_loop: o3.drawVelocityLoop,
  polar_flower: o3.drawPolarFlower,
  stereo_compass: o3.drawStereoCompass,
  envelope_scope: o3.drawEnvelopeScope,
  helix_tube_scope: o3.drawHelixTubeScope,

  // Geometric & Architectural (28)
  isometric_monolith: g1.drawIsometricMonolith,
  geodesic_icosa: g1.drawGeodesicIcosa,
  recursive_quadtree: g1.drawRecursiveQuadtree,
  penrose_sunburst: g1.drawPenroseSunburst,
  perspective_tunnel: g1.drawPerspectiveTunnel,
  blueprint_cad: g1.drawBlueprintCad,
  chevron_corridor: g1.drawChevronCorridor,
  sacred_polygons: g1.drawSacredPolygons,
  tesseract_4d: g2.drawTesseract4d,
  mobius_strip: g2.drawMobiusStrip,
  sierpinski_tri: g2.drawSierpinskiTri,
  hyperbolic_poincare: g2.drawHyperbolicPoincare,
  origami_tessellation: g2.drawOrigamiTessellation,
  brutalist_monoliths: g2.drawBrutalistMonoliths,
  spiral_staircase: g2.drawSpiralStaircase,
  golden_phyllotaxis: g2.drawGoldenPhyllotaxis,
  voronoi_stained: g2.drawVoronoiStained,
  prism_refraction: g2.drawPrismRefraction,
  octahedron_cage: g3.drawOctahedronCage,
  kinetic_shutter_grid: g3.drawKineticShutterGrid,
  diamond_tunnel: g3.drawDiamondTunnel,
  radial_cogs: g3.drawRadialCogs,
  bauhaus_arcs: g3.drawBauhausArcs,
  islamic_star: g3.drawIslamicStar,
  hex_tunnel: g3.drawHexTunnel,
  arch_colonnade: g3.drawArchColonnade,
  wireframe_terrain: g3.drawWireframeTerrain,
  dodeca_star: g3.drawDodecaStar,

  // Lattice & Grid (27)
  voronoi_cells: l1.drawVoronoiCells,
  halftone_dots: l1.drawHalftoneDots,
  hex_honeycomb: l1.drawHexHoneycomb,
  conway_matrix: l1.drawConwayMatrix,
  truchet_tiles: l1.drawTruchetTiles,
  crosshatch_etch: l1.drawCrosshatchEtch,
  isometric_cubes: l1.drawIsometricCubes,
  bayer_dither: l2.drawBayerDither,
  cairo_pentagons: l2.drawCairoPentagons,
  weave_warp_weft: l2.drawWeaveWarpWeft,
  opart_waves: l2.drawOpartWaves,
  vasarely_sphere: l2.drawVasarelySphere,
  brick_masonry: l2.drawBrickMasonry,
  diagonal_stripes: l2.drawDiagonalStripes,
  checker_perspective: l2.drawCheckerPerspective,
  diamond_plate: l2.drawDiamondPlate,
  pixel_maze: l2.drawPixelMaze,
  hilbert_curve: l3.drawHilbertCurve,
  dragon_fractal: l3.drawDragonFractal,
  triangle_mesh: l3.drawTriangleMesh,
  kagome_lattice: l3.drawKagomeLattice,
  moire_grid: l3.drawMoireGrid,
  dot_wave_matrix: l3.drawDotWaveMatrix,
  plus_cross_field: l3.drawPlusCrossField,
  chevron_weave: l3.drawChevronWeave,
  cellular_coral: l3.drawCellularCoral,
  circuit_board: l3.drawCircuitBoard,

  // Field & Flow (27)
  curl_flowfield: f1.drawCurlFlowfield,
  moire_interference: f1.drawMoireInterference,
  magnetic_dipoles: f1.drawMagneticDipoles,
  ripple_tank: f1.drawRippleTank,
  string_harp: f1.drawStringHarp,
  contour_topo: f1.drawContourTopo,
  orbital_orrery: f1.drawOrbitalOrrery,
  chladni_plate: f2.drawChladniPlate,
  gravity_streams: f2.drawGravityStreams,
  solar_corona: f2.drawSolarCorona,
  weather_isobars: f2.drawWeatherIsobars,
  twin_vortex: f2.drawTwinVortex,
  acoustic_wavefront: f2.drawAcousticWavefront,
  wind_tunnel: f2.drawWindTunnel,
  star_stream: f2.drawStarStream,
  double_pendulum: f2.drawDoublePendulum,
  pendulum_wave: f2.drawPendulumWave,
  neural_web: f3.drawNeuralWeb,
  boids_swarm: f3.drawBoidsSwarm,
  lightning_arcs: f3.drawLightningArcs,
  tectonic_strata: f3.drawTectonicStrata,
  sand_dunes: f3.drawSandDunes,
  plasma_filaments: f3.drawPlasmaFilaments,
  pulsar_jets: f3.drawPulsarJets,
  drumhead_grid: f3.drawDrumheadGrid,
  ferrofluid_crown: f3.drawFerrofluidCrown,
  velocity_rain: f3.drawVelocityRain,

  // Spectral & Signal (27)
  spiral_fft: p1.drawSpiralFft,
  led_vu_wall: p1.drawLedVuWall,
  radial_eq_burst: p1.drawRadialEqBurst,
  sonogram_polar: p1.drawSonogramPolar,
  formant_cross: p1.drawFormantCross,
  waterfall_isometric: p1.drawWaterfallIsometric,
  bit_depth_stairs: p1.drawBitDepthStairs,
  chroma_wheel: p2.drawChromaWheel,
  mirror_spectrum: p2.drawMirrorSpectrum,
  eq_horizon: p2.drawEqHorizon,
  octave_towers: p2.drawOctaveTowers,
  centroid_arcs: p2.drawCentroidArcs,
  comb_filter: p2.drawCombFilter,
  wavelet_scalogram: p2.drawWaveletScalogram,
  overtone_bars: p2.drawOvertoneBars,
  analog_vu_pair: p2.drawAnalogVuPair,
  stacked_fft_ribbons: p2.drawStackedFftRibbons,
  concentric_eq_discs: p3.drawConcentricEqDiscs,
  flux_spikes: p3.drawFluxSpikes,
  peak_ladder: p3.drawPeakLadder,
  frequency_fan: p3.drawFrequencyFan,
  cepstrum_bars: p3.drawCepstrumBars,
  phase_vocoder: p3.drawPhaseVocoder,
  band_venn: p3.drawBandVenn,
  db_cross_matrix: p3.drawDbCrossMatrix,
  spec_contours: p3.drawSpecContours,
  spectral_scatter: p3.drawSpectralScatter,

  // Glitch & Data (26)
  hex_dump_wall: d1.drawHexDumpWall,
  crt_raster_sync: d1.drawCrtRasterSync,
  bitstream_lanes: d1.drawBitstreamLanes,
  signal_corrupt: d1.drawSignalCorrupt,
  ticker_matrix: d1.drawTickerMatrix,
  drop_frame_shutter: d1.drawDropFrameShutter,
  pixel_sort_cols: d2.drawPixelSortCols,
  datamosh_blocks: d2.drawDatamoshBlocks,
  static_snow: d2.drawStaticSnow,
  scan_tear_split: d2.drawScanTearSplit,
  block_element_bars: d2.drawBlockElementBars,
  ascii_density: d2.drawAsciiDensity,
  mem_heap_blocks: d2.drawMemHeapBlocks,
  packet_sniffer: d2.drawPacketSniffer,
  chroma_shift_bands: d2.drawChromaShiftBands,
  analog_sync_dropout: d2.drawAnalogSyncDropout,
  slit_mirror_slice: d3.drawSlitMirrorSlice,
  stutter_frame_grid: d3.drawStutterFrameGrid,
  glitch_crossbars: d3.drawGlitchCrossbars,
  serial_terminal: d3.drawSerialTerminal,
  binary_clock_wall: d3.drawBinaryClockWall,
  checksum_matrix: d3.drawChecksumMatrix,
  compression_rle: d3.drawCompressionRle,
  dropout_stripes: d3.drawDropoutStripes,
  noise_aperture: d3.drawNoiseAperture,
  error_code_grid: d3.drawErrorCodeGrid,

  // Sculptural & Optical (20)
  klein_bottle: sc1.drawKleinBottle,
  enneper_surface: sc1.drawEnneperSurface,
  clifford_torus: sc1.drawCliffordTorus,
  boy_surface: sc1.drawBoySurface,
  catenoid_helix: sc1.drawCatenoidHelix,
  calabi_fold: sc1.drawCalabiFold,
  dini_pseudosphere: sc1.drawDiniPseudosphere,
  roman_steiner: sc1.drawRomanSteiner,
  riley_tunnel: sc1.drawRileyTunnel,
  escher_spiral: sc1.drawEscherSpiral,
  kinetic_louvers: sc2.drawKineticLouvers,
  moebius_lattice: sc2.drawMoebiusLattice,
  geodesic_crown: sc2.drawGeodesicCrown,
  anomorphic_grid: sc2.drawAnomorphicGrid,
  slit_diffraction: sc2.drawSlitDiffraction,
  caustic_envelope: sc2.drawCausticEnvelope,
  apollonian_gasket: sc2.drawApollonianGasket,
  trefoil_braid: sc2.drawTrefoilBraid,
  hyperboloid_tower: sc2.drawHyperboloidTower,
  hopf_fibration: sc2.drawHopfFibration,

  // Symbolic & Ritual (20)
  astrolabe_dial: sy1.drawAstrolabeDial,
  armillary_sphere: sy1.drawArmillarySphere,
  tarot_diagram: sy1.drawTarotDiagram,
  runic_glyphs: sy1.drawRunicGlyphs,
  graphic_score: sy1.drawGraphicScore,
  swiss_poster: sy1.drawSwissPoster,
  bauhaus_clock: sy1.drawBauhausClock,
  cyber_mandala: sy1.drawCyberMandala,
  knot_celtic: sy1.drawKnotCeltic,
  alchemical_wheel: sy1.drawAlchemicalWheel,
  isotype_chart: sy2.drawIsotypeChart,
  clockwork_escapement: sy2.drawClockworkEscapement,
  lunar_ephemeris: sy2.drawLunarEphemeris,
  origami_crane_net: sy2.drawOrigamiCraneNet,
  zodiac_orrery: sy2.drawZodiacOrrery,
  tape_loop_spools: sy2.drawTapeLoopSpools,
  punch_jacquard: sy2.drawPunchJacquard,
  metronome_array: sy2.drawMetronomeArray,
  topographic_globe: sy2.drawTopographicGlobe,
  constructivist: sy2.drawConstructivist,

  // Kené & Tribal (10)
  shipibo_kene_maze: kn1.drawShipiboKeneMaze,
  shipibo_anaconda_web: kn1.drawShipiboAnacondaWeb,
  shipibo_radial_cosmos: kn1.drawShipiboRadialCosmos,
  huichol_nierika: kn1.drawHuicholNierika,
  kuba_raffia_weave: kn1.drawKubaRaffiaWeave,
  ndebele_stepped_facade: kn2.drawNdebeleSteppedFacade,
  nazca_geoglyph_loom: kn2.drawNazcaGeoglyphLoom,
  maori_koru_spiral: kn2.drawMaoriKoruSpiral,
  aztec_ollin_syntax: kn2.drawAztecOllinSyntax,
  tapa_barkcloth_grid: kn2.drawTapaBarkclothGrid,

  // Dither & Halftone (10)
  atkinson_wave_field: dt.drawAtkinsonWaveField,
  floyd_steinberg_torus: dt.drawFloydSteinbergTorus,
  bayer_ordered_relief: dt.drawBayerOrderedRelief,
  blue_noise_caustics: dt.drawBlueNoiseCaustics,
  riemersma_hilbert_dither: dt.drawRiemersmaHilbertDither,
  stochastic_fm_vortex: dt.drawStochasticFmVortex,
  clustered_rosette_press: dt.drawClusteredRosettePress,
  woodcut_burin_dither: dt.drawWoodcutBurinDither,
  mezzotint_rocker_field: dt.drawMezzotintRockerField,
  halftone_morph_mask: dt.drawHalftoneMorphMask,

  // Syntax & Automata (10)
  lsystem_syntax_tree: sx.drawLsystemSyntaxTree,
  parse_ast_choreography: sx.drawParseAstChoreography,
  turing_tape_helix: sx.drawTuringTapeHelix,
  markov_state_orbit: sx.drawMarkovStateOrbit,
  langton_ant_swarm: sx.drawLangtonAntSwarm,
  petri_token_net: sx.drawPetriTokenNet,
  bnf_railroad_syntax: sx.drawBnfRailroadSyntax,
  elementary_rule_cylinder: sx.drawElementaryRuleCylinder,
  braid_group_dance: sx.drawBraidGroupDance,
  sorting_network_bars: sx.drawSortingNetworkBars,

  // Entheo & Visionary (10)
  kluver_form_lattice: en.drawKluverFormLattice,
  kluver_cobweb_spiral: en.drawKluverCobwebSpiral,
  yantra_sri_engine: en.drawYantraSriEngine,
  entoptic_serpent_braid: en.drawEntopticSerpentBraid,
  shaman_drum_resonance: en.drawShamanDrumResonance,
  kaleido_prism_chamber: en.drawKaleidoPrismChamber,
  kolam_pulli_dance: en.drawKolamPulliDance,
  ikat_flame_ikat: en.drawIkatFlameIkat,
  dogon_kanaga_matrix: en.drawDogonKanagaMatrix,
  sacred_flower_diffract: en.drawSacredFlowerDiffract,

  // Kinetic Mechanics (10)
  theodolite_prism_dance: km.drawTheodolitePrismDance,
  moebius_gear_train: km.drawMoebiusGearTrain,
  zoetrope_slot_wheel: km.drawZoetropeSlotWheel,
  pantograph_trace_arm: km.drawPantographTraceArm,
  caliper_iris_shutter: km.drawCaliperIrisShutter,
  wave_pendulum_loom: km.drawWavePendulumLoom,
  acoustic_levitator: km.drawAcousticLevitator,
  orbits_epitrochoid: km.drawOrbitsEpitrochoid,
  split_mirror_prism: km.drawSplitMirrorPrism,
  chronophoto_runner: km.drawChronophotoRunner,
};

export function renderExtendedStyle(mode: VisualMode, rc: StyleRenderCtx): boolean {
  const fn = STYLE_RENDERERS[mode];
  if (!fn) return false;
  const tf = rc.ctx.getTransform();
  setLayerScale(Math.min(2, Math.hypot(tf.a, tf.b)));
  drawForFormat(mode, fn, rc);
  return true;
}
