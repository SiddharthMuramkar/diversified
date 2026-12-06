import { getViewer } from '@/lib/server/auth';
import { openEngineProgressStore } from '@/lib/server/engine-progress';
import { createEngineProgressHandler } from '@/lib/server/engine-progress-api';

const handle = createEngineProgressHandler({ getViewer, openStore: openEngineProgressStore });

export { handle as GET, handle as PUT, handle as POST };
