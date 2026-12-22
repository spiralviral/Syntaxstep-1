import { VisualStyleMeta } from './catalogTypes';

export const VISUAL_STYLES_PART_1: VisualStyleMeta[] = [
  // Core (6)
  { id: 'composite', index: '001', label: 'Composite', category: 'Core', isCore: true, description: 'Full layered barcode, circular vectorscope, automata ribbons, waveform & meters.' },
  { id: 'barcode', index: '002', label: 'Barcode', category: 'Core', isCore: true, description: 'Full-bleed variable-height noise barcode matrix with waveform horizon & hex gutter.' },
  { id: 'vector', index: '003', label: 'Vectorscope', category: 'Core', isCore: true, description: 'Calibration-graticule XY Lissajous scope with phosphor trail & phase meter.' },
  { id: 'helix', index: '004', label: 'Helix Field', category: 'Core', isCore: true, description: 'Interlocking double-helix frequency field locked to harmonic interval ratios.' },
  { id: 'automata', index: '005', label: 'Automata', category: 'Core', isCore: true, description: 'Audio-perturbed elementary cellular automata (Rules 30/90/110/184) & scope.' },
  { id: 'spectrogram', index: '006', label: 'Spectrogram', category: 'Core', isCore: true, description: 'Scrolling FFT waterfall with peak-hold spectrum & centroid trajectory.' },

  // Scan & Code (8)
  { id: 'qr_telemetry', index: '007', label: 'QR Telemetry', category: 'Scan & Code', description: 'Finder squares & live FFT-driven binary data matrix with sweeping read head.' },
  { id: 'radar_scanline', index: '008', label: 'Radar Sweep', category: 'Scan & Code', description: 'Rotary polar radar sweep with concentric rings & onset-locked target blips.' },
  { id: 'slit_scan', index: '009', label: 'Slit-Scan', category: 'Scan & Code', description: 'Vertical optical slit-scan compressing stereo waveform & beat markers into strata.' },
  { id: 'piano_roll_bars', index: '010', label: 'Piano Roll', category: 'Scan & Code', description: 'Multi-lane pitch/bin event blocks with sharp red transient attack heads.' },
  { id: 'telegraph_tape', index: '011', label: 'Telegraph Tape', category: 'Scan & Code', description: 'Perforated multi-channel punch tape feed with sprocket holes & red hit punches.' },
  { id: 'vernier_gauge', index: '012', label: 'Vernier Gauge', category: 'Scan & Code', description: 'Counter-sliding precision caliper scales tracking phase, centroid & sub energy.' },
  { id: 'morse_cascade', index: '013', label: 'Morse Cascade', category: 'Scan & Code', description: 'Stacked dot/dash pulse telemetry streams driven by click, noise & grain bursts.' },
  { id: 'laser_curtain', index: '014', label: 'Laser Curtain', category: 'Scan & Code', description: 'Collimated vertical laser gates flaring solid white & red on spectral peaks.' },

  // Oscilloscope & Phase (7)
  { id: 'lissajous_knot', index: '015', label: 'Lissajous Knot', category: 'Oscilloscope', description: 'Rotating 3D harmonic knot ribbon warped by pitch ratio & stereo phase.' },
  { id: 'phase_goniometer', index: '016', label: 'Goniometer', category: 'Oscilloscope', description: '45°-rotated broadcast M/S stereo phase vectorscope with peak crosshair.' },
  { id: 'polar_oscilloscope', index: '017', label: 'Polar Scope', category: 'Oscilloscope', description: 'Multi-ring circular stereo waveform stack with red harmonic crest locks.' },
  { id: 'joy_division', index: '018', label: 'Ridge Plot', category: 'Oscilloscope', description: 'Stacked isometric FFT ridges with strict hidden-line occlusion & red peaks.' },
  { id: 'mirror_ribbons', index: '019', label: 'Mirror Ribbons', category: 'Oscilloscope', description: 'Bilateral symmetrical waveform ribbons with beat-gated notch slicing.' },
  { id: 'harmonic_pendulum', index: '020', label: 'Harmonograph', category: 'Oscilloscope', description: 'Coupled damped pendulum tracing governed by interval ratios & beat decay.' },
  { id: 'phase_portrait', index: '021', label: 'Phase Portrait', category: 'Oscilloscope', description: 'Time-delay embedded attractor orbit revealing audio periodicity & chaos.' },

  // Geometric & Architectural (8)
  { id: 'isometric_monolith', index: '022', label: 'Iso Monolith', category: 'Geometric', description: 'Orthographic isometric block skyline extruded live from FFT spectrum columns.' },
  { id: 'geodesic_icosa', index: '023', label: 'Geodesic Sphere', category: 'Geometric', description: '3D-projected triangulated dome with audio-displaced vertices & red apex nodes.' },
  { id: 'recursive_quadtree', index: '024', label: 'Audio Quadtree', category: 'Geometric', description: 'Real-time recursive spatial subdivision driven by local spectral energy.' },
  { id: 'penrose_sunburst', index: '025', label: 'Radial Sunburst', category: 'Geometric', description: 'Bifurcating angular ray mandala mapping 64 frequency bands outward.' },
  { id: 'perspective_tunnel', index: '026', label: 'Gate Tunnel', category: 'Geometric', description: 'Marching nested orthographic gates accelerating cleanly on every kick & drop.' },
  { id: 'blueprint_cad', index: '027', label: 'CAD Blueprint', category: 'Geometric', description: 'Architectural drafting plot with dimension arrows, callouts & live ticks.' },
  { id: 'chevron_corridor', index: '028', label: 'Chevron Array', category: 'Geometric', description: 'Nested directional V-chevron depth bands shifting polarity on transients.' },
  { id: 'sacred_polygons', index: '029', label: 'Poly Harmonics', category: 'Geometric', description: 'Concentric rotating polygons & chord webs indexed to pitch ratio & beat.' },

  // Lattice & Grid (7)
  { id: 'voronoi_cells', index: '030', label: 'Voronoi Field', category: 'Lattice & Grid', description: 'Dynamic audio-warped cellular partition grid with pulsing red seed nuclei.' },
  { id: 'halftone_dots', index: '031', label: 'Halftone Screen', category: 'Lattice & Grid', description: '45°-angled circular halftone dot matrix sized by spatial spectrum waves.' },
  { id: 'hex_honeycomb', index: '032', label: 'Hex Honeycomb', category: 'Lattice & Grid', description: 'Flat-top hexagonal lattice toggling solid white/red cores per audio band.' },
  { id: 'conway_matrix', index: '033', label: 'Life Matrix', category: 'Lattice & Grid', description: 'Toroidal Game of Life field perturbed live by kick, click & bytebeat pulses.' },
  { id: 'truchet_tiles', index: '034', label: 'Truchet Maze', category: 'Lattice & Grid', description: 'Quarter-arc labyrinth tiling flipping cell orientation on transient flux.' },
  { id: 'crosshatch_etch', index: '035', label: 'Crosshatch Etch', category: 'Lattice & Grid', description: 'Engraved parallel hatching fields shifting density & angle across 3 tiers.' },
  { id: 'isometric_cubes', index: '036', label: 'Iso Cubes', category: 'Lattice & Grid', description: 'Escher-style 3-face isometric cube lattice flipping across bass waves.' },

  // Field & Flow (7)
  { id: 'curl_flowfield', index: '037', label: 'Flow Field', category: 'Field & Flow', description: 'Directional vector needle array rotating through a live audio-warped curl field.' },
  { id: 'moire_interference', index: '038', label: 'Moiré Rings', category: 'Field & Flow', description: 'Overlapping concentric circles & parallel gratings generating sharp optical beating.' },
  { id: 'magnetic_dipoles', index: '039', label: 'Dipole Flux', category: 'Field & Flow', description: 'True magnetic dipole field lines connecting orbiting sub/tone poles.' },
  { id: 'ripple_tank', index: '040', label: 'Ripple Tank', category: 'Field & Flow', description: 'Multi-source standing-wave interference contours in strict binary threshold.' },
  { id: 'string_harp', index: '041', label: 'String Harp', category: 'Field & Flow', description: 'Array of tensioned strings vibrating in standing-wave harmonic modes.' },
  { id: 'contour_topo', index: '042', label: 'Topo Contours', category: 'Field & Flow', description: 'Binary elevation bands sliced through a live animated 2D harmonic heightfield.' },
  { id: 'orbital_orrery', index: '043', label: 'Orbital Orrery', category: 'Field & Flow', description: 'Nested planetary orbits linked by rotating chord vectors & red eclipse ticks.' },

  // Spectral & Signal (7)
  { id: 'spiral_fft', index: '044', label: 'Spiral FFT', category: 'Spectral', description: 'Archimedean frequency spiral projecting spectrum bins outward in crisp wedges.' },
  { id: 'led_vu_wall', index: '045', label: 'LED VU Wall', category: 'Spectral', description: '32-band segmented analyzer wall with peak-hold caps, dB grid & red clip rows.' },
  { id: 'radial_eq_burst', index: '046', label: 'Radial EQ', category: 'Spectral', description: 'Circular equalizer crown fusing bass ring, mid comb & outer red transient spikes.' },
  { id: 'sonogram_polar', index: '047', label: 'Polar Sonogram', category: 'Spectral', description: 'Rotating circular spectrum horizon tracking spectral centroid & peak hold.' },
  { id: 'formant_cross', index: '048', label: 'Formant Cross', category: 'Spectral', description: 'Dual-axis horizontal & vertical FFT bands intersecting at glowing red nodes.' },
  { id: 'waterfall_isometric', index: '049', label: 'Iso Waterfall', category: 'Spectral', description: 'Receding tilted 3D frequency terrain with crisp stacked crest lines.' },
  { id: 'bit_depth_stairs', index: '050', label: 'Bit Staircase', category: 'Spectral', description: 'Continuous vs quantized sample-and-hold waveform pair tracking bit depth.' },

  // Glitch & Data (6)
  { id: 'hex_dump_wall', index: '051', label: 'Hex Dump Wall', category: 'Glitch & Data', description: 'Full-bleed monospace memory dump driven by audio bytes with red offsets.' },
  { id: 'crt_raster_sync', index: '052', label: 'CRT Raster', category: 'Glitch & Data', description: 'Horizontal retrace beam, blanking sync bars & jittered interlace scan lines.' },
  { id: 'bitstream_lanes', index: '053', label: 'Bitstream Bus', category: 'Glitch & Data', description: 'Parallel serial-data lanes streaming crisp binary blocks & packet brackets.' },
  { id: 'signal_corrupt', index: '054', label: 'Signal Corrupt', category: 'Glitch & Data', description: 'Deterministic horizontal/vertical block-shift slicing across binary bands.' },
  { id: 'ticker_matrix', index: '055', label: 'Ticker Matrix', category: 'Glitch & Data', description: 'Broadcast data board streaming frequency bands, phase, ZCR & beat hashes.' },
  { id: 'drop_frame_shutter', index: '056', label: 'Shutter Blades', category: 'Glitch & Data', description: 'Interlocking mechanical aperture blades opening & flashing red slits on beats.' },
];
