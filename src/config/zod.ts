import { z } from 'zod';

// Zod speeds itself up with `new Function`, which the Content-Security-Policy in
// nginx.conf blocks. Has to run before the first schema is created.
z.config({ jitless: true });
