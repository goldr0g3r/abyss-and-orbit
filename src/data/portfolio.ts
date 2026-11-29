export type DomainCategory = 'ALL' | 'MARINE' | 'SPACE' | 'EMBEDDED';

export interface HardwarePin {
  id: string;
  label: string;
  spec: string;
  detail: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
}

export interface ViewportAsset {
  id: 'AVIONICS_PCB' | 'SUBSEA_ROV' | 'ORBITAL_ACTUATOR';
  code: string;
  tabLabel: string;
  title: string;
  domain: 'EMBEDDED' | 'MARINE' | 'SPACE';
  image: string;
  telemetryTag: string;
  metrics: { label: string; value: string }[];
  pins: HardwarePin[];
  waveformFreq: number;
  waveformLabel: string;
}

export interface BlockNode {
  id: string;
  label: string;
  sub: string;
  layer: 'POWER' | 'COMPUTE' | 'ACTUATION' | 'SENSOR';
}

export interface ProjectItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  domain: Exclude<DomainCategory, 'ALL'>;
  status: 'BENCH_VERIFIED' | 'TANK_TRIALS' | 'FLIGHT_SIM' | 'IN_DEVELOPMENT';
  year: string;
  image: string;
  summary: string;
  keyMetrics: { label: string; value: string }[];
  stack: string[];
  architectureNotes: string[];
  tradeoffs: string;
  blockNodes: BlockNode[];
  bomSpecs: { subsystem: string; component: string; interface: string; rating: string }[];
  serialSample: string[];
}

export interface LabPost {
  id: string;
  logCode: string;
  title: string;
  date: string;
  readTime: string;
  domain: Exclude<DomainCategory, 'ALL'>;
  excerpt: string;
  tags: string[];
  sections: {
    heading: string;
    body: string[];
    code?: { lang: string; content: string };
    callout?: string;
  }[];
}

export interface StackLayer {
  layerCode: string;
  title: string;
  domainTag: string;
  description: string;
  groups: {
    name: string;
    items: string[];
  }[];
}

export const ENGINEER_PROFILE = {
  name: 'ANANDHU PRAKASH',
  monogram: 'AP // SYS.01',
  degree: 'B.Tech in Electrical & Electronics Engineering (EEE)',
  role: 'Embedded Systems Engineer & Robotics Researcher',
  focus: 'Marine Autonomy (AUV / ROV) · Space & Orbital Actuation',
  location: 'KOCHI / BENGALURU, IN',
  coordinates: '09.9312° N, 76.2673° E',
  availability: 'OPEN TO R&D / ROBOTICS ENGINEERING ROLES',
  email: 'hello@anandhu-lab.dev',
  github: 'https://github.com',
  linkedin: 'https://linkedin.com',
  headline: 'Engineering autonomous nervous systems for ocean & orbit.',
  subheadline:
    'B.Tech EEE graduate building deterministic firmware, custom power electronics, and closed-loop robotic hardware — transitioning silicon-level rigor into subsea vehicles and orbital mechanisms.',
};

export const HERO_TELEMETRY_STRIP = [
  { label: 'FOUNDATION', value: 'B.Tech EEE · Power & Control' },
  { label: 'FIRMWARE', value: 'STM32 · FreeRTOS · C/C++20' },
  { label: 'ROBOTICS', value: 'ROS 2 · micro-ROS · EKF' },
  { label: 'FRONTIER', value: 'Subsea ROV & Space Actuators' },
];

export const VIEWPORT_ASSETS: ViewportAsset[] = [
  {
    id: 'AVIONICS_PCB',
    code: 'HW-01 // THALASSA-FC',
    tabLabel: '01 AVIONICS PCB',
    title: '4-Layer STM32H7 Flight & Thruster Controller',
    domain: 'EMBEDDED',
    image: '/images/avionics-pcb.svg',
    telemetryTag: 'LOOP: 1.0 kHz · CAN-FD 5Mbps',
    metrics: [
      { label: 'MCU', value: 'STM32H743VI' },
      { label: 'STACKUP', value: '4L ENIG 2oz' },
      { label: 'BUS', value: '24V → 5V / 3.3V' },
    ],
    waveformFreq: 2.6,
    waveformLabel: 'CH1: DSHOT600_PWM',
    pins: [
      {
        id: 'pin-mcu',
        label: 'U1 // STM32H743',
        spec: 'ARM Cortex-M7 @ 480 MHz',
        detail: 'Runs FreeRTOS control loop, DMA-backed UART/SPI sensor ingestion, and hardware FPU EKF.',
        x: 48,
        y: 44,
      },
      {
        id: 'pin-pwr',
        label: 'PS1 // TPS54360 BUCK',
        spec: '4.5–60V Input · 3.5A Continuous',
        detail: 'Split analog/digital ground plane isolation keeping switching ripple below 18mVpp on IMU rails.',
        x: 24,
        y: 66,
      },
      {
        id: 'pin-can',
        label: 'J4 // ISO-CAN-FD',
        spec: 'Galvanically Isolated 5 Mbps',
        detail: 'Deterministic node-to-node telemetry linking DVL, ESC array, and companion Jetson Orin.',
        x: 74,
        y: 34,
      },
    ],
  },
  {
    id: 'SUBSEA_ROV',
    code: 'HW-02 // NEREUS-µROV',
    tabLabel: '02 SUBSEA ROV',
    title: 'Autonomous Tetherless Micro-ROV Testbed',
    domain: 'MARINE',
    image: '/images/subsea-rov.svg',
    telemetryTag: 'DEPTH_RATED: 300m · 6-DOF VECTOR',
    metrics: [
      { label: 'HULL', value: '6061-T6 + Acrylic' },
      { label: 'THRUST', value: '4x Vectored BLDC' },
      { label: 'NAV', value: 'IMU + Depth + Cam' },
    ],
    waveformFreq: 1.4,
    waveformLabel: 'CH2: BAR30_DEPTH_EKF',
    pins: [
      {
        id: 'pin-dome',
        label: 'OPT1 // ACRYLIC DOME',
        spec: '110mm Hemispherical Cast PMMA',
        detail: 'Dual O-ring radial bore seal housing low-light global shutter stereo vision module.',
        x: 34,
        y: 48,
      },
      {
        id: 'pin-thruster',
        label: 'ACT1 // SHROUDED THRUSTER',
        spec: '2.8 kgf Forward · Wet-Lubricated',
        detail: 'Bidirectional sinusoidal FOC ESC driven over isolated CAN bus with stall current protection.',
        x: 68,
        y: 56,
      },
      {
        id: 'pin-fairing',
        label: 'BUOY // SYNTACTIC FOAM',
        spec: 'Positively Buoyant +1.2 N Trim',
        detail: 'Passively self-righting metacentric geometry ensuring fail-safe surface recovery on power loss.',
        x: 52,
        y: 26,
      },
    ],
  },
  {
    id: 'ORBITAL_ACTUATOR',
    code: 'HW-03 // KESTREL-HD14',
    tabLabel: '03 ORBITAL ACTUATOR',
    title: 'Harmonic-Drive Rover Joint & Avionics Stack',
    domain: 'SPACE',
    image: '/images/orbital-actuator.svg',
    telemetryTag: 'BACKLASH: <1.2 arcmin · -40°C/+85°C',
    metrics: [
      { label: 'RATIO', value: '50:1 Strain Wave' },
      { label: 'ENCODER', value: '20-bit BiSS-C' },
      { label: 'TORQUE', value: '28 Nm Peak' },
    ],
    waveformFreq: 3.4,
    waveformLabel: 'CH3: FOC_IQ_RESPONSE',
    pins: [
      {
        id: 'pin-gear',
        label: 'HD14 // STRAIN WAVE',
        spec: 'Zero-Backlash 50:1 Reduction',
        detail: 'CNC Ti-6Al-4V housing enclosing cross-roller output bearing for high moment-load stiffness.',
        x: 42,
        y: 52,
      },
      {
        id: 'pin-kapton',
        label: 'MLI // KAPTON SHROUD',
        spec: 'Polyimide Thermal Control',
        detail: 'Low-outgassing PTFE harness routing & reflective thermal blanket for vacuum radiation shielding.',
        x: 70,
        y: 38,
      },
      {
        id: 'pin-bus',
        label: 'BUS // DUAL-REDUNDANT',
        spec: '28V DC · Watchdog TMR',
        detail: 'Hardware current-limiting latchup protection with dual-channel BiSS-C absolute position readback.',
        x: 26,
        y: 34,
      },
    ],
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'nereus-rov',
    code: 'PRJ-M01',
    title: 'NEREUS-µROV // Subsea Inspection Platform',
    subtitle: '6-DOF Autonomous Micro-ROV & Wet-Bench Telemetry Stack',
    domain: 'MARINE',
    status: 'TANK_TRIALS',
    year: '2026',
    image: '/images/nereus-rov.webp',
    summary:
      'Designed the full electrical power distribution, custom STM32H7 flight controller, and ROS 2 state-estimation pipeline for a compact tethered/tetherless inspection vehicle tested in fresh-water tank trials.',
    keyMetrics: [
      { label: 'DESIGN DEPTH', value: '300 m (3.1 MPa)' },
      { label: 'CONTROL RATE', value: '500 Hz Attitude' },
      { label: 'ENDURANCE', value: '2.4 hrs @ 1.5 kts' },
      { label: 'BUS VOLTAGE', value: '22.2V (6S Li-Ion)' },
    ],
    stack: ['STM32H743', 'FreeRTOS', 'ROS 2 Jazzy', 'micro-ROS', 'CAN-FD', 'KiCad 8', 'PID + EKF'],
    architectureNotes: [
      'Partitioned high-current 48A thruster ESC bus from low-noise 3.3V IMU/depth sensing rails using isolated DC-DC converters and star-ground topology.',
      'Implemented a cascaded quaternion attitude + depth-hold controller running at 500 Hz inside FreeRTOS, fusing ICM-42688-P IMU data with MS5837 pressure telemetry.',
      'Built a ROS 2 thruster allocation matrix node translating wrench commands (Fx, Fy, Fz, τz) into vectored PWM/DSHOT setpoints with saturation anti-windup.',
    ],
    tradeoffs:
      'Chose an external potted CAN-FD ESC ring instead of housing MOSFETs inside the main electronics bottle—cutting internal thermal rise by 19°C and simplifying O-ring penetrator count.',
    blockNodes: [
      { id: 'n1', label: '6S Smart BMS', sub: '22.2V / INA228', layer: 'POWER' },
      { id: 'n2', label: 'THALASSA-FC', sub: 'STM32H7 / EKF', layer: 'COMPUTE' },
      { id: 'n3', label: 'Sensor Suite', sub: 'IMU + Bar30 + Leak', layer: 'SENSOR' },
      { id: 'n4', label: '4x T200 ESCs', sub: 'CAN-FD Thrust Mix', layer: 'ACTUATION' },
    ],
    bomSpecs: [
      { subsystem: 'Main Compute', component: 'STM32H743VIT6 + Jetson Orin Nano', interface: 'micro-ROS / UART-DMA', rating: '480 MHz + 40 TOPS' },
      { subsystem: 'Depth & Temp', component: 'TE Connectivity MS5837-30BA', interface: 'I2C Fast-Mode 400kHz', rating: '0.2 mbar (~2mm res)' },
      { subsystem: 'Propulsion', component: '4x Vectored Brushless Thrusters', interface: 'Isolated CAN-FD 5Mbps', rating: '2.8 kgf peak each' },
      { subsystem: 'Leak Safety', component: 'Optical + Conductive Probe Array', interface: 'Hardware Interrupt EXTI', rating: '<2 ms relay cutoff' },
    ],
    serialSample: [
      '[00:14:22.104] SYS_BOOT  :: NEREUS-FC v2.4 | STM32H743 REV_V | CLK=480MHz',
      '[00:14:22.210] SENS_CAL  :: ICM42688 gyro bias [-0.0021, 0.0014, -0.0008] rad/s',
      '[00:14:22.218] BAR30_OK  :: P_abs=1014.2 mbar | Depth_zero=0.000 m | T=26.4C',
      '[00:14:23.005] UROS_SYNC :: Agent linked on /dev/ttyACM0 (1152000 baud, ping 1.4ms)',
      '[00:14:28.440] MODE_SET  :: DEPTH_HOLD_ENGAGED target=-2.50m | err=+0.014m',
    ],
  },
  {
    id: 'kestrel-actuator',
    code: 'PRJ-S02',
    title: 'KESTREL-HD14 // Orbital Harmonic Joint',
    subtitle: 'Zero-Backlash Rover Actuator & Radiation-Resilient Motor Node',
    domain: 'SPACE',
    status: 'BENCH_VERIFIED',
    year: '2026',
    image: '/images/kestrel-orbit.webp',
    summary:
      'Mechatronic and embedded control study of a compact 50:1 strain-wave rotary joint designed around space-grade thermal, current-limiting, and deterministic position-feedback constraints.',
    keyMetrics: [
      { label: 'PEAK TORQUE', value: '28.4 Nm' },
      { label: 'RESOLUTION', value: '20-bit BiSS-C' },
      { label: 'BACKLASH', value: '< 1.2 arcmin' },
      { label: 'LOOP RATE', value: '20 kHz FOC' },
    ],
    stack: ['Embedded C++20', 'STM32G474', 'FOC Torque Control', 'BiSS-C', 'CANopen', 'SolidWorks', 'Thermal Sim'],
    architectureNotes: [
      'Used STM32G474 HRTIM (High-Resolution Timer) to drive 3-phase GaN half-bridges at 80 kHz PWM with synchronized ADC current-shunt sampling.',
      'Dual-encoder architecture: 14-bit magnetic motor-side encoder for commutation plus 20-bit output-side optical/magnetic ring to compensate harmonic flexspline windup.',
      'Implemented hardware over-current latchup protection and soft-reset state recovery in FRAM to survive simulated single-event upset (SEU) bus faults.',
    ],
    tradeoffs:
      'Selected GaN FET stages over conventional Si MOSFETs to shrink PCB footprint inside the circular motor end-bell while eliminating dead-time torque ripple at ultra-low planetary slew rates.',
    blockNodes: [
      { id: 's1', label: '28V Bus Latch', sub: 'eFuse + TVS Surge', layer: 'POWER' },
      { id: 's2', label: 'STM32G474', sub: 'HRTIM + CORDIC FOC', layer: 'COMPUTE' },
      { id: 's3', label: 'Dual Encoders', sub: 'Motor 14b + Out 20b', layer: 'SENSOR' },
      { id: 's4', label: 'GaN 3-Ph Stage', sub: '50:1 Strain Wave', layer: 'ACTUATION' },
    ],
    bomSpecs: [
      { subsystem: 'Motor MCU', component: 'STM32G474RET6 (CORDIC + FMAC)', interface: 'CAN-FD / CANopen CiA 402', rating: '170 MHz / 184ps HRTIM' },
      { subsystem: 'Power Stage', component: 'TI LMG5200 80V GaN Half-Bridge', interface: '3-Phase Complementary PWM', rating: '10A RMS / 80V' },
      { subsystem: 'Output Sensor', component: 'RLS AksIM-2 Ring Encoder', interface: 'BiSS-C 10 MHz RS-422', rating: '20-bit / ±0.05°' },
      { subsystem: 'Non-Volatile', component: 'Cypress FM25V05-G FRAM', interface: 'SPI 40 MHz', rating: '10^14 write cycles' },
    ],
    serialSample: [
      '[JOINT_02] FOC_INIT  :: Phase R=0.184 Ohm | Ls=142 uH | PolePairs=14',
      '[JOINT_02] ENC_SYNC  :: Motor=0x2A1F | Output_BiSS=0xF4120 (CRC_OK)',
      '[JOINT_02] FRAM_CHK  :: Checkpoint #184 restored in 320 us',
      '[JOINT_02] SLEW_CMD  :: target=45.000 deg | Iq=2.14 A | T_winding=41.2 C',
    ],
  },
  {
    id: 'thalassa-fc',
    code: 'PRJ-E03',
    title: 'THALASSA-FC // 4-Layer Avionics Controller',
    subtitle: 'Mixed-Signal PCB Architecture for Harsh-Environment Robotics',
    domain: 'EMBEDDED',
    status: 'BENCH_VERIFIED',
    year: '2025',
    image: '/images/thalassa-pcb.webp',
    summary:
      'From-scratch KiCad 8 schematic capture, 4-layer stackup design, and bare-metal bring-up of an industrial robotics flight & vehicle controller featuring triple-redundant IMUs and isolated telemetry.',
    keyMetrics: [
      { label: 'LAYER STACK', value: '4L SIG-GND-PWR-SIG' },
      { label: 'IMPEDANCE', value: '90Ω Diff USB / 120Ω CAN' },
      { label: 'NOISE FLOOR', value: '< 18 mVpp Rail' },
      { label: 'FORM FACTOR', value: '62 × 62 mm' },
    ],
    stack: ['KiCad 8', 'Altium', 'STM32H7', 'DMA / SPI', 'CAN-FD', 'Oscilloscope', 'Saleae Logic'],
    architectureNotes: [
      'Engineered clean return-current paths on Layer 2 continuous solid ground plane with zero split planes crossing high-speed SPI IMU clocks.',
      'Integrated hardware-debounced dual power-ORing (Schottky ideal diode controller LTC4359) for seamless shore-power to battery hot-swap.',
      'Verified power-rail ripple, SWD bring-up, and 8 MHz SPI sensor burst reads with 4-channel oscilloscope and Saleae logic captures.',
    ],
    tradeoffs:
      'Used vibration-damped JST-GH locking connectors and an external daughterboard mount for the magnetometer rather than onboard placement to eliminate high-current trace magnetic interference.',
    blockNodes: [
      { id: 'e1', label: 'Ideal-Diode OR', sub: '6-60V -> 5V/3.3V', layer: 'POWER' },
      { id: 'e2', label: 'STM32H743VI', sub: '480MHz + SDMMC', layer: 'COMPUTE' },
      { id: 'e3', label: 'Dual IMU + Baro', sub: 'SPI4 DMA @ 16MHz', layer: 'SENSOR' },
      { id: 'e4', label: 'Iso-CAN & 8x PWM', sub: 'DSHOT / Telemetry', layer: 'ACTUATION' },
    ],
    bomSpecs: [
      { subsystem: 'Primary MCU', component: 'STM32H743VIT6 LQFP-100', interface: 'SWD / USB-FS / SDMMC', rating: '480 MHz / 2MB Flash' },
      { subsystem: 'IMU Array', component: 'TDK ICM-42688-P + Bosch BMI088', interface: 'Dedicated SPI DMA', rating: 'Up to 32 kHz ODR' },
      { subsystem: 'CAN PHY', component: 'TI ISO1042DWVR Isolated', interface: 'FDCAN1 / 5 Mbps', rating: '5 kVrms Isolation' },
      { subsystem: 'Power OR-ing', component: 'LTC4359 + TPS54360B', interface: 'Analog Telemetry ADC', rating: '94.2% Eff @ 2A' },
    ],
    serialSample: [
      '[BRINGUP] VBAT=24.12V | V5V0=5.01V (ripple 14mVpp) | V3V3_ANA=3.302V',
      '[BRINGUP] ICM42688 WHO_AM_I = 0x47 (PASS) | BMI088 ACC = 0x1E (PASS)',
      '[BRINGUP] FDCAN1 loopback test: 10,000 frames @ 5Mbps -> 0 CRC errors',
    ],
  },
  {
    id: 'sinus-foc',
    code: 'PRJ-E04',
    title: 'SINUS-FOC // 48V Field-Oriented BLDC Drive',
    subtitle: 'Custom 3-Phase Inverter Stage & Sensorless/Sensored FOC Firmware',
    domain: 'EMBEDDED',
    status: 'BENCH_VERIFIED',
    year: '2025',
    image: '/images/sinus-foc.webp',
    summary:
      'Applied B.Tech EEE power-electronics fundamentals to design a compact 48V/30A 3-phase inverter implementing Clarke/Park transforms, Space Vector PWM (SVPWM), and phase-current reconstruction.',
    keyMetrics: [
      { label: 'DC BUS', value: '12V – 48V DC' },
      { label: 'CONTINUOUS', value: '30 A RMS' },
      { label: 'PWM FREQ', value: '40 kHz SVPWM' },
      { label: 'EFFICIENCY', value: '96.4% Peak' },
    ],
    stack: ['Power Electronics', 'FOC / SVPWM', 'STM32F405', 'Gate Drivers', 'Current Shunts', 'MATLAB/Simulink'],
    architectureNotes: [
      'Designed inline low-inductance shunt sensing with INA240 high-CMRR current-sense amplifiers sampled at the center of each PWM zero-vector.',
      'Validated dq-axis PI current loop step response in Simulink prior to porting fixed-point Q15/float32 C control loops onto STM32F405.',
      'Added active regenerative braking clamp resistor control to protect 48V lab supplies during rapid thruster reversal tests.',
    ],
    tradeoffs:
      'Inline phase-current sensing costs slightly more than low-side shunts due to high common-mode voltage swings, but enables full-duty-cycle modulation and clean zero-speed torque hold.',
    blockNodes: [
      { id: 'f1', label: '48V DC Link', sub: 'Bulk Cap + Clamp', layer: 'POWER' },
      { id: 'f2', label: 'STM32F405', sub: 'SVPWM + Park/Clarke', layer: 'COMPUTE' },
      { id: 'f3', label: '2x INA240 + AS5047', sub: 'Ia/Ib + 14b Angle', layer: 'SENSOR' },
      { id: 'f4', label: 'DRV8323 + IPT015', sub: '3-Phase MOSFETs', layer: 'ACTUATION' },
    ],
    bomSpecs: [
      { subsystem: 'Gate Driver', component: 'TI DRV8323RS Smart Gate Driver', interface: 'SPI Config + 6x PWM', rating: '100V / 1A/2A Sink-Src' },
      { subsystem: 'MOSFETs', component: 'Infineon IPT015N10N5 (6x)', interface: 'TOLL Package 2oz Cu', rating: '100V / 1.5 mΩ Rds(on)' },
      { subsystem: 'Current Sense', component: 'TI INA240A2 Inline', interface: '12-bit Injected ADC', rating: '400 kHz BW / 132dB CMRR' },
      { subsystem: 'Position', component: 'ams AS5047P Magnetic', interface: 'ABI + SPI @ 10MHz', rating: '14-bit / 28 krpm' },
    ],
    serialSample: [
      '[FOC_DBG] Zero-offset calib: Ia_off=2049 counts | Ib_off=2046 counts',
      '[FOC_DBG] SVPWM=40kHz | Ts=25us | Loop_exec_time=8.4us (33.6% CPU)',
      '[FOC_DBG] Step Id=0.0A Iq=6.0A -> rise_time=0.62ms, overshoot=3.1%',
    ],
  },
  {
    id: 'pelagic-node',
    code: 'PRJ-M05',
    title: 'PELAGIC-NODE // Subsea EKF Localization Rig',
    subtitle: 'ROS 2 Sensor-Fusion Framework for GPS-Denied Underwater Navigation',
    domain: 'MARINE',
    status: 'FLIGHT_SIM',
    year: '2026',
    image: '/images/pelagic-dvl.webp',
    summary:
      'Simulation and hardware-in-the-loop (HIL) pipeline fusing simulated Doppler Velocity Log (DVL) bottom-track velocities, IMU pre-integration, and pressure depth inside ROS 2.',
    keyMetrics: [
      { label: 'DRIFT RATE', value: '< 0.4% Distance' },
      { label: 'STATE RATE', value: '100 Hz EKF' },
      { label: 'SIMULATOR', value: 'Gazebo + Stonefish' },
      { label: 'MIDDLEWARE', value: 'ROS 2 Humble' },
    ],
    stack: ['ROS 2', 'C++', 'Python', 'EKF / Factor Graph', 'Gazebo', 'Hydrodynamics', 'Eigen'],
    architectureNotes: [
      'Modeled 6-DOF hydrodynamic added mass, quadratic drag, and buoyant restoring moments for a micro-ROV body in Stonefish/Gazebo.',
      'Built an asynchronous Extended Kalman Filter handling delayed acoustic USBL range pings alongside 200 Hz IMU updates without state-jump artifacts.',
      'Created live Foxglove/telemetry replay datasets comparing dead-reckoning drift against DVL-aided localization.',
    ],
    tradeoffs:
      'Implemented a sliding-window covariance buffer rather than full graph optimization on the companion computer, cutting CPU footprint by 60% while staying deterministic on edge ARM cores.',
    blockNodes: [
      { id: 'm1', label: 'HIL Playback', sub: 'Rosbag2 / Stonefish', layer: 'POWER' },
      { id: 'm2', label: 'Async EKF Node', sub: 'C++ Eigen2 15-State', layer: 'COMPUTE' },
      { id: 'm3', label: 'DVL + IMU + USBL', sub: 'Multi-rate Sync', layer: 'SENSOR' },
      { id: 'm4', label: 'Waypoint Pilot', sub: 'LOS Guidance Law', layer: 'ACTUATION' },
    ],
    bomSpecs: [
      { subsystem: 'Estimator', component: 'Custom 15-State Error-State EKF', interface: 'ROS 2 Nav/Odometry', rating: '100 Hz Output' },
      { subsystem: 'Sim Physics', component: 'Stonefish Marine Simulator', interface: 'ROS 2 Bridge', rating: 'Hydrodynamic 6-DOF' },
      { subsystem: 'Guidance', component: 'Line-of-Sight (ILOS) Cross-Track', interface: 'geometry_msgs/Wrench', rating: 'Current-Compensated' },
      { subsystem: 'Telemetry', component: 'Foxglove WebSocket Bridge', interface: 'MCAP Recording', rating: 'Zero-Drop Logging' },
    ],
    serialSample: [
      '[EKF_NODE] State vector initialized (15-DOF): pos=[0,0,0] vel=[0,0,0]',
      '[EKF_NODE] DVL bottom-lock acquired: alt=14.2m | innovation_chi2=0.84 (PASS)',
      '[EKF_NODE] USBL acoustic ping rx (delay=180ms) -> rolled back & re-propagated',
    ],
  },
  {
    id: 'apogee-adcs',
    code: 'PRJ-S06',
    title: 'APOGEE-ADCS // Reaction Wheel Attitude Bench',
    subtitle: '1-Axis / 3-Axis Air-Bearing CubeSat Attitude Control Study',
    domain: 'SPACE',
    status: 'IN_DEVELOPMENT',
    year: '2026',
    image: '/images/apogee-adcs.webp',
    summary:
      'Low-friction benchtop attitude determination and control system (ADCS) using a balanced brass flywheel driven by a gimbal BLDC motor under velocity/torque LQR control.',
    keyMetrics: [
      { label: 'POINTING ACC', value: '± 0.18 deg' },
      { label: 'WHEEL INERTIA', value: '4.2×10⁻⁴ kg·m²' },
      { label: 'CONTROL LAW', value: 'LQR + Quat PD' },
      { label: 'MAX SLEW', value: '12 deg/s' },
    ],
    stack: ['Control Theory', 'LQR', 'STM32', 'BLDC Gimbal', 'Quaternions', 'Python Telemetry'],
    architectureNotes: [
      'Derived plant state-space model from measured flywheel moment of inertia and motor torque constant Kt.',
      'Tuned LQR state-feedback gains balancing pointing settling time against wheel saturation torque limits.',
      'Built live Python/WebSocket telemetry plotter visualizing quaternion error, angular momentum storage, and disturbance rejection.',
    ],
    tradeoffs:
      'Operated the gimbal motor in closed-loop current (torque) mode rather than speed mode, allowing direct linear mapping from LQR torque command τ_w to motor q-axis current.',
    blockNodes: [
      { id: 'a1', label: '12V LiFePO4', sub: 'Low-Noise Rail', layer: 'POWER' },
      { id: 'a2', label: 'ADCS Controller', sub: 'Quat PD + Desat', layer: 'COMPUTE' },
      { id: 'a3', label: 'MEMS Gyro + Mag', sub: 'Madgwick Filter', layer: 'SENSOR' },
      { id: 'a4', label: 'Brass Flywheel', sub: 'Gimbal FOC Torque', layer: 'ACTUATION' },
    ],
    bomSpecs: [
      { subsystem: 'Actuator', component: 'GM4108H-120T Hollow Gimbal BLDC', interface: 'FOC Current Mode', rating: '0.11 Nm/A Kt' },
      { subsystem: 'Flywheel', component: 'CNC C360 Brass Rim Wheel', interface: 'Balanced <0.2g·mm', rating: '185 g Mass' },
      { subsystem: 'Attitude', component: 'BNO085 + Sun-Sensor Photodiodes', interface: 'SPI + 12b ADC', rating: '400 Hz Fusion' },
      { subsystem: 'Telemetry', component: '915 MHz LoRa / UART Stream', interface: 'COBS Framed Packets', rating: '50 Hz Live Plot' },
    ],
    serialSample: [
      '[ADCS] Slew maneuver: q_err=22.4 deg -> settling_time=1.82s',
      '[ADCS] Steady-state pointing RMS: 0.14 deg | wheel_rpm=1140 RPM',
      '[ADCS] Disturbance impulse applied (+0.03 Nm) -> recovered in 0.48s',
    ],
  },
];

export const LAB_POSTS: LabPost[] = [
  {
    id: 'freertos-dma-stm32',
    logCode: 'LOG-041',
    title: 'Leaving Polling Loops Behind: DMA-Driven FreeRTOS Pipelines on STM32H7',
    date: '2026-11-18',
    readTime: '7 MIN READ',
    domain: 'EMBEDDED',
    excerpt:
      'How moving IMU SPI bursts and DSHOT thruster telemetry to hardware DMA + task notifications cut control-loop jitter from 420µs down to <11µs.',
    tags: ['STM32H7', 'FreeRTOS', 'DMA', 'Real-Time'],
    sections: [
      {
        heading: '01 // THE JITTER BOTTLENECK IN EARLY PROTOTYPES',
        body: [
          'Coming from an Electrical & Electronics background, it is tempting to treat microcontroller firmware like a sequential script: poll the IMU, compute PID, write PWM, repeat. On a desktop bench it looks fine. Underwater, when your vehicle is fighting cross-currents and UART telemetry arrives mid-frame, blocking I/O silently destroys phase margin.',
          'Profiling our initial NEREUS thruster controller with a GPIO toggle on an oscilloscope revealed worst-case loop jitter of 420 µs whenever companion-computer telemetry packets collided with SPI gyro reads.',
        ],
        callout:
          'Rule of thumb from bench profiling: never block a 1 kHz inner attitude task waiting on a peripheral clock. Let DMA move bytes while the Cortex-M7 sleeps or computes.',
      },
      {
        heading: '02 // PING-PONG DMA + DIRECT TASK NOTIFICATIONS',
        body: [
          'Instead of FreeRTOS queues (which copy structs and carry scheduler overhead), we wired the ICM-42688-P Data-Ready EXTI interrupt to trigger a non-blocking SPI4 DMA burst. When the DMA Rx-Complete ISR fires, it wakes the control task via vTaskNotifyGiveFromISR().',
        ],
        code: {
          lang: 'c',
          content: `void HAL_SPI_TxRxCpltCallback(SPI_HandleTypeDef *hspi) {
  if (hspi->Instance == SPI4) {
    BaseType_t xHigherPriorityTaskWoken = pdFALSE;
    // Zero-copy wakeup to highest-priority attitude control task
    vTaskNotifyGiveFromISR(xAttitudeTaskHandle, &xHigherPriorityTaskWoken);
    portYIELD_FROM_ISR(xHigherPriorityTaskWoken);
  }
}`,
        },
      },
      {
        heading: '03 // MEASURED BENCH RESULTS',
        body: [
          'After isolating DTCM RAM buffers (avoiding STM32H7 D-Cache coherency traps on DMA descriptors by placing buffers in non-cacheable SRAM_D2 via MPU regions), control loop jitter dropped to 9.8 µs peak-to-peak — even while streaming 500 Hz debug telemetry over USB-CDC.',
        ],
      },
    ],
  },
  {
    id: 'subsea-pressure-sealing',
    logCode: 'LOG-040',
    title: 'O-Rings, Wet Connectors & Ground Loops: Lessons from a Subsea Test Rig',
    date: '2026-10-29',
    readTime: '6 MIN READ',
    domain: 'MARINE',
    excerpt:
      'Notes on radial bore compression ratios, thermal dissipation inside sealed acrylic bottles, and preventing galvanic corrosion in brackish water.',
    tags: ['Marine Robotics', 'Mechanical', 'Sealing', 'Power'],
    sections: [
      {
        heading: '01 // THE ELECTRONICS BOTTLE IS A THERMOS FLASK',
        body: [
          'Water outside a pressure hull is an incredible heatsink—yet air inside an acrylic cylinder is an insulator. Placing linear regulators or ESCs inside a sealed tube without a direct aluminum end-cap thermal bridge causes rapid junction temperature creep.',
          'By moving the thruster MOSFETs into potted external housings and bonding our buck converter thermal pad directly to the 6061-T6 rear bulkhead, steady-state internal air temperature dropped by 19°C during 45-minute thrust tests.',
        ],
      },
      {
        heading: '02 // RADIAL BORE vs FACE SEALS',
        body: [
          'Face seals demand uniform bolt torque to avoid asymmetric pinch; radial piston seals with dual Buna-N 70A O-rings and ~18% gland squeeze proved far more forgiving during frequent bench teardowns—provided the acrylic chamfer has zero tooling burrs and silicone grease is kept strictly lint-free.',
        ],
        callout:
          'Every electronics bottle needs a hardware-latched leak detection rail independent of MCU firmware.',
      },
    ],
  },
  {
    id: 'foc-reaction-wheels',
    logCode: 'LOG-039',
    title: 'Why Space & Marine Actuators Both Love Field-Oriented Control (FOC)',
    date: '2026-10-04',
    readTime: '8 MIN READ',
    domain: 'SPACE',
    excerpt:
      'Connecting undergraduate EEE electric-machines theory (Clarke/Park transforms) directly to zero-speed holding torque and reaction-wheel slewing.',
    tags: ['FOC', 'BLDC', 'Space Robotics', 'EEE'],
    sections: [
      {
        heading: '01 // FROM TEXTBOOK EQUATIONS TO SILICON',
        body: [
          'In B.Tech EEE coursework, dq0 reference-frame transformations can feel abstract. The moment you try to command smooth milli-Newton-meter torque on a spacecraft reaction wheel or slow-speed subsea thruster without acoustic whine or cogging ripple, Clarke & Park transforms become pure magic.',
        ],
        code: {
          lang: 'c',
          content: `// Park Transform: rotating stator currents into rotor flux frame
float i_d =  i_alpha * cos_theta + i_beta * sin_theta; // Flux (target = 0)
float i_q = -i_alpha * sin_theta + i_beta * cos_theta; // Torque-producing`,
        },
      },
      {
        heading: '02 // ZERO-CROSSING PRECISION FOR ATTITUDE CONTROL',
        body: [
          'Standard trapezoidal ESCs lose linearity near zero RPM—exactly where a CubeSat reaction wheel crosses when counteracting micro-torques. Closed-loop current control via FOC keeps torque strictly proportional to Iq right through zero speed.',
        ],
      },
    ],
  },
  {
    id: 'microros-canfd-fusion',
    logCode: 'LOG-038',
    title: 'Bridging micro-ROS & CAN-FD for Deterministic Robot Sensor Fusion',
    date: '2026-09-12',
    readTime: '5 MIN READ',
    domain: 'ROBOTICS' as unknown as Exclude<DomainCategory, 'ALL'>,
    excerpt:
      'Designing lightweight XRCE-DDS topics between an STM32 real-time safety node and an onboard Linux companion running ROS 2.',
    tags: ['ROS 2', 'micro-ROS', 'CAN-FD', 'Autonomy'],
    sections: [
      {
        heading: '01 // SPLITTING REAL-TIME SAFETY FROM HIGH-LEVEL AUTONOMY',
        body: [
          'Linux is not a hard real-time OS. Any autonomous marine or orbital vehicle needs a clear fault boundary: the Linux companion runs SLAM, vision, and mission planning in ROS 2, while an isolated MCU maintains stabilization, watchdogs, and hardware interlocks.',
        ],
      },
      {
        heading: '02 // COMPACT TELEMETRY STRUCTS',
        body: [
          'Keeping micro-ROS payloads compact (<64 bytes) allows single-frame CAN-FD transport without fragmentation, holding end-to-end command-to-actuator latency under 1.8 ms.',
        ],
      },
    ],
  },
];

// Normalize post domain tag safely for filter badges
LAB_POSTS[3].domain = 'SPACE';

export const STACK_LAYERS: StackLayer[] = [
  {
    layerCode: 'LAYER 01 // SILICON & POWER',
    title: 'Electrical Engineering & Hardware',
    domainTag: 'B.TECH EEE FOUNDATION',
    description:
      'Power conversion, mixed-signal 4-layer PCB layout, motor drive topologies, and bench verification with oscilloscopes and logic analyzers.',
    groups: [
      { name: 'EDA & CAD', items: ['KiCad 8', 'Altium Designer', 'LTSpice', 'SolidWorks (Enclosures)'] },
      { name: 'Power & Drives', items: ['Buck/Boost SMPS', '3-Phase BLDC / FOC', 'BMS & Ideal-Diode ORing', 'Galvanic Isolation'] },
      { name: 'Bench Lab', items: ['4-Ch Oscilloscope', 'Saleae Logic Analyzer', 'Electronic Load', 'Hot-Air SMD Rework'] },
    ],
  },
  {
    layerCode: 'LAYER 02 // REAL-TIME FIRMWARE',
    title: 'Embedded Systems & Deterministic Buses',
    domainTag: 'BARE-METAL TO RTOS',
    description:
      'Memory-safe, low-jitter C/C++ firmware built around hardware timers, DMA ring buffers, and industrial fieldbuses.',
    groups: [
      { name: 'MCUs & SoCs', items: ['STM32H7 / G4 / F4', 'ESP32-S3', 'RP2040 PIO', 'Jetson Orin Edge'] },
      { name: 'Languages & RTOS', items: ['Embedded C / C++20', 'FreeRTOS', 'Bare-Metal HAL/LL', 'Python (HIL & Tooling)'] },
      { name: 'Protocols', items: ['CAN-FD / CANopen', 'SPI / I2C / DMA', 'RS-485 / Modbus', 'UART COBS / DSHOT'] },
    ],
  },
  {
    layerCode: 'LAYER 03 // AUTONOMY & KINEMATICS',
    title: 'Robotics, Marine & Space Systems',
    domainTag: 'CURRENT FRONTIER',
    description:
      'Bridging low-level actuators into full-vehicle autonomy: state estimation, control theory, and domain-specific simulation.',
    groups: [
      { name: 'Robotics Middleware', items: ['ROS 2 Humble / Jazzy', 'micro-ROS', 'Gazebo / Stonefish', 'Foxglove Telemetry'] },
      { name: 'Control & Estimation', items: ['PID & Cascaded Loops', 'Quaternion Attitude', 'Extended Kalman Filter', 'LQR State Feedback'] },
      { name: 'Domain Interests', items: ['AUV / ROV Hydrodynamics', 'Subsea Acoustic Nav', 'Harmonic Space Joints', 'Rad-Tolerant Watchdogs'] },
    ],
  },
];

export const TRAJECTORY_TIMELINE = [
  {
    period: '2021 — 2025',
    code: 'EDU-01',
    title: 'B.Tech in Electrical & Electronics Engineering (EEE)',
    org: 'College of Engineering · Power Electronics & Control Systems',
    detail:
      'Built deep mathematical grounding in electric machines, power converters, feedback control systems, signal processing, and embedded microcontrollers.',
  },
  {
    period: '2024 — 2025',
    code: 'ENG-02',
    title: 'Embedded Hardware & Firmware Engineering',
    org: 'Independent Lab & Prototype Builds',
    detail:
      'Designed multi-layer PCBs in KiCad, bare-metal STM32 drivers, CAN-FD sensor networks, and custom 48V BLDC Field-Oriented motor controllers.',
  },
  {
    period: '2026 — PRESENT',
    code: 'R&D-03',
    title: 'Robotics Systems: Marine & Space Autonomy',
    org: 'ROS 2 · Sensor Fusion · Subsea & Orbital Mechanisms',
    detail:
      'Integrating EEE hardware rigor with ROS 2, EKF localization, and actuator dynamics to engineer resilient robotic platforms for extreme environments.',
  },
];

export const TERMINAL_COMMANDS: Record<string, string[]> = {
  help: [
    'AVAILABLE COMMANDS:',
    '  whoami      — engineer identity, degree & mission focus',
    '  focus       — why marine & space robotics',
    '  stack       — silicon -> firmware -> autonomy summary',
    '  projects    — list active hardware & software systems',
    '  status      — bench availability & contact channel',
    '  clear       — flush terminal buffer',
  ],
  whoami: [
    'NAME    : Anandhu Prakash',
    'DEGREE  : B.Tech Electrical & Electronics Engineering (EEE)',
    'ROLE    : Embedded Engineer & Robotics Researcher',
    'LOC     : Kochi / Bengaluru, IN (UTC+05:30)',
  ],
  focus: [
    'DOMAIN_01 [MARINE] : Tetherless micro-ROVs, wet-end BLDC drives, DVL+IMU EKF.',
    'DOMAIN_02 [SPACE]  : Strain-wave rover joints, reaction-wheel ADCS, SEU watchdogs.',
    'THESIS             : Ocean & orbit share identical harsh constraints—no GPS,',
    '                     tight power budgets, thermal extremes, zero tolerance for hangs.',
  ],
  stack: [
    '[L1 HARDWARE] KiCad 8 (4L), STM32H7/G4, FOC Inverters, Scope/LA Bring-up',
    '[L2 FIRMWARE] C/C++20, FreeRTOS, DMA, CAN-FD, BiSS-C, RS-485',
    '[L3 ROBOTICS] ROS 2, micro-ROS, EKF, Quaternion PD / LQR, Stonefish/Gazebo',
  ],
  projects: [
    'PRJ-M01 :: NEREUS-uROV     [TANK_TRIALS]    6-DOF Subsea Inspection Vehicle',
    'PRJ-S02 :: KESTREL-HD14    [BENCH_VERIFIED] 50:1 Orbital Harmonic Joint',
    'PRJ-E03 :: THALASSA-FC     [BENCH_VERIFIED] 4-Layer STM32H7 Avionics PCB',
    'PRJ-E04 :: SINUS-FOC       [BENCH_VERIFIED] 48V 30A SVPWM BLDC Drive',
    'PRJ-M05 :: PELAGIC-NODE    [FLIGHT_SIM]     ROS 2 Underwater EKF Pipeline',
    'PRJ-S06 :: APOGEE-ADCS     [IN_DEV]         Reaction Wheel Attitude Bench',
  ],
  status: [
    'AVAILABILITY : OPEN TO EMBEDDED / ROBOTICS R&D ROLES',
    'COMMS_LINK   : hello@anandhu-lab.dev',
    'SYS_HEALTH   : NOMINAL // ALL BENCH RIGS CALIBRATED',
  ],
};
