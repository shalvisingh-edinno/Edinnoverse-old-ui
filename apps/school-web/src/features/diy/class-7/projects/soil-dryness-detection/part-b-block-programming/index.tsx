import { createBlockProgrammingLab } from '../../../shared/createBlockProgrammingLab';
import { blockProgrammingConfig } from './blocks';
import { SoilDrynessPreview } from './SoilDrynessPreview';

export default createBlockProgrammingLab({
  ...blockProgrammingConfig,
  PreviewComponent: SoilDrynessPreview,
});
