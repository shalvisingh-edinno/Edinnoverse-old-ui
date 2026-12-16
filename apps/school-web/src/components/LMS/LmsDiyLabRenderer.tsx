'use client';

import type { ComponentType } from 'react';
import { ThemeProvider } from '@edinnoverse/ui';
import { DomainDiyLabShell } from '@/components/domain/DomainDiyLabShell';
import { DIYLabScreen } from '@/components/LMS/SoilDetection';
import { MotionLabScreen } from '@/components/LMS/MotionLabScreen';
import { AutoHeadlightScreen } from '@/components/LMS/AutoHeadlightScreen';
import { IntrusionAlertScreen } from '@/components/LMS/IntrusionAlertScreen';
import { ObstacleAlertScreen } from '@/components/LMS/ObstacleAlertScreen';
import { VisitorCounterScreen } from '@/components/LMS/VisitorCounterScreen';
import { TempMonitorScreen } from '@/components/LMS/TempMonitorScreen';
import { AlcoholDetectionScreen } from '@/components/LMS/AlcoholDetectionScreen';
import { AerospaceLab7Screen } from '@/components/LMS/AerospaceLab7Screen';
import { DefenceLab7Screen } from '@/components/LMS/DefenceLab7Screen';
import { ITLab7Screen } from '@/components/LMS/ITLab7Screen';
import { MobilityLab7Screen } from '@/components/LMS/MobilityLab7Screen';
import { SmartInfraLab7Screen } from '@/components/LMS/SmartInfraLab7Screen';
import { RainwaterLab7Screen } from '@/components/LMS/RainwaterLab7Screen';
import {
  AircraftRadarLab8Screen,
  ColorSortingLab8Screen,
  EngineOverheatLab8Screen,
  FloodLevelLab8Screen,
  RainwaterTankLab8Screen,
  SmartDrainageLab8Screen,
  SmartDripLab8Screen,
} from '@/components/LMS/Class8LabScreens';
import {
  getClass5ProjectByLabRoute,
  isClass5LabRoute,
  type Class5LabRoute,
} from '@/lib/class5-diy-projects';
import {
  getClass7ProjectByLabRoute,
  isClass7LabRoute,
  type Class7LabRoute,
} from '@/lib/class7-diy-projects';
import {
  getClass8ProjectByLabRoute,
  isClass8LabRoute,
  type Class8LabRoute,
} from '@/lib/class8-diy-projects';
import {
  getClass9ProjectByLabRoute,
  isClass9LabRoute,
  type Class9LabRoute,
} from '@/lib/class9-diy-projects';
import {
  getClass10ProjectByLabRoute,
  isClass10LabRoute,
  type Class10LabRoute,
} from '@/lib/class10-diy-projects';
import {
  FireResponseRobotLab10Screen,
  FoodDeliveryRobotLab10Screen,
  SmartCarWiperLab10Screen,
  SmartFloorCleaningLab10Screen,
  SmartPulseRateLab10Screen,
  SmartSatelliteLandingLab10Screen,
  SmartSeedSortingLab10Screen,
} from '@/components/LMS/Class10LabScreens';
import {
  CropRipenessLab9Screen,
  DefenseProtectionLab9Screen,
  EmergencyBrakingLab9Screen,
  EmployeeLoginLab9Screen,
  PatientAssistanceLab9Screen,
  SpaceDebrisLab9Screen,
  WasteSegregationLab9Screen,
} from '@/components/LMS/Class9LabScreens';

const CLASS_6_LAB_SCREENS: Record<Class5LabRoute, ComponentType<{ onBack: () => void }>> = {
  diylab: DIYLabScreen,
  diylab2: MotionLabScreen,
  diylab3: AutoHeadlightScreen,
  diylab4: IntrusionAlertScreen,
  diylab5: ObstacleAlertScreen,
  diylab6: VisitorCounterScreen,
  diylab7: TempMonitorScreen,
};

const CLASS_7_LAB_SCREENS: Record<Class7LabRoute, ComponentType<{ onBack: () => void }>> = {
  class7agritech: RainwaterLab7Screen,
  class7smartinfra: SmartInfraLab7Screen,
  class7mobility: MobilityLab7Screen,
  class7defence: DefenceLab7Screen,
  class7aerospace: AerospaceLab7Screen,
  class7it: ITLab7Screen,
  class7alcohol: AlcoholDetectionScreen,
};

const CLASS_8_LAB_SCREENS: Record<Class8LabRoute, ComponentType<{ onBack: () => void }>> = {
  class8agritech: RainwaterTankLab8Screen,
  class8smartinfra: SmartDrainageLab8Screen,
  class8mobility: EngineOverheatLab8Screen,
  class8defence: FloodLevelLab8Screen,
  class8aerospace: AircraftRadarLab8Screen,
  class8it: ColorSortingLab8Screen,
  class8health: SmartDripLab8Screen,
};

const CLASS_10_LAB_SCREENS: Record<Class10LabRoute, ComponentType<{ onBack: () => void }>> = {
  class10agritech: SmartSeedSortingLab10Screen,
  class10smartinfra: SmartFloorCleaningLab10Screen,
  class10mobility: SmartCarWiperLab10Screen,
  class10defence: FireResponseRobotLab10Screen,
  class10aerospace: SmartSatelliteLandingLab10Screen,
  class10it: FoodDeliveryRobotLab10Screen,
  class10health: SmartPulseRateLab10Screen,
};

const CLASS_9_LAB_SCREENS: Record<Class9LabRoute, ComponentType<{ onBack: () => void }>> = {
  class9agritech: CropRipenessLab9Screen,
  class9smartinfra: WasteSegregationLab9Screen,
  class9mobility: EmergencyBrakingLab9Screen,
  class9defence: DefenseProtectionLab9Screen,
  class9aerospace: SpaceDebrisLab9Screen,
  class9it: EmployeeLoginLab9Screen,
  class9health: PatientAssistanceLab9Screen,
};

function renderClass6Lab(labRoute: Class5LabRoute, onBack: () => void) {
  const project = getClass5ProjectByLabRoute(labRoute);
  const Screen = CLASS_6_LAB_SCREENS[labRoute];
  if (!project || !Screen) return null;

  return (
    <ThemeProvider>
      <DomainDiyLabShell domainId={project.domainId}>
        <Screen onBack={onBack} />
      </DomainDiyLabShell>
    </ThemeProvider>
  );
}

function renderClass7Lab(labRoute: Class7LabRoute, onBack: () => void) {
  const project = getClass7ProjectByLabRoute(labRoute);
  const Screen = CLASS_7_LAB_SCREENS[labRoute];
  if (!project || !Screen) return null;

  return (
    <ThemeProvider>
      <DomainDiyLabShell domainId={project.domainId}>
        <Screen onBack={onBack} />
      </DomainDiyLabShell>
    </ThemeProvider>
  );
}

function renderClass8Lab(labRoute: Class8LabRoute, onBack: () => void) {
  const project = getClass8ProjectByLabRoute(labRoute);
  const Screen = CLASS_8_LAB_SCREENS[labRoute];
  if (!project || !Screen) return null;

  return (
    <ThemeProvider>
      <DomainDiyLabShell domainId={project.domainId}>
        <Screen onBack={onBack} />
      </DomainDiyLabShell>
    </ThemeProvider>
  );
}

function renderClass10Lab(labRoute: Class10LabRoute, onBack: () => void) {
  const project = getClass10ProjectByLabRoute(labRoute);
  const Screen = CLASS_10_LAB_SCREENS[labRoute];
  if (!project || !Screen) return null;

  return (
    <ThemeProvider>
      <DomainDiyLabShell domainId={project.domainId}>
        <Screen onBack={onBack} />
      </DomainDiyLabShell>
    </ThemeProvider>
  );
}

function renderClass9Lab(labRoute: Class9LabRoute, onBack: () => void) {
  const project = getClass9ProjectByLabRoute(labRoute);
  const Screen = CLASS_9_LAB_SCREENS[labRoute];
  if (!project || !Screen) return null;

  return (
    <ThemeProvider>
      <DomainDiyLabShell domainId={project.domainId}>
        <Screen onBack={onBack} />
      </DomainDiyLabShell>
    </ThemeProvider>
  );
}

interface LmsDiyLabRendererProps {
  labRoute: string;
  onBack: () => void;
}

export function LmsDiyLabRenderer({ labRoute, onBack }: LmsDiyLabRendererProps) {
  if (isClass5LabRoute(labRoute)) {
    return renderClass6Lab(labRoute, onBack);
  }

  if (isClass7LabRoute(labRoute)) {
    return renderClass7Lab(labRoute, onBack);
  }

  if (isClass8LabRoute(labRoute)) {
    return renderClass8Lab(labRoute, onBack);
  }

  if (isClass9LabRoute(labRoute)) {
    return renderClass9Lab(labRoute, onBack);
  }

  if (isClass10LabRoute(labRoute)) {
    return renderClass10Lab(labRoute, onBack);
  }

  return (
    <div className="flex h-full min-h-[40vh] items-center justify-center bg-slate-950 text-slate-200">
      <p>DIY lab not found.</p>
    </div>
  );
}
