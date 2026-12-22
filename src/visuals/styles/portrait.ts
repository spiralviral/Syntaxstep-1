import type { StyleRenderCtx } from './types';

// Vertical-format treatments, chosen from a render audit of every preset.
/** Wide compositions: turned a quarter so they run down the frame */
const TURN = new Set('laser_curtain led_vu_wall dna_gel_lanes lidar_slice mirror_spectrum eq_horizon octave_towers analog_vu_pair peak_ladder frequency_fan cepstrum_bars db_cross_matrix spectral_scatter block_element_bars ascii_density comb_filter centroid_arcs bauhaus_arcs wind_tunnel tectonic_strata pendulum_wave wireframe_terrain lunar_ephemeris isotype_chart metronome_array langton_ant_swarm weather_isobars ripple_tank formant_cross spirograph_gear superformula chladni_plate mezzotint_rocker_field ikat_flame_ikat'.split(' '));
/** Centred figures: drawn once, then mirrored above and below to fill the height */
const ECHO = new Set('qr_telemetry radar_scanline phase_goniometer polar_oscilloscope harmonic_pendulum phase_portrait isometric_monolith geodesic_icosa penrose_sunburst sacred_polygons orbital_orrery spiral_fft radial_eq_burst sonogram_polar aztec_bullseye data_matrix_grid radial_barcode reticle_sight atc_sector_radar sonar_ping_arc strobe_wheel maurer_rose lorenz_orbit fourier_epicycles z_mod_ring rossler_ribbon butterfly_curve correlation_arc torus_knot_scope aizawa_orbit velocity_loop polar_flower stereo_compass envelope_scope helix_tube_scope tesseract_4d mobius_strip sierpinski_tri hyperbolic_poincare brutalist_monoliths spiral_staircase golden_phyllotaxis voronoi_stained prism_refraction octahedron_cage radial_cogs dodeca_star vasarely_sphere checker_perspective hilbert_curve dragon_fractal solar_corona twin_vortex double_pendulum plasma_filaments pulsar_jets ferrofluid_crown chroma_wheel concentric_eq_discs band_venn slit_mirror_slice noise_aperture klein_bottle enneper_surface clifford_torus boy_surface calabi_fold dini_pseudosphere roman_steiner moebius_lattice geodesic_crown caustic_envelope apollonian_gasket trefoil_braid hyperboloid_tower hopf_fibration astrolabe_dial armillary_sphere tarot_diagram bauhaus_clock cyber_mandala knot_celtic alchemical_wheel clockwork_escapement origami_crane_net zodiac_orrery tape_loop_spools topographic_globe constructivist shipibo_radial_cosmos huichol_nierika aztec_ollin_syntax floyd_steinberg_torus riemersma_hilbert_dither lsystem_syntax_tree turing_tape_helix markov_state_orbit petri_token_net elementary_rule_cylinder yantra_sri_engine shaman_drum_resonance kaleido_prism_chamber kolam_pulli_dance sacred_flower_diffract theodolite_prism_dance moebius_gear_train zoetrope_slot_wheel pantograph_trace_arm caliper_iris_shutter orbits_epitrochoid chronophoto_runner'.split(' '));

let square: HTMLCanvasElement | undefined;

export function drawForFormat(mode: string, fn: (rc: StyleRenderCtx) => void, rc: StyleRenderCtx): void {
  const { ctx, mx, my, w, h } = rc;
  const tall = h > w * 1.2;
  if (!tall || (!TURN.has(mode) && !ECHO.has(mode))) return fn(rc);
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, w, h);
  ctx.clip();
  if (TURN.has(mode)) {
    ctx.translate(mx + w, my);
    ctx.rotate(Math.PI / 2);
    fn({ ...rc, mx: 0, my: 0, w: h, h: w });
  } else {
    const side = Math.round(w);
    square ??= document.createElement('canvas');
    // Match the output scale, otherwise 4K is just this square drawn at 1080p and stretched
    const tf = ctx.getTransform();
    const k = Math.min(2, Math.hypot(tf.a, tf.b));
    const px = Math.round(side * k);
    if (square.width !== px) square.width = square.height = px;
    const g = square.getContext('2d')!;
    g.setTransform(px / side, 0, 0, px / side, 0, 0);
    g.clearRect(0, 0, side, side);
    g.save();
    fn({ ...rc, ctx: g, mx: 0, my: 0, w: side, h: side });
    g.restore();
    const top = my + (h - side) / 2;
    ctx.drawImage(square, mx, top, side, side);
    for (const edge of [top, top + side]) {
      ctx.save();
      ctx.translate(0, edge * 2);
      ctx.scale(1, -1);
      ctx.drawImage(square, mx, top, side, side);
      ctx.restore();
    }
  }
  ctx.restore();
}
