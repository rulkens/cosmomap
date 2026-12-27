import type { ViewPose } from '../../../../tools/@types/camera/ViewPose';

/** `sun` sees the nebula as the telescope does; the rest orbit the volume's centre. */
export type NebulaView = 'sun' | 'side' | 'back' | 'close' | { readonly pose: ViewPose };
