import {join} from 'node:path';

const directory=process.env.SAGE_ARCHIVE_DIR??'/run/valuzy-sage';
export const archiveFile=(name:'records.gz'|'report.json')=>join(directory,name);
