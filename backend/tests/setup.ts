import os from 'node:os';
import path from 'node:path';

// Keep the test suite isolated from the development database.
process.env.DB_PATH = path.join(os.tmpdir(), `event-ticket-booking-test-${process.pid}.db`);
process.env.JWT_SECRET = 'test-secret';
